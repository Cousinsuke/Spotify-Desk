import unittest
from unittest.mock import patch
from datetime import datetime, timezone
from f1_service import races, load, F1Service, stamp, result_rows, calendar_races

def race(year=2027):
    return {"season":str(year),"round":"1","raceName":"Example Grand Prix",
            "date":f"{year}-07-04","time":"14:00:00Z",
            "Circuit":{"circuitName":"Example Circuit","Location":{"country":"UK"}},
            "FirstPractice":{"date":f"{year}-07-02","time":"12:00:00Z"}}

def response(rows):
    return {"RaceTable":{"Races":rows}}

class F1Tests(unittest.TestCase):
    def test_schedule(self):
        row=races(response([race()]))[0]
        self.assertEqual(row["start"],"2027-07-04T14:00:00+00:00")
        self.assertEqual([s["name"] for s in row["sessions"]],["Practice 1","Race"])
        self.assertIsNone(stamp({"date":"2027-01-01"})["start"])
    def test_rollover(self):
        with patch("f1_service.get",side_effect=[response([race(2026)]),response([race(2027)])]) as get:
            result=load("overview",2026,datetime(2026,12,9,tzinfo=timezone.utc))
            self.assertEqual(result["races"][0]["season"],2027)
            self.assertEqual(get.call_count,2)
    def test_public_calendar_fallback(self):
        data={"races":[{"name":"Bahrain","round":1,"location":"Sakhir",
            "sessions":{"fp1":"2027-03-12T11:30:00Z","gp":"2027-03-14T15:00:00Z"}},
            {"name":"Cancelled","round":2,"cancelled":True,"sessions":{"gp":"2027-03-21T15:00:00Z"}},
            {"name":"Unknown","round":3,"sessions":{"gp":"2027-04-04"}}]}
        with patch("f1_service.get_json",return_value=data):
            rows=calendar_races(2027)
            self.assertEqual(len(rows),1)
            self.assertEqual(rows[0]["name"],"Bahrain Grand Prix")
            self.assertEqual(rows[0]["start"],"2027-03-14T15:00:00+00:00")
            self.assertEqual(len(rows[0]["sessions"]),2)
        with patch("f1_service.get",side_effect=[response([race(2026)]),response([])]), patch("f1_service.calendar_races",return_value=rows):
            result=load("overview",2026,datetime(2026,12,10,tzinfo=timezone.utc))
            self.assertEqual(result["source"],"Sportstimes F1 calendar")
            self.assertEqual(result["races"][0]["season"],2027)
        with patch("f1_service.get",return_value=response([])), patch("f1_service.calendar_races",return_value=rows):
            result=load("calendar-next",2026,datetime(2026,12,10,tzinfo=timezone.utc))
            self.assertEqual(result["year"],2027)
            self.assertEqual(result["races"],rows)
    def test_offseason_unavailable(self):
        with patch("f1_service.get",side_effect=[response([race(2026)]),response([])]), patch("f1_service.calendar_races",side_effect=ValueError("not published")):
            result=load("overview",2026,datetime(2026,12,10,tzinfo=timezone.utc))
            self.assertEqual(result["races"],[])
            self.assertEqual(result["lastRace"]["season"],2026)
    def test_grid(self):
        r=race()
        r["Results"]=[{"grid":"0","Driver":{"familyName":"Pit"}},{"grid":"2","Driver":{"familyName":"Second"}},{"grid":"1","Driver":{"familyName":"First"}}]
        rows=result_rows(response([r]),"grid")["rows"]
        self.assertEqual([x["position"] for x in rows],["1","2","0"])
    def test_no_startup_and_dedup(self):
        service=F1Service()
        with patch("f1_service.threading.Thread") as thread:
            thread.assert_not_called()
            self.assertEqual(service.snapshot("overview")["status"],"pending")
            self.assertEqual(service.snapshot("standings")["status"],"pending")
            self.assertEqual(thread.call_count,1)
            with self.assertRaises(ValueError):
                service.snapshot("https://example.com")

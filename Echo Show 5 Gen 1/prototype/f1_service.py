"""On-demand F1 views. No network requests or workers at import."""
import json
import threading
import time
from datetime import date, datetime, timezone
import requests

VIEWS = frozenset(("overview", "calendar", "calendar-next", "standings", "results", "qualifying", "grid"))
BASE = "https://api.jolpi.ca/ergast/f1/"
CALENDAR_BASE = "https://raw.githubusercontent.com/sportstimes/f1/main/_db/f1/"
MAX_BYTES = 512 * 1024
SESSIONS = (("FirstPractice","Practice 1"),("SecondPractice","Practice 2"),
            ("ThirdPractice","Practice 3"),("SprintQualifying","Sprint qualifying"),
            ("SprintShootout","Sprint shootout"),("Sprint","Sprint"),("Qualifying","Qualifying"))

class RateLimit(Exception):
    pass

def text(value, n=100):
    return str(value or "")[:n]

def stamp(row):
    day = date.fromisoformat(row["date"]).isoformat()
    clock = row.get("time")
    if not clock:
        return {"date":day,"start":None}
    dt = datetime.fromisoformat(day+"T"+clock.replace("Z","+00:00"))
    if dt.tzinfo is None:
        raise ValueError("Missing timezone")
    return {"date":day,"start":dt.astimezone(timezone.utc).isoformat()}

def races(data):
    rows=[]
    for race in data["RaceTable"]["Races"][:40]:
        circuit=race.get("Circuit") or {}
        location=circuit.get("Location") or {}
        start=stamp(race)
        sessions=[{"name":label,**stamp(race[key])} for key,label in SESSIONS if race.get(key)]
        sessions.append({"name":"Race",**start})
        sessions.sort(key=lambda row:(row["date"],row["start"] or ""))
        rows.append({"name":text(race["raceName"]),"season":int(race["season"]),
                     "round":int(race["round"]),"circuit":text(circuit.get("circuitName")),
                     "location":", ".join(filter(None,[text(location.get("locality")),text(location.get("country"))])),
                     "circuitId":text(circuit.get("circuitId"),64),**start,"sessions":sessions})
    return sorted(rows,key=lambda row:row["round"])

def person(row):
    driver=row.get("Driver") or {}
    return " ".join(filter(None,[text(driver.get("givenName")),text(driver.get("familyName"))]))

def standing_rows(data,key):
    lists=data["StandingsTable"]["StandingsLists"]
    if not lists:
        return []
    rows=[]
    for item in lists[0][key][:40]:
        if key=="DriverStandings":
            name=person(item)
            team=", ".join(text(c.get("name")) for c in item.get("Constructors",[])[:4])
        else:
            name=text(item["Constructor"]["name"]);team=""
        rows.append({"position":text(item.get("position"),8),"name":name,"team":team,
                     "points":text(item.get("points"),12),"wins":text(item.get("wins"),8)})
    return rows

def result_rows(data,view):
    items=data["RaceTable"]["Races"]
    if not items:
        return {"race":None,"rows":[]}
    race=items[0]
    key="QualifyingResults" if view=="qualifying" else "Results"
    rows=[]
    for item in race.get(key,[])[:40]:
        position=text(item.get("grid") if view=="grid" else item.get("position"),8)
        detail=(item.get("Q3") or item.get("Q2") or item.get("Q1") or "—") if view=="qualifying" else (
            "Pit lane / no grid position" if view=="grid" and position=="0" else (
            "" if view=="grid" else (item.get("Time") or {}).get("time") or item.get("status")))
        rows.append({"position":position,"name":person(item),"team":text((item.get("Constructor") or {}).get("name")),
                     "detail":text(detail,60),"points":text(item.get("points"),12)})
    if view=="grid":
        rows.sort(key=lambda row:int(row["position"]) if row["position"].isdigit() and int(row["position"])>0 else 999)
    return {"race":text(race["raceName"]),"rows":rows}

def get_json(url, params=None):
    # Callers use fixed provider hosts and clock-derived years only.
    with requests.Session() as session:
        session.trust_env=False
        with session.get(url,params=params,headers={"Accept":"application/json","User-Agent":"Spotify-Desk (personal F1 dashboard)"},
                         timeout=(3,4),allow_redirects=False,stream=True) as response:
            if response.status_code==429:
                raise RateLimit()
            if response.status_code!=200:
                raise ValueError("F1 source unavailable")
            data=bytearray()
            deadline=time.monotonic()+7
            for part in response.iter_content(16384):
                data.extend(part)
                if len(data)>MAX_BYTES or time.monotonic()>deadline:
                    raise ValueError("F1 response limit")
            return json.loads(data)

def get(path):
    return get_json(BASE+path, {"limit":40})["MRData"]

def calendar_races(year):
    """Normalize the existing public Calendar provider; never invent session times."""
    data=get_json(CALENDAR_BASE+str(year)+".json")
    from public_calendar_service import SESSIONS as labels
    rows=[]
    for race in data["races"][:40]:
        if race.get("cancelled") or race.get("canceled") or race.get("status") in ("cancelled","canceled"):
            continue
        sessions=[]
        for key,value in race.get("sessions",{}).items():
            if key not in labels or not value:
                continue
            try:
                dt=datetime.fromisoformat(value.replace("Z","+00:00"))
                if dt.tzinfo is None:
                    continue
                dt=dt.astimezone(timezone.utc)
            except (ValueError,TypeError,AttributeError):
                continue
            sessions.append({"name":labels[key],"date":dt.date().isoformat(),"start":dt.isoformat()})
        main=next((s for s in sessions if s["name"]=="Race"),None)
        if not main or not main["date"].startswith(str(year)+"-"):
            continue
        name=text(race.get("name"))
        if not name or not isinstance(race.get("round"),int) or not 1<=race["round"]<=40:
            continue
        if not name.lower().endswith(("grand prix"," gp")):
            name+=" Grand Prix"
        rows.append({"name":name,"season":year,"round":race["round"],"circuit":"","location":text(race.get("location")),
                     "circuitId":"","date":main["date"],"start":main["start"],"sessions":sorted(sessions,key=lambda s:s["start"])})
    return sorted(rows,key=lambda row:row["round"])

def season_schedule(year):
    # Prefer Jolpica; use the existing public calendar when its schedule is empty or unavailable.
    try:
        rows=races(get(f"{year}/races/"))
    except RateLimit:
        raise
    except (ValueError,KeyError,TypeError,requests.RequestException):
        rows=[]
    if rows:
        return rows,"Jolpica F1"
    return calendar_races(year),"Sportstimes F1 calendar"

def load(view,year,now):
    if view in ("overview","calendar","calendar-next"):
        target=year+1 if view=="calendar-next" else year
        rows,source=season_schedule(target)
        if view!="overview":
            return {"year":target,"races":rows,"source":source}
        def future(row):
            return datetime.fromisoformat(row["start"])>now if row["start"] else row["date"]>=now.date().isoformat()
        upcoming=[r for r in rows if future(r)]
        last=next((r for r in reversed(rows) if not future(r)),None)
        if not upcoming:
            try:
                next_rows,source=season_schedule(year+1)
                upcoming=[r for r in next_rows if future(r)]
            except RateLimit:
                raise
            except (ValueError,KeyError,TypeError,requests.RequestException):
                # No published next-season data available from either provider.
                source="Jolpica F1 / Sportstimes"
        return {"races":upcoming[:1],"lastRace":last,"source":source}
    if view=="standings":
        return {"drivers":standing_rows(get(f"{year}/driverstandings/"),"DriverStandings"),
                "constructors":standing_rows(get(f"{year}/constructorstandings/"),"ConstructorStandings")}
    endpoint="qualifying" if view=="qualifying" else "results"
    return result_rows(get(f"{year}/last/{endpoint}/"),view)

class F1Service:
    def __init__(self):
        self.lock=threading.Lock()
        self.cache={}
        self.running=None
        self.retry_after=0

    def snapshot(self,view):
        if view not in VIEWS:
            raise ValueError("Invalid F1 view")
        now=datetime.now(timezone.utc);key=(now.year,view)
        with self.lock:
            tick=time.monotonic()
            self.cache={k:v for k,v in self.cache.items() if v[0]>tick}
            entry=self.cache.get(key)
            if entry:
                return entry[1]
            if tick<self.retry_after:
                return {"status":"error","message":"Provider rate limit; try again later."}
            if self.running is not None:
                return {"status":"pending"}
            self.running=key
            try:
                threading.Thread(target=self.work,args=(key,now),daemon=True).start()
            except RuntimeError:
                self.running=None
                return {"status":"error","message":"F1 unavailable. Try again."}
            return {"status":"pending"}

    def work(self,key,now):
        year,view=key
        limited=False
        try:
            result={"status":"ready","year":year,"updated":datetime.now(timezone.utc).isoformat(),**load(view,year,now)}
            ttl=300 if view=="overview" else 3600 if view in ("calendar","calendar-next") else 600
        except RateLimit:
            result={"status":"error","message":"Provider rate limit; try again later."};ttl=120;limited=True
        except Exception:
            result={"status":"error","message":"F1 source unavailable. Try again shortly."};ttl=30
        with self.lock:
            tick=time.monotonic()
            self.cache={k:v for k,v in self.cache.items() if v[0]>tick}
            self.cache[key]=(tick+ttl,result)
            if limited:
                self.retry_after=tick+120
            self.running=None

service=F1Service()
def snapshot(view):
    return service.snapshot(view)

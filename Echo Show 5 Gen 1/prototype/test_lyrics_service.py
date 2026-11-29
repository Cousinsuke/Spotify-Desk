"""Synthetic-only tests; no network."""
import unittest
from unittest.mock import patch
import lyrics_service as l

class LyricsTests(unittest.TestCase):
    def test_timestamps_and_offset(self):
        self.assertEqual(l.parse_synced("[offset:+100]\n[00:02.5][00:01.02]Synthetic A\n[00:02.500]Synthetic B\n[ar:metadata]"),
                         [{"ms":1120,"text":"Synthetic A"},{"ms":2600,"text":"Synthetic A\nSynthetic B"}])
    def test_normalization(self):
        self.assertEqual(l.normalize({"instrumental":True,"duration":90},90),{"status":"instrumental"})
        self.assertEqual(l.normalize({"duration":95,"plainLyrics":"Synthetic"},90),{"status":"missing"})
        self.assertEqual(l.normalize({"duration":90,"plainLyrics":"Synthetic"},90),{"status":"plain","lines":[{"text":"Synthetic"}]})
        self.assertEqual(l.normalize({"duration":90,"syncedLyrics":"[00:01.00]Synthetic"},90)["status"],"synced")
        self.assertEqual(l.normalize({"duration":90},90),{"status":"missing"})
    def test_cache_and_single_worker(self):
        service=l.LyricsService()
        with patch.object(l,"fetch",return_value={"status":"missing"}) as fetch:
            service._work("key",{})
            self.assertEqual(service.snapshot("key",{}),{"status":"missing"})
            fetch.assert_called_once()
        service.busy=True
        self.assertEqual(service.snapshot("other",{}),{"status":"pending"})
    def test_invalid_signature(self):
        for item in ({},{"type":"episode"},{"type":"track","is_local":True}):
            self.assertIsNone(l.signature(item))

if __name__=="__main__":
    unittest.main()

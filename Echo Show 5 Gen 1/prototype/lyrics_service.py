"""On-demand LRCLIB lookup for the current track; bounded volatile cache."""
from collections import OrderedDict
import json
import re
import threading
import time
import requests

URL = "https://lrclib.net/api/get"
LIMIT = 256 * 1024
MAX_LINES = 500
STAMP = re.compile(r"\[(\d{1,3}):([0-5]\d)(?:[.:](\d{1,3}))?\]")

def signature(item):
    if not isinstance(item, dict) or item.get("type") != "track" or item.get("is_local"):
        return None
    key = item.get("uri")
    artists = item.get("artists") or []
    album = item.get("album") or {}
    title = item.get("name")
    artist = artists[0].get("name") if isinstance(artists,list) and artists and isinstance(artists[0],dict) else None
    album_name = album.get("name") if isinstance(album,dict) else None
    duration = item.get("duration_ms")
    if not isinstance(key,str) or not re.fullmatch(r"spotify:track:[A-Za-z0-9]{1,64}",key):
        return None
    if not all(isinstance(v,str) and 0<len(v)<=512 for v in (title,artist)) or type(duration) is not int or not 0<duration<=86400000:
        return None
    return key, {"track_name":title,"artist_name":artist,"album_name":album_name[:512] if isinstance(album_name,str) else "", "duration":round(duration/1000)}

def parse_synced(value):
    if not isinstance(value,str):
        return []
    offset = re.search(r"(?im)^\[offset:([+-]?\d{1,7})\]\s*$",value)
    offset_ms = int(offset.group(1)) if offset else 0
    rows = []
    for line in value.splitlines():
        tags = list(STAMP.finditer(line))
        if not tags:
            continue
        text = line[tags[-1].end():].strip()[:1000]
        if not text:
            continue
        for tag in tags:
            minute,second,fraction = tag.groups()
            ms = (int(minute)*60+int(second))*1000+int((fraction or "").ljust(3,"0"))+offset_ms
            rows.append({"ms":max(0,ms),"text":text})
            if len(rows)>=MAX_LINES:
                break
        if len(rows)>=MAX_LINES:
            break
    rows.sort(key=lambda row:row["ms"])
    result=[]
    for row in rows:
        if result and result[-1]["ms"]==row["ms"]:
            result[-1]["text"]=(result[-1]["text"]+"\n"+row["text"])[:1000]
        else:
            result.append(row)
    return result

def normalize(data, duration):
    if not isinstance(data,dict):
        return {"status":"error"}
    actual=data.get("duration")
    if type(actual) not in (int,float) or not abs(actual-duration)<=2:
        return {"status":"missing"}
    if data.get("instrumental") is True:
        return {"status":"instrumental"}
    rows=parse_synced(data.get("syncedLyrics"))
    if rows:
        return {"status":"synced","lines":rows}
    plain=data.get("plainLyrics")
    if isinstance(plain,str) and plain.strip():
        return {"status":"plain","lines":[{"text":line[:1000]} for line in plain.splitlines()[:MAX_LINES]]}
    return {"status":"missing"}

def fetch(params):
    # No Spotify tokens, user/device IDs, redirects or user-provided URLs.
    with requests.Session() as session:
        session.trust_env=False
        with session.get(URL,params=params,headers={"User-Agent":"Spotify-Desk/1.0 (https://github.com/Cousinsuke/Spotify-Desk)","Accept":"application/json"},timeout=(3,5),allow_redirects=False,stream=True) as response:
            if response.status_code==404:
                return {"status":"missing"}
            if response.status_code!=200:
                return {"status":"error"}
            raw=bytearray()
            deadline=time.monotonic()+8
            for chunk in response.iter_content(8192):
                raw.extend(chunk)
                if len(raw)>LIMIT or time.monotonic()>deadline:
                    return {"status":"error"}
            return normalize(json.loads(raw),params["duration"])

class LyricsService:
    def __init__(self):
        self.lock=threading.Lock()
        self.cache=OrderedDict()
        self.busy=False
        self.retry_after=0

    def _work(self,key,params):
        try:
            result=fetch(params)
        except Exception:
            result={"status":"error"}
        with self.lock:
            now=time.monotonic()
            ttl=1800 if result["status"] in ("synced","plain","instrumental") else 300
            if result["status"]=="error":
                self.retry_after=now+120
                ttl=120
            self.cache[key]=(now+ttl,result)
            self.cache.move_to_end(key)
            while len(self.cache)>8:
                self.cache.popitem(last=False)
            self.busy=False

    def snapshot(self,key,params):
        with self.lock:
            now=time.monotonic()
            entry=self.cache.get(key)
            if entry and now<entry[0]:
                self.cache.move_to_end(key)
                return entry[1]
            if self.busy:
                return {"status":"pending"}
            if now<self.retry_after:
                return {"status":"error"}
            self.busy=True
            try:
                threading.Thread(target=self._work,args=(key,params),daemon=True).start()
            except RuntimeError:
                self.busy=False
                return {"status":"error"}
            return {"status":"pending"}

service=LyricsService()

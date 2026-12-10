"""Loopback-only, single-user Spotify preview. Private refresh-token cache; no LAN exposure."""
import base64
import hashlib
import logging
import json
import stat
import tempfile
import os
import re
import secrets
import time
import sys
from pathlib import Path
from urllib.parse import urlencode, urlparse
import requests
import weather_service
import glucose_service
import public_calendar_service
import system_service
import pc_client
import lyrics_service
from pc_protocol import command_body as pc_command_body
from datetime import datetime
from zoneinfo import ZoneInfo
from flask import Flask, jsonify, redirect, request, send_from_directory

HOST = "127.0.0.1"
PORT = 8765
ORIGIN = f"http://{HOST}:{PORT}"
REDIRECT = ORIGIN + "/spotify/callback"
SCOPES = "user-read-playback-state user-read-currently-playing user-modify-playback-state user-library-read user-library-modify"
EXTRA_SCOPES = "playlist-read-private playlist-read-collaborative playlist-modify-private playlist-modify-public user-read-recently-played user-top-read user-follow-read user-follow-modify"

def valid_scopes(value):
    if not isinstance(value,str) or len(value)>4096:
        return False
    granted=set(value.split())
    return set(SCOPES.split()) <= granted <= set((SCOPES+" "+EXTRA_SCOPES).split())
ROOT = Path(__file__).resolve().parent
CLIENT = os.environ.get("SPOTIPY_CLIENT_ID", "").strip()
TOKEN_PATH = ROOT / ".spotify_token.json"
refresh_retry_at = 0.0
app = Flask(__name__, static_folder=None)
token = None
spotify_health = ('authorized',0.0)
pending = None
backoff = 0.0
saved_cache = {}
playback_cache = None
devices_cache = None
last_snapshot = None
last_seen = None
resume_grace = 300
resume_blocked = False
logging.getLogger("werkzeug").disabled = True
DIAGNOSTICS = os.environ.get("DESK_SPOTIFY_DIAGNOSTICS") == "1"

def diagnostic(label, **fields):
    if DIAGNOSTICS:
        print("[spotify-diag] "+time.strftime("%H:%M:%S")+" "+label+" "+
              " ".join(f"{k}={v}" for k,v in fields.items()), flush=True)

class ApiError(Exception):
    def __init__(self, status, message):
        self.status, self.message = status, message

@app.before_request
def protect():
    if request.host != f"{HOST}:{PORT}":
        return jsonify(error="Invalid local host"), 403
    if request.path.startswith("/api/"):
        if request.headers.get("X-Desk-Preview") != "1" or request.headers.get("Sec-Fetch-Site") not in (None, "same-origin"):
            return jsonify(error="Local preview request required"), 403
        if request.method != "GET" and request.headers.get("Origin") != ORIGIN:
            return jsonify(error="Invalid request origin"), 403

@app.after_request
def headers(response):
    response.headers["Cache-Control"] = "no-store"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Content-Security-Policy"] = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https://i.scdn.co https://image-cdn-ak.spotifycdn.com https://image-cdn-fa.spotifycdn.com; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
    return response

@app.errorhandler(ApiError)
def api_error(e):
    return jsonify(error=e.message), e.status

def read_refresh():
    """Never follow symlinks, expose tokens, or accept another client's cache."""
    try:
        with os.fdopen(os.open(TOKEN_PATH, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK), "r", encoding="utf-8") as f:
            info = os.fstat(f.fileno())
            if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
                raise ValueError("Unsafe cache")
            data = json.loads(f.read(16384))
        if (isinstance(data, dict) and data.get("client_id") == CLIENT
                and valid_scopes(data.get("scopes")) and valid_secret(data.get("refresh_token"))):
            return {"refresh_token": data["refresh_token"], "expires_at": 0, "scopes":data["scopes"]}
    except FileNotFoundError:
        pass
    except (OSError, ValueError, UnicodeError):
        print("Spotify: private authorization cache could not be read; connect again.", flush=True)
    return None

def valid_secret(value):
    return isinstance(value, str) and 0 < len(value) <= 8192 and not any(c.isspace() or ord(c) < 32 for c in value)

def save_refresh(secret, scopes=None):
    """Atomic owner-only file; no access token or account data on disk."""
    scopes=SCOPES if scopes is None else scopes
    if not valid_scopes(scopes): return False
    tmp = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=TOKEN_PATH.parent,
                                         prefix=".cache-spotify-token-", delete=False) as f:
            tmp = Path(f.name)
            os.fchmod(f.fileno(), 0o600)
            json.dump({"client_id": CLIENT, "scopes": scopes, "refresh_token": secret}, f)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp, TOKEN_PATH)
        return True
    except OSError:
        print("Spotify: could not save private authorization; reconnect may be needed after restart.", flush=True)
        return False
    finally:
        if tmp is not None:
            try: tmp.unlink(missing_ok=True)
            except OSError: pass

def clear_refresh():
    try: TOKEN_PATH.unlink(missing_ok=True)
    except OSError:
        print("Spotify: could not remove expired authorization cache.", flush=True)

def exchange(data, requested_scopes=None):
    global token, refresh_retry_at
    refreshing = data.get("grant_type") == "refresh_token"
    if refreshing and time.monotonic() < refresh_retry_at:
        raise ApiError(503, "Spotify authorization temporarily unavailable; retrying automatically.")
    try:
        r = requests.post("https://accounts.spotify.com/api/token", data={**data,"client_id":CLIENT}, timeout=12, allow_redirects=False)
    except requests.RequestException:
        if refreshing: refresh_retry_at = time.monotonic() + 30
        raise ApiError(502,"Could not reach Spotify authorization server.")
    try: new = r.json()
    except ValueError: new = {}
    if not isinstance(new, dict): new = {}
    if refreshing and r.status_code == 400 and new.get("error") == "invalid_grant":
        token = None
        clear_refresh()
        refresh_retry_at = 0
        raise ApiError(401,"Spotify authorization expired or was revoked. Connect Spotify again.")
    if r.status_code != 200:
        if refreshing:
            try: delay = max(30, int(r.headers.get("Retry-After", "30")))
            except ValueError: delay = 30
            refresh_retry_at = time.monotonic() + delay
            raise ApiError(503,"Spotify authorization temporarily unavailable; retrying automatically.")
        raise ApiError(401,"Spotify authorization failed. Check Client ID, redirect URI and account access.")
    try:
        expiry = int(new.get("expires_in", 3600))
        if not valid_secret(new.get("access_token")) or expiry <= 0: raise ValueError()
    except (ValueError, TypeError, OverflowError):
        if refreshing: refresh_retry_at = time.monotonic() + 30
        raise ApiError(502,"Spotify returned an invalid authorization response.")
    secret = new.get("refresh_token") or (data.get("refresh_token") if refreshing else None)
    if not valid_secret(secret):
        if refreshing: refresh_retry_at = time.monotonic() + 30
        raise ApiError(502,"Spotify did not return a valid refresh token.")
    prior_scopes=(token or {}).get("scopes",SCOPES)
    expected=prior_scopes if refreshing else (requested_scopes or SCOPES)
    granted=new.get("scope",expected)
    if not valid_scopes(granted) or not set(granted.split()) <= set(expected.split()):
        if refreshing: refresh_retry_at=time.monotonic()+30
        raise ApiError(403,"Spotify did not grant the required playback permissions. Existing authorization has not been replaced.")
    token = {"access_token":new["access_token"],"refresh_token":secret,"expires_at":time.monotonic()+expiry,"scopes":granted}
    refresh_retry_at = 0
    if not refreshing or secret != data.get("refresh_token") or set(granted.split())!=set(prior_scopes.split()):
        if not save_refresh(secret,granted):
            # Preserve the prior cache on a failed atomic write.
            print("Spotify: authorization updated in memory only; reconnect may be needed after restart.",flush=True)

def spotify(method,path,params=None,body=None):
    global token,backoff
    if not token:
        raise ApiError(401,"Connect Spotify first.")
    if time.monotonic()<backoff:
        raise ApiError(429,"Spotify rate limit; waiting before retry.")
    if token["expires_at"]<time.monotonic()+60:
        if not token.get("refresh_token"):
            token=None
            raise ApiError(401,"Reconnect Spotify.")
        exchange({"grant_type":"refresh_token","refresh_token":token["refresh_token"]})
    try:
        r=requests.request(method,"https://api.spotify.com/v1"+path,params=params,json=body,headers={"Authorization":"Bearer "+token["access_token"]},timeout=10,allow_redirects=False)
    except requests.RequestException:
        raise ApiError(502,"Could not reach Spotify.")
    if path.startswith("/me/player"):
        diagnostic("upstream", method=method, endpoint=path, status=r.status_code)
    if r.status_code==429:
        try: delay=max(1,int(r.headers.get("Retry-After","30")))
        except ValueError: delay=30
        backoff=time.monotonic()+delay
        raise ApiError(429,"Spotify rate limit; waiting before retry.")
    if r.status_code==401:
        if token.get("refresh_token"):
            token["expires_at"]=0
            raise ApiError(401,"Spotify access expired; refreshing on the next request.")
        token=None
        raise ApiError(401,"Spotify session expired; reconnect.")
    if r.status_code>=400 or 300<=r.status_code<400:
        raise ApiError(r.status_code if r.status_code<600 and r.status_code>=400 else 502,"Spotify rejected the request ("+str(r.status_code)+"). Check Premium, app access and device support.")
    # Playback/library writes acknowledge success; their response body is not data.
    # Spotify may return 204, an empty response, or a non-JSON success body.
    if method.upper() != "GET" or r.status_code == 204 or not r.content.strip():
        return None
    try:
        return r.json()
    except ValueError:
        raise ApiError(502,"Spotify returned an unreadable playback response.")

@app.get("/spotify/login")
def login():
    global pending
    if request.headers.get("Sec-Fetch-Site") not in (None,"same-origin","none"):
        raise ApiError(403,"Open Spotify login from the local dashboard.")
    if not CLIENT: raise ApiError(400,"Start the server with your Spotify Client ID.")
    verifier=secrets.token_urlsafe(64)
    challenge=base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
    state=secrets.token_urlsafe(32)
    if request.args and (set(request.args)!={"expand"} or request.args.getlist("expand")!=["1"]):
        raise ApiError(400,"Invalid Spotify login option.")
    # Do not request extra permissions unless the local user explicitly chooses upgrade.
    expand=request.args.get("expand")=="1"
    scopes=SCOPES+" "+EXTRA_SCOPES if expand else (token or {}).get("scopes",SCOPES)
    pending=(state,verifier,time.monotonic()+600,scopes)
    params={"response_type":"code","client_id":CLIENT,"scope":scopes,"redirect_uri":REDIRECT,"state":state,"code_challenge_method":"S256","code_challenge":challenge}
    if expand: params["show_dialog"]="true"
    response = redirect("https://accounts.spotify.com/authorize?"+urlencode(params))
    response.set_cookie("desk_oauth_state",state,max_age=600,httponly=True,samesite="Lax",path="/spotify/callback")
    return response

@app.get("/spotify/callback")
def callback():
    global pending,playback_cache,devices_cache,last_snapshot,last_seen,resume_blocked
    item,pending=pending,None
    if not item or time.monotonic()>item[2] or not secrets.compare_digest(request.args.get("state",""),item[0]) or not secrets.compare_digest(request.cookies.get("desk_oauth_state",""),item[0]) or not request.args.get("code"):
        raise ApiError(400,"Authorization cancelled, expired or state mismatch. Open /spotify/login again.")
    exchange({"grant_type":"authorization_code","code":request.args["code"],"redirect_uri":REDIRECT,"code_verifier":item[1]},requested_scopes=item[3])
    saved_cache.clear()
    playback_cache=devices_cache=last_snapshot=last_seen=None
    resume_blocked=False
    response=redirect("/?live=1")
    response.delete_cookie("desk_oauth_state",path="/spotify/callback")
    return response

def player(force=False):
    global playback_cache
    now=time.monotonic()
    if not force and playback_cache and now-playback_cache[0]<1.5:
        return playback_cache[1]
    p=spotify("GET","/me/player") or {}
    d=p.get("device") or {}
    diagnostic("player", present=bool(p), item=bool(p.get("item")),
               playing=bool(p.get("is_playing")), device=bool(d.get("id")),
               restricted=bool(d.get("is_restricted")),
               same_last=bool(d.get("id") and last_snapshot and d["id"]==last_snapshot.get("deviceId")))
    playback_cache=(time.monotonic(),p)
    return p

def safe_art(item):
    imgs=(item.get("album") or {}).get("images") or item.get("images") or []
    for img in sorted(imgs,key=lambda i:abs((i.get("width") or 320)-320)):
        url=img.get("url","")
        parsed=urlparse(url)
        if parsed.scheme=="https" and parsed.hostname in {"i.scdn.co","image-cdn-ak.spotifycdn.com","image-cdn-fa.spotifycdn.com"}:
            return url
    return ""

def cached_saved_status(uri):
    entry=saved_cache.get(uri) if uri else None
    return entry[1] if entry and time.monotonic()-entry[0]<60 else None

def saved_status(uri):
    if not uri: return None
    now=time.monotonic()
    entry=saved_cache.get(uri)
    if entry and now-entry[0]<60: return entry[1]
    try:
        result=spotify("GET","/me/library/contains",{"uris":uri})
        value=result[0] if isinstance(result,list) and result and isinstance(result[0],bool) else None
    except ApiError as e:
        if e.status in (401,429): raise
        value=None
    saved_cache.clear()
    saved_cache[uri]=(now,value)
    return value

def volume_fields(device):
    """Report only validated upstream values; absent support is unknown, never true."""
    support=device.get("supports_volume")
    level=device.get("volume_percent")
    return {"supportsVolume":support if type(support) is bool else None,
            "volumePercent":level if type(level) is int and 0<=level<=100 else None}

def recovery_target(expected, rows):
    """Return verified, recent, or unavailable. Never guess another device."""
    if not isinstance(expected,str) or not expected:
        return None
    if any(row["active"] and row["id"]!=expected for row in rows):
        return None
    match=next((row for row in rows if row["id"]==expected),None)
    if match:
        return None if match["restricted"] else "verified"
    if (last_snapshot and last_snapshot.get("deviceId")==expected
        and last_snapshot.get("controllable") and last_seen is not None
        and time.monotonic()-last_seen<resume_grace and not resume_blocked):
        return "recent"
    return None

def diagnostic_track_sample(p):
    """Redacted, comparable sample; no device ID, title, URI or token."""
    item=p.get("item") or {}
    uri=item.get("uri")
    key=hashlib.sha256(uri.encode()).hexdigest()[:10] if isinstance(uri,str) and uri else None
    timestamp=p.get("timestamp")
    progress=p.get("progress_ms")
    device=p.get("device") or {}
    return {"track":key,"timestamp":timestamp if type(timestamp) is int else None,
            "progressMs":progress if type(progress) is int else None,
            "playing":p.get("is_playing") is True,
            "hasDevice":bool(device.get("id"))}

@app.get("/api/spotify/diagnostics/track")
def compare_track_sources():
    # Deliberately not in paired gateway allowlist. Existing loopback/header
    # protection applies. On-demand only; no background polling or writes.
    if request.remote_addr != HOST:
        raise ApiError(403,"Local diagnostics only.")
    if not token:
        raise ApiError(401,"Spotify not connected.")
    result={}
    raw={}
    for label,path in (("player","/me/player"),("currentlyPlaying","/me/player/currently-playing")):
        start=time.monotonic()
        try:
            p=spotify("GET",path) or {}
            raw[label]=p
            result[label]=diagnostic_track_sample(p)
        except ApiError as e:
            result[label]={"status":e.status}
            if e.status in (401,429):
                break
        result[label]["requestMs"]=int((time.monotonic()-start)*1000)
    a=(raw.get("player",{}).get("device") or {}).get("id")
    b=(raw.get("currentlyPlaying",{}).get("device") or {}).get("id")
    result["sameDevice"]=a==b if a and b else None
    return jsonify(result)

# Local on-demand capability checks, deliberately absent from the device gateway.
# Fixed, read-only requests; never return Spotify payloads, IDs or credentials.
CAPABILITY_PROBES = {
    "queue": ("/me/player/queue", {}, ("queue",)),
    "search": ("/search", {"q":"Sub Focus","type":"track","limit":1}, ("tracks","items")),
    "liked": ("/me/tracks", {"limit":1}, ("items",)),
    "albums": ("/me/albums", {"limit":1}, ("items",)),
    "playlists": ("/me/playlists", {"limit":1}, ("items",)),
    "recent": ("/me/player/recently-played", {"limit":1}, ("items",)),
    "top": ("/me/top/tracks", {"limit":1}, ("items",)),
    "artists": ("/me/following", {"type":"artist","limit":1}, ("artists","items")),
}

@app.get("/api/spotify/diagnostics/capability")
def spotify_capability():
    if request.remote_addr != HOST:
        raise ApiError(403,"Local diagnostics only.")
    name=request.args.get("feature")
    if set(request.args)!={"feature"} or len(request.args.getlist("feature"))!=1 or name not in CAPABILITY_PROBES:
        raise ApiError(400,"Unknown capability.")
    if not token:
        raise ApiError(401,"Spotify not connected.")
    path,params,keys=CAPABILITY_PROBES[name]
    try:
        result=spotify("GET",path,params)
    except ApiError as e:
        return jsonify(feature=name,status=e.status,available=False)
    if result is None:
        return jsonify(feature=name,status=204,available=True,items=None)
    for key in keys:
        result=result.get(key) if isinstance(result,dict) else None
    return jsonify(feature=name,status=200,available=isinstance(result,list),
                   items=len(result) if isinstance(result,list) else None)

def queue_track(item):
    if not isinstance(item,dict) or item.get("type") not in ("track","episode"):
        return None
    name=item.get("name")
    if not isinstance(name,str) or not name.strip(): return None
    artists=item.get("artists")
    artist=", ".join(a["name"][:160] for a in artists[:10] if isinstance(a,dict) and isinstance(a.get("name"),str)) if isinstance(artists,list) else ""
    if not artist and isinstance(item.get("show"),dict):
        artist=item["show"].get("name","")
    try: art=safe_art(item)
    except (TypeError,ValueError,AttributeError,KeyError): art=""
    return {"title":name[:240],"artist":artist[:240] if isinstance(artist,str) else "","art":art[:1024]}

@app.get("/api/spotify/queue")
def spotify_queue():
    if request.remote_addr != HOST or request.args:
        raise ApiError(403,"Local queue request required.")
    if not token: raise ApiError(401,"Spotify not connected.")
    result=spotify("GET","/me/player/queue")
    if result is None: return jsonify(current=None,queue=[])
    if not isinstance(result,dict) or not isinstance(result.get("queue"),list):
        raise ApiError(502,"Spotify returned an invalid queue.")
    def summary(item,position=None):
        row=queue_track(item)
        if not row:return None
        uri=item.get("uri")
        if isinstance(uri,str) and re.fullmatch(r"spotify:(track|episode):[A-Za-z0-9]{22}",uri) and not item.get("is_local"):
            row["uri"]=uri
            if position is not None:row["position"]=position
        return row
    rows=[row for row in (summary(item,i) for i,item in enumerate(result["queue"][:30])) if row]
    return jsonify(current=summary(result.get("currently_playing")),queue=rows)

# Small, account-session-bound in-memory cache. No listening history written to disk.
home_cache={}
HOME_SOURCES={
    "top":("/me/top/tracks",{"limit":12,"time_range":"short_term"},300),
    "recent":("/me/player/recently-played",{"limit":20},60),
}

def home_track(item):
    if not isinstance(item,dict) or item.get("type")!="track" or item.get("is_local") or item.get("is_playable") is False:
        return None
    uri=item.get("uri")
    if not isinstance(uri,str) or not re.fullmatch(r"spotify:track:[A-Za-z0-9]{22}",uri):
        return None
    row=queue_track(item)
    return {**row,"uri":uri} if row else None

def home_tracks(data,recent=False):
    if not isinstance(data,dict) or not isinstance(data.get("items"),list):
        raise ApiError(502,"Invalid Spotify Home response.")
    rows=[];seen=set()
    for raw in data["items"][:20]:
        item=raw.get("track") if recent and isinstance(raw,dict) else raw
        row=home_track(item)
        if row and row["uri"] not in seen:
            seen.add(row["uri"]);rows.append(row)
        if len(rows)>=12:break
    return rows

@app.get("/api/spotify/home/top")
@app.get("/api/spotify/home/recent")
def spotify_home():
    if request.remote_addr!=HOST or request.args:
        raise ApiError(403,"Local Spotify Home request required.")
    if not token:
        home_cache.clear()
        raise ApiError(401,"Spotify not connected.")
    source=request.path.rsplit("/",1)[-1]
    path,params,ttl=HOME_SOURCES[source]
    cached=home_cache.get(source)
    if cached and cached[0] is token and time.monotonic()-cached[1]<ttl:
        return jsonify(items=cached[2])
    rows=home_tracks(spotify("GET",path,params),source=="recent")
    home_cache[source]=(token,time.monotonic(),rows)
    return jsonify(items=rows)

SEARCH_TYPES=("track","artist","album","playlist")

def search_summary(item,kind):
    if not isinstance(item,dict) or item.get("type")!=kind:
        return None
    if kind=="track":
        row=home_track(item)
        return {**row,"kind":kind} if row else None
    uri=item.get("uri");name=item.get("name")
    if (not isinstance(uri,str) or not re.fullmatch(r"spotify:"+kind+r":[A-Za-z0-9]{22}",uri)
            or not isinstance(name,str) or not name.strip()):
        return None
    artists=item.get("artists")
    subtitle=", ".join(a["name"][:160] for a in artists[:10] if isinstance(a,dict) and isinstance(a.get("name"),str)) if isinstance(artists,list) else ""
    if kind=="playlist" and isinstance(item.get("owner"),dict):
        subtitle=item["owner"].get("display_name") or ""
    try: art=safe_art(item)
    except (TypeError,ValueError,AttributeError,KeyError): art=""
    return {"kind":kind,"uri":uri,"title":name[:240],"artist":subtitle[:240] if isinstance(subtitle,str) else "","art":art[:1024]}

@app.get("/api/spotify/search")
def spotify_search():
    if request.remote_addr!=HOST:
        raise ApiError(403,"Local search request required.")
    q=request.args.get("q","").strip()
    if (set(request.args)!={"q"} or len(request.args.getlist("q"))!=1
            or not 1<=len(q)<=100 or any(ord(c)<32 or ord(c)==127 for c in q)):
        raise ApiError(400,"Invalid search query.")
    if not token:raise ApiError(401,"Spotify not connected.")
    data=spotify("GET","/search",{"q":q,"type":",".join(SEARCH_TYPES),"limit":10})
    if not isinstance(data,dict):raise ApiError(502,"Invalid search response.")
    results={}
    for kind in SEARCH_TYPES:
        section=data.get(kind+"s")
        items=section.get("items") if isinstance(section,dict) else None
        if not isinstance(items,list):
            results[kind]=[];continue
        rows=[];seen=set()
        for item in items[:10]:
            row=search_summary(item,kind)
            if row and row["uri"] not in seen:
                rows.append(row);seen.add(row["uri"])
        results[kind]=rows
    return jsonify(results=results)

def catalogue_query(path,args):
    kind=args.get("kind","")
    library=path=="/api/spotify/library"
    allowed={"liked","album","playlist","artist"} if library else {"album","playlist","artist"}
    if kind not in allowed:
        raise ValueError("Invalid catalogue kind")
    keys={"kind","after"} if library and kind=="artist" else {"kind","offset"}
    if not library:keys.add("id")
    if set(args)-keys or any(len(args.getlist(k))!=1 for k in args):
        raise ValueError("Invalid catalogue query")
    result={"kind":kind}
    if not library:
        ident=args.get("id","")
        if not re.fullmatch(r"[A-Za-z0-9]{22}",ident):raise ValueError("Invalid catalogue ID")
        result["id"]=ident
    if "after" in args:
        cursor=args["after"]
        if not re.fullmatch(r"[A-Za-z0-9]{22}",cursor):raise ValueError("Invalid cursor")
        result["after"]=cursor
    if "offset" in args:
        offset=args["offset"]
        page_size=10 if not library and kind=="artist" else 20
        if not re.fullmatch(r"[0-9]{1,5}",offset) or int(offset)>10000 or int(offset)%page_size:
            raise ValueError("Invalid offset")
        result["offset"]=str(int(offset))
    return result

def collection_body(value):
    if not isinstance(value,dict) or type(value.get("shuffle")) is not bool:
        raise ValueError("Invalid collection")
    if set(value)=={"context","shuffle"}:
        context=value["context"]
        if not isinstance(context,str) or not re.fullmatch(r"spotify:(album|artist|playlist):[A-Za-z0-9]{22}",context):
            raise ValueError("Invalid context")
        return {"context_uri":context}
    if set(value)=={"uris","shuffle"}:
        uris=value["uris"]
        if not isinstance(uris,list) or not 1<=len(uris)<=20 or any(not isinstance(u,str) or not re.fullmatch(r"spotify:track:[A-Za-z0-9]{22}",u) for u in uris):
            raise ValueError("Invalid track collection")
        return {"uris":uris}
    raise ValueError("Invalid collection")

@app.get("/api/spotify/library")
@app.get("/api/spotify/detail")
def spotify_catalogue():
    if request.remote_addr!=HOST:raise ApiError(403,"Local catalogue request required.")
    try:query=catalogue_query(request.path,request.args)
    except ValueError:raise ApiError(400,"Invalid catalogue request.")
    if not token:raise ApiError(401,"Spotify not connected.")
    kind=query["kind"];ident=query.get("id");offset=int(query.get("offset",0))
    page_size=10 if ident and kind=="artist" else 20
    params={"limit":page_size,"offset":offset}
    wrap=None;result_kind=kind
    if ident:
        if kind=="artist":
            path="/artists/"+ident+"/albums";result_kind="album"
        elif kind=="album":
            path="/albums/"+ident+"/tracks";result_kind="track"
        else:
            path="/playlists/"+ident+"/items";result_kind="track";wrap="item"
    elif kind=="artist":
        path="/me/following";params={"type":"artist","limit":20}
        if "after" in query:params["after"]=query["after"]
    elif kind=="liked":
        path="/me/tracks";wrap="track";result_kind="track"
    elif kind=="album":
        path="/me/albums";wrap="album"
    else:path="/me/playlists"
    try:data=spotify("GET",path,params)
    except ApiError as e:
        if ident and kind=="playlist" and e.status==403:
            return jsonify(items=[],nextOffset=None,nextAfter=None,restricted=True)
        raise
    if not ident and kind=="artist" and isinstance(data,dict):data=data.get("artists")
    if not isinstance(data,dict) or not isinstance(data.get("items"),list):
        raise ApiError(502,"Invalid catalogue response.")
    rows=[]
    for position,raw in enumerate(data["items"][:page_size],start=offset):
        if wrap and isinstance(raw,dict):
            item=raw.get(wrap)
            if wrap=="item" and item is None:item=raw.get("track")
        else:item=raw
        row=search_summary(item,result_kind)
        if row:
            if ident and kind=="playlist":row["position"]=position
            rows.append(row)
    cursor=None
    if not ident and kind=="artist" and data.get("next") and isinstance(data.get("cursors"),dict):
        after=data["cursors"].get("after")
        if isinstance(after,str) and re.fullmatch(r"[A-Za-z0-9]{22}",after) and after!=query.get("after"):cursor=after
    more=bool(data.get("next"))
    if ident and kind=="artist":
        # Artist pagination metadata may be incomplete. Advance only on
        # a non-empty page with a provider hint or a full page. Never
        # follow provider URLs; an empty page ends the sequence.
        count=len(data["items"])
        total=data.get("total")
        more=count>0 and (more or (type(total) is int and total>offset+page_size) or count>=page_size)
    next_offset=offset+page_size if more and offset+page_size<=10000 and (ident or kind!="artist") else None
    return jsonify(items=rows,nextOffset=next_offset,nextAfter=cursor,restricted=False)

def playlist_edit_body(data):
    if not isinstance(data,dict):raise ValueError("Invalid playlist request")
    action=data.get("action")
    fields={"create":{"action","name","description","public"},
            "details":{"action","id","name","description","public"},
            "add":{"action","id","uri"},
            "remove":{"action","id","uri","snapshot"},
            "reorder":{"action","id","start","before","snapshot"},
            "liked":{"action","uri","saved"}}
    if not isinstance(action,str) or action not in fields or set(data)!=fields[action]:
        raise ValueError("Invalid playlist action")
    if "id" in data and (not isinstance(data["id"],str) or not re.fullmatch(r"[A-Za-z0-9]{22}",data["id"])):
        raise ValueError("Invalid playlist ID")
    if "uri" in data and (not isinstance(data["uri"],str) or not re.fullmatch(r"spotify:track:[A-Za-z0-9]{22}",data["uri"])):
        raise ValueError("Invalid track URI")
    if action in ("create","details"):
        if not isinstance(data["name"],str) or not 1<=len(data["name"].strip())<=100 or not isinstance(data["description"],str) or len(data["description"])>250 or type(data["public"]) is not bool:
            raise ValueError("Invalid playlist details")
    if "snapshot" in data and (not isinstance(data["snapshot"],str) or not 1<=len(data["snapshot"])<=256 or not re.fullmatch(r"[A-Za-z0-9+/=_-]+",data["snapshot"])):
        raise ValueError("Invalid playlist version")
    if action=="reorder":
        if any(type(data[k]) is not int or not 0<=data[k]<=10000 for k in ("start","before")) or data["before"] in (data["start"],data["start"]+1):
            raise ValueError("Invalid reorder positions")
    if action=="liked" and type(data["saved"]) is not bool:raise ValueError("Explicit liked state required")
    return data

def playlist_info_query(args):
    ident=args.get("id","")
    if set(args)!={"id"} or len(args.getlist("id"))!=1 or not re.fullmatch(r"[A-Za-z0-9]{22}",ident):
        raise ValueError("Invalid playlist ID")
    return {"id":ident}

def playlist_membership_query(args):
    ident=args.get("id","");uri=args.get("uri","");offset=args.get("offset","0")
    if set(args)-{"id","uri","offset"} or any(len(args.getlist(k))!=1 for k in args) or not re.fullmatch(r"[A-Za-z0-9]{22}",ident) or not re.fullmatch(r"spotify:track:[A-Za-z0-9]{22}",uri) or not re.fullmatch(r"[0-9]{1,5}",offset) or int(offset)>10000 or int(offset)%20:
        raise ValueError("Invalid membership query")
    return {"id":ident,"uri":uri,"offset":str(int(offset))}

@app.get("/api/spotify/playlist-membership")
def playlist_membership():
    if request.remote_addr!=HOST:raise ApiError(403,"Local playlist request required.")
    try:q=playlist_membership_query(request.args)
    except ValueError:raise ApiError(400,"Invalid membership query.")
    offset=int(q["offset"])
    data=spotify("GET","/playlists/"+q["id"]+"/items",{"limit":20,"offset":offset})
    if not isinstance(data,dict) or not isinstance(data.get("items"),list):
        raise ApiError(502,"Invalid playlist response.")
    rows=data["items"][:20]
    for row in rows:
        item=(row.get("item") or row.get("track")) if isinstance(row,dict) else None
        if isinstance(item,dict) and item.get("uri")==q["uri"]:
            return jsonify(found=True,nextOffset=None,complete=True)
    total=data.get("total")
    more=bool(data.get("next")) or len(rows)==20 or (type(total) is int and total>offset+len(rows))
    if more:
        return jsonify(found=False,nextOffset=offset+20 if rows and offset+20<=10000 else None,complete=False)
    return jsonify(found=False,nextOffset=None,complete=True)

@app.get("/api/spotify/playlist-info")
def playlist_info():
    if request.remote_addr!=HOST:raise ApiError(403,"Local playlist request required.")
    try:ident=playlist_info_query(request.args)["id"]
    except ValueError:raise ApiError(400,"Invalid playlist ID.")
    data=spotify("GET","/playlists/"+ident)
    if not isinstance(data,dict):raise ApiError(502,"Invalid playlist response.")
    snapshot=data.get("snapshot_id")
    items=data.get("items")
    # Access to items is a prerequisite, not a guarantee of write permission.
    editable=isinstance(items,dict) and isinstance(snapshot,str) and bool(re.fullmatch(r"[A-Za-z0-9+/=_-]{1,256}",snapshot))
    return jsonify(name=str(data.get("name") or "")[:100],description=(data.get("description") or "")[:250] if isinstance(data.get("description"),str) else "",
                   public=data.get("public") if type(data.get("public")) is bool else None,
                   snapshot=snapshot if editable else None,editable=editable)

@app.post("/api/spotify/playlist-edit")
def playlist_edit():
    if request.remote_addr!=HOST or request.args:raise ApiError(403,"Local playlist request required.")
    try:data=playlist_edit_body(request.get_json(silent=True))
    except ValueError:raise ApiError(400,"Invalid playlist edit.")
    action=data["action"]
    if action=="liked":
        spotify("PUT" if data["saved"] else "DELETE","/me/library",{"uris":data["uri"]})
        saved_cache.pop(data["uri"],None)
    elif action in ("create","details"):
        body={"name":data["name"].strip(),"description":data["description"],"public":data["public"]}
        if action=="create":spotify("POST","/me/playlists",body=body)
        else:spotify("PUT","/playlists/"+data["id"],body=body)
    else:
        path="/playlists/"+data["id"]+"/items"
        if action=="add":spotify("POST",path,body={"uris":[data["uri"]]})
        elif action=="remove":spotify("DELETE",path,body={"items":[{"uri":data["uri"]}],"snapshot_id":data["snapshot"]})
        elif action=="reorder":spotify("PUT",path,body={"range_start":data["start"],"insert_before":data["before"],"range_length":1,"snapshot_id":data["snapshot"]})
    return jsonify(ok=True)

@app.get("/api/spotify/state")
def state():
    global last_snapshot,last_seen,resume_blocked,spotify_health
    if not token:
        spotify_health=('disconnected',time.monotonic())
        last_snapshot=last_seen=None
        resume_blocked=False
        return jsonify(connected=False,saved=None)
    try:
        p=player(request.args.get("fresh")=="1")
        cached=playback_cache
        sample_at=cached[0] if cached and cached[1] is p else time.monotonic()
        item=p.get("item") or {}
        d=p.get("device") or {}
        if not item and not d.get("id"):
            # A no-content playback response does not prove the account disconnected.
            # Keep one last track, marked historical, and verify its device independently.
            last=last_snapshot or {}
            expected=last.get("deviceId")
            rows=devices() if expected else []
            recovery=recovery_target(expected,rows)
            diagnostic("inactive", recovery=recovery or "none", blocked=resume_blocked,
                       remembered=bool(expected))
            if recovery=="verified":
                last_seen=time.monotonic()
                resume_blocked=False
            match=next((row for row in rows if row["id"]==expected),None) if recovery=="verified" else None
            spotify_health=('inactive',time.monotonic())
            return jsonify(**{**last,"connected":True,"playing":False,"inactive":True,
                "controllable":bool(recovery),"recovery":recovery,
                "device":(match["name"] if match else last.get("device")) if recovery else None,
                "deviceId":expected if recovery else None,"saved":None,"sampleAgeMs":0,"supportsVolume":None,"volumePercent":None,"disallows":{"seeking":True,
                "pausing":True,"skipping_prev":recovery=="recent","skipping_next":recovery=="recent",
                "toggling_shuffle":True,"toggling_repeat_context":True}})
        uri=item.get("uri") if item.get("type")=="track" and not item.get("is_local") else None
        disallows=(p.get("actions") or {}).get("disallows") or p.get("actions") or {}
        snapshot=dict(connected=True,title=item.get("name"),artist=", ".join(a.get("name","") for a in item.get("artists",[])),art=safe_art(item),uri=uri,trackKey=item.get("uri") if isinstance(item.get("uri"),str) and len(item["uri"])<=512 else None,position=max(0,(p.get("progress_ms") or 0)//1000),positionMs=max(0,p.get("progress_ms") or 0),duration=max(0,(item.get("duration_ms") or 0)//1000),playing=bool(p.get("is_playing")),device=d.get("name"),deviceId=d.get("id"),controllable=bool(d.get("id") and not d.get("is_restricted")),shuffle=bool(p.get("shuffle_state")),repeat=p.get("repeat_state","off"),saved=cached_saved_status(uri) if request.args.get("fast")=="1" else saved_status(uri),disallows=disallows,inactive=False,**volume_fields(d))
        snapshot["sampleAgeMs"]=max(0,min(15000,int((time.monotonic()-sample_at)*1000)))
        if item and d.get("id"):
            last_snapshot=snapshot.copy()
            last_seen=time.monotonic() if snapshot["controllable"] else None
            resume_blocked=False
        elif d.get("id") and last_snapshot and d.get("id")!=last_snapshot.get("deviceId"):
            last_snapshot=last_seen=None
            resume_blocked=False
        spotify_health=('connected',time.monotonic())
        return jsonify(**snapshot)
    except ApiError as e:
        spotify_health=('error' if token else 'disconnected',time.monotonic())
        if not token:last_snapshot=last_seen=None
        return jsonify(connected=bool(token),saved=None,error=e.message)


def devices(force=False):
    global devices_cache
    now=time.monotonic()
    if not force and devices_cache and now-devices_cache[0]<5:return devices_cache[1]
    result=spotify("GET","/me/player/devices") or {}
    rows=[{"id":d.get("id"),"name":d.get("name","Device"),"active":bool(d.get("is_active")),"restricted":bool(d.get("is_restricted")),"type":d.get("type") if isinstance(d.get("type"),str) else None,**volume_fields(d)} for d in result.get("devices",[])]
    expected=(last_snapshot or {}).get("deviceId")
    diagnostic("devices", count=len(rows), active=sum(bool(row["active"]) for row in rows),
               last_present=bool(expected and any(row["id"]==expected for row in rows)),
               other_active=any(row["active"] and row["id"]!=expected for row in rows))
    devices_cache=(now,rows)
    return rows

@app.get("/api/spotify/lyrics")
def lyrics_state():
    if request.remote_addr != HOST or request.args:
        return jsonify(error="Local current-track lyrics access only"),403
    cached=playback_cache
    if not token or spotify_health[0]!="connected" or not cached or time.monotonic()-cached[0]>20:
        return jsonify(status="unavailable",trackKey=None)
    playback=cached[1]
    match=lyrics_service.signature(playback.get("item"))
    if not match or not (playback.get("device") or {}).get("id"):
        return jsonify(status="unavailable",trackKey=None)
    key,params=match
    return jsonify(trackKey=key,**lyrics_service.service.snapshot(key,params))

@app.get("/api/spotify/devices")
def list_devices():
    return jsonify(devices=devices())

def queue_next_body(data):
    value=data.get("value");uri=data.get("uri");device=data.get("device")
    if any(not isinstance(v,str) or not re.fullmatch(r"spotify:(track|episode):[A-Za-z0-9]{22}",v) for v in (value,uri)) or value==uri or not isinstance(device,str) or not 0<len(device)<=256:
        raise ValueError("Invalid queued track or device")
    return data

@app.post("/api/spotify/command")
def command():
    global playback_cache,devices_cache,last_snapshot,last_seen,resume_blocked
    data=request.get_json(silent=True)
    if not isinstance(data,dict):raise ApiError(400,"Invalid command.")
    a,v=data.get("action"),data.get("value")
    if a not in ("device","save","toggle","next","previous","seek","shuffle","repeat","volume","play_track","play_track_selected","play_collection","play_collection_selected","queue_next"):
        raise ApiError(400,"Invalid command.")
    diagnostic("command", action=a, desired=v if a=="toggle" and type(v) is bool else "-")
    if a=="queue_next":
        try:queue_next_body(data)
        except ValueError:raise ApiError(400,"Invalid queued track or device.")
        expected=data["device"]
        p=player(True);playback_cache=None;d=p.get("device") or {}
        if d.get("id")!=expected or d.get("is_active") is not True or d.get("is_restricted") or (p.get("item") or {}).get("uri")!=data["uri"]:
            raise ApiError(409,"Playback changed. Select the queued song again.")
        actions=p.get("actions") or {};disallows=actions.get("disallows") or actions
        if disallows.get("skipping_next"):raise ApiError(409,"Spotify cannot skip on this device.")
        queue=spotify("GET","/me/player/queue")
        entries=queue.get("queue") if isinstance(queue,dict) else None
        current=queue.get("currently_playing") if isinstance(queue,dict) else None
        if not isinstance(current,dict) or current.get("uri")!=data["uri"] or not isinstance(entries,list) or not entries or not isinstance(entries[0],dict) or entries[0].get("uri")!=v or entries[0].get("is_local"):
            raise ApiError(409,"Queue changed. Select the queued song again.")
        spotify("POST","/me/player/next",{"device_id":expected})
        playback_cache=None
        return jsonify(ok=True)
    if a in ("play_collection","play_collection_selected"):
        expected=data.get("device")
        try:body=collection_body(v)
        except ValueError:raise ApiError(400,"Invalid collection.")
        if not isinstance(expected,str) or not 0<len(expected)<=256:
            raise ApiError(400,"Invalid device.")
        if a=="play_collection_selected":
            if not any(d["id"]==expected and not d["restricted"] for d in devices(True)):
                raise ApiError(409,"Selected playback device is no longer available.")
        else:
            p=player(True);playback_cache=None;d=p.get("device") or {}
            if d.get("id")!=expected or d.get("is_active") is not True or d.get("is_restricted"):
                raise ApiError(409,"Select an active playback device first.")
        spotify("PUT","/me/player/play",{"device_id":expected},body)
        playback_cache=devices_cache=None
        if last_snapshot and last_snapshot.get("deviceId")!=expected:last_snapshot=last_seen=None
        resume_blocked=False
        # The play request has already succeeded. Report a separate shuffle failure
        # without retrying play or claiming the shuffle was accepted.
        try:spotify("PUT","/me/player/shuffle",{"device_id":expected,"state":str(v["shuffle"]).lower()})
        except ApiError:return jsonify(ok=True,shuffleConfirmed=False)
        return jsonify(ok=True,shuffleConfirmed=True)
    if a in ("play_track","play_track_selected"):
        expected=data.get("device")
        if (not isinstance(v,str) or not re.fullmatch(r"spotify:track:[A-Za-z0-9]{22}",v)
                or not isinstance(expected,str) or not 0<len(expected)<=256):
            raise ApiError(400,"Invalid track or device.")
        if a=="play_track_selected":
            # Only an explicit device selection may start on an idle device.
            if not any(d["id"]==expected and not d["restricted"] for d in devices(True)):
                raise ApiError(409,"Selected playback device is no longer available.")
        else:
            p=player(True);playback_cache=None;d=p.get("device") or {}
            if d.get("id")!=expected or d.get("is_active") is not True or d.get("is_restricted"):
                raise ApiError(409,"Select an active playback device first.")
        spotify("PUT","/me/player/play",{"device_id":expected},{"uris":[v]})
        playback_cache=devices_cache=None
        if a=="play_track_selected" and last_snapshot and last_snapshot.get("deviceId")!=expected:
            last_snapshot=last_seen=None
        resume_blocked=False
        return jsonify(ok=True)
    if a=="volume":
        expected=data.get("device")
        if (type(v) is not int or not -25<=v<=25 or v==0 or v%5!=0
                or not isinstance(expected,str) or not 0<len(expected)<=256):
            raise ApiError(400,"Invalid volume adjustment.")
        p=player(True); playback_cache=None; d=p.get("device") or {}
        if d.get("id")!=expected or d.get("is_active") is not True or d.get("is_restricted"):
            raise ApiError(409,"Active playback device changed or is unavailable.")
        fields=volume_fields(d)
        if fields["supportsVolume"] is not True or fields["volumePercent"] is None:
            raise ApiError(409,"Remote volume is unavailable for this device.")
        level=max(0,min(100,fields["volumePercent"]+v))
        if level!=fields["volumePercent"]:
            spotify("PUT","/me/player/volume",{"device_id":expected,"volume_percent":level})
        devices_cache=None
        diagnostic("command_ack", action=a)
        return jsonify(ok=True,requestedVolume=level)
    if a=="device":
        if not isinstance(v,str) or not any(d["id"]==v and not d["restricted"] for d in devices(True)):
            raise ApiError(400,"Device no longer available.")
        spotify("PUT","/me/player",body={"device_ids":[v],"play":False})
        devices_cache=None
        if last_snapshot and last_snapshot.get("deviceId")!=v:
            last_snapshot=last_seen=None
        resume_blocked=False
    else:
        p=player(True); playback_cache=None; d=p.get("device") or {};item=p.get("item") or {}
        if a=="save":
            uri=item.get("uri")
            if not isinstance(uri,str) or not re.fullmatch(r"spotify:track:[A-Za-z0-9]+",uri) or uri!=data.get("uri") or item.get("is_local"):
                raise ApiError(409,"Track changed or cannot be saved.")
            current=saved_status(uri)
            if current is None:raise ApiError(409,"Saved state unavailable.")
            spotify("DELETE" if current else "PUT","/me/library",{"uris":uri})
            saved_cache.pop(uri,None)
        else:
            expected=data.get("device")
            recovery=None
            if d.get("id"):
                if d.get("is_restricted") or d["id"]!=expected:
                    raise ApiError(409,"Active device changed. Select the intended playback device again.")
            else:
                # Never silently target a different device, or infer a track when absent.
                if p.get("is_playing") or not isinstance(expected,str) or not expected or a not in ("toggle","next","previous") or (a=="toggle" and v is not True):
                    raise ApiError(409,"No active playback. Open Spotify on your device or select it again.")
                rows=devices(True)
                recovery=recovery_target(expected,rows)
                if not recovery or (recovery=="recent" and not (a=="toggle" and v is True)):
                    raise ApiError(409,"Playback device is unavailable or changed. Open Spotify on it or select it again.")
            params={"device_id":expected}
            if a=="toggle":
                # Explicit requested state avoids an inverted toggle on a delayed read.
                desired=v if type(v) is bool else not bool(p.get("is_playing"))
                if not d.get("id") or desired!=bool(p.get("is_playing")):
                    try:
                        spotify("PUT","/me/player/"+("play" if desired else "pause"),params)
                    except ApiError as e:
                        if recovery=="recent" and e.status in (403,404):
                            resume_blocked=True
                            devices_cache=None
                            raise ApiError(e.status,"Spotify cannot reach the last device. Open Spotify on it, then select it again.")
                        raise
                if not desired and last_snapshot and last_snapshot.get("deviceId")==expected:
                    last_snapshot["playing"]=False
                    if item.get("uri")==last_snapshot.get("uri") and isinstance(p.get("progress_ms"),int):
                        last_snapshot["positionMs"]=max(0,p["progress_ms"])
                        last_snapshot["position"]=last_snapshot["positionMs"]//1000
                    if d.get("id"):
                        last_seen=time.monotonic()
            elif a in ("next","previous"):spotify("POST","/me/player/"+a,params)
            elif a=="seek":
                if type(v) not in (int,float) or not 0<=v<=((item.get("duration_ms") or 0)/1000) or item.get("uri")!=data.get("uri"):raise ApiError(400,"Invalid seek or track changed.")
                spotify("PUT","/me/player/seek",{**params,"position_ms":int(v*1000)})
            elif a=="shuffle":spotify("PUT","/me/player/shuffle",{**params,"state":str(not p.get("shuffle_state")).lower()})
            elif a=="repeat":spotify("PUT","/me/player/repeat",{**params,"state":{"off":"context","context":"track","track":"off"}.get(p.get("repeat_state"),"off")})
            else:raise ApiError(400,"Unknown command.")
    playback_cache=None
    diagnostic("command_ack", action=a)
    return jsonify(ok=True)

@app.get("/api/pc/state")
def pc_state():
    if request.remote_addr != HOST or request.args:
        raise ApiError(403, "Local PC state access only.")
    state = pc_client.snapshot()
    uri = state.pop("spotifyUri", "")
    state["saved"] = None
    if uri and token and state.get("connected") and state.get("canControl"):
        try:
            state["saved"] = saved_status(uri)
        except ApiError:
            pass
    return jsonify(state)

@app.post("/api/pc/command")
def pc_command():
    if request.remote_addr != HOST or request.args:
        raise ApiError(403, "Local PC command access only.")
    try:
        data = pc_command_body(request.get_json(silent=True))
    except ValueError:
        raise ApiError(400, "Invalid PC command.")
    if data["action"] == "save":
        state = pc_client.snapshot()
        uri = state.get("spotifyUri")
        from pc_protocol import spotify_uri
        if not state.get("connected") or not state.get("canControl") or state.get("trackKey") != data["trackKey"] or not spotify_uri(uri):
            raise ApiError(409, "PC track changed or cannot be saved.")
        if not token:
            raise ApiError(409, "Spotify library unavailable.")
        spotify("PUT" if data["value"] else "DELETE", "/me/library", {"uris":uri})
        saved_cache.pop(uri,None)
        return jsonify(ok=True)
    if not pc_client.command(data):
        raise ApiError(409, "PC command not confirmed; refresh and try again.")
    return jsonify(ok=True)

@app.get("/api/glucose")
def glucose_state():
    if request.remote_addr != HOST:
        return jsonify(error="Local glucose access only"),403
    return jsonify(glucose_service.service.snapshot())

@app.get("/api/calendar")
def calendar_state():
    if request.remote_addr != HOST:
        return jsonify(error="Local calendar access only"),403
    try:
        return jsonify(public_calendar_service.service.snapshot(request.args.get("month","")))
    except ValueError:
        return jsonify(error="Invalid calendar month"),400

@app.get("/api/sports/f1")
def f1_state():
    if request.remote_addr != HOST:
        return jsonify(error="Local F1 access only"),403
    from f1_service import VIEWS, snapshot
    if set(request.args)!={"view"} or len(request.args.getlist("view"))!=1 or request.args["view"] not in VIEWS:
        return jsonify(error="Invalid F1 view"),400
    return jsonify(snapshot(request.args["view"]))

# Home Assistant is on the same host. Only a fixed page ID may be queued.
DESK_PAGES = frozenset(("home", "spotify", "weather", "glucose", "calendar", "f1", "system", "settings"))
DESK_NAV_TTL = 90
desk_navigation = None

@app.route("/api/desk/navigation", methods=["GET", "POST"])
def desk_navigation_state():
    global desk_navigation
    if request.remote_addr != HOST:
        raise ApiError(403, "Local navigation access only")
    if request.args:
        raise ApiError(400, "Unexpected navigation query")
    if request.method == "POST":
        if request.content_length is None or request.content_length > 256:
            raise ApiError(400, "Invalid navigation body size")
        data = request.get_json(silent=True)
        if not isinstance(data, dict) or set(data) != {"page"} or not isinstance(data["page"], str) or data["page"] not in DESK_PAGES:
            raise ApiError(400, "Invalid dashboard page")
        desk_navigation = {"id": secrets.token_hex(16), "page": data["page"],
                           "expires": time.monotonic() + DESK_NAV_TTL}
        return jsonify(ok=True, queued=True, page=data["page"])
    if desk_navigation is None or time.monotonic() >= desk_navigation["expires"]:
        desk_navigation = None
        return jsonify(command=None)
    return jsonify(command={key: desk_navigation[key] for key in ("id", "page")})

@app.get("/api/system")
def system_state():
    if request.remote_addr != HOST:
        return jsonify(error="Local system access only"),403
    spotify_status = "disconnected" if not token else spotify_health[0] if time.monotonic()-spotify_health[1]<30 else "authorized"
    month=datetime.now(ZoneInfo("Europe/London")).strftime("%Y-%m-01")
    services={"server":"fresh","spotify":spotify_status,
              "weather":weather_service.snapshot()["status"],
              "glucose":glucose_service.service.snapshot()["status"],
              "calendar":public_calendar_service.service.snapshot(month)["status"]}
    return jsonify(hardware=system_service.hardware.snapshot(ROOT),services=services)

@app.get("/api/weather")
def weather_state():return jsonify(weather_service.snapshot())

@app.get("/")
def index():return send_from_directory(ROOT,"index.html")

@app.get("/<name>")
def asset(name):
    if name not in {"style.css","app.js","spotify-preview.js","spotify-live.js","playback-clock.js","album-palette.js","weather-preview.js","weather-live.js","glucose-chart.js","glucose-preview.js","glucose-live.js","favicon.svg","weather-sky.svg","f1-app.js"}:return "",404
    return send_from_directory(ROOT,name)

def run_server(production=False):
    global token
    if not re.fullmatch(r"[A-Za-z0-9]{16,128}",CLIENT):
        raise SystemExit("Set SPOTIPY_CLIENT_ID locally before starting.")
    token = read_refresh()
    print("Local Spotify test: "+ORIGIN+"/?live=1 (saved authorization restored)" if token else "Local Spotify test: "+ORIGIN+"/?live=1 (connect Spotify once)",flush=True)
    if production:
        from waitress import serve
        # One request worker preserves the existing single-threaded Spotify state.
        # Weather/Glucose/Calendar retain their independent bounded background fetches.
        serve(app,host=HOST,port=PORT,threads=1,connection_limit=64,
              channel_timeout=60,max_request_header_size=32768,
              max_request_body_size=65536,clear_untrusted_proxy_headers=True,
              expose_tracebacks=False)
    else:
        app.run(host=HOST,port=PORT,debug=False,use_reloader=False,threaded=False)

if __name__=="__main__":
    if sys.argv[1:] not in ([], ["--production"]):
        raise SystemExit("Usage: live_server.py [--production]")
    run_server(production=bool(sys.argv[1:]))

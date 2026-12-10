"""Run locally using the preview virtual environment. No network or credentials."""
import unittest
import json
from pathlib import Path
import tempfile
from unittest.mock import patch
import live_server as s

class LocalTests(unittest.TestCase):
    def setUp(self):
        self.client=s.app.test_client()
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        cache=patch.object(s,'TOKEN_PATH',Path(self.temp.name)/'.spotify_token.json')
        cache.start();self.addCleanup(cache.stop)
        s.refresh_retry_at=0.0
        s.backoff=0.0
        s.token=None
        s.pending=None
        s.playback_cache=None
        s.devices_cache=None
        s.saved_cache.clear()
        s.home_cache.clear()
        s.last_snapshot=None
        s.last_seen=None
        s.resume_blocked=False
        self.url=s.ORIGIN
        self.headers={"X-Desk-Preview":"1","Origin":self.url}
    def test_desk_navigation(self):
        path="/api/desk/navigation"
        with patch.object(s,"desk_navigation",None), patch.object(s.time,"monotonic",return_value=100) as clock:
            def get(**kwargs):
                return self.client.get(path,base_url=self.url,headers=self.headers,**kwargs)
            def post(data,**kwargs):
                return self.client.post(path,base_url=self.url,headers=self.headers,json=data,**kwargs)
            self.assertEqual(get().json,{"command":None})
            self.assertEqual(self.client.post(path,base_url=self.url,json={"page":"home"}).status_code,403)
            self.assertEqual(post({"page":"home"},environ_overrides={"REMOTE_ADDR":"192.168.1.5"}).status_code,403)
            for bad in ({"page":[]},{"page":"unknown"},{"page":"home","url":"http://example.org"},{}):
                self.assertEqual(post(bad).status_code,400)
            self.assertEqual(post({"page":"f1"}).json,{"ok":True,"queued":True,"page":"f1"})
            command=get().json["command"]
            self.assertEqual(command["page"],"f1")
            self.assertRegex(command["id"],r"^[a-f0-9]{32}$")
            self.assertEqual(get().json["command"],command)
            self.assertEqual(post({"page":"home"}).status_code,200)
            self.assertNotEqual(get().json["command"]["id"],command["id"])
            clock.return_value=190
            self.assertEqual(get().json,{"command":None})

    def test_spotify_capability_boundary(self):
        path="/api/spotify/diagnostics/capability"
        with patch.object(s,"spotify") as upstream:
            self.assertEqual(self.client.get(path+"?feature=queue",base_url=self.url).status_code,403)
            self.assertEqual(self.client.get(path+"?feature=queue",base_url=self.url,headers=self.headers,environ_overrides={"REMOTE_ADDR":"192.168.1.5"}).status_code,403)
            for query in ("","?feature=unknown","?feature=queue&feature=search","?feature=queue&url=https://example.com"):
                self.assertEqual(self.client.get(path+query,base_url=self.url,headers=self.headers).status_code,400)
            self.assertEqual(self.client.get(path+"?feature=queue",base_url=self.url,headers=self.headers).status_code,401)
            self.assertEqual(self.client.post(path+"?feature=queue",base_url=self.url,headers=self.headers).status_code,405)
            upstream.assert_not_called()

    def test_spotify_capability_counts_and_errors(self):
        path="/api/spotify/diagnostics/capability?feature="
        s.token={"access_token":"synthetic"}
        with patch.object(s,"spotify",return_value={"queue":[{"name":"private song","uri":"private uri"}],"currently_playing":{"name":"private"}}) as upstream:
            response=self.client.get(path+"queue",base_url=self.url,headers=self.headers)
            self.assertEqual(response.json,{"feature":"queue","status":200,"available":True,"items":1})
            upstream.assert_called_once_with("GET","/me/player/queue",{})
            upstream.return_value={"tracks":{"items":[]}}
            self.assertEqual(self.client.get(path+"search",base_url=self.url,headers=self.headers).json,{"feature":"search","status":200,"available":True,"items":0})
            upstream.return_value=None
            self.assertEqual(self.client.get(path+"queue",base_url=self.url,headers=self.headers).json["status"],204)
            upstream.return_value={"unexpected":True}
            self.assertFalse(self.client.get(path+"queue",base_url=self.url,headers=self.headers).json["available"])
            for code in (401,403,404,429,502):
                upstream.side_effect=s.ApiError(code,"private error")
                self.assertEqual(self.client.get(path+"recent",base_url=self.url,headers=self.headers).json,{"feature":"recent","status":code,"available":False})

    def test_home_sources_and_cache(self):
        s.token={"access_token":"synthetic"}
        item={"type":"track","name":"Test","uri":"spotify:track:"+"A"*22,"artists":[{"name":"Artist"}]}
        with patch.object(s,"spotify",return_value={"items":[item,item,{"type":"track","name":"Local","is_local":True,"uri":item["uri"]}]}) as upstream:
            path="/api/spotify/home/top"
            self.assertEqual(self.client.get(path,base_url=self.url).status_code,403)
            self.assertEqual(self.client.get(path+"?url=x",base_url=self.url,headers=self.headers).status_code,403)
            for _ in range(2):
                self.assertEqual(self.client.get(path,base_url=self.url,headers=self.headers).json,{"items":[{"title":"Test","artist":"Artist","art":"","uri":item["uri"]}]})
            upstream.assert_called_once_with("GET","/me/top/tracks",{"limit":12,"time_range":"short_term"})
            s.token={"access_token":"different"}
            upstream.return_value={"items":[{"track":item}]}
            self.assertEqual(len(self.client.get("/api/spotify/home/recent",base_url=self.url,headers=self.headers).json["items"]),1)
            upstream.return_value={"items":[]}
            self.assertEqual(self.client.get(path,base_url=self.url,headers=self.headers).json,{"items":[]})
            s.token=None
            self.assertEqual(self.client.get(path,base_url=self.url,headers=self.headers).status_code,401)

    def test_play_track_explicit_active_device(self):
        uri="spotify:track:"+"A"*22
        path="/api/spotify/command"
        with patch.object(s,"player",return_value={"device":{"id":"d","is_active":True}}),patch.object(s,"spotify") as upstream:
            for value,device,status in (("invalid","d",400),(uri,"other",409),(uri,"d",200)):
                r=self.client.post(path,base_url=self.url,headers=self.headers,json={"action":"play_track","value":value,"device":device})
                self.assertEqual(r.status_code,status)
            upstream.assert_called_once_with("PUT","/me/player/play",{"device_id":"d"},{"uris":[uri]})

    def test_play_track_selected_device(self):
        uri="spotify:track:"+"A"*22
        path="/api/spotify/command"
        s.token={"access_token":"synthetic"}
        with patch.object(s,"devices",return_value=[{"id":"d","restricted":False},{"id":"restricted","restricted":True}]) as devices,patch.object(s,"spotify") as upstream:
            for value,device,status in (("invalid","d",400),(uri,"gone",409),(uri,"restricted",409),(uri,"d",200)):
                response=self.client.post(path,base_url=self.url,headers=self.headers,json={"action":"play_track_selected","value":value,"device":device})
                self.assertEqual(response.status_code,status)
            upstream.assert_called_once_with("PUT","/me/player/play",{"device_id":"d"},{"uris":[uri]})
            self.assertEqual(devices.call_count,3)

    def test_catalogue_paging_and_playlist_access(self):
        s.token={"access_token":"synthetic"}
        uri="spotify:track:"+"A"*22;ident="B"*22
        item={"type":"track","name":"Track","uri":uri}
        path="/api/spotify/library?kind=liked&offset=20"
        with patch.object(s,"spotify",return_value={"items":[{"track":item}],"next":"ignored"}) as upstream:
            r=self.client.get(path,base_url=self.url,headers=self.headers)
            self.assertEqual(r.json["items"][0]["uri"],uri)
            self.assertEqual(r.json["nextOffset"],40)
            upstream.assert_called_once_with("GET","/me/tracks",{"limit":20,"offset":20})
            upstream.reset_mock();upstream.return_value={"items":[{"item":item}],"next":None}
            path="/api/spotify/detail?kind=playlist&id="+ident
            row=self.client.get(path,base_url=self.url,headers=self.headers).json["items"][0]
            self.assertEqual(row["uri"],uri)
            self.assertEqual(row["position"],0)
            upstream.assert_called_once_with("GET","/playlists/"+ident+"/items",{"limit":20,"offset":0})
            upstream.side_effect=s.ApiError(403,"Private")
            self.assertTrue(self.client.get(path,base_url=self.url,headers=self.headers).json["restricted"])
            self.assertEqual(self.client.get("/api/spotify/library?kind=liked&url=x",base_url=self.url,headers=self.headers).status_code,400)

    def test_playlist_edit_fixed_writes(self):
        s.token={"access_token":"synthetic"}
        ident="A"*22;uri="spotify:track:"+"B"*22;path="/api/spotify/playlist-edit"
        cases=[
            ({"action":"create","name":"Test","description":"","public":False},("POST","/me/playlists"),{"name":"Test","description":"","public":False}),
            ({"action":"details","id":ident,"name":"Changed","description":"x","public":True},("PUT","/playlists/"+ident),{"name":"Changed","description":"x","public":True}),
            ({"action":"add","id":ident,"uri":uri},("POST","/playlists/"+ident+"/items"),{"uris":[uri]}),
            ({"action":"remove","id":ident,"uri":uri,"snapshot":"abc"},("DELETE","/playlists/"+ident+"/items"),{"items":[{"uri":uri}],"snapshot_id":"abc"}),
            ({"action":"reorder","id":ident,"start":1,"before":0,"snapshot":"abc"},("PUT","/playlists/"+ident+"/items"),{"range_start":1,"insert_before":0,"range_length":1,"snapshot_id":"abc"})]
        with patch.object(s,"spotify") as upstream:
            for data,args,body in cases:
                r=self.client.post(path,base_url=self.url,headers=self.headers,json=data)
                self.assertEqual(r.status_code,200)
                upstream.assert_called_with(*args,body=body)
            self.assertEqual(self.client.post(path,base_url=self.url,headers=self.headers,json={"action":"replace","id":ident,"uris":[]}).status_code,400)
            self.assertEqual(upstream.call_count,len(cases))
            upstream.side_effect=s.ApiError(403,"Denied")
            self.assertEqual(self.client.post(path,base_url=self.url,headers=self.headers,json=cases[0][0]).status_code,403)

    def test_playlist_membership_paging(self):
        s.token={"access_token":"synthetic"}
        ident="A"*22;uri="spotify:track:"+"B"*22
        path="/api/spotify/playlist-membership?id="+ident+"&uri="+uri
        with patch.object(s,"spotify") as upstream:
            upstream.return_value={"items":[{"item":{"uri":"spotify:track:"+"C"*22}}]*20,"next":None}
            first=self.client.get(path,base_url=self.url,headers=self.headers)
            self.assertEqual(first.json,{"found":False,"nextOffset":20,"complete":False})
            upstream.return_value={"items":[{"item":{"uri":uri}}]}
            second=self.client.get(path+"&offset=20",base_url=self.url,headers=self.headers)
            self.assertEqual(second.json,{"found":True,"nextOffset":None,"complete":True})
            upstream.return_value={"items":[]}
            self.assertEqual(self.client.get(path,base_url=self.url,headers=self.headers).json,{"found":False,"nextOffset":None,"complete":True})
            self.assertEqual(self.client.get(path+"&offset=1",base_url=self.url,headers=self.headers).status_code,400)
            self.assertEqual(upstream.call_count,3)

    def test_playlist_info_and_liked(self):
        s.token={"access_token":"synthetic"}
        ident="A"*22;uri="spotify:track:"+"B"*22
        with patch.object(s,"spotify",return_value={"name":"Test","description":"Desc","public":False,"snapshot_id":"abc","items":{}}) as upstream:
            r=self.client.get("/api/spotify/playlist-info?id="+ident,base_url=self.url,headers=self.headers)
            self.assertTrue(r.json["editable"])
            self.assertEqual(r.json["snapshot"],"abc")
            upstream.return_value={"name":"Other","snapshot_id":"abc"}
            self.assertFalse(self.client.get("/api/spotify/playlist-info?id="+ident,base_url=self.url,headers=self.headers).json["editable"])
            r=self.client.post("/api/spotify/playlist-edit",base_url=self.url,headers=self.headers,json={"action":"liked","uri":uri,"saved":True})
            self.assertEqual(r.status_code,200)
            upstream.assert_called_with("PUT","/me/library",{"uris":uri})

    def test_artist_releases_endpoint_specific_limit(self):
        s.token={"access_token":"synthetic"}
        ident="A"*22;uri="spotify:album:"+"B"*22
        item={"type":"album","name":"Release","uri":uri}
        path="/api/spotify/detail?kind=artist&id="+ident
        with patch.object(s,"spotify",return_value={"items":[item]*11,"next":"ignored"}) as upstream:
            first=self.client.get(path,base_url=self.url,headers=self.headers)
            self.assertEqual(first.status_code,200)
            self.assertEqual(len(first.json["items"]),10)
            self.assertEqual(first.json["items"][0]["uri"],uri)
            self.assertEqual(first.json["nextOffset"],10)
            upstream.assert_called_once_with("GET","/artists/"+ident+"/albums",{"limit":10,"offset":0})
            upstream.reset_mock()
            second=self.client.get(path+"&offset=10",base_url=self.url,headers=self.headers)
            self.assertEqual(second.json["nextOffset"],20)
            upstream.assert_called_once_with("GET","/artists/"+ident+"/albums",{"limit":10,"offset":10})
            for invalid in (path+"&offset=5","/api/spotify/detail?kind=album&id="+ident+"&offset=10"):
                self.assertEqual(self.client.get(invalid,base_url=self.url,headers=self.headers).status_code,400)

    def test_artist_releases_missing_next_metadata(self):
        s.token={"access_token":"synthetic"}
        ident="A"*22
        item={"type":"album","name":"Release","uri":"spotify:album:"+"B"*22}
        path="/api/spotify/detail?kind=artist&id="+ident
        with patch.object(s,"spotify") as upstream:
            for items,total,link,expected in ((10,None,None,10),(10,10,None,10),(3,25,None,10),(3,3,None,None),(0,25,"ignored",None)):
                upstream.return_value={"items":[item]*items,"total":total,"next":link}
                r=self.client.get(path,base_url=self.url,headers=self.headers)
                self.assertEqual(r.status_code,200)
                self.assertEqual(r.json["nextOffset"],expected)
            upstream.return_value={"items":[item]*10,"next":None}
            self.assertEqual(self.client.get(path+"&offset=10",base_url=self.url,headers=self.headers).json["nextOffset"],20)
            self.assertIsNone(self.client.get(path+"&offset=10000",base_url=self.url,headers=self.headers).json["nextOffset"])
            self.assertIsNone(self.client.get("/api/spotify/library?kind=album",base_url=self.url,headers=self.headers).json["nextOffset"])

    def test_collection_play_explicit_device(self):
        s.token={"access_token":"synthetic"}
        path="/api/spotify/command";uri="spotify:album:"+"A"*22
        value={"context":uri,"shuffle":True}
        with patch.object(s,"devices",return_value=[{"id":"d","restricted":False}]),patch.object(s,"spotify") as upstream:
            self.assertEqual(self.client.post(path,base_url=self.url,headers=self.headers,json={"action":"play_collection_selected","value":value,"device":"other"}).status_code,409)
            upstream.assert_not_called()
            r=self.client.post(path,base_url=self.url,headers=self.headers,json={"action":"play_collection_selected","value":value,"device":"d"})
            self.assertEqual(r.json,{"ok":True,"shuffleConfirmed":True})
            self.assertEqual(upstream.call_count,2)
            upstream.assert_any_call("PUT","/me/player/play",{"device_id":"d"},{"context_uri":uri})
            upstream.assert_any_call("PUT","/me/player/shuffle",{"device_id":"d","state":"true"})

    def test_search_query_and_result_bounds(self):
        path="/api/spotify/search"
        with patch.object(s,"spotify") as upstream:
            self.assertEqual(self.client.get(path+"?q=x",base_url=self.url).status_code,403)
            for query in ("","?q=","?q=a&q=b","?q=x&url=x","?q="+"x"*101,"?q=a%00b"):
                self.assertEqual(self.client.get(path+query,base_url=self.url,headers=self.headers).status_code,400)
            self.assertEqual(self.client.get(path+"?q=x",base_url=self.url,headers=self.headers).status_code,401)
            upstream.assert_not_called()
            s.token={"access_token":"synthetic"}
            track={"type":"track","uri":"spotify:track:"+"A"*22,"name":"Test","artists":[{"name":"Artist"}]}
            album={"type":"album","uri":"spotify:album:"+"B"*22,"name":"Album","artists":[{"name":"Artist"}]}
            upstream.return_value={"tracks":{"items":[track,track,None,{"type":"track","uri":"bad","name":"Bad"}]},"albums":{"items":[album]},"artists":{"items":[None]}}
            response=self.client.get(path+"?q=drum%20bass",base_url=self.url,headers=self.headers)
            self.assertEqual(response.status_code,200)
            self.assertEqual(response.json["results"]["track"],[{"kind":"track","uri":track["uri"],"title":"Test","artist":"Artist","art":""}])
            self.assertEqual(response.json["results"]["album"][0]["uri"],album["uri"])
            self.assertEqual(response.json["results"]["artist"],[])
            upstream.assert_called_once_with("GET","/search",{"q":"drum bass","type":"track,artist,album,playlist","limit":10})

    def test_search_upstream_errors(self):
        s.token={"access_token":"synthetic"}
        path="/api/spotify/search?q=test"
        with patch.object(s,"spotify",return_value=None) as upstream:
            self.assertEqual(self.client.get(path,base_url=self.url,headers=self.headers).status_code,502)
            upstream.side_effect=s.ApiError(429,"Rate limited")
            self.assertEqual(self.client.get(path,base_url=self.url,headers=self.headers).status_code,429)

    def test_queue_boundary_and_minimal_payload(self):
        path="/api/spotify/queue"
        with patch.object(s,"spotify") as upstream:
            self.assertEqual(self.client.get(path,base_url=self.url).status_code,403)
            self.assertEqual(self.client.get(path+"?device=other",base_url=self.url,headers=self.headers).status_code,403)
            self.assertEqual(self.client.get(path,base_url=self.url,headers=self.headers,environ_overrides={"REMOTE_ADDR":"192.168.1.5"}).status_code,403)
            self.assertEqual(self.client.get(path,base_url=self.url,headers=self.headers).status_code,401)
            self.assertEqual(self.client.post(path,base_url=self.url,headers=self.headers,json={}).status_code,405)
            upstream.assert_not_called()
            s.token={"access_token":"synthetic"}
            item={"type":"track","name":"Synthetic","artists":[{"name":"Artist"}],"uri":"secret-id","album":{"images":[{"url":"https://i.scdn.co/image/test","width":320}]}}
            upstream.return_value={"currently_playing":item,"queue":[item]*31}
            data=self.client.get(path,base_url=self.url,headers=self.headers).json
            self.assertEqual(data["current"],{"title":"Synthetic","artist":"Artist","art":"https://i.scdn.co/image/test"})
            self.assertEqual(len(data["queue"]),30)
            upstream.assert_called_once_with("GET","/me/player/queue")

    def test_queue_jump_requires_current_track_and_next_item(self):
        s.token={"access_token":"synthetic"}
        current="spotify:track:"+"A"*22;next_uri="spotify:track:"+"B"*22
        item={"type":"track","name":"Now","uri":current}
        upcoming={"type":"track","name":"Next","uri":next_uri}
        path="/api/spotify/command"
        data={"action":"queue_next","value":next_uri,"uri":current,"device":"d"}
        p={"device":{"id":"d","is_active":True},"item":item}
        q={"currently_playing":item,"queue":[upcoming]}
        with patch.object(s,"player",return_value=p),patch.object(s,"spotify",return_value=q) as upstream:
            summary=self.client.get("/api/spotify/queue",base_url=self.url,headers=self.headers).json
            self.assertEqual(summary["current"]["uri"],current)
            self.assertEqual(summary["queue"][0]["position"],0)
            upstream.reset_mock()
            r=self.client.post(path,base_url=self.url,headers=self.headers,json=data)
            self.assertEqual(r.status_code,200)
            upstream.assert_any_call("POST","/me/player/next",{"device_id":"d"})
            self.assertEqual(upstream.call_count,2)
            upstream.reset_mock();upstream.return_value={"currently_playing":item,"queue":[item]}
            self.assertEqual(self.client.post(path,base_url=self.url,headers=self.headers,json=data).status_code,409)
            upstream.assert_called_once_with("GET","/me/player/queue")
            upstream.reset_mock()
            self.assertEqual(self.client.post(path,base_url=self.url,headers=self.headers,json={**data,"device":"other"}).status_code,409)
            self.assertEqual(self.client.post(path,base_url=self.url,headers=self.headers,json={**data,"value":current}).status_code,400)
            upstream.assert_not_called()

    def test_queue_empty_invalid_and_upstream_errors(self):
        path="/api/spotify/queue"
        s.token={"access_token":"synthetic"}
        with patch.object(s,"spotify",return_value=None) as upstream:
            self.assertEqual(self.client.get(path,base_url=self.url,headers=self.headers).json,{"current":None,"queue":[]})
            upstream.return_value={"queue":[None,{"type":"track","name":""},{"type":"episode","name":"Episode","show":{"name":"Show"}}]}
            self.assertEqual(self.client.get(path,base_url=self.url,headers=self.headers).json["queue"],[{"title":"Episode","artist":"Show","art":""}])
            upstream.return_value={"unexpected":True}
            self.assertEqual(self.client.get(path,base_url=self.url,headers=self.headers).status_code,502)
            upstream.side_effect=s.ApiError(429,"Rate limited")
            self.assertEqual(self.client.get(path,base_url=self.url,headers=self.headers).status_code,429)

    def test_requires_header(self):
        self.assertEqual(self.client.get("/api/spotify/state",base_url=self.url).status_code,403)
    def test_lyrics_current_track_boundary(self):
        path="/api/spotify/lyrics"
        self.assertEqual(self.client.get(path,base_url=self.url).status_code,403)
        self.assertEqual(self.client.get(path+"?url=https://example.com",base_url=self.url,headers=self.headers).status_code,403)
        self.assertEqual(self.client.get(path,base_url=self.url,headers=self.headers,environ_overrides={"REMOTE_ADDR":"192.168.50.20"}).status_code,403)
        self.assertEqual(self.client.get(path,base_url=self.url,headers=self.headers).json["status"],"unavailable")
        item={"type":"track","uri":"spotify:track:Example123","name":"Synthetic title","artists":[{"name":"Synthetic artist"}],"album":{"name":"Synthetic album"},"duration_ms":90000}
        with patch.object(s,"token",{"access_token":"fake"}),patch.object(s,"spotify_health",("connected",s.time.monotonic())),patch.object(s,"playback_cache",(s.time.monotonic(),{"item":item,"device":{"id":"d"}})),patch.object(s.lyrics_service.service,"snapshot",return_value={"status":"pending"}) as lookup:
            data=self.client.get(path,base_url=self.url,headers=self.headers).json
            self.assertEqual(data,{"status":"pending","trackKey":"spotify:track:Example123"})
            lookup.assert_called_once_with("spotify:track:Example123",{"track_name":"Synthetic title","artist_name":"Synthetic artist","album_name":"Synthetic album","duration":90})
        self.assertEqual(self.client.post(path,base_url=self.url,headers=self.headers,json={}).status_code,405)

    def test_pc_state_loopback_read_only(self):
        path="/api/pc/state"
        with patch.object(s.pc_client,"snapshot",return_value={"connected":True,"hasPlayback":False}) as snapshot:
            self.assertEqual(self.client.get(path,base_url=self.url).status_code,403)
            self.assertEqual(self.client.get(path,base_url=self.url,headers=self.headers,environ_overrides={"REMOTE_ADDR":"192.168.50.20"}).status_code,403)
            self.assertEqual(self.client.get(path+"?fresh=1",base_url=self.url,headers=self.headers).status_code,403)
            self.assertEqual(self.client.post(path,base_url=self.url,headers=self.headers,json={"action":"toggle"}).status_code,405)
            snapshot.assert_not_called()
            response=self.client.get(path,base_url=self.url,headers=self.headers)
            self.assertEqual(response.status_code,200)
            self.assertEqual(response.json,{"connected":True,"hasPlayback":False,"saved":None})
            snapshot.assert_called_once_with()

    def test_pc_command_boundary(self):
        path="/api/pc/command"
        data={"action":"pause","trackKey":"a"*64}
        with patch.object(s.pc_client,"command",return_value=True) as command:
            self.assertEqual(self.client.post(path,base_url=self.url,headers=self.headers,json=data,environ_overrides={"REMOTE_ADDR":"192.168.50.20"}).status_code,403)
            self.assertEqual(self.client.post(path,base_url=self.url,headers={"X-Desk-Preview":"1"},json=data).status_code,403)
            self.assertEqual(self.client.post(path,base_url=self.url,headers=self.headers,json={"action":"toggle"}).status_code,400)
            command.assert_not_called()
            self.assertEqual(self.client.post(path,base_url=self.url,headers=self.headers,json=data).status_code,200)
            command.assert_called_once_with(data)
            command.return_value=False
            self.assertEqual(self.client.post(path,base_url=self.url,headers=self.headers,json=data).status_code,409)

    def test_pc_library_exact_identity(self):
        uri="spotify:track:"+"A"*22
        key="a"*64
        state={"connected":True,"canControl":True,"trackKey":key,"spotifyUri":uri}
        s.token={"access_token":"test"}
        with patch.object(s.pc_client,"snapshot",side_effect=lambda:dict(state)),patch.object(s,"saved_status",return_value=True),patch.object(s,"spotify") as spotify:
            result=self.client.get("/api/pc/state",base_url=self.url,headers=self.headers).json
            self.assertIs(result["saved"],True)
            self.assertNotIn("spotifyUri",result)
            data={"action":"save","trackKey":"b"*64,"value":False}
            self.assertEqual(self.client.post("/api/pc/command",base_url=self.url,headers=self.headers,json=data).status_code,409)
            spotify.assert_not_called()
            data["trackKey"]=key
            self.assertEqual(self.client.post("/api/pc/command",base_url=self.url,headers=self.headers,json=data).status_code,200)
            spotify.assert_called_once_with("DELETE","/me/library",{"uris":uri})

    def test_wrong_host(self):
        self.assertEqual(self.client.get("/",base_url="http://evil.invalid").status_code,403)
    def test_wrong_origin(self):
        self.assertEqual(self.client.post("/api/spotify/command",base_url=self.url,headers={"X-Desk-Preview":"1","Origin":"http://evil.invalid"},json={"action":"toggle"}).status_code,403)
    def test_no_token(self):
        self.assertFalse(self.client.get("/api/spotify/state",base_url=self.url,headers=self.headers).json["connected"])
    def test_no_source_files_served(self):
        self.assertEqual(self.client.get("/live_server.py",base_url=self.url).status_code,404)
    def test_callback_rejects_missing_state(self):
        self.assertEqual(self.client.get("/spotify/callback?code=fake",base_url=self.url).status_code,400)
    def test_unknown_command(self):
        self.assertEqual(self.client.post("/api/spotify/command",base_url=self.url,headers=self.headers,json={"action":"unknown"}).status_code,400)
    def test_real_state_mock(self):
        s.token={"access_token":"test"}
        sample={"item":{"name":"Synthetic","type":"track","uri":"spotify:track:abc","duration_ms":100000,"artists":[{"name":"Example"}]},"device":{"id":"d","name":"Mock"},"is_playing":True,"progress_ms":12000}
        with patch.object(s,"player",return_value=sample),patch.object(s,"saved_status",return_value=False):
            data=self.client.get("/api/spotify/state",base_url=self.url,headers=self.headers).json
            self.assertEqual(data["title"],"Synthetic")
            self.assertEqual(data["position"],12)
            self.assertTrue(data["controllable"])
            self.assertNotIn("access_token",data)
    def test_volume_fields_strict_types_and_bounds(self):
        for device,expected in [
            ({"supports_volume":True,"volume_percent":0},{"supportsVolume":True,"volumePercent":0}),
            ({"supports_volume":False,"volume_percent":100},{"supportsVolume":False,"volumePercent":100}),
            ({},{"supportsVolume":None,"volumePercent":None}),
            ({"supports_volume":1,"volume_percent":True},{"supportsVolume":None,"volumePercent":None}),
            ({"supports_volume":"true","volume_percent":101},{"supportsVolume":None,"volumePercent":None}),
            ({"volume_percent":-1},{"supportsVolume":None,"volumePercent":None}),
        ]:
            self.assertEqual(s.volume_fields(device),expected)
    def test_device_list_reports_volume_capability(self):
        with patch.object(s,"spotify",return_value={"devices":[
            {"id":"d","name":"Example","type":"Computer","supports_volume":True,"volume_percent":42},
            {"id":"e","supports_volume":False,"volume_percent":None},
        ]}):
            data=self.client.get("/api/spotify/devices",base_url=self.url,headers=self.headers).json["devices"]
            self.assertEqual(data[0]["type"],"Computer")
            self.assertIs(data[0]["supportsVolume"],True)
            self.assertEqual(data[0]["volumePercent"],42)
            self.assertIs(data[1]["supportsVolume"],False)
            self.assertIsNone(data[1]["volumePercent"])
    def test_current_state_volume_and_inactive_clear(self):
        s.token={"access_token":"test"}
        sample={"item":{"name":"Synthetic","type":"track","uri":"spotify:track:abc"},"device":{"id":"d","name":"Example","supports_volume":True,"volume_percent":40},"is_playing":True}
        with patch.object(s,"player",return_value=sample),patch.object(s,"saved_status",return_value=False):
            data=self.client.get("/api/spotify/state",base_url=self.url,headers=self.headers).json
            self.assertIs(data["supportsVolume"],True)
            self.assertEqual(data["volumePercent"],40)
        with patch.object(s,"player",return_value={}),patch.object(s,"devices",return_value=[{"id":"d","name":"Example","restricted":False,"active":False}]):
            data=self.client.get("/api/spotify/state",base_url=self.url,headers=self.headers).json
            self.assertTrue(data["inactive"])
            self.assertIsNone(data["supportsVolume"])
            self.assertIsNone(data["volumePercent"])
    def test_remote_volume_targets_active_device(self):
        player={"device":{"id":"d","is_active":True,"supports_volume":True,"volume_percent":100}}
        with patch.object(s,"player",return_value=player) as read,patch.object(s,"spotify") as api:
            r=self.client.post("/api/spotify/command",base_url=self.url,headers=self.headers,json={"action":"volume","device":"d","value":-5})
            self.assertEqual(r.status_code,200)
            self.assertEqual(r.json["requestedVolume"],95)
            read.assert_called_once_with(True)
            api.assert_called_once_with("PUT","/me/player/volume",{"device_id":"d","volume_percent":95})
    def test_remote_volume_rejects_invalid_and_unsupported(self):
        base={"id":"d","is_active":True,"supports_volume":True,"volume_percent":50}
        for device in [dict(base,id="other"),dict(base,is_active=False),dict(base,is_restricted=True),dict(base,supports_volume=False),dict(base,volume_percent=None),{}]:
            with patch.object(s,"player",return_value={"device":device}),patch.object(s,"spotify") as api:
                r=self.client.post("/api/spotify/command",base_url=self.url,headers=self.headers,json={"action":"volume","device":"d","value":-5})
                self.assertEqual(r.status_code,409);api.assert_not_called()
        for value in [True,0,1,30,-30,5.0,None]:
            with patch.object(s,"player") as read,patch.object(s,"spotify") as api:
                r=self.client.post("/api/spotify/command",base_url=self.url,headers=self.headers,json={"action":"volume","device":"d","value":value})
                self.assertEqual(r.status_code,400);read.assert_not_called();api.assert_not_called()
    def test_remote_volume_clamps_and_noop(self):
        for current,delta,expected in [(2,-5,0),(98,5,100),(100,5,100),(0,-5,0)]:
            device={"id":"d","is_active":True,"supports_volume":True,"volume_percent":current}
            with patch.object(s,"player",return_value={"device":device}),patch.object(s,"spotify") as api:
                r=self.client.post("/api/spotify/command",base_url=self.url,headers=self.headers,json={"action":"volume","device":"d","value":delta})
                self.assertEqual(r.status_code,200);self.assertEqual(r.json["requestedVolume"],expected)
                if current==expected:api.assert_not_called()
                else:api.assert_called_once_with("PUT","/me/player/volume",{"device_id":"d","volume_percent":expected})
    def test_state_reports_playback_sample_age(self):
        s.token={"access_token":"test"}
        sample={"item":{"name":"Synthetic","type":"track","uri":"spotify:track:abc","duration_ms":100000},"device":{"id":"d"},"is_playing":True,"progress_ms":12000}
        s.playback_cache=(100.0,sample)
        with patch.object(s,"player",return_value=sample),patch.object(s,"saved_status",return_value=False),patch.object(s.time,"monotonic",return_value=101.25):
            data=self.client.get("/api/spotify/state",base_url=self.url,headers=self.headers).json
            self.assertEqual(data["positionMs"],12000)
            self.assertEqual(data["sampleAgeMs"],1250)
    def test_fast_state_does_not_block_on_library_lookup(self):
        s.token={"access_token":"test"}
        sample={"item":{"name":"Synthetic","type":"track","uri":"spotify:track:abc","duration_ms":100000},"device":{"id":"d"},"is_playing":True,"progress_ms":1000}
        with patch.object(s,"player",return_value=sample) as read,patch.object(s,"saved_status",return_value=True) as saved:
            data=self.client.get("/api/spotify/state?fresh=1&fast=1",base_url=self.url,headers=self.headers).json
            self.assertEqual(data["title"],"Synthetic")
            self.assertEqual(data["trackKey"],"spotify:track:abc")
            self.assertIsNone(data["saved"])
            read.assert_called_once_with(True)
            saved.assert_not_called()
            s.saved_cache["spotify:track:abc"]=(s.time.monotonic(),False)
            data=self.client.get("/api/spotify/state?fresh=1&fast=1",base_url=self.url,headers=self.headers).json
            self.assertIs(data["saved"],False)
            saved.assert_not_called()
            data=self.client.get("/api/spotify/state",base_url=self.url,headers=self.headers).json
            self.assertIs(data["saved"],True)
            saved.assert_called_once_with("spotify:track:abc")
    def test_track_diagnostics_redacts_and_compares(self):
        s.token={"access_token":"test"}
        first={"item":{"uri":"spotify:track:old","name":"Private title"},"device":{"id":"private-device"},"timestamp":100,"progress_ms":5000,"is_playing":True}
        second={"item":{"uri":"spotify:track:new"},"timestamp":200,"progress_ms":200,"is_playing":True}
        with patch.object(s,"spotify",side_effect=[first,second]) as api:
            data=self.client.get("/api/spotify/diagnostics/track",base_url=self.url,headers=self.headers).json
            self.assertNotEqual(data["player"]["track"],data["currentlyPlaying"]["track"])
            self.assertEqual(data["currentlyPlaying"]["timestamp"],200)
            self.assertIsNone(data["sameDevice"])
            self.assertNotIn("private-device",str(data))
            self.assertNotIn("Private title",str(data))
            self.assertNotIn("spotify:track:",str(data))
            self.assertEqual([c.args for c in api.call_args_list],[("GET","/me/player"),("GET","/me/player/currently-playing")])
    def test_track_diagnostics_stops_on_rate_limit(self):
        s.token={"access_token":"test"}
        with patch.object(s,"spotify",side_effect=s.ApiError(429,"rate limit")) as api:
            data=self.client.get("/api/spotify/diagnostics/track",base_url=self.url,headers=self.headers).json
            self.assertEqual(data["player"]["status"],429)
            self.assertNotIn("currentlyPlaying",data)
            api.assert_called_once()
    def test_command_device_changed(self):
        with patch.object(s,"player",return_value={"device":{"id":"new"}}),patch.object(s,"spotify") as api:
            r=self.client.post("/api/spotify/command",base_url=self.url,headers=self.headers,json={"action":"toggle","device":"old"})
            self.assertEqual(r.status_code,409)
            api.assert_not_called()
    def test_pause_non_json_success(self):
        s.token={"access_token":"test","expires_at":s.time.monotonic()+3600}
        player={"device":{"id":"d"},"is_playing":True}
        response=s.requests.Response()
        response.status_code=200
        response._content=b"OK"
        with patch.object(s,"player",return_value=player),patch.object(s.requests,"request",return_value=response) as upstream:
            r=self.client.post("/api/spotify/command",base_url=self.url,headers=self.headers,json={"action":"toggle","device":"d"})
            self.assertEqual(r.status_code,200)
            self.assertTrue(r.json["ok"])
            self.assertIsNone(s.playback_cache)
            self.assertEqual(upstream.call_args.args[0],"PUT")
            self.assertTrue(upstream.call_args.args[1].endswith("/pause"))
    def test_success_204_with_body(self):
        s.token={"access_token":"test","expires_at":s.time.monotonic()+3600}
        response=s.requests.Response()
        response.status_code=204
        response._content=b"not JSON"
        with patch.object(s.requests,"request",return_value=response):
            self.assertIsNone(s.spotify("PUT","/me/player/pause"))
            self.assertIsNone(s.spotify("GET","/me/player"))
    def test_invalid_get_is_controlled_error(self):
        s.token={"access_token":"test","expires_at":s.time.monotonic()+3600}
        response=s.requests.Response()
        response.status_code=200
        response._content=b"not JSON"
        with patch.object(s.requests,"request",return_value=response):
            with self.assertRaises(s.ApiError) as err:
                s.spotify("GET","/me/player")
            self.assertEqual(err.exception.status,502)
    def test_failed_write_not_treated_as_success(self):
        s.token={"access_token":"test","expires_at":s.time.monotonic()+3600}
        response=s.requests.Response()
        response.status_code=403
        response._content=b"Forbidden"
        with patch.object(s.requests,"request",return_value=response):
            with self.assertRaises(s.ApiError) as err:
                s.spotify("PUT","/me/player/pause")
            self.assertEqual(err.exception.status,403)
    def test_inactive_keeps_last_track_and_verified_device(self):
        s.token={"access_token":"test"}
        s.last_snapshot={"title":"Last track","deviceId":"d","playing":True,"position":12}
        with patch.object(s,"player",return_value={}),patch.object(s,"devices",return_value=[{"id":"d","name":"Phone","restricted":False,"active":False}]):
            data=self.client.get("/api/spotify/state",base_url=self.url,headers=self.headers).json
            self.assertEqual(data["title"],"Last track")
            self.assertTrue(data["inactive"])
            self.assertFalse(data["playing"])
            self.assertTrue(data["controllable"])
            self.assertEqual(data["deviceId"],"d")
            self.assertIsNone(data["saved"])
    def test_inactive_unavailable_device_disables_controls(self):
        s.token={"access_token":"test"}
        s.last_snapshot={"title":"Last track","deviceId":"d"}
        with patch.object(s,"player",return_value={}),patch.object(s,"devices",return_value=[]):
            data=self.client.get("/api/spotify/state",base_url=self.url,headers=self.headers).json
            self.assertFalse(data["controllable"])
            self.assertIsNone(data["deviceId"])
    def test_skip_after_empty_playback_uses_verified_same_device(self):
        with patch.object(s,"player",return_value={}),patch.object(s,"devices",return_value=[{"id":"d","name":"Phone","restricted":False,"active":False}]),patch.object(s,"spotify") as api:
            r=self.client.post("/api/spotify/command",base_url=self.url,headers=self.headers,json={"action":"previous","device":"d"})
            self.assertEqual(r.status_code,200)
            api.assert_called_once_with("POST","/me/player/previous",{"device_id":"d"})
    def test_skip_never_targets_other_active_device(self):
        rows=[{"id":"d","restricted":False,"active":False},{"id":"other","restricted":False,"active":True}]
        with patch.object(s,"player",return_value={}),patch.object(s,"devices",return_value=rows),patch.object(s,"spotify") as api:
            r=self.client.post("/api/spotify/command",base_url=self.url,headers=self.headers,json={"action":"previous","device":"d"})
            self.assertEqual(r.status_code,409)
            api.assert_not_called()
    def test_explicit_pause_does_not_invert_stale_state(self):
        with patch.object(s,"player",return_value={"device":{"id":"d"},"is_playing":False}),patch.object(s,"spotify") as api:
            r=self.client.post("/api/spotify/command",base_url=self.url,headers=self.headers,json={"action":"toggle","device":"d","value":False})
            self.assertEqual(r.status_code,200)
            api.assert_not_called()
    def test_resume_on_verified_device_without_active_playback(self):
        with patch.object(s,"player",return_value={}),patch.object(s,"devices",return_value=[{"id":"d","restricted":False,"active":False}]),patch.object(s,"spotify") as api:
            r=self.client.post("/api/spotify/command",base_url=self.url,headers=self.headers,json={"action":"toggle","device":"d","value":True})
            self.assertEqual(r.status_code,200)
            api.assert_called_once_with("PUT","/me/player/play",{"device_id":"d"})
    def remember_device(self, age=0):
        s.last_snapshot={"title":"Last track","device":"Phone","deviceId":"d","controllable":True,"playing":False,"position":12}
        s.last_seen=s.time.monotonic()-age
    def test_recent_unlisted_device_keeps_resume_enabled(self):
        s.token={"access_token":"test"}
        self.remember_device()
        with patch.object(s,"player",return_value={}),patch.object(s,"devices",return_value=[]):
            data=self.client.get("/api/spotify/state",base_url=self.url,headers=self.headers).json
            self.assertTrue(data["controllable"])
            self.assertEqual(data["recovery"],"recent")
            self.assertEqual(data["deviceId"],"d")
            self.assertFalse(data["playing"])
            self.assertTrue(data["disallows"]["skipping_next"])
    def test_recent_unlisted_device_explicit_resume(self):
        self.remember_device()
        with patch.object(s,"player",return_value={}),patch.object(s,"devices",return_value=[]),patch.object(s,"spotify") as api:
            r=self.client.post("/api/spotify/command",base_url=self.url,headers=self.headers,json={"action":"toggle","device":"d","value":True})
            self.assertEqual(r.status_code,200)
            api.assert_called_once_with("PUT","/me/player/play",{"device_id":"d"})
    def test_recent_unlisted_device_no_skip(self):
        self.remember_device()
        with patch.object(s,"player",return_value={}),patch.object(s,"devices",return_value=[]),patch.object(s,"spotify") as api:
            r=self.client.post("/api/spotify/command",base_url=self.url,headers=self.headers,json={"action":"next","device":"d"})
            self.assertEqual(r.status_code,409)
            api.assert_not_called()
    def test_expired_recent_device(self):
        self.remember_device(age=301)
        self.assertIsNone(s.recovery_target("d",[]))
    def test_recent_other_active_or_restricted_device(self):
        self.remember_device()
        self.assertIsNone(s.recovery_target("d",[{"id":"other","active":True,"restricted":False}]))
        self.assertIsNone(s.recovery_target("d",[{"id":"d","active":False,"restricted":True}]))
        self.assertIsNone(s.recovery_target("unseen",[]))
    def test_resume_404_blocks_unlisted_fallback(self):
        self.remember_device()
        with patch.object(s,"player",return_value={}),patch.object(s,"devices",return_value=[]),patch.object(s,"spotify",side_effect=s.ApiError(404,"Not found")) as api:
            r=self.client.post("/api/spotify/command",base_url=self.url,headers=self.headers,json={"action":"toggle","device":"d","value":True})
            self.assertEqual(r.status_code,404)
            self.assertTrue(s.resume_blocked)
            self.assertIsNone(s.recovery_target("d",[]))
            api.assert_called_once()
    def test_verified_target_restores_recovery_after_rejection(self):
        self.remember_device()
        s.resume_blocked=True
        s.token={"access_token":"test"}
        with patch.object(s,"player",return_value={}),patch.object(s,"devices",return_value=[{"id":"d","name":"Phone","active":False,"restricted":False}]):
            data=self.client.get("/api/spotify/state",base_url=self.url,headers=self.headers).json
            self.assertEqual(data["recovery"],"verified")
            self.assertFalse(s.resume_blocked)
    def token_response(self, status=200, data=None):
        r=s.requests.Response();r.status_code=status
        r._content=json.dumps(data if data is not None else {"access_token":"synthetic-access","refresh_token":"synthetic-refresh","expires_in":3600}).encode()
        return r
    def test_auth_persists_refresh_only_and_restores(self):
        with patch.object(s.requests,"post",return_value=self.token_response()):
            s.exchange({"grant_type":"authorization_code","code":"synthetic"})
        self.assertEqual(s.TOKEN_PATH.stat().st_mode & 0o777,0o600)
        self.assertNotIn("access_token",json.loads(s.TOKEN_PATH.read_text()))
        s.token=s.read_refresh()
        self.assertEqual(s.token,{"refresh_token":"synthetic-refresh","expires_at":0,"scopes":s.SCOPES})
        with patch.object(s.requests,"post",return_value=self.token_response(data={"access_token":"new-access","expires_in":3600})) as post,patch.object(s.requests,"request",return_value=self.token_response(204)):
            self.assertIsNone(s.spotify("GET","/me/player"))
            self.assertEqual(post.call_args.kwargs["data"]["refresh_token"],"synthetic-refresh")
        self.assertEqual(s.token["refresh_token"],"synthetic-refresh")
    def test_scope_upgrade_preserves_old_cache_until_consent(self):
        from urllib.parse import urlparse,parse_qs
        s.save_refresh("old")
        s.token=s.read_refresh()
        with patch.object(s,"CLIENT","test-client"):
            for query,expanded in (("",False),("?expand=1",True)):
                r=self.client.get("/spotify/login"+query,base_url=self.url)
                self.assertEqual(r.status_code,302)
                params=parse_qs(urlparse(r.location).query)
                expected=s.SCOPES+" "+s.EXTRA_SCOPES if expanded else s.SCOPES
                self.assertEqual(params["scope"],[expected])
                self.assertEqual(s.pending[3],expected)
            self.assertEqual(s.read_refresh(),None) # different client cannot read original cache
        self.assertEqual(s.read_refresh()["scopes"],s.SCOPES)
        self.assertEqual(s.read_refresh()["refresh_token"],"old")

    def test_expanded_scope_grant_and_refresh_preserved(self):
        s.save_refresh("old");s.token=s.read_refresh()
        full=s.SCOPES+" "+s.EXTRA_SCOPES
        grant={"access_token":"synthetic-access","refresh_token":"expanded-refresh","expires_in":3600,"scope":full}
        with patch.object(s.requests,"post",return_value=self.token_response(data=grant)):
            s.exchange({"grant_type":"authorization_code","code":"fake"},requested_scopes=full)
        self.assertEqual(s.read_refresh()["scopes"],full)
        s.token=s.read_refresh()
        with patch.object(s.requests,"post",return_value=self.token_response(data={"access_token":"new","expires_in":3600})):
            s.exchange({"grant_type":"refresh_token","refresh_token":"expanded-refresh"})
        self.assertEqual(s.token["scopes"],full)
        self.assertEqual(s.read_refresh()["refresh_token"],"expanded-refresh")

    def test_rejected_scope_grant_does_not_replace_old_token(self):
        s.save_refresh("old");s.token=s.read_refresh()
        previous=dict(s.token)
        full=s.SCOPES+" "+s.EXTRA_SCOPES
        with patch.object(s.requests,"post",return_value=self.token_response(data={"access_token":"new","refresh_token":"new-refresh","scope":"playlist-read-private","expires_in":3600})):
            with self.assertRaises(s.ApiError):s.exchange({"grant_type":"authorization_code","code":"fake"},requested_scopes=full)
        self.assertEqual(s.token,previous)
        self.assertEqual(s.read_refresh()["refresh_token"],"old")

    def test_partial_grant_records_actual_scopes(self):
        full=s.SCOPES+" "+s.EXTRA_SCOPES
        partial=s.SCOPES+" playlist-read-private"
        with patch.object(s.requests,"post",return_value=self.token_response(data={"access_token":"new","refresh_token":"new-refresh","scope":partial,"expires_in":3600})):
            s.exchange({"grant_type":"authorization_code","code":"fake"},requested_scopes=full)
        self.assertEqual(s.read_refresh()["scopes"],partial)

    def test_rotated_refresh_is_saved(self):
        s.save_refresh("old")
        s.token=s.read_refresh()
        with patch.object(s.requests,"post",return_value=self.token_response()):
            s.exchange({"grant_type":"refresh_token","refresh_token":"old"})
        self.assertEqual(s.read_refresh()["refresh_token"],"synthetic-refresh")
    def test_expired_refresh_removes_cache(self):
        s.save_refresh("old");s.token=s.read_refresh()
        with patch.object(s.requests,"post",return_value=self.token_response(400,{"error":"invalid_grant"})):
            with self.assertRaises(s.ApiError):s.exchange({"grant_type":"refresh_token","refresh_token":"old"})
        self.assertIsNone(s.token);self.assertFalse(s.TOKEN_PATH.exists())
    def test_network_failure_keeps_cache_and_backs_off(self):
        s.save_refresh("old");s.token=s.read_refresh()
        with patch.object(s.requests,"post",side_effect=s.requests.ConnectionError) as post:
            for _ in range(2):
                with self.assertRaises(s.ApiError):s.exchange({"grant_type":"refresh_token","refresh_token":"old"})
            post.assert_called_once()
        self.assertEqual(s.read_refresh()["refresh_token"],"old")
    def test_wrong_client_and_scopes_not_restored(self):
        s.save_refresh("old")
        with patch.object(s,"CLIENT","different-client"):self.assertIsNone(s.read_refresh())
        with patch.object(s,"SCOPES","different-scopes"):self.assertIsNone(s.read_refresh())
    def test_cache_permissions_and_symlink(self):
        s.save_refresh("old");s.TOKEN_PATH.chmod(0o644)
        self.assertIsNone(s.read_refresh())
        s.TOKEN_PATH.unlink()
        target=s.TOKEN_PATH.with_name("target");target.write_text("not a cache")
        s.TOKEN_PATH.symlink_to(target)
        self.assertIsNone(s.read_refresh())
    def test_api_401_does_not_replay_write(self):
        s.save_refresh("old")
        s.token={"refresh_token":"old","access_token":"old-access","expires_at":s.time.monotonic()+3600}
        with patch.object(s.requests,"request",return_value=self.token_response(401)) as api:
            with self.assertRaises(s.ApiError):s.spotify("PUT","/me/player/pause")
            api.assert_called_once()
        self.assertEqual(s.token["expires_at"],0)
        self.assertEqual(s.read_refresh()["refresh_token"],"old")
    def test_cache_not_served(self):
        s.save_refresh("old")
        self.assertEqual(self.client.get("/.spotify_token.json",base_url=self.url).status_code,404)
if __name__=="__main__":unittest.main()

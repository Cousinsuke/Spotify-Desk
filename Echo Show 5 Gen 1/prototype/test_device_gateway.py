"""Sample gateway authorization regression tests, no network or actual user data."""
import tempfile
import unittest
from pathlib import Path
import device_gateway as g

class GatewayTransportConfigTests(unittest.TestCase):
    def test_bounded_sync_workers(self):
        options=g.gateway_options(Path("/synthetic"),"192.168.50.10")
        self.assertEqual(options["worker_class"],"sync")
        self.assertEqual(options["workers"],3)
        self.assertEqual(options["threads"],1)
        self.assertEqual(options["timeout"],30)
        self.assertEqual(options["keepalive"],0)
        self.assertEqual(options["bind"],"192.168.50.10:8443")
        self.assertEqual(options["certfile"],"/synthetic/server.crt")
        self.assertEqual(options["keyfile"],"/synthetic/server.key")
        self.assertEqual(options["forwarded_allow_ips"],"")
        self.assertEqual(options["secure_scheme_headers"],{})

class GatewayTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.path=Path(self.tmp.name)/"devices.sqlite"
        g.setup_db(self.path)
        self.now=1000
        self.app=g.create_app(self.path,"192.168.50.10","192.168.50.0/24",lambda:self.now)
        self.client=self.app.test_client()
        self.base="https://192.168.50.10:8443"
    def req(self,path,method="GET",**kwargs):
        kwargs.setdefault("environ_overrides",{"REMOTE_ADDR":"192.168.50.20"})
        kwargs.setdefault("base_url",self.base)
        return self.client.open(path,method=method,**kwargs)
    def pair(self):
        return self.req("/pair","POST",data={"code":g.issue(self.path,self.now)},headers={"Origin":self.base})
    def test_unpaired(self):
        self.assertEqual(self.req("/").status_code,303)
        self.assertEqual(self.req("/app.js").status_code,401)
        self.assertEqual(self.req("/pair").status_code,200)
    def test_pair_cookie_and_sample(self):
        response=self.pair()
        self.assertEqual(response.status_code,303)
        cookie=response.headers["Set-Cookie"]
        for flag in ("Secure","HttpOnly","SameSite=Strict","Path=/","__Host-desk_device"):
            self.assertIn(flag,cookie)
        with self.req("/") as response:
            self.assertEqual(response.status_code,200)
            self.assertEqual(response.headers["Cache-Control"],"no-store")
        self.assertEqual(self.req("/?live=1").status_code,303)
        with self.req("/app.js") as response:
            self.assertEqual(response.status_code,200)
    def test_no_live_paths(self):
        self.pair()
        for path in ("/api/glucose","/api/spotify/state","/api/pc/state","/api/system","/spotify/login","/spotify/callback","/.env","/.spotify_token.json","/device_gateway.py","/ca.crt","/server.key"):
            self.assertEqual(self.req(path).status_code,404,path)
        self.assertEqual(self.req("/api/spotify/command","POST",headers={"Origin":self.base}).status_code,404)
    def test_boundary(self):
        self.assertEqual(self.req("/pair",base_url="http://192.168.50.10:8443").status_code,403)
        self.assertEqual(self.req("/pair",base_url="https://other:8443").status_code,403)
        self.assertEqual(self.req("/pair",environ_overrides={"REMOTE_ADDR":"192.168.51.20"}).status_code,403)
        self.assertEqual(self.req("/pair",headers={"Sec-Fetch-Site":"cross-site"}).status_code,403)
        self.assertEqual(self.req("/pair","POST",data={"code":"x"}).status_code,403)
    def test_pair_referrer_policy_and_origin(self):
        response=self.req("/pair")
        self.assertEqual(response.headers["Referrer-Policy"],"same-origin")
        code=g.issue(self.path,self.now)
        for origin in ("null","https://other.example",None):
            headers={"Origin":origin} if origin is not None else {}
            self.assertEqual(self.req("/pair","POST",data={"code":code},headers=headers).status_code,403)
        self.assertEqual(self.req("/pair","POST",data={"code":code},headers={"Origin":self.base,"Sec-Fetch-Site":"same-origin"}).status_code,303)
        with self.req("/") as response:
            self.assertEqual(response.headers["Referrer-Policy"],"no-referrer")
    def test_one_time_and_expiry(self):
        code=g.issue(self.path,self.now)
        token=g.exchange(self.path,code,self.now)
        self.assertTrue(g.authorized(self.path,token,self.now))
        self.assertIsNone(g.exchange(self.path,code,self.now))
        self.assertFalse(g.authorized(self.path,token,self.now+g.SESSION_SECONDS))
        code=g.issue(self.path,self.now)
        self.assertIsNone(g.exchange(self.path,code,self.now+600))
    def test_attempt_limit_and_revocation(self):
        code=g.issue(self.path,self.now)
        for _ in range(8):self.assertIsNone(g.exchange(self.path,"wrong",self.now))
        self.assertIsNone(g.exchange(self.path,code,self.now))
        self.pair()
        g.revoke(self.path)
        self.assertEqual(self.req("/").status_code,303)
    def test_private_network(self):
        for bind,network in (("0.0.0.0","0.0.0.0/0"),("192.168.50.10","192.168.0.0/16"),("8.8.8.8","8.8.8.0/24")):
            with self.assertRaises(ValueError):g.validate_network(bind,network)

class LiveGatewayTests(GatewayTests):
    def setUp(self):
        super().setUp()
        self.calls=[]
        def backend(method,path,params,body):
            self.calls.append((method,path,params,body))
            return {"synthetic":True},200
        self.app=g.create_app(self.path,"192.168.50.10","192.168.50.0/24",lambda:self.now,live=True,backend=backend)
        self.client=self.app.test_client()
    # Only run live-specific methods; base tests expect sample mode.
    def test_unpaired(self):
        for path in g.LIVE_GET:
            self.assertEqual(self.req(path,headers={"X-Desk-Preview":"1"}).status_code,401)
        self.assertEqual(self.calls,[])
    def test_pair_cookie_and_sample(self):
        self.pair()
        self.assertEqual(self.req("/").location,"/?live=1")
        with self.req("/?live=1") as response:
            self.assertIn(b'data-device-gateway="1"',response.data)
            self.assertIn("connect-src 'self'",response.headers["Content-Security-Policy"])
    def test_no_live_paths(self):
        self.pair()
        for path in ("/spotify/login","/spotify/callback","/.env","/.spotify_token.json","/api/unknown","/device_gateway.py"):
            self.assertEqual(self.req(path,headers={"X-Desk-Preview":"1"}).status_code,404)
        self.assertEqual(self.calls,[])
    def test_navigation_read_only(self):
        path="/api/desk/navigation"
        headers={"X-Desk-Preview":"1","Origin":self.base}
        self.assertEqual(self.req(path,headers=headers).status_code,401)
        self.pair()
        self.assertEqual(self.req(path).status_code,403)
        self.assertEqual(self.req(path,headers=headers).status_code,200)
        self.assertEqual(self.req(path+"?page=home",headers=headers).status_code,400)
        self.assertEqual(self.req(path,"POST",headers=headers,json={"page":"home"}).status_code,405)

    def test_live_allowlist(self):
        self.pair()
        expected={"/api/spotify/state","/api/spotify/devices","/api/spotify/lyrics","/api/spotify/queue","/api/spotify/home/top","/api/spotify/home/recent","/api/spotify/search","/api/spotify/library","/api/spotify/detail","/api/spotify/playlist-info","/api/spotify/playlist-membership","/api/pc/state",
                  "/api/weather","/api/glucose","/api/calendar","/api/system","/api/sports/f1","/api/desk/navigation"}
        self.assertEqual(g.LIVE_GET,expected)
        queries={"/api/spotify/search":{"q":"synthetic"},"/api/spotify/library":{"kind":"liked"},"/api/spotify/detail":{"kind":"album","id":"A"*22},"/api/spotify/playlist-info":{"id":"A"*22},"/api/spotify/playlist-membership":{"id":"A"*22,"uri":"spotify:track:"+"B"*22,"offset":"0"},"/api/sports/f1":{"view":"overview"}}
        for path in expected:
            self.assertEqual(self.req(path).status_code,403)
            query=queries.get(path,{})
            from urllib.parse import urlencode
            target=path+("?"+urlencode(query) if query else "")
            self.assertEqual(self.req(target,headers={"X-Desk-Preview":"1"}).json,{"synthetic":True})
        self.assertCountEqual(self.calls,[("GET",path,queries.get(path,{}),None) for path in expected])
        self.assertEqual(self.req("/api/calendar?month=2026-11-01",headers={"X-Desk-Preview":"1"}).status_code,200)
        self.assertEqual(self.calls[-1][2],{"month":"2026-11-01"})
        self.assertEqual(self.req("/api/calendar?url=http://example.com",headers={"X-Desk-Preview":"1"}).status_code,400)
    def test_f1_read_only(self):
        path="/api/sports/f1"
        self.pair()
        h={"X-Desk-Preview":"1","Origin":self.base}
        views=("overview","calendar","calendar-next","standings","results","qualifying","grid")
        for view in views:
            self.assertEqual(self.req(path+"?view="+view,headers=h).status_code,200)
        for query in ("","?view=unknown","?view=overview&view=grid","?view=overview&url=https://example.com","?url=https://example.com"):
            self.assertEqual(self.req(path+query,headers=h).status_code,400)
        self.assertEqual(self.req(path+"?view=overview","POST",headers=h,json={}).status_code,405)
        g.revoke(self.path)
        self.assertEqual(self.req(path+"?view=overview",headers=h).status_code,401)
        self.assertEqual(self.calls,[("GET",path,{"view":view},None) for view in views])

    def test_lyrics_read_only(self):
        path="/api/spotify/lyrics"
        self.pair()
        h={"X-Desk-Preview":"1","Origin":self.base}
        self.assertEqual(self.req(path,headers=h).status_code,200)
        self.assertEqual(self.req(path+"?url=https://example.com",headers=h).status_code,400)
        self.assertEqual(self.req(path,"POST",headers=h,json={}).status_code,405)
        g.revoke(self.path)
        self.assertEqual(self.req(path,headers=h).status_code,401)
        self.assertEqual(self.calls,[("GET",path,{},None)])

    def test_home_and_play_track_boundary(self):
        self.pair()
        h={"X-Desk-Preview":"1","Origin":self.base}
        for path in ("/api/spotify/home/top","/api/spotify/home/recent"):
            self.assertEqual(self.req(path,headers=h).status_code,200)
            self.assertEqual(self.req(path+"?url=https://example.com",headers=h).status_code,400)
            self.assertEqual(self.req(path,"POST",headers=h,json={}).status_code,405)
        uri="spotify:track:"+"A"*22
        for value,device in ((uri,None),("spotify:album:"+"A"*22,"d"),("https://example.com","d")):
            self.assertEqual(self.req("/api/spotify/command","POST",headers=h,json={"action":"play_track","value":value,"device":device}).status_code,400)
        self.assertEqual(self.req("/api/spotify/command","POST",headers=h,json={"action":"play_track","value":uri,"device":"d"}).status_code,200)
        g.revoke(self.path)
        self.assertEqual(self.req("/api/spotify/home/top",headers=h).status_code,401)

    def test_play_track_selected_boundary(self):
        self.pair()
        h={"X-Desk-Preview":"1","Origin":self.base};path="/api/spotify/command"
        uri="spotify:track:"+"A"*22
        for value,device in ((uri,None),("spotify:album:"+"A"*22,"d"),(uri,"")):
            self.assertEqual(self.req(path,"POST",headers=h,json={"action":"play_track_selected","value":value,"device":device}).status_code,400)
        self.assertEqual(self.req(path,"POST",headers=h,json={"action":"play_track_selected","value":uri,"device":"d"}).status_code,200)
        self.assertEqual(self.calls,[("POST",path,{},{"action":"play_track_selected","value":uri,"device":"d"})])

    def test_queue_jump_boundary(self):
        self.pair()
        h={"X-Desk-Preview":"1","Origin":self.base}
        current="spotify:track:"+"A"*22;next_uri="spotify:track:"+"B"*22
        data={"action":"queue_next","value":next_uri,"uri":current,"device":"d"}
        path="/api/spotify/command"
        for invalid in ({**data,"value":current},{**data,"uri":"bad"},{**data,"device":""},{**data,"value":30}):
            self.assertEqual(self.req(path,"POST",headers=h,json=invalid).status_code,400)
        self.assertEqual(self.req(path,"POST",headers=h,json=data).status_code,200)
        self.assertEqual(self.calls[-1],("POST",path,{},data))

    def test_playlist_edit_boundary(self):
        self.pair()
        h={"X-Desk-Preview":"1","Origin":self.base};path="/api/spotify/playlist-edit"
        ident="A"*22;uri="spotify:track:"+"B"*22
        valid={"action":"add","id":ident,"uri":uri}
        for body in ({"action":"delete","id":ident},{**valid,"url":"https://example.com"},{**valid,"id":"bad"},{**valid,"uri":"spotify:album:"+"B"*22},{"action":"reorder","id":ident,"start":0,"before":1,"snapshot":"abc"},{"action":"create","name":"x","description":"","public":"false"}):
            self.assertEqual(self.req(path,"POST",headers=h,json=body).status_code,400)
        self.assertEqual(self.req(path,"POST",headers=h,json=valid).status_code,200)
        self.assertEqual(self.calls[-1],("POST",path,{},valid))
        self.assertEqual(self.req(path,headers=h).status_code,405)
        g.revoke(self.path)
        self.assertEqual(self.req(path,"POST",headers=h,json=valid).status_code,401)

    def test_artist_release_paging(self):
        self.pair()
        h={"X-Desk-Preview":"1","Origin":self.base};ident="A"*22
        path="/api/spotify/detail"
        self.assertEqual(self.req(path+"?kind=artist&id="+ident+"&offset=10",headers=h).status_code,200)
        self.assertEqual(self.calls[-1],("GET",path,{"kind":"artist","id":ident,"offset":"10"},None))
        for query in ("?kind=artist&id="+ident+"&offset=5","?kind=album&id="+ident+"&offset=10","?kind=playlist&id="+ident+"&offset=10"):
            self.assertEqual(self.req(path+query,headers=h).status_code,400)

    def test_catalogue_and_collection_boundary(self):
        self.pair()
        h={"X-Desk-Preview":"1","Origin":self.base}
        for path in ("/api/spotify/library","/api/spotify/detail?kind=album&id=bad","/api/spotify/library?kind=liked&offset=1","/api/spotify/library?kind=artist&offset=20","/api/spotify/library?kind=liked&url=x"):
            self.assertEqual(self.req(path,headers=h).status_code,400)
        self.assertEqual(self.req("/api/spotify/library?kind=artist&after="+"A"*22,headers=h).status_code,200)
        path="/api/spotify/command";uri="spotify:album:"+"A"*22
        for value in ({"context":"bad","shuffle":False},{"context":uri,"shuffle":"false"},{"uris":[],"shuffle":False}):
            self.assertEqual(self.req(path,"POST",headers=h,json={"action":"play_collection_selected","value":value,"device":"d"}).status_code,400)
        self.assertEqual(self.req(path,"POST",headers=h,json={"action":"play_collection_selected","value":{"context":uri,"shuffle":True},"device":"d"}).status_code,200)

    def test_search_boundary(self):
        self.pair()
        h={"X-Desk-Preview":"1","Origin":self.base};path="/api/spotify/search"
        for query in ("","?q=","?q=a&q=b","?q=a&url=x","?q="+"x"*101,"?q=a%00b"):
            self.assertEqual(self.req(path+query,headers=h).status_code,400)
        self.assertEqual(self.req(path+"?q=drum%20bass",headers=h).status_code,200)
        self.assertEqual(self.calls,[("GET",path,{"q":"drum bass"},None)])
        self.assertEqual(self.req(path+"?q=test","POST",headers=h,json={}).status_code,405)
        g.revoke(self.path)
        self.assertEqual(self.req(path+"?q=test",headers=h).status_code,401)

    def test_queue_read_only(self):
        self.pair()
        path="/api/spotify/queue"
        h={"X-Desk-Preview":"1","Origin":self.base}
        self.assertEqual(self.req(path,headers=h).status_code,200)
        self.assertEqual(self.req(path+"?device=other",headers=h).status_code,400)
        self.assertEqual(self.req(path,"POST",headers=h,json={}).status_code,405)
        g.revoke(self.path)
        self.assertEqual(self.req(path,headers=h).status_code,401)
        self.assertEqual(self.calls,[("GET",path,{},None)])

    def test_pc_state_read_only(self):
        self.pair()
        h={"X-Desk-Preview":"1","Origin":self.base}
        self.assertEqual(self.req("/api/pc/state",headers=h).status_code,200)
        self.assertEqual(self.req("/api/pc/state?fresh=1",headers=h).status_code,400)
        self.assertEqual(self.req("/api/pc/state","POST",headers=h,json={"action":"toggle","value":True}).status_code,405)
        self.assertEqual(self.req("/api/pc/command","POST",headers=h,json={"action":"toggle","value":True}).status_code,400)
        g.revoke(self.path)
        self.assertEqual(self.req("/api/pc/state",headers=h).status_code,401)
        self.assertEqual(self.calls,[("GET","/api/pc/state",{},None)])

    def test_pc_command_boundary(self):
        path="/api/pc/command"
        h={"X-Desk-Preview":"1","Origin":self.base}
        data={"action":"pause","trackKey":"a"*64}
        self.assertEqual(self.req(path,"POST",headers=h,json=data).status_code,401)
        self.pair()
        self.assertEqual(self.req(path,headers=h).status_code,405)
        self.assertEqual(self.req(path,"POST",headers={"X-Desk-Preview":"1"},json=data).status_code,403)
        self.assertEqual(self.req(path+"?fresh=1","POST",headers=h,json=data).status_code,400)
        self.assertEqual(self.req(path,"POST",headers=h,json={**data,"action":"volume"}).status_code,400)
        self.assertEqual(self.req(path,"POST",headers=h,json=data).status_code,200)
        g.revoke(self.path)
        self.assertEqual(self.req(path,"POST",headers=h,json=data).status_code,401)
        self.assertEqual(self.calls,[("POST",path,{},data)])

    def test_fast_playback_state_query_allowlist(self):
        self.pair()
        h={"X-Desk-Preview":"1"}
        for query in ("fresh=1&fast=1","fast=1&fresh=1"):
            self.assertEqual(self.req("/api/spotify/state?"+query,headers=h).status_code,200)
            self.assertEqual(self.calls[-1][2],{"fresh":"1","fast":"1"})
        for query in ("fast=1","fresh=1&fast=2","fresh=1&fast=1&fast=1","fresh=1&fast=1&url=x"):
            self.assertEqual(self.req("/api/spotify/state?"+query,headers=h).status_code,400)
    def test_live_write_and_revoke(self):
        self.pair()
        h={"Origin":self.base,"X-Desk-Preview":"1"}
        url=g.LIVE_POST
        self.assertEqual(self.req(url,"POST",json={"action":"toggle","value":True},headers=h).status_code,200)
        self.assertEqual(self.req(url,"POST",json={"action":"toggle"},headers=h).status_code,400)
        self.assertEqual(self.req(url,"POST",json={"action":"toggle","value":True},headers={"X-Desk-Preview":"1"}).status_code,403)
        g.revoke(self.path)
        self.assertEqual(self.req(url,"POST",json={"action":"toggle","value":True},headers=h).status_code,401)
        self.assertEqual(self.req("/api/device/session",headers={"X-Desk-Preview":"1"}).status_code,401)
        self.assertEqual(len(self.calls),1)
    def test_local_transport_guard(self):
        with self.assertRaises(ValueError):g.local_api("GET","/spotify/login",{},None)

if __name__=="__main__":unittest.main()


class VolumeCommandValidationTests(unittest.TestCase):
    def test_volume_command_bounds(self):
        from device_gateway import command_body
        for value in (-25,-5,5,25):
            data={"action":"volume","device":"example","value":value}
            self.assertEqual(command_body(data),data)
        for value in (None,True,0,1,30,-30,5.0,"5"):
            with self.assertRaises(ValueError):
                command_body({"action":"volume","device":"example","value":value})
        with self.assertRaises(ValueError):
            command_body({"action":"volume","value":5})

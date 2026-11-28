'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'app.js'),'utf8'),css=fs.readFileSync(path.join(__dirname,'style.css'),'utf8');
const start=source.indexOf('const homeOptions='),end=source.indexOf('const defaults=',start);
assert.ok(start>=0&&end>start);
const {normaliseHome:n,homeClockParts:c,homeOptions:o,homeWidgetPlan:plan,changeHomePreference:change,homeWidgetColumns:columns}=new Function(source.slice(start,end)+';return {normaliseHome,homeClockParts,homeOptions,homeWidgetPlan,changeHomePreference,homeWidgetColumns};')();
const defaults=n();
assert.equal(defaults.homeLayout,'classic');assert.equal(defaults.homeClock,'thin');assert.equal(defaults.homeWallpaper,'abstract');
assert.equal(defaults.homeHeadings,'off');assert.equal(defaults.homeMarquee,'on');
assert.deepEqual(n({homeLayout:'bad',homeClock:null,homeWallpaper:'<invalid>'}),n());
assert.deepEqual(n({homeLayout:'minimal',homeClock:'analogue',homeWallpaper:'ocean'}),{...defaults,homeLayout:'minimal',homeClock:'analogue',homeWallpaper:'ocean'});
assert.deepEqual(n(JSON.parse(JSON.stringify(n({homeLayout:'split',homeClock:'blocks',homeWallpaper:'solid'})))),{...defaults,homeLayout:'split',homePlacement:'left',homeClock:'blocks',homeWallpaper:'solid'});
assert.deepEqual(c(0,0),{hour:'00',minute:'00',hourAngle:0,minuteAngle:0});
assert.deepEqual(c(15,30),{hour:'15',minute:'30',hourAngle:105,minuteAngle:180});
assert.deepEqual(c(23,59),{hour:'23',minute:'59',hourAngle:359.5,minuteAngle:354});
assert.equal(o.homeClock.length,4);assert.equal(o.homeWallpaper.length,5);assert.equal(o.homeLayout.length,5);
assert.ok(source.includes('Object.assign(prefs,normaliseHome(p))'));
assert.ok(source.includes('...normaliseHome(),autoHide:'));
assert.ok(source.includes("if(active==='home'&&(Object.prototype.hasOwnProperty.call(homeOptions,k)||k==='animation'))renderHome()"));
assert.deepEqual(plan(defaults).widgets.map(w=>w.id),['weather','spotify','glucose']);
assert.deepEqual(plan({homeLayout:'minimal'}).widgets,[]);
assert.deepEqual(plan({homeLayout:'spotify',homeSpotifySize:'hidden'}).widgets,[{id:'spotify',size:'large',weight:1}]);
assert.equal(plan({homeLayout:'split'}).placement,'left');
for(const layout of ['classic','split','spotify','minimal','custom']){
  for(const placement of ['top','left','off']){
    const next=change({homeLayout:layout},'homePlacement',placement);
    assert.equal(next.homeLayout,'custom');
    assert.equal(plan(next).placement,placement);
  }
}
assert.equal(change({homeLayout:'custom',homePlacement:'off'},'homeLayout','split').homePlacement,'left');
assert.equal(change(defaults,'homeSpotifyStyle','full').homeSpotifyStyle,'full');
assert.equal(change(defaults,'homeSpotifyStyle','bad').homeSpotifyStyle,'summary');
assert.equal(defaults.homeSpotifyControls,'transport');
assert.equal(defaults.homeSpotifyProgress,'off');
assert.equal(change(defaults,'homeSpotifyProgress','on').homeSpotifyProgress,'on');
assert.equal(n({homeSpotifyProgress:'bad'}).homeSpotifyProgress,'off');
const allowStart=source.indexOf('function homeTransportAllowed('),allowEnd=source.indexOf('function updateHomeTransport(',allowStart);
const allow=new Function(source.slice(allowStart,allowEnd)+';return homeTransportAllowed;')();
const liveState={controllable:true,playing:true,disallows:{}};
for(const action of ['toggle','previous','next']){
  assert.equal(allow(action,liveState,'spotify',true,false,false),true);
  assert.equal(allow(action,liveState,'spotify',true,true,false),false);
  assert.equal(allow(action,liveState,'spotify',false,false,false),false);
  assert.equal(allow(action,liveState,'pc',true,false,false),false);
  assert.equal(allow(action,liveState,'pc',true,false,true),true);
}
assert.equal(allow('toggle',{...liveState,disallows:{pausing:true}},'spotify',true,false,false),false);
assert.equal(allow('save',liveState,'sample',true,false,true),false);
const markStart=source.indexOf('function homeWidgetMarkup('),markEnd=source.indexOf('function updateHomeSpotify(',markStart);
const markup=new Function('prefs','apps','transportIcon',source.slice(markStart,markEnd)+';return homeWidgetMarkup;');
for(const controls of ['transport','play','off']){
  const render=markup({...defaults,homeSpotifyStyle:'full',homeSpotifyControls:controls},{spotify:'Spotify'},()=>'<svg/>');
  const html=render({id:'spotify',size:'normal'},false);
  assert.ok(html.startsWith('<section'));
  assert.ok(html.includes('id="homeArt"'));
  assert.ok(!html.includes('homeSpotifyStatus'));
  assert.ok(!html.includes('id="homeProgress"'));
  assert.equal((html.match(/data-home-music=/g)||[]).length,controls==='transport'?3:controls==='play'?1:0);
  assert.ok(html.includes('data-page="spotify"'));
}
for(const hero of [false,true]){
  const render=markup({...defaults,homeSpotifyStyle:hero?'summary':'full',homeSpotifyProgress:'on',homeSpotifyControls:'off'},{spotify:'Spotify'},()=>'<svg/>');
  const html=render({id:'spotify',size:'normal'},hero);
  assert.ok(html.includes('id="homeProgress"'));
  assert.ok(html.includes('role="progressbar"'));
  assert.ok(html.includes('id="homeElapsed"'));
  assert.ok(html.includes('id="homeDuration"'));
  assert.ok(!html.includes('type="range"'));
}
const summary=markup({...defaults,homeSpotifyProgress:'on'},{spotify:'Spotify'},()=>'<svg/>');
assert.ok(!summary({id:'spotify',size:'normal'},false).includes('id="homeProgress"'));
const progressStart=source.indexOf('function homeProgressValues('),progressEnd=source.indexOf('function homeTransportAllowed(',progressStart);
const values=new Function(source.slice(progressStart,progressEnd)+';return homeProgressValues;')();
assert.deepEqual(values(true,92.9,252),{elapsed:92,total:252,percent:36.5});
assert.deepEqual(values(true,-5,100),{elapsed:0,total:100,percent:0});
assert.deepEqual(values(true,120,100),{elapsed:100,total:100,percent:100});
assert.equal(values(false,10,100),null);
assert.equal(values(true,10,0),null);
assert.equal(values(true,NaN,100),null);
assert.equal(values(true,0,undefined),null);
assert.ok(source.includes("if(active==='home'){updateHomeProgress();return}"));
assert.ok(source.includes("if(bar.dataset.progress===signature)return"));
assert.ok(css.includes('.home-progress-bar{height:4px'));
assert.ok(source.includes("if(b.dataset.homeMusic){homeMusicAction(b.dataset.homeMusic);return}"));
assert.ok(!source.includes('home-summary-row'));
assert.ok(!source.includes('homeSpotifyStatus'));
assert.ok(!css.includes('.home-rich{'));
assert.ok(css.includes('.home-weather-main{display:flex'));
assert.ok(css.includes('#homeGlucoseTrend{font-size:.68em'));
assert.ok(source.includes("homeText('homeWeatherTemp',weather.current.temp+'°')"));
assert.ok(source.includes("homeText('homeGlucoseNumber',available?s.latest.mmol.toFixed(1):'Not live')"));
const orderIds=o.homeOrder.map(([id])=>id);
for(const order of orderIds){
 for(const size of ['compact','normal','large']){
  const p=plan({homeOrder:order,homeSpotifyStyle:'full',homeSpotifySize:size});
  const cols=columns(p.widgets,true);
  assert.equal((cols.match(/minmax\(/g)||[]).length,3);
  assert.equal((cols.match(/min\(210px,42%\)/g)||[]).length,1);
  assert.ok(cols.includes('min(108px,22%)'));
  assert.ok(cols.includes('min(118px,24%)'));
  assert.deepEqual(p.widgets.map(w=>w.id),order.split('-'));
 }
}
assert.equal(columns(plan({homeLayout:'spotify'}).widgets,true),'minmax(0,1fr)');
assert.equal(columns(plan({homeLayout:'minimal'}).widgets,false),'');
assert.ok(!columns(plan(defaults).widgets,false).includes('210px'));
assert.ok(source.includes("homeWidgetColumns(plan.widgets,!!full)"));

assert.ok(css.includes('.home-transport button{display:grid'));

// One shared alignment rule for full player / Spotify-only, regardless of progress or controls preference.
const transportRules=[...css.matchAll(/([^{}]*\.home-transport\s*)\{([^{}]*)\}/g)];
assert.equal(transportRules.filter(([,selector,body])=>/justify-content\s*:/.test(body)).length,1);
assert.ok(transportRules.some(([,selector,body])=>selector.trim()==='#screen[data-page=home] .home-transport'&&/justify-content\s*:\s*center(?:;|$)/.test(body)));
for(const hero of [false,true]){
 for(const progress of ['off','on']){
  for(const controls of ['transport','play','off']){
   const render=markup({...defaults,homeSpotifyStyle:hero?'summary':'full',homeSpotifyProgress:progress,homeSpotifyControls:controls},{spotify:'Spotify'},()=>'<svg/>');
   const html=render({id:'spotify',size:'normal'},hero);
   assert.equal(html.includes('class="home-transport"'),controls!=='off');
   assert.equal(html.includes('id="homeProgress"'),progress==='on');
   assert.equal((html.match(/data-home-music=/g)||[]).length,controls==='transport'?3:controls==='play'?1:0);
  }
 }
}

assert.equal(plan({homeLayout:'custom',homePlacement:'off'}).placement,'off');
assert.deepEqual(plan({homeLayout:'custom',homeOrder:'glucose-spotify-weather',homeWeatherSize:'hidden',homeGlucoseSize:'large'}).widgets.map(w=>[w.id,w.size]),[['glucose','large'],['spotify','normal']]);
assert.deepEqual(plan({homeLayout:'custom',homeOrder:'bad',homeGlucoseSize:'bad'}).widgets,plan(defaults).widgets);
assert.equal(plan({homeWeatherSize:'hidden',homeSpotifySize:'hidden',homeGlucoseSize:'hidden'}).widgets.length,0);
assert.ok(source.includes('stopHomeMarquees();'));
assert.ok(source.includes('distance>2'));
assert.ok(source.includes("prefs.animation!=='none'"));
assert.ok(source.includes("label.hidden=s.status==='live'&&prefs.homeHeadings==='off'"));
assert.ok(source.includes(":'Glucose · not live'"));
assert.ok(source.includes('window.EchoAlbumPalette.approvedUrl(s.art)'));
assert.ok(css.includes('@keyframes home-marquee'));
assert.ok(css.includes('[data-home-visible=true]'));
assert.ok(css.includes('#homeGlucose[data-available=false]'));
assert.ok(source.includes('if(liveEnabled)renderLiveState()'));
assert.ok(css.includes('[data-home-layout=minimal] .tiles{display:none}'));
assert.ok(css.includes('[data-home-layout=split] #page'));
for(const id of ['ocean','dusk','forest','solid'])assert.ok(css.includes('[data-home-wallpaper='+id+']'));
assert.ok(css.includes('rotate(var(--hour-angle,0deg))'));
console.log('Home customization, widget plan and overflow guards passed');

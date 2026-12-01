'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'app.js'),'utf8'),css=fs.readFileSync(path.join(__dirname,'style.css'),'utf8');
const a=source.indexOf('function homeSpotifyDisplay('),b=source.indexOf('function updateHomeSpotify(',a);
const display=new Function(source.slice(a,b)+';return homeSpotifyDisplay')();
const s={connected:true,title:'Synthetic track',artist:'Synthetic artist',art:'cover',inactive:true,controllable:true};
assert.deepEqual(display(s),{available:false,showTrack:true,title:s.title,artist:s.artist});
assert.deepEqual(display({...s,inactive:false}),{available:true,showTrack:true,title:s.title,artist:s.artist});
assert.equal(display({...s,title:null}).title,'No active playback');
assert.equal(display({...s,error:'error'}).showTrack,false);
assert.equal(display({...s,connected:false}).showTrack,false);
assert.equal(display(s,'pc').showTrack,false);
assert.equal(display({...s,inactive:false},'sample').showTrack,true);
assert.ok(source.includes("updateHomeTransport(s,source,available)"));
assert.ok(source.includes("!sample&&showTrack?window.EchoAlbumPalette.approvedUrl(s.art)"));
assert.ok(source.includes("!s.inactive&&s.title"));
const c=source.indexOf('function glucoseTrendIcon('),d=source.indexOf('function updateHomeGlucose()',c);
const {glucoseTrendIcon,renderGlucoseTrend}=new Function(source.slice(c,d)+';return {glucoseTrendIcon,renderGlucoseTrend}')();
for(const [arrow,rotation,double] of [['↑',0,false],['↑↑',0,true],['↗',45,false],['→',90,false],['↘',135,false],['↓',180,false],['↓↓',180,true]]){
 const icon=glucoseTrendIcon(arrow);assert.equal(icon.double,double);assert.ok(icon.svg.includes('rotate('+rotation+' 12 12)'));assert.ok(icon.svg.includes('stroke-width="3.4"'));assert.ok(icon.label.length>0);
}
for(const invalid of ['',null,undefined,'?','constructor','<svg>'])assert.equal(glucoseTrendIcon(invalid),null);
const el={dataset:{},attrs:{},hidden:false,innerHTML:'',setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]},replaceChildren(){this.innerHTML=''}};
renderGlucoseTrend(el,'↗');assert.equal(el.hidden,false);assert.equal(el.attrs['aria-label'],'Rising gradually');assert.ok(el.innerHTML.includes('<svg'));
renderGlucoseTrend(el,'');assert.equal(el.hidden,true);assert.equal(el.innerHTML,'');
assert.ok(source.includes("renderGlucoseTrend(trend,arrow)"));
assert.ok(source.includes("renderGlucoseTrend(arrow,s.status==='stale'?'':p?.arrow||'')"));
assert.ok(css.includes('#homeGlucoseTrend{font-size:1em'));
console.log('Home historical Spotify metadata and glucose trend checks passed');

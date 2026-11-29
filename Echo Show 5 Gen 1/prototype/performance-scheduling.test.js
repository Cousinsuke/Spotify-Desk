'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'app.js'),'utf8');
const start=source.indexOf('let liveProgressTimer=null;'),end=source.indexOf('// Theme-native dropdowns',start);
assert.ok(start>=0&&end>start);
function run(liveEnabled){
  const document={hidden:false},elements=new Set(),timers=new Map();
  let next=0,updates=0;
  const startTimer=(fn,ms)=>{assert.equal(ms,200);const id=++next;timers.set(id,fn);return id};
  const stopTimer=id=>{assert.ok(timers.delete(id))};
  const api=new Function('liveEnabled','document','$','setInterval','clearInterval','updateLiveProgress',
    "let active='home';"+source.slice(start,end)+";return {sync:syncLiveProgressTimer,page:p=>{active=p}};")
    (liveEnabled,document,id=>elements.has(id),startTimer,stopTimer,()=>updates++);
  const show=(page,ids=[])=>{api.page(page);elements.clear();ids.forEach(id=>elements.add(id));api.sync()};
  show('home');assert.equal(timers.size,0);assert.equal(updates,0);
  show('home',['homeProgress']);assert.equal(timers.size,liveEnabled?1:0);
  const first=next;api.sync();assert.equal(next,first);
  show('spotify',['seek']);assert.equal(timers.size,liveEnabled?1:0);assert.equal(next,first);
  for(const page of ['weather','glucose','settings','calendar','system']){show(page);assert.equal(timers.size,0)}
  show('spotify',['seek']);assert.equal(timers.size,liveEnabled?1:0);
  document.hidden=true;api.sync();assert.equal(timers.size,0);
  document.hidden=false;api.sync();assert.equal(timers.size,liveEnabled?1:0);
  show('home',['homeProgress']);show('home');assert.equal(timers.size,0);
  assert.equal(updates>0,liveEnabled);
}
run(true);run(false);
assert.ok(source.includes("function updateLiveProgress(){if(document.hidden)return;"));
assert.ok(source.includes('queueHomeMarquees();\n  syncLiveProgressTimer();'));
assert.ok(source.includes("}syncLiveProgressTimer()}\nfunction navigate"));
assert.ok(source.includes("else closeThemedSelect(false);if(document.hidden)resetLyrics();else if(lyricsOpen)syncLyricsView(pcSelected?pcState:live.state);syncLiveProgressTimer()"));
assert.equal((source.match(/setInterval\(updateLiveProgress,200\)/g)||[]).length,1);
const clock=source.slice(source.indexOf('function clock(){'),source.indexOf('function homeClockMarkup()'));
assert.ok(!clock.includes('new Intl.DateTimeFormat'));
assert.ok(clock.includes('homeDateFormatter.format(now)'));
assert.ok(source.indexOf('if(bar.dataset.progress===signature)return;')<source.indexOf("const elapsed=v?music.time(v.elapsed)"));
console.log('Visible progress scheduler and redundant work guards passed');

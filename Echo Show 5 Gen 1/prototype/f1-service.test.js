'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'f1-app.js'),'utf8');
const app=fs.readFileSync(path.join(__dirname,'app.js'),'utf8');
const {countdown,createSportsLifetime}=new Function(source.replace(/^export /gm,'')+';return {countdown,createSportsLifetime}')();
(async()=>{
assert.equal(countdown(null),'Time TBC');
assert.equal(countdown('2027-01-02T01:02:00Z',Date.parse('2027-01-01T00:00:00Z')),'1d 01h 02m');
const pending=[],events=[],timers=new Map();let id=0;
const life=createSportsLifetime({request:(view,signal)=>new Promise(resolve=>pending.push({view,signal,resolve})),render:(...args)=>events.push(args),visible:()=>true,delay:fn=>{timers.set(++id,fn);return id},cancel:i=>timers.delete(i)});
assert.equal(pending.length,0);assert.equal(timers.size,0);
life.open('overview');life.open('standings');assert.equal(pending[0].signal.aborted,true);
pending[0].resolve({status:'ready'});await Promise.resolve();assert.ok(!events.some(e=>e[0]==='ready'));
pending[1].resolve({status:'pending'});await Promise.resolve();assert.equal(timers.size,1);
const [k,cb]=[...timers][0];timers.delete(k);cb();assert.equal(pending.length,3);
life.destroy();assert.equal(pending[2].signal.aborted,true);assert.equal(timers.size,0);
pending[2].resolve({status:'ready'});await Promise.resolve();assert.ok(!events.some(e=>e[0]==='ready'));
assert.ok(app.includes("await import('./f1-app.js')"));assert.ok(app.includes("if(active==='f1')stopSportsApp()"));
assert.ok(app.includes("if(document.hidden)stopSportsApp();else renderSportsApp()"));
const {content}=new Function(source.replace(/^export /gm,'')+';return {content}')();
assert.ok(content({races:[],lastRace:{name:'Abu Dhabi Grand Prix'}},'overview').includes('Abu Dhabi Grand Prix'));
assert.ok(content({year:2027,races:[]},'calendar-next').includes('2027 season'));
assert.ok(source.includes("['calendar-next','Next season']"));
const css=fs.readFileSync(path.join(__dirname,'style.css'),'utf8');
const standings=content({year:2026,drivers:[{position:1,name:'Andrea Kimi Antonelli',team:'Mercedes',points:442}],constructors:[{position:1,name:'Mercedes',points:736}]},'standings');
assert.equal((standings.match(/class="f1-scroll-body"/g)||[]).length,2);
assert.ok(standings.includes('aria-label="Driver standings" tabindex="0"'));
assert.ok(standings.includes('aria-label="Constructor standings" tabindex="0"'));
assert.ok(standings.includes('Andrea Kimi Antonelli'));
assert.ok(source.includes('body.dataset.view=v;'));
assert.ok(css.includes('.f1-content[data-view=standings]{overflow:hidden}'));
assert.ok(css.includes('.f1-standings{height:100%;min-height:0;grid-template-rows:minmax(0,1fr)}'));
assert.ok(/\.f1-scroll-body\{[^}]*overflow-y:auto[^}]*overscroll-behavior:contain/.test(css));
assert.ok(css.includes('.f1-row strong,.f1-row small{white-space:normal;overflow:visible;overflow-wrap:anywhere'));
assert.ok(css.includes('.f1-number{flex:0 0 auto;max-width:48%'));
const longRace='São Paulo Grand Prix',longCircuit='Autódromo José Carlos Pace International Circuit';
for(const view of ['calendar','calendar-next']){
  const html=content({year:2027,races:[{round:1,name:longRace,circuit:longCircuit,date:'2027-11-07',start:'2027-11-07T17:00:00Z'}]},view);
  assert.ok(html.includes('class="f1-list-view"'));
  assert.ok(html.includes('aria-label="Race calendar" tabindex="0"'));
  assert.ok(html.includes(longRace)&&html.includes(longCircuit)&&html.includes('17:00'));
}
for(const view of ['results','qualifying','grid']){
  const html=content({race:longRace,rows:[{position:'1',name:'Andrea Kimi Antonelli',team:'Mercedes AMG Petronas Formula One Team',detail:'Pit lane / no grid position'}]},view);
  assert.ok(html.includes('class="f1-list-view"'));
  assert.ok(html.includes('aria-label="Session results" tabindex="0"'));
  assert.ok(html.includes('Andrea Kimi Antonelli')&&html.includes('Mercedes AMG Petronas Formula One Team')&&html.includes('Pit lane / no grid position'));
}
assert.ok(css.includes('#screen:not(.expanded) .f1-list-view{padding-right:16px}'));
assert.ok(css.includes('grid-template-columns:22px minmax(0,1fr) minmax(0,30%)'));
assert.ok(css.includes('.f1-list-view>.f1-list{flex:1;min-height:0;min-width:0;overflow-y:auto'));
assert.ok(css.includes('height:auto;max-height:none;white-space:normal;overflow:visible;overflow-wrap:break-word'));
assert.ok(!standings.includes('f1-list-view'));
console.log('F1 lifetime, standings and calendar/results layout checks passed');
})().catch(e=>{console.error(e);process.exitCode=1});

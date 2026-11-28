'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const css=fs.readFileSync(path.join(__dirname,'style.css'),'utf8');
const start=css.indexOf('/* Compact landscape:');
assert.ok(start>=0);
const rules=css.slice(start);
for(const expected of [
  '(max-width:840px)','(max-height:420px)',
  '.weather-current{min-height:84px',
  '.forecast-day,.forecast-hours .hour-card{height:108px',
  '#weatherDetails{inset:14px 34px 24px;max-height:none;overflow-y:auto',
  '#weatherDetails .hourly-days{min-height:112px',
  '#weatherDetails .weather-detail-stats{gap:5px}',
  '.cal-grid{grid-template-rows:20px repeat(6,minmax(0,1fr))}',
  '.sys-panel{padding:10px}',
  '#rail button{min-height:0}'
])assert.ok(rules.includes(expected),expected);
assert.ok(!rules.includes('data-page=glucose'));
assert.ok(!rules.includes('data-page=home'));
assert.ok(css.includes('.cal-agenda{background:'));
assert.ok(css.includes('.weather-detail-stats{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)'));
assert.ok(!rules.includes('#weatherDetails .weather-detail-stats{grid-template-columns:repeat(6'));
const app=fs.readFileSync(path.join(__dirname,'app.js'),'utf8');
const startDetail=app.indexOf('function renderWeatherDetails(');
const endDetail=app.indexOf('\n}',startDetail)+2;
assert.ok(startDetail>=0&&endDetail>startDetail);
const render=new Function('$','weather','weatherDay','prefs','weatherHours',app.slice(startDetail,endDetail)+';renderWeatherDetails();');
for(const [day,enabled,expected] of [[0,true,6],[1,true,5],[1,false,3]]){
  const host={innerHTML:''},hours={scrollLeft:0};
  const data={high:12,low:6,temp:11,feels:10,humidity:80,rain:25,sunrise:'07:44',sunset:'16:06',condition:'rain'};
  const weather={enabled,current:data,summary:()=>data,icon:()=>'',conditions:{rain:'Rain'},fullDate:()=>'',label:()=>'',hourly:()=>[]};
  render(id=>id==='weatherDetails'?host:hours,weather,day,{weatherIcons:'colour'},()=>'');
  const stats=host.innerHTML.split('<div class="weather-detail-stats">')[1];
  assert.equal((stats.match(/<div><span>/g)||[]).length,expected);
}
assert.ok(css.includes('overflow-y:auto;overflow-x:hidden'));
assert.ok(css.includes('#forecastDays,#weatherDetails #detailHours{'));
console.log('Compact layout source checks passed; verify actual bounds and scroll on device.');

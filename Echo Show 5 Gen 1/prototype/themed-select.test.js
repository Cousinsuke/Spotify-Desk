'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const app=fs.readFileSync(path.join(__dirname,'app.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'style.css'),'utf8');
const live=fs.readFileSync(path.join(__dirname,'spotify-live.js'),'utf8');
for(const part of [
  "screen.querySelectorAll('select')",
  'select.hidden=true;select.tabIndex=-1',
  "select.dispatchEvent(new Event('change',{bubbles:true}))",
  "button.disabled=option.disabled",
  "panel.setAttribute('aria-modal','true')",
  "e.key==='Escape'",
  "current.trigger.focus({preventScroll:true})",
  'themedSelectObserver.observe(screen',
  'weatherRenderDeferred=true',
  "active==='spotify'?2000:5000",
  "select.hasAttribute('data-mode')",
  "if(i===select.selectedIndex)button.insertAdjacentHTML('beforeend',selectionMark)",
  "if(d.active)b.insertAdjacentHTML('beforeend',selectionMark)",
])assert.ok(app.includes(part),part);
assert.ok(css.includes('-webkit-tap-highlight-color:transparent'));
assert.ok(css.includes('[data-input=touch] button:focus'));
assert.ok(css.includes('.themed-select-panel'));
assert.ok(!app.includes("mark.textContent='✓'"));
const markStart=app.indexOf('const selectionMark='),markEnd=app.indexOf('// App preferences',markStart);
assert.ok(markStart>=0&&markEnd>markStart);
const mark=new Function(app.slice(markStart,markEnd)+';return selectionMark;')();
assert.ok(mark.includes('aria-hidden="true"'));
assert.ok(mark.includes('<circle'));
assert.ok(mark.includes('stroke-width="2.2"'));
assert.ok(css.includes('.selection-mark{display:block;width:24px;height:24px;flex:none'));
assert.ok(css.includes('.glucose-header .themed-select{width:fit-content;min-width:0;max-width:60%'));
assert.ok(css.includes('.glucose-header select{width:fit-content;min-width:0;max-width:60%'));
assert.ok(css.includes('#screen[data-page=spotify] #devices .selection-mark{color:var(--spotify-accent)}'));
assert.ok(live.includes('accept(s,s.sampleAgeMs)'));
new Function(app);new Function(live);
console.log('Themed select and playback integration source checks passed');

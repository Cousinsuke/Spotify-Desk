'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'app.js'),'utf8');
const start=source.indexOf('function lyricLineAt('),end=source.indexOf('function resetLyrics()',start);
const fn=new Function(source.slice(start,end)+';return lyricLineAt')();
for(const [ms,expected] of [[0,-1],[999,-1],[1000,0],[1500,0],[2000,1],[3000,2],[9999,2]])assert.equal(fn([{ms:1000},{ms:2000},{ms:3000}],ms),expected);
assert.equal(fn([],1000),-1);
assert.ok(source.includes("el.textContent=row.text"));
assert.ok(source.includes("generation!==lyricsGeneration||key!==lyricsKey"));
assert.ok(source.includes("if(document.hidden)resetLyrics()"));
console.log('Lyrics timestamp and lifecycle guards passed');

// The same artwork node moves into a dedicated, non-overlapping footer and back.
const css=fs.readFileSync(path.join(__dirname,'style.css'),'utf8');
const moveStart=source.indexOf('function placeLyricsArtwork('),moveEnd=source.indexOf('function setLyricsOpen(',moveStart);
const move=new Function(source.slice(moveStart,moveEnd)+';return placeLyricsArtwork')();
const album={},layout={prepend:node=>{album.parent=layout;assert.equal(node,album)}},footer={prepend:node=>{album.parent=footer;assert.equal(node,album)}},panel={querySelector:selector=>{assert.equal(selector,'.lyrics-footer');return footer}};
move(layout,panel,album,true);assert.equal(album.parent,footer);
move(layout,panel,album,false);assert.equal(album.parent,layout);
assert.ok(source.includes("button.textContent=lyricsOpen?'Player':'Lyrics'"));
assert.ok(source.includes("placeLyricsArtwork(layout,panel,$('album'),lyricsOpen)"));
assert.ok(css.includes('.lyrics-panel{display:grid;grid-template-rows:minmax(0,1fr) 64px'));
assert.ok(css.includes('.lyrics-footer>.album{flex:none;'));
assert.ok(!css.includes('.spotify-layout[data-lyrics=true]>.album{position:absolute'));
assert.ok(css.includes('.lyrics-track{display:flex;flex:1;'));
console.log('Lyrics artwork placement and footer layout guards passed');

// No on-screen provider label or stale references after the footer cleanup.
assert.ok(!source.includes('lyricsSource'));
assert.ok(!css.includes('.lyrics-footer small{'));
assert.ok(source.includes('<div class="lyrics-track"><span class="track-marquee"><strong id="lyricsTitle"></strong></span><span class="track-marquee"><span id="lyricsArtist"></span></span></div></footer>'));
console.log('Lyrics footer label removal guards passed');

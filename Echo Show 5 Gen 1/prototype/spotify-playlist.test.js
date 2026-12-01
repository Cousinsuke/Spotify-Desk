'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const js=fs.readFileSync(path.join(__dirname,'app.js'),'utf8');new Function(js);
const move=new Function(js.slice(js.indexOf('function playlistMove('),js.indexOf('function playlistTrackEditor('))+'return playlistMove')();
for(const [start,direction,expected] of [[1,-1,{start:1,before:0}],[1,1,{start:1,before:3}],[0,-1,null],[-1,1,null],[1,0,null],[3.5,1,null]])assert.deepEqual(move(start,direction),expected);
for(const s of ["action:'reorder'","action:'remove'","action:'add'","Remove all occurrences","data.items.slice(0,20)","playlistWriteBusy=true","create?'false'","openPlaylistEditor(view,true)","Spotify verifies the playlist version"])assert.ok(js.includes(s),s);
for(const s of ["openSpotifySavePicker()","playlist-membership","p.likedDesired","e.known!==null&&e.desired!==e.known","changed.length>8","i<3","action:'liked'","pickerRemember(p,e.id,e.known)"])assert.ok(js.includes(s),s);
for(const s of ["playlistPinKey","playlistLibraryRow(row,view)","p.uncertain","Close this panel and reopen to verify","p.removeConfirmed"])assert.ok(js.includes(s),s);
console.log('Playlist management and picker: 28 checks passed');

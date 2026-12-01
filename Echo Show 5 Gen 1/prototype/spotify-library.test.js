'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const js=fs.readFileSync(path.join(__dirname,'app.js'),'utf8');new Function(js);
const next=new Function(js.slice(js.indexOf('function catalogueNext('),js.indexOf('async function loadSpotifyCatalogue('))+'return catalogueNext')();
for(const [data,expected] of [[{nextOffset:20},{offset:'20'}],[{nextOffset:10000},{offset:'10000'}],[{nextOffset:21},null],[{nextOffset:10020},null],[{nextAfter:'A'.repeat(22)},{after:'A'.repeat(22)}],[{nextAfter:'https://bad'},null],[{},null]])assert.deepEqual(next(data),expected);
for(const part of ["if(id==='library')openSpotifyLibrary(body)","card.addEventListener('click',()=>openSpotifyDetail(row))","spotifyCatalogueStack.push","body.replaceChildren(parent.fragment)","selected?'play_collection_selected':'play_collection'","view.rows=data.items.slice(0,20)","if(!catalogueCurrent(view,epoch))return","data.restricted===true","abortSpotifyCatalogue();spotifyCatalogueView=null"])assert.ok(js.includes(part),part);
for(const [data,size,expected] of [[{nextOffset:10},10,{offset:'10'}],[{nextOffset:30},10,{offset:'30'}],[{nextOffset:10},20,null],[{nextOffset:5},10,null]])assert.deepEqual(next(data,size),expected);
assert.ok(js.includes("catalogueNext(data,view.row?.kind==='artist'?10:20)"));
console.log('Spotify Library: 21 checks passed');

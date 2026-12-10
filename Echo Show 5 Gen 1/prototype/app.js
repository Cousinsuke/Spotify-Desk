'use strict';
const $=id=>document.getElementById(id), screen=$('screen'), page=$('page'), rail=$('rail'), drawer=$('drawer'), quick=$('quick'), shade=$('shade'), reveal=$('reveal');
const apps={home:'Home',spotify:'Spotify',weather:'Weather',glucose:'Glucose',settings:'Settings',calendar:'Calendar',system:'System Information',f1:'Formula 1'};
const icons={home:'<path d="M3 10 12 3l9 7v10h-6v-7H9v7H3z"/>',spotify:'<circle cx="12" cy="12" r="10"/><path d="M6 9q6-3 12 1M7 13q5-2 10 1M8 16q4-1 8 1"/>',weather:'<path d="M6 19a5 5 0 0 1-1-10 7 7 0 0 1 13 1 4.5 4.5 0 0 1 0 9z"/>',glucose:'<path d="M12 2C8 8 4 12 4 16a8 8 0 0 0 16 0c0-4-4-8-8-14z"/>',settings:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M7 2v6M17 2v6M7 14h3M14 14h3M7 18h3"/>',system:'<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 22h8M12 18v4M5 11h4l2-4 3 8 2-4h3"/>',f1:'<path d="M5 3v18M5 4h14l-3 4 3 4H5M9 4v4M13 8v4M5 8h11"/>',apps:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'};
const icon=id=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+icons[id]+'</svg>';
// Separate playback icon from the System Information navigation icon.
const playbackDeviceIcon='<svg class="icon device-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3.5" width="16" height="13" rx="2"/><path d="M1.5 21h21"/></svg>';
const dropdownChevron='<svg class="dropdown-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>';
const selectionMark='<svg class="selection-mark" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="m7.2 12 3.1 3.1 6.5-6.5" fill="none" stroke="#151719" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// App preferences are non-sensitive; Home and Apps are permanent rail anchors.
const enabledAppIds=['spotify','weather','glucose','settings','calendar','system','f1'];
const defaultAppPins=['spotify','weather','glucose'];
const maxAppPins=3;
function normaliseApps(value){
  const input=value&&typeof value==='object'?value:{};
  const unique=items=>Array.isArray(items)?[...new Set(items.filter(id=>enabledAppIds.includes(id)))]:[];
  const order=unique(input.order);
  for(const id of enabledAppIds)if(!order.includes(id))order.push(id);
  const pins=unique(Array.isArray(input.pins)?input.pins:defaultAppPins).slice(0,maxAppPins);
  return {order,pins};
}
function appRailIds(value){const state=normaliseApps(value);return ['home',...state.order.filter(id=>state.pins.includes(id))];}
function changeAppOrder(value,id,delta){
  const state=normaliseApps(value),i=state.order.indexOf(id),j=i+delta;
  if(i<0||![-1,1].includes(delta)||j<0||j>=state.order.length)return state;
  [state.order[i],state.order[j]]=[state.order[j],state.order[i]];
  return state;
}
function changeAppPin(value,id,pinned){
  const state=normaliseApps(value);
  if(!enabledAppIds.includes(id)||typeof pinned!=='boolean')return state;
  if(!pinned)state.pins=state.pins.filter(x=>x!==id);
  else if(!state.pins.includes(id)&&state.pins.length<maxAppPins)state.pins.push(id);
  return state;
}
// Home customization: fixed presets, no extra data fetching or image assets.
const homeOptions={
  homeLayout:[['classic','Clock + widgets'],['minimal','Clock only'],['split','Split dashboard'],['spotify','Spotify only'],['custom','Custom']],
  homePlacement:[['top','Clock above widgets'],['left','Clock left of widgets'],['off','Widgets only']],
  homeDate:[['on','Show'],['off','Hide']],
  homeHeadings:[['off','Hide'],['on','Show']],
  homeMarquee:[['on','On'],['off','Off']],
  homeArtist:[['off','Hide'],['on','Show']],
  homeSpotifyStyle:[['summary','Summary'],['full','Full player']],
  homeSpotifyControls:[['transport','Previous / Play / Next'],['play','Play / Pause only'],['off','Hidden']],
  homeSpotifyProgress:[['off','Hidden'],['on','Show']],
  homeWeatherSize:[["normal","Normal"],["compact","Compact"],["large","Large"],["hidden","Hidden"]],
  homeSpotifySize:[["normal","Normal"],["compact","Compact"],["large","Large"],["hidden","Hidden"]],
  homeGlucoseSize:[["normal","Normal"],["compact","Compact"],["large","Large"],["hidden","Hidden"]],
  homeOrder:[['weather-spotify-glucose','Weather · Spotify · Glucose'],['weather-glucose-spotify','Weather · Glucose · Spotify'],['spotify-weather-glucose','Spotify · Weather · Glucose'],['spotify-glucose-weather','Spotify · Glucose · Weather'],['glucose-weather-spotify','Glucose · Weather · Spotify'],['glucose-spotify-weather','Glucose · Spotify · Weather']],
  homeClock:[['thin','Thin digital'],['bold','Bold digital'],['blocks','Split digits'],['analogue','Analogue']],
  homeWallpaper:[['abstract','Original abstract'],['ocean','Ocean gradient'],['dusk','Dusk gradient'],['forest','Forest gradient'],['solid','Global theme']]
};
function normaliseHome(value){
  const input=value&&typeof value==='object'?value:{};
  const p=Object.fromEntries(Object.entries(homeOptions).map(([key,choices])=>[key,choices.some(([id])=>id===input[key])?input[key]:choices[0][0]]));
  if(p.homeLayout!=='custom')p.homePlacement=p.homeLayout==='split'?'left':p.homeLayout==='spotify'?'off':'top';
  return p;
}
function changeHomePreference(value,key,next){
  const p=normaliseHome(value);
  if(!homeOptions[key]?.some(([id])=>id===next))return p;
  p[key]=next;
  if(key==='homePlacement')p.homeLayout='custom';
  return normaliseHome(p);
}
function homeWidgetPlan(value){
  const p=normaliseHome(value),size={weather:p.homeWeatherSize,spotify:p.homeSpotifySize,glucose:p.homeGlucoseSize};
  if(p.homeLayout==='minimal')return {placement:'top',widgets:[]};
  if(p.homeLayout==='spotify')return {placement:'off',widgets:[{id:'spotify',size:'large',weight:1}]};
  const placement=p.homePlacement;
  const widgets=p.homeOrder.split('-').filter(id=>size[id]!=='hidden').map(id=>({id,size:size[id],weight:({compact:.8,normal:1,large:1.6})[size[id]]*(id==='spotify'?1.35:1)}));
  return {placement,widgets};
}
// Keep the same ordered grid with or without artwork. Size choices are relative
// preferences, not fixed widths; bounded minima reserve room for each reading.
function homeWidgetColumns(widgets,full){
  const factor={compact:.8,normal:1,large:1.6};
  return widgets.map(w=>{
    if(widgets.length===1)return 'minmax(0,1fr)';
    const isPlayer=full&&w.id==='spotify';
    const weight=(isPlayer?3.5:w.id==='spotify'?1.7:w.id==='weather'?1:.9)*factor[w.size];
    const minimum=isPlayer?'min(210px,42%)':w.id==='weather'?'min(118px,24%)':w.id==='glucose'?'min(108px,22%)':'min(100px,24%)';
    return 'minmax('+minimum+','+Number(weight.toFixed(3))+'fr)';
  }).join(' ');
}
function homeClockParts(hour,minute){
  return {hour:String(hour).padStart(2,'0'),minute:String(minute).padStart(2,'0'),hourAngle:(hour%12)*30+minute*.5,minuteAngle:minute*6};
}
// Night mode uses local wall-clock minutes, including schedules crossing midnight.
function nightMinutes(value){
  if(typeof value!=='string'||!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(value))return null;
  const [h,m]=value.split(':').map(Number);return h*60+m;
}
function normaliseNight(value){
  const p=value&&typeof value==='object'?value:{};
  return {night:['off','manual','scheduled'].includes(p.night)?p.night:'off',
    nightStart:nightMinutes(p.nightStart)!==null?p.nightStart:'22:00',
    nightEnd:nightMinutes(p.nightEnd)!==null?p.nightEnd:'07:00',
    nightDim:Number.isInteger(p.nightDim)&&p.nightDim>=10&&p.nightDim<=70?p.nightDim:55};
}
function nightActive(value,minute){
  const p=normaliseNight(value);
  if(p.night==='manual')return true;
  if(p.night!=='scheduled'||!Number.isInteger(minute)||minute<0||minute>=1440)return false;
  const start=nightMinutes(p.nightStart),end=nightMinutes(p.nightEnd);
  if(start===end)return false;
  return start<end?minute>=start&&minute<end:minute>=start||minute<end;
}
function volumeRoute(state,echoId){
  if(!echoId)return 'local';
  if(!state?.connected||state.error)return 'unavailable';
  if(!state.deviceId||state.deviceId===echoId)return 'local';
  return !state.inactive&&state.controllable&&state.supportsVolume===true&&Number.isInteger(state.volumePercent)&&state.volumePercent>=0&&state.volumePercent<=100?'remote':'unavailable';
}
function normaliseEchoDevice(value){return typeof value==='string'&&value.length>0&&value.length<=256&&value.trim()===value?value:''}
function confirmedPlaybackMode(state,echoId){return echoId&&state?.connected&&!state.error&&state.deviceId===echoId?'echo':'wifi'}
function echoDeviceAvailable(list,id){return !!id&&Array.isArray(list)&&list.some(d=>d&&d.id===id&&!d.restricted)}
function displayDim(value,minute){
  const p=normaliseNight(value),brightness=Number.isFinite(value?.brightness)?Math.max(10,Math.min(100,value.brightness)):100;
  return Math.max((100-brightness)/100*.75,nightActive(p,minute)?p.nightDim/100:0);
}
function hardwareBrightness(value,minute){
  const p=normaliseNight(value),brightness=Number.isFinite(value?.brightness)?Math.max(10,Math.min(100,value.brightness)):100;
  return Math.round(Math.min(brightness,nightActive(p,minute)?100-p.nightDim:100));
}
// Calendar date keys use local civil dates, not UTC timestamps.
function calendarKey(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function calendarDate(key){const [y,m,d]=key.split('-').map(Number);return new Date(y,m-1,d,12)}
function calendarMonth(key,delta){const d=calendarDate(key);return calendarKey(new Date(d.getFullYear(),d.getMonth()+delta,1,12))}
function calendarSwipeDirection(dx,dy){
  if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.abs(dy)<48||Math.abs(dy)<Math.abs(dx)*1.35)return null;
  return dy<0?'next':'prev';
}
function calendarGrid(key){
  const d=calendarDate(key),first=new Date(d.getFullYear(),d.getMonth(),1,12),offset=(first.getDay()+6)%7;
  return Array.from({length:42},(_,i)=>{
    const day=new Date(d.getFullYear(),d.getMonth(),i-offset+1,12);
    return {key:calendarKey(day),day:day.getDate(),inMonth:day.getMonth()===d.getMonth()};
  });
}
function calendarSample(today){
  const base=calendarDate(today);
  return [0,2,5].map((offset,i)=>({date:calendarKey(new Date(base.getFullYear(),base.getMonth(),base.getDate()+offset,12)),title:['Example appointment','Example reminder','Example event'][i],time:['18:00 – 19:00','All day','10:00 – 11:00'][i]}));
}
const defaults=()=>({theme:'graphite',railStyle:'floating',opacity:100,delay:10,animation:'slide',speed:180,brightness:100,...normaliseNight(),spotifyBackground:'album',spotifyAutoLyrics:'off',spotifyMiniDelay:'10',weatherDays:'3',weatherIcons:'colour',glucoseView:'both',glucoseBackground:'green',echoDeviceId:'',appLayout:normaliseApps(),...normaliseHome(),autoHide:{home:true,spotify:true,weather:true,glucose:true,settings:false,calendar:true,system:true,f1:true}});
const weather=window.EchoWeatherLive.enabled?window.EchoWeatherLive:window.EchoWeatherPreview;let weatherDay=0,weatherView='hourly';
const music=window.EchoSpotifyPreview;let playback=music.initial();const live=window.EchoSpotifyLive;const liveEnabled=live.enabled;
const glucosePreview=window.EchoGlucosePreview,glucoseLive=window.EchoGlucoseLive;let glucoseHours=6,glucoseScale='auto',glucoseScenario='range',glucoseData=glucoseLive.enabled?glucoseLive.data:glucosePreview.make();
const key='echo-show-preview-prefs-v1';let prefs=defaults(),active='home',category='navigation',expanded=true,timer,overlay=null,gesture=null;
try{const p=JSON.parse(localStorage.getItem(key)||'null');if(p&&typeof p==='object'){for(const [k,allowed] of Object.entries({theme:['graphite','black'],railStyle:['floating','transparent','edge'],animation:['none','fade','slide'],night:['off','manual','scheduled'],spotifyBackground:['album','art','theme'],spotifyAutoLyrics:['off','on'],spotifyMiniDelay:['off','5','10','20','30','60'],weatherDays:['3','5','7'],weatherIcons:['colour','outline'],glucoseView:['live','graph','both'],glucoseBackground:['green','dynamic','theme']}))if(allowed.includes(p[k]))prefs[k]=p[k];for(const [k,min,max] of [['opacity',25,100],['delay',5,60],['speed',100,350],['brightness',10,100]])if(Number.isFinite(p[k])&&p[k]>=min&&p[k]<=max)prefs[k]=p[k];prefs.echoDeviceId=normaliseEchoDevice(p.echoDeviceId);Object.assign(prefs,normaliseHome(p));Object.assign(prefs,normaliseNight(p));prefs.appLayout=normaliseApps(p.appLayout);for(const id of Object.keys(apps))if(typeof p.autoHide?.[id]==='boolean')prefs.autoHide[id]=p.autoHide[id]}}catch{}
function apply(){screen.dataset.homeLayout=prefs.homeLayout;screen.dataset.homeClock=prefs.homeClock;screen.dataset.homeWallpaper=prefs.homeWallpaper;screen.dataset.homeMarquee=prefs.homeMarquee;screen.dataset.homeVisible=String(!document.hidden);screen.dataset.glucoseBackground=prefs.glucoseBackground;screen.dataset.glucoseBand=glucosePreview.theme(glucoseData.latest?.mmol,glucoseData.status);screen.dataset.spotifyBackground=prefs.spotifyBackground;screen.dataset.theme=prefs.theme;screen.dataset.rail=prefs.railStyle;screen.dataset.animation=prefs.animation;screen.style.setProperty('--rail-opacity',prefs.opacity/100);screen.style.setProperty('--speed',prefs.speed+'ms');updateNightMode();}
let nativeBrightness=false;
function updateNightMode(){
  const now=new Date(),minute=now.getHours()*60+now.getMinutes(),on=nightActive(prefs,minute);
  const opacity=String(nativeBrightness?0:displayDim(prefs,minute));
  if($('dim').style.opacity!==opacity)$('dim').style.opacity=opacity;
  if(screen.dataset.nightActive!==String(on))screen.dataset.nightActive=String(on);
  const equal=prefs.night==='scheduled'&&prefs.nightStart===prefs.nightEnd;
  const status=equal?'Set different start and end times':prefs.night==='off'?'Off':on?'Active':'Waiting for schedule';
  for(const node of screen.querySelectorAll('[data-night-status]'))if(node.textContent!==status)node.textContent=status;
  for(const node of screen.querySelectorAll('[data-night-schedule]'))if(node.hidden!==(prefs.night!=='scheduled'))node.hidden=prefs.night!=='scheduled';
  for(const node of screen.querySelectorAll('[data-night-level]'))if(node.hidden!==(prefs.night==='off'))node.hidden=prefs.night==='off';
}
// Called by the native Activity in the trusted main frame only. No exposed Android bridge.
window.echoDeskHardwareBrightness=()=>{
  if(!nativeBrightness){
    nativeBrightness=true;
    updateNightMode();
    for(const el of screen.querySelectorAll('[data-pref=brightness],[data-pref=nightDim]')){
      const note=el.parentElement.querySelector('small');
      if(note)note.textContent=el.dataset.pref==='brightness'?'Controls Echo Show backlight':'Caps Echo Show backlight during night mode';
    }
  }
  const now=new Date();
  return hardwareBrightness(prefs,now.getHours()*60+now.getMinutes());
};
function syncNightControls(){
  for(const el of screen.querySelectorAll('[data-pref=night],[data-pref=nightDim],[data-night-time]')){
    const key=el.dataset.nightTime||el.dataset.pref;
    if(el.value!==String(prefs[key]))el.value=prefs[key];
  }
  for(const el of screen.querySelectorAll('[data-output=nightDim]'))el.textContent=prefs.nightDim+'%';
  syncThemedSelects();
}
function save(){try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}apply();schedule()}
function schedule(){clearTimeout(timer);if(expanded&&!overlay&&!themedSelectOpen&&prefs.autoHide[active]&&!rail.contains(document.activeElement))timer=setTimeout(()=>setRail(false),prefs.delay*1000)}
function setRail(value){expanded=value;screen.classList.toggle('expanded',value);rail.inert=!value;rail.setAttribute('aria-hidden',String(!value));reveal.hidden=value;queueHomeMarquees();schedule()}
function renderRail(){rail.dataset.drawerOpen=String(overlay==='drawer');rail.innerHTML=appRailIds(prefs.appLayout).map(id=>'<button data-page="'+id+'" aria-label="'+apps[id]+'" '+(active===id?'aria-current="page"':'')+'>'+icon(id)+'</button>').join('')+'<button data-open="drawer" aria-label="Apps" aria-expanded="'+(overlay==='drawer')+'">'+icon('apps')+'</button>'}
const homeDateFormatter=new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long'});
function clock(){
  if(active!=='home'||document.hidden)return;
  const now=new Date(),parts=homeClockParts(now.getHours(),now.getMinutes()),label=parts.hour+':'+parts.minute,face=$('clock');
  if(!face)return;
  if(face.getAttribute('aria-label')!==label){
    face.setAttribute('aria-label',label);
    if(prefs.homeClock==='blocks'){$('homeHours').textContent=parts.hour;$('homeMinutes').textContent=parts.minute}
    else if(prefs.homeClock==='analogue'){face.style.setProperty('--hour-angle',parts.hourAngle+'deg');face.style.setProperty('--minute-angle',parts.minuteAngle+'deg')}
    else face.textContent=label;
  }
  const dateEl=$('date');
  if(dateEl){const date=homeDateFormatter.format(now);if(dateEl.textContent!==date)dateEl.textContent=date;}
}
function homeClockMarkup(){
  if(prefs.homeClock==='blocks')return '<span id="homeHours"></span><span class="clock-colon" aria-hidden="true">:</span><span id="homeMinutes"></span>';
  if(prefs.homeClock==='analogue')return '<div class="analogue-face" aria-hidden="true"><i class="clock-mark m12">12</i><i class="clock-mark m3">3</i><i class="clock-mark m6">6</i><i class="clock-mark m9">9</i><i class="clock-hand hour-hand"></i><i class="clock-hand minute-hand"></i><i class="clock-pin"></i></div>';
  return '';
}
let homeMarqueeObserver=null,homeMarqueeFrame=0;
function stopHomeMarquees(){
  if(homeMarqueeObserver){homeMarqueeObserver.disconnect();homeMarqueeObserver=null}
  if(homeMarqueeFrame){cancelAnimationFrame(homeMarqueeFrame);homeMarqueeFrame=0}
}
function marqueeMetrics(width,contentWidth,enabled){
  const distance=Math.max(0,Math.ceil(contentWidth-width));
  return {run:!!enabled&&width>0&&distance>2,distance,duration:Math.max(7,distance/28+4)};
}
function queueHomeMarquees(){
  if(!['home','spotify'].includes(active)||document.hidden||homeMarqueeFrame)return;
  homeMarqueeFrame=requestAnimationFrame(()=>{
    homeMarqueeFrame=0;if(!['home','spotify'].includes(active)||document.hidden)return;
    for(const viewport of page.querySelectorAll('.home-marquee,.track-marquee')){
      const content=viewport.firstElementChild;
      if(!content)continue;
      const enabled=prefs.animation!=='none'&&(active==='spotify'||prefs.homeMarquee==='on');
      const {run,distance,duration}=marqueeMetrics(viewport.clientWidth,content.scrollWidth,enabled);
      if(viewport.dataset.scroll!==String(run))viewport.dataset.scroll=String(run);
      if(run&&viewport.dataset.distance!==String(distance)){
        viewport.dataset.distance=String(distance);
        viewport.style.setProperty('--marquee-distance',-distance+'px');
        viewport.style.setProperty('--marquee-duration',duration+'s');
      }
    }
  });
}
function observeHomeMarquees(){
  stopHomeMarquees();
  if(typeof ResizeObserver!=='undefined'&&['home','spotify'].includes(active)){
    homeMarqueeObserver=new ResizeObserver(queueHomeMarquees);
    for(const el of page.querySelectorAll('.home-marquee,.track-marquee'))homeMarqueeObserver.observe(el);
  }
  queueHomeMarquees();
}
function homeText(id,value){
  const el=$(id);if(el&&el.textContent!==value){
    const viewport=el.parentElement;
    if(viewport?.matches('.home-marquee,.track-marquee'))viewport.dataset.scroll='false';
    el.textContent=value;queueHomeMarquees();
  }
}
function homeWidgetMarkup(w,hero){
  const full=w.id==='spotify'&&(hero||prefs.homeSpotifyStyle==='full');
  if(full){
    const heading='<span class="home-heading" id="homeSpotifyLabel"></span>';
    const control=(action,label,ico)=>'<button type="button" data-home-music="'+action+'" aria-label="'+label+'" '+(action==='toggle'?'class="home-play"':'')+' disabled>'+transportIcon(ico)+'</button>';
    const controls=prefs.homeSpotifyControls==='off'?'':'<div class="home-transport" aria-label="Spotify playback controls">'+(prefs.homeSpotifyControls==='transport'?control('previous','Previous track','previous'):'')+control('toggle','Play','play')+(prefs.homeSpotifyControls==='transport'?control('next','Next track','next'):'')+'</div>';
    const progress=prefs.homeSpotifyProgress==='on'?'<div id="homeProgress" class="home-progress"><div id="homeProgressBar" class="home-progress-bar" role="progressbar" aria-label="Song progress" aria-valuemin="0" aria-valuemax="100" aria-valuetext="Unavailable"><div id="homeProgressFill"></div></div><div class="home-progress-times"><span id="homeElapsed">--:--</span><span id="homeDuration">--:--</span></div></div>':'';
    return '<section class="tile home-full-player" data-size="'+w.size+'" aria-label="Spotify player"><button class="home-art-button" data-page="spotify" aria-label="Open Spotify"><span class="home-spotify-art" id="homeArt"></span></button><div class="home-spotify-copy">'+heading+'<button class="home-track-button" data-page="spotify" aria-label="Open Spotify player"><span class="home-marquee"><strong id="homeTrack"></strong></span><span class="home-marquee"><span id="homeArtist"></span></span></button>'+progress+controls+'</div></section>';
  }
  const heading=id=>'<span class="home-heading" id="'+id+'"></span>';
  const viewport=(id,tag='span')=>'<span class="home-marquee"><'+tag+' id="'+id+'"></'+tag+'></span>';
  const body=w.id==='weather'?heading('homeWeatherLabel')+'<strong id="homeWeatherReading" class="home-weather"></strong>':
    w.id==='glucose'?heading('homeGlucoseLabel')+'<strong id="homeGlucose"><span id="homeGlucoseNumber"></span><span id="homeGlucoseTrend" hidden></span></strong>':
    '<span class="home-spotify-copy">'+heading('homeSpotifyLabel')+viewport('homeTrack','strong')+(prefs.homeArtist==='on'?viewport('homeArtist'):'')+'</span>';
  return '<button class="tile" data-page="'+w.id+'" data-size="'+w.size+'" aria-label="Open '+apps[w.id]+'">'+body+'</button>';
}
// Historical Spotify metadata is display-only; never imply active playback.
function homeSpotifyDisplay(s,source='spotify'){
  const pc=source==='pc',available=!!s.connected&&!s.error&&!s.inactive;
  const historical=source==='spotify'&&!!s.connected&&!s.error&&!!s.inactive&&!!s.title;
  const showTrack=available||historical;
  const title=showTrack?(s.title||'No playback'):(s.connected?(s.inactive?'No active playback':'Playback unavailable'):(pc?'PC disconnected':'Spotify not connected'));
  return {available,showTrack,title,artist:showTrack?s.artist||'':''};
}
function updateHomeSpotify(s,source='spotify'){
  if(!$('homeTrack'))return;
  const sample=source==='sample';
  const {available,showTrack,title,artist}=homeSpotifyDisplay(s,source);
  homeText('homeTrack',title);
  homeText('homeArtist',artist);
  const label=$('homeSpotifyLabel');
  if(label){label.hidden=!sample&&prefs.homeHeadings==='off';homeText('homeSpotifyLabel',sample?'Spotify · sample':'Spotify')}
  updateHomeTransport(s,source,available);
  updateHomeProgress();
  const art=$('homeArt');
  if(!art)return;
  const url=!sample&&showTrack?window.EchoAlbumPalette.approvedUrl(s.art):'';
  const key=sample?'sample:'+playback.index:url;
  if(art.dataset.key===key&&art.firstChild)return;
  art.dataset.key=key;art.innerHTML=icon('spotify');
  if(sample){art.innerHTML=artwork(music.tracks[playback.index]);return}
  if(!url)return;
  const img=document.createElement('img');img.alt='Album artwork';img.referrerPolicy='no-referrer';
  img.onerror=()=>{if(art.isConnected&&art.dataset.key===key)art.innerHTML=icon('spotify')};
  art.replaceChildren(img);img.src=url;
}
function homeProgressValues(available,position,duration){
  if(!available||!Number.isFinite(duration)||duration<=0||!Number.isFinite(position))return null;
  const total=Math.floor(duration);
  if(total<=0)return null;
  const elapsed=Math.max(0,Math.min(total,Math.floor(position)));
  return {elapsed,total,percent:Math.round(elapsed/total*1000)/10};
}
function updateHomeProgress(){
  if(active!=='home'||document.hidden||!$('homeProgress'))return;
  const s=liveEnabled?(pcSelected?pcState:live.state):null;
  const available=!liveEnabled||!!(s?.connected&&!s.error&&(pcSelected?s.hasPlayback:!s.inactive&&s.title));
  const duration=liveEnabled?(pcSelected?s.durationMs/1000:s.duration):music.tracks[playback.index].duration;
  const position=liveEnabled?(pcSelected?pcPosition():live.position()):playback.position;
  const v=homeProgressValues(available,position,duration),bar=$('homeProgressBar');
  const signature=v?v.elapsed+'/'+v.total:'unavailable';
  if(bar.dataset.progress===signature)return;
  const elapsed=v?music.time(v.elapsed):'--:--',total=v?music.time(v.total):'--:--';
  bar.dataset.progress=signature;
  if(v)bar.setAttribute('aria-valuenow',String(v.percent));else bar.removeAttribute('aria-valuenow');
  bar.setAttribute('aria-valuetext',v?elapsed+' of '+total:'Unavailable');
  $('homeProgressFill').style.transform='scaleX('+(v?v.percent/100:0)+')';
  $('homeElapsed').textContent=elapsed;$('homeDuration').textContent=total;
}
function homeTransportAllowed(action,s,source,available,pending,pcAllowed){
  if(!['toggle','previous','next'].includes(action)||!available||pending)return false;
  if(source==='sample')return true;
  if(source==='pc')return !!pcAllowed;
  const key={toggle:s.playing?'pausing':'resuming',previous:'skipping_prev',next:'skipping_next'}[action];
  return !!s.controllable&&!s.disallows?.[key];
}
function updateHomeTransport(s,source,available){
  const pending=source==='spotify'&&live.pending;
  for(const b of page.querySelectorAll('[data-home-music]')){
    const action=b.dataset.homeMusic;
    b.disabled=!homeTransportAllowed(action,s,source,available,pending,source==='pc'&&pcActionAvailable(action));
    if(action==='toggle'){
      const label=s.playing?'Pause':'Play';
      if(b.getAttribute('aria-label')!==label){b.setAttribute('aria-label',label);b.innerHTML=transportIcon(s.playing?'pause':'play')}
    }
  }
}
function homeMusicAction(action){
  if(active!=='home'||document.hidden||overlay||!['toggle','previous','next'].includes(action))return;
  const b=page.querySelector('[data-home-music="'+action+'"]');if(!b||b.disabled)return;
  // Existing routing and permission guards; no separate API or device transfer.
  musicAction(action);
}
function updateHomeSampleSpotify(){
  const t=music.tracks[playback.index];updateHomeSpotify({connected:true,title:t.title,artist:t.artist,playing:playback.playing},'sample');
}
function renderHome(){
  stopHomeMarquees();
  const plan=homeWidgetPlan(prefs),hero=prefs.homeLayout==='spotify';
  screen.dataset.homePlacement=plan.widgets.length?plan.placement:'top';
  const clockVisible=plan.placement!=='off'||!plan.widgets.length;
  const face=clockVisible?'<div class="home"><div id="clock" class="clock" role="img">'+homeClockMarkup()+'</div>'+(prefs.homeDate==='on'?'<div id="date" class="date"></div>':'')+'</div>':'';
  const full=plan.widgets.find(w=>w.id==='spotify'&&(hero||prefs.homeSpotifyStyle==='full'));
  const widgets=plan.widgets.length?'<div class="tiles" style="--home-columns:'+homeWidgetColumns(plan.widgets,!!full)+'">'+plan.widgets.map(w=>homeWidgetMarkup(w,hero)).join('')+'</div>':'';
  screen.dataset.homeFull=String(!!full);
  page.innerHTML=face+widgets;
  clock();updateHomeWeather();updateHomeGlucose();if(liveEnabled)renderLiveState();else updateHomeSampleSpotify();
  observeHomeMarquees();
  queueHomeMarquees();
  syncLiveProgressTimer();
}
let calendarSelected=null,calendarShown=null,calendarToday=null,calendarData={status:'loading',events:[]},calendarRequest=null,calendarDataMonth=null;
const calendarEscape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function refreshCalendar(){
  if(!liveEnabled||active!=='calendar'||calendarRequest)return;
  const month=calendarShown;calendarRequest=month;
  try{const r=await fetch('/api/calendar?month='+encodeURIComponent(month),{cache:'no-store',headers:{'X-Desk-Preview':'1'}});if(!r.ok)throw Error();const next=await r.json();if(active==='calendar'&&calendarShown===month){const changed=calendarDataMonth!==month||JSON.stringify(calendarData)!==JSON.stringify(next);calendarData=next;calendarDataMonth=month;if(changed){const scroll=page.querySelector('.cal-agenda')?.scrollTop||0;renderCalendar();page.querySelector('.cal-agenda').scrollTop=scroll}}}catch{if(active==='calendar'&&calendarShown===month){calendarData={status:'error',events:[],message:'Local calendar service unavailable.'};calendarDataMonth=month;renderCalendar()}}finally{calendarRequest=null}
}

function calendarReset(){
  calendarToday=calendarKey(new Date());calendarSelected=calendarToday;calendarShown=calendarMonth(calendarToday,0);
}
function renderCalendar(){
  if(!calendarSelected)calendarReset();
  calendarToday=calendarKey(new Date());
  const data=calendarDataMonth===calendarShown?calendarData:{status:'loading',events:[]};
  const month=calendarDate(calendarShown),sample=liveEnabled?(data.events||[]):calendarSample(calendarToday),days=calendarGrid(calendarShown);
  const hasData=!liveEnabled||['fresh','stale','partial'].includes(data.status);
  const chosen=sample.filter(e=>e.date===calendarSelected),upcoming=sample.filter(e=>e.date>calendarSelected).slice(0,3);
  const monthLabel=new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric'}).format(month);
  const dateLabel=k=>new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long'}).format(calendarDate(k));
  const event=e=>'<article class="cal-event" data-cal-kind="'+(['holiday','observance','f1'].includes(e.kind)?e.kind:'sample')+'"><small>'+calendarEscape(e.time)+'</small><strong>'+calendarEscape(e.title)+'</strong>'+(e.location?'<small>'+calendarEscape(e.location)+'</small>':'')+'</article>';
  const marks=day=>[...new Set(sample.filter(e=>e.date===day).map(e=>['holiday','observance','f1'].includes(e.kind)?e.kind:'sample'))].map(k=>'<i data-cal-kind="'+k+'"></i>').join('');
  page.innerHTML='<div class="cal-layout"><section class="cal-month" aria-label="Monthly calendar"><header><h1>'+monthLabel+'</h1><div class="cal-nav"><button data-cal-action="prev" aria-label="Previous month">‹</button><button data-cal-action="today">Today</button><button data-cal-action="next" aria-label="Next month">›</button></div></header><div class="cal-grid">'+
    ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>'<span class="cal-weekday">'+d+'</span>').join('')+
    days.map(d=>'<button data-cal-day="'+d.key+'" aria-label="'+dateLabel(d.key)+'" aria-pressed="'+(d.key===calendarSelected)+'" '+(d.key===calendarToday?'aria-current="date" ':'')+'class="'+(d.inMonth?'':'outside')+'">'+d.day+'<span class="cal-dots">'+marks(d.key)+'</span>'+'</button>').join('')+
    '</div></section><section class="cal-agenda" aria-label="Calendar events"><h2>'+dateLabel(calendarSelected)+'</h2><p class="cal-source">'+(liveEnabled?'UK holidays &amp; Formula 1 · '+({fresh:'Updated',partial:'Partial data',loading:'Loading',error:'Unavailable'}[data.status]||'Unavailable'):'SAMPLE EVENTS · NOT LIVE')+'</p>'+
    (liveEnabled&&data.sources?'<p class="cal-source">Bank holidays: '+calendarEscape(data.sources.holidays)+' · F1: '+calendarEscape(data.sources.f1)+'</p>':'')+
    '<div class="cal-legend"><span data-cal-kind="holiday">Bank holidays</span><span data-cal-kind="observance">Observances</span><span data-cal-kind="f1">F1</span></div>'+
    (!hasData?'<p class="cal-empty">'+calendarEscape(data.message||'Loading calendar…')+'</p>':(chosen.length?chosen.map(event).join(''):'<p class="cal-empty">No events for this day.</p>')+(upcoming.length?'<h3>Upcoming</h3>'+upcoming.map(e=>'<small class="cal-event-date">'+dateLabel(e.date)+'</small>'+event(e)).join(''):''))+
    (liveEnabled?'<p class="cal-source cal-attribution">UK bank holidays: GOV.UK · F1 schedule: F1Calendar.com / sportstimes/f1 (unofficial, MIT). Times in UK local time.</p>':'')+'</section></div>';
}
function calendarAction(action,focus=true){
  if(action==='today')calendarReset();
  else if(action==='prev'||action==='next'){calendarShown=calendarMonth(calendarShown,action==='prev'?-1:1);calendarSelected=calendarShown}
  renderCalendar();refreshCalendar();
  if(focus)page.querySelector('[data-cal-action="'+action+'"]')?.focus({preventScroll:true});
}
let systemData=null,systemRequest=false,systemFailed=false,systemGeneration=0,systemView='server',echoData=null;
function systemBytes(v){return Number.isFinite(v)&&v>=0?(v/1073741824).toFixed(1)+' GiB':'—'}
function systemUptime(v){if(!Number.isFinite(v)||v<0)return 'Unavailable';const m=Math.floor(v/60);return (m>=1440?Math.floor(m/1440)+'d ':'')+Math.floor(m%1440/60)+'h '+m%60+'m'}
function systemPercent(v){return Number.isFinite(v)?Math.max(0,Math.min(100,v)):null}
function systemServiceState(v){return ({fresh:['Ready','ok'],live:['Ready','ok'],connected:['Connected','ok'],inactive:['Connected · idle','ok'],stale:['Stale','warn'],partial:['Partial data','warn'],loading:['Checking','neutral'],authorized:['Authorized · checking','neutral'],disconnected:['Not connected','warn'],not_configured:['Not configured','neutral'],configuration_error:['Configuration error','bad'],unavailable:['Unavailable','bad'],error:['Unavailable','bad'],sample:['Sample','neutral']})[v]||['Not checked','neutral']}
function systemThermal(v){return ['Normal','Light','Moderate','Severe','Critical','Emergency','Shutdown'][v]||'Unavailable'}
function systemTabs(){return '<div class="sys-tabs" role="group" aria-label="System device"><button data-system-view="server" aria-pressed="'+(systemView==='server')+'">Raspberry Pi</button><button data-system-view="echo" aria-pressed="'+(systemView==='echo')+'">Echo Show</button></div>'}
window.echoDeskWantsDiagnostics=()=>active==='system'&&systemView==='echo'&&!document.hidden;
window.echoDeskReceiveDiagnostics=data=>{
  if(!window.echoDeskWantsDiagnostics()||!data||typeof data!=='object')return;
  echoData=data;renderSystem();
};
function renderEchoSystem(metric,usage,stat,esc){
  const h=echoData||{};
  return '<header class="sys-header"><h1>System Information</h1>'+systemTabs()+'</header><div class="sys-layout"><section class="sys-panel"><h2>Echo Show hardware</h2><p class="sys-host">'+esc(echoData?(h.model||'Echo Show')+' · Android '+(h.android||'Unknown'):'Echo Show hardware metrics unavailable until native app connects.')+'</p>'+metric('RAM',h.memory?.percent,usage(h.memory))+metric('Internal storage',h.storage?.percent,usage(h.storage))+'<div class="sys-facts">'+stat('Logical CPUs',Number.isInteger(h.cores)?h.cores:'Unavailable')+stat('Architecture',h.architecture||'Unavailable')+stat('Device uptime',systemUptime(h.uptime))+stat('Thermal status',systemThermal(h.thermal))+'</div><small class="sys-note">CPU load and temperature unavailable through the current Android APIs.</small></section><section class="sys-panel"><h2>Display &amp; audio</h2>'+metric('Backlight setting',h.brightness)+metric('Media volume',h.volume,h.muted?'Muted':'Local Android media stream')+'<div class="sys-facts">'+stat('Display resolution',Number.isInteger(h.width)&&Number.isInteger(h.height)?h.width+' × '+h.height+' px':'Unavailable')+stat('Dashboard viewport',screen.clientWidth+' × '+screen.clientHeight+' CSS px')+stat('Android app',h.version||'Unavailable')+stat('Android API',Number.isInteger(h.sdk)?h.sdk:'Unavailable')+'</div><small class="sys-note">'+(echoData?'Local read-only snapshot · refreshes while this view is open.':'Open on the Echo Show running native app 0.6.0 or later. Browser preview cannot access local Android metrics.')+'</small></section></div>';
}
function renderSystem(){
  if(active!=='system')return;
  const demo={hardware:{os:'Example Linux',architecture:'aarch64',model:'Example server',cpu:24,cores:4,memory:{used:3.2*1073741824,total:8*1073741824,percent:40},storage:{used:28*1073741824,total:64*1073741824,percent:44},temperature:48,uptime:8040,network:'up'},services:{spotify:'sample',weather:'sample',glucose:'sample',calendar:'sample',server:'sample'}};
  const data=liveEnabled?(systemData||{}):demo,h=data.hardware||{},services=data.services||{},esc=calendarEscape;
  const metric=(name,value,detail='')=>{const v=systemPercent(value);return '<div class="sys-metric"><div><span>'+name+'</span><strong>'+(v===null?'—':Math.round(v)+'%')+'</strong></div><div class="sys-meter"><i style="width:'+(v===null?0:v)+'%"></i></div>'+(detail?'<small>'+esc(detail)+'</small>':'')+'</div>'};
  const usage=m=>m?systemBytes(m.used)+' / '+systemBytes(m.total):'Unavailable';
  const stat=(name,value)=>'<div class="sys-stat"><span>'+name+'</span><strong>'+esc(value)+'</strong></div>';
  const row=(key,name)=>{const [label,kind]=systemServiceState(systemFailed?(key==='server'?'error':'unknown'):services[key]);return '<div class="sys-service"><span>'+name+'</span><span class="sys-state" data-state="'+kind+'"><i></i>'+label+'</span></div>'};
  const scroll=[...page.querySelectorAll('.sys-panel')].map(el=>el.scrollTop);
  if(systemView==='echo'){
    page.innerHTML=renderEchoSystem(metric,usage,stat,esc);
    [...page.querySelectorAll('.sys-panel')].forEach((el,i)=>{el.scrollTop=scroll[i]||0});
    return;
  }
  page.innerHTML='<header class="sys-header"><h1>System Information</h1>'+systemTabs()+'</header><div class="sys-layout"><section class="sys-panel"><h2>Server hardware</h2><small class="sys-note">'+(!liveEnabled?'SAMPLE DATA':systemFailed?'SERVER UNREACHABLE':systemData?'LIVE · SERVER HOST':'CONNECTING…')+'</small><p class="sys-host">'+esc(h.model||h.os||'Waiting for host')+(h.model?' · '+esc(h.os||''):'')+(h.architecture?' · '+esc(h.architecture):'')+'</p>'+metric('CPU',h.cpu,Number.isInteger(h.cores)?h.cores+' logical CPUs':'')+metric('RAM',h.memory?.percent,usage(h.memory))+metric('Storage',h.storage?.percent,usage(h.storage))+'<div class="sys-facts">'+stat('CPU temperature',Number.isFinite(h.temperature)?h.temperature.toFixed(1)+' °C':'Unavailable')+stat('Host uptime',systemUptime(h.uptime))+stat('Network link',h.network==='up'?'Active':'Unknown')+'</div></section><section class="sys-panel"><h2>Service status</h2>'+row('server','Dashboard server')+row('spotify','Spotify')+row('weather','Weather')+row('glucose','Glucose')+row('calendar','Calendar')+'<div class="sys-display"><strong>Display device</strong><p>'+(nativeBrightness?'Native display':'Browser preview')+' · '+esc(screen.clientWidth)+' × '+esc(screen.clientHeight)+' CSS px</p><p>Select Echo Show above for local display diagnostics.</p></div><small class="sys-note">Read-only. Network link does not guarantee internet access.</small></section></div>';
  [...page.querySelectorAll('.sys-panel')].forEach((el,i)=>{el.scrollTop=scroll[i]||0});
}
async function refreshSystem(){
  if(!liveEnabled||active!=='system'||systemView!=='server'||systemRequest||document.hidden)return;
  systemRequest=true;const generation=systemGeneration;
  try{const r=await fetch('/api/system',{cache:'no-store',headers:{'X-Desk-Preview':'1'}});if(!r.ok)throw Error();const data=await r.json();if(active==='system'&&generation===systemGeneration){systemData=data;systemFailed=false;renderSystem()}}
  catch{if(active==='system'&&generation===systemGeneration){systemFailed=true;systemData=null;renderSystem()}}
  finally{systemRequest=false}
}
// The sports module is imported only when its app is opened.
let sportsGeneration=0,sportsMount=null;
function stopSportsApp(){sportsGeneration++;if(sportsMount){sportsMount.destroy();sportsMount=null}}
async function renderSportsApp(){
  stopSportsApp();const generation=sportsGeneration;
  if(active!=='f1'||document.hidden)return;
  page.innerHTML='<h1>Formula 1</h1><p role="status">Loading F1…</p>';
  try{
    const module=await import('./f1-app.js');
    if(generation!==sportsGeneration||active!=='f1'||document.hidden)return;
    sportsMount=module.mountF1(page,{live:liveEnabled});
  }catch{if(generation===sportsGeneration&&active==='f1'&&!document.hidden)page.innerHTML='<h1>Formula 1</h1><p role="status">F1 could not load. Reopen the app to retry.</p>'}
}
function renderPage(){if(active!=='home')stopHomeMarquees();screen.dataset.page=active;renderRail();if(active==='home'){renderHome()}else if(active==='spotify'){renderSpotify();if(liveEnabled)live.refresh()}else if(active==='weather'){renderWeather()}else if(active==='glucose'){renderGlucose()}else if(active==='settings'){renderSettings()}else if(active==='calendar'){renderCalendar();refreshCalendar()}else if(active==='system'){renderSystem();refreshSystem();if(liveEnabled)live.refresh()}else if(active==='f1'){renderSportsApp()}else{page.innerHTML='<div class="placeholder"><h1>'+apps[active]+'</h1><p>This page is planned for a later prototype increment. No live service is connected.</p><button data-page="home">Return Home</button></div>'}syncLiveProgressTimer()}
function navigate(id){if(id!=='home'&&!enabledAppIds.includes(id))return;if(active==='f1')stopSportsApp();if(active==='spotify')closeSpotifyBrowser(false);if(glucoseObserver){glucoseObserver.disconnect();glucoseObserver=null}closeOverlay(false);if(active==='spotify'&&id!=='spotify'){setQueueOpen(false);resetLyrics();lyricsOpen=false;autoLyricsOwned=false}active=id;systemGeneration++;if(id==='system'){systemData=null;systemFailed=false;echoData=null}if(id==='calendar')calendarReset();renderPage();setRail(true);if(weather.enabled&&['home','weather'].includes(active))weather.refresh();if(glucoseLive.enabled&&['home','glucose'].includes(active)){updateLiveGlucose();glucoseLive.refresh()}}
function closeOverlay(restore=true){closeThemedSelect(false);const previous=overlay;const refreshPlaylist=closePlaylistPanel();overlay=null;drawer.hidden=true;quick.hidden=true;$('devices').hidden=true;$('weatherDetails').hidden=true;shade.hidden=true;renderRail();if(restore){if(previous==='quick')$('quickHandle').focus();else if(previous==='devices')$('deviceSelect')?.focus();else if(previous==='weather')(page.querySelector('[data-weather-day="'+weatherDay+'"]')||page.querySelector('[data-hour-day="'+weatherDay+'"]')||$('forecastDays'))?.focus();else rail.querySelector('[data-open=drawer]')?.focus()}schedule();if(refreshPlaylist&&spotifyCatalogueView===refreshPlaylist&&spotifyBrowserOpen)loadSpotifyCatalogue(refreshPlaylist)}
function openOverlay(id,devicePurpose='all'){if(queueJump)queueJump.cancelled=true;endSpotifySearchEditing();closeThemedSelect(false);if(devicePurpose!=='playlist-edit')closePlaylistPanel();overlay=id;clearTimeout(timer);shade.hidden=false;drawer.hidden=id!=='drawer';quick.hidden=id!=='quick';$('devices').hidden=id!=='devices';$('weatherDetails').hidden=id!=='weather';if(id==='drawer'){setRail(true);drawer.innerHTML='<header>Apps<button data-close aria-label="Close Apps">×</button></header><div class="app-grid">'+prefs.appLayout.order.map(a=>'<button data-page="'+a+'">'+icon(a)+apps[a]+'</button>').join('')+'</div>'}else if(id==='devices'){if(!['search-play','playlist-edit'].includes(devicePurpose))renderDevices(devicePurpose)}else if(id==='weather'){renderWeatherDetails()}else{renderQuick()}renderRail();(id==='drawer'?drawer:id==='devices'?$('devices'):id==='weather'?$('weatherDetails'):quick).querySelector('[data-close]')?.focus()}
function selectRow(label,k,options){return '<div class="setting"><label>'+label+'</label><select aria-label="'+label+'" data-pref="'+k+'">'+options.map(([v,t])=>'<option value="'+v+'" '+(String(prefs[k])===String(v)?'selected':'')+'>'+t+'</option>').join('')+'</select></div>'}
function rangeRow(label,k,min,max,step,suffix,note=''){return '<div class="setting"><label>'+label+(note?'<small>'+note+'</small>':'')+'</label><input aria-label="'+label+'" type="range" data-pref="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+prefs[k]+'"><output data-output="'+k+'">'+prefs[k]+suffix+'</output></div>'}
function homeRows(){
  const rows=[['Layout','homeLayout'],['Clock style','homeClock'],['Wallpaper','homeWallpaper'],['Clock placement','homePlacement'],['Date','homeDate'],['Widget headings','homeHeadings'],['Scroll long text','homeMarquee'],['Spotify artist in summary','homeArtist'],['Spotify widget style','homeSpotifyStyle'],['Spotify playback buttons','homeSpotifyControls'],['Spotify progress bar','homeSpotifyProgress'],['Weather widget','homeWeatherSize'],['Spotify widget','homeSpotifySize'],['Glucose widget','homeGlucoseSize'],['Widget order','homeOrder']];
  return rows.map(([label,key])=>selectRow(label,key,homeOptions[key])).join('')+'<p class="app-help">Changing clock placement switches to Custom. Full player includes artwork, controls and optional song progress. Widgets share available space in their chosen order; the full player automatically gets more width, and weather and glucose take less. Clock-left layouts stack widgets. Spotify only uses the full player. If every widget is hidden, Home retains the clock.</p>';
}
const themeRow=()=>selectRow('Theme','theme',[['graphite','Graphite'],['black','Black']]);
function nightRow(){
  const now=new Date(),on=nightActive(prefs,now.getHours()*60+now.getMinutes());
  const status=prefs.night==='scheduled'&&prefs.nightStart===prefs.nightEnd?'Set different start and end times':prefs.night==='off'?'Off':on?'Active':'Waiting for schedule';
  const timeRow=(label,key)=>'<div class="setting"><label>'+label+'</label><input type="time" data-night-time="'+key+'" aria-label="'+label+'" value="'+prefs[key]+'" required></div>';
  return selectRow('Night mode','night',[['off','Off'],['manual','Manual'],['scheduled','Scheduled']])+
    '<div data-night-level '+(prefs.night==='off'?'hidden':'')+'>'+rangeRow('Night dimming','nightDim',10,70,5,'%',nativeBrightness?'Caps Echo Show backlight during night mode':'Visual dimming; does not control hardware backlight')+'</div>'+
    '<div data-night-schedule '+(prefs.night!=='scheduled'?'hidden':'')+'>'+timeRow('Start time','nightStart')+timeRow('End time','nightEnd')+'<p class="app-help">Uses the display’s local time. Equal times disable the schedule.</p></div>'+
    '<p class="night-status" data-night-status role="status">'+status+'</p>';
}
const brightnessRow=()=>rangeRow('Brightness','brightness',10,100,5,'%',nativeBrightness?'Controls Echo Show backlight':'Visual dimming only; not hardware backlight');
const delayRow=()=>selectRow('Auto-hide delay','delay',[[5,'5 seconds'],[10,'10 seconds'],[15,'15 seconds'],[30,'30 seconds'],[60,'60 seconds']]);
function renderQuick(){if(active==='home'){quick.innerHTML='<header>Home quick settings<button data-close aria-label="Close quick settings">×</button></header>'+homeRows()+brightnessRow()+nightRow()+themeRow()+delayRow()+'<button data-page="settings">All settings</button>';return}if(active==='glucose'){quick.innerHTML='<header>Glucose quick settings<button data-close aria-label="Close quick settings">×</button></header>'+glucoseRows(true)+'<button data-page="settings">All settings</button>';return}if(active==='weather'){quick.innerHTML='<header>Weather quick settings<button data-close aria-label="Close quick settings">×</button></header>'+weatherRows()+brightnessRow()+'<button data-page="settings">All settings</button>';return}if(active==='spotify'&&liveEnabled){quick.innerHTML='<header>Spotify quick settings<button data-close aria-label="Close quick settings">×</button></header>'+spotifyBackgroundRow()+spotifyModeRow()+'<button data-open="devices">Playback devices</button> '+(echoModeSupported()?'<button data-echo-bind>Configure Echo device</button> ':'')+'<button data-page="settings">All settings</button>';return}if(active==='spotify'){quick.innerHTML='<header>Spotify quick settings<button data-close aria-label="Close quick settings">×</button></header>'+spotifyModeRow()+spotifyBackgroundRow()+ '<div class="setting"><label>Playback device</label><button data-open="devices">'+playback.device+'</button></div><button data-page="settings">All settings</button>';return}quick.innerHTML='<header>'+apps[active]+' quick settings<button data-close aria-label="Close quick settings">×</button></header>'+brightnessRow()+nightRow()+themeRow()+delayRow()+(active==='home'||active==='settings'?'':'<p>App-specific controls will be added with the '+apps[active]+' page.</p>')+'<button data-page="settings">All settings</button>'}
function appSettingsRows(){
  const state=prefs.appLayout,full=state.pins.length>=maxAppPins;
  return '<h2>Apps</h2><p class="app-help">Choose up to '+maxAppPins+' rail shortcuts. Home and Apps always stay available. All enabled apps are in the drawer.</p><div class="app-capacity" role="status">'+state.pins.length+' / '+maxAppPins+' shortcuts pinned</div>'+state.order.map((id,i)=>{
    const pinned=state.pins.includes(id);
    return '<div class="setting app-order-row"><span class="app-order-name">'+icon(id)+'<strong>'+apps[id]+'</strong></span><label class="app-pin"><input type="checkbox" data-app-pin="'+id+'" aria-label="Pin '+apps[id]+' to rail" '+(pinned?'checked':'')+(!pinned&&full?' disabled':'')+'> Pin</label><div class="app-order-controls"><button data-app-move="'+id+'" data-direction="-1" aria-label="Move '+apps[id]+' up" '+(i===0?'disabled':'')+'>↑</button><button data-app-move="'+id+'" data-direction="1" aria-label="Move '+apps[id]+' down" '+(i===state.order.length-1?'disabled':'')+'>↓</button></div></div>';
  }).join('')+'<p class="app-help">Order applies to the drawer and pinned shortcuts.</p>';
}
function refreshAppSettings(id,kind,direction){
  const top=$('settingsDetails')?.scrollTop||0;
  save();renderRail();renderSettings();
  const details=$('settingsDetails');details.scrollTop=top;
  const target=kind==='pin'?details.querySelector('[data-app-pin="'+id+'"]'):details.querySelector('[data-app-move="'+id+'"][data-direction="'+direction+'"]');
  const alternative=details.querySelector('[data-app-pin="'+id+'"]:not(:disabled)')||details.querySelector('[data-app-move="'+id+'"]:not(:disabled)');
  (target&&!target.disabled?target:alternative)?.focus({preventScroll:true});
}
function renderSettings(){page.innerHTML='<h1>Settings</h1><div class="settings-layout"><nav class="categories" aria-label="Settings categories">'+[['general','General'],['navigation','Navigation'],['apps','Apps'],['home','Home'],['spotify','Spotify'],['weather','Weather'],['glucose','Glucose'],['connections','Connections'],['system','System']].map(([id,name])=>'<button data-category="'+id+'" class="'+(category===id?'active':'')+'">'+name+'</button>').join('')+'</nav><div class="details" id="settingsDetails"></div></div>';const d=$('settingsDetails');if(category==='navigation'){d.innerHTML='<h2>Navigation</h2>'+delayRow()+selectRow('Rail style','railStyle',[['floating','Floating'],['transparent','Transparent'],['edge','Edge aligned']])+rangeRow('Opacity','opacity',25,100,5,'%')+Object.entries(apps).map(([id,name])=>'<div class="setting"><label for="hide-'+id+'">Auto-hide on '+name+'</label><input id="hide-'+id+'" type="checkbox" data-hide="'+id+'" '+(prefs.autoHide[id]?'checked':'')+'></div>').join('')+'<button data-category="apps">Customize app shortcuts</button>'}else if(category==='apps'){d.innerHTML=appSettingsRows()}else if(category==='general'){d.innerHTML='<h2>General</h2>'+themeRow()+brightnessRow()+nightRow()+selectRow('Animation','animation',[['none','None'],['fade','Fade'],['slide','Slide']])+rangeRow('Animation speed','speed',100,350,50,' ms')+'<p>Startup: Home · Screen: always on (hardware validation pending).</p>'}else if(category==='home'){d.innerHTML='<h2>Home</h2>'+homeRows()+'<p class="app-help">Changes apply immediately and are remembered. Apps remain available from the rail and drawer.</p><button data-page="home">Preview Home</button>'}else if(category==='glucose'){d.innerHTML='<h2>Glucose</h2>'+glucoseRows(false)+'<p>'+(glucoseLive.enabled?'Gluroo · local connection · minimum 150s source polling.':'Sample readings only.')+' Use the Libre app for monitoring, decisions and alarms.</p>'}else if(category==='weather'){d.innerHTML='<h2>Weather</h2><p>Bournemouth · Fixed location</p>'+weatherRows()+'<p>'+(weather.enabled?'Open-Meteo · refresh every 15 minutes.':'Sample forecast only.')+'</p>'}else if(category==='system'){d.innerHTML='<h2>System</h2><p>Read-only server and service diagnostics. Display hardware support is pending.</p><button data-page="system">Open System Information</button>'}else if(category==='spotify'){d.innerHTML='<h2>Spotify</h2>'+spotifyBackgroundRow()+'<p>'+(liveEnabled?'Live Spotify Connect playback.':'Sample playback only.')+'</p>'+(echoModeSupported()?'<p>Echo mode uses your selected Spotify Connect device. Physical buttons control the local speaker.</p><button data-echo-bind>Configure Echo device</button>':'')}else{d.innerHTML='<h2>'+({home:'Home',spotify:'Spotify',weather:'Weather',glucose:'Glucose',connections:'Connections',system:'System'}[category])+'</h2><p>Settings for this category will be added in a later increment.</p>'}d.insertAdjacentHTML('beforeend','<button data-reset>Reset preview preferences</button>')}
screen.addEventListener('click',e=>{const b=e.target.closest('button');if(e.target===shade){closeOverlay();return}if(!b){if(expanded&&!overlay&&prefs.autoHide[active]&&page.contains(e.target)&&!e.target.closest('input,select,a,label,textarea,[contenteditable]'))setRail(false);return}if(b.dataset.systemView&&active==='system'){const next=b.dataset.systemView;if(['server','echo'].includes(next)&&next!==systemView){systemView=next;echoData=null;renderSystem();refreshSystem();page.querySelector('[data-system-view="'+next+'"]')?.focus({preventScroll:true})}return}if(b.id==='reveal'){setRail(true);return}if(b.id==='quickHandle'){openOverlay('quick');return}if(b.hasAttribute('data-close')){closeOverlay();return}if(b.dataset.calAction){calendarAction(b.dataset.calAction);return}if(b.dataset.calDay){const day=b.dataset.calDay;if(calendarGrid(calendarShown).some(d=>d.key===day)){calendarSelected=day;calendarShown=calendarMonth(day,0);renderCalendar();refreshCalendar();page.querySelector('[data-cal-day="'+day+'"]')?.focus({preventScroll:true})}return}if(b.dataset.hourDay!==undefined){weatherDay=Number(b.dataset.hourDay);openOverlay('weather');return}if(b.dataset.weatherDay!==undefined){const i=Number(b.dataset.weatherDay);if(Number.isInteger(i)&&i>=0&&i<weather.validDuration(prefs.weatherDays)){weatherDay=i;openOverlay('weather')}return}if(b.hasAttribute('data-echo-bind')){if(!pcSelected&&echoModeSupported()&&!live.pending)openOverlay('devices','echo-bind');return}if(b.dataset.open){if(!pcSelected||b.dataset.open!=='devices')openOverlay(b.dataset.open);return}if(b.dataset.homeMusic){homeMusicAction(b.dataset.homeMusic);return}if(b.dataset.music){musicAction(b.dataset.music);return}if(b.dataset.liveDevice){
  if(pcSelected||live.pending||!live.state.connected||live.state.error)return;
  const id=normaliseEchoDevice(b.dataset.liveDevice);
  if(!id)return;
  if(b.hasAttribute('data-bind-echo')){
    if(!echoModeSupported())return;
    prefs.echoDeviceId=id;save();
  }
  closeOverlay(false);
  if(live.state.deviceId!==id||live.state.inactive)live.command('device',id);
  else renderLiveState();
  return
}if(b.dataset.device){playback=music.reduce(playback,'device',b.dataset.device);closeOverlay(false);renderSpotify();$('deviceSelect')?.focus();return}if(b.dataset.page){navigate(b.dataset.page);return}if(b.dataset.appMove){const id=b.dataset.appMove,delta=Number(b.dataset.direction);prefs.appLayout=changeAppOrder(prefs.appLayout,id,delta);refreshAppSettings(id,'move',delta);return}if(b.dataset.category){category=b.dataset.category;renderSettings();return}if(b.hasAttribute('data-reset')&&confirm('Reset preview preferences only?')){prefs=defaults();save();renderRail();renderSettings()}});
screen.addEventListener('input',e=>{const el=e.target,k=el.dataset.pref;if(el.id==='seek'){if(liveEnabled){$('elapsed').textContent=music.time(Number(el.value));return}musicAction('seek',Number(el.value),false);return}if(!k||el.type!=='range')return;prefs[k]=Number(el.value);const o=el.parentElement.querySelector('output');if(o)o.textContent=el.value+(k==='speed'?' ms':'%');if(k==='nightDim')syncNightControls();save()});
screen.addEventListener('change',e=>{const el=e.target,k=el.dataset.pref;if(el.dataset.nightTime){const key=el.dataset.nightTime;if(['nightStart','nightEnd'].includes(key)&&nightMinutes(el.value)!==null){prefs[key]=el.value;syncNightControls();save()}else if(['nightStart','nightEnd'].includes(key))el.value=prefs[key];return}if(el.dataset.glucoseControl){changeGlucose(el.dataset.glucoseControl,el.value);return}if(el.id==='weatherView'){if(['hourly','daily'].includes(el.value)&&el.value!==weatherView){weatherView=el.value;renderWeather(true);$('weatherView')?.focus()}return}if(el.id==='seek'&&liveEnabled){if(!pcSelected)live.command('seek',Number(el.value));return}if(el.dataset.mode!==undefined){musicAction('mode',el.value);if(overlay==='quick'){renderQuick();syncLiveMode()}return}if(el.dataset.appPin){const id=el.dataset.appPin;prefs.appLayout=changeAppPin(prefs.appLayout,id,el.checked);refreshAppSettings(id,'pin');return}if(el.dataset.hide){prefs.autoHide[el.dataset.hide]=el.checked;save();return}if(k&&el.tagName==='SELECT'){if(Object.prototype.hasOwnProperty.call(homeOptions,k)&&!homeOptions[k].some(([id])=>id===el.value))return;if(k==='night'&&!['off','manual','scheduled'].includes(el.value))return;if(k==='spotifyAutoLyrics'&&!['off','on'].includes(el.value))return;if(Object.prototype.hasOwnProperty.call(homeOptions,k)){
  Object.assign(prefs,changeHomePreference(prefs,k,el.value));
  for(const select of screen.querySelectorAll('select[data-pref="homeLayout"],select[data-pref="homePlacement"]'))select.value=prefs[select.dataset.pref];
}else prefs[k]=k==='delay'?Number(el.value):el.value;if(k==='night')syncNightControls();save();if(k==='spotifyMiniDelay'&&spotifyBrowserOpen)showSpotifyMini();if(k==='spotifyAutoLyrics'&&active==='spotify')syncLyricsView(pcSelected?pcState:live.state);if(active==='home'&&(Object.prototype.hasOwnProperty.call(homeOptions,k)||k==='animation'))renderHome();if(active==='weather'&&['weatherDays','weatherIcons'].includes(k))renderWeather();if(active==='glucose'&&['glucoseView','glucoseBackground'].includes(k))renderGlucose()}});
screen.addEventListener('pointerdown',e=>{if(active==='calendar'&&e.target.closest('.cal-grid')){gesture=null;schedule();return}const r=screen.getBoundingClientRect();gesture={x:e.clientX,y:e.clientY,top:e.clientY-r.top<28,edge:r.right-e.clientX<30,control:!!e.target.closest('input,select,button:not(#quickHandle):not(#reveal)')};schedule()});
screen.addEventListener('pointerup',e=>{if(!gesture)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;const g=gesture;gesture=null;if(overlay||themedSelectOpen||g.control)return;if(g.top&&dy>50&&dy>Math.abs(dx)*1.4)openOverlay('quick');else if(g.edge&&dx< -45&&Math.abs(dx)>Math.abs(dy)*1.4)setRail(true)});
screen.addEventListener('pointercancel',()=>{gesture=null});rail.addEventListener('focusout',()=>setTimeout(schedule,0));screen.addEventListener('keydown',e=>{if(e.key==='Escape'&&overlay){closeOverlay();return}if(e.key==='Escape'&&expanded&&prefs.autoHide[active]){setRail(false);return}schedule()});

// All playback here is deterministic sample state. No audio/API requests.
const transportIcons={previous:'<path d="M5 4v16M19 4 7 12l12 8z" fill="currentColor"/>',next:'<path d="M19 4v16M5 4l12 8-12 8z" fill="currentColor"/>',play:'<path d="m8 4 13 8-13 8z" fill="currentColor"/>',pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',shuffle:'<path d="M3 6h3c4 0 8 12 12 12h3m-4-4 4 4-4 4M3 18h3c1.5 0 3-2 4-4m4-4c1-2 3-4 4-4h3m-4-4 4 4-4 4"/>',repeat:'<path d="M4 10V6h15m-4-4 4 4-4 4M20 14v4H5m4-4-4 4 4 4"/>',save:'<circle cx="12" cy="12" r="10"/><path d="M7 12h10M12 7v10"/>',saved:'<circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"/><path d="m7.2 12 3.1 3.1 6.5-6.5" stroke="#090909" stroke-width="2.2"/>'};
const transportIcon=id=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+transportIcons[id]+'</svg>';
let nativeVolumeRouting=false,remoteVolumeTimer=null,remoteVolumeHide=null,remoteVolumeQueue=null,remoteVolumeBusy=false;
function remoteVolumePopup(label,status,level=null){
  let osd=document.getElementById('remoteVolumeOsd');
  if(!osd){
    osd=document.createElement('div');osd.id='remoteVolumeOsd';osd.setAttribute('role','status');
    const name=document.createElement('div'),text=document.createElement('strong'),bar=document.createElement('div'),fill=document.createElement('i');
    bar.className='remote-volume-meter';bar.append(fill);osd.append(name,text,bar);document.body.append(osd);
  }
  osd.children[0].textContent=label;
  osd.children[1].textContent=status;
  osd.children[2].hidden=level===null;
  osd.children[2].firstChild.style.width=(level===null?0:level)+'%';
  osd.hidden=false;clearTimeout(remoteVolumeHide);remoteVolumeHide=setTimeout(()=>{osd.hidden=true},2000);
}
function scheduleRemoteVolume(){
  if(remoteVolumeBusy||remoteVolumeTimer!==null||!remoteVolumeQueue)return;
  remoteVolumeTimer=setTimeout(()=>{remoteVolumeTimer=null;flushRemoteVolume()},180);
}
async function flushRemoteVolume(){
  const q=remoteVolumeQueue;remoteVolumeQueue=null;
  if(!q||!q.delta)return;
  if(pcSelected||document.hidden||volumeRoute(live.state,prefs.echoDeviceId)!=='remote'||live.state.deviceId!==q.id||live.pending){
    remoteVolumePopup(q.name+' volume','Device changed or busy');return;
  }
  remoteVolumeBusy=true;
  try{
    remoteVolumePopup(q.name+' volume','Adjusting…');
    const result=await live.command('volume',q.delta,q.id);
    if(live.state.deviceId===q.id&&!document.hidden){
      if(Number.isInteger(result?.requestedVolume)&&result.requestedVolume>=0&&result.requestedVolume<=100)
        remoteVolumePopup(q.name+' volume','Requested '+result.requestedVolume+'%',result.requestedVolume);
      else {remoteVolumeQueue=null;remoteVolumePopup(q.name+' volume','Remote volume unavailable')}
    }else remoteVolumeQueue=null;
  }finally{remoteVolumeBusy=false;scheduleRemoteVolume()}
}
window.echoDeskRouteVolume=direction=>{
  if(direction!==1&&direction!==-1)return 'unavailable';
  nativeVolumeRouting=true;
  if(pcSelected){
    if(document.hidden||!pcReady()||!Number.isInteger(pcState.volume)){remoteVolumePopup('PC volume','PC busy or unavailable');return 'unavailable'}
    void pcCommand('volume',direction*5);return 'remote';
  }
  const state=live.state,route=liveEnabled&&echoModeSupported()?volumeRoute(state,prefs.echoDeviceId):'local';
  if(route==='local'){
    remoteVolumeQueue=null;
    const osd=document.getElementById('remoteVolumeOsd');if(osd)osd.hidden=true;
    return 'local';
  }
  const name=state.device||'Spotify device';
  if(route!=='remote'){
    remoteVolumeQueue=null;remoteVolumePopup(name+' volume','Remote volume unavailable');return 'unavailable';
  }
  if(live.pending&&!remoteVolumeBusy){remoteVolumePopup(name+' volume','Spotify busy · try again');return 'unavailable'}
  if(!remoteVolumeQueue||remoteVolumeQueue.id!==state.deviceId)remoteVolumeQueue={id:state.deviceId,name,delta:0};
  remoteVolumeQueue.delta=Math.max(-25,Math.min(25,remoteVolumeQueue.delta+direction*5));
  remoteVolumePopup(name+' volume','Adjusting…');
  scheduleRemoteVolume();return 'remote';
};
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){remoteVolumeQueue=null;clearTimeout(remoteVolumeTimer);remoteVolumeTimer=null;const osd=document.getElementById('remoteVolumeOsd');if(osd)osd.hidden=true}
});
let nativeSpotifyLaunch=false;
window.echoDeskEnableSpotifyLaunch=()=>{nativeSpotifyLaunch=true};
window.echoDeskEnableVolumeRouting=()=>{nativeVolumeRouting=true};
function echoModeSupported(){return liveEnabled&&document.documentElement.dataset.deviceGateway==='1'}
let pcSelected=false,pcState={connected:false,error:'Connecting to PC…'},pcReceived=0,pcInFlight=false,pcEpoch=0,pcBusy=false,pcMessage='',pcVolumePending=false,pcIntent=null;
function liveMode(){return pcSelected?'pc':echoModeSupported()?confirmedPlaybackMode(live.state,prefs.echoDeviceId):'wifi'}
async function refreshPC(){
  if(!pcSelected||pcInFlight||pcBusy||document.hidden)return;
  const epoch=pcEpoch;pcInFlight=true;
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),7000);
  try{
    const r=await fetch('/api/pc/state',{signal:controller.signal,cache:'no-store',credentials:'same-origin',headers:{'X-Desk-Preview':'1'}});
    if(!r.ok)throw Error('PC companion unavailable');
    const s=await r.json();
    if(epoch!==pcEpoch||!pcSelected)return;
    const incoming=s&&s.connected===true?s:{connected:false,error:s?.error||'PC companion unavailable'};
    const now=performance.now();
    if(pcIntent){
      // Briefly retain acknowledged playback intent across delayed local metadata.
      // Never mask a disconnect, a different track, or an expired confirmation.
      if(incoming.connected&&incoming.trackKey===pcIntent.key&&now<pcIntent.until&&incoming.playing!==pcIntent.playing){
        incoming.playing=pcIntent.playing;incoming.positionMs=Math.round(pcPosition()*1000);
      }else pcIntent=null;
    }
    pcState=incoming;pcReceived=now;
    if(pcVolumePending){pcVolumePending=false;remoteVolumePopup('PC volume',Number.isInteger(pcState.volume)?pcState.volume+'%':'Unavailable',Number.isInteger(pcState.volume)?pcState.volume:null)}
  }catch{if(epoch===pcEpoch&&pcSelected){pcIntent=null;pcState={connected:false,error:'PC companion unavailable'};if(pcVolumePending){pcVolumePending=false;remoteVolumePopup('PC volume','Unavailable')}}}
  finally{clearTimeout(timeout);pcInFlight=false;if(epoch===pcEpoch&&pcSelected)renderLiveState();else if(pcSelected&&!pcBusy)refreshPC()}
}
function pcPosition(){
  const s=pcState;
  if(!s.connected||!s.hasPlayback)return 0;
  return Math.max(0,Math.min(s.durationMs||Infinity,(s.positionMs||0)+(s.playing?Math.min(6000,Math.max(0,performance.now()-pcReceived)):0)))/1000;
}
function pcReady(){
  return pcSelected&&!pcBusy&&pcState.connected===true&&pcState.canControl===true&&pcState.hasPlayback===true&&typeof pcState.trackKey==='string'&&/^[0-9a-f]{64}$/.test(pcState.trackKey)&&performance.now()-pcReceived<=6000;
}
function pcActionAvailable(action){
  return pcReady()&&(['toggle','previous','next'].includes(action)||
    (action==='shuffle'&&typeof pcState.shuffle==='boolean')||
    (action==='repeat'&&['None','Playlist','Track'].includes(pcState.repeat))||
    (action==='save'&&typeof pcState.saved==='boolean')||
    (action==='volume'&&Number.isInteger(pcState.volume)));
}
async function pcCommand(action,value){
  if(document.hidden||!pcActionAvailable(action))return;
  if(action==='volume'&&![5,-5].includes(value))return;
  const prior=pcState,priorReceived=pcReceived;
  const data={action:action==='toggle'?(prior.playing?'pause':'play'):action,trackKey:prior.trackKey};
  if(action==='shuffle'||action==='save')data.value=!prior[action==='save'?'saved':'shuffle'];
  if(action==='repeat')data.value=({None:'Playlist',Playlist:'Track',Track:'None'})[prior.repeat];
  if(action==='volume')data.value=value;
  pcBusy=true;pcMessage='';pcIntent=null;const epoch=++pcEpoch;
  // Apply intent immediately; keep a rollback snapshot for rejected writes.
  if(action==='toggle'){pcState={...prior,positionMs:Math.round(pcPosition()*1000),playing:!prior.playing};pcReceived=performance.now()}
  if(action==='shuffle')pcState={...prior,shuffle:data.value};
  if(action==='repeat')pcState={...prior,repeat:data.value};
  if(action==='save')pcState={...prior,saved:data.value};
  if(action==='volume'){pcVolumePending=true;remoteVolumePopup('PC volume','Adjusting…')}
  renderLiveState();
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
  try{
    const r=await fetch('/api/pc/command',{method:'POST',signal:controller.signal,cache:'no-store',credentials:'same-origin',headers:{'X-Desk-Preview':'1','Content-Type':'application/json'},body:JSON.stringify(data)});
    if(!r.ok||(await r.json()).ok!==true)throw Error('PC command not confirmed');
    if(pcSelected&&epoch===pcEpoch&&action==='toggle')pcIntent={key:prior.trackKey,playing:!prior.playing,until:performance.now()+2500};
  }catch{if(pcSelected&&epoch===pcEpoch){pcState=prior;pcReceived=priorReceived;pcMessage='PC command not confirmed · refresh and try again';if(action==='volume'){pcVolumePending=false;remoteVolumePopup('PC volume','Not confirmed')}}}
  finally{
    clearTimeout(timeout);pcBusy=false;
    if(pcSelected&&epoch===pcEpoch){pcState={...pcState,canControl:false};renderLiveState();if(pcInFlight)setTimeout(refreshPC,150);else refreshPC()}
  }
}
function selectPC(value){
  pcSelected=value;pcEpoch++;pcMessage='';pcVolumePending=false;pcIntent=null;remoteVolumeQueue=null;clearTimeout(remoteVolumeTimer);remoteVolumeTimer=null;
  pcState={connected:false,error:'Connecting to PC…'};
  if(overlay==='devices')closeOverlay(false);
  renderLiveState();
  if(value)refreshPC();else live.refresh(true);
}
function modeOptions(){if(liveEnabled)return '<option value="wifi" '+(liveMode()==='wifi'?'selected':'')+'>Wi-Fi</option><option value="pc" '+(!echoModeSupported()?'disabled':pcSelected?'selected':'')+'>PC</option><option value="echo" '+(!echoModeSupported()?'disabled':liveMode()==='echo'?'selected':'')+'>'+(echoModeSupported()?(prefs.echoDeviceId?'Echo':'Echo · set up'):'Echo · paired display only')+'</option>';return [['wifi','Wi-Fi'],['pc','PC'],['echo','Echo · pending']].map(([id,label])=>'<option value="'+id+'" '+(id===playback.mode?'selected ':'')+(id==='echo'?'disabled':'')+'>'+label+'</option>').join('')}
function spotifyModeRow(){return '<div class="setting"><label>Playback mode</label><select data-mode aria-label="Playback mode">'+modeOptions()+'</select></div>'}
function spotifyBackgroundRow(){return selectRow('Background','spotifyBackground',[['album','Album colours'],['art','Dimmed album artwork'],['theme','Global theme']])+selectRow('Auto Lyrics','spotifyAutoLyrics',[['off','Off'],['on','On']])+selectRow('Mini-player auto-hide','spotifyMiniDelay',[['off','Never'],['5','5 seconds'],['10','10 seconds'],['20','20 seconds'],['30','30 seconds'],['60','60 seconds']])}
function artwork(t){return '<svg viewBox="0 0 320 320" role="img" aria-label="Abstract sample album artwork"><rect width="320" height="320" fill="'+t.colors[0]+'"/><circle cx="190" cy="105" r="94" fill="'+t.colors[1]+'"/><path d="M0 235 100 70 210 235 320 115V320H0Z" fill="'+t.colors[2]+'"/><circle cx="112" cy="215" r="66" fill="none" stroke="'+t.colors[1]+'" opacity=".6" stroke-width="12"/><text x="160" y="290" text-anchor="middle" fill="white" font-size="12" letter-spacing="4">SAMPLE ART</text></svg>'}
// Queue panel uses existing Connect account; no reads when closed or hidden.
let queueOpen=false,queueGeneration=0,queueAbort=null,queueTimer=null,queueKey=null,queueSignature=null,queueJump=null;
function queuePrefix(rows,index,current){
  if(!Array.isArray(rows)||!Number.isInteger(index)||index<0||index>=30||index>=rows.length||typeof current!=='string')return null;
  const valid=u=>typeof u==='string'&&/^spotify:(track|episode):[A-Za-z0-9]{22}$/.test(u);
  if(!valid(current))return null;
  const prefix=[];let previous=current;
  for(let i=0;i<=index;i++){
    const row=rows[i];
    if(row?.position!==i||!valid(row.uri)||row.uri===previous)return null;
    prefix.push(row.uri);previous=row.uri;
  }
  return prefix;
}
function queueJumpStatus(message){
  const node=$('queueJumpStatus');if(node){node.textContent=message;node.hidden=!message}
}
function queueJumpCurrent(job){
  return queueJump===job&&!job.cancelled&&queueOpen&&active==='spotify'&&!spotifyBrowserOpen&&!document.hidden&&!pcSelected&&!overlay&&!themedSelectOpen&&live.state.connected&&!live.state.error&&!live.state.inactive&&live.state.deviceId===job.device&&performance.now()<job.deadline;
}
async function jumpSpotifyQueue(prefix,current,title){
  if(queueJump||live.pending||!queueOpen||!live.state.controllable||live.state.uri!==current||live.state.disallows?.skipping_next||!prefix?.length)return;
  const job={device:live.state.deviceId,deadline:performance.now()+60000,cancelled:false};
  queueJump=job;resetQueue();
  for(const b of $('queueList')?.querySelectorAll('button')||[])b.disabled=true;
  let expected=current,completed=0,message='';
  try{
    for(const next of prefix){
      if(!queueJumpCurrent(job)||live.pending||live.state.uri!==expected)throw Error('Playback changed or jump stopped.');
      queueJumpStatus('Skipping to '+title+' · '+(completed+1)+'/'+prefix.length);
      const result=await live.command('queue_next',next);
      if(result?.ok!==true)throw Error(live.message||'Spotify did not confirm the skip.');
      let confirmed=false;
      for(const delay of [300,500,800,1200,1700]){
        await new Promise(resolve=>setTimeout(resolve,delay));
        if(!queueJumpCurrent(job))throw Error('Queue jump stopped.');
        await live.refresh(true,true);
        if(!queueJumpCurrent(job))throw Error('Queue jump stopped.');
        if(live.state.uri===next){confirmed=true;break}
        if(live.state.uri!==expected)throw Error('Playback changed. Queue jump stopped.');
      }
      if(!confirmed)throw Error('Spotify has not confirmed the next song. Queue jump stopped.');
      expected=next;completed++;
    }
    message='Selected song reached.';
  }catch(e){message=e.message||'Queue jump stopped.'}
  finally{
    if(queueJump===job)queueJump=null;
    if(queueOpen&&active==='spotify'&&!document.hidden&&!pcSelected){
      queueJumpStatus(message);resetQueue();syncQueue(live.state);
    }
  }
}
function queueIdentity(s,pc=false){
 return !pc&&s?.connected&&!s.error&&!s.inactive&&s.deviceId?JSON.stringify([s.deviceId,s.trackKey||s.uri||null]):null;
}
function resetQueue(){
 queueGeneration++;if(queueAbort)queueAbort.abort();queueAbort=null;clearTimeout(queueTimer);queueTimer=null;queueKey=null;queueSignature=null;
}
function queueMessage(message){
 const list=$('queueList');if(!list)return;list.replaceChildren();
 const p=document.createElement('p');p.className='queue-message';p.textContent=message;list.append(p);
}
function renderQueue(data){
 const list=$('queueList');if(!list)return;
 const rows=Array.isArray(data.queue)?data.queue.slice(0,30):[],current=data.current;
 const signature=JSON.stringify([current,rows]);if(signature===queueSignature)return;
 queueSignature=signature;
 const scroll=list.scrollTop,fragment=document.createDocumentFragment();
 const heading=label=>{const h=document.createElement('h3');h.textContent=label;fragment.append(h)};
 const row=(track,playing,index=-1)=>{if(!track||typeof track.title!=='string')return;
   const prefix=playing?null:queuePrefix(rows,index,current?.uri);
   const item=document.createElement(prefix?'button':'div');item.className='queue-row';if(playing)item.dataset.current='true';
   if(prefix){
     item.type='button';item.dataset.queueJump='true';item.disabled=!!queueJump||live.pending||!live.state.controllable||live.state.uri!==current.uri||!!live.state.disallows?.skipping_next;
     item.setAttribute('aria-label','Skip to '+track.title);
     item.addEventListener('click',()=>jumpSpotifyQueue(prefix,current.uri,track.title));
   }
   const art=document.createElement('span');art.className='queue-art';art.innerHTML=icon('spotify');
   const url=window.EchoAlbumPalette.approvedUrl(track.art);
   if(url){const img=document.createElement('img');img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.onerror=()=>{art.innerHTML=icon('spotify')};img.src=url;art.replaceChildren(img)}
   const copy=document.createElement('div'),title=document.createElement('strong'),artist=document.createElement('small');title.textContent=track.title;artist.textContent=typeof track.artist==='string'?track.artist:'';copy.append(title,artist);item.append(art,copy);fragment.append(item);
 };
 if(current){heading('Now playing');row(current,true)}
 heading('Next up');for(const [index,track] of rows.entries())row(track,false,index);
 if(!rows.length){const p=document.createElement('p');p.className='queue-message';p.textContent='No upcoming tracks.';fragment.append(p)}
 list.replaceChildren(fragment);list.scrollTop=scroll;
}
async function fetchQueue(key,generation){
 if(!queueOpen||document.hidden||active!=='spotify'||pcSelected||generation!==queueGeneration||key!==queueKey)return;
 const controller=new AbortController();queueAbort=controller;
 const timeout=setTimeout(()=>controller.abort(),10000);let delay=15000;
 try{
   const response=await fetch('/api/spotify/queue',{cache:'no-store',credentials:'same-origin',headers:{'X-Desk-Preview':'1'},signal:controller.signal});
   if(!response.ok){if(response.status===429)delay=60000;throw Error('Queue unavailable')}
   const data=await response.json();
   if(generation===queueGeneration&&key===queueKey)renderQueue(data);
 }catch{if(generation===queueGeneration){queueSignature=null;queueMessage('Queue temporarily unavailable.');delay=Math.max(delay,30000)}}
 finally{clearTimeout(timeout);if(queueAbort===controller)queueAbort=null;
   if(queueOpen&&!document.hidden&&active==='spotify'&&!pcSelected&&generation===queueGeneration&&key===queueKey)queueTimer=setTimeout(()=>fetchQueue(key,generation),delay)}
}
function syncQueue(s){
 const toggle=$('queueToggle');if(!toggle)return;
 toggle.disabled=!liveEnabled||pcSelected;
 if(!queueOpen)return;
 if(pcSelected){setQueueOpen(false);return}
 if(queueJump)return;
 for(const b of $('queueList')?.querySelectorAll('[data-queue-jump]')||[])b.disabled=live.pending||!s.controllable||!!s.disallows?.skipping_next;
 const key=queueIdentity(s,pcSelected);
 if(key===queueKey)return;
 resetQueue();queueKey=key;
 if(!key){queueMessage('Start Spotify playback to see the queue.');return}
 queueMessage('Loading queue…');fetchQueue(key,queueGeneration);
}
function setQueueOpen(open){
 if(queueJump)queueJump.cancelled=true;
 queueJumpStatus('');resetQueue();queueOpen=!!open&&liveEnabled&&!pcSelected;
 const workspace=$('spotifyWorkspace'),panel=$('queuePanel'),toggle=$('queueToggle');
 if(!workspace||!panel||!toggle){queueOpen=false;return}
 workspace.dataset.queue=String(queueOpen);panel.hidden=!queueOpen;queueHomeMarquees();toggle.setAttribute('aria-pressed',String(queueOpen));toggle.setAttribute('aria-expanded',String(queueOpen));
 if(queueOpen){queueMessage('Start Spotify playback to see the queue.');syncQueue(live.state)}else $('queueList')?.replaceChildren();
}
page.addEventListener('click',e=>{if(e.target.closest('#queueToggle'))setQueueOpen(!queueOpen);else if(e.target.closest('#queueClose')){setQueueOpen(false);$('queueToggle')?.focus()}});
// Transient Spotify subview. Closed player may probe only with opt-in Auto Lyrics.
let lyricsOpen=false,lyricsKey=null,lyricsLines=[],lyricsRows=[],lyricsIndex=-2,lyricsGeneration=0,lyricsAbort=null,lyricsRetry=null;
let autoLyricsReady=null,autoLyricsOwned=false,autoLyricsSuppressed=null;
function lyricLineAt(lines,ms){
  let lo=0,hi=lines.length;
  while(lo<hi){const mid=(lo+hi)>>1;if(lines[mid].ms<=ms)lo=mid+1;else hi=mid}
  return lo-1;
}
function resetLyrics(){
  lyricsGeneration++;if(lyricsAbort)lyricsAbort.abort();lyricsAbort=null;clearTimeout(lyricsRetry);lyricsRetry=null;
  lyricsKey=null;lyricsLines=[];lyricsRows=[];lyricsIndex=-2;autoLyricsReady=null;
  const list=$('lyricsList');if(list){list.replaceChildren();list.scrollTop=0;list.dataset.synced='false'}
}
function lyricsStatus(text){
  const list=$('lyricsList');if(!list)return;
  list.replaceChildren();list.scrollTop=0;list.dataset.synced='false';
  const el=document.createElement('p');el.className='lyrics-message';el.textContent=text;list.append(el);
}
function updateLyricsHighlight(){
  if(!lyricsOpen||document.hidden||active!=='spotify'||!lyricsLines.length||pcSelected)return;
  const i=lyricLineAt(lyricsLines,live.position()*1000);
  if(i===lyricsIndex)return;
  lyricsIndex=i;
  lyricsRows.forEach((row,n)=>{const state=n===i?'current':n<i?'past':'future';if(row.dataset.lyricState!==state)row.dataset.lyricState=state});
  const list=$('lyricsList'),row=lyricsRows[Math.max(0,i)];
  if(list&&row)list.scrollTop=Math.max(0,row.offsetTop-list.clientHeight*.42+row.offsetHeight*.5);
}
function usableLyricsRows(data){
  if(!data||!['synced','plain'].includes(data.status)||!Array.isArray(data.lines))return [];
  return data.lines.slice(0,500).filter(row=>row&&typeof row.text==='string'&&row.text.trim()&&(data.status!=='synced'||Number.isFinite(row.ms)));
}
function autoLyricsEligible({enabled,visible,browser,blocked,playing,pending,key,suppressed}){
  return enabled&&visible&&!browser&&!blocked&&playing&&!pending&&!!key&&key!==suppressed;
}
function lyricsTrackKey(s){return liveEnabled&&!pcSelected&&s?.connected&&!s.error&&!s.inactive&&s.uri&&s.trackKey?s.trackKey:null}
function canAutoLyrics(s,key){
  return autoLyricsEligible({enabled:prefs.spotifyAutoLyrics==='on',visible:active==='spotify'&&!document.hidden&&!!$('spotifyLayout'),browser:spotifyBrowserOpen,blocked:!!(overlay||themedSelectOpen||queueOpen||playlistPanel),playing:!!s?.playing,pending:!!(live.pending||live.pendingTrack),key,suppressed:autoLyricsSuppressed});
}
function showLyrics(data){
  const list=$('lyricsList');if(!list)return;
  const messages={missing:'Lyrics are not available for this track.',instrumental:'This track is instrumental.',error:'Lyrics temporarily unavailable. Try reopening Lyrics.',unavailable:'Lyrics are not available for this playback.'};
  if(!['synced','plain'].includes(data.status)){lyricsStatus(messages[data.status]||messages.error);return}
  list.replaceChildren();list.scrollTop=0;
  const synced=data.status==='synced';
  list.dataset.synced=String(synced);
  const rows=usableLyricsRows(data);
  if(!rows.length){lyricsStatus(messages.missing);return}
  const fragment=document.createDocumentFragment();
  lyricsRows=rows.map(row=>{const el=document.createElement('p');el.className='lyrics-line';el.textContent=row.text;fragment.append(el);return el});
  list.append(fragment);lyricsLines=synced?rows:[];lyricsIndex=-2;
  if(synced)updateLyricsHighlight();
}
async function requestLyrics(key,generation,attempt=0,automatic=false){
  if(generation!==lyricsGeneration||document.hidden||active!=='spotify'||spotifyBrowserOpen)return;
  if(automatic?lyricsOpen||prefs.spotifyAutoLyrics!=='on'||lyricsTrackKey(live.state)!==key:!lyricsOpen)return;
  const controller=new AbortController();lyricsAbort=controller;
  const timeout=setTimeout(()=>controller.abort(),8000);
  try{
    const response=await fetch('/api/spotify/lyrics',{cache:'no-store',credentials:'same-origin',headers:{'X-Desk-Preview':'1'},signal:controller.signal});
    if(!response.ok)throw Error();
    const data=await response.json();
    if(generation!==lyricsGeneration||key!==lyricsKey)return;
    if(data.status==='pending'||data.trackKey!==key){
      if(attempt<14)lyricsRetry=setTimeout(()=>requestLyrics(key,generation,attempt+1,automatic),1000);
      else if(!automatic)lyricsStatus('Lyrics unavailable. Try reopening Lyrics.');
    }else if(automatic){
      if(usableLyricsRows(data).length&&lyricsTrackKey(live.state)===key){autoLyricsReady=data;syncLyricsView(live.state)}
    }else showLyrics(data);
  }catch{if(!automatic&&generation===lyricsGeneration)lyricsStatus('Lyrics temporarily unavailable. Try reopening Lyrics.')}
  finally{clearTimeout(timeout);if(lyricsAbort===controller)lyricsAbort=null}
}
function syncLyricsView(s){
  if(document.hidden||active!=='spotify'||spotifyBrowserOpen)return;
  const key=lyricsTrackKey(s);
  if(key&&autoLyricsSuppressed&&key!==autoLyricsSuppressed)autoLyricsSuppressed=null;
  // Only the automatically opened view is automatically dismissed on a new/unavailable track.
  if(lyricsOpen&&autoLyricsOwned&&(prefs.spotifyAutoLyrics!=='on'||!key||key!==lyricsKey))setLyricsOpen(false);
  if(!lyricsOpen){
    if(lyricsKey&&(key!==lyricsKey||prefs.spotifyAutoLyrics!=='on'))resetLyrics();
    if(!canAutoLyrics(s,key))return;
    if(autoLyricsReady&&lyricsKey===key){setLyricsOpen(true,autoLyricsReady);return}
    if(key!==lyricsKey){resetLyrics();lyricsKey=key;requestLyrics(key,lyricsGeneration,0,true)}
    return;
  }
  homeText('lyricsTitle',s?.title||'No music playing');homeText('lyricsArtist',s?.artist||'');
  if(!key){if(lyricsKey!==null||!$('lyricsList')?.firstChild){resetLyrics();lyricsStatus(pcSelected?'Lyrics are available in Wi-Fi and Echo modes.':!liveEnabled?'Connect Spotify to see lyrics.':'Start a Spotify track to see lyrics.')}return}
  if(key===lyricsKey)return;
  resetLyrics();lyricsKey=key;lyricsStatus('Finding lyrics…');requestLyrics(key,lyricsGeneration);
}
// Move the existing artwork node, preserving its image and palette callbacks.
function placeLyricsArtwork(layout,panel,album,open){
  if(open)panel.querySelector('.lyrics-footer').prepend(album);
  else layout.prepend(album);
}
function setLyricsOpen(open,automaticData=null){
  if(open)setQueueOpen(false);
  resetLyrics();lyricsOpen=!!open;autoLyricsOwned=!!(open&&automaticData);
  const layout=$('spotifyLayout'),button=$('lyricsToggle'),panel=$('lyricsPanel');
  if(!layout||!button||!panel){lyricsOpen=false;autoLyricsOwned=false;return}
  placeLyricsArtwork(layout,panel,$('album'),lyricsOpen);
  layout.dataset.lyrics=String(lyricsOpen);panel.hidden=!lyricsOpen;
  button.textContent=lyricsOpen?'Player':'Lyrics';button.setAttribute('aria-pressed',String(lyricsOpen));
  if(lyricsOpen){if(autoLyricsOwned){lyricsKey=lyricsTrackKey(live.state);homeText('lyricsTitle',live.state.title||'No music playing');homeText('lyricsArtist',live.state.artist||'');showLyrics(automaticData)}else syncLyricsView(pcSelected?pcState:liveEnabled?live.state:null)}
  else updateLiveProgress();
  queueHomeMarquees();
}
page.addEventListener('click',e=>{if(e.target.closest('#lyricsToggle')){if(lyricsOpen)autoLyricsSuppressed=lyricsTrackKey(live.state);setLyricsOpen(!lyricsOpen)}});

/* Stage 3: lightweight Spotify browsing shell. The full player stays mounted
   for existing state/palette updates, but its workspace is hidden while browsing. */
const spotifyBrowserTabs=['home','search','library'];
const spotifyBrowserLabels={home:'Home',search:'Search',library:'Library'};
const spotifyBrowseIcons={home:icons.home,search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',library:'<path d="M4 4v16M9 4v16M14 4l5 16"/>'};
let spotifyBrowserOpen=false,spotifyBrowserTab='home',spotifyBrowserCompact=false,spotifyMiniTimer=null,spotifyMiniGesture=null;
function spotifyMiniDelay(value){return ['5','10','20','30','60'].includes(value)?Number(value)*1000:0}
function spotifyMiniSwipe(dx,dy){return dy < -38&&Math.abs(dy)>Math.abs(dx)*1.4}
function spotifyBrowserIcon(id){return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+spotifyBrowseIcons[id]+'</svg>'}
function closeSpotifyBrowser(restore=true){
  stopSpotifyHome();stopSpotifySearch();endSpotifySearchEditing();clearSpotifyCatalogue();
  clearTimeout(spotifyMiniTimer);spotifyMiniTimer=null;spotifyMiniGesture=null;
  spotifyBrowserOpen=false;delete screen.dataset.spotifyBrowser;
  $('spotifyBrowser')?.remove();
  const workspace=$('spotifyWorkspace'),button=$('spotifyBrowserToggle'),lyrics=$('lyricsToggle');
  if(workspace)workspace.hidden=false;
  if(lyrics)lyrics.hidden=false;
  if(button){button.textContent='SPOTIFY';button.setAttribute('aria-label','Browse Spotify');button.setAttribute('aria-expanded','false');if(restore)button.focus({preventScroll:true})}
  if(restore){observeHomeMarquees();syncLiveProgressTimer()}
}
// Spotify Home is created only while its tab is open. Pins stay local to this display.
const spotifyPinKey='echo-spotify-home-pins-v1';
let spotifyHomeGeneration=0,spotifyHomeAbort=null,spotifyHomeBusy=false;
let spotifyPins=[];
function normaliseSpotifyHomeTrack(row){
  if(!row||typeof row.uri!=='string'||!/^spotify:track:[A-Za-z0-9]{22}$/.test(row.uri)||typeof row.title!=='string'||!row.title.trim())return null;
  return {uri:row.uri,title:row.title.slice(0,240),artist:typeof row.artist==='string'?row.artist.slice(0,240):'',art:window.EchoAlbumPalette.approvedUrl(row.art)};
}
function normaliseSpotifyPins(rows){
  if(!Array.isArray(rows))return [];
  const seen=new Set(),out=[];
  for(const raw of rows.slice(0,24)){const row=normaliseSpotifyHomeTrack(raw);if(row&&!seen.has(row.uri)){seen.add(row.uri);out.push(row)}if(out.length===12)break}
  return out;
}
try{spotifyPins=normaliseSpotifyPins(JSON.parse(localStorage.getItem(spotifyPinKey)||'[]'))}catch{}
function stopSpotifyHome(){
  spotifyHomeGeneration++;spotifyHomeAbort?.abort();spotifyHomeAbort=null;
}
function spotifyHomeCurrent(g){
  return g===spotifyHomeGeneration&&spotifyBrowserOpen&&spotifyBrowserTab==='home'&&!document.hidden&&!!$('spotifyHomeRows');
}
function spotifyHomeCanPlay(s,pc,pending){
  return !pc&&!pending&&!!s?.connected&&!s.error&&!s.inactive&&!!s.controllable&&typeof s.deviceId==='string'&&s.deviceId.length>0;
}
function syncSpotifyHomeControls(){
  const root=$('spotifyHomeRows');if(!root)return;
  const can=liveEnabled&&spotifyHomeCanPlay(live.state,pcSelected,live.pending||spotifyHomeBusy);
  for(const button of root.querySelectorAll('[data-home-track-play]'))button.disabled=!can;
  const state=$('spotifyHomeDevice');
  if(state)state.textContent=can?'Playing on: '+(live.state.device||'Spotify Connect'):pcSelected?'Switch to Wi-Fi or Echo to play tracks.':spotifyHomeBusy||live.pending?'Spotify is updating…':'Select an active Spotify Connect device to play.';
}
function spotifyHomeSection(id,title){
  const section=document.createElement('section');section.className='spotify-home-section';
  const heading=document.createElement('h2');heading.textContent=title;
  const rows=document.createElement('div');rows.id=id;rows.className='spotify-home-track-list';
  section.append(heading,rows);return section;
}
function spotifyHomeMessage(node,text){
  const p=document.createElement('p');p.className='spotify-home-message';p.textContent=text;node.replaceChildren(p);
}
function renderSpotifyHomeRows(node,rows,empty){
  if(!node)return;
  if(node.id==='spotifyHomePinned')node.parentElement.hidden=rows.length===0;
  node.replaceChildren();
  if(!rows.length){if(node.id!=='spotifyHomePinned')spotifyHomeMessage(node,empty);return}
  for(const row of rows){
    const card=document.createElement('div');card.className='spotify-home-track';
    const play=document.createElement('button');play.type='button';play.dataset.homeTrackPlay=row.uri;play.className='spotify-home-play';play.setAttribute('aria-label','Play '+row.title);
    const art=document.createElement('span');art.className='spotify-home-art';art.innerHTML=icon('spotify');
    if(row.art){const img=document.createElement('img');img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.onerror=()=>{if(art.isConnected)art.innerHTML=icon('spotify')};img.src=row.art;art.replaceChildren(img)}
    const meta=document.createElement('span');meta.className='spotify-home-meta';
    const title=document.createElement('strong'),artist=document.createElement('small');title.textContent=row.title;artist.textContent=row.artist;meta.append(title,artist);play.append(art,meta);
    const pin=document.createElement('button');pin.type='button';pin.className='spotify-home-pin';pin.dataset.homeTrackPin=row.uri;
    const updatePin=()=>{const on=spotifyPins.some(p=>p.uri===row.uri);pin.textContent=on?'★':'☆';pin.setAttribute('aria-pressed',String(on));pin.setAttribute('aria-label',(on?'Unpin ':'Pin ')+row.title)};
    updatePin();
    pin.addEventListener('click',()=>{
      const existing=spotifyPins.some(p=>p.uri===row.uri);
      if(!existing&&spotifyPins.length>=12){$('spotifyHomeStatus').textContent='Up to 12 pinned tracks. Unpin one first.';return}
      spotifyPins=existing?spotifyPins.filter(p=>p.uri!==row.uri):[...spotifyPins,row];
      try{localStorage.setItem(spotifyPinKey,JSON.stringify(spotifyPins))}catch{$('spotifyHomeStatus').textContent='Pins could not be saved on this display.'}
      renderSpotifyHomeRows($('spotifyHomePinned'),spotifyPins,'Pin a track using the star.');
      for(const b of $('spotifyHomeRows').querySelectorAll('[data-home-track-pin]')){
        const on=spotifyPins.some(p=>p.uri===b.dataset.homeTrackPin);b.textContent=on?'★':'☆';b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',on?'Unpin track':'Pin track');
      }
      syncSpotifyHomeControls();
    });
    play.addEventListener('click',async()=>{
      if(play.disabled||overlay||themedSelectOpen||document.hidden||!spotifyHomeCanPlay(live.state,pcSelected,live.pending||spotifyHomeBusy))return;
      const generation=spotifyHomeGeneration;spotifyHomeBusy=true;syncSpotifyHomeControls();
      $('spotifyHomeStatus').textContent='Starting track…';
      let result;try{result=await live.command('play_track',row.uri)}finally{spotifyHomeBusy=false;syncSpotifyHomeControls()}
      if(!spotifyHomeCurrent(generation))return;
      if(result?.ok===true)closeSpotifyBrowser();
      else $('spotifyHomeStatus').textContent=live.message||'Track could not be started. Check the playback device.';
    });
    card.append(play,pin);node.append(card);
  }
  syncSpotifyHomeControls();
}
async function loadSpotifyHome(){
  stopSpotifyHome();
  const generation=spotifyHomeGeneration,controller=new AbortController();spotifyHomeAbort=controller;
  for(const [source,id] of [['top','spotifyHomeTop'],['recent','spotifyHomeRecent']]){
    if(!spotifyHomeCurrent(generation))break;
    const node=$(id);spotifyHomeMessage(node,'Loading…');
    const timeout=setTimeout(()=>controller.abort(),14000);
    try{
      const r=await fetch('/api/spotify/home/'+source,{signal:controller.signal,cache:'no-store',credentials:'same-origin',headers:{'X-Desk-Preview':'1'}});
      if(!r.ok)throw Error('Spotify Home unavailable (HTTP '+r.status+').');
      const data=await r.json();if(!Array.isArray(data.items))throw Error('Invalid response');
      if(spotifyHomeCurrent(generation))renderSpotifyHomeRows(node,normaliseSpotifyPins(data.items),'No tracks available yet.');
    }catch(e){if(spotifyHomeCurrent(generation))spotifyHomeMessage(node,controller.signal.aborted?'Request timed out. Use Refresh.':'Unable to load. Use Refresh.')}
    finally{clearTimeout(timeout)}
    if(controller.signal.aborted)break;
  }
  if(spotifyHomeCurrent(generation)&&controller.signal.aborted){const recent=$('spotifyHomeRecent');if(recent?.textContent==='Waiting…')spotifyHomeMessage(recent,'Use Refresh to load recently played.')}
  if(spotifyHomeAbort===controller)spotifyHomeAbort=null;
}
function openSpotifyHome(body){
  if(!liveEnabled){body.querySelector('p').textContent='Connect Spotify to load your music.';return}
  body.replaceChildren();
  const head=document.createElement('div');head.className='spotify-home-heading';
  const title=document.createElement('h1');title.textContent='Spotify Home';
  const refresh=document.createElement('button');refresh.type='button';refresh.textContent='Refresh';refresh.addEventListener('click',()=>loadSpotifyHome());
  head.append(title,refresh);
  const device=document.createElement('p');device.id='spotifyHomeDevice';
  const status=document.createElement('p');status.id='spotifyHomeStatus';status.setAttribute('role','status');
  const root=document.createElement('div');root.id='spotifyHomeRows';
  root.append(spotifyHomeSection('spotifyHomePinned','Pinned'),spotifyHomeSection('spotifyHomeTop','Your favourites'),spotifyHomeSection('spotifyHomeRecent','Recently played'));
  body.append(head,device,status,root);
  renderSpotifyHomeRows($('spotifyHomePinned'),spotifyPins,'Pin a track using the star.');
  spotifyHomeMessage($('spotifyHomeRecent'),'Waiting…');syncSpotifyHomeControls();loadSpotifyHome();
}
document.addEventListener('visibilitychange',()=>{
  if(!spotifyBrowserOpen||spotifyBrowserTab!=='home')return;
  if(document.hidden)stopSpotifyHome();else if($('spotifyHomeRows'))loadSpotifyHome();
});
// Search: a single submitted query, local category filters and bounded results.
const spotifySearchKinds={all:'All',track:'Songs',artist:'Artists',album:'Albums',playlist:'Playlists'};
let spotifySearchGeneration=0,spotifySearchAbort=null,spotifySearchRows=null,spotifySearchFilter='all',spotifySearchBusy=false,spotifySearchDeviceEpoch=0;
function stopSpotifySearch(){
  spotifySearchGeneration++;spotifySearchAbort?.abort();spotifySearchAbort=null;
  spotifySearchRows=null;
}
function spotifySearchCurrent(g){
  return g===spotifySearchGeneration&&spotifyBrowserOpen&&spotifyBrowserTab==='search'&&!document.hidden&&!!$('spotifySearchResults');
}
function spotifySearchQuery(value){return typeof value==='string'?value.trim().slice(0,100):''}
let spotifyKeyboardShift=false,spotifyKeyboardSymbols=false;
function spotifyKeyboardEdit(value,start,end,key){
  const a=Math.max(0,Math.min(value.length,start??value.length)),b=Math.max(a,Math.min(value.length,end??a));
  if(key==='backspace'){
    const previous=a===b?Array.from(value.slice(0,a)).pop()||'':'';
    const at=a-previous.length;return {value:value.slice(0,at)+value.slice(b),caret:at};
  }
  if(key==='left'||key==='right'){
    const at=key==='left'?Math.max(0,a-1):Math.min(value.length,b+1);return {value,caret:at};
  }
  if(typeof key!=='string'||!key||value.length-(b-a)+key.length>100)return {value,caret:b};
  return {value:value.slice(0,a)+key+value.slice(b),caret:a+key.length};
}
function applySpotifyKeyboardKey(key){
  const field=$('spotifySearchInput');if(!field||screen.dataset.searchEditing!=='true')return;
  const edit=spotifyKeyboardEdit(field.value,field.selectionStart,field.selectionEnd,key);
  field.value=edit.value;field.setSelectionRange(edit.caret,edit.caret);
}
function renderSpotifyKeyboard(){
  const host=$('spotifySearchKeyboard');if(!host)return;
  host.replaceChildren();
  const rows=spotifyKeyboardSymbols?['1234567890','@#$%&*-+()','!?.,:;_/']:['qwertyuiop','asdfghjkl','zxcvbnm'];
  const button=(label,key,action)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.searchKey=key;b.setAttribute('aria-label',({backspace:'Backspace',shift:'Shift',symbols:'Toggle symbols',space:'Space',submit:'Search',hide:'Hide keyboard',left:'Move cursor left',right:'Move cursor right'})[key]||label);b.addEventListener('click',action);return b};
  for(const [index,letters] of rows.entries()){
    const row=document.createElement('div');row.className='spotify-search-key-row';
    if(index===2){const shift=button('⇧','shift',()=>{spotifyKeyboardShift=!spotifyKeyboardShift;renderSpotifyKeyboard()});shift.setAttribute('aria-pressed',String(spotifyKeyboardShift));shift.disabled=spotifyKeyboardSymbols;row.append(shift)}
    for(const ch of letters){const char=spotifyKeyboardShift&&!spotifyKeyboardSymbols?ch.toUpperCase():ch;row.append(button(char,char,()=>{applySpotifyKeyboardKey(char);if(spotifyKeyboardShift&&!spotifyKeyboardSymbols){spotifyKeyboardShift=false;renderSpotifyKeyboard()}}))}
    if(index===2)row.append(button('⌫','backspace',()=>applySpotifyKeyboardKey('backspace')));
    host.append(row);
  }
  const special=document.createElement('div');special.className='spotify-search-key-row spotify-search-special';
  special.append(button(spotifyKeyboardSymbols?'ABC':'?123','symbols',()=>{spotifyKeyboardSymbols=!spotifyKeyboardSymbols;spotifyKeyboardShift=false;renderSpotifyKeyboard()}),button('‹','left',()=>applySpotifyKeyboardKey('left')),button('Space','space',()=>applySpotifyKeyboardKey(' ')),button('›','right',()=>applySpotifyKeyboardKey('right')),button('Hide','hide',endSpotifySearchEditing),button('Search','submit',submitSpotifySearch));host.append(special);
}
function resizeSpotifySearchEditing(){
  // The custom keyboard is part of the WebView; no Android IME resize is needed.
}
function beginSpotifySearchEditing(){
  if(!spotifyBrowserOpen||spotifyBrowserTab!=='search'||overlay||themedSelectOpen)return;
  screen.dataset.searchEditing='true';
  let host=$('spotifySearchKeyboard');
  if(!host){host=document.createElement('div');host.id='spotifySearchKeyboard';host.className='spotify-search-keyboard';host.setAttribute('aria-label','Search keyboard');host.addEventListener('pointerdown',e=>e.preventDefault());$('spotifyBrowser').append(host);spotifyKeyboardShift=false;spotifyKeyboardSymbols=false;renderSpotifyKeyboard()}
  const body=$('spotifyBrowserContent');if(body)body.scrollTop=0;syncLiveProgressTimer();
}
function endSpotifySearchEditing(){
  const field=$('spotifySearchInput');if(field&&document.activeElement===field)field.blur();
  const wasEditing=screen.dataset.searchEditing==='true';delete screen.dataset.searchEditing;screen.style.removeProperty('--search-visible-height');$('spotifySearchKeyboard')?.remove();if(wasEditing)syncLiveProgressTimer();
}
screen.addEventListener('pointerdown',e=>{
  if(screen.dataset.searchEditing==='true'&&!e.target.closest('#spotifySearchForm,#spotifySearchKeyboard'))endSpotifySearchEditing();
},true);
function spotifySearchPlayMode(s,pc,pending){
  if(pc)return 'pc';
  if(pending)return 'busy';
  if(!s?.connected||s.error)return 'unavailable';
  return spotifyHomeCanPlay(s,false,false)?'direct':'choose';
}
async function spotifySearchPlay(row,selected=null){
  if(document.hidden||overlay||themedSelectOpen||!$('spotifySearchResults'))return;
  const mode=spotifySearchPlayMode(live.state,pcSelected,live.pending||spotifySearchBusy||spotifyHomeBusy);
  if(!liveEnabled||!['direct','choose'].includes(mode))return;
  if(!selected&&mode==='choose'){openSpotifySearchDevices(row);return}
  const root=$('spotifySearchResults'),generation=spotifySearchGeneration;spotifySearchBusy=true;syncSpotifySearchControls();
  $('spotifySearchStatus').textContent=row.collection?'Starting collection…':'Starting song…';
  let result;
  try{
    if(row.collection)result=await live.command(selected?'play_collection_selected':'play_collection',row.collection,selected);
    else result=await live.command(selected?'play_track_selected':'play_track',row.uri,selected);
  }finally{spotifySearchBusy=false;syncSpotifySearchControls()}
  if(!spotifyCataloguePlayCurrent(root,generation))return;
  if(result?.ok===true){closeSpotifyBrowser();return}
  $('spotifySearchStatus').textContent=live.message||'Could not start song. Choose a playback device.';
  $('spotifySearchChoose').hidden=false;
  $('spotifySearchChoose').onclick=()=>openSpotifySearchDevices(row);
}
function openSpotifySearchDevices(row=null){
  if(!liveEnabled||pcSelected||live.pending||spotifySearchBusy||!live.state.connected||live.state.error)return;
  endSpotifySearchEditing();
  if(!row){openOverlay('devices','all');return}
  const root=$('spotifySearchResults'),generation=spotifySearchGeneration,epoch=++spotifySearchDeviceEpoch;
  const host=$('devices');host.replaceChildren();++deviceRequest;
  openOverlay('devices','search-play');
  const valid=()=>spotifyCataloguePlayCurrent(root,generation)&&epoch===spotifySearchDeviceEpoch&&overlay==='devices'&&host.contains(note);
  const header=document.createElement('header');header.textContent='Play on…';
  const close=document.createElement('button');close.dataset.close='';close.setAttribute('aria-label','Close playback devices');close.textContent='×';header.append(close);host.append(header);
  const note=document.createElement('p');note.className='device-note';note.textContent='Finding available Spotify devices…';host.append(note);close.focus();
  live.devices().then(list=>{
    if(!valid())return;
    const rows=Array.isArray(list)?list.filter(d=>normaliseEchoDevice(d.id)&&!d.restricted):[];
    note.textContent=rows.length?'Choose where to play '+row.title+'.':'No available devices. Open Spotify on the intended device and try again.';
    for(const d of rows){
      const b=document.createElement('button');b.type='button';b.className='device-option';b.textContent=(d.name||'Spotify device')+(d.id===prefs.echoDeviceId?' · Echo Show':'');
      b.addEventListener('click',()=>{if(!valid())return;closeOverlay(false);spotifySearchPlay(row,d.id)});host.append(b);
    }
  }).catch(()=>{if(valid())note.textContent='Could not load Spotify devices. Try again.'});
}
function syncSpotifySearchControls(){
  const root=$('spotifySearchResults');if(!root)return;
  const mode=liveEnabled?spotifySearchPlayMode(live.state,pcSelected,live.pending||spotifySearchBusy||spotifyHomeBusy):'unavailable';
  for(const b of root.querySelectorAll('[data-search-play]')){
    b.disabled=b.dataset.empty==='true'||!['direct','choose'].includes(mode);
    b.title=mode==='choose'?'Choose a playback device':mode==='pc'?'Switch to Wi-Fi or Echo':mode==='unavailable'?'Spotify unavailable':'Play song';
  }
  const status=$('spotifySearchDevice');if(status)status.textContent=mode==='direct'?'Playback: '+(live.state.device||'Spotify Connect'):mode==='pc'?'Switch to Wi-Fi or Echo to play songs.':mode==='busy'?'Spotify is updating…':mode==='choose'?'Tap a song to choose a playback device.':'Spotify connection unavailable.';
  const choose=$('spotifySearchChoose');if(choose){choose.disabled=!['direct','choose'].includes(mode);}
}
function renderSpotifySearchResults(){
  const root=$('spotifySearchResults');if(!root||!spotifySearchRows)return;
  root.replaceChildren();let total=0;
  for(const kind of Object.keys(spotifySearchKinds).slice(1)){
    if(spotifySearchFilter!=='all'&&spotifySearchFilter!==kind)continue;
    const rows=spotifySearchRows[kind]||[];if(!rows.length)continue;
    const section=document.createElement('section');section.className='spotify-home-section';
    const heading=document.createElement('h2');heading.textContent=spotifySearchKinds[kind];section.append(heading);
    const list=document.createElement('div');list.className='spotify-home-track-list spotify-search-list';
    for(const row of rows.slice(0,10)){
      if(!row||typeof row.title!=='string'||typeof row.uri!=='string'||row.kind!==kind||!new RegExp('^spotify:'+kind+':[A-Za-z0-9]{22}$').test(row.uri))continue;
      const card=document.createElement('button');card.type='button';card.className='spotify-search-result';
      if(kind==='track'){card.type='button';card.dataset.searchPlay=row.uri;card.setAttribute('aria-label','Play '+row.title)}
      const art=document.createElement('span');art.className='spotify-home-art';art.innerHTML=icon('spotify');
      const url=window.EchoAlbumPalette.approvedUrl(row.art);
      if(url){const img=document.createElement('img');img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.onerror=()=>{if(art.isConnected)art.innerHTML=icon('spotify')};img.src=url;art.replaceChildren(img)}
      const meta=document.createElement('span');meta.className='spotify-home-meta';
      const title=document.createElement('strong'),sub=document.createElement('small');title.textContent=row.title;sub.textContent=(typeof row.artist==='string'&&row.artist)||({artist:'Artist',album:'Album',playlist:'Playlist',track:'Song'})[kind];meta.append(title,sub);card.append(art,meta);
      if(kind==='track')card.addEventListener('click',()=>spotifySearchPlay(row));
      else {card.setAttribute('aria-label','Open '+row.title);card.addEventListener('click',()=>openSpotifyDetail(row))}
      list.append(card);total++;
    }
    if(list.children.length){section.append(list);root.append(section)}
  }
  if(!total)spotifyHomeMessage(root,'No matching results.');
  $('spotifySearchStatus').textContent=total+' result'+(total===1?'':'s')+(spotifySearchFilter==='all'?' · select a category to filter':'');
  syncSpotifySearchControls();
}
async function submitSpotifySearch(){
  const field=$('spotifySearchInput'),status=$('spotifySearchStatus'),root=$('spotifySearchResults');
  if(!field||!root||document.hidden||overlay||themedSelectOpen)return;
  const q=spotifySearchQuery(field.value);
  endSpotifySearchEditing();
  if(!q){status.textContent='Enter a search term.';return}
  if(!liveEnabled){status.textContent='Connect Spotify to search.';return}
  stopSpotifySearch();const generation=spotifySearchGeneration,controller=new AbortController();spotifySearchAbort=controller;
  $('spotifySearchChoose').hidden=true;$('spotifySearchChoose').onclick=null;status.textContent='Searching…';root.replaceChildren();
  const timeout=setTimeout(()=>controller.abort(),14000);
  try{
    const r=await fetch('/api/spotify/search?'+new URLSearchParams({q}),{signal:controller.signal,cache:'no-store',credentials:'same-origin',headers:{'X-Desk-Preview':'1'}});
    if(!r.ok)throw Error(r.status===429?'Spotify is rate limiting requests. Try again later.':'Search unavailable (HTTP '+r.status+').');
    const data=await r.json();if(!data.results||typeof data.results!=='object')throw Error('Invalid search response.');
    if(!spotifySearchCurrent(generation))return;
    spotifySearchRows=Object.fromEntries(Object.keys(spotifySearchKinds).slice(1).map(k=>[k,Array.isArray(data.results[k])?data.results[k].slice(0,10):[]]));
    renderSpotifySearchResults();
  }catch(e){if(spotifySearchCurrent(generation))status.textContent=controller.signal.aborted?'Search timed out. Try again.':e.message||'Search failed.'}
  finally{clearTimeout(timeout);if(spotifySearchAbort===controller)spotifySearchAbort=null}
}
function openSpotifySearch(body){
  spotifySearchRows=null;spotifySearchFilter='all';
  body.innerHTML='<div class="spotify-search-heading"><h1>Search</h1></div><form id="spotifySearchForm" class="spotify-search-form"><input id="spotifySearchInput" type="text" inputmode="none" readonly enterkeyhint="search" maxlength="100" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="Search Spotify" placeholder="What do you want to listen to?"><button id="spotifySearchClear" type="button" aria-label="Clear search">×</button><button type="submit">Search</button></form><div id="spotifySearchFilters" class="spotify-search-filters" aria-label="Search categories"></div><p id="spotifySearchDevice"></p><button id="spotifySearchChoose" type="button" hidden>Choose playback device</button><p id="spotifySearchStatus" role="status">Search for songs, artists, albums or playlists.</p><div id="spotifySearchResults"></div>';
  const field=$('spotifySearchInput'),filters=$('spotifySearchFilters');
  for(const [kind,label] of Object.entries(spotifySearchKinds)){
    const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-pressed',String(kind==='all'));
    b.addEventListener('click',()=>{spotifySearchFilter=kind;for(const other of filters.children)other.setAttribute('aria-pressed',String(other===b));renderSpotifySearchResults()});filters.append(b);
  }
  $('spotifySearchForm').addEventListener('pointerdown',e=>{if(e.target.closest('button')&&document.activeElement===field)e.preventDefault()});
  $('spotifySearchForm').addEventListener('submit',e=>{e.preventDefault();submitSpotifySearch()});
  field.addEventListener('focus',beginSpotifySearchEditing);
  field.addEventListener('click',beginSpotifySearchEditing);
  field.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();endSpotifySearchEditing();return}
    if(e.key==='Enter'){e.preventDefault();submitSpotifySearch();return}
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='Backspace'||e.key.length===1){e.preventDefault();beginSpotifySearchEditing();applySpotifyKeyboardKey(e.key==='Backspace'?'backspace':e.key)}
  });
  $('spotifySearchClear').addEventListener('click',()=>{stopSpotifySearch();field.value='';$('spotifySearchResults').replaceChildren();$('spotifySearchStatus').textContent='Enter a search term.';$('spotifySearchChoose').hidden=true;$('spotifySearchChoose').onclick=null;field.focus();beginSpotifySearchEditing()});
  syncSpotifySearchControls();
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&spotifyBrowserOpen&&spotifyBrowserTab==='search')endSpotifySearchEditing();
  if(document.hidden&&spotifyBrowserOpen&&spotifyBrowserTab==='search'&&spotifySearchAbort){
    stopSpotifySearch();if($('spotifySearchStatus'))$('spotifySearchStatus').textContent='Search interrupted. Submit again.';
  }
});
// Stage 6: one catalogue page at a time, with bounded detached parent views.
const spotifyLibraryKinds={liked:'Liked Songs',album:'Albums',playlist:'Playlists',artist:'Artists'};
let spotifyCatalogueEpoch=0,spotifyCatalogueAbort=null,spotifyCatalogueView=null,spotifyCatalogueStack=[];
function spotifyCataloguePlayCurrent(root,generation){
  return !!root&&root===$('spotifySearchResults')&&root.isConnected&&generation===spotifySearchGeneration&&spotifyBrowserOpen&&!document.hidden&&['search','library'].includes(spotifyBrowserTab);
}
function abortSpotifyCatalogue(){
  spotifyCatalogueEpoch++;spotifyCatalogueAbort?.abort();spotifyCatalogueAbort=null;
}
function clearSpotifyCatalogue(){
  abortSpotifyCatalogue();spotifyCatalogueView=null;spotifyCatalogueStack=[];
}
function catalogueRow(raw){
  if(!raw||!['track','album','playlist','artist'].includes(raw.kind)||typeof raw.uri!=='string'||!new RegExp('^spotify:'+raw.kind+':[A-Za-z0-9]{22}$').test(raw.uri)||typeof raw.title!=='string'||!raw.title.trim())return null;
  return {kind:raw.kind,uri:raw.uri,title:raw.title.slice(0,240),artist:typeof raw.artist==='string'?raw.artist.slice(0,240):'',art:window.EchoAlbumPalette.approvedUrl(raw.art)};
}
function catalogueArt(url,large=false){
  const art=document.createElement('span');art.className=large?'spotify-detail-art':'spotify-home-art';art.innerHTML=icon('spotify');
  const safe=window.EchoAlbumPalette.approvedUrl(url);
  if(safe){const img=document.createElement('img');img.alt='';img.loading=large?'eager':'lazy';img.referrerPolicy='no-referrer';img.onerror=()=>{if(art.isConnected)art.innerHTML=icon('spotify')};img.src=safe;art.replaceChildren(img)}
  return art;
}
function catalogueButton(text,action){
  const b=document.createElement('button');b.type='button';b.textContent=text;b.addEventListener('click',action);return b;
}
function catalogueRowButton(row,fallbackArt=''){
  const b=document.createElement('button');b.type='button';b.className='spotify-catalogue-row';
  const meta=document.createElement('span');meta.className='spotify-home-meta';
  const title=document.createElement('strong'),sub=document.createElement('small');title.textContent=row.title;sub.textContent=row.artist||({track:'Song',album:'Album',artist:'Artist',playlist:'Playlist'})[row.kind];meta.append(title,sub);
  b.append(catalogueArt(row.art||fallbackArt),meta);
  if(row.kind==='track'){b.dataset.searchPlay=row.uri;b.setAttribute('aria-label','Play '+row.title);b.addEventListener('click',()=>spotifySearchPlay(row))}
  else {b.setAttribute('aria-label','Open '+row.title);b.addEventListener('click',()=>openSpotifyDetail(row))}
  return b;
}
function catalogueCollectionButtons(view){
  const actions=document.createElement('div');actions.className='spotify-detail-actions';
  for(const shuffle of [false,true]){
    const label=(shuffle?'Shuffle':'Play')+(view.kind==='liked'?' page':'');
    const b=catalogueButton(label,()=>{
      const collection=view.row?{context:view.row.uri,shuffle}:{uris:view.rows.filter(r=>r.kind==='track').map(r=>r.uri),shuffle};
      if(collection.uris&&!collection.uris.length)return;
      spotifySearchPlay({title:view.row?.title||'Liked Songs page',collection});
    });
    b.dataset.searchPlay='collection';b.dataset.empty=String(!view.row&&!view.rows.length);actions.append(b);
  }
  return actions;
}
const playlistPinKey='echo-spotify-playlist-pins-v1';
let playlistPins=[];
try{
  const data=JSON.parse(localStorage.getItem(playlistPinKey)||'[]');
  if(Array.isArray(data))playlistPins=data.slice(0,12).map(catalogueRow).filter(r=>r?.kind==='playlist');
}catch{}
function playlistPinned(row){return playlistPins.some(r=>r.uri===row.uri)}
function togglePlaylistPin(row,view){
  if(playlistPinned(row))playlistPins=playlistPins.filter(r=>r.uri!==row.uri);
  else{
    if(playlistPins.length>=12){$('spotifySearchStatus').textContent='Up to 12 pinned playlists. Unpin one first.';return}
    playlistPins=[...playlistPins,row];
  }
  try{localStorage.setItem(playlistPinKey,JSON.stringify(playlistPins))}catch{$('spotifySearchStatus').textContent='Could not persist playlist pins.'}
  if(spotifyCatalogueView===view)renderPlaylistPins(view);
}
function playlistLibraryRow(row,view){
  const line=document.createElement('div');line.className='spotify-playlist-library-row';
  line.append(catalogueRowButton(row));
  const pin=catalogueButton(playlistPinned(row)?'★':'☆',()=>togglePlaylistPin(row,view));
  pin.dataset.playlistPin=row.uri;pin.className='spotify-home-pin';pin.setAttribute('aria-pressed',String(playlistPinned(row)));pin.setAttribute('aria-label',(playlistPinned(row)?'Unpin ':'Pin ')+row.title);line.append(pin);return line;
}
function renderPlaylistPins(view){
  const root=$('spotifyPlaylistPins');if(!root||view.kind!=='playlist'||view.row)return;
  root.replaceChildren();root.hidden=!playlistPins.length;
  if(playlistPins.length){
    const heading=document.createElement('h2');heading.textContent='Pinned';root.append(heading);
    for(const row of playlistPins)root.append(playlistLibraryRow(row,view));
  }
  for(const b of $('spotifyCatalogueRows')?.querySelectorAll('[data-playlist-pin]')||[]){
    const on=playlistPins.some(r=>r.uri===b.dataset.playlistPin);b.textContent=on?'★':'☆';b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',on?'Unpin playlist':'Pin playlist');
  }
}
function catalogueScaffold(body,view){
  body.replaceChildren();
  const head=document.createElement('div');head.className='spotify-catalogue-heading';
  if(view.row)head.append(catalogueButton('‹ Back',backSpotifyDetail));
  const title=document.createElement('h1');title.textContent=view.row?'Details':'Your Library';head.append(title);body.append(head);
  if(!view.row){
    const filters=document.createElement('div');filters.className='spotify-search-filters';
    for(const [kind,label] of Object.entries(spotifyLibraryKinds)){
      const b=catalogueButton(label,()=>{if(view.kind===kind)return;view.kind=kind;view.pages=[{}];view.index=0;view.rows=[];catalogueScaffold(body,view);loadSpotifyCatalogue(view)});
      b.setAttribute('aria-pressed',String(view.kind===kind));filters.append(b);
    }
    body.append(filters);
    if(view.kind==='playlist'&&liveEnabled){const create=catalogueButton('+ Create playlist',()=>openPlaylistEditor(view,true));create.className='spotify-playlist-create';body.append(create)}
  }else{
    const header=document.createElement('div');header.className='spotify-detail-header';
    const meta=document.createElement('div');meta.className='spotify-detail-meta';
    const name=document.createElement('h2'),artist=document.createElement('p');name.textContent=view.row.title;artist.textContent=view.row.artist||({album:'Album',artist:'Artist',playlist:'Playlist'})[view.row.kind];meta.append(name,artist);header.append(catalogueArt(view.row.art,true),meta);body.append(header);
  }
  const device=document.createElement('p');device.id='spotifySearchDevice';
  const choose=document.createElement('button');choose.id='spotifySearchChoose';choose.type='button';choose.hidden=true;choose.textContent='Choose playback device';
  const status=document.createElement('p');status.id='spotifySearchStatus';status.setAttribute('role','status');
  const root=document.createElement('div');root.id='spotifySearchResults';
  const actions=document.createElement('div');actions.id='spotifyCatalogueActions';
  const rows=document.createElement('div');rows.id='spotifyCatalogueRows';rows.className='spotify-catalogue-list';
  const paging=document.createElement('div');paging.id='spotifyCataloguePaging';paging.className='spotify-catalogue-paging';
  root.append(actions);
  if(!view.row&&view.kind==='playlist'){const pinned=document.createElement('section');pinned.id='spotifyPlaylistPins';pinned.className='spotify-home-section';pinned.hidden=true;root.append(pinned)}
  root.append(rows,paging);body.append(device,choose,status,root);
  view.root=root;syncSpotifySearchControls();
}
function catalogueCurrent(view,epoch){
  return spotifyCatalogueView===view&&epoch===spotifyCatalogueEpoch&&spotifyBrowserOpen&&!document.hidden&&view.root===$('spotifySearchResults');
}
function catalogueNext(data,pageSize=20){
  if(Number.isInteger(data.nextOffset)&&data.nextOffset>0&&data.nextOffset<=10000&&data.nextOffset%pageSize===0)return {offset:String(data.nextOffset)};
  if(typeof data.nextAfter==='string'&&/^[A-Za-z0-9]{22}$/.test(data.nextAfter))return {after:data.nextAfter};
  return null;
}
async function loadSpotifyCatalogue(view){
  abortSpotifyCatalogue();const epoch=spotifyCatalogueEpoch,controller=new AbortController();spotifyCatalogueAbort=controller;
  const status=$('spotifySearchStatus'),rows=$('spotifyCatalogueRows'),actions=$('spotifyCatalogueActions'),paging=$('spotifyCataloguePaging');
  rows.replaceChildren();actions.replaceChildren();paging.replaceChildren();view.rows=[];
  $('spotifySearchChoose').hidden=true;$('spotifySearchChoose').onclick=null;
  if(!liveEnabled){status.textContent='Connect Spotify to browse your library.';return}
  status.textContent='Loading…';
  const query={kind:view.kind,...view.pages[view.index]};
  if(view.row)query.id=view.row.uri.split(':')[2];
  const path=view.row?'/api/spotify/detail':'/api/spotify/library';
  const timeout=setTimeout(()=>controller.abort(),14000);
  try{
    const r=await fetch(path+'?'+new URLSearchParams(query),{signal:controller.signal,cache:'no-store',credentials:'same-origin',headers:{'X-Desk-Preview':'1'}});
    if(!r.ok)throw Error(r.status===429?'Spotify is rate limiting requests. Try again later.':'Unable to load Spotify (HTTP '+r.status+').');
    const data=await r.json();if(!Array.isArray(data.items))throw Error('Invalid catalogue response.');
    if(!catalogueCurrent(view,epoch))return;
    view.rows=data.items.slice(0,20).map(catalogueRow).filter(Boolean);
    if(view.row||view.kind==='liked')actions.append(catalogueCollectionButtons(view));
    if(view.row?.kind==='playlist'&&data.restricted!==true){const manage=catalogueButton('Manage playlist',()=>openPlaylistEditor(view));manage.className='spotify-playlist-create';actions.append(manage)}
    for(const row of view.rows)rows.append(!view.row&&view.kind==='playlist'?playlistLibraryRow(row,view):catalogueRowButton(row,view.row?.art||''));
    if(!view.row&&view.kind==='playlist')renderPlaylistPins(view);
    if(data.restricted===true)spotifyHomeMessage(rows,'Spotify only allows track lists for playlists you own or collaborate on. You may still try Play or Shuffle.');
    else if(!view.rows.length)spotifyHomeMessage(rows,view.row?.kind==='artist'&&view.index>0?'No further releases available. Use Previous to return.':'No available items on this page.');
    status.textContent=view.row?.kind==='artist'?'Releases · '+view.rows.length+' on this page · open an album to view its songs.':view.kind==='liked'&&!view.row?'Liked Songs · Play page and Shuffle page use these tracks only.':'';
    const next=catalogueNext(data,view.row?.kind==='artist'?10:20);
    if(view.index>0)paging.append(catalogueButton('‹ Previous',()=>{view.index--;loadSpotifyCatalogue(view)}));
    const pageLabel=document.createElement('span');pageLabel.textContent='Page '+(view.index+1);paging.append(pageLabel);
    if(next&&JSON.stringify(next)!==JSON.stringify(view.pages[view.index]))paging.append(catalogueButton('Next ›',()=>{view.pages=view.pages.slice(0,view.index+1);view.pages.push(next);view.index++;loadSpotifyCatalogue(view)}));
    syncSpotifySearchControls();
    $('spotifyBrowserContent').scrollTop=0;
  }catch(e){
    if(!catalogueCurrent(view,epoch))return;
    status.textContent=controller.signal.aborted?'Request timed out. Try again.':e.message||'Unable to load.';
    paging.append(catalogueButton('Retry',()=>loadSpotifyCatalogue(view)));
    if(view.index>0)paging.append(catalogueButton('‹ Previous',()=>{view.index--;loadSpotifyCatalogue(view)}));
  }finally{clearTimeout(timeout);if(spotifyCatalogueAbort===controller)spotifyCatalogueAbort=null}
}
function openSpotifyLibrary(body){
  const view={kind:'liked',row:null,pages:[{}],index:0,rows:[]};spotifyCatalogueView=view;
  catalogueScaffold(body,view);loadSpotifyCatalogue(view);
}
function openSpotifyDetail(raw){
  const row=catalogueRow(raw),body=$('spotifyBrowserContent');
  if(!row||row.kind==='track'||!body||spotifyCatalogueStack.length>=3)return;
  endSpotifySearchEditing();abortSpotifyCatalogue();
  const scroll=body.scrollTop,fragment=document.createDocumentFragment();
  while(body.firstChild)fragment.append(body.firstChild);
  spotifyCatalogueStack.push({fragment,scroll,view:spotifyCatalogueView});
  const view={kind:row.kind,row,pages:[{}],index:0,rows:[]};spotifyCatalogueView=view;
  catalogueScaffold(body,view);body.scrollTop=0;loadSpotifyCatalogue(view);
}
function backSpotifyDetail(){
  const body=$('spotifyBrowserContent'),parent=spotifyCatalogueStack.pop();
  if(!body||!parent)return;
  abortSpotifyCatalogue();spotifyCatalogueView=parent.view;body.replaceChildren(parent.fragment);body.scrollTop=parent.scroll;syncSpotifySearchControls();
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&spotifyCatalogueAbort){
    abortSpotifyCatalogue();
    const status=$('spotifySearchStatus'),paging=$('spotifyCataloguePaging'),view=spotifyCatalogueView;
    if(status&&paging&&view){status.textContent='Loading interrupted.';paging.replaceChildren(catalogueButton('Retry',()=>loadSpotifyCatalogue(view)))}
  }
});
// Playlist edits are explicit operations in a separate panel. No retries of writes.
let playlistPanel=null,playlistWriteBusy=false,playlistPanelEpoch=0;
function closePlaylistPanel(){
  const panel=playlistPanel;
  playlistPanel=null;playlistPanelEpoch++;
  const host=$('devices');if(host)delete host.dataset.playlistPanel;
  if(screen.dataset.playlistEditing==='true'){delete screen.dataset.playlistEditing;screen.style.removeProperty('--playlist-visible-height')}
  return panel?.dirty?panel.view:null;
}
function playlistPanelCurrent(p){return playlistPanel===p&&overlay==='devices'&&p.host.dataset.playlistPanel==='true'&&p.host.contains(p.content)&&!document.hidden}
function playlistModal(view,title){
  if(playlistWriteBusy||!liveEnabled||document.hidden)return null;
  endSpotifySearchEditing();closePlaylistPanel();
  const host=$('devices');host.replaceChildren();++deviceRequest;openOverlay('devices','playlist-edit');host.dataset.playlistPanel='true';
  const header=document.createElement('header'),close=document.createElement('button');header.textContent=title;close.type='button';close.dataset.close='';close.textContent='×';close.setAttribute('aria-label','Close playlist panel');header.append(close);
  const status=document.createElement('p');status.className='device-note';status.setAttribute('role','status');
  const content=document.createElement('div');content.className='spotify-playlist-panel-content';host.append(header,status,content);
  const p={host,status,content,view,dirty:false,epoch:++playlistPanelEpoch,readEpoch:0};playlistPanel=p;close.focus();return p;
}
function playlistKeyboardLayout(){
  if(screen.dataset.playlistEditing!=='true')return;
  screen.style.setProperty('--playlist-visible-height',Math.max(80,Math.floor(window.visualViewport?.height||window.innerHeight))+'px');
}
window.visualViewport?.addEventListener('resize',playlistKeyboardLayout);
window.addEventListener('resize',playlistKeyboardLayout);
screen.addEventListener('focusin',e=>{
  if(playlistPanel&&playlistPanel.host.contains(e.target)&&e.target.matches('input[type=text],input[type=search],textarea')){
    screen.dataset.playlistEditing='true';playlistKeyboardLayout();e.target.scrollIntoView({block:'nearest'});
  }
});
screen.addEventListener('focusout',e=>{
  if(screen.dataset.playlistEditing==='true'&&!e.relatedTarget?.matches('#devices input[type=text],#devices input[type=search],#devices textarea')){
    delete screen.dataset.playlistEditing;screen.style.removeProperty('--playlist-visible-height');
  }
});
async function playlistGet(path,query){
  const c=new AbortController(),timeout=setTimeout(()=>c.abort(),14000);
  try{
    const r=await fetch(path+'?'+new URLSearchParams(query),{signal:c.signal,cache:'no-store',credentials:'same-origin',headers:{'X-Desk-Preview':'1'}});
    if(!r.ok)throw Error(r.status===403?'Spotify does not permit access to this playlist.':r.status===429?'Spotify rate limit. Try again later.':'Spotify request failed (HTTP '+r.status+').');
    return await r.json();
  }finally{clearTimeout(timeout)}
}
function playlistPanelLock(p,busy){
  if(!playlistPanelCurrent(p))return;
  for(const el of p.content.querySelectorAll('button,input,textarea,select')){
    if(busy){el.dataset.wasDisabled=String(el.disabled);el.disabled=true}
    else if(el.dataset.wasDisabled!==undefined){el.disabled=el.dataset.wasDisabled==='true';delete el.dataset.wasDisabled}
  }
}
async function playlistWrite(p,data){
  if(!playlistPanelCurrent(p)||playlistWriteBusy||p.uncertain)return false;
  const body=JSON.stringify(data);
  if(new TextEncoder().encode(body).length>1024){p.status.textContent='Text is too long. Shorten the name or description.';return false}
  playlistWriteBusy=true;playlistPanelLock(p,true);p.status.textContent='Saving to Spotify…';
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),16000);
  try{
    const r=await fetch('/api/spotify/playlist-edit',{method:'POST',body,signal:controller.signal,credentials:'same-origin',headers:{'X-Desk-Preview':'1','Content-Type':'application/json'}});
    if(!r.ok){if(r.status>=500)p.uncertain=true;throw Error(r.status===403?'Spotify denied this edit. You may not have permission.':r.status===429?'Spotify rate limit. Try again later.':'Edit not confirmed (HTTP '+r.status+'). Refresh before retrying.')}
    const result=await r.json();if(result.ok!==true){p.uncertain=true;throw Error('Edit not confirmed. Refresh before retrying.')}
    p.dirty=true;if(playlistPanelCurrent(p))p.status.textContent='Saved to Spotify.';
    return true;
  }catch(e){if(controller.signal.aborted||e instanceof TypeError||e instanceof SyntaxError)p.uncertain=true;if(playlistPanelCurrent(p))p.status.textContent=p.uncertain?'Edit outcome uncertain. Close this panel and reopen to verify before retrying.':e.message||'Edit not confirmed.';return false}
  finally{clearTimeout(timeout);playlistWriteBusy=false;playlistPanelLock(p,false);if(p.uncertain&&playlistPanelCurrent(p))for(const b of p.content.querySelectorAll('button,input,textarea,select'))b.disabled=true}
}
function playlistField(label,value,max,multiline=false){
  const field=document.createElement('label');field.className='spotify-playlist-field';const caption=document.createElement('span');caption.textContent=label;
  const input=document.createElement(multiline?'textarea':'input');if(!multiline)input.type='text';else input.rows=2;input.value=value;input.maxLength=max;input.autocomplete='off';field.append(caption,input);return {field,input};
}
function playlistDetailsForm(p,info,create){
  const form=document.createElement('form');form.className='spotify-playlist-form';
  const name=playlistField('Name',info.name||'',100),description=playlistField('Description',info.description||'',250,true);
  const visibility=document.createElement('label');visibility.className='spotify-playlist-field';
  const text=document.createElement('span');text.textContent='Visibility';const select=document.createElement('select');
  for(const [value,label] of [['','Choose visibility'],['false','Private'],['true','Public']]){const o=document.createElement('option');o.value=value;o.textContent=label;select.append(o)}
  select.value=create?'false':typeof info.public==='boolean'?String(info.public):'';
  visibility.append(text,select);
  const submit=document.createElement('button');submit.type='submit';submit.textContent=create?'Create playlist':'Save details';
  form.append(name.field,description.field,visibility,submit);
  form.addEventListener('submit',async e=>{
    e.preventDefault();document.activeElement?.blur();
    const n=name.input.value.trim();if(!n||!select.value){p.status.textContent='Enter a name and select visibility.';return}
    const data={action:create?'create':'details',name:n,description:description.input.value,public:select.value==='true'};
    if(!create)data.id=p.id;
    if(await playlistWrite(p,data)&&playlistPanelCurrent(p)){
      if(create){closeOverlay(false);return}
      await loadPlaylistManager(p,'Details saved.');
    }
  });
  return form;
}
function playlistMove(start,direction){
  if(!Number.isInteger(start)||start<0||![-1,1].includes(direction)||start+direction<0)return null;
  return {start,before:direction<0?start-1:start+2};
}
function playlistTrackEditor(p,rows,info){
  const section=document.createElement('section'),title=document.createElement('h2');title.textContent='Edit tracks on this page';section.append(title);
  const note=document.createElement('p');note.className='device-note';note.textContent='Move adjacent tracks or remove all occurrences of a song. Spotify verifies the playlist version.';section.append(note);
  const valid=rows.filter(r=>catalogueRow(r)?.kind==='track'&&Number.isInteger(r.position)&&r.position>=0);
  for(let i=0;i<valid.length;i++){
    const row=valid[i],line=document.createElement('div');line.className='spotify-playlist-track';
    const name=document.createElement('span');name.textContent=row.title;line.append(name);
    for(const [direction,label] of [[-1,'↑'],[1,'↓']]){
      const move=playlistMove(row.position,direction);
      const b=catalogueButton(label,async()=>{
        if(!move)return;
        if(await playlistWrite(p,{action:'reorder',id:p.id,...move,snapshot:info.snapshot})&&playlistPanelCurrent(p))await loadPlaylistManager(p,'Track moved.');
      });
      b.setAttribute('aria-label',(direction<0?'Move up ':'Move down ')+row.title);
      b.disabled=!move||valid[i+direction]?.position!==row.position+direction;line.append(b);
    }
    const remove=catalogueButton('Remove',()=>{
      if(!playlistPanelCurrent(p)||playlistWriteBusy)return;
      const confirmLine=document.createElement('div');confirmLine.className='spotify-playlist-confirm';const msg=document.createElement('p');msg.textContent='Remove all occurrences of '+row.title+' from this playlist?';
      const yes=catalogueButton('Remove song',async()=>{if(await playlistWrite(p,{action:'remove',id:p.id,uri:row.uri,snapshot:info.snapshot})&&playlistPanelCurrent(p))await loadPlaylistManager(p,'Track removed.')});
      const cancel=catalogueButton('Cancel',()=>confirmLine.remove());confirmLine.append(msg,yes,cancel);
      p.content.querySelector('.spotify-playlist-confirm')?.remove();line.after(confirmLine);
    });line.append(remove);section.append(line);
  }
  if(!valid.length){const empty=document.createElement('p');empty.className='device-note';empty.textContent='No editable songs on this page.';section.append(empty)}
  return section;
}
function playlistAddSearch(p){
  const form=document.createElement('form');form.className='spotify-playlist-form';
  const heading=document.createElement('h2');heading.textContent='Add songs';
  const field=playlistField('Search Spotify','',100);field.input.type='search';field.input.enterKeyHint='search';
  const submit=document.createElement('button');submit.type='submit';submit.textContent='Search songs';
  const results=document.createElement('div');results.className='spotify-catalogue-list';form.append(heading,field.field,submit,results);
  let request=0;
  form.addEventListener('submit',async e=>{
    e.preventDefault();field.input.blur();const q=spotifySearchQuery(field.input.value);if(!q||playlistWriteBusy)return;
    const n=++request;results.textContent='Searching…';
    try{
      const data=await playlistGet('/api/spotify/search',{q});
      if(!playlistPanelCurrent(p)||n!==request||!results.isConnected)return;
      results.replaceChildren();
      for(const raw of (Array.isArray(data.results?.track)?data.results.track:[]).slice(0,10)){
        const row=catalogueRow(raw);if(!row||row.kind!=='track')continue;
        const line=document.createElement('div');line.className='spotify-playlist-track';const title=document.createElement('span');title.textContent=row.title+' · '+row.artist;
        const add=catalogueButton('Add',async()=>{
          if(await playlistWrite(p,{action:'add',id:p.id,uri:row.uri})&&playlistPanelCurrent(p))await loadPlaylistManager(p,'Song added.');
        });line.append(catalogueArt(row.art),title,add);results.append(line);
      }
      if(!results.children.length)results.textContent='No matching songs.';
    }catch(e){if(playlistPanelCurrent(p)&&n===request&&results.isConnected)results.textContent=e.message}
  });
  return form;
}
async function loadPlaylistManager(p,message=''){
  if(!playlistPanelCurrent(p))return;
  const request=++p.readEpoch;p.content.replaceChildren();p.status.textContent='Loading playlist…';
  try{
    const info=await playlistGet('/api/spotify/playlist-info',{id:p.id});
    if(!playlistPanelCurrent(p)||request!==p.readEpoch)return;
    if(!info.editable||typeof info.snapshot!=='string'){p.status.textContent='Spotify does not expose editing information for this playlist.';return}
    const query={kind:'playlist',id:p.id,...p.view.pages[p.view.index]};
    const data=await playlistGet('/api/spotify/detail',query);
    if(!playlistPanelCurrent(p)||request!==p.readEpoch)return;
    if(data.restricted||!Array.isArray(data.items)){p.status.textContent='Playlist items unavailable for editing.';return}
    p.status.textContent=message||'Manage this playlist. Spotify may restrict edits to its owner or collaborators.';
    p.content.append(playlistDetailsForm(p,info,false),playlistAddSearch(p),playlistTrackEditor(p,data.items.slice(0,20),info));
  }catch(e){if(playlistPanelCurrent(p)&&request===p.readEpoch){p.status.textContent=e.message||'Unable to load playlist.';p.content.append(catalogueButton('Retry',()=>loadPlaylistManager(p)))}}
}
function openPlaylistEditor(view,create=false){
  if(!liveEnabled||!live.state.connected||live.state.error||pcSelected)return;
  const p=playlistModal(view,create?'Create playlist':'Manage playlist');if(!p)return;
  if(create){p.content.append(playlistDetailsForm(p,{},true));return}
  p.id=view.row.uri.split(':')[2];loadPlaylistManager(p);
}
// Save picker: one captured track, verified membership, explicit Done.
let pickerVerified={uri:null,playlists:new Map()};
function spotifyPickerSaved(state){
  if(pickerVerified.uri!==state.uri)pickerVerified={uri:state.uri,playlists:new Map()};
  const now=Date.now();
  return state.saved===true||[...pickerVerified.playlists.values()].some(t=>t>now);
}
function pickerRemember(p,id,value){
  if(pickerVerified.uri!==p.uri)return;
  if(value)pickerVerified.playlists.set(id,Date.now()+60000);
  else pickerVerified.playlists.delete(id);
  if(active==='spotify'&&!pcSelected)renderLiveState();
}
function pickerEntry(p,row){
  const id=row.uri.split(':')[2];
  let entry=p.entries.get(id);
  if(!entry){entry={id,title:row.title,art:row.art,known:null,desired:null,offset:0,checking:false};p.entries.set(id,entry)}
  return entry;
}
function pickerRender(p){
  if(!playlistPanelCurrent(p))return;
  const content=p.content;content.replaceChildren();
  const track=document.createElement('p');track.className='spotify-picker-track';track.textContent=p.title;content.append(track);
  const liked=document.createElement('button');liked.type='button';liked.className='spotify-picker-choice';
  liked.textContent='Liked Songs'+(p.liked===null?' · state unavailable':p.likedDesired?' · Selected':'');
  liked.setAttribute('aria-pressed',String(p.likedDesired===true));liked.disabled=p.liked===null||p.applying;
  liked.addEventListener('click',()=>{p.likedDesired=!p.likedDesired;p.removeConfirmed=false;pickerRender(p)});content.append(liked);
  const filter=playlistField('Filter playlists on this page',p.filter,100);filter.input.type='search';filter.input.addEventListener('input',()=>{p.filter=filter.input.value;pickerRenderRows(p)});content.append(filter.field);
  const rows=document.createElement('div');rows.id='spotifyPickerRows';rows.className='spotify-catalogue-list';content.append(rows);p.rowsNode=rows;
  pickerRenderRows(p);
  const paging=document.createElement('div');paging.className='spotify-catalogue-paging';
  if(p.offset>0)paging.append(catalogueButton('‹ Previous',()=>loadSpotifyPickerPage(p,Math.max(0,p.offset-20))));
  const label=document.createElement('span');label.textContent='Page '+(p.offset/20+1);paging.append(label);
  if(p.next!==null)paging.append(catalogueButton('Next ›',()=>loadSpotifyPickerPage(p,p.next)));
  content.append(paging);
  const done=catalogueButton('Done',()=>applySpotifyPicker(p));done.className='spotify-picker-done';done.disabled=p.applying||p.loading||p.uncertain;content.append(done);
  if(p.applying||p.uncertain)for(const b of content.querySelectorAll('button,input'))b.disabled=true;
}
function pickerRenderRows(p){
  if(!playlistPanelCurrent(p)||!p.rowsNode?.isConnected)return;
  const rows=p.rowsNode;rows.replaceChildren();
  for(const e of p.page.filter(e=>e.title.toLowerCase().includes(p.filter.toLowerCase()))){
    const line=document.createElement('div');line.className='spotify-playlist-track';
    const title=document.createElement('span');title.textContent=e.title;line.append(catalogueArt(e.art),title);
    const b=catalogueButton(e.checking?'Checking…':e.known===null?(e.offset?'Check more':'Check'):e.desired?'Selected ✓':'Select',()=>{
      if(e.known===null){checkSpotifyPickerEntry(p,e);return}
      e.desired=!e.desired;p.removeConfirmed=false;pickerRenderRows(p);
    });b.disabled=e.checking||p.applying||e.unavailable===true;
    if(e.unavailable)b.textContent='Unavailable';
    b.setAttribute('aria-pressed',String(e.desired===true));line.append(b);rows.append(line);
  }
  if(!rows.children.length)rows.textContent=p.loading?'Loading…':'No matching playlists on this page.';
}
async function loadSpotifyPickerPage(p,offset){
  if(!playlistPanelCurrent(p)||p.applying||p.loading)return;
  const epoch=++p.readEpoch;p.loading=true;p.status.textContent='Loading playlists…';pickerRender(p);
  try{
    const data=await playlistGet('/api/spotify/library',{kind:'playlist',offset:String(offset)});
    if(!playlistPanelCurrent(p)||p.readEpoch!==epoch)return;
    p.offset=offset;p.next=Number.isInteger(data.nextOffset)&&data.nextOffset>offset&&data.nextOffset<=10000?data.nextOffset:null;
    p.page=(Array.isArray(data.items)?data.items:[]).slice(0,20).map(catalogueRow).filter(r=>r?.kind==='playlist').map(r=>pickerEntry(p,r));
    p.status.textContent='Check a playlist to verify membership, then select or deselect it. Done applies changes.';
  }catch(e){if(playlistPanelCurrent(p))p.status.textContent=e.message||'Unable to load playlists.'}
  finally{p.loading=false;if(playlistPanelCurrent(p))pickerRender(p)}
}
async function checkSpotifyPickerEntry(p,e){
  if(!playlistPanelCurrent(p)||e.checking||p.applying||p.loading)return;
  e.checking=true;pickerRenderRows(p);
  try{
    // At most three pages per tap; large playlists require another explicit check.
    for(let i=0;i<3;i++){
      const data=await playlistGet('/api/spotify/playlist-membership',{id:e.id,uri:p.uri,offset:String(e.offset)});
      if(!playlistPanelCurrent(p))return;
      if(data.found===true||data.complete===true){
        e.known=data.found===true;e.desired=e.known;pickerRemember(p,e.id,e.known);break;
      }
      if(!Number.isInteger(data.nextOffset)||data.nextOffset<=e.offset||data.nextOffset>10000){p.status.textContent='Spotify could not verify this playlist. No change will be made.';e.unavailable=true;break}
      e.offset=data.nextOffset;
    }
  }catch(err){if(playlistPanelCurrent(p)){p.status.textContent=err.message||'Membership unavailable.';if(/does not permit/.test(err.message||''))e.unavailable=true}}
  finally{e.checking=false;pickerRenderRows(p)}
}
async function applySpotifyPicker(p){
  if(!playlistPanelCurrent(p)||p.applying||p.loading||playlistWriteBusy||p.uncertain||[...p.entries.values()].some(e=>e.checking))return;
  const changed=[...p.entries.values()].filter(e=>e.known!==null&&e.desired!==e.known);
  if(changed.length>8){p.status.textContent='Change up to eight playlists at a time.';return}
  if(changed.some(e=>e.desired===false)&&!p.removeConfirmed){
    p.status.textContent='Deselecting a playlist removes all occurrences of this song. Press Done again to confirm.';p.removeConfirmed=true;return;
  }
  p.applying=true;pickerRender(p);
  let count=0,failed=false;
  try{
    if(p.liked!==null&&p.liked!==p.likedDesired){
      if(!await playlistWrite(p,{action:'liked',uri:p.uri,saved:p.likedDesired})){failed=true;return}
      p.liked=p.likedDesired;count++;
    }
    for(const e of changed){
      if(!playlistPanelCurrent(p))return;
      let data={action:'add',id:e.id,uri:p.uri};
      if(!e.desired){
        const info=await playlistGet('/api/spotify/playlist-info',{id:e.id});
        if(!info.editable||typeof info.snapshot!=='string')throw Error('Playlist removal not available: '+e.title);
        data={action:'remove',id:e.id,uri:p.uri,snapshot:info.snapshot};
      }
      if(!await playlistWrite(p,data)){failed=true;return}
      e.known=e.desired;pickerRemember(p,e.id,e.known);count++;
    }
    if(playlistPanelCurrent(p))closeOverlay(false);
  }catch(e){failed=true;if(playlistPanelCurrent(p))p.status.textContent=e.message||'Save not confirmed.'}
  finally{
    p.applying=false;
    if(count)live.refresh(true);
    if(failed&&playlistPanelCurrent(p)){p.status.textContent=(count?count+' change(s) confirmed. ':'')+p.status.textContent+' Refresh or check membership before retrying an unconfirmed change.';pickerRender(p)}
  }
}
function openSpotifySavePicker(){
  const s=live.state;
  if(!s.connected||s.error||s.inactive||!/^spotify:track:[A-Za-z0-9]{22}$/.test(s.uri||''))return;
  const p=playlistModal(null,'Save song');if(!p)return;
  p.uri=s.uri;p.title=s.title||'Current song';p.liked=typeof s.saved==='boolean'?s.saved:null;p.likedDesired=p.liked;p.entries=new Map();p.page=[];p.offset=0;p.next=null;p.filter='';p.applying=false;p.loading=false;
  p.status.textContent='Changes are applied only when you press Done.';loadSpotifyPickerPage(p,0);
}
function renderSpotifyBrowserTab(id){
  if(!spotifyBrowserOpen||!spotifyBrowserTabs.includes(id))return;
  stopSpotifyHome();stopSpotifySearch();endSpotifySearchEditing();spotifyBrowserTab=id;
  clearSpotifyCatalogue();
  for(const b of $('spotifyBrowser').querySelectorAll('[data-spotify-tab]')){
    if(b.dataset.spotifyTab===id)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  }
  const body=$('spotifyBrowserContent');
  const info={home:['Spotify Home','Favourites and recently played will be added next.'],search:['Search','Track, artist, album and playlist search will be added in a later stage.'],library:['Your Library','Saved music, playlists and artists will be added in a later stage.']}[id];
  body.replaceChildren();
  const title=document.createElement('h1'),message=document.createElement('p');
  title.textContent=info[0];message.textContent=info[1];body.append(title,message);
  body.scrollTop=0;
  if(id==='home')openSpotifyHome(body);
  if(id==='search')openSpotifySearch(body);
  if(id==='library')openSpotifyLibrary(body);
}
function scheduleSpotifyMini(){
  clearTimeout(spotifyMiniTimer);spotifyMiniTimer=null;
  const mini=$('spotifyMini'),delay=spotifyMiniDelay(prefs.spotifyMiniDelay);
  if(!spotifyBrowserOpen||document.hidden||!mini||mini.hidden||!delay)return;
  spotifyMiniTimer=setTimeout(()=>{
    spotifyMiniTimer=null;
    if(!spotifyBrowserOpen||document.hidden||!mini.isConnected)return;
    if(overlay||themedSelectOpen){scheduleSpotifyMini();return}
    if(screen.dataset.input==='keyboard'&&mini.contains(document.activeElement)){scheduleSpotifyMini();return}
    mini.hidden=true;$('spotifyMiniReveal').hidden=false;$('spotifyBrowser').dataset.miniHidden='true';syncLiveProgressTimer();
  },delay);
}
function showSpotifyMini(){
  if(!spotifyBrowserOpen||document.hidden)return;
  const mini=$('spotifyMini'),revealMini=$('spotifyMiniReveal');
  if(!mini||!revealMini)return;
  mini.hidden=false;revealMini.hidden=true;delete $('spotifyBrowser').dataset.miniHidden;syncSpotifyMini();scheduleSpotifyMini();syncLiveProgressTimer();queueHomeMarquees();
}
function spotifyMiniFraction(available,position,duration){
  if(!available||!Number.isFinite(position)||!Number.isFinite(duration)||duration<=0)return null;
  return Math.round(Math.max(0,Math.min(1,position/duration))*1000)/1000;
}
function spotifyMiniVisible(){
  const mini=$('spotifyMini');
  return active==='spotify'&&spotifyBrowserOpen&&!document.hidden&&!!mini&&!mini.hidden&&screen.dataset.searchEditing!=='true';
}
function updateSpotifyMiniProgress(){
  if(!spotifyMiniVisible())return;
  const s=liveEnabled?(pcSelected?pcState:live.state):null;
  const available=!liveEnabled||!!(s?.connected&&!s.error&&(pcSelected?s.hasPlayback:!s.inactive&&s.title));
  const duration=liveEnabled?(pcSelected?s.durationMs/1000:s.duration):music.tracks[playback.index].duration;
  const position=liveEnabled?(pcSelected?pcPosition():live.position()):playback.position;
  const fraction=spotifyMiniFraction(available,position,duration),bar=$('spotifyMiniProgress');
  if(!bar)return;
  const signature=fraction===null?'unavailable':String(fraction);
  if(bar.dataset.progress===signature)return;
  bar.dataset.progress=signature;
  if(fraction===null){bar.removeAttribute('aria-valuenow');bar.setAttribute('aria-valuetext','Unavailable')}
  else{bar.setAttribute('aria-valuenow',String(Math.round(fraction*100)));bar.removeAttribute('aria-valuetext')}
  $('spotifyMiniProgressFill').style.transform='scaleX('+(fraction??0)+')';
}
function syncSpotifyMini(){
  if(!spotifyBrowserOpen||!$('spotifyMini'))return;
  syncSpotifyHomeControls();syncSpotifySearchControls();updateSpotifyMiniProgress();
  const source=!liveEnabled?'sample':pcSelected?'pc':'spotify';
  const track=music.tracks[playback.index];
  const s=source==='sample'?{connected:true,title:track.title,artist:track.artist,playing:playback.playing}:source==='pc'?{...pcState,inactive:!pcState.hasPlayback}:live.state;
  const {available,showTrack,title,artist}=homeSpotifyDisplay(s,source);
  homeText('spotifyMiniTitle',title);homeText('spotifyMiniArtist',artist);
  const art=$('spotifyMiniArt'),url=source!=='sample'&&showTrack?window.EchoAlbumPalette.approvedUrl(s.art):'';
  const artKey=source==='sample'?'sample:'+playback.index:url;
  if(art.dataset.key!==artKey||!art.firstChild){
    art.dataset.key=artKey;art.innerHTML=source==='sample'?artwork(track):icon('spotify');
    if(url){const img=document.createElement('img');img.alt='';img.referrerPolicy='no-referrer';img.onerror=()=>{if(art.isConnected&&art.dataset.key===artKey)art.innerHTML=icon('spotify')};art.replaceChildren(img);img.src=url}
  }
  for(const button of $('spotifyMini').querySelectorAll('[data-spotify-mini]')){
    const action=button.dataset.spotifyMini;
    button.disabled=!homeTransportAllowed(action,s,source,available,source==='spotify'&&live.pending,source==='pc'&&pcActionAvailable(action));
    if(action==='toggle'){const label=s.playing?'Pause':'Play';if(button.getAttribute('aria-label')!==label||!button.firstChild){button.setAttribute('aria-label',label);button.innerHTML=transportIcon(s.playing?'pause':'play')}}
  }
}
function openSpotifyBrowser(){
  if(active!=='spotify'||spotifyBrowserOpen||!$('spotifyWorkspace'))return;
  if(queueOpen)setQueueOpen(false);if(lyricsOpen)setLyricsOpen(false);else resetLyrics();
  closeThemedSelect(false);
  spotifyBrowserOpen=true;screen.dataset.spotifyBrowser='true';
  $('spotifyWorkspace').hidden=true;$('lyricsToggle').hidden=true;
  const button=$('spotifyBrowserToggle');button.textContent='Player';button.setAttribute('aria-label','Return to full player');button.setAttribute('aria-expanded','true');
  const shell=document.createElement('section');shell.id='spotifyBrowser';shell.setAttribute('aria-label','Spotify browser');shell.dataset.compact=String(spotifyBrowserCompact);
  shell.innerHTML='<div class="spotify-browser-grid"><nav class="spotify-browser-nav" aria-label="Spotify navigation"><button id="spotifyBrowserCompact" type="button" aria-label="Toggle sidebar" aria-expanded="'+!spotifyBrowserCompact+'"><span aria-hidden="true">☰</span></button>'+spotifyBrowserTabs.map(id=>'<button type="button" data-spotify-tab="'+id+'" aria-label="'+spotifyBrowserLabels[id]+'">'+spotifyBrowserIcon(id)+'<span>'+spotifyBrowserLabels[id]+'</span></button>').join('')+'</nav><div id="spotifyBrowserContent" class="spotify-browser-content"></div></div><footer id="spotifyMini" class="spotify-mini"><div id="spotifyMiniProgress" role="progressbar" aria-label="Track progress" aria-valuemin="0" aria-valuemax="100" aria-valuetext="Unavailable"><span id="spotifyMiniProgressFill"></span></div><button id="spotifyMiniPlayer" class="spotify-mini-track" type="button" aria-label="Open full player"><span id="spotifyMiniArt"></span><span class="spotify-mini-meta"><span class="track-marquee"><strong id="spotifyMiniTitle"></strong></span><span class="track-marquee"><small id="spotifyMiniArtist"></small></span></span></button><div class="spotify-mini-controls">'+['previous','toggle','next'].map(a=>'<button type="button" data-spotify-mini="'+a+'" aria-label="'+({previous:'Previous',toggle:'Play',next:'Next'}[a])+'">'+transportIcon(a==='toggle'?'play':a)+'</button>').join('')+'</div></footer><button id="spotifyMiniReveal" type="button" aria-label="Reveal mini-player" hidden></button>';
  page.append(shell);observeHomeMarquees();renderSpotifyBrowserTab('home');showSpotifyMini();syncLiveProgressTimer();
  if(screen.dataset.input==='keyboard')shell.querySelector('[data-spotify-tab=home]')?.focus();
}
page.addEventListener('click',e=>{
  if(active!=='spotify')return;
  if(spotifyBrowserOpen&&$('spotifyMini')?.hidden&&!overlay&&!themedSelectOpen&&screen.dataset.searchEditing!=='true'&&!e.target.closest('#spotifyBrowserContent,button,input,select,textarea,a,label')){showSpotifyMini();return}
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='spotifyBrowserToggle'){if(spotifyBrowserOpen)closeSpotifyBrowser();else openSpotifyBrowser();return}
  if(!spotifyBrowserOpen||!$('spotifyBrowser')?.contains(b))return;
  if(b.id==='spotifyMiniPlayer'){closeSpotifyBrowser();return}
  if(b.id==='spotifyBrowserCompact'){
    spotifyBrowserCompact=!spotifyBrowserCompact;$('spotifyBrowser').dataset.compact=String(spotifyBrowserCompact);b.setAttribute('aria-expanded',String(!spotifyBrowserCompact));
  }else if(b.dataset.spotifyTab)renderSpotifyBrowserTab(b.dataset.spotifyTab);
  else if(b.id==='spotifyMiniReveal'){showSpotifyMini();return}
  else if(b.dataset.spotifyMini&&!b.disabled&&!document.hidden&&!overlay&&!themedSelectOpen){
    const action=b.dataset.spotifyMini;if(['previous','toggle','next'].includes(action))musicAction(action);
  }
  scheduleSpotifyMini();
});
page.addEventListener('pointerdown',e=>{
  if(!spotifyBrowserOpen)return;
  if(e.target.closest('#spotifyBrowser'))scheduleSpotifyMini();
  if(e.target.closest('#spotifyMiniReveal')&&e.isPrimary){spotifyMiniGesture={id:e.pointerId,x:e.clientX,y:e.clientY};try{e.target.setPointerCapture(e.pointerId)}catch{}}
});
page.addEventListener('pointerup',e=>{
  const g=spotifyMiniGesture;if(!g||g.id!==e.pointerId)return;spotifyMiniGesture=null;
  if(spotifyBrowserOpen&&!overlay&&!themedSelectOpen&&spotifyMiniSwipe(e.clientX-g.x,e.clientY-g.y))showSpotifyMini();
});
page.addEventListener('pointercancel',()=>{spotifyMiniGesture=null});
screen.addEventListener('click',e=>{
  if(active==='spotify'&&spotifyBrowserOpen&&$('spotifyMini')?.hidden&&!overlay&&!themedSelectOpen&&screen.dataset.searchEditing!=='true'&&!page.contains(e.target)&&!e.target.closest('button,input,select,textarea,a,label,.overlay,#rail'))showSpotifyMini();
});
let spotifyEdgeGesture=null;
function spotifyEdgeSwipe(dx,dy){return dx>48&&Math.abs(dx)>Math.abs(dy)*1.4}
screen.addEventListener('pointerdown',e=>{
  const bounds=screen.getBoundingClientRect();
  spotifyEdgeGesture=null;
  if(active!=='spotify'||overlay||themedSelectOpen||screen.dataset.searchEditing==='true'||!e.isPrimary||e.clientX-bounds.left>28||e.target.closest('button,input,select,textarea,a,label'))return;
  spotifyEdgeGesture={id:e.pointerId,x:e.clientX,y:e.clientY};
  try{screen.setPointerCapture(e.pointerId)}catch{}
});
screen.addEventListener('pointerup',e=>{
  const g=spotifyEdgeGesture;spotifyEdgeGesture=null;
  if(!g||g.id!==e.pointerId||active!=='spotify'||overlay||themedSelectOpen||screen.dataset.searchEditing==='true')return;
  if(spotifyEdgeSwipe(e.clientX-g.x,e.clientY-g.y)){if(spotifyBrowserOpen)closeSpotifyBrowser();else openSpotifyBrowser()}
});
screen.addEventListener('pointercancel',()=>{spotifyEdgeGesture=null});
page.addEventListener('keydown',e=>{
  if(!spotifyBrowserOpen||overlay||themedSelectOpen)return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(spotifyCatalogueStack.length)backSpotifyDetail();else closeSpotifyBrowser();return}
  scheduleSpotifyMini();
});
document.addEventListener('visibilitychange',()=>{
  if(!spotifyBrowserOpen)return;
  if(document.hidden){clearTimeout(spotifyMiniTimer);spotifyMiniTimer=null;spotifyMiniGesture=null}
  else if(!$('spotifyMini')?.hidden)showSpotifyMini();
});
function renderSpotify(){closeSpotifyBrowser(false);resetQueue();queueOpen=false;resetLyrics();lyricsOpen=false;autoLyricsOwned=false;page.innerHTML='<header class="spotify-header"><button id="spotifyBrowserToggle" type="button" aria-label="Browse Spotify" aria-expanded="false">SPOTIFY</button><div class="spotify-header-actions"><button id="lyricsToggle" type="button" aria-pressed="false">Lyrics</button><select id="playMode" data-mode aria-label="Playback mode">'+modeOptions()+'</select></div></header><div class="spotify-workspace" id="spotifyWorkspace" data-queue="false"><div class="spotify-layout" id="spotifyLayout" data-lyrics="false"><div class="album" id="album"></div><section class="player"><div class="song"><small id="playStatus"></small><div class="song-title-row"><h1 class="track-marquee"><span id="songTitle"></span></h1><button id="saveSong" data-music="save" aria-label="Save sample song"></button></div><div class="track-marquee"><span id="songArtist"></span></div></div><div class="timeline"><input id="seek" type="range" min="0" step="1" aria-label="Seek track"><div class="times"><span id="elapsed"></span><span id="duration"></span></div></div><div class="transport"><button data-music="shuffle" aria-label="Shuffle" id="shuffle">'+transportIcon('shuffle')+'</button><button data-music="previous" aria-label="Previous">'+transportIcon('previous')+'</button><button class="play" id="playToggle" data-music="toggle" aria-label="Pause"></button><button data-music="next" aria-label="Next">'+transportIcon('next')+'</button><button data-music="repeat" aria-label="Repeat" id="repeat">'+transportIcon('repeat')+'<small id="repeatOne" hidden>1</small></button></div><div class="player-bottom"><button id="deviceSelect" data-open="devices" aria-label="Select playback device">'+playbackDeviceIcon+'<span id="deviceLabel"></span>'+dropdownChevron+'</button><button id="queueToggle" type="button" aria-label="Queue" aria-controls="queuePanel" aria-expanded="false" aria-pressed="false" '+(!liveEnabled?'disabled':'')+'><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 5h16M4 12h16M4 19h11"/></svg></button></div><p class="live-error" id="liveError" role="status"></p></section><section id="lyricsPanel" class="lyrics-panel" hidden><div id="lyricsList" class="lyrics-list" aria-label="Song lyrics" tabindex="0"></div><footer class="lyrics-footer"><div class="lyrics-track"><span class="track-marquee"><strong id="lyricsTitle"></strong></span><span class="track-marquee"><span id="lyricsArtist"></span></span></div></footer></section></div><aside id="queuePanel" class="spotify-queue" aria-label="Playback queue" hidden><header><strong>Queue</strong><button id="queueClose" type="button" aria-label="Close queue">×</button></header><p id="queueJumpStatus" role="status" hidden></p><div id="queueList" class="queue-list" tabindex="0"></div></aside></div>';observeHomeMarquees();if(liveEnabled)renderLiveState();else updateSpotify()}
let drawnTrack=-1, drawnAlbum=null;
function updateSpotify(){syncSpotifyMini();const t=music.tracks[playback.index],album=$('album');if(!album)return;if(drawnTrack!==playback.index||drawnAlbum!==album){album.innerHTML=artwork(t);drawnTrack=playback.index;drawnAlbum=album;screen.style.setProperty('--album-color',t.colors[0]);screen.style.setProperty('--album-dark',t.colors[2]);homeText('songTitle',t.title);homeText('songArtist',t.artist);}const put=(id,v)=>{const el=$(id);if(el.textContent!==v)el.textContent=v};put('playStatus',playback.playing?'PLAYING · SAMPLE':'PAUSED · SAMPLE');put('elapsed',music.time(playback.position));put('duration',music.time(t.duration));const seek=$('seek');seek.max=t.duration;if(document.activeElement!==seek||!seeking)seek.value=playback.position;seek.style.setProperty('--progress',100*playback.position/t.duration+'%');const p=$('playToggle'),pLabel=playback.playing?'Pause':'Play';if(p.getAttribute('aria-label')!==pLabel||!p.firstChild){p.innerHTML=transportIcon(playback.playing?'pause':'play');p.setAttribute('aria-label',pLabel)}$('shuffle').setAttribute('aria-pressed',String(playback.shuffle));$('repeat').setAttribute('aria-pressed',String(playback.repeat!=='off'));$('repeat').setAttribute('aria-label','Repeat: '+playback.repeat);$('repeatOne').hidden=playback.repeat!=='one';const saved=playback.saved.includes(playback.index),s=$('saveSong'),label=saved?'Remove saved sample song':'Save sample song';if(s.getAttribute('aria-label')!==label||!s.firstChild){s.innerHTML=transportIcon(saved?'saved':'save');s.setAttribute('aria-label',label)}s.setAttribute('aria-pressed',String(saved));put('deviceLabel',playback.device);$('playMode').value=playback.mode;syncThemedSelects()}
let seeking=false;
screen.addEventListener('pointerdown',e=>{if(e.target.id==='seek')seeking=true});
window.addEventListener('pointerup',()=>{seeking=false});window.addEventListener('pointercancel',()=>{seeking=false});
function musicAction(action,value,refresh=true){if(queueJump)queueJump.cancelled=true;if(liveEnabled){
  if(action==='mode'){
    syncLiveMode();
    if(live.pending||remoteVolumeBusy||pcBusy)return;
    if(value==='pc'&&echoModeSupported()){selectPC(true);return}
    if(pcSelected)selectPC(false);
    if(!live.state.connected||live.state.error)return;
    if(value==='echo'&&echoModeSupported())openOverlay('devices',prefs.echoDeviceId?'echo-transfer':'echo-bind');
    else if(value==='wifi')openOverlay('devices','wifi');
  }else if(pcSelected)pcCommand(action);
  else if(action==='save')openSpotifySavePicker();
  else live.command(action,value);
  return
}playback=music.reduce(playback,action,value);if(active==='spotify')updateSpotify();else if(active==='home')updateHomeSampleSpotify();schedule()}
let deviceRequest=0;
function syncLiveMode(){
  if(!liveEnabled)return;
  for(const select of screen.querySelectorAll('select[data-mode]')){
    const echo=select.querySelector('option[value=echo]');
    if(echo)echo.textContent=echoModeSupported()?(prefs.echoDeviceId?'Echo':'Echo · set up'):'Echo · paired display only';
    select.value=liveMode();
    select.disabled=live.pending||remoteVolumeBusy||pcBusy||(!echoModeSupported()&&(!live.state.connected||!!live.state.error));
  }
  syncThemedSelects();
}
function renderDevices(purpose='all'){
  if(liveEnabled){
    const request=++deviceRequest,host=$('devices');
    const valid=()=>overlay==='devices'&&request===deviceRequest;
    const title=purpose==='echo-bind'?'Choose your Echo Show':purpose==='wifi'?'Wi-Fi playback devices':'Playback devices';
    const reset=()=>{
      host.replaceChildren();
      const header=document.createElement('header');header.textContent=title;
      const close=document.createElement('button');close.dataset.close='';close.setAttribute('aria-label','Close playback devices');close.textContent='×';header.append(close);host.append(header);return close;
    };
    const note=text=>{const p=document.createElement('p');p.className='device-note';p.textContent=text;host.append(p)};
    const bind=()=>{const b=document.createElement('button');b.dataset.echoBind='';b.textContent='Configure Echo device';host.append(b)};
    const openSpotify=()=>{
      if(!nativeSpotifyLaunch||!echoModeSupported())return;
      const a=document.createElement('a');a.className='device-option native-spotify-launch';
      a.href='/__desk_open_spotify';a.textContent='Open Spotify';host.append(a);
      note('After Spotify opens, return Home using Android navigation, then select Echo again.');
    };
    const retryEcho=()=>{
      const b=document.createElement('button');b.className='device-option';
      b.textContent='Retry Echo connection';b.addEventListener('click',()=>renderDevices('echo-transfer'));host.append(b);
    };
    reset();note(purpose==='echo-transfer'?'Finding your Echo Show…':'Loading…');
    live.devices().then(list=>{
      if(!valid())return;
      const close=reset();
      if(purpose==='echo-transfer'){
        if(echoDeviceAvailable(list,prefs.echoDeviceId)&&!live.pending&&live.state.connected&&!live.state.error){
          const id=prefs.echoDeviceId;closeOverlay(false);
          if(live.state.deviceId!==id||live.state.inactive)live.command('device',id);
          else renderLiveState();
          return;
        }
        note('Saved Echo device is unavailable. Open Spotify on the Echo Show, or configure the device again if its ID changed.');
        openSpotify();retryEcho();bind();close.focus();return;
      }
      if(purpose==='echo-bind')note('Select only the Spotify device that is physically your Echo Show. This selection is remembered on this display and transfers playback to it.');
      const rows=purpose==='wifi'?list.filter(d=>d.id!==prefs.echoDeviceId):list;
      if(!rows.length)note('No available Spotify devices. Open Spotify on your target device.');
      if(purpose==='echo-bind'||purpose==='all')openSpotify();
      for(const d of rows){
        const b=document.createElement('button');b.className='device-option';
        b.dataset.liveDevice=d.id||'';b.disabled=!normaliseEchoDevice(d.id)||d.restricted;
        if(purpose==='echo-bind')b.dataset.bindEcho='';
        b.setAttribute('aria-pressed',String(d.active));
        const name=document.createElement('span');name.className='device-name';name.textContent=d.name+(d.id&&d.id===prefs.echoDeviceId?' · Echo Show':'')+(d.restricted?' · Restricted':'');b.append(name);
        if(d.active)b.insertAdjacentHTML('beforeend',selectionMark);
        host.append(b)
      }
      close.focus()
    }).catch(()=>{if(valid()){const close=reset();note('Could not load devices. Check Spotify connection.');close.focus()}});
    return
  }
  $('devices').innerHTML='<header>Playback devices<button data-close aria-label="Close playback devices">×</button></header><p class="device-note">Sample devices only · no Spotify connection</p>'+music.devices(playback.mode).map(d=>'<button class="device-option" data-device="'+d+'" aria-pressed="'+(d===playback.device)+'">'+icon('system')+'<span class="device-name">'+d+'</span>'+(d===playback.device?selectionMark:'')+'</button>').join('')}

function updateHomeWeather(){
  const label=$('homeWeatherLabel'),reading=$('homeWeatherReading');if(!label||!reading)return;
  const status=weather.enabled?(weather.status==='fresh'?'':weather.status==='stale'?'Stale forecast':'Weather unavailable'):'Sample forecast';
  label.hidden=!status&&prefs.homeHeadings==='off';homeText('homeWeatherLabel',status||'Weather · Bournemouth');
  const key=[weather.current.condition,prefs.weatherIcons].join('|');
  if(reading.dataset.key!==key||!$('homeWeatherText')){
    reading.dataset.key=key;reading.innerHTML='<span class="home-weather-main">'+weather.icon(weather.current.condition,prefs.weatherIcons)+'<span id="homeWeatherTemp"></span></span><span class="home-marquee"><span id="homeWeatherText"></span></span>';
    if(homeMarqueeObserver)homeMarqueeObserver.observe(reading.querySelector('.home-marquee'));
  }
  homeText('homeWeatherTemp',weather.current.temp+'°');homeText('homeWeatherText',weather.conditions[weather.current.condition]);queueHomeMarquees();
}
function weatherRows(){return selectRow('Forecast duration','weatherDays',[['3','3 days'],['5','5 days'],['7','7 days']])+selectRow('Weather icons','weatherIcons',[['colour','Colour'],['outline','Outline']])}
function weatherHours(hours,detail=false){
 return hours.map((h,i)=>{
 const label=h.day===1&&(i===0||hours[i-1].day!==h.day)?'Tomorrow':h.day>1&&(i===0||hours[i-1].day!==h.day)?weather.dayLabel(h.day):'';
 const tag=detail?'div':'button',attr=detail?'':' data-hour-day="'+h.day+'" aria-label="'+(label?label+' ':'')+h.time+' details"';
 return '<'+tag+' class="hour-card"'+attr+'><span class="hour-date">'+(label||'&nbsp;')+'</span><span>'+h.time+'</span>'+weather.icon(h.condition,prefs.weatherIcons)+'<strong>'+h.temp+'°</strong><small>Rain '+h.rain+'%</small></'+tag+'>';
 }).join('');
}
function renderWeather(resetScroll=false){
 const w=weather.current, days=weather.forecast(prefs.weatherDays), sym=c=>weather.icon(c,prefs.weatherIcons);
 screen.dataset.weatherCondition=w.condition;
 const previousScroll=resetScroll?0:($('forecastDays')?.scrollLeft||0);
 const stats=[['Feels like',w.feels+'°C'],['Rain today',w.rain+'%'],['Humidity',w.humidity+'%'],['Sunrise',w.sunrise],['Sunset',w.sunset]];
 const isHourly=weatherView==='hourly';
 page.innerHTML='<div class="weather-title"><span>BOURNEMOUTH</span><small>'+(weather.enabled?weather.label():'Sample forecast')+'</small></div><section class="weather-current">'+sym(w.condition)+'<div><div class="weather-temp">'+w.temp+'°</div><div class="weather-condition">'+weather.conditions[w.condition]+'</div></div></section><section class="weather-stats">'+stats.map(([label,value])=>'<div><span>'+label+'</span><strong>'+value+'</strong></div>').join('')+'</section><div class="forecast-heading weather-forecast-heading"><select id="weatherView" aria-label="Forecast view"><option value="hourly" '+(isHourly?'selected':'')+'>Hourly</option><option value="daily" '+(!isHourly?'selected':'')+'>Daily</option></select><span>'+(isHourly?'NEXT 24 HOURS':days.length+'-DAY FORECAST')+'</span></div><div id="forecastDays" tabindex="0" class="forecast-days '+(isHourly?'forecast-hours':'')+'" aria-label="'+(isHourly?'Upcoming hourly forecast':'Daily forecast')+'">'+(isHourly?weatherHours(weather.hourly(0)):days.map((d,i)=>'<button class="forecast-day" data-weather-day="'+i+'"><span>'+weather.dayLabel(i)+'</span>'+sym(i===0?w.condition:d.condition)+'<strong>'+(i===0?w.temp+'° <small>'+(weather.status==='stale'?'Last':'Now')+'</small>':d.high+'° <small>/ '+d.low+'°</small>')+'</strong><small>Rain '+d.rain+'%</small></button>').join(''))+'</div>';
 if($('forecastDays'))$('forecastDays').scrollLeft=previousScroll;
}
function renderWeatherDetails(keepScroll=false){
 const previousScroll=keepScroll?($('detailHours')?.scrollLeft||0):0;
 const d=weather.summary(weatherDay);if(!d){$('weatherDetails').innerHTML='<header>Forecast unavailable<button data-close aria-label="Close">×</button></header><p>No forecast data available.</p>';return;}
 const today=weatherDay===0,sym=c=>weather.icon(c,prefs.weatherIcons);
 const stats=today?[['Daily high',d.high+'°'],['Daily low',d.low+'°'],['Feels like',d.feels+'°'],['Humidity',d.humidity+'%'],['Sunrise',weather.current.sunrise],['Sunset',weather.current.sunset]]:[['Daily high',d.high+'°'],['Daily low',d.low+'°'],['Rain chance',d.rain+'%'],...(weather.enabled?[['Sunrise',d.sunrise],['Sunset',d.sunset]]:[])];
 $('weatherDetails').innerHTML='<header>'+weather.fullDate(weatherDay)+'<button data-close aria-label="Close forecast details">×</button></header><div class="weather-detail-summary">'+sym(d.condition)+'<div><strong>'+(today?d.temp+'°':d.high+'° / '+d.low+'°')+'</strong><span>'+(today?(weather.status==='stale'?'Last update · ':'Current · '):'Forecast · ')+weather.conditions[d.condition]+'</span></div><div class="detail-rain"><span>'+(today?'Rain today':'Rain chance')+'</span><strong>'+d.rain+'%</strong></div></div><div class="forecast-heading"><span>'+(today?'NEXT 24 HOURS':'HOURLY FORECAST')+(weather.enabled?' · '+weather.label():' · SAMPLE')+'</span> </div><div id="detailHours" tabindex="0" class="hourly-days" aria-label="Hourly forecast">'+weatherHours(weather.hourly(weatherDay),true)+'</div><div class="weather-detail-stats">'+stats.map(([label,value])=>'<div><span>'+label+'</span><strong>'+value+'</strong></div>').join('')+'</div>';
 if($('detailHours'))$('detailHours').scrollLeft=previousScroll;
}


// Glucose: reuse original renderer verbatim. No live data, network or credential storage.
function glucoseSelect(key,label,options,value){
 return '<select data-glucose-control="'+key+'" aria-label="'+label+'">'+options.map(([v,t])=>'<option value="'+v+'" '+(String(value)===String(v)?'selected':'')+'>'+t+'</option>').join('')+'</select>';
}
const glucoseViews=[['live','LIVE'],['graph','GRAPH'],['both','BOTH']];
const glucoseRanges=[1,3,6,12,24].map(h=>[h,h+'h']);
const glucoseScales=[['auto','AUTO'],['fixed','FULL']];
function glucoseRows(includeGraph){
 const row=(label,control)=>'<div class="setting"><label>'+label+'</label>'+control+'</div>';
 return selectRow('View','glucoseView',glucoseViews)+selectRow('Background','glucoseBackground',[['green','Green'],['dynamic','Dynamic colours'],['theme','Global theme']])+
 (includeGraph&&prefs.glucoseView!=='live'?row('Graph duration',glucoseSelect('hours','Graph duration',glucoseRanges,glucoseHours))+row('Graph scale',glucoseSelect('scale','Graph scale',glucoseScales,glucoseScale)):'')+
 (glucoseLive.enabled?'':row('Sample scenario',glucoseSelect('scenario','Sample scenario',[['low','Low sample'],['range','In-band sample'],['above','Above-band sample'],['high','High sample']],glucoseScenario)));
}
function changeGlucose(key,value){
 if(key==='view'&&glucoseViews.some(([v])=>v===value)){prefs.glucoseView=value;save()}
 else if(key==='hours'&&[1,3,6,12,24].includes(Number(value)))glucoseHours=Number(value);
 else if(key==='scale'&&['auto','fixed'].includes(value))glucoseScale=value;
 else if(!glucoseLive.enabled&&key==='scenario'&&['low','range','above','high'].includes(value)){glucoseScenario=value;glucoseData=glucosePreview.make(value);apply()}
 else return;
 if(active==='glucose'){
   if(key==='hours'||key==='scale'){
     for(const el of page.querySelectorAll('[data-glucose-control="'+key+'"]'))el.value=value;
     paintGlucose();
   }else renderGlucose();
 }
 if(key==='view'&&overlay==='quick')renderQuick();
}
let glucoseObserver=null;
function paintGlucose(){
 const svg=$('glucosePlot');if(!svg||active!=='glucose')return;
 const width=Math.max(320,Math.round(svg.getBoundingClientRect().width||700));
 const result=window.DeskGlucoseChart.render(glucoseData.readings,{hours:glucoseHours,endTime:glucoseData.endTime,scale:glucoseScale,width});
 svg.setAttribute('viewBox','0 0 '+result.width+' 196');
 svg.innerHTML=result.svg;
 svg.setAttribute('aria-label',(glucoseLive.enabled?'Received ':'Synthetic ')+glucoseHours+'-hour glucose graph, display band 4 to 7 mmol/L, local time axis');const empty=$('glucoseEmpty');if(empty)empty.hidden=!result.noData;
}
// Fixed SVG paths keep trend arrows thick and legible, independent of the font.
function glucoseTrendIcon(arrow){
 const directions={'↑':[0,'Rising'],'↑↑':[0,'Rising rapidly'],'↗':[45,'Rising gradually'],'→':[90,'Steady'],'↘':[135,'Falling gradually'],'↓':[180,'Falling'],'↓↓':[180,'Falling rapidly']};
 if(!Object.prototype.hasOwnProperty.call(directions,arrow))return null;
 const [rotation,label]=directions[arrow],double=arrow.length===2;
 const path='<path d="M12 20V4M5 11l7-7 7 7" transform="rotate('+rotation+' 12 12)"/>';
 const shapes=double?'<g transform="translate(0 0)">'+path+'</g><g transform="translate(18 0)">'+path+'</g>':path;
 return {label,double,svg:'<svg viewBox="0 0 '+(double?42:24)+' 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">'+shapes+'</svg>'};
}
function renderGlucoseTrend(el,arrow){
 if(!el)return;
 const icon=glucoseTrendIcon(arrow);
 el.hidden=!icon;
 if(!icon){el.removeAttribute('aria-label');el.removeAttribute('data-double');el.replaceChildren();delete el.dataset.trend;return}
 if(el.dataset.trend===arrow)return;
 el.dataset.trend=arrow;el.dataset.double=String(icon.double);
 el.setAttribute('role','img');el.setAttribute('aria-label',icon.label);el.innerHTML=icon.svg;
}
function updateHomeGlucose(){
 const label=$('homeGlucoseLabel'),reading=$('homeGlucose');if(!label||!reading)return;
 const s=glucoseData,shown=s.status==='live'||s.status==='sample';
 screen.dataset.glucoseBand=glucosePreview.theme(s.latest?.mmol,s.status);
 label.hidden=s.status==='live'&&prefs.homeHeadings==='off';
 label.textContent=s.status==='sample'?'Glucose · sample':s.status==='live'?'Glucose':'Glucose · not live';
 const available=!!(shown&&s.latest);
 homeText('homeGlucoseNumber',available?s.latest.mmol.toFixed(1):'Not live');
 const trend=$('homeGlucoseTrend'),arrow=available?s.latest.arrow||'':'';
 renderGlucoseTrend(trend,arrow);
 reading.dataset.available=String(available);
}
function glucoseAge(){
 const s=glucoseData,p=s.latest;if(!p)return 'No reading available';
 const time=new Date(p.timestamp).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
 if(s.status==='sample')return 'Sample · '+time;
 const age=Math.max(0,Math.floor((Date.now()-p.timestamp)/60000));
 return (s.status==='stale'?'Last reading · ':'Updated ')+(age<1?'less than 1 min ago':age+' min ago')+' · '+time;
}
function updateGlucoseReading(){
 const s=glucoseData,p=s.latest,status=$('glucoseStatus');
 screen.dataset.glucoseBand=glucosePreview.theme(p?.mmol,s.status);
 if(status){status.textContent=glucoseLive.label(s.status)+(s.status==='stale'&&p?' · '+Math.floor(s.ageSeconds/60)+' min old':'');status.dataset.status=s.status}
 const value=$('glucoseValue'),arrow=$('glucoseArrow'),age=$('glucoseAge');
 if(value)value.textContent=p?p.mmol.toFixed(1):'--';
 renderGlucoseTrend(arrow,s.status==='stale'?'':p?.arrow||'');
 if(age)age.textContent=glucoseAge();
}
function renderGlucose(){
 if(glucoseObserver){glucoseObserver.disconnect();glucoseObserver=null}
 const view=prefs.glucoseView;
 const reading='<section class="glucose-card glucose-reading"><div class="glucose-number"><strong id="glucoseValue">--</strong><span id="glucoseArrow" class="glucose-arrow" aria-label="Source trend"></span></div><span class="glucose-unit">mmol/L</span><small id="glucoseAge"></small></section>';
 const graph='<section class="glucose-card glucose-graph"><div class="glucose-chart-controls">'+glucoseSelect('hours','Graph duration',glucoseRanges,glucoseHours)+glucoseSelect('scale','Graph scale',glucoseScales,glucoseScale)+'</div><svg id="glucosePlot" role="img" preserveAspectRatio="xMidYMid meet"></svg><div id="glucoseEmpty" class="glucose-empty" hidden>No readings in this period</div></section>';
 page.innerHTML='<div class="glucose-header"><span id="glucoseStatus" class="glucose-sample" role="status"></span>'+glucoseSelect('view','Glucose view',glucoseViews,view)+'</div><div class="glucose-layout" data-view="'+view+'">'+(view==='graph'?'':reading)+(view==='live'?'':graph)+'</div><div class="glucose-footer">NOT FOR TREATMENT · Use the Libre app for decisions and alarms.</div>';
 updateGlucoseReading();paintGlucose();
 if($('glucosePlot')&&typeof ResizeObserver!=='undefined'){
   let previous=0;glucoseObserver=new ResizeObserver(entries=>{
     const width=Math.round(entries[0].contentRect.width);
     if(width&&width!==previous){previous=width;paintGlucose()}
   });
   glucoseObserver.observe($('glucosePlot'));
 }
}
function updateLiveGlucose(){
 if(!glucoseLive.enabled)return;
 glucoseData=glucoseLive.data;
 if(active==='home')updateHomeGlucose();
 if(active==='glucose'){updateGlucoseReading();paintGlucose()}
}

const albumPalette=window.EchoAlbumPalette.createController(document,(colors,url)=>{
  screen.style.setProperty('--album-color',colors.base);
  screen.style.setProperty('--album-dark',colors.dark);
  screen.style.setProperty('--album-image',url?'url('+JSON.stringify(url)+')':'none');
});
function renderLiveState(){
 syncLiveMode();
 syncSpotifyMini();
 if(active==='spotify')syncQueue(live.state);
 if(pcSelected){renderPCState();syncLyricsView(pcState);return}
const s=live.state;if(active==='home')updateHomeSpotify(s);
if(active!=='spotify'||!$('album'))return;
const text=(id,v)=>{const el=$(id);if(el.textContent!==v)el.textContent=v};
text('playStatus',!s.connected?'NOT CONNECTED':s.error?'UNAVAILABLE':live.pendingTrack?'CHANGING TRACK…':(live.pending||live.syncing)?(s.playing?'PLAYING · SYNCING':'PAUSED · SYNCING'):s.inactive?(s.recovery==='recent'?'PAUSED · LAST DEVICE':s.recovery==='verified'?'PAUSED · DEVICE AVAILABLE':s.title?'LAST TRACK · DEVICE UNAVAILABLE':'NO ACTIVE PLAYBACK'):s.playing?'NOW PLAYING':s.title?'PAUSED':'NO ACTIVE PLAYBACK');
homeText('songTitle',s.title||'No music playing');homeText('songArtist',s.artist||'Start Spotify on your Xbox, phone or PC');
text('duration',music.time(s.duration||0));
const seek=$('seek');seek.max=s.duration||1;seek.disabled=live.pending||s.inactive||!!s.error||!s.controllable||!s.duration||!!s.disallows?.seeking;updateLiveProgress();
const album=$('album');if(album.dataset.url!==(s.art||'')||!album.firstChild){
  const art=s.art||'';album.dataset.url=art;
  albumPalette.mount(album,art,()=>active==='spotify'&&$('album')===album&&album.dataset.url===art);
}
const p=$('playToggle'),playLabel=s.playing?'Pause':'Play';if(p.getAttribute('aria-label')!==playLabel||!p.firstChild){p.innerHTML=transportIcon(s.playing?'pause':'play');p.setAttribute('aria-label',playLabel)}
$('shuffle').setAttribute('aria-pressed',String(!!s.shuffle));$('repeat').setAttribute('aria-pressed',String(!!s.repeat&&s.repeat!=='off'));$('repeatOne').hidden=s.repeat!=='track';$('repeat').setAttribute('aria-label','Repeat: '+(s.repeat||'off'));
const save=$('saveSong'),saved=spotifyPickerSaved(s),saveLabel=saved?'Manage saved song':'Save song';if(save.getAttribute('aria-label')!==saveLabel||!save.firstChild){save.innerHTML=transportIcon(saved?'saved':'save');save.setAttribute('aria-label',saveLabel)}save.setAttribute('aria-pressed',String(saved));save.disabled=live.pending||s.inactive||!/^spotify:track:[A-Za-z0-9]{22}$/.test(s.uri||'')||!s.connected||!!s.error;
for(const b of page.querySelectorAll('[data-music]')){if(b===save)continue;const key={toggle:s.playing?'pausing':'resuming',previous:'skipping_prev',next:'skipping_next',shuffle:'toggling_shuffle',repeat:'toggling_repeat_context'}[b.dataset.music];b.disabled=live.pending||!!s.error||!s.controllable||!!s.disallows?.[key]}
text('deviceLabel',s.device||'Select device');$('deviceSelect').disabled=live.pending||!s.connected||!!s.error;
const err=$('liveError');err.replaceChildren();if(!s.connected){if(document.documentElement.dataset.deviceGateway==='1'){const a=document.createElement('span');a.className='live-link';a.textContent='Connect Spotify from the private admin dashboard.';err.append(a)}else{const a=document.createElement('a');a.href='/spotify/login';a.className='live-link';a.textContent='Connect Spotify';err.append(a)}}if(s.error||live.message){const span=document.createElement('span');span.textContent=' '+(live.message||s.error);err.append(span)}
 syncLyricsView(s);
}
function renderPCState(){
 const s=pcState;if(active==='home')updateHomeSpotify({...s,inactive:!s.hasPlayback},'pc');
 if(active!=='spotify'||!$('album'))return;
 const text=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value};
 text('playStatus',!s.connected?'PC · DISCONNECTED':pcBusy?'PC · UPDATING…':!s.hasPlayback?'PC · NO PLAYBACK':s.playing?'PC · NOW PLAYING':'PC · PAUSED');
 homeText('songTitle',s.title||'No music playing');
 homeText('songArtist',s.artist||'Start media on your PC');
 text('duration',music.time(Math.floor((s.durationMs||0)/1000)));
 const seek=$('seek');seek.max=Math.max(1,(s.durationMs||0)/1000);seek.disabled=true;
 const album=$('album'),art=window.EchoAlbumPalette.approvedUrl(s.art);if(album.dataset.url!==art||!album.firstChild){album.dataset.url=art;albumPalette.mount(album,art,()=>pcSelected&&active==='spotify'&&$('album')===album&&album.dataset.url===art)}
 const play=$('playToggle'),label=s.playing?'Pause':'Play';if(play.getAttribute('aria-label')!==label||!play.firstChild){play.innerHTML=transportIcon(s.playing?'pause':'play');play.setAttribute('aria-label',label)}
 $('shuffle').setAttribute('aria-pressed',String(s.shuffle===true));
 $('repeat').setAttribute('aria-pressed',String(s.repeat==='Playlist'||s.repeat==='Track'));
 $('repeat').setAttribute('aria-label','Repeat: '+(s.repeat||'unavailable'));$('repeatOne').hidden=s.repeat!=='Track';
 const save=$('saveSong'),saveLabel=s.saved===true?'Remove saved song':'Save song';
 if(save.getAttribute('aria-label')!==saveLabel||!save.firstChild){save.innerHTML=transportIcon(s.saved===true?'saved':'save');save.setAttribute('aria-label',saveLabel)}
 save.setAttribute('aria-pressed',String(s.saved===true));
 for(const b of page.querySelectorAll('[data-music]'))b.disabled=!pcActionAvailable(b.dataset.music);
 text('deviceLabel','PC · system volume '+(Number.isInteger(s.volume)?s.volume+'%':'unavailable'));$('deviceSelect').disabled=true;
 text('liveError',s.connected?(pcMessage||(s.canControl||pcBusy?'PC media session · local controls':'PC controls unavailable · check companion')):s.error||'PC companion unavailable');
 updateLiveProgress();
}
function updateLiveProgress(){if(document.hidden)return;if(active==='spotify'&&spotifyBrowserOpen){updateSpotifyMiniProgress();return}if(lyricsOpen&&active==='spotify'){updateLyricsHighlight();return}if(active==='home'){updateHomeProgress();return}if(!liveEnabled||active!=='spotify'||!$('seek')||seeking)return;const pos=pcSelected?pcPosition():live.position(),seek=$('seek');if(seek.value!==String(Math.floor(pos)))seek.value=Math.floor(pos);const elapsed=music.time(Math.floor(pos));if($('elapsed').textContent!==elapsed)$('elapsed').textContent=elapsed;}
// A single progress timer, only while the live progress UI actually exists.
let liveProgressTimer=null;
function syncLiveProgressTimer(){
  const wanted=liveEnabled&&!document.hidden&&((active==='spotify'&&!spotifyBrowserOpen&&!!$('seek'))||spotifyMiniVisible()||(active==='home'&&!!$('homeProgress')));
  if(!wanted){
    if(liveProgressTimer!==null){clearInterval(liveProgressTimer);liveProgressTimer=null}
    return;
  }
  updateLiveProgress();
  if(liveProgressTimer===null)liveProgressTimer=setInterval(updateLiveProgress,200);
}
// Theme-native dropdowns: retain real selects as internal state and dispatch the same
// change event as before. No native Android select picker is exposed to touch.
screen.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.pointerType==='pen'||e.pointerType==='mouse')screen.dataset.input='touch'},true);
screen.addEventListener('keydown',e=>{if(!['Shift','Control','Alt','Meta'].includes(e.key))screen.dataset.input='keyboard'},true);
const themedSelectButtons=new WeakMap();
let themedSelectOpen=null,lastSpotifyPoll=0,weatherRenderDeferred=false;
function syncThemedSelects(){
  if(themedSelectOpen&&(!themedSelectOpen.select.isConnected||themedSelectOpen.select.disabled))closeThemedSelect(false);
  for(const select of screen.querySelectorAll('select')){
    let trigger=themedSelectButtons.get(select);
    if(!trigger){
      trigger=document.createElement('button');trigger.type='button';
      trigger.className='themed-select';trigger.setAttribute('aria-haspopup','dialog');
      const text=document.createElement('span'),chevron=document.createElement('span');
      chevron.className='themed-select-chevron';chevron.setAttribute('aria-hidden','true');chevron.innerHTML=dropdownChevron;
      trigger.append(text,chevron);
      trigger.addEventListener('click',e=>{e.stopPropagation();openThemedSelect(select,trigger)});
      select.hidden=true;select.tabIndex=-1;select.setAttribute('aria-hidden','true');
      select.after(trigger);themedSelectButtons.set(select,trigger);
    }
    const label=select.getAttribute('aria-label')||'Select option',option=select.selectedOptions[0];
    const name=option?option.textContent:label;
    if(trigger.firstChild.textContent!==name)trigger.firstChild.textContent=name;
    const accessible=label+': '+name;
    if(trigger.getAttribute('aria-label')!==accessible)trigger.setAttribute('aria-label',accessible);
    trigger.setAttribute('aria-expanded',String(themedSelectOpen?.select===select));
    if(trigger.disabled!==select.disabled)trigger.disabled=select.disabled;
  }
}
function closeThemedSelect(restore=true){
  const current=themedSelectOpen;if(!current)return;
  themedSelectOpen=null;
  current.panel.remove();current.backdrop.remove();
  current.trigger.setAttribute('aria-expanded','false');
  if(restore&&current.trigger.isConnected&&!current.trigger.disabled)current.trigger.focus({preventScroll:true});
  schedule();
  if(weatherRenderDeferred){weatherRenderDeferred=false;queueMicrotask(()=>{if(active==='weather'&&!themedSelectOpen){renderWeather();if(overlay==='weather')renderWeatherDetails(true)}else if(active==='weather')weatherRenderDeferred=true})}
}
function openThemedSelect(select,trigger){
  if(select.disabled||!select.isConnected)return;
  if(queueJump)queueJump.cancelled=true;
  closeThemedSelect(false);clearTimeout(timer);
  const backdrop=document.createElement('div');backdrop.className='themed-select-shade';
  const panel=document.createElement('section');panel.className='overlay themed-select-panel';
  panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');
  const label=select.getAttribute('aria-label')||'Select option';panel.setAttribute('aria-label',label);
  const header=document.createElement('header');header.textContent=label;
  const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Close '+label);
  close.addEventListener('click',()=>closeThemedSelect());header.append(close);panel.append(header);
  const choices=document.createElement('div');choices.className='themed-select-options';
  for(const [i,option] of Array.from(select.options).entries()){
    const button=document.createElement('button');button.type='button';button.className='device-option themed-select-option';
    button.disabled=option.disabled||!!option.closest('optgroup')?.disabled;
    button.setAttribute('aria-pressed',String(i===select.selectedIndex));
    const name=document.createElement('span');name.textContent=option.textContent;button.append(name);
    if(i===select.selectedIndex)button.insertAdjacentHTML('beforeend',selectionMark);
    button.addEventListener('click',()=>{
      if(!select.isConnected||select.disabled||button.disabled){closeThemedSelect(false);return}
      const changed=i!==select.selectedIndex;
      closeThemedSelect();
      if(changed||select.hasAttribute('data-mode')){select.selectedIndex=i;select.dispatchEvent(new Event('change',{bubbles:true}))}
      syncThemedSelects();
    });
    choices.append(button);
  }
  panel.append(choices);
  backdrop.addEventListener('click',e=>{e.stopPropagation();closeThemedSelect()});
  panel.addEventListener('click',e=>e.stopPropagation());
  panel.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeThemedSelect();return}
    const focusable=Array.from(panel.querySelectorAll('button:not(:disabled)'));
    const index=focusable.indexOf(document.activeElement);
    if(e.key==='ArrowDown'||e.key==='ArrowUp'||e.key==='Tab'){
      e.preventDefault();e.stopPropagation();
      const step=e.key==='ArrowUp'||(e.key==='Tab'&&e.shiftKey)?-1:1;
      focusable[(index+step+focusable.length)%focusable.length]?.focus();
    }
  });
  themedSelectOpen={select,trigger,panel,backdrop};
  screen.append(backdrop,panel);trigger.setAttribute('aria-expanded','true');
  (choices.querySelector('[aria-pressed=true]:not(:disabled)')||choices.querySelector('button:not(:disabled)')||close).focus({preventScroll:true});
}
// Observe only structural select changes, not every progress/clock update.
const themedSelectObserver=new MutationObserver(records=>{
  const containsSelect=node=>node.nodeType===1&&(node.matches('select')||!!node.querySelector('select'));
  if(records.some(r=>r.type==='attributes'?r.target.matches('select,option'):r.target.matches?.('select,option')||[...r.addedNodes,...r.removedNodes].some(containsSelect)))syncThemedSelects();
});
themedSelectObserver.observe(screen,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','selected']});
// Read-only navigation mailbox on the paired gateway. Only the native Echo
// display consumes it; normal browsers and sample previews never poll.
const deskNavSeenKey='echo-desk-last-navigation-v1';
let deskNavSeen='',deskNavBusy=false;
try{deskNavSeen=localStorage.getItem(deskNavSeenKey)||''}catch{}
async function pollDeskNavigation(){
  if(deskNavBusy||document.hidden||!nativeBrightness||!liveEnabled||document.documentElement.dataset.deviceGateway!=='1')return;
  deskNavBusy=true;
  try{
    const response=await fetch('/api/desk/navigation',{cache:'no-store',headers:{'X-Desk-Preview':'1'}});
    if(!response.ok)return;
    const command=(await response.json()).command;
    if(document.hidden||!command||typeof command.id!=='string'||!/^[a-f0-9]{32}$/.test(command.id)||command.id===deskNavSeen||
      !(command.page==='home'||enabledAppIds.includes(command.page)))return;
    navigate(command.page);
    deskNavSeen=command.id;
    try{localStorage.setItem(deskNavSeenKey,deskNavSeen)}catch{}
  }catch{}finally{deskNavBusy=false}
}
apply();renderPage();syncThemedSelects();setRail(true);
setInterval(pollDeskNavigation,3000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)pollDeskNavigation()});
document.addEventListener('visibilitychange',()=>{if(active==='f1'){if(document.hidden)stopSportsApp();else renderSportsApp()}});
document.addEventListener('visibilitychange',()=>{screen.dataset.homeVisible=String(!document.hidden);if(!document.hidden){clock();queueHomeMarquees();updateNightMode();if(liveEnabled)live.refresh(true);if(pcSelected)refreshPC()}else closeThemedSelect(false);if(document.hidden){if(autoLyricsOwned)setLyricsOpen(false);if(document.hidden)resetLyrics()}else syncLyricsView(pcSelected?pcState:live.state);syncLiveProgressTimer();if(document.hidden&&queueOpen)setQueueOpen(false)});
if(liveEnabled){$('demo').textContent=document.documentElement.dataset.deviceGateway==='1'?'':'LOCAL TEST · SECONDARY DISPLAY';screen.style.setProperty('--album-color','#40434c');screen.style.setProperty('--album-dark','#15171a');live.onChange=renderLiveState;live.refresh();setInterval(()=>{if(document.hidden||!(nativeVolumeRouting||['spotify','home','system'].includes(active)))return;const now=performance.now(),interval=active==='spotify'?2000:5000;if(now-lastSpotifyPoll>=interval){lastSpotifyPoll=now;live.refresh()}},1000);setInterval(()=>{if(pcSelected&&['spotify','home'].includes(active))refreshPC()},2000)}
setInterval(()=>{if(active==='calendar'&&!document.hidden)refreshCalendar();if(active==='system'&&!document.hidden)refreshSystem()},5000);
setInterval(()=>{clock();updateNightMode();if(active==='calendar'&&calendarToday!==calendarKey(new Date()))renderCalendar();if(!liveEnabled){playback=music.reduce(playback,'tick');if(active==='spotify'&&!overlay)updateSpotify();else if(active==='home'&&!document.hidden)updateHomeSampleSpotify()}},1000);

if(weather.enabled){weather.onChange=()=>{if(active==='home')updateHomeWeather();else if(active==='weather'){if(themedSelectOpen){weatherRenderDeferred=true;return}renderWeather();if(overlay==='weather')renderWeatherDetails(true)}};weather.refresh();setInterval(()=>{if(['home','weather'].includes(active)&&!document.hidden)weather.refresh()},15000);}

// Calendar grid: one month per deliberate vertical swipe, never scroll the agenda.
let calendarDrag=null,ignoreCalendarClick=false;
screen.addEventListener('pointerdown',e=>{
  ignoreCalendarClick=false;
  if(calendarDrag){if(e.pointerId!==calendarDrag.id)calendarDrag=null;return}
  if(active!=='calendar'||overlay||!e.isPrimary||e.button!==0||!e.target.closest('.cal-grid'))return;
  calendarDrag={id:e.pointerId,x:e.clientX,y:e.clientY,dragged:false};
},true);
window.addEventListener('pointermove',e=>{
  const d=calendarDrag;
  if(!d||d.id!==e.pointerId)return;
  if(active!=='calendar'||overlay){calendarDrag=null;return}
  if(!d.dragged&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>12){
    d.dragged=true;
    try{page.setPointerCapture(e.pointerId)}catch{}
  }
  if(d.dragged&&e.cancelable)e.preventDefault();
},{passive:false});
window.addEventListener('pointerup',e=>{
  const d=calendarDrag;
  if(!d||d.id!==e.pointerId)return;
  calendarDrag=null;
  if(active!=='calendar'||overlay)return;
  const dx=e.clientX-d.x,dy=e.clientY-d.y,action=calendarSwipeDirection(dx,dy);
  if(d.dragged||Math.hypot(dx,dy)>12)ignoreCalendarClick=true;
  if(action)calendarAction(action,false);
});
window.addEventListener('pointercancel',e=>{
  if(calendarDrag?.id===e.pointerId){calendarDrag=null;ignoreCalendarClick=true}
});
screen.addEventListener('click',e=>{
  if(ignoreCalendarClick&&e.detail!==0){ignoreCalendarClick=false;e.preventDefault();e.stopImmediatePropagation()}
},true);

// Forecast strips: native touch scrolling, mouse drag for desktop preview.
// Capture only after a horizontal drag threshold so ordinary card taps still open details.
let forecastDrag=null,ignoreForecastClick=false;
screen.addEventListener('pointerdown',e=>{
 ignoreForecastClick=false;
 forecastDrag=null;
 if(e.pointerType!=='mouse'||e.button!==0)return;
 const strip=e.target.closest('#forecastDays,#detailHours');
 if(!strip||strip.scrollWidth<=strip.clientWidth+1)return;
 forecastDrag={strip,id:e.pointerId,x:e.clientX,y:e.clientY,left:strip.scrollLeft,moved:false};
});
window.addEventListener('pointermove',e=>{
 const d=forecastDrag;if(!d||d.id!==e.pointerId)return;
 if(!d.strip.isConnected){forecastDrag=null;return}
 if(!(e.buttons&1)){finishForecastDrag(e);return}
 const dx=e.clientX-d.x,dy=e.clientY-d.y;
 if(!d.moved){
  if(Math.abs(dx)<7||Math.abs(dx)<Math.abs(dy))return;
  d.moved=true;d.strip.classList.add('forecast-dragging');
  try{d.strip.setPointerCapture(e.pointerId)}catch{}
 }
 e.preventDefault();d.strip.scrollLeft=d.left-dx;
},{passive:false});
function finishForecastDrag(e){
 const d=forecastDrag;if(!d||d.id!==e.pointerId)return;
 forecastDrag=null;
 if(d.moved){
  ignoreForecastClick=true;d.strip.classList.remove('forecast-dragging');
  if(d.strip.hasPointerCapture(e.pointerId))d.strip.releasePointerCapture(e.pointerId);
 }
}
window.addEventListener('pointerup',finishForecastDrag);
window.addEventListener('pointercancel',finishForecastDrag);
screen.addEventListener('click',e=>{
 if(ignoreForecastClick){ignoreForecastClick=false;e.preventDefault();e.stopImmediatePropagation()}
},true);
screen.addEventListener('keydown',e=>{
 if(!e.target.matches('#forecastDays,#detailHours')||!['ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();e.target.scrollBy({left:e.key==='ArrowLeft'?-180:180,behavior:'auto'});
});

if(glucoseLive.enabled){
 glucoseLive.onChange=updateLiveGlucose;
 glucoseLive.refresh();
 setInterval(()=>{if(['home','glucose'].includes(active)&&!document.hidden)glucoseLive.refresh()},15000);
 setInterval(()=>{if(['home','glucose'].includes(active))updateLiveGlucose()},10000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&['home','glucose'].includes(active)){updateLiveGlucose();glucoseLive.refresh()}});
}

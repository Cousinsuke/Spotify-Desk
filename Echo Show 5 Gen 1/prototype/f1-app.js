// Imported only when Formula 1 is opened.
const VIEWS=[['overview','Overview'],['standings','Standings'],['calendar','Calendar'],['results','Results']];
const CALENDAR=[['calendar','This season'],['calendar-next','Next season']];
const RESULTS=[['results','Race'],['qualifying','Qualifying'],['grid','Starting grid']];
const source='Jolpica F1 · published data';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dayFormat=new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'Europe/London'});
const timeFormat=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Europe/London'});
function dateLabel(row){
  if(row.start){const d=new Date(row.start);if(Number.isFinite(+d))return dayFormat.format(d)+' · '+timeFormat.format(d)}
  const d=new Date(row.date+'T12:00:00Z');return Number.isFinite(+d)?dayFormat.format(d)+' · Time TBC':'Time TBC';
}
export function countdown(start,now=Date.now()){
  if(!start||!Number.isFinite(Date.parse(start)))return 'Time TBC';
  const seconds=Math.max(0,Math.floor((Date.parse(start)-now)/1000));
  if(!seconds)return 'Race time reached';
  return Math.floor(seconds/86400)+'d '+String(Math.floor(seconds/3600)%24).padStart(2,'0')+'h '+String(Math.floor(seconds/60)%60).padStart(2,'0')+'m';
}
// Shared lifecycle contract: cancellation, generation protection, one timeout.
export function createSportsLifetime({request,render,visible,delay=setTimeout,cancel=clearTimeout,makeController=()=>new AbortController()}){
  let generation=0,timer=null,controller=null,closed=false;
  function clear(){generation++;if(timer!==null)cancel(timer);timer=null;if(controller)controller.abort();controller=null}
  function current(g){return !closed&&generation===g&&visible()}
  function schedule(g,fn,ms){if(current(g))timer=delay(()=>{timer=null;if(current(g))fn()},ms)}
  function open(view){
    if(closed||!visible())return;
    clear();const g=generation;
    render('loading',null,view);
    async function poll(attempt){
      if(!current(g))return;
      const c=makeController();controller=c;
      try{
        const result=await request(view,c.signal);
        if(!current(g))return;
        if(result.status==='pending'){
          if(attempt<24)schedule(g,()=>poll(attempt+1),1000);
          else render('error',{message:'F1 is taking too long. Try again.'},view);
        }else if(result.status==='ready'){
          render('ready',result,view);
          const tick=()=>{render('tick',null,view);if(Date.parse(result.races[0].start)>Date.now())schedule(g,tick,15000)};
          if(view==='overview'&&result.races?.[0]?.start&&Date.parse(result.races[0].start)>Date.now())schedule(g,tick,15000);
        }else render('error',result,view);
      }catch{if(current(g))render('error',{message:'F1 unavailable. Try again.'},view)}
      finally{if(controller===c)controller=null}
    }
    poll(0);
  }
  return {open,destroy(){closed=true;clear()}};
}
function rowList(rows,kind){
  if(!rows?.length)return '<p class="f1-empty">No published data available.</p>';
  return rows.map(r=>'<div class="f1-row"><span class="f1-pos">'+esc(r.position==='0'?'—':r.position)+'</span><div><strong>'+esc(r.name)+'</strong>'+(r.team?'<small>'+esc(r.team)+'</small>':'')+'</div><span class="f1-number">'+esc(kind==='standings'?r.points+' pts':r.detail||'')+'</span></div>').join('');
}
function content(data,view){
  if(view==='overview'){
    const race=data.races?.[0];
    if(!race)return '<div class="f1-overview"><div class="f1-card f1-next"><small>BETWEEN SEASONS</small><h2>Next race</h2><p>Upcoming schedule unavailable from the data providers.</p><button data-f1-view="calendar-next">Next season calendar</button></div><div class="f1-card f1-next"><h2>Last scheduled race</h2><p>'+esc(data.lastRace?.name||'No published race')+'</p><button data-f1-view="standings">Championship standings</button> <button data-f1-view="results">Race results</button></div></div>';
    return '<div class="f1-overview"><div class="f1-card f1-next"><small>NEXT GRAND PRIX · '+esc(race.season)+'</small><h2>'+esc(race.name)+'</h2>'+(race.circuit?'<p>'+esc(race.circuit)+'</p>':'')+'<p>'+esc(race.location)+'</p><strong class="f1-countdown" id="f1Countdown">'+esc(countdown(race.start))+'</strong><p>'+esc(dateLabel(race))+' UK time</p><button data-f1-view="standings">Championship standings</button></div><div class="f1-card f1-weekend"><h2>Race weekend</h2>'+race.sessions.map(s=>'<div class="f1-session"><strong>'+esc(s.name)+'</strong><span>'+esc(dateLabel(s))+'</span></div>').join('')+'</div></div>';
  }
  if(view==='calendar'||view==='calendar-next')return '<div class="f1-list-view"><h2>'+esc(data.year)+' season</h2><div class="f1-list" role="region" aria-label="Race calendar" tabindex="0">'+(data.races?.length?data.races.map(r=>'<div class="f1-row"><span class="f1-pos">'+esc(r.round)+'</span><div><strong>'+esc(r.name)+'</strong><small>'+esc(r.circuit||r.location)+'</small></div><span class="f1-number">'+esc(dateLabel(r))+'</span></div>').join(''):'<p class="f1-empty">No season schedule published.</p>')+'</div></div>';
  if(view==='standings')return '<div class="f1-standings"><div class="f1-card f1-scroll-card"><h2>Drivers · '+esc(data.year)+'</h2><div class="f1-scroll-body" role="region" aria-label="Driver standings" tabindex="0">'+rowList(data.drivers,'standings')+'</div></div><div class="f1-card f1-scroll-card"><h2>Constructors · '+esc(data.year)+'</h2><div class="f1-scroll-body" role="region" aria-label="Constructor standings" tabindex="0">'+rowList(data.constructors,'standings')+'</div></div></div>';
  return '<div class="f1-list-view"><h2>'+esc(data.race||'Latest published session')+'</h2>'+(view==='grid'?'<p class="f1-note">Published starting positions for the latest race result, not a predicted upcoming grid.</p>':'')+'<div class="f1-list" role="region" aria-label="Session results" tabindex="0">'+rowList(data.rows,view)+'</div></div>';
}
export function mountF1(root,{live,fetcher=fetch}={}){
  const host=document.createElement('section');host.className='f1-app';
  host.innerHTML='<header class="f1-header"><h1>Formula 1</h1><nav aria-label="F1 sections">'+VIEWS.map(([id,label])=>'<button data-f1-view="'+id+'">'+label+'</button>').join('')+'</nav></header><div class="f1-sub" hidden></div><div class="f1-content" role="region" aria-label="F1 information"></div><footer class="f1-footer"><small id="f1Source">'+source+'</small><button data-f1-refresh>Refresh</button></footer>';
  root.replaceChildren(host);
  const body=host.querySelector('.f1-content'),sub=host.querySelector('.f1-sub'),credit=host.querySelector('#f1Source');
  let view='overview',start=null,dead=false;
  const lifetime=createSportsLifetime({
    visible:()=>!dead&&!document.hidden&&host.isConnected,
    request:async(v,signal)=>{
      if(!live)return {status:'error',message:'Open the paired live dashboard to load real F1 data.'};
      const response=await fetcher('/api/sports/f1?view='+v,{cache:'no-store',credentials:'same-origin',headers:{'X-Desk-Preview':'1'},signal});
      if(!response.ok)throw Error('F1 request failed');
      return response.json();
    },
    render:(state,data,v)=>{
      if(state==='tick'){const node=host.querySelector('#f1Countdown');if(node){const value=countdown(start);if(node.textContent!==value)node.textContent=value}return}
      if(state==='loading'){body.dataset.view=v;start=null;credit.textContent=source;body.innerHTML='<p role="status" class="f1-empty">Loading F1…</p>';return}
      if(state==='error'){body.innerHTML='<p role="status" class="f1-empty">'+esc(data?.message||'F1 unavailable')+'</p>';return}
      start=v==='overview'?data.races?.[0]?.start:null;
      if(data.updated&&Number.isFinite(Date.parse(data.updated)))credit.textContent=(data.source?data.source+' · published data':source)+' · '+timeFormat.format(new Date(data.updated))+' UK';
      body.innerHTML=content(data,v);body.scrollTop=0;
    }
  });
  function select(v){
    if(!VIEWS.some(x=>x[0]===v)&&!RESULTS.some(x=>x[0]===v)&&!CALENDAR.some(x=>x[0]===v))return;
    view=v;const result=RESULTS.some(x=>x[0]===v),calendar=CALENDAR.some(x=>x[0]===v),tabs=result?RESULTS:calendar?CALENDAR:[];
    sub.hidden=!tabs.length;sub.innerHTML=tabs.map(([id,label])=>'<button data-f1-view="'+id+'" aria-pressed="'+(v===id)+'">'+label+'</button>').join('');
    for(const b of host.querySelectorAll('header [data-f1-view]'))b.setAttribute('aria-pressed',String(b.dataset.f1View===(result?'results':calendar?'calendar':v)));
    lifetime.open(v);
  }
  const click=e=>{const b=e.target.closest('button');if(!b||!host.contains(b))return;if(b.dataset.f1View)select(b.dataset.f1View);else if(b.hasAttribute('data-f1-refresh'))select(view)};
  host.addEventListener('click',click);select(view);
  return {destroy(){dead=true;lifetime.destroy();start=null;host.removeEventListener('click',click);host.remove()}};
}

'use strict';
const clone=x=>JSON.parse(JSON.stringify(x));
function loadDemo(){
  try { return window.PLAYGROUND_STATE || JSON.parse(localStorage.getItem('playground.v1')) || clone(window.SEED) }
  catch { return clone(window.SEED) }
}
let S=loadDemo();
function save(){
  const body=JSON.stringify(S);
  try {
    if(window.webkit?.messageHandlers?.persist) window.webkit.messageHandlers.persist.postMessage(body);
    else localStorage.setItem('playground.v1',body);
  } catch { toast('Session only · storage unavailable') }
}
const settings=()=>S.settings, me=()=>S.me;
const person=id=>id==='me'?S.me:S.people.find(p=>p.id===id);
const visible=id=>!!person(id)&&!person(id).restriction;
const available=()=>S.people.filter(p=>!p.restriction);
const event=(kind,id,more={})=>S.events.push({kind,id,at:Date.now(),...more});
const clock=()=>new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
const minAgo=m=>m<60?m+'m':Math.floor(m/60)+'h';
function dist(p){
  const m=p.distance||0;
  return settings().units==='Metric'?(m<1000?m+' m':(m/1000).toFixed(1)+' km'):
    m<305?Math.round(m*3.28084)+' ft':(m/1609).toFixed(1)+' mi';
}
function height(n){let i=Math.round(n/2.54);return settings().units==='Metric'?n+' cm':Math.floor(i/12)+'′ '+(i%12)+'″'}
function weight(n){return settings().units==='Metric'?n+' kg':Math.round(n*2.205)+' lbs'}
function matches(p,f){
  return Object.keys(f).every(k=>{
    const v=f[k]; if(!v||(Array.isArray(v)&&!v.length))return true;
    switch(k){
      case 'distance':return true;
      case 'star':return p.star;
      case 'now':return S.now[p.id];
      case 'album':return S.albums[p.id];
      case 'photos':return p.photos.length;
      case 'age':case 'weight':case 'height':return p[k]>=v[0]&&p[k]<=v[1];
      case 'unchatted':return !S.threads[p.id]||!S.threads[p.id].updated;
      case 'hosting':return S.now[p.id]?.hosting;
      case 'unread':return S.threads[p.id]?.unread;
      case 'met':case 'contender':return S.threads[p.id]?.[k];
      case 'media':return S.threads[p.id]?.items.some(m=>m.image)||S.albums[p.id];
      case 'video':return !!S.reels[p.id];
      default:return Array.isArray(v)?v.some(choice=>[p[k]].flat().includes(choice)):!!p[k];
    }
  });
}
function list(f){return available().filter(p=>matches(p,f))}
function filterActive(v){return Array.isArray(v)?v.length>0:!!v}
function flip(a,val,limit=Infinity){
  if(a.includes(val))a.splice(a.indexOf(val),1);
  else if(a.length<limit)a.push(val);
  else return false;
  return true;
}
function restrict(id,kind){
  let p=person(id); if(kind){p.restriction=kind;p.star=false}else delete p.restriction;
  if(kind&&(S.pair.partner===id||S.pair.target===id))S.pair={};
  if(kind&&S.groups.roof.members.includes(id))S.groups.roof.status='open';
  event(kind||'restore',id);save();
}
function thread(id){return S.threads[id]||(S.threads[id]={items:[],unread:0})}
function appendMessage(id,from,text,extra={}){
  const t=thread(id);t.items.push({from,text,time:clock(),...extra});t.updated=Date.now();
  t.summary=from==='me'?'You last wrote “'+text.slice(0,88)+'”':'His latest reply was “'+text.slice(0,88)+'”';
  save();
}
function canChat(id){return id==='roof'?S.flags.join&&S.groups.roof.status==='joined'&&S.groups.roof.members.every(visible):visible(id)}
function allowedPair(){return S.flags.together&&S.pair.accepted&&visible(S.pair.partner)}
function joinGroup(){
  const g=S.groups.roof;
  if(!S.flags.join||!g.members.every(visible)||g.status!=='pending'||g.capacity<=g.members.length)return false;
  g.status='joined';event('approved',g.host);
  if(!S.threads.roof)appendMessage('roof',g.host,'You’re in! I’ll be by the stairs in a blue shirt.');
  save();return true;
}
function sharedTap(id){
  if(!allowedPair()||!visible(id)||id===S.pair.partner||S.pair.target!==id||!S.pair.mine||!S.pair.theirs)return false;
  if(S.events.some(e=>e.kind==='joint'&&e.id===id&&e.with===S.pair.partner))return false;
  event('joint',id,{with:S.pair.partner});delete S.pair.target;S.pair.mine=false;S.pair.theirs=false;save();return true;
}
function resetDemo(){S=clone(window.SEED);save()}


function locate(name){
 const origin=S.hoods[name];if(!origin)return false;
 settings().location=name;
 for(const p of S.people)p.distance=Math.round(Math.hypot(p.xy[0]-origin[0],p.xy[1]-origin[1]));
 S.people.sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id));
 if(name!=='Current location')S.recents=[name,...S.recents.filter(n=>n!==name)].slice(0,5);
 save();return true;
}
function timerLeft(){return Math.max(0,Math.ceil(((S.now.me?.until||0)-Date.now())/60000))}
function currentPost(){return timerLeft()>0&&S.now.me.active}
function beginNow(){
 if(timerLeft())return true;
 if(settings().free<1)return false;
 settings().free--;S.now.me={text:'',active:true,hosting:false,accuracy:'Approximate',until:Date.now()+3600000};save();return true;
}
function nearNow(f){return list(f).filter(p=>S.now[p.id]).sort((a,b)=>a.distance-b.distance)}
function tapped(id){return S.events.some(e=>['tap','joint'].includes(e.kind)&&e.id===id)}
locate(settings().location);


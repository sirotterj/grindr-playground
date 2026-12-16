'use strict';
const el=s=>document.querySelector(s);
const safe=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=(id,size=23,extra='')=>`<svg class="ic ${extra}" width="${size}" height="${size}" aria-hidden="true"><use href="#${id}"/></svg>`;
const b=(a,content,cls='',label='')=>`<button class="${cls}" data-do="${safe(a)}" ${label?'aria-label="'+safe(label)+'"':''}>${content}</button>`;
const ib=(a,id,label,size=23,cls='')=>b(a,icon(id,size),'icon '+cls,label);
const dot='<i class="online"></i>', red='<i class="red"></i>';
const pill=(a,t,on=false)=>b(a,t,'chip'+(on?' selected':''));
const cta=(a,t,cls='')=>b(a,t,'cta '+cls);
const arrow=()=>icon('next',15,'gray');
const back=()=>ib('back','back','Back',22), close=()=>ib('close','close','Close',25);
const bar=(title,right='',left=back())=>`<header class="bar"><div>${left}</div><strong>${safe(title)}</strong><div>${right}</div></header>`;
const section=(title,items)=>`<section>${title?'<h3>'+safe(title)+'</h3>':''}${items}</section>`;
const row=(a,t,value='',note='',trail=arrow())=>b(a,`<span>${t}${note?'<small>'+note+'</small>':''}</span><span class="value">${value}${trail}</span>`,'row');
const sw=(on)=>`<i class="switch ${on?'on':''}"></i>`;
const toggle=(k,t,note='')=>row('switch:'+k,t,'',note,sw(settings()[k]));
const choose=(on)=>`<i class="check ${on?'checked':''}">${on?icon('check',15):''}</i>`;
const image=(file,cls='')=>{
  if(!file)return '';
  if(file.startsWith('#')){
    const [sheet,n]=file.slice(1).split('.').map(Number);
    return `<span class="photo sprite ${cls}"><span style="background-image:url(media/cast-${sheet}.png);background-size:500% 500%;background-position:${n%5*25}% ${Math.floor(n/5)*25}%"></span></span>`;
  }
  if(file.startsWith('@')){
    const n=+file.slice(1);
    return `<span class="photo sprite ${cls}"><span style="background-position:${n%3*50}% ${Math.floor(n/3)*50}%"></span></span>`;
  }
  return `<img class="photo ${cls}" alt="" src="media/${safe(file)}" draggable="false">`;
};
const avatar=(p,size=44,round=true)=>`<span class="avatar ${round?'round':''}" style="width:${size}px;height:${size}px">${image(p.photos[0])}</span>`;
const handle=p=>`${p.online?dot:''}${safe(p.name)} ${p.star?icon('star',14,'gold'):''}`;
const noResults=(t='No profiles match',a='clear',label='Clear filters')=>`<div class="empty">${icon('sliders',32)}<h2>${t}</h2>${a?b(a,label,'gold'):''}</div>`;
const main=(body,cls='')=>`<main class="scroll ${cls}">${body}</main>`;
const bottom=body=>`<footer>${body}</footer>`;
const tabs=(arr,on)=>`<div class="tabs">${arr.map(([id,t])=>b('tab:'+id,`${on===id&&['discover','reconnect'].includes(id)?icon('spark',16):''}${t}${S.badges.includes(id)?red:''}`,id===on?'active':'')).join('')}</div>`;
const rail=html=>`<div class="rail">${html}</div>`;
const frontTabs=()=>tabs([['browse','Browse'],['discover','Discover'],['reconnect','Reconnect']],r.page);
const navPages=['browse','now','activity','inbox','me'];
const pageParent={discover:'browse',reconnect:'browse',taps:'activity',albums:'inbox'};
let r={page:'browse'},historyStack=[],modal=null,toastTimer,muted=true;
const pages={},dialogs={},actions={};
function nav(){
  const active=pageParent[r.page]||r.page;
  return `<nav>${navPages.map((id,i)=>b('tab:'+id,[icon('mask',21),icon('drops',26),icon('flame',26,'filled'),icon('message',22),
    '<span class="own">'+avatar(me(),28)+(settings().incognito?'':dot)+'</span>'][i]+((S.badges.includes(id)||(id==='inbox'&&Object.keys(S.threads).some(k=>canChat(k)&&S.threads[k].unread)))?red:''),active===id?'current':'',['Browse','Right Now','Activity','Inbox','My Profile'][i])).join('')}</nav>`;
}
function status(){
  el('#status').innerHTML=`<div>${clock()} ${icon('locate',14)}</div><i></i><div><svg width="54" height="18" viewBox="0 0 54 18" fill="currentColor"><rect x="1" y="10" width="3.5" height="6" rx="1"/><rect x="6.5" y="7" width="3.5" height="9" rx="1"/><rect x="12" y="4" width="3.5" height="12" rx="1"/><rect x="17.5" y="1" width="3.5" height="15" rx="1"/><path d="M28 5Q39-4 50 5l-2.4 2.4Q39 .2 30.4 7.4ZM32 9q7-6 14 0l-2.6 2.5q-4.4-3.9-8.8 0Zm4.3 4.3q2.8-2.5 5.6 0L39 16.4Z"/></svg><span class="battery">73</span></div>`;
}
function remember(){r.y=el('main')?.scrollTop||0;r.x=el('.rail')?.scrollLeft||0}
function go(page,data={}){remember();historyStack.push(r);r={page,...data};modal=null;render(false)}
function home(page='browse'){historyStack=[];r={page};S.badges=S.badges.filter(x=>x!==page);save();modal=null;render(false)}
function pop(){modal=null;el('#overlay').innerHTML='';el('#screen').inert=false}
function backOut(){if(modal){pop();return}r=historyStack.pop()||{page:'browse'};render(false)}
function toast(msg){
  const node=el('#toast');node.textContent=msg;node.classList.add('up');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove('up'),2100);
}
function show(kind,data={}){modal={kind,...data};drawModal()}
function drawModal(){
  const stage=el('#overlay'), y=stage.querySelector('.sheetbody')?.scrollTop||0;
  stage.innerHTML=`<div class="veil" data-do="close"></div>${dialogs[modal.kind]()}`;
  el('#screen').inert=true;
  if(el('.sheetbody'))el('.sheetbody').scrollTop=y;
  for(const col of document.querySelectorAll('.wheel'))col.scrollTop=(+col.dataset.index)*39;
}
function sheet(title,body,buttons='',left=close(),right='',cls=''){
  return `<aside class="sheet ${cls}" role="dialog" aria-label="${safe(title)}"><i class="grip"></i>${bar(title,right,left)}<div class="sheetbody">${body}</div>${buttons?bottom(buttons):''}</aside>`;
}
function render(keep=true){
  if(keep)remember();pop();status();
  let name=r.page, target=el('#screen');
  target.className=name;
  target.innerHTML=pages[name]()+ (navPages.includes(name)||pageParent[name]?nav():'');
  if(el('main'))el('main').scrollTop=r.y||0;if(el('.rail'))el('.rail').scrollLeft=r.x||0;
  if(name==='chat'&&el('main'))el('main').scrollTop=el('main').scrollHeight;
  if(name==='heat')startReel();
}
function resize(){
 const w=window.innerWidth,h=window.innerHeight,phone=el('#phone');
 const scale=Math.min(w/440,h/956,1.28);
 const handheld=window.PLAYGROUND_IOS||/iPhone|Android/.test(navigator.userAgent);
 document.body.classList.toggle('handheld',!!handheld);
 const z=handheld?w/440:scale;
 phone.style.setProperty('--z',z);phone.style.height=(handheld?h/z:956)+'px';
}
window.addEventListener('resize',resize);resize();setInterval(status,30000);
window.showLab=()=>{if(r.page!=='lab')go('lab')};


'use strict';
const info=(title,body)=>show('info',{title,body}),menu=(title,items)=>show('menu',{title,items});
const ask=(title,body,action,yes)=>show('confirm',{title,body,action,yes});
const commit=()=>{save();render()};
const textEdit=(key,title,value,max=100,extra={})=>{show('text',{key,title,value,max,...extra});el('#field')?.focus()};
const tapButton=id=>b('tap:'+id,tapped(id)?'<img width="29" src="media/flame.png" alt="">':icon('flame',31,'jiggle'),'icon gold','Send Tap');
function sendTap(id,node){
 if(!visible(id)||id==='me')return;
 if(tapped(id)){toast('Tap already sent');return}
 event('tap',id);save();
 const at=node.getBoundingClientRect(),phone=el('#phone'),box=phone.getBoundingClientRect(),scale=box.width/440;
 const canvas=document.createElement('canvas');canvas.width=192;canvas.height=306;canvas.className='tapFrames';
 canvas.style.left=(at.left+at.width/2-box.left)/scale-32+'px';canvas.style.top=(at.top+at.height/2-box.top)/scale-86+'px';
 node.style.visibility='hidden';phone.append(canvas);
 const context=canvas.getContext('2d'),start=performance.now();
 function run(now){
  const i=Math.floor((now-start)*.06);
  if(i>=96||!node.isConnected){canvas.remove();node.style.visibility='';if(node.isConnected)node.innerHTML='<img width="29" src="media/flame.png" alt="Tap sent">';return}
  context.clearRect(0,0,192,306);
  if(tapFilm.complete&&tapFilm.naturalWidth)context.drawImage(tapFilm,(i%12)*192,Math.floor(i/12)*306,192,306,0,0,192,306);
  requestAnimationFrame(run);
 }
 requestAnimationFrame(run);
}
const tapFilm=new Image();tapFilm.src='media/tap-motion.png';
function finishReply(id){
 const t=S.threads[id];if(!t?.replyDue||!canChat(id))return;
 delete t.replyDue; const inChat=r.page==='chat'&&r.id===id;
 if(!inChat)t.unread=(t.unread||0)+1;
 const answers=[t.reply||'Hey! How’s your day going?','That works for me.','I’m around for a bit. What did you have in mind?','Sounds good 🙂'];
 appendMessage(id,id==='roof'?'leo':id,answers[(t.turn||0)%answers.length]);t.turn=(t.turn||0)+1;save();
 if(!modal&&(inChat||['inbox','reconnect'].includes(r.page))){const focused=el('#draft')===document.activeElement;render();if(focused)el('#draft')?.focus()}
}
function sendMessage(text,extra={}){
 const id=r.id;if(!text.trim()||!canChat(id))return;
 r.draft='';const t=thread(id);t.replyDue=Date.now()+1600;
 appendMessage(id,'me',text.trim(),extra);render();
 setTimeout(()=>finishReply(id),1650);
}
function openField(k){
 const v=me()[k];
 if(k==='health'&&!r.disclosed){ask('Sharing sexual health information','Only use fictional examples. These details appear on the demo profile.','Continue','healthContinue');return}
 if(multiple[k])return show('multi',{key:k,values:clone(v||[])});
 if(options[k]||['weight','height'].includes(k)){
  const items=options[k]||(k==='weight'&&settings().units!=='Metric'?range(90,395,5).map(lb=>Math.round(lb/2.205*100)/100):range(...numeric[k]));
  const current=typeof v==='number'?items.reduce((a,x)=>Math.abs(x-v)<Math.abs(a-v)?x:a):v;
  return show('stat',{key:k,items,values:[current]});
 }
 textEdit(k,editLabels[k],v,{bio:255,name:15,age:2}[k]||60,{placeholder:k==='trip'?'City or zip code':''});
}
function activeFilters(){
 if(r.page==='filters')return r.draft;
 if(r.page==='browse'){settings().filterOn=true;return S.filters}
 return r.filters??={};
}
function filter(key){
 if(key==='blur'){settings().blur=!settings().blur;commit();return}
 const f=activeFilters();
 if(options[key]||numeric[key]){show('filter',{key,values:clone(f[key]||numeric[key]||[]),use:true});return}
 f[key]=!f[key];if(r.page!=='filters'){r.y=0;if(el('main'))el('main').scrollTop=0}commit();
}
function movePhoto(i){
 let p=person(r.id),n=(r.page==='album'?S.albums[r.id]:p.photos).length;
 r.pic=(i+n)%n;render();
}
function nowSheet(){
 const p=S.now.me;if(!timerLeft())return;
 show('now',{text:p.text,hosting:p.hosting,accuracy:p.accuracy});
}
function joinNow(){
 if(timerLeft()){nowSheet();return}
 if(!beginNow()){info('Right Now','No demo sessions left. Reset the demo to restore two free sessions.');return}
 home('now');const stage=el('#overlay');
 stage.innerHTML=`<div class="launchNow"><svg viewBox="0 0 100 98"><path d="M35 10Q93-10 97 22C99 54 70 48 36 17Q30 13 35 10ZM23 30Q-13 94 24 94C54 94 42 59 27 30Q25 26 23 30ZM52 51C59 95 92 89 83 69Q78 59 55 49Q51 47 52 51Z"/></svg>Launching your Right Now session...</div>`;
 setTimeout(()=>{if(el('.launchNow')){nowSheet();toast('Your Right Now post is live!')}},1300);
}
Object.assign(actions,{
 tab:([id])=>home(id),back:backOut,close:backOut,info:([t])=>info(t),lab:()=>go('lab'),
 profile:([id])=>{if(visible(id))go('profile',{id})},album:([id])=>{if(visible(id))go('album',{id})},
 photo:([i])=>movePhoto(+i),prevPhoto:()=>movePhoto((r.pic||0)-1),nextPhoto:()=>movePhoto((r.pic||0)+1),
 star:([id])=>{const p=person(id);p.star=!p.star;commit();toast(p.star?'Added to Favorites':'Removed from Favorites')},
 tap:([id],node)=>sendTap(id,node),note:([id])=>textEdit('note','Add note',S.notes[id]||'',250,{id}),
 manage:([id])=>menu('Profile options',[['restrict:'+id+':hidden','Hide'],['restrict:'+id+':blocked','Block'],['info:Report','Report']]),
 restrict:([id,k])=>{restrict(id,k);home('browse');toast(k==='hidden'?'Profile hidden':'Profile blocked')},
 restore:([id])=>{restrict(id,null);render()},restoreAll:([kind])=>{S.people.filter(p=>p.restriction===kind).forEach(p=>delete p.restriction);commit()},
 tagFilter:([t])=>{S.filters={tags:[t]};settings().filterOn=true;home('browse')},
 why:([id])=>{const shared=person(id).tags.filter(t=>me().tags.includes(t));info('Picked for you',shared.length?'You both like '+shared.join(', ')+'.':'You’re nearby. '+person(id).name+' is looking for '+person(id).looking.join(' and ').toLowerCase()+'.')},
 skip:()=>{(S.skipped??=[]).push(r.id);r.pic=0;commit()},rediscover:()=>{S.skipped=[];commit()},
 filters:()=>go('filters',{draft:clone(S.filters),enabled:settings().filterOn}),filter:([k])=>filter(k),
 master:()=>{r.enabled=!r.enabled;render()},resetFilters:()=>{r.draft={};r.enabled=true;render()},
 clear:()=>{if(r.page==='browse')S.filters={};else r.filters={};commit()},
 applyAll:()=>{settings().filterOn=r.enabled;S.filters=r.draft;save();if(historyStack.length)historyStack.at(-1).y=0;backOut()},
 inlinePos:([i])=>{flip(r.draft.position??=[],options.position[i]);render()},
 pickFilter:([i])=>{flip(modal.values,options[modal.key][i]);drawModal()},
 useRange:()=>{modal.use=!modal.use;drawModal()},
 resetFilter:()=>{modal.values=clone(numeric[modal.key]||[]);modal.use=true;drawModal()},
 applyFilter:()=>{
  const {key:k,values:v}=modal,f=activeFilters();
  if(!modal.use||!v.length||JSON.stringify(numeric[k])===JSON.stringify(v))delete f[k];else f[k]=numeric[k]?v.slice().sort((a,b)=>a-b):v;
  if(r.page!=='filters'&&el('main'))el('main').scrollTop=0;commit();
 },
 pickWheel:([slot,i])=>{modal.values[slot]=modal.items[i];modal.use=true;drawModal()},
 editField:([k])=>openField(k),visibility:([k])=>{me()[k]=!me()[k];commit()},
 healthContinue:()=>{r.disclosed=true;openField('health')},
 multi:([i])=>{const {key,values}=modal;if(!flip(values,options[key][i],multiple[key])){toast('Choose up to '+multiple[key]);return}drawModal()},
 expand:([i])=>{(modal.expanded??=[]).push(+i);drawModal()},
 saveField:()=>{me()[modal.key]=modal.kind==='multi'?modal.values:modal.values[0];commit()},
 saveText:()=>{
  const {key,id}=modal,v=el('#field').value.trim();
  if(key==='age'&&(!/^\d+$/.test(v)||+v<18||+v>99)){toast('Enter an age from 18 to 99');return}
  if(key==='note')S.notes[id]=v;else me()[key]=key==='age'?Number(v):v;
  commit();
 },
 editPhoto:([i])=>{if(me().photos[i])menu('Profile photo',[['primary:'+i,'Make primary'],['removePhoto:'+i,'Remove photo']]);else menu('Choose a photo',window.SEED.me.photos.map((f,i)=>['addPhoto:'+i,'Theo · photo '+(i+1)]))},
 primary:([i])=>{me().photos.unshift(...me().photos.splice(+i,1));commit()},
 removePhoto:([i])=>{if(me().photos.length<=1){toast('Keep one profile photo');return}me().photos.splice(+i,1);commit()},
 addPhoto:([i])=>{let file=window.SEED.me.photos[i];if(!me().photos.includes(file))me().photos.push(file);else toast('Already on profile');commit()},
 updateAlbum:()=>{S.albums.me=clone(me().photos);r.pic=0;commit();toast('Album updated')},
 switch:([k])=>{settings()[k]=!settings()[k];commit()},mode:([mode])=>{settings().incognito=mode==='incognito';commit()},
 choice:([key])=>go('choice',{key}),choose:([i])=>{settings()[r.key]=options[r.key][i];save();backOut()},
 safeTab:([n])=>{r.private=!!+n;render()},account:([title])=>go('account',{title}),
 previewIcon:([name])=>{r.preview=name;render()},setIcon:()=>{settings().icon=r.preview||settings().icon;commit();toast('Preview updated')},
 consent:()=>menu('Consent Preference Center',[['privacy','Settings'],['close','Maybe Later']]),
 forget:([index])=>{delete S.insights[Object.keys(S.insights)[index]];commit()},
 reset:()=>ask('Reset demo?','Restore the fictional cast and remove changes you made in this demo.','Reset','resetConfirmed'),
 resetConfirmed:()=>{resetDemo();locate('Current location');home();toast('Demo reset')},
 location:([purpose])=>go('location',{purpose}),place:([n])=>{r.place=locations()[n];render()},
 searchLocation:()=>{go('searchLocation');el('#find').focus()},found:([n])=>{historyStack.at(-1).place=locations()[n];backOut()},
 viewPlace:()=>{const place=r.place||settings().location;if(r.purpose==='home'){settings().home=place;save();backOut()}else{locate(place);home()}},
 edge:([mode])=>show('edge',{mode,plan:0}),plan:([i])=>{modal.plan=+i;drawModal()},
 edgePreview:()=>{settings().edge=true;commit();toast('Edge preview enabled · no charge')},
 updates:()=>menu('Updates',threads().slice(0,5).map(id=>['chat:'+id,safe(person(id).name)+' · '+safe(S.threads[id].items.at(-1).text)])),
 boost:()=>S.boostUntil>Date.now()?info('Boost active','Demo Boost ends in '+Math.ceil((S.boostUntil-Date.now())/60000)+' min.'):ask('Boost','Preview a 30-minute Boost in this offline demo. No payment required.','Start preview','startBoost'),
 startBoost:()=>{S.boostUntil=Date.now()+1800000;commit()},
 joinNow,mapMode:()=>{r.list=!r.list;render()},post:([id])=>show('post',{id}),
 recenter:()=>{el('.you')?.animate([{transform:'scale(1)'},{transform:'scale(2)'},{transform:'scale(1)'}],450);toast('Map centered')},
 activeNow:()=>{S.now.me.active=!S.now.me.active;save();drawModal()},
 hosting:()=>{modal.hosting=!modal.hosting;drawModal()},accuracy:()=>{modal.accuracy=modal.accuracy==='Approximate'?'Neighborhood':'Approximate';drawModal()},
 saveNow:()=>{Object.assign(S.now.me,{text:modal.text,hosting:modal.hosting,accuracy:modal.accuracy});commit();toast('Right Now updated')},
 chat:([id])=>{if(!canChat(id))return;thread(id).unread=0;save();go('chat',{id})},
 send:()=>sendMessage(el('#draft').value),attach:()=>show('attach'),share:([i])=>sendMessage('Photo',{image:me().photos[i]}),
 shareLocation:()=>ask('Share location?','Send a fictional meeting point to this demo chat.','Send location','sendLocation'),
 sendLocation:()=>sendMessage('📍 '+(settings().location==='Current location'?'Lakefront café':settings().location)),
 saved:()=>menu('Saved phrases',S.saved.map((t,i)=>['phrase:'+i,safe(t)])),phrase:([i])=>{r.draft=S.saved[i];render();el('#draft').focus()},
 emoji:()=>{r.draft=(r.draft||'')+'🙂';render();el('#draft').focus()},
 chatMenu:()=>menu('Chat options',[['profile:'+r.id,'View profile'],['star:'+r.id,person(r.id)?.star?'Remove from Favorites':'Add to Favorites'],['manage:'+r.id,'Hide, block or report']]),
 bubble:([i])=>{if(r.last===i&&Date.now()-r.lastTouch<420){let m=thread(r.id).items[i];m.liked=!m.liked;commit()}r.last=i;r.lastTouch=Date.now()},
 heat:([id])=>go('heat',{id}),pause:()=>{const v=el('video');v.paused?v.play():v.pause()},mute:()=>{muted=!muted;el('video').muted=muted;el('[data-do=mute]').innerHTML=icon(muted?'mute':'sound')},reel:([n])=>moveReel(+n)
});


document.addEventListener('click',e=>{
 const node=e.target.closest('[data-do]');if(!node)return;
 const [key,...args]=node.dataset.do.split(':');
 if(actions[key])actions[key](args,node);else if(pages[key])go(key);else info('Preview','This option is unavailable in the local demo.');
});
document.addEventListener('input',e=>{
 const v=e.target.value;
 switch(e.target.id){
 case 'field':el('#count').textContent=v.length+'/'+modal.max;break;
 case 'find':el('#localList').innerHTML=locationRows(v);break;
 case 'postText':modal.text=v;break;
 case 'draft':r.draft=v;break;
 case 'search':document.querySelectorAll('.choices .chip').forEach(n=>n.hidden=!n.textContent.toLowerCase().includes(v.toLowerCase()));break;
 }
});
document.addEventListener('scroll',e=>{
 const n=e.target;if(!n.matches?.('.wheel')||!modal?.items)return;
 const i=Math.max(0,Math.min(modal.items.length-1,Math.round(n.scrollTop/39)));
 modal.values[n.dataset.slot]=modal.items[i];n.querySelector('.focus')?.classList.remove('focus');n.children[i]?.classList.add('focus');
},true);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){backOut();return}
 if(e.key==='Enter'&&e.target.id==='draft'){e.preventDefault();actions.send();return}
 if(e.target.matches('input, textarea'))return;
 if(r.page==='heat'&&['ArrowDown','ArrowUp'].includes(e.key))moveReel(e.key==='ArrowDown'?1:-1);
 if(r.page==='profile'&&['ArrowRight','ArrowLeft'].includes(e.key))movePhoto((r.pic||0)+(e.key==='ArrowRight'?1:-1));
});
let gesture,wheelEnd=0;
document.addEventListener('pointerdown',e=>{gesture=[e.clientX,e.clientY,e.target]});
document.addEventListener('pointerup',e=>{
 if(!gesture)return;
 const [x,y,origin]=gesture;gesture=null;
 const dx=e.clientX-x,dy=e.clientY-y;
 if(modal&&dy>65&&origin.closest('.sheet>.bar,.grip'))pop();
 else if(!modal&&r.page==='heat'&&Math.abs(dy)>45)moveReel(dy<0?1:-1);
 else if(!modal&&r.page==='profile'&&Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy))movePhoto((r.pic||0)+(dx<0?1:-1));
});
document.addEventListener('wheel',e=>{
 const n=e.target.closest('.rail');
 if(n&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){n.scrollLeft+=e.deltaY;e.preventDefault();return}
 if(r.page==='heat'&&!modal&&Math.abs(e.deltaY)>8&&Date.now()>wheelEnd){wheelEnd=Date.now()+700;moveReel(e.deltaY>0?1:-1)}
},{passive:false});
for(const id in S.threads)if(S.threads[id].replyDue)setTimeout(()=>finishReply(id),900);
render(false);


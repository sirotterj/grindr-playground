'use strict';
const front=()=>frontTabs()+b('location',icon('locate',15)+' '+safe(settings().location),'location');
const boost=()=>b('boost',(S.boostUntil>Date.now()?'Boosting':'Boost')+icon('bolt',18,'green'),'float');
const nowLabel=t=>timerLeft()?`<span>Right Now</span><i class="timer ${currentPost()?'active':''}">${icon('drops',23)}</i>`:`<span>${t}<small>${settings().free} Free</small></span>${icon('drops',23,'purple')}`;
function tile(p){
  const hot=S.flags.heat&&S.reels[p.id];
  return b((hot?'heat:':'profile:')+p.id,image(p.photos[0])+
    (hot?`<span class="heatmark">${icon('play',10)} Heat</span>`:'')+
    `<span class="tilelabel">${handle(p)}</span>`,'tile',p.name+(hot?' · Heat':''));
}
const roofTile=()=>b('roof',image('skyline.webp')+'<span class="heatmark groupmark">Join us</span><span class="tilelabel">Rooftop at 6</span>','tile');
pages.browse=()=>{
  const f=settings().filterOn?S.filters:{},cards=list(f).map(tile);
  if(S.flags.join&&S.groups.roof.members.every(visible)&&!Object.values(f).some(filterActive))cards.splice(3,0,roofTile());
  return front()+rail(pill('filters',icon('sliders',15),true)+filterRail(['star','online','now','age','position','fresh','tags'],f)+pill('filters','More Filters',true))+
    main(cards.length?`<div class="grid">${cards.join('')}</div>`:noResults(),'feed')+
    `<div class="floats">${boost()}${b('joinNow',nowLabel(timerLeft()?'My post':'Right Now'),'float')}</div>`;
};
function photoRail(p,i,vertical=false){
  return `<div class="segments ${vertical?'vert':''}">${p.photos.map((_,j)=>b('photo:'+j,'',i===j?'lit':'','Photo '+(j+1))).join('')}</div>`;
}
pages.discover=()=>{
 const picks=available().filter(p=>!S.skipped?.includes(p.id));
 const p=picks[(r.index||0)%picks.length];
 if(!p)return front()+main(noResults('You’re all caught up','rediscover','Start again'));
 r.id=p.id;
 return front()+main(`<div class="feature">${b('profile:'+p.id,image(p.photos[r.pic||0]),'cover','View '+p.name)}
 ${photoRail(p,r.pic||0)}<div class="featuredInfo"><h1>${handle(p)} <span>${p.age}</span></h1>
 ${settings().personalize?'<span class="why">'+icon('spark',15)+' '+safe(p.tags.find(t=>me().tags.includes(t))?'You both like '+p.tags.find(t=>me().tags.includes(t)):p.looking.join(' · '))+'</span>':''}</div>
 <div class="trio">${b('skip','−','circle','Skip')}${ib('chat:'+p.id,'message','Message',34,'circle big')}${ib('tap:'+p.id,'flame','Tap',31,'circle')}</div></div>`,'discovery');
};
function threads(f={}){
 return Object.keys(S.threads).filter(id=>id!=='roof'&&visible(id)&&S.threads[id].items.length&&matches(person(id),f))
  .sort((a,b)=>(S.threads[b].updated||0)-(S.threads[a].updated||0));
}
pages.reconnect=()=>{
 const people=threads(r.filters),edge=settings().edge;
 return frontTabs()+rail(filterRail(['star','online','met','contender','media'],r.filters))+
  main(b(edge?'updates':'edge:reconnect',`<strong>Updates</strong><span>${avatar(person(people[0]||available()[0]?.id)||me(),26)} ${people.length} ${arrow()}</span>`,'updates')+
  (people.length?people.slice(0,edge?99:4).map(id=>{
    const p=person(id),t=S.threads[id];
    return `<article class="rec">${b('profile:'+id,image(p.photos[0]),'recimg','Profile')}
      ${b('chat:'+id,`<strong>${handle(p)}</strong><p>${safe(settings().personalize?t.summary:t.items.at(-1).text)}</p>
      <small>${icon('locate',12)} ${dist(p)}</small>`,'rectext')}</article>`;
  }).join(''):noResults()),'recList')+
  (!edge?b('edge:reconnect',icon('spark',17)+' See More','seeMore'):'');
};
function railHead(title,other,action){
 return `<div class="nowhead"><h1>${title}</h1><div>${ib(action,'map','Map',22,other?'':'purpleButton')}${ib(action,'list','List',22,other?'purpleButton':'')}</div></div>`;
}
const mapVisual=(content='')=>`<div class="mapspace"><div class="water"></div><span class="mapText">LAKEVIEW</span><span class="mapText two">NORTH PARK</span><i class="you"></i>${content}</div>`;
pages.now=()=>{
 const ps=nearNow(r.filters);
 return railHead('Right Now',r.list,'mapMode')+rail(filterRail((r.list?['distance']:[]).concat(['hosting','position','age']),r.filters))+
  main(r.list?(ps.length?ps.map(p=>{let m=S.now[p.id];return `<div class="nowrow">${b('profile:'+p.id,avatar(p,68),'','View '+p.name)}
  ${b('profile:'+p.id,`<b>${handle(p)}</b><p>${safe(m.text)}</p><small>${minAgo(m.minutes)} ago · ${dist(p)} ${m.hosting?'· Hosting':''}</small>`,'grow')}
  ${ib('chat:'+p.id,'message','Chat')}</div>`}).join(''):noResults()):
  mapVisual(ps.slice(0,17).map(p=>{const m=S.now[p.id];return `<button class="pin" data-do="post:${p.id}" aria-label="${safe(p.name)}" style="left:${m.x}%;top:${m.y}%">${avatar(p,61)}${p.online?dot:''}${m.hosting?icon('home',21):''}</button>`}).join('')+ib('recenter','locate','Recenter',21,'centerBtn')),'nowBody')+
  `<div class="floats">${b('joinNow',nowLabel(timerLeft()?'My post':'Join'),'float purpleJoin')}</div>`;
};
function activity(){
 const views=S.events.filter(e=>e.kind==='view'&&visible(e.id)),taps=S.events.filter(e=>e.kind==='received'&&visible(e.id));
 const a=r.page==='activity';
 return tabs([['activity','Views '+views.length],['taps','Taps '+taps.length]],r.page)+
 main(a?`<div class="grid views">${views.map(e=>{
  const p=person(e.id);return b('profile:'+e.id,image(p.photos[0])+`<span class="eye">${icon('eye',15)} ×${e.count}</span><span class="tilelabel">${handle(p)}<small>${minAgo(e.minutes)} ago · ${dist(p)}</small></span>`,'tile');
 }).join('')}</div>`:taps.map(e=>{
  const p=person(e.id);return `<div class="taprow">${b('profile:'+e.id,avatar(p,98,false),'',p.name)}
  ${b('profile:'+e.id,`<b>${handle(p)}</b><small>${dist(p)}</small>`,'grow')}
  <span>${minAgo(e.minutes)} ago${b('tap:'+e.id,'<img src="media/flame.png" alt="Tap back">','tapback')}</span></div>`;
 }).join(''))+`<div class="floats">${a?boost():b('tab:inbox','Chat '+icon('message',20,'gold'),'float')}</div>`;
}
pages.activity=pages.taps=activity;
function inboxHead(){
 return tabs([['inbox','Inbox'],['albums','Albums']],r.page)+rail(filterRail(r.page==='albums'?['blur','star','online','video']:['star','unread','distance','online','position'],r.filters));
}
pages.inbox=()=>{
 let ids=threads(r.filters);if(r.filters?.distance)ids.sort((a,b)=>person(a).distance-person(b).distance);
 if(canChat('roof')&&S.threads.roof&&!Object.values(r.filters||{}).some(filterActive))ids.unshift('roof');
 const feed=ids.map(id=>{
  const t=S.threads[id],p=id==='roof'?{name:'Rooftop at 6',photos:['skyline.webp']}:person(id),m=t.items.at(-1);
  return `<div class="thread ${t.unread?'unread':''}">${b((id==='roof'?'roof':'profile:'+id),avatar(p,74,false),'',p.name)}
    ${b('chat:'+id,`<span><b>${handle(p)}</b><small>${safe(m.time)}</small></span><span><em>${m.from==='me'?'↪ ':''}${safe(m.text)}</em>${t.unread?'<i>'+t.unread+'</i>':''}</span>`,'grow')}</div>`;
 }).join('');
 return inboxHead()+main((settings().carousel?`<div class="carousel">${b('album:me',avatar(me(),66)+'<i>+</i><small>Update your<br>album</small>')}<div><span>◯ ◯</span><small>No new album updates</small></div></div>`:'')+(feed||noResults('No conversations')),'inboxFeed');
};
pages.albums=()=>{
 const cards=list(r.filters).filter(p=>S.albums[p.id]);
 return inboxHead()+main(section('Updates',b('album:me',avatar(me(),76,false)+'<strong>Update your album</strong>','addAlbum'))+section('All Albums',
  `<div class="grid albumsGrid">${[me(),...cards].map(p=>b('album:'+p.id,image(S.albums[p.id][0],settings().blur?'blur':'')+`<span class="tilelabel">${icon('lock',13)} ${p.id==='me'?'My Albums':handle(p)}</span>`,'tile')).join('')}</div>`));
};
pages.album=()=>{
 const p=person(r.id),pics=S.albums[p.id]||p.photos;
 return bar(p.id==='me'?'My Albums':p.name)+main(`<div class="albumHero">${image(pics[r.pic||0])}${photoRail({photos:pics},r.pic||0)}</div>`+
  rail(pics.map((f,i)=>b('photo:'+i,avatar({photos:[f]},68,false),'','Photo '+(i+1))).join('')),'albumContent')+
 bottom(p.id==='me'?cta('updateAlbum','Update album'):cta('chat:'+p.id,'Say something…'));
};


pages.profile=()=>{
 const p=person(r.id),own=p.id==='me',i=r.pic||0;
 const stats=[height(p.height),weight(p.weight),p.body,p.showPosition===false?'':p.position,p.relationship].filter(Boolean);
 const info=[['My Tribes',p.showTribes===false?[]:p.tribes],['Tribes I’m Into',p.into],['Looking For',p.looking],['Meet At',p.meet],['Chat Preferences',p.chatPrefs],['Accepts NSFW Pics',[p.nsfw]],['Gender',p.gender],['Pronouns',p.pronouns],['Health Practices',p.health],['Vaccinations',p.vaccines]];
 const entry=own?'edit':('chat:'+p.id);
 return main(`<div class="hero">${image(p.photos[i])}
  ${b('prevPhoto','','prevArea','Previous photo')}${b('nextPhoto','','nextArea','Next photo')}
  <div class="photoTools">${photoRail(p,i,true)}
  <div class="heroTools">${S.albums[p.id]?ib('album:'+p.id,'lock','Album',19):''}${!own&&settings().personalize?ib('why:'+p.id,'spark','About this suggestion',22):''}</div>
  </div></div>  <div class="identity"><h1>${safe(p.name)} ${p.showAge===false?'':p.age}</h1>
   <p>${p.online&&!(own&&settings().incognito)?dot+'Online now':own?'Incognito':'Seen '+minAgo(p.seen)+' ago'} ${own?(settings().distance?'':'　Distance hidden'):'　'+icon('locate',15)+' '+dist(p)}</p></div>
<div class="bio"><div class="stats">${stats.map(s=>'<span>'+safe(s)+'</span>').join('')}</div>
  <p>${safe(p.bio)}</p><div class="wrap">${p.tags.map(t=>b('tagFilter:'+t,safe(t),'chip')).join('')}</div>
  ${allowedPair()&&S.pair.partner!==p.id&&!own?cta('askPair:'+p.id,'Ask '+safe(person(S.pair.partner).name)+' to Tap Together'):''}
  ${info.map(([t,v])=>v?.length&&v[0]!=='Do Not Show'?`<div class="fact"><small>${t}</small>${safe(v.join(', '))}</div>`:'').join('')}</div>`,'profileScroll')+
  `<div class="overhead">${ib('back','close','Close profile',26)}<div>${own?ib('edit','edit','Edit profile'):ib('manage:'+p.id,'ban','Hide, block or report',22)+b('star:'+p.id,icon('star',26),p.star?'icon gold':'icon outline','Favorite')}
  ${p.star?b('note:'+p.id,S.notes[p.id]?'Edit note':'Add note','note'):''}</div></div>`+
  bottom(own?cta('edit','Edit Profile'):`<div class="composeBar">${b(entry,'Say something...','say')}${tapButton(p.id)}${ib(entry,'reply','Chat',30,'gold')}</div>`);
};
function chatMessage(m,i,items){
 const mine=m.from==='me',last=items[i+1]?.from!==m.from;
 return `<div class="message ${mine?'sent':'got'}">
  ${r.id==='roof'&&!mine?'<small>'+safe(person(m.from)?.name)+'</small>':''}
  ${b('bubble:'+i,(m.image?'<span class="attached">'+image(m.image)+'</span>':'')+safe(m.text)+(m.liked?'<i>❤️</i>':''),'bubble')}
  ${last?'<small>'+(mine?'Delivered ':i===0?'Double Tap to Like ':'')+safe(m.time)+'</small>':''}</div>`;
}
pages.chat=()=>{
 const id=r.id,t=thread(id),room=id==='roof',p=room?{photos:['skyline.webp'],name:'Rooftop at 6'}:person(id);
 return `<header class="chatHead">${back()}${b(room?'roof':'profile:'+id,avatar(p,32,false),'',p.name)}${room?'<strong>Rooftop at 6</strong>':''}${ib('chatMenu','more','Conversation options',22)}</header>`+
  main((t.items.length?`<div class="date">${t.updated?'Today':'Sunday'}</div>`+t.items.map((m,i)=>chatMessage(m,i,t.items)).join(''):
   `<div class="startChat">${avatar(p,92)}<h2>${safe(p.name)}, ${p.age}</h2><p>${safe(p.bio)}</p></div>`)+
  (t.replyDue?'<div class="typing">•••</div>':''),'messages')+
  `<footer class="composer"><div class="say"><input id="draft" placeholder="Say something..." aria-label="Message" maxlength="1000" autocomplete="off" value="${safe(r.draft||'')}">${ib('send','up','Send',20,'send')}</div>
  <div class="tools">${ib('attach','camera','Share photo',20)}${ib('emoji','smile','Emoji',18)}${ib('shareLocation','locate','Location',18)}${ib('saved','quotes','Saved phrases',20)}</div></footer>`;
};
pages.heat=()=>{
 const p=person(r.id),v=S.reels[p.id];
 return `<video preload="auto" autoplay playsinline loop ${muted?'muted':''} poster="media/${safe(p.photos[0])}" src="media/${v.video}"></video>
 <div class="shade"></div><div class="heatTop">${ib('back','close','Back to grid',27)}<strong>Heat</strong>${ib('mute',muted?'mute':'sound','Sound',22)}</div>
 ${b('pause','','videoHit','Play or pause')}<div class="reelActions">${ib('tap:'+p.id,'flame','Tap',36)}${ib('chat:'+p.id,'reply','Reply',30)}${ib('reel:1','down','Next video',30)}</div>
 <div class="caption">${b('profile:'+p.id,avatar(p,48)+'<span><b>'+handle(p)+'</b><small>'+v.ago+' ago · '+dist(p)+'</small></span>')}<p>${safe(v.text)}</p></div>
 <div class="progress"><i></i></div>`;
};
function startReel(){
 const video=el('video'); video.muted=muted;
 video.ontimeupdate=()=>{if(el('.progress i'))el('.progress i').style.width=(100*video.currentTime/video.duration||0)+'%'};
 video.play().catch(()=>{if(video.isConnected){video.muted=true;video.play().catch(()=>toast('Tap to play'))}});
}
function moveReel(dir){
 const ids=Object.keys(S.reels).filter(visible);
 if(ids.length){r.id=ids[(ids.indexOf(r.id)+dir+ids.length)%ids.length];render()}
}
pages.roof=()=>{
 const g=S.groups.roof;
 return bar('Join Us')+main(`<div class="groupPhoto">${image(g.image)}</div><div class="bio"><h1>Drinks with Leo & friends</h1>
 <p>Tonight at 6 · Rooftop patio</p><p class="gray">${g.members.length+(g.status==='joined'?1:0)} here · ${g.capacity-g.members.length-(g.status==='joined'?1:0)} spots left</p>
 <div class="roster">${g.members.filter(visible).map(id=>b('profile:'+id,avatar(person(id),66)+safe(person(id).name))).join('')}</div>
 <p>${g.status==='pending'?'Leo will review your request. You can cancel until he accepts.':g.status==='joined'?'You’re in. Open the group chat for arrival details.':'Ask Leo to join. Only the host sees your request.'}</p></div>`)+bottom(g.status==='pending'?cta('approve','Simulate host approval')+cta('leave','Cancel request','secondary'):g.status==='joined'?cta('chat:roof','Open group chat')+cta('leave','Leave group','secondary'):cta('request','Ask to join'));
};


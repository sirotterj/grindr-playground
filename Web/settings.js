'use strict';
const labels={star:'Favorites',online:'Online',now:'Right Now',age:'Age',position:'Position',fresh:'Fresh',tags:'Tags',face:'Has face pics',photos:'Has photos',album:'Has album(s)',tribes:'Their Tribes',into:'Tribes They’re Into',body:'Body Type',height:'Height',weight:'Weight',relationship:'Relationship Status',nsfw:'Accepts NSFW Pics',looking:'Looking For',meet:'Meet At',unchatted:'Haven’t Chatted Today',health:'Health Practices',hosting:'Hosting',distance:'Distance',unread:'Unread',video:'Video',met:'Met Up',media:'Media',contender:'Contender',blur:'Blur',
  name:'Display Name',bio:'About Me',ethnicity:'Ethnicity',trip:'Add a Trip',chatPrefs:'Chat Preferences',gender:'Gender',pronouns:'Pronouns',hiv:'HIV Status',tested:'Last Tested Date',reminders:'Testing Reminders',vaccines:'Vaccinations',instagram:'Instagram',x:'X',facebook:'Facebook',spotify:'Spotify',sound:'Notification Sound',units:'Unit System',visit:'Visiting Status'};
const editLabels={...labels,tribes:'My Tribes',into:'Tribes I’m Into',tags:'My Tags'};
const tagGroups={
 'My Kinks':'Kissing,Massage,Leather,Role Play,Uniforms,Denim,Feet,Gear,Harnesses',
 'My Hobbies':'Gym,Coffee,Travel,Art,Dogs,Films,Volleyball,Live music,Cycling,Hiking,Boats,Design,Reading,Swimming,Trivia,Cooking,Records,Beach,Running,Pizza,Food,House,Outdoors,Rugby,Dancing,Dinner,Photography,Games,Theater,Basketball,Cats,Camping,Music,Tennis',
 'My Personality':'Introvert,Outgoing,Shy,Funny,Romantic,Creative,Easygoing,Adventurous,Talkative,Curious',
 'My Other Tags':'Friends,Local,Visiting,New in town,Early bird,Night owl,Brunch,Dog dad,Sober,Spontaneous'};
const tribes='Bear,Clean-Cut,Daddy,Discreet,Geek,Jock,Leather,Otter,Poz,Rugged,Trans,Twink,Sober'.split(',');
const options={
 position:['Top','Vers Top','Versatile','Vers Bottom','Bottom','Side','Not Specified'],
 relationship:['Committed','Dating','Engaged','Exclusive','Married','Open Relationship','Partnered','Single','Not Specified'],
 body:['Average','Large','Muscular','Slim','Stocky','Toned','Not Specified'],tribes,into:tribes,
 nsfw:['Do Not Show','Never','Not At First','Yes Please'],looking:['Chat','Dates','Friends','Networking','Relationship','Fun'],
 meet:['My Place','Your Place','Bar','Coffee Shop','Restaurant'],chatPrefs:['Face pics first please','Body pics first please','Album first please'],
 gender:['Man','Cis Man','Trans Man','Woman','Cis Woman','Trans Woman','Non-Binary','Agender','Genderfluid','Genderqueer','Questioning','Two-Spirit'],
 pronouns:['He/Him/His','She/Her/Hers','They/Them/Theirs','Ze/Hir/Hirs','Ze/Zir/Zirs','Use My Name Only','Ask Me'],
 ethnicity:['Do Not Show','Asian','Black','Latino','Middle Eastern','Mixed','Native American','South Asian','White','Other'],
 hiv:['Do Not Show','Negative','Negative, on PrEP','Positive','Positive, Undetectable'],reminders:['Off','Every 3 months','Every 6 months'],
 health:['PrEP','DoxyPEP','Condoms','Regular Testing','Not Specified'],vaccines:['Hepatitis A','Hepatitis B','Meningitis','Mpox','COVID-19'],
 sound:['Grindr','Tone 1','Tone 2','Tone 3','Tone 4','Tone 5'],units:['Imperial (U.S.)','Metric'],visit:['Off','On','Auto'],
 tags:[...new Set([...Object.values(tagGroups).flatMap(x=>x.split(',')),...S.people.flatMap(p=>p.tags)])]
};
const numeric={age:[18,99],height:[130,220],weight:[40,180]};
const multiple={tribes:3,into:3,gender:3,pronouns:3,tags:10,looking:6,meet:5,chatPrefs:3,vaccines:5,health:5};
const formatField=(k,v)=>k==='height'?height(v):k==='weight'?weight(v):Array.isArray(v)?v.join(', '):String(v??'');
function filterRail(keys,f={}){
 return keys.map(k=>{
  const active=k==='blur'?settings().blur:filterActive(f[k]);
  const label=k==='star'?icon('star',16):k==='age'&&active?f[k].join('–'):labels[k];
  return b('filter:'+k,label,'chip'+(active?' selected':''),labels[k]);
 }).join('');
}
const rects=(items,chosen,act)=>`<div class="rects">${items.map((v,i)=>b(act+':'+i,safe(v),chosen.includes(v)?'selected':'')).join('')}</div>`;
function filterRow(k){
 const v=r.draft[k];return b('filter:'+k,choose(filterActive(v))+`<span>${labels[k]}${Array.isArray(v)&&v.length?'<small>'+safe(v.map(x=>formatField(k,x)).join(numeric[k]?' – ':', '))+'</small>':''}</span>`+(options[k]||numeric[k]?icon('down',16):''),'filterRow');
}
pages.filters=()=>bar('Filters',b('master',sw(r.enabled),'','Enable filters'),close())+main(
 ['star','online','now','age'].map(filterRow).join('')+filterRow('position')+rects(options.position,r.draft.position||[],'inlinePos')+
 section('Photos',['photos','face','album'].map(filterRow).join(''))+
 section('More Filters',['tribes','into','body','height','weight','relationship','nsfw','looking','meet','unchatted','health'].map(filterRow).join(''))+
 b('resetFilters','Reset all filters','reset gold'),'allFilters')+bottom(cta('applyAll','Apply'));
function wheel(k,items,current,slot){
 let i=Math.max(0,items.indexOf(current));
 return `<div class="wheel" data-slot="${slot}" data-index="${i}">${items.map((v,index)=>b('pickWheel:'+slot+':'+index,safe(formatField(k,v)),index===i?'focus':'')).join('')}</div>`;
}
const range=(a,b,step=1)=>Array.from({length:Math.floor((b-a)/step)+1},(_,i)=>a+i*step);
dialogs.filter=()=>{
 const {key:k,values:v}=modal;
 let body;
 if(numeric[k]){
  const items=range(...numeric[k]);modal.items=items;
  body=`<div class="wheels">${wheel(k,items,v[0],0)}<span>to</span>${wheel(k,items,v[1],1)}</div>`;
 }else body=rects(options[k],v,'pickFilter');
 return sheet(labels[k],body,cta('applyFilter','Apply'),b('resetFilter','Reset','gold'),numeric[k]?b('useRange',sw(modal.use),'','Use range'):'','selector');
};
const editField=k=>row('editField:'+k,editLabels[k],safe(formatField(k,me()[k])||'Add'));
const editToggle=(k,label)=>row('visibility:'+k,label,'','',sw(me()[k]));
pages.edit=()=>bar('Edit Profile',b('profile:me','Preview','gold'))+main(
 `<div class="collage">${[0,1,2,3,4].map(i=>b('editPhoto:'+i,me().photos[i]?image(me().photos[i]):icon('plus',22),'','Photo '+(i+1))).join('')}</div>`+
 editField('name')+editField('bio')+editField('tags')+
 section('Stats',editToggle('showAge','Show Age')+['age','height','weight','body'].map(editField).join('')+editToggle('showPosition','Show Position')+['position','ethnicity','relationship'].map(editField).join(''))+
 section('Trips',editField('trip'))+section('Preferences',editToggle('showTribes','Show My Tribes')+['tribes','into','looking','meet','chatPrefs','nsfw'].map(editField).join(''))+
 section('Identity',editField('gender')+editField('pronouns'))+
 section('Health',['hiv','tested','reminders','health','vaccines'].map(editField).join('')+row('health','Health Center'))+
 section('Social Links',['instagram','x','facebook','spotify'].map(editField).join('')),'editList');
dialogs.stat=()=>{
 const k=modal.key;
 return `<aside class="sheet statPicker"><div><strong>${editLabels[k]}</strong>${b('saveField','Done')}</div><div class="wheels">${wheel(k,modal.items,modal.values[0],0)}</div></aside>`;
};
dialogs.multi=()=>{
 const {key:k,values:v}=modal,items=options[k],max=multiple[k],count=v.length+'/'+max;
 let body;
 if(k==='tags'||k==='gender'||k==='pronouns'){
  const chips=arr=>arr.map(t=>b('multi:'+items.indexOf(t),safe(t)+(v.includes(t)?' ×':''),'chip '+(v.includes(t)?'selected':''))).join('');
  body=`<div class="picked wrap">${chips(v)}</div>`+(k!=='pronouns'?'<div class="search"><input id="search" placeholder="Type here" aria-label="Search choices"></div>':'')+
   (k==='tags'?Object.entries(tagGroups).map(([title,ts],i)=>{
    let tags=ts.split(','),open=modal.expanded?.includes(i);
    return section(title,`<div class="wrap choices">${chips(tags.slice(0,open?undefined:7))}${!open?b('expand:'+i,'See '+(tags.length-7)+' More','gold'):''}</div>`);
   }).join('')+row('info:Suggest a Tag','Suggest a Tag'):`<div class="wrap choices">${chips(items)}</div>`);
 }else body=items.map((t,i)=>row('multi:'+i,t,'','',max===3?choose(v.includes(t)):v.includes(t)?icon('check',20,'gold'):'')).join('');
 return sheet(editLabels[k]+(max===3?'  '+count:''),body,cta('saveField','Done'+(k==='tags'?' ('+count+')':'')),close(),'','tall');
};
dialogs.text=()=>{
 const {key,title,value,max=100,placeholder=''}=modal,tag=max>150?'textarea':'input';
 return sheet(title,`<div class="textBox"><${tag} id="field" maxlength="${max}" aria-label="${safe(title)}" placeholder="${safe(placeholder)}" ${key==='age'?'inputmode="numeric"':''} ${tag==='input'?'value="'+safe(value)+'"':''}>${tag==='textarea'?safe(value)+'</textarea>':''}<small id="count">${String(value||'').length}/${max}</small></div>`,cta('saveText','Done'));
};


pages.me=()=>`<div class="myTitle"><h1>My Profile</h1><div>${ib('health','heart','Health Center')}${ib('safety','shield','Safety and Privacy Center')}${ib('settings','gear','Settings',21)}</div></div>`+main(
 `<div class="myCard">${b('profile:me',avatar(me(),80),'','Preview profile')}<div>${b('editField:name',safe(me().name)+' '+icon('edit',14),'nameEdit')}
 <div class="segment">${b('mode:online','Online',!settings().incognito?'on':'')}${b('mode:incognito','Incognito',settings().incognito?'on':'')}</div></div></div>`+
 section('My subscriptions',row('subscription',icon('mask',16)+' Unlimited',settings().edge?'Edge':'My Subscription'))+
 section('On demand',row('boost',icon('bolt',20,'green')+' Boost','Get Noticed')+row('joinNow',icon('drops',22,'purple')+' Right Now',timerLeft()?timerLeft()+'m left':'Meet Up · '+settings().free+' Free')+row('location',icon('locate',18,'gold')+' Roam','Chat Globally'))+
 section('Subscriptions',b('edge:discover',`<h2>Edge</h2><b>More Action, Less Effort</b><p>✓ Faster Discovery<br>✓ Clear Signal<br>✓ Smarter moves</p><span>${settings().edge?'Manage':'Upgrade'}　→</span>`,'edgeCard'))+
 section('Health',row('health',icon('heart',19)+'　Free HIV Home Test'))+
 `<div class="links">${row('edit',icon('edit',20)+'　Edit Profile')+row('album:me',icon('photo',20)+'　My Albums')+row('info:Grindr Presents',icon('play',18)+'　Grindr Presents')+row('health',icon('heart',18)+'　Free HIV Home Test')+row('lab',icon('sliders',20)+'　Demo controls')}</div>`,'mine');
const menuEntries=names=>names.map(t=>row('info:'+t,t)).join('');
const plainPage=(t,body,cls='')=>bar(t)+main(body,'options '+cls);
pages.settings=()=>plainPage('Settings',
 section('Account',row('subscription','Unlimited Membership')+row('account:Email','Email','theo@example.invalid')+row('account:Password','Password')+row('info:Restore Purchase','Restore Purchase'))+
 section('Notifications',row('info:Push Notification Settings','Push Notification Settings','<span class="coral">Off</span>')+row('choice:sound','Notification Sound',settings().sound)+row('notify','Manage Notifications'))+
 section('Sound & Haptics',toggle('effects','In-App Sound Effects')+toggle('vibrations','Vibrations'))+
 section('Chat',toggle('mark','Mark Recently Chatted')+row('info:Clear Cache','Clear Cache'))+
 section('Media',toggle('updates','Show my album updates in other people’s Update feeds')+toggle('carousel','Show Update Carousel in Inbox'))+
 section('Security and Privacy',row('privacy','Privacy Settings')+row('safety','Safety & Privacy Center')+row('icon','Discreet App Icon')+row('pin','PIN')+row('blocks','Hides and Blocks')+row('consent','Consent Preference Center')+row('info:Download My Data','Download My Data'))+
 section('Location',row('location:home','Home',safe(settings().home))+row('choice:visit','Visiting Status',settings().visit))+
 section('Display Preferences',toggle('incognito','Go Incognito')+row('choice:units','Unit System',settings().units)+toggle('awake','Keep Phone Awake')+row('info:Nudity in Right Now Content','Nudity in Right Now Content'))+
 section('Follow Us',menuEntries(['Instagram','Facebook','X','YouTube','LinkedIn']))+
 section('About',menuEntries(['Feature Requests','Support','Community Guidelines','Careers','Terms of Service','Privacy Policy','Consumer Health Data Privacy Policy','Your Privacy Choices','Advertise on Grindr','Patents']))+
 bottom(cta('info:Log Out','Log Out','secondary')+'<p class="help center">26.28.0 · Offline demo</p>'+cta('info:Delete Profile','Delete Profile','danger')));
pages.notify=()=>plainPage('Manage Notifications',section('Timely',toggle('favNotify','Favorites Online')+toggle('picNotify','Pic Recipient Online')+toggle('tapNotify','Received Taps')+toggle('returnNotify','Tapped Online')+toggle('viewsNotify','Views'))+section('Adaptive',toggle('suggestNotify','Recommendations')+toggle('reminderNotify','Unread Chat Reminder')));
pages.privacy=()=>plainPage('Privacy Settings',section('Show me',toggle('explore','Show Me in Explore Searches')+toggle('distance','Show My Distance')+toggle('viewed','Show Me In Viewed Me List')+toggle('forYou','Show Me in For You'))+
 section('Sensitive data',toggle('personalize','Personalize gAI™ Features','Use profile details, messages and activity for personalized recommendations, summaries and insights.')+toggle('contribute','Contribute to Smarter gAI™','Help improve gAI features. This offline demo never shares data.'))+
 section('Profile insights',row('insights','Insights from your activity'))+'<p class="help">All examples are fictional. Personalization and contribution are separate choices.</p>');
pages.choice=()=>plainPage(labels[r.key],options[r.key].map((t,i)=>row('choose:'+i,t,'','',settings()[r.key]===t?icon('check',21,'gold'):'')).join(''));
pages.blocks=()=>plainPage('Hides and Blocks',['hidden','blocked'].map(k=>section(k,S.people.filter(p=>p.restriction===k).map(p=>row('restore:'+p.id,safe(p.name),k==='hidden'?'Unhide':'Unblock')).join('')||'<p class="help">No profiles</p>')+b('restoreAll:'+k,k==='hidden'?'Unhide All':'Unblock All','gold reset')).join(''));
pages.lab=()=>plainPage('Demo controls',section('Offline playground',row('tab:browse','Browse',S.people.length+' nearby profiles')+row('location','Explore',safe(settings().location))+row('edit','Edit fictional profile',safe(me().name))+row('privacy','Privacy Settings')+row('blocks','Hides and Blocks'))+
 section('Preview',toggle('edge','Edge access','Preview the full Reconnect list locally.'))+bottom(cta('reset','Reset demo data','secondary'))+
 '<p class="help">All profiles, posts, messages, purchases and locations stay in this offline demo. Reset restores the original 200 fictional profiles.</p>');
pages.insights=()=>plainPage('Insights',settings().personalize?Object.entries(S.insights).map(([key,value],i)=>section(key,`<div class="insight"><b>${value}</b>${i<3?'<div class="bars">'+[22,41,76,93,68,40].map(n=>'<i style="height:'+n+'%"></i>').join('')+'</div>':''}${b('forget:'+i,'Remove','gold')}</div>`)).join('')||noResults('No insights yet',''):noResults('Personalization is off','privacy','Privacy Settings'));
pages.subscription=()=>plainPage('My Subscription',section('Current plan',row('info:Manage Subscription','Unlimited','Manage')+row('edge:discover','Edge',settings().edge?'Preview active':'Upgrade')));
pages.account=()=>plainPage(r.title,section('Preview only',(r.title==='Email'?['New email','Current password']:['Old password','New password','Confirm password']).map(t=>`<div class="row gray">${t}</div>`).join(''))+bottom('<button class="cta" disabled>Change '+r.title+'</button>')+'<p class="help">Credentials are disabled in this offline prototype.</p>');
pages.pin=()=>plainPage('PIN',toggle('pin','Enable PIN','Preview only. No PIN is stored.'));
pages.safety=()=>plainPage('Safety & Privacy Center',`<div class="safetyHero">${icon('shield',67)}<h1>Safety & Privacy Center</h1></div>`+
 tabsLocal()+section('Guides',menuEntries(r.private?['Your Privacy & AI','Protect your identity','Location privacy']:['Meeting up','Reporting a profile','Staying safe online']))+row('privacy','Privacy Settings'));
function tabsLocal(){return `<div class="tabs">${b('safeTab:0','Safety',r.private?'':'active')}${b('safeTab:1','Privacy',r.private?'active':'')}</div>`}
pages.health=()=>plainPage('Health Center',section('Health',menuEntries(['Free HIV Home Test','Testing Resources','Sexual Health']))+row('edit','Edit Profile'));
pages.icon=()=>plainPage('Discreet App Icon',`<div class="iconPreview">${iconChoice(r.preview||settings().icon,80)}</div><div class="icons">${['Grindr','Chat','Camera','Settings'].map(t=>b('previewIcon:'+t,iconChoice(t,40)+'<small>'+t+'</small>',(r.preview||settings().icon)===t?'gold':'')).join('')}</div>`+bottom(cta('setIcon','Update'))+'<p class="help">Preview only. Your device icon stays the same.</p>');
function iconChoice(t,n){return t==='Grindr'?'<img src="media/mask.svg" width="'+n+'" alt="Grindr">':icon({Chat:'message',Camera:'camera',Settings:'gear'}[t],n)}


const locations=()=>Object.keys(S.hoods);
pages.location=()=>{
 const areas=locations(),name=r.place||settings().location;
 const coords=[[51,49],[52,39],[57,14],[64,26],[58,54],[28,56],[19,36],[43,66],[29,77],[69,80]];
 return mapVisual(areas.slice(1).map((n,i)=>`<button class="hood ${n===name?'chosen':''}" data-do="place:${i+1}" style="left:${coords[i+1][0]}%;top:${coords[i+1][1]}%"><i>🏳️‍🌈</i><span>${n}</span></button>`).join(''))+
 ib('back','close','Close',25,'mapClose')+`<div class="mapSearch"><div>${b('searchLocation','⌕　'+safe(name))}${ib('place:0','locate','Current location',19)}</div>${cta('viewPlace',r.purpose==='home'?'Set Home':'View Profiles',r.place?'':'secondary')}</div>`;
};
pages.searchLocation=()=>`<div class="findLocation"><input id="find" placeholder="Search locations" aria-label="Search locations">${ib('back','close','Close')}</div>`+main('<div id="localList">'+locationRows('')+'</div>');
function locationRows(q){
 const areas=locations(),rows=arr=>arr.map(n=>row('found:'+areas.indexOf(n),icon('clock',17)+'　'+safe(n),'','','')).join('');
 return q?rows(areas.filter(n=>n.toLowerCase().includes(q.toLowerCase())))||noResults('No matching demo neighborhoods',''):
 section('Recent Searches',rows(S.recents))+section('Explore',rows(areas.filter(n=>!S.recents.includes(n))));
}
dialogs.now=()=>{
 const post=S.now.me;
 return sheet('Right Now',`<p class="center gray">${post.active?'<span class="purple">Active</span>':'Inactive'}　${timerLeft()}m left</p>${!post.active?'<p class="help">Turn Right Now back on to reactivate your session before your time runs out.</p>':''}
 <div class="nowDraft ${post.active?'':'dormant'}"><div>${avatar(me(),84)}<textarea id="postText" placeholder="What are you looking for?" maxlength="140">${safe(modal.text)}</textarea></div>
 ${row('hosting',icon('home',19)+'　Hosting','','',sw(modal.hosting))}
 ${row('accuracy',icon('map',19)+'　Location Accuracy',modal.accuracy,'Shown on the simulated map.')}</div>`,
 post.active?cta('saveNow','Save','nowSave'):cta('close','Close','secondary'),ib('close','info','Dismiss'),b('activeNow',sw(post.active),'purpleSwitch','Right Now status'),'rn');
};
dialogs.post=()=>{
 const p=person(modal.id);return sheet(p.name,`<div class="post">${avatar(p,78)}<div><b>${safe(S.now[p.id].text)}</b><p class="gray">${dist(p)} · ${S.now[p.id].hosting?'Hosting':'Nearby'}</p></div></div>`,cta('profile:'+p.id,'View profile','secondary')+cta('chat:'+p.id,'Chat','nowSave'));
};
dialogs.edge=()=>`<aside class="sheet edge tall"><i class="grip"></i>${ib('close','close','Close',26,'dismissEdge')}<h2>✦ Edge</h2>
<div class="edgePitch"><h1>${modal.mode==='reconnect'?'Second chances':'Faster discovery'}</h1><p>${modal.mode==='reconnect'?'Catch up on conversations you left open.':'See who stands out nearby.'}</p></div>
<div class="plans">${b('plan:0','<b>1 week</b><span>$69.99</span>',modal.plan?'':'chosen')}${b('plan:1','<i>Popular</i><b>1 month</b><span>$119.99　Save 61%</span>',modal.plan?'chosen':'')}</div>
${cta('edgePreview','Continue')}<small>Local preview only. No payment, subscription or renewal.</small></aside>`;
dialogs.info=()=>sheet(modal.title,`<p class="infoText">${safe(modal.body||'This destination is outside the offline demo. No account or device changes will be made.')}</p>`,cta('close','Done'));
dialogs.menu=()=>sheet(modal.title,modal.items.map(([a,t])=>row(a,t,'','',arrow())).join(''));
dialogs.confirm=()=>sheet(modal.title,`<p class="infoText">${safe(modal.body)}</p>`,cta(modal.yes,modal.action)+cta('close','Cancel','secondary'));
dialogs.attach=()=>sheet('Share a photo',`<div class="grid">${me().photos.map((f,i)=>b('share:'+i,image(f),'tile','Share photo '+(i+1))).join('')}</div>`);


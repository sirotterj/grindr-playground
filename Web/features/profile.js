'use strict';
function profileDistance(p) {
  if (settings().units !== 'Metric' && p.distance < 305)
    return Math.round(p.distance * 3.28084) + ' feet away';
  return formattedDistance(p) + ' away';
}
function profileFacts(p) {
  const inches = Math.round(p.height / 2.54),
    metric = settings().units === 'Metric';
  return [
    p.height ? (metric ? p.height + ' cm' : Math.floor(inches / 12) + "'" + (inches % 12) + '"') : '',
    p.weight ? (metric ? p.weight + ' kg' : Math.round(p.weight * 2.205) + ' lb') : '',
    p.body === 'Not Specified' ? '' : p.body,
  ].filter(Boolean);
}
function statusLine(p, own) {
  const online = p.online && !(own && settings().incognito);
  const seen =
    p.seen < 60
      ? p.seen + ' minutes'
      : Math.floor(p.seen / 60) + ' ' + (p.seen < 120 ? 'hour' : 'hours');
  return `<div class="presence">${online ? dot + '<span class="green">Online now</span>' : own ? 'Incognito' : 'Online ' + seen + ' ago'}${own ? '' : '<span class="away">' + icon('locate', 14) + ' ' + profileDistance(p) + '</span>'}</div>`;
}
function factsLine(items) {
  return items.map(escapeText).join('<span class="pipe"> | </span>');
}
function profileSummary(p, basic) {
  const arrow = positionIcons[options.position.indexOf(p.position)];
  const position =
    arrow && p.showPosition !== false && p.position !== 'Not Specified'
      ? icon(arrow, 15) + '<span>' + escapeText(p.position) + '</span>'
      : '';
  const measures = basic.length ? icon('ruler', 15) + '<span>' + factsLine(basic) + '</span>' : '';
  return position || measures ? `<div class="quickMeasures">${position}${measures}</div>` : '';
}
function infoRow(ic, values, label = '', action = '') {
  const a = [values].flat().filter((t) => t && !['Not Specified', 'Do Not Show'].includes(t));
  if (!a.length) return '';
  return `<div class="detailRow">${icon(ic, 16)}<div>${label ? '<span>' + escapeText(label) + ' </span>' : ''}${escapeText(a.join(', '))}</div>${action ? iconButton(action, 'info', 'More information', { size: 16, className: 'detailInfo' }) : ''}</div>`;
}
function sectionInfo(title, body) {
  return body ? '<section class="profileBlock"><h3>' + title + '</h3>' + body + '</section>' : '';
}
function chatFlag(p) {
  const t = session.threads[p.id];
  if (!t?.items.length) return '';
  const minutes = minutesAgo(threadUpdated(t));
  const ago =
    minutes < 1
      ? 'just now'
      : minutes === 1
        ? '1 minute ago'
        : minutes < 60
          ? minutes + ' minutes ago'
          : minAgo(minutes) + ' ago';
  return button('chat:' + p.id, icon('message', 15) + ' Chatted ' + ago, { className: 'chatted' });
}
function profileHeader() {
  const main = findElement('.profileScroll'),
    header = findElement('.floatingHeader');
  if (!main || !header) return;
  const y = main.scrollTop;
  header.classList.toggle('collapsed', y > 645);
  header.classList.toggle('moved', y > 20);
}
document.addEventListener(
  'scroll',
  (e) => {
    if (e.target.matches?.('.profileScroll')) profileHeader();
  },
  true
);
pages.profile = () => {
  const p = person(route.id),
    own = p.id === 'me',
    i = route.pic || 0,
    chat = 'chat:' + p.id;
  const title = [p.name, p.showAge === false ? '' : p.age].filter(Boolean).map(escapeText).join(' ');
  const basic = profileFacts(p),
    gender = [...(p.gender || []), ...(p.pronouns || [])];
  const tags = p.tags
    .map((t) => button('tagFilter:' + t, escapeText(t), { className: 'chip' }))
    .join('');
  const stats =
    (basic.length
      ? `<div class="detailRow">${icon('ruler', 16)}<div>${factsLine(basic)}</div></div>`
      : '') +
    (gender.length
      ? `<div class="detailRow">${icon('identity', 16)}<div>${factsLine(gender)}</div>${iconButton('genderInfo', 'info', 'Gender and pronouns', { size: 16, className: 'detailInfo' })} </div>`
      : '') +
    infoRow('people', p.showTribes === false ? [] : p.tribes) +
    infoRow('globeStand', p.ethnicity) +
    infoRow('couple', p.relationship);
  const prefs =
    infoRow('people', p.into, 'I’m into') +
    infoRow('together', p.looking, 'Looking for') +
    infoRow('homeLine', p.meet, 'Meet at') +
    infoRow('reply', p.chatPrefs, 'Chat preferences') +
    infoRow('cameraLine', p.nsfw, 'NSFW pics?') +
    infoRow(
      positionIcons[options.position.indexOf(p.position)] || 'identity',
      p.showPosition === false ? '' : p.position,
      'Position'
    );
  const health =
    infoRow('healthPlus', p.health, 'Health practices') +
    infoRow('check', p.vaccines, 'Vaccinations') +
    infoRow('ribbon', p.hiv, 'HIV status', 'healthInfo') +
    infoRow('clock', p.tested, 'Last tested');
  const socials = ['instagram', 'x', 'facebook', 'spotify']
    .filter((k) => p[k])
    .map((k) =>
      button(
        'demoSocial:' + p.id + ':' + k,
        icon(k === 'instagram' ? 'socialCamera' : 'world', 16) + '<div>' + escapeText(p[k]) + '</div>',
        { className: 'detailRow', label: labels[k] + ' · ' + p[k] }
      )
    )
    .join('');
  const marks = photoRail(p, i, true);
  const tools =
    (session.albums[p.id] ? iconButton('album:' + p.id, 'photoStack', 'Album', { size: 19 }) : '') +
    (!own && settings().personalize
      ? iconButton('jumpInsights', 'edgeStar', 'Edge Insights', { size: 17 })
      : '');
  const badge = route.forYou ? pickBadge() : own ? '' : chatFlag(p);
  const hero = `<div class="portraitStage">${photoPane(p.photos)}${marks || tools ? '<aside class="pictureControls">' + marks + tools + '</aside>' : ''}${badge}</div>`;
  const content = `<div class="profileDetails"><h1>${button('jumpDetails', title, { className: 'summaryName', label: 'Show profile details' })}</h1>${statusLine(p, own)}
 ${profileSummary(p, basic)}
 ${own || route.forYou ? '' : sameProfile(p.id)}
 ${reverseReason(p)}${route.forYou ? '' : pairProfileAction(p)}
 ${sectionInfo('MY TAGS', tags ? '<div class="tagList">' + tags + '</div>' : '')}
 ${sectionInfo('ABOUT ME', p.bio ? '<p class="aboutCard">' + escapeText(p.bio) + '</p>' : '')}
 ${sectionInfo('STATS', stats)}${sectionInfo('PREFERENCES', prefs)}${sectionInfo('HEALTH', health + button('health', 'See Health Center', { className: 'healthCenter' }))}${sectionInfo('SOCIALS', socials)}${profileInsights(p)}</div>`;
  if (route.forYou) return recommendationProfile(p, hero + content, title);
  const header = `<div class="floatingHeader">${iconButton('back', 'close', 'Close profile', { size: 25 })}<button class="compactIdentity" data-do="jumpTop">${title}<small>${own ? '' : profileDistance(p)}</small></button>
 <div class="rightHeader">${own ? iconButton('edit', 'edit', 'Edit profile') : iconButton('manage:' + p.id, 'ban', 'Hide, block or report', { size: 26 }) + button('star:' + p.id, icon(p.star ? 'star' : 'outlineStar', 27), { className: p.star ? 'icon gold' : 'icon', label: 'Favorite' })}</div>
 ${p.star ? button('note:' + p.id, session.notes[p.id] ? 'Edit note' : 'Add note', { className: 'note' }) : ''}</div>`;
  return (
    main(hero + content, 'profileScroll') +
    header +
    bottom(
      own
        ? actionButton('edit', 'Edit Profile')
        : `<div class="composeBar">${button(chat, 'Say something...', { className: 'say' })}${tapButton(p.id)}${iconButton(chat, 'reply', 'Chat', { size: 27, className: 'gold' })}</div>`
    )
  );
};

// Preview analytics use stable, fictional rates. Unlocking only reads local values.
function profileInsights(p) {
  const a = p.edgeInsights;
  if (!a || p.id === 'me' || !settings().personalize) return '';
  const access = settings().edge;
  const dial = (value, title) =>
    `<div class="metric"><div class="rate" style="--rate:${value}%"><strong>${value}%</strong></div><div>${title}<br>RATE</div></div>`;
  const keys = [
    ['Position', a.position],
    ['Age', a.age],
    ['Tribe', a.tribe],
  ];
  const badges = keys
    .map(([title, value]) =>
      access
        ? `<div>${title} <strong>${escapeText(value)}</strong></div>`
        : button('edge:insights', title + icon('goldLock', 15), {
            className: 'lockedInsight',
            label: 'Unlock ' + title,
          })
    )
    .join('');
  return `<section class="edgePanel ${access ? 'revealed' : ''}">
  <header>${icon('edgeStar', 16)}<b>Edge</b> Insights ${iconButton('aboutInsights', 'info', 'About Edge Insights', { size: 16 })}</header>
  <div class="insightGrid">${dial(a.response, 'RESPONSE')}${dial(a.initiation, 'INITIATION')}<div class="insightTags">${badges}</div></div>
  ${access ? '' : actionButton('edge:insights', 'Unlock all insights')}
 </section>`;
}
Object.assign(actions, {
  aboutInsights: () => show('insightInfo'),
  demoSocial: ([id, service]) =>
    info(
      labels[service],
      person(id)[service] + ' is a fictional profile. Social links stay inside this demo.'
    ),
  healthInfo: () =>
    info(
      'Health information',
      'These optional details are shared by the fictional profile. Visit the Health Center for available resources.'
    ),
  genderInfo: () =>
    info(
      'Gender and pronouns',
      'People choose the terms that appear here when they edit their profile.'
    ),
});

function scrollProfile(to) {
  const container = findElement('.profileScroll');
  if (!container) return;
  const top = to === 'insights' ? container.scrollHeight : to === 'details' ? 660 : 0;
  container.scrollTo({
    top,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
  });
}
Object.assign(actions, {
  jumpTop: () => scrollProfile('top'),
  jumpInsights: () => scrollProfile('insights'),
  jumpDetails: () => scrollProfile('details'),
});
dialogs.insightInfo =
  () => `<aside class="sheet insightExplanation" role="dialog" aria-label="How Insights Works">
 <i class="grip"></i><h2>How Insights Works</h2>
 <p>Profile Insights uses a person’s activity on Grindr to give you a sense of who they’re into.</p>
 <p>Compare their activity with your profile to see where your preferences line up. This preview uses fictional activity.</p>
 ${actionButton('close', 'Got It')}</aside>`;

Object.assign(actions, {
  profile: ([id]) => {
    if (visible(id)) go('profile', { id });
  },
});

Object.assign(actions, {
  star: ([id]) => {
    const p = person(id);
    p.star = !p.star;
    commit();
    toast(p.star ? 'Added to Favorites' : 'Removed from Favorites');
  },
  tap: ([id], node) => sendTap(id, node),
  note: ([id]) => textEdit('note', 'Add note', session.notes[id] || '', 250, { id }),
  manage: ([id]) =>
    menu('Profile options', [
      ['restrict:' + id + ':hidden', 'Hide'],
      ['restrict:' + id + ':blocked', 'Block'],
      ['info:Report', 'Report'],
    ]),
  restrict: ([id, k]) => {
    restrict(id, k);
    home('browse');
    toast(k === 'hidden' ? 'Profile hidden' : 'Profile blocked');
  },
  restore: ([id]) => {
    restrict(id, null);
    render();
  },
  restoreAll: ([kind]) => {
    session.people.filter((p) => p.restriction === kind).forEach((p) => delete p.restriction);
    commit();
  },
});

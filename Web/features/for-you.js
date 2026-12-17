'use strict';

// The fictional account has Unlimited. A pass affects this surface alone.
const hourMs = 60 * 60 * 1000;
const pickCount = 6;
function forYouBatch(now = Date.now(), people = gridPeople()) {
  const prior = session.dailyPicks;
  const personalized = !!settings().personalize;
  const expiry = prior?.until || session.recommendUntil;
  const sameDay = expiry > now;
  const until = sameDay ? expiry : now + (expiry ? 24 : 19) * hourMs;
  const eligible = people.filter(
    (p) => visible(p.id) && !(session.passedPicks?.[p.id] > now) && !session.threads[p.id]?.items.length
  );
  const allowed = new Set(eligible.map((p) => p.id));
  const keep = sameDay && prior?.personalized === personalized;
  const ids = new Set(keep ? prior.ids.filter((id) => allowed.has(id)) : []);
  if (keep && ids.size === Math.min(pickCount, allowed.size) && ids.size === prior.ids.length)
    return prior;

  // Keep surviving cards in order. Prefer people beyond the first grid rows
  // and rotate yesterday's cards behind fresh suggestions on a new day.
  const recent = new Set(!sameDay ? prior?.ids : []);
  const nearby = new Set(people.slice(0, 21).map((p) => p.id));
  const score = (p) =>
    Number(p.online) +
    (personalized
      ? p.tags.filter((tag) => me().tags.includes(tag)).length
      : p.edgeInsights.response / 100);
  const offset = Math.floor(until / (24 * hourMs)) % (eligible.length || 1);
  const ranked = eligible
    .slice(offset)
    .concat(eligible.slice(0, offset))
    .sort(
      (a, b) =>
        Number(recent.has(a.id)) - Number(recent.has(b.id)) ||
        Number(nearby.has(a.id)) - Number(nearby.has(b.id)) ||
        score(b) - score(a)
    );
  for (const p of ranked) {
    if (ids.size === pickCount) break;
    ids.add(p.id);
  }
  session.dailyPicks = { ids: [...ids], until, personalized };
  delete session.recommendUntil;
  save();
  return session.dailyPicks;
}

function forYouPicks(people, now = Date.now()) {
  return forYouBatch(now, people).ids;
}

function forYouTime() {
  const left = session.dailyPicks.until - Date.now();
  return left > hourMs ? Math.ceil(left / hourMs) + 'hr' : Math.max(1, Math.ceil(left / 60000)) + 'min';
}

// Refresh in place so a tester can leave the row on screen without losing their scroll position.
function refreshPickTimers() {
  if (route.page !== 'browse' || modal || !session.dailyPicks) return;
  if (session.dailyPicks.until <= Date.now()) {
    if (gridPeople().length > 18) render();
    return;
  }
  const header = findElement('.forYou header small');
  if (!header) return;
  const remaining = forYouTime();
  header.textContent = 'Refreshes in ' + remaining;
  for (const label of document.querySelectorAll('.pickCard small')) {
    label.textContent = remaining + ' left';
    const card = label.closest('button');
    const name = card.querySelector('.pickName')?.textContent || 'View profile';
    card.setAttribute('aria-label', 'For You · ' + name + ' · ' + label.textContent);
  }
}
setInterval(refreshPickTimers, 60000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refreshPickTimers();
});

function forYouRow(people) {
  if (people.length < 5) return '';
  const picks = forYouPicks(people);
  const remaining = forYouTime();
  const heading = `<header><span>${icon('forYouSpark', 17)}</span> For You<small>Refreshes in ${remaining}</small></header>`;
  // Keep narrow grids honest without leaving a lone ad in the feed.
  if (picks.length < 5) return '';
  const cards = picks.map((id) => {
    const p = person(id);
    const name = p.name ? '<span class="pickName">' + escapeText(p.name) + '</span>' : '';
    return button(
      'recommendation:' + id,
      image(p.photos[0]) + name + '<small>' + remaining + ' left</small>',
      {
        className: 'pickCard',
        label: 'For You · ' + (p.name || 'View profile') + ' · ' + remaining + ' left',
      }
    );
  });
  const ad = `<div class="adArtwork"><strong>woodwork</strong><span>by Grindr</span></div><div><em>AD</em><b>Sexual health</b>Explore PrEP</div>`;
  cards.splice(
    2,
    0,
    button('sampleAd', ad, { className: 'pickCard promo', label: 'Woodwork by Grindr · Ad preview' })
  );
  return `<section class="forYou">${heading}<div class="forYouStrip">${cards.join('')}</div></section>`;
}

actions.recommendation = ([id]) => {
  if (!forYouPicks(gridPeople()).includes(id)) return;
  const hint = !session.sawPassHint;
  if (hint) {
    session.sawPassHint = true;
    save();
  }
  go('profile', { id, forYou: true, hint });
};

// Replace the open card. Back always returns to the same place in Browse.
function advancePick() {
  const [id] = forYouPicks(gridPeople());
  if (historyStack.at(-1)?.page === 'browse') historyStack.at(-1).carouselX = 0;
  if (!id) return backOut();
  route = { page: 'profile', id, forYou: true };
  render(false);
}

function currentPick(id) {
  return route.page === 'profile' && route.forYou && route.id === id && !modal;
}

actions.passPick = ([id]) => {
  if (!currentPick(id)) return;
  if (!forYouPicks(gridPeople()).includes(id)) return advancePick();
  session.passedPicks ??= {};
  session.passedPicks[id] = Date.now() + 60 * 24 * hourMs;
  save();
  advancePick();
};

actions.sendPick = ([id]) => {
  if (!currentPick(id) || !canChat(id)) return;
  const text = findElement('#pickDraft')?.value ?? route.draft;
  if (!text?.trim()) return;
  queueOutgoingMessage(id, text, { forYou: true });
  advancePick();
};

function pickBadge() {
  return `<span class="pickBadge">${icon('forYouSpark', 15)}For You</span>`;
}

function recommendationProfile(p, body, title) {
  const backButton = iconButton('back', 'close', 'Close recommendation', { size: 25 });
  const identity = `<button class="compactIdentity" data-do="jumpTop">${title}<small>${profileDistance(p)}</small></button>`;
  const hint = route.hint
    ? '<aside class="passHint"><b>NEW</b> Pass people you’re not into to improve For You</aside>'
    : '';
  const pass = iconButton('passPick:' + p.id, 'pass', 'Pass', { size: 22, className: 'passPick' });
  const send = iconButton('sendPick:' + p.id, 'up', 'Send message', { size: 20, className: 'send' });
  const field = `<div class="say"><input id="pickDraft" aria-label="For You message" placeholder="Say something..." autocomplete="off" enterkeyhint="send" maxlength="1000" value="${escapeText(route.draft || '')}">${send}</div>`;
  return (
    main(body, 'profileScroll') +
    '<div class="pickShade" aria-hidden="true"></div>' +
    `<div class="floatingHeader">${backButton}${identity}</div>` +
    bottom(`<div class="composeBar pickActions">${hint}${pass}${field}</div>`)
  );
}

// Touching the dimmed background closes the keyboard, leaving the draft in place.
document.addEventListener('pointerdown', (event) => {
  if (event.target.matches?.('.pickShade')) findElement('#pickDraft')?.blur();
  if (event.target.closest?.('.pickActions .send')) event.preventDefault();
});

// A software keyboard reduces the visible viewport. A connected hardware keyboard need not.
function positionPickComposer() {
  const viewport = window.visualViewport;
  const footer = findElement('.pickActions')?.parentElement;
  if (!viewport || !footer) return;
  const phone = findElement('#phone').getBoundingClientRect();
  // WebKit can pan the layout viewport as well as shortening it for the keyboard.
  const scale = phone.width / 440;
  const pan = Math.max(0, -phone.top);
  const covered = Math.max(0, phone.bottom - viewport.height);
  findElement('#screen').style.setProperty('--pick-pan', pan / scale + 'px');
  footer.style.bottom = covered / scale + 'px';
}
window.visualViewport?.addEventListener('resize', positionPickComposer);
window.visualViewport?.addEventListener('scroll', positionPickComposer);
window.addEventListener('scroll', positionPickComposer);
document.addEventListener('focusin', (event) => {
  if (event.target.id !== 'pickDraft') return;
  route.hint = false;
  findElement('.passHint')?.remove();
  positionPickComposer();
});

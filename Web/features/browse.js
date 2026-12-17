'use strict';
const front = () =>
  '<div class="browseHeader">' +
  frontTabs() +
  wingmanButton() +
  experimentButton() +
  '</div>' +
  labsHint() +
  button('location', icon('locate', 15) + ' ' + escapeText(settings().location), {
    className: 'location',
  });
const boost = () =>
  button('boost', (session.boostUntil > Date.now() ? 'Boosting' : 'Boost') + icon('bolt', 18, 'green'), {
    className: 'float',
  });
const nowLabel = (t) =>
  timerLeft()
    ? `<span>Right Now</span><i class="timer ${currentPost() ? 'active' : ''}">${icon('drops', 23)}</i>`
    : `<span>${t}<small>${settings().free} Free</small></span>${icon('drops', 23, 'purple')}`;
function tile(p) {
  const hot = session.flags.heat && session.reels[p.id];
  return button(
    (hot ? 'heat:' : 'profile:') + p.id,
    image(p.photos[0]) +
      (settings().mark && recentlyChatted(p.id)
        ? '<span class="recentMark">' + icon('turn', 14) + '</span>'
        : '') +
      (hot ? `<span class="heatmark">${icon('play', 10)} Heat</span>` : '') +
      `<span class="tilelabel">${handle(p)}</span>`,
    { className: 'tile', label: (p.name || 'View profile') + (hot ? ' · Heat' : '') }
  );
}
pages.browse = () => {
  const f = settings().filterOn ? session.filters : {},
    people = gridPeople(),
    cards = people.map((p) => {
      const pick = pairTile(p.id);
      return pick ? '<div class="jointTile">' + tile(p) + pick + '</div>' : tile(p);
    });
  if (cards.length > 18) cards.splice(15, 0, forYouRow(people));
  const filters = rail(
    button('filters', icon('sliders', 15), { className: 'chip selected', label: 'Filters' }) +
      (experimentOn('reverse') ? pill('reverse', 'Their Type', session.theirType) : '') +
      filterRail(['star', 'online'], f) +
      browseExperiments() +
      filterRail(['now', 'age', 'position', 'fresh', 'tags'], f) +
      pill('filters', 'More Filters', true)
  );
  const caption = reverseEnabled()
    ? button('reverseInfo', icon('info', 16) + typeCaption(people.length), {
        className: 'typeCaption',
      })
    : '';
  const grid = cards.length
    ? `<div class="grid">${cards.join('')}</div>`
    : reverseEnabled()
      ? noResults('Try the full grid', 'reverse', 'Show everyone')
      : noResults();
  return (
    main(
      front() + `<div class="stickyFilters">${filters}${caption}${pairBanner()}</div>` + grid,
      'feed'
    ) +
    button('toTop', icon('arrowUp', 17), { className: 'backToTop', label: 'Back to top' }) +
    `<div class="floats">${boost()}${button('joinNow', nowLabel(timerLeft() ? 'My post' : 'Right Now'), { className: 'float' })}</div>`
  );
};
actions.sampleAd = () => show('sampleAd');
dialogs.sampleAd = () =>
  sheet(
    'Woodwork by Grindr',
    '<div class="woodworkHero"></div><p class="infoText"><strong>Sexual health on your terms</strong><br>Explore PrEP and sexual health care with Woodwork.</p><p class="infoText">Ad preview only. No information is collected or shared.</p>',
    actionButton('close', 'Done')
  );
actions.toTop = () => findElement('main.feed')?.scrollTo({ top: 0, behavior: 'smooth' });
document.addEventListener(
  'scroll',
  (e) => {
    if (e.target.matches?.('main.feed'))
      findElement('.backToTop')?.classList.toggle('up', e.target.scrollTop > 500);
  },
  true
);

function personalizationNotice() {
  return frontTabs() + main(noResults('Personalization is off', 'privacy', 'Review privacy settings'));
}
pages.discover = () => {
  if (!settings().personalize) return personalizationNotice();
  const picks = available().filter((p) => !session.skipped?.includes(p.id));
  const p = picks[(route.index || 0) % picks.length];
  if (!p) return frontTabs() + main(noResults('You’re all caught up', 'rediscover', 'Start again'));
  route.id = p.id;
  return (
    frontTabs() +
    main(
      `<div class="feature">${button('profile:' + p.id, image(p.photos[route.pic || 0], '', true), { className: 'cover', label: 'View ' + (p.name || 'profile') })}
 ${photoRail(p, route.pic || 0)}<div class="featuredInfo"><h1>${handle(p)} <span>${p.age}</span></h1>
 </div>
 <div class="trio">${iconButton('skip', 'pass', 'Skip', { size: 28, className: 'circle' })}${iconButton('chat:' + p.id, 'message', 'Message', { size: 35, className: 'circle big' })}${tapButton(p.id, 'circle')}</div></div>`,
      'discovery'
    )
  );
};

Object.assign(actions, {
  tagFilter: ([t]) => {
    session.filters = { tags: [t] };
    settings().filterOn = true;
    home('browse');
  },
  why: ([id]) => {
    const shared = person(id).tags.filter((t) => me().tags.includes(t));
    info(
      'Picked for you',
      shared.length
        ? 'You both like ' + shared.join(', ') + '.'
        : 'You’re nearby. ' +
            person(id).name +
            ' is looking for ' +
            person(id).looking.join(' and ').toLowerCase() +
            '.'
    );
  },
  skip: () => {
    (session.skipped ??= []).push(route.id);
    route.pic = 0;
    commit();
  },
  rediscover: () => {
    session.skipped = [];
    commit();
  },
});

Object.assign(actions, {
  boost: () =>
    session.boostUntil > Date.now()
      ? info(
          'Boost active',
          'Demo Boost ends in ' + Math.ceil((session.boostUntil - Date.now()) / 60000) + ' min.'
        )
      : ask(
          'Boost',
          'Preview a 30-minute Boost in this offline demo. No payment required.',
          'Start preview',
          'startBoost'
        ),
  startBoost: () => {
    session.boostUntil = Date.now() + 1800000;
    commit();
  },
});

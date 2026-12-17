'use strict';
function filterRail(keys, f = {}) {
  return keys
    .map((k) => {
      const active = k === 'blur' ? settings().blur : filterActive(f[k]);
      const label = k === 'star' ? icon('star', 16) : k === 'age' && active ? f[k].join('–') : labels[k];
      return button('filter:' + k, label, {
        className: 'chip' + (active ? ' selected' : ''),
        label: labels[k],
      });
    })
    .join('');
}

dialogs.filter = () => {
  const { key: k, values: v } = modal;
  let body;
  if (numeric[k]) {
    const items = range(...numeric[k]);
    modal.items = items;
    body = `<div class="wheels">${wheel(k, items, v[0], 0)}<span>to</span>${wheel(k, items, v[1], 1)}</div>`;
  } else if (k === 'position')
    body =
      '<div class="rects">' +
      options.position
        .map((label, i) => filterButton('pickFilter:' + i, positionIcons[i], label, v.includes(label)))
        .join('') +
      '</div>';
  else body = rects(options[k], v, 'pickFilter');
  return sheet(
    labels[k],
    body,
    actionButton('applyFilter', 'Apply'),
    button('resetFilter', 'Reset', { className: 'gold' }),
    numeric[k] ? button('useRange', switchIndicator(modal.use), { label: 'Use range' }) : '',
    'selector'
  );
};

// A remembered choice can be greyed out. Only active choices enter the query.
const photoKeys = ['photos', 'face', 'album'];
const defaultMemory = () => ({
  age: [21, 48],
  position: ['Vers Top', 'Versatile', 'Vers Bottom', 'Bottom'],
  photos: ['photos'],
  body: ['Average', 'Toned'],
  relationship: ['Single', 'Dating', 'Open Relationship'],
});
const filterTitles = {
  ...labels,
  photos: 'Photos',
  into: "Tribes They're Into",
  unchatted: "Haven't Chatted Today",
};
const positionIcons = [
  'arrowUp',
  'arrowNE',
  'arrowBoth',
  'arrowSW',
  'arrowDown',
  'arrowSide',
  'posUnset',
];
const selectedPhotos = () => photoKeys.filter((k) => route.draft[k]);
function startFilters() {
  const memory = clone(session.filterMemory || defaultMemory());
  const draft = clone(session.filters);
  for (const [k, v] of Object.entries(draft)) if (Array.isArray(v) && v.length) memory[k] = v.slice();
  const live = photoKeys.filter((k) => draft[k]);
  if (live.length) memory.photos = live;
  go('filters', { draft, memory, enabled: settings().filterOn });
}
function switchCriterion(k) {
  const d = route.draft,
    m = route.memory;
  if (k === 'photos') {
    const active = selectedPhotos();
    if (active.length) {
      m.photos = active;
      for (const key of photoKeys) delete d[key];
    } else for (const key of m.photos?.length ? m.photos : ['photos']) d[key] = true;
  } else if (filterActive(d[k])) {
    if (Array.isArray(d[k])) m[k] = d[k].slice();
    delete d[k];
  } else if (m[k]?.length) d[k] = m[k].slice();
  else if (options[k] || numeric[k]) {
    filter(k);
    return;
  } else d[k] = true;
  render();
}
function photoChoice(k) {
  const d = route.draft;
  if (d[k]) delete d[k];
  else d[k] = true;
  route.memory.photos = selectedPhotos();
  render();
}
function positionChoice(i) {
  const list = (route.draft.position || route.memory.position || []).slice();
  // Picking an option explicitly activates that group.
  flip(list, options.position[i]);
  route.memory.position = list.slice();
  if (list.length) route.draft.position = list;
  else delete route.draft.position;
  render();
}
function criterion(k) {
  const active = k === 'photos' ? selectedPhotos().length > 0 : filterActive(route.draft[k]);
  const value = route.draft[k] || route.memory[k];
  const selectable = !!(numeric[k] || options[k]) && k !== 'position';
  const display =
    Array.isArray(value) && !['age', 'position', 'photos'].includes(k)
      ? value.map((x) => formatField(k, x)).join(numeric[k] ? ' - ' : ', ')
      : '';
  const text =
    `<span>${filterTitles[k]}</span>` + (display ? `<small>${escapeText(display)}</small>` : '');
  return `<div class="criterion ${active ? 'enabled' : ''}">
  ${button('flipCriterion:' + k, choose(active), { className: 'criterionCheck', label: (active ? 'Disable ' : 'Enable ') + filterTitles[k] })}
  ${button((selectable ? 'filter:' : 'flipCriterion:') + k, text, { className: 'criterionLabel' })}</div>`;
}
function filterButton(action, ic, title, on) {
  return button(action, icon(ic, 22) + escapeText(title), {
    className: 'filterChoice' + (on ? ' selected' : ''),
    label: title,
  });
}
pages.filters = () => {
  const age = route.draft.age || route.memory.age || numeric.age;
  const pos = route.draft.position || route.memory.position || [];
  const picks = selectedPhotos(),
    photos = picks.length ? picks : route.memory.photos || [];
  const ageRange = button('filter:age', age.join(' - ') + ' yrs' + icon('triangle', 13), {
    className: 'ageRange' + (route.draft.age ? ' enabled' : ''),
  });
  const positions = options.position
    .map((label, i) => filterButton('inlinePos:' + i, positionIcons[i], label, pos.includes(label)))
    .join('');
  const pictures = photoKeys
    .map((key, i) =>
      filterButton(
        'photoChoice:' + key,
        ['savedPic', 'faceFilter', 'photoStack'][i],
        labels[key],
        photos.includes(key)
      )
    )
    .join('');
  const group = (active, content) =>
    `<div class="inlineFilter ${active ? 'enabled' : ''}">${content}</div>`;
  const more = [
    'tribes',
    'into',
    'body',
    'height',
    'weight',
    'relationship',
    'nsfw',
    'looking',
    'meet',
    'unchatted',
    'health',
  ];
  return (
    bar(
      'Filters',
      button('master', switchIndicator(route.enabled), { label: 'Enable filters' }),
      close()
    ) +
    main(
      `<div class="filterFields ${route.enabled ? '' : 'masterOff'}">${['star', 'online', 'now', 'age'].map(criterion).join('')}
   ${ageRange}${criterion('position')}${group(pos.length && filterActive(route.draft.position), positions)}
   ${criterion('photos')}${group(picks.length, pictures)}
   <section><h3>More Filters</h3>${more.map(criterion).join('')}</section></div>`,
      'allFilters'
    ) +
    bottom(actionButton('applyAll', 'Apply'))
  );
};
function applyCriterion() {
  const { key: k, values: v } = modal,
    f = activeFilters();
  if (route.page === 'browse') settings().filterOn = true;
  const memory = route.page === 'filters' ? route.memory : (session.filterMemory ??= defaultMemory());
  const choice = numeric[k] ? v.slice().sort((a, b) => a - b) : v.slice();
  const full = JSON.stringify(numeric[k]) === JSON.stringify(choice);
  if (route.page === 'filters' || route.page === 'browse') {
    if (choice.length && !full) memory[k] = choice.slice();
    else delete memory[k];
  }
  if (!modal.use || !choice.length || full) delete f[k];
  else f[k] = choice;
  if (route.page === 'filters') render();
  else {
    if (findElement('main')) findElement('main').scrollTop = 0;
    commit();
  }
}
Object.assign(actions, {
  flipCriterion: ([k]) => switchCriterion(k),
  photoChoice: ([k]) => photoChoice(k),
});

function activeFilters() {
  if (route.page === 'filters') return route.draft;
  if (route.page === 'browse') return session.filters;
  return (route.filters ??= {});
}
function filter(key) {
  if (route.page === 'reconnect' && !settings().edge && ['met', 'contender', 'media'].includes(key)) {
    show('edge', { mode: 'reconnect', plan: 0, filter: key });
    return;
  }
  if (key === 'blur') {
    settings().blur = !settings().blur;
    commit();
    return;
  }
  const f = activeFilters();
  if (options[key] || numeric[key]) {
    show('filter', {
      key,
      values: clone(
        f[key] ||
          (route.page === 'filters'
            ? route.memory[key]
            : route.page === 'browse'
              ? session.filterMemory?.[key]
              : null) ||
          numeric[key] ||
          []
      ),
      use: true,
    });
    return;
  }
  if (route.page === 'browse') settings().filterOn = true;
  f[key] = !f[key];
  if (route.page !== 'filters') {
    route.y = 0;
    if (findElement('main')) findElement('main').scrollTop = 0;
  }
  commit();
}

Object.assign(actions, {
  filters: startFilters,
  filter: ([k]) => filter(k),
  master: () => {
    route.enabled = !route.enabled;
    render();
  },
  resetFilters: () => {
    route.draft = {};
    route.memory = {};
    route.enabled = true;
    render();
  },
  clear: () => {
    if (route.page === 'browse') session.filters = {};
    else route.filters = {};
    commit();
  },
  applyAll: () => {
    settings().filterOn = route.enabled;
    session.filters = route.draft;
    session.filterMemory = route.memory;
    save();
    if (historyStack.length) historyStack.at(-1).y = 0;
    backOut();
  },
  inlinePos: ([i]) => positionChoice(+i),
  pickFilter: ([i]) => {
    flip(modal.values, options[modal.key][i]);
    drawModal();
  },
  useRange: () => {
    modal.use = !modal.use;
    drawModal();
  },
  resetFilter: () => {
    modal.values = clone(numeric[modal.key] || []);
    modal.use = true;
    drawModal();
  },
  applyFilter: applyCriterion,
  pickWheel: ([slot, i]) => {
    modal.values[slot] = modal.items[i];
    modal.use = true;
    drawModal();
  },
});

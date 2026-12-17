'use strict';
// Coordinates on the atlas are meters east/south of Bedford Ave and North 7th.
// Profiles and the neighborhood database use east/north, so flip y at the boundary.
const mapCenter = (name) => {
  const [x, y] = session.hoods[name] || [0, 0];
  return { x, y: -y };
};
const atlasPaths = new WeakMap();
const districtLabels = [
  ['UPPER WEST SIDE', -3860, -7750],
  ['UPPER EAST SIDE', -1100, -6200],
  ['LINCOLN SQUARE', -3600, -6260],
  ['MIDTOWN EAST', -1990, -3950],
  ['CHELSEA', -4160, -3020],
  ['SOHO', -3550, -620],
  ['EAST VILLAGE', -2020, -1090],
  ['ASTORIA', 3040, -5500],
  ['SUNNYSIDE', 3200, -2590],
  ['LONG ISLAND CITY', 1140, -3050],
  ['GREENPOINT', 210, -1420],
  ['WILLIAMSBURG', 420, 460],
  ['BUSHWICK', 3600, 2050],
  ['BEDFORD STUYVESANT', 1520, 3430],
  ['DOWNTOWN BROOKLYN', -2420, 2800],
  ['PARK SLOPE', -1860, 5400],
  ['GOWANUS', -2730, 4870],
  ['CROWN HEIGHTS', 890, 5270],
  ['FLATBUSH', -10, 8120],
  ['DUMBO', -2710, 1530],
  ['CLINTON HILL', -760, 3060],
  ['NAVY YARD', -940, 1830],
  ['VINEGAR HILL', -2100, 1510],
  ['PROSPECT HEIGHTS', -910, 4320],
  ['BOERUM HILL', -2430, 3600],
  ['FORT GREENE', -1470, 2760],
  ['RED HOOK', -4310, 4650],
  ['EAST WILLIAMSBURG', 1650, 620],
  ['RIDGEWOOD', 4650, 1090],
];
const greenLabels = [
  ['Central Park', -770, -6830],
  ['Prospect Park', -1040, 6240],
  ['McCarren Park', 540, -401],
  ['Domino Park', -869, 323],
  ['Fort Greene Park', -1420, 2680],
  ['Tompkins Square Park', -2030, -940],
  ['Grand Army Plaza', -1060, 4990],
];
const atlasCredit = '<span class="mapCredit">OpenFreeMap · © OpenMapTiles · © OpenStreetMap</span>';
const mapCanvas = (view, kind = 'static') =>
  `<canvas aria-hidden="true" class="nycMap" data-atlas="${kind}" data-x="${view.x}" data-y="${view.y}" data-scale="${view.scale}"></canvas>`;
function mapPath(tile, key) {
  if (!atlasPaths.has(tile)) atlasPaths.set(tile, {});
  const cache = atlasPaths.get(tile);
  return (cache[key] ??= new Path2D(tile[key]));
}
function paintAtlas(canvas, view) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  const ratio = Math.min(2.5, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  const ctx = canvas.getContext('2d'),
    s = view.scale;
  const left = view.x - (w * s) / 2,
    top = view.y - (h * s) / 2;
  const screen = (x, y) => [(x - left) / s, (y - top) / s];
  const visibleTiles = window.NYC.tiles.filter(
    (t) =>
      t.x < left + w * s &&
      t.x + window.NYC.size > left &&
      t.y < top + h * s &&
      t.y + window.NYC.size > top
  );
  ctx.setTransform(ratio / s, 0, 0, ratio / s, (-left * ratio) / s, (-top * ratio) / s);
  ctx.fillStyle = '#35465d';
  ctx.fillRect(left, top, w * s, h * s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const layers = [
    ['parks', '#005a53'],
    ['water', '#1d3779'],
    ['piers', '#35455b'],
  ];
  if (s < 4.8) layers.push(['buildings', '#405068']);
  if (s < 6.4) layers.push(['paths', '#536279', 0.7], ['tracks', '#2d394e', 1.1]);
  layers.push(
    ['streets', '#5e6d80', Math.max(0.48, 4 / s)],
    ['arteries', '#28374e', Math.max(1.7, 9 / s)],
    ['arteries', '#8391a8', Math.max(1.15, 7 / s)],
    ['highways', '#21324b', Math.max(3.5, 13 / s)],
    ['highways', '#92a3c3', Math.max(2.4, 10 / s)]
  );
  for (const tile of visibleTiles) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(tile.x, tile.y, window.NYC.size + 0.8, window.NYC.size + 0.8);
    ctx.clip();
    for (const [key, color, width] of layers) {
      if (!tile[key]) continue;
      if (width) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width * s;
        ctx.stroke(mapPath(tile, key));
      } else {
        ctx.fillStyle = color;
        ctx.fill(mapPath(tile, key));
      }
    }
    ctx.restore();
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const occupied = [],
    names = new Set();
  function label(text, x, y, color, size, angle = 0) {
    const [cx, py] = screen(x, y);
    // Leave space for the meeting pin when a park label shares its coordinates.
    const underPin =
      canvas.dataset.atlas === 'static' && Math.abs(cx - w / 2) < 1 && Math.abs(py - h / 2) < 1;
    const cy = underPin ? py + 16 : py;
    if (cx < 0 || cy < 4 || cx > w || cy > h - 5 || names.has(text)) return;
    ctx.font = `600 ${size}px -apple-system,Arial,sans-serif`;
    const width = ctx.measureText(text).width;
    const rad = (angle * Math.PI) / 180;
    const dx = Math.abs((Math.cos(rad) * width) / 2) + 5,
      dy = Math.abs((Math.sin(rad) * width) / 2) + 8;
    if (occupied.some((o) => Math.abs(cx - o.x) < dx + o.dx && Math.abs(cy - o.y) < dy + o.dy)) return;
    occupied.push({ x: cx, y: cy, dx, dy });
    names.add(text);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rad);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#1f314acc';
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }
  for (const [name, x, y] of greenLabels.slice(0, s > 10 ? 2 : undefined))
    label('● ' + name, x, y, '#79de81', 10.5);
  label('East River', -1360, -350, '#63a3e2', 11, 72);
  for (const [name, x, y] of districtLabels) label(name, x, y, '#c3cede', s > 8 ? 9 : 10);
  for (const [name, x, y, angle, length, major] of window.NYC.streetNames) {
    if (length / s < name.length * 5.4 || (!major && s > 8)) continue;
    label(name.toUpperCase(), x, y, '#afbdd7', s > 7 ? 8 : 9, angle);
  }
}
const extent = (v, low, high) => Math.max(low, Math.min(high, v));
function mapAt() {
  const center = mapCenter(route.place || settings().location);
  const overview = !route.place && settings().location === 'Current location';
  return (route.viewport ??= overview ? { x: -650, y: -420, scale: 19 } : { ...center, scale: 15 });
}
function mapFrame(kind, children) {
  return `<div class="worldMap">${mapCanvas(mapAt(), kind)}<div class="mapLayer">${children}</div>${atlasCredit}</div>`;
}
const coordinate = (x, y) => `data-east="${x}" data-south="${y}"`;
function nearbyMap(people) {
  const dots = people
    .slice()
    .reverse()
    .map((p) => {
      const post = session.now[p.id];
      return `<button class="mapPerson" data-do="post:${p.id}" ${coordinate(p.xy[0], -p.xy[1])} aria-label="${escapeText(p.name || 'View profile')} · ${formattedDistance(p)}">
      ${avatar(p, 64)}<span>${p.online ? dot : ''}${post.hosting ? icon('home', 14) : ''}</span></button>`;
    })
    .join('');
  const joined = people
    .slice()
    .sort((a, b) => session.now[a.id].minutes - session.now[b.id].minutes)
    .slice(0, 3)
    .reverse();
  return (
    mapFrame('now', dots) +
    `<div class="liveJoins">${joined.map((p) => button('post:' + p.id, avatar(p, 32) + escapeText(p.name || 'Someone') + ' joined')).join('')}</div>` +
    iconButton('recenter', 'crosshair', 'Recenter', { size: 24, className: 'mapTarget' }) +
    (people.length ? '' : button('clear', 'No posts nearby · Clear filters', { className: 'mapEmpty' }))
  );
}
function explorePins() {
  const view = mapAt(),
    source = locations().slice(1);
  const cursor = route.place ? view : mapCenter(settings().location);
  const heat = source
    .map((name) => {
      const { x, y } = mapCenter(name);
      return `<span class="warmth" ${coordinate(x, y)}></span>`;
    })
    .join('');
  // Wide views label just the three main areas. Zoom in to select individual neighborhoods.
  const overview = view.scale >= 14;
  const pins = overview
    ? [
        { ...mapCenter("Hell's Kitchen"), names: ["Hell's Kitchen"] },
        { x: -3650, y: -2080, names: ['West Village', 'Chelsea', 'Greenwich Village'] },
        { x: 1100, y: 750, names: ['Williamsburg', 'Greenpoint', 'East Williamsburg'] },
      ]
    : [];
  if (!overview)
    for (const name of source) {
      const { x, y } = mapCenter(name);
      const nearest = pins.find(
        (p) => Math.abs(p.x - x) < view.scale * 120 && Math.abs(p.y - y) < view.scale * 75
      );
      if (nearest) nearest.names.push(name);
      else pins.push({ x, y, names: [name] });
    }
  return (
    heat +
    pins
      .map(({ x, y, names }) => {
        const group = names.length > 1,
          action = group
            ? 'cluster:' + locations().indexOf(names[0])
            : 'place:' + locations().indexOf(names[0]);
        return `<button class="hood ${route.place && names.includes(route.place) ? 'chosen' : ''}" ${coordinate(x, y)} data-do="${action}" aria-label="${escapeText(names.join(', '))}"><i>🏳️‍🌈${group ? ' ' + names.length : ''}</i>${group ? '' : '<span>' + escapeText(names[0]) + '</span>'}</button>`;
      })
      .join('') +
    `<i class="mapCursor" ${coordinate(cursor.x, cursor.y)}></i>`
  );
}
pages.location = () => {
  const name = route.place || settings().location;
  return (
    mapFrame('explore', explorePins()) +
    iconButton('back', 'close', 'Close', { size: 25, className: 'mapClose' }) +
    `<div class="mapSearch"><div>${button('searchLocation', icon('searchGlass', 17) + escapeText(name))}${iconButton('recenter', 'crosshair', 'Current location', { size: 20 })}</div>${actionButton('viewPlace', route.purpose === 'home' ? 'Set Home' : 'View Profiles', route.place ? '' : 'secondary')}</div>`
  );
};
function positionMarkers(node, view) {
  const layer = node.nextElementSibling;
  if (node.dataset.atlas === 'explore') layer.innerHTML = explorePins();
  const pins = [];
  for (const m of layer.children) {
    let x = (+m.dataset.east - view.x) / view.scale + node.clientWidth / 2;
    let y = (+m.dataset.south - view.y) / view.scale + node.clientHeight / 2;
    if (m.classList.contains('hood') && x > 0 && x < node.clientWidth) {
      const inset = m.offsetWidth / 2 + 5;
      x = extent(x, inset, node.clientWidth - inset);
    }
    if (m.classList.contains('mapPerson')) {
      // Fan out congested markers at city scale. Distances use the unsmoothed coordinates.
      const centerX = x,
        centerY = y;
      for (let i = 0; i < 44 && pins.some((p) => Math.hypot(p[0] - x, p[1] - y) < 39); i++) {
        const radius = 17 * Math.sqrt(i + 1),
          angle = i * 2.4;
        x = centerX + radius * Math.cos(angle);
        y = centerY + radius * Math.sin(angle);
      }
      pins.push([x, y]);
    }
    m.style.left = x + 'px';
    m.style.top = y + 'px';
  }
}
function updateAtlas(canvas) {
  const view = mapAt();
  if (canvas.dataset.atlas === 'explore') {
    let nearest = 'Current location',
      distance = Infinity;
    for (const name of locations()) {
      const c = mapCenter(name),
        d = Math.hypot(c.x - view.x, c.y - view.y);
      if (d < distance) {
        distance = d;
        nearest = name;
      }
    }
    route.place = nearest;
    const label = findElement('[data-do="searchLocation"]');
    label.innerHTML = icon('searchGlass', 17) + escapeText(nearest);
    findElement('[data-do="viewPlace"]').classList.remove('secondary');
  }
  paintAtlas(canvas, view);
  positionMarkers(canvas, view);
}
function attachAtlas(canvas) {
  const view = mapAt(),
    frame = canvas.parentElement;
  let pending = false,
    start = null,
    pinch = 0,
    swiped = false;
  const requestPaint = () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      if (canvas.isConnected) updateAtlas(canvas);
    });
  };
  const constrain = () => {
    view.scale = extent(view.scale, 0.9, 20);
    const limitX = 10400 - (canvas.clientWidth * view.scale) / 2,
      limitY = 10500 - (canvas.clientHeight * view.scale) / 2;
    view.x = extent(view.x, -limitX, limitX);
    view.y = extent(view.y, -limitY, limitY);
    requestPaint();
  };
  const pointers = new Map();
  const span = () => {
    const [a, b] = pointers.values();
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  };
  frame.addEventListener('pointerdown', (e) => {
    pointers.set(e.pointerId, e);
    swiped = false;
    if (pointers.size === 2) {
      pinch = span();
      return;
    }
    start = { x: e.clientX, y: e.clientY, east: view.x, south: view.y };
  });
  frame.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId) || !start) return;
    pointers.set(e.pointerId, e);
    if (pointers.size === 2) {
      const delta = span();
      if (delta > 0 && pinch > 0) view.scale *= pinch / delta;
      pinch = delta;
      swiped = true;
      constrain();
      return;
    }
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y;
    if (Math.hypot(dx, dy) < 5 && !swiped) return;
    swiped = true;
    frame.setPointerCapture(e.pointerId);
    const ratio = canvas.clientWidth / canvas.getBoundingClientRect().width;
    view.x = start.east - dx * view.scale * ratio;
    view.y = start.south - dy * view.scale * ratio;
    constrain();
  });
  const end = (e) => {
    pointers.delete(e.pointerId);
    start = null;
  };
  frame.addEventListener('pointerup', end);
  frame.addEventListener('pointercancel', end);
  frame.addEventListener(
    'click',
    (e) => {
      if (swiped) e.stopImmediatePropagation();
    },
    true
  );
  frame.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      view.scale *= Math.exp(extent(e.deltaY / 430, -0.4, 0.4));
      constrain();
    },
    { passive: false }
  );
  frame.addEventListener('dblclick', (e) => {
    if (e.target.closest('button')) return;
    view.scale /= 1.75;
    constrain();
  });
}
function mountMaps(scope = document) {
  for (const canvas of scope.querySelectorAll('canvas[data-atlas]')) {
    if (canvas.dataset.ready) continue;
    canvas.dataset.ready = 1;
    const data = canvas.dataset,
      live = data.atlas !== 'static';
    const paint = () => {
      if (!canvas.isConnected) return;
      const view = live ? mapAt() : { x: +data.x, y: +data.y, scale: +data.scale };
      paintAtlas(canvas, view);
      if (live) positionMarkers(canvas, view);
    };
    if (live) attachAtlas(canvas);
    paint();
    requestAnimationFrame(paint);
  }
}
function focusPlace(name, scale = 5) {
  route.place = name;
  route.viewport = { ...mapCenter(name), scale };
  render();
}
Object.assign(actions, {
  cluster: ([i]) => focusPlace(locations()[i], Math.max(1, mapAt().scale / 2.8)),
  place: ([i]) => focusPlace(locations()[i]),
  recenter: () => {
    delete route.viewport;
    if (route.page === 'location') {
      route.place = 'Current location';
    }
    render();
  },
  mapMode: ([mode]) => {
    route.list = mode === 'list';
    render();
  },
});

const locations = () => Object.keys(session.hoods);
pages.searchLocation = () =>
  `<div class="findLocation"><input id="find" placeholder="Search locations" aria-label="Search locations">${iconButton('back', 'close', 'Close')}</div>` +
  main('<div id="localList">' + locationRows('') + '</div>');
function locationRows(q) {
  const areas = locations(),
    rows = (arr) =>
      arr
        .map((n) =>
          row('found:' + areas.indexOf(n), icon('clock', 17) + ' ' + escapeText(n), '', '', '')
        )
        .join('');
  return q
    ? rows(areas.filter((n) => n.toLowerCase().includes(q.toLowerCase()))) ||
        noResults('No matching demo neighborhoods', '')
    : section('Recent Searches', rows(session.recents)) +
        section('Explore', rows(areas.filter((n) => !session.recents.includes(n))));
}

Object.assign(actions, {
  location: ([purpose]) => go('location', { purpose }),
  searchLocation: () => {
    go('searchLocation');
    findElement('#find').focus();
  },
  found: ([n]) => {
    const parent = historyStack.at(-1);
    parent.place = locations()[n];
    parent.viewport = { ...mapCenter(parent.place), scale: 5 };
    backOut();
  },
  viewPlace: () => {
    const place = route.place || settings().location;
    if (route.purpose === 'home') {
      settings().home = place;
      save();
      backOut();
    } else {
      locate(place);
      home();
    }
  },
});

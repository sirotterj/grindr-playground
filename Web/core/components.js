'use strict';
const findElement = (s) => document.querySelector(s);
const escapeText = (t) =>
  String(t ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const icon = (id, size = 23, extra = '') =>
  `<svg class="ic ${extra}" width="${size}" height="${size}" aria-hidden="true"><use href="#${id}"/></svg>`;
function button(action, content, { className = '', label = '' } = {}) {
  const aria = label ? ' aria-label="' + escapeText(label) + '"' : '';
  return (
    '<button class="' +
    escapeText(className) +
    '" data-do="' +
    escapeText(action) +
    '"' +
    aria +
    '>' +
    content +
    '</button>'
  );
}
function iconButton(action, id, label, { size = 23, className = '' } = {}) {
  return button(action, icon(id, size), { className: 'icon ' + className, label });
}
const dot = '<i class="online"></i>',
  red = '<i class="red"></i>';
const pill = (a, t, on = false) => button(a, t, { className: 'chip' + (on ? ' selected' : '') });
const actionButton = (a, t, cls = '') => button(a, t, { className: 'cta ' + cls });
const arrow = () => icon('next', 15, 'gray');
const back = () => iconButton('back', 'back', 'Back', { size: 22 }),
  close = () => iconButton('close', 'close', 'Close', { size: 25 });
const bar = (title, right = '', left = back()) =>
  `<header class="bar"><div>${left}</div><strong>${escapeText(title)}</strong><div>${right}</div></header>`;
const section = (title, items) =>
  `<section>${title ? '<h3>' + escapeText(title) + '</h3>' : ''}${items}</section>`;
const row = (a, t, value = '', note = '', trail = arrow()) =>
  button(
    a,
    `<span>${t}${note ? '<small>' + note + '</small>' : ''}</span><span class="value">${value}${trail}</span>`,
    { className: 'row' }
  );
const switchIndicator = (on) => `<i class="switch ${on ? 'on' : ''}"></i>`;
const toggle = (k, t, note = '') => row('switch:' + k, t, '', note, switchIndicator(settings()[k]));
const choose = (on) => `<i class="check ${on ? 'checked' : ''}">${on ? icon('check', 15) : ''}</i>`;
// Keep the original image path available for a browser or an unavailable native renderer.
function image(file, cls = '', large = false) {
  if (!file) return '';
  const thumb = window.PREVIEWS?.[file];
  const top = file.startsWith('portraits/') && file.includes('#') ? 'topAligned' : '';
  const cached = thumb
    ? `<img class="photo ${top} ${cls}" alt="" src="media/thumbs/${escapeText(thumb)}" loading="${large ? 'eager' : 'lazy'}" draggable="false">`
    : '';
  if (cached && !large) return cached;
  if (!window.PORTRAIT_RENDERER) return originalImage(file, cls);
  const mode = large ? 'full' : 'grid';
  return (
    cached +
    `<img class="photo ${top} ${cls}" data-original="${escapeText(file)}" data-extra="${escapeText(cls)}" loading="${large ? 'eager' : 'lazy'}" alt="" src="portrait://${mode}/?asset=${encodeURIComponent(file)}" draggable="false">`
  );
}
document.addEventListener(
  'error',
  (event) => {
    const target = event.target;
    if (target.dataset?.original)
      target.outerHTML = originalImage(target.dataset.original, target.dataset.extra);
  },
  true
);
const originalImage = (file, cls = '') => {
  if (!file) return '';
  const paired = file.match(/^portraits\/([a-z0-9-]+\.(?:jpg|png))#([01])$/);
  if (paired) {
    return `<span class="photo diptych ${cls}"><span style="background-image:url(media/portraits/${paired[1]});background-position:${+paired[2] * 100}% top"></span></span>`;
  }
  return `<img class="photo ${cls}" alt="" src="media/${escapeText(file)}" draggable="false">`;
};
const avatar = (p, size = 44, round = true) =>
  `<span class="avatar ${round ? 'round' : ''}" style="width:${size}px;height:${size}px">${image(p.photos[0])}</span>`;
const handle = (p) =>
  `${p.online ? dot : ''}${escapeText(p.name)} ${p.star ? icon('star', 14, 'gold') : ''}`;
const noResults = (t = 'No profiles match', a = 'clear', label = 'Clear filters') =>
  `<div class="empty">${icon('sliders', 32)}<h2>${t}</h2>${a ? button(a, label, { className: 'gold' }) : ''}</div>`;
const main = (body, cls = '') => `<main class="scroll ${cls}">${body}</main>`;
const bottom = (body) => `<footer>${body}</footer>`;
const tabs = (arr, on) =>
  `<div class="tabs">${arr.map(([id, t]) => button('tab:' + id, `${on === id && ['discover', 'reconnect'].includes(id) ? icon('edgeStar', 16) : ''}${t}${session.badges.includes(id) ? red : ''}`, { className: id === on ? 'active' : '' })).join('')}</div>`;
const rail = (html) => `<div class="rail">${html}</div>`;
const frontTabs = () =>
  tabs(
    [
      ['browse', 'Browse'],
      ['discover', 'Discover'],
      ['reconnect', 'Reconnect'],
    ],
    route.page
  );

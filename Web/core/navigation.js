'use strict';
const navPages = ['browse', 'now', 'activity', 'inbox', 'me'];
const pageParent = { discover: 'browse', reconnect: 'browse', taps: 'activity', albums: 'inbox' };
let route = { page: 'browse' },
  historyStack = [],
  modal = null,
  toastTimer,
  muted = true;
const pages = {},
  dialogs = {},
  actions = {};
function nav() {
  const active = pageParent[route.page] || route.page;
  const icons = [
    icon('mask', 22),
    icon('drops', 24),
    icon('activityFlame', 24),
    icon('message', 21),
    '<span class="own">' + avatar(me(), 28) + (settings().incognito ? '' : dot) + '</span>',
  ];
  return `<nav>${navPages
    .map((id, i) =>
      button(
        'tab:' + id,
        icons[i] +
          (session.badges.includes(id) ||
          (id === 'inbox' &&
            Object.keys(session.threads).some((k) => canChat(k) && session.threads[k].unread))
            ? red
            : ''),
        {
          className: active === id ? 'current' : '',
          label: ['Browse', 'Right Now', 'Activity', 'Inbox', 'My Profile'][i],
        }
      )
    )
    .join('')}</nav>`;
}
function status() {
  findElement('#status').innerHTML =
    `<div>${clock()} ${icon('locate', 14)}</div><i></i><div><svg width="54" height="18" viewBox="0 0 54 18" fill="currentColor"><rect x="1" y="10" width="3.5" height="6" rx="1"/><rect x="6.5" y="7" width="3.5" height="9" rx="1"/><rect x="12" y="4" width="3.5" height="12" rx="1"/><rect x="17.5" y="1" width="3.5" height="15" rx="1"/><path d="M28 5Q39-4 50 5l-2.4 2.4Q39 .2 30.4 7.4ZM32 9q7-6 14 0l-2.6 2.5q-4.4-3.9-8.8 0Zm4.3 4.3q2.8-2.5 5.6 0L39 16.4Z"/></svg><span class="battery">73</span></div>`;
}
function remember() {
  if (route.page === 'chat') rememberDraft();
  route.carouselX = findElement('.forYouStrip')?.scrollLeft || 0;
  route.y = findElement('main')?.scrollTop || 0;
  route.x = findElement('.rail')?.scrollLeft || 0;
}
function go(page, data = {}) {
  clearToast();
  remember();
  historyStack.push(route);
  route = { page, ...data };
  modal = null;
  render(false);
}
function home(page = 'browse', data = {}) {
  if (route.page === 'chat') rememberDraft();
  const switched = route.page !== page;
  clearToast();
  historyStack = [];
  route = { page, ...data };
  session.badges = session.badges.filter((x) => x !== page && !(page === 'taps' && x === 'activity'));
  save();
  modal = null;
  render(false);
  if (
    switched &&
    ['discover', 'reconnect'].includes(page) &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    const node = document.createElement('div');
    node.className = 'loadingHotties';
    node.innerHTML = icon('edgeStar', 56) + 'Loading Hotties';
    findElement('#screen').append(node);
    setTimeout(() => node.remove(), 650);
  }
}
function pop() {
  modal = null;
  findElement('#overlay').innerHTML = '';
  findElement('#screen').inert = false;
  refreshPendingFeed();
  if (pendingCue) requestAnimationFrame(guideGrid);
}
function backOut() {
  if (modal) {
    pop();
    return;
  }
  if (route.page === 'chat') {
    rememberDraft();
    save();
  }
  const { wingSearch } = route;
  route = historyStack.pop() || { page: 'browse' };
  render(false);
  if (wingSearch) resumeWingman(wingSearch);
}
function clearToast() {
  hideActivityNotice();
  clearTimeout(toastTimer);
  findElement('#toast')?.classList.remove('up');
}
function toast(msg) {
  const node = findElement('#toast');
  node.textContent = msg;
  node.classList.add('up');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('up'), 2100);
}
function show(kind, data = {}) {
  clearToast();
  modal = { kind, ...data };
  drawModal();
}
// In-place changes should not replay the sheet entrance animation.
function refreshSheet() {
  const current = findElement('#overlay .sheet');
  if (!current) return drawModal();
  const template = document.createElement('template');
  template.innerHTML = dialogs[modal.kind]();
  const body = current.querySelector('.sheetbody');
  const y = body.scrollTop;
  current.replaceChildren(...template.content.firstElementChild.childNodes);
  current.querySelector('.sheetbody').scrollTop = y;
}
function drawModal() {
  const stage = findElement('#overlay'),
    y = stage.querySelector('.sheetbody')?.scrollTop || 0;
  stage.innerHTML = `<div class="veil" data-do="close"></div>${dialogs[modal.kind]()}`;
  findElement('#screen').inert = true;
  if (findElement('.sheetbody')) findElement('.sheetbody').scrollTop = y;
  if (modal.kind === 'edge') playEdge();
  mountMaps(stage);
  for (const col of document.querySelectorAll('.wheel')) col.scrollTop = +col.dataset.index * 39;
}
function sheet(title, body, buttons = '', left = close(), right = '', cls = '') {
  return `<aside class="sheet ${cls}" role="dialog" aria-label="${escapeText(title)}"><i class="grip"></i>${bar(title, right, left)}<div class="sheetbody">${body}</div>${buttons ? bottom(buttons) : ''}</aside>`;
}
function render(keep = true) {
  if (keep) remember();
  pop();
  if (!window.PLAYGROUND_IOS) status();
  const name = route.page,
    target = findElement('#screen');
  target.className = name;
  target.innerHTML = pages[name]() + (navPages.includes(name) || pageParent[name] ? nav() : '');
  if (findElement('main')) findElement('main').scrollTop = route.y || 0;
  if (findElement('.rail')) findElement('.rail').scrollLeft = route.x || 0;
  if (['chat', 'agentDemo'].includes(name) && findElement('main'))
    findElement('main').scrollTop = findElement('main').scrollHeight;
  if (findElement('.forYouStrip')) findElement('.forYouStrip').scrollLeft = route.carouselX || 0;
  if (name === 'heat') startReel();
  if (name === 'profile') profileHeader();
  mountMaps();
  if (name === 'chat' && route.replyPhoto) findElement('#draft')?.focus();
}
function resize() {
  const w = window.innerWidth,
    h = window.innerHeight,
    phone = findElement('#phone');
  const scale = Math.min(w / 440, h / 956, 1.28);
  const handheld = window.PLAYGROUND_IOS || /iPhone|Android/.test(navigator.userAgent);
  document.body.classList.toggle('handheld', !!handheld);
  const z = handheld ? w / 440 : scale;
  phone.style.setProperty('--z', z);
  phone.style.height = (handheld ? h / z : 956) + 'px';
}
window.addEventListener('resize', resize);
resize();
if (!window.PLAYGROUND_IOS) setInterval(status, 30000);
window.showLab = () => {
  if (route.page !== 'lab') go('lab');
};

const info = (title, body) => show('info', { title, body }),
  menu = (title, items) => show('menu', { title, items });
const ask = (title, body, action, yes) => show('confirm', { title, body, action, yes });
const commit = () => {
  save();
  render();
};
const textEdit = (key, title, value, max = 100, extra = {}) => {
  show('text', { key, title, value, max, ...extra });
  findElement('#field')?.focus();
};

dialogs.info = () =>
  sheet(
    modal.title,
    `<p class="infoText">${escapeText(modal.body || 'This destination is outside the offline demo. No account or device changes will be made.')}</p>`,
    actionButton('close', 'Done')
  );
dialogs.menu = () =>
  sheet(modal.title, modal.items.map(([a, t]) => row(a, t, '', '', arrow())).join(''));
dialogs.confirm = () =>
  sheet(
    modal.title,
    `<p class="infoText">${escapeText(modal.body)}</p>`,
    actionButton(modal.yes, modal.action) + actionButton('close', 'Cancel', 'secondary')
  );

Object.assign(actions, {
  tab: ([id]) => home(id),
  back: backOut,
  close: backOut,
  info: ([t]) => info(t),
  lab: () => go('lab'),
});

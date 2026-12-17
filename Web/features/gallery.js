'use strict';
function photoRail(p, i, vertical = false) {
  if (p.photos.length < 2) return '';
  return `<div role="group" aria-label="Photos" class="${vertical ? 'storyRail' : 'storyLine'}">${p.photos.map((_, j) => `<button type="button" data-picture="${j}" data-do="photo:${j}" aria-label="Photo ${j + 1} of ${p.photos.length}" aria-pressed="${i === j}" class="${i === j ? 'lit' : ''}"><i></i></button>`).join('')}</div>`;
}

// Each pointer gesture belongs to exactly one surface. Scrolling the bio
// should never flip a photo or close a conversation.
const photosHere = () =>
  route.page === 'album' || route.fromAlbum ? session.albums[route.id] : person(route.id).photos;
function photoPane(source, large = false) {
  const pos = Math.min(route.pic || 0, source.length - 1);
  return `<div class="photoPages ${large ? 'fullPhoto' : ''}" data-gallery="true">
   <div class="slides" style="transform:translateY(-${pos * 100}%)">${source.map((photo, i) => button(large ? 'back' : 'expandPhoto', image(photo, '', true), { className: 'slide', label: 'Photo ' + (i + 1) + ' of ' + source.length })).join('')}</div></div>`;
}
function pageImage(step) {
  const next = (route.pic || 0) + step;
  if (next < 0 || next >= photosHere().length) return false;
  selectImage(next);
  return true;
}
function selectImage(i) {
  const slides = findElement('.slides');
  if (!slides) return;
  route.pic = i;
  slides.style.transform = `translateY(-${i * 100}%)`;
  document.querySelectorAll('[data-picture]').forEach((node, j) => {
    node.classList.toggle('lit', j === i);
    node.setAttribute('aria-pressed', String(j === i));
  });
  if (route.page === 'fullPhoto' && historyStack.length) historyStack.at(-1).pic = i;
}
pages.fullPhoto = () => {
  const p = person(route.id);
  return (
    `<div class="overhead">${iconButton('back', 'close', 'Close photo', { size: 26 })}<div>${p.id === 'me' || route.forYou ? '' : iconButton('manage:' + p.id, 'ban', 'Profile options', { size: 24 }) + button('star:' + p.id, icon('star', 25), { className: p.star ? 'icon gold' : 'icon outline', label: 'Favorite' })}</div></div>` +
    photoPane(photosHere(), true) +
    photoRail({ photos: photosHere() }, route.pic || 0, true) +
    bottom(
      p.id === 'me'
        ? actionButton('back', 'Done', 'secondary')
        : button('photoReply', 'Reply to this...', { className: 'say' })
    )
  );
};
function openPhoto() {
  go('fullPhoto', {
    id: route.id,
    pic: route.pic || 0,
    fromAlbum: route.page === 'album',
    forYou: route.forYou,
  });
}
function photoReply() {
  openChat(route.id, photosHere()[route.pic || 0]);
}
function quotedPhoto(m) {
  const badge = m.heat ? '<span class="quotedHeat">' + icon('play', 10) + ' Heat</span>' : '';
  return '<span class="attached reference">' + image(m.replyPhoto) + badge + '</span>';
}
function replyCard(file) {
  return `<div class="replyCard">${avatar({ photos: [file] }, 46, false)}<p>${route.replyHeat ? 'Replying to Heat' : 'Replying to photo'}</p>${iconButton('clearReply', 'close', 'Cancel reply', { size: 17 })}</div>`;
}
let lastPageAt = 0,
  previousWheel = 0,
  groupDirection = 0,
  total = 0,
  dragState = null,
  ignoreGalleryTap = 0;
document.addEventListener(
  'wheel',
  (e) => {
    if (modal || !e.target.closest('[data-gallery]') || Math.abs(e.deltaY) < 1) return;
    const now = performance.now(),
      dir = Math.sign(e.deltaY),
      gap = now - previousWheel;
    previousWheel = now;
    if (gap > 170 || dir !== groupDirection) {
      total = 0;
      groupDirection = dir;
    }
    if (findElement('main')?.scrollTop > 2) return;
    if (lastPageAt && gap < 160 && now - lastPageAt < 480) {
      e.preventDefault();
      return;
    }
    if ((dir > 0 && (route.pic || 0) === photosHere().length - 1) || (dir < 0 && !route.pic)) return;
    e.preventDefault();
    total += e.deltaY;
    if (Math.abs(total) > 14) {
      pageImage(dir);
      lastPageAt = now;
      total = 0;
    }
  },
  { passive: false }
);
document.addEventListener('pointerdown', (e) => {
  const hit = e.target.closest('[data-gallery]');
  if (!hit || modal) return;
  dragState = {
    x: e.clientX,
    y: e.clientY,
    initial: findElement('main')?.scrollTop || 0,
    hit,
    id: e.pointerId,
  };
});
document.addEventListener('pointermove', (e) => {
  if (!dragState || dragState.id !== e.pointerId || !dragState.hit.isConnected) return;
  const dy = e.clientY - dragState.y;
  if (Math.abs(dy) < 6) return;
  try {
    if (!dragState.hit.hasPointerCapture(e.pointerId)) dragState.hit.setPointerCapture(e.pointerId);
  } catch {}
  const index = route.pic || 0;
  if (dragState.initial > 1 || (dy < 0 && index === photosHere().length - 1)) {
    const main = findElement('main');
    if (main)
      main.scrollTop =
        dragState.initial - dy / (findElement('#phone').getBoundingClientRect().width / 440);
    dragState.bio = true;
    return;
  }
  const slides = findElement('.slides');
  slides.style.transition = 'none';
  slides.style.transform = `translateY(calc(-${index * 100}% + ${dy * (index === 0 && dy > 0 ? 0.15 : 1)}px))`;
});
function finishDrag(e) {
  if (!dragState || dragState.id !== e.pointerId) return;
  const dy = e.clientY - dragState.y,
    slides = findElement('.slides');
  if (slides) slides.style.transition = '';
  if (Math.abs(dy) > 6) ignoreGalleryTap = Date.now() + 370;
  if (route.page === 'profile' && dy < -34 && (route.pic || 0) === photosHere().length - 1)
    dragState.bio = true;
  if (dragState.bio && findElement('main')) {
    const next = Math.max(
      0,
      dragState.initial - dy / (findElement('#phone').getBoundingClientRect().width / 440)
    );
    findElement('main').scrollTop = next;
    if (route.page === 'profile' && next > 0 && next < 610 && dy < -90 && !dragState.initial)
      scrollProfile('details');
  }
  if (!dragState.bio && slides && !(Math.abs(dy) > 34 && pageImage(dy < 0 ? 1 : -1)))
    selectImage(route.pic || 0);
  dragState = null;
}
document.addEventListener('pointerup', finishDrag);
document.addEventListener('pointercancel', () => {
  dragState = null;
  if (findElement('.slides')) {
    findElement('.slides').style.transition = '';
    selectImage(route.pic || 0);
  }
});
document.addEventListener(
  'click',
  (e) => {
    if (e.target.closest('[data-gallery]') && Date.now() < ignoreGalleryTap)
      e.stopImmediatePropagation();
  },
  true
);
document.addEventListener('keydown', (e) => {
  if (
    findElement('.slides') &&
    !modal &&
    ['ArrowUp', 'ArrowDown'].includes(e.key) &&
    !e.target.matches('textarea,input')
  ) {
    if (pageImage(e.key === 'ArrowDown' ? 1 : -1)) e.preventDefault();
  }
});

function movePhoto(i) {
  const p = person(route.id),
    n = (route.page === 'album' ? session.albums[route.id] : p.photos).length;
  route.pic = (i + n) % n;
  render();
}

Object.assign(actions, {
  photo: ([i]) => (findElement('.slides') ? selectImage(+i) : movePhoto(+i)),
  prevPhoto: () => movePhoto((route.pic || 0) - 1),
  nextPhoto: () => movePhoto((route.pic || 0) + 1),
});

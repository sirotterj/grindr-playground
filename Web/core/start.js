'use strict';
document.addEventListener('click', (e) => {
  const node = e.target.closest('[data-do]');
  if (!node) return;
  const [key, ...args] = node.dataset.do.split(':');
  if (actions[key]) actions[key](args, node);
  else if (pages[key]) go(key);
  else info('Preview', 'This option is unavailable in the local demo.');
});
document.addEventListener('input', (e) => {
  const v = e.target.value;
  switch (e.target.id) {
    case 'field':
      findElement('#count').textContent = v.length + '/' + modal.max;
      break;
    case 'find':
      findElement('#localList').innerHTML = locationRows(v);
      break;
    case 'wingmanInput':
      modal.request = v;
      if (e.target.hasAttribute('aria-invalid')) {
        e.target.removeAttribute('aria-invalid');
        findElement('#askHint').textContent = askHint;
      }
      break;
    case 'wingText':
      editWingmanDraft(v);
      break;
    case 'laterDraft':
      modal.drafts[laterKey(modal.id, modal.plan)] = v;
      break;
    case 'postText':
      modal.text = v;
      break;
    case 'draft':
      route.draft = v;
      rememberDraft();
      break;
    case 'pickDraft':
      route.draft = v;
      break;
    case 'search':
      findElement('.searchHits').innerHTML = v.trim()
        ? options[modal.key]
            .map((t, i) =>
              t.toLowerCase().includes(v.trim().toLowerCase())
                ? button('multi:' + i, escapeText(t), {
                    className: 'chip ' + (modal.values.includes(t) ? 'selected' : ''),
                  })
                : ''
            )
            .join('') || '<p class="gray">No matches</p>'
        : '';
      findElement('.choiceLists').hidden = !!v.trim();
      break;
  }
});
document.addEventListener(
  'scroll',
  (e) => {
    const n = e.target;
    if (!n.matches?.('.wheel') || !modal?.items) return;
    const i = Math.max(0, Math.min(modal.items.length - 1, Math.round(n.scrollTop / 39)));
    modal.values[n.dataset.slot] = modal.items[i];
    n.querySelector('.focus')?.classList.remove('focus');
    n.children[i]?.classList.add('focus');
  },
  true
);
// Some software keyboards deliver only beforeinput for the Search key.
function submitTypedRequest(e) {
  if (e.target.id !== 'wingmanInput' || e.isComposing || modal?.kind !== 'ask') return;
  e.preventDefault();
  submitWingman(e.target.value);
}
document.addEventListener('beforeinput', (e) => {
  if (['insertLineBreak', 'insertParagraph'].includes(e.inputType)) submitTypedRequest(e);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'wingmanInput') return submitTypedRequest(e);
  if (e.key === 'Escape') {
    if (e.target.id === 'pickDraft') return e.target.blur();
    backOut();
    return;
  }
  if (e.key === 'Enter' && !e.isComposing && ['draft', 'pickDraft'].includes(e.target.id)) {
    e.preventDefault();
    if (e.target.id === 'pickDraft') actions.sendPick([route.id]);
    else actions.send();
    return;
  }
  if (e.target.matches('input, textarea')) return;
  if (route.page === 'heat' && ['ArrowDown', 'ArrowUp'].includes(e.key))
    moveReel(e.key === 'ArrowDown' ? 1 : -1);
  if (route.page === 'profile' && ['ArrowRight', 'ArrowLeft'].includes(e.key))
    pageImage(e.key === 'ArrowRight' ? 1 : -1);
});
let gesture,
  wheelEnd = 0;
document.addEventListener('pointerdown', (e) => {
  gesture = [e.clientY, e.target, e.clientX, e.pointerId];
});
document.addEventListener('pointercancel', () => {
  gesture = null;
});
document.addEventListener('pointerup', (e) => {
  if (!gesture) return;
  const [y, origin, x, id] = gesture;
  gesture = null;
  const dy = e.clientY - y;
  if (id !== e.pointerId || Math.abs(dy) <= Math.abs(e.clientX - x)) return;
  if (modal && dy > 65 && origin.closest('.sheet>.bar,.grip')) pop();
  else if (!modal && route.page === 'heat' && Math.abs(dy) > 45) moveReel(dy < 0 ? 1 : -1);
});
document.addEventListener(
  'wheel',
  (e) => {
    const n = e.target.closest('.rail,.forYouStrip');
    if (n && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      n.scrollLeft += e.deltaY;
      e.preventDefault();
      return;
    }
    if (route.page === 'heat' && !modal && Math.abs(e.deltaY) > 8 && Date.now() > wheelEnd) {
      wheelEnd = Date.now() + 700;
      moveReel(e.deltaY > 0 ? 1 : -1);
    }
  },
  { passive: false }
);

if (currentPair()?.phase === 'picked') settlePair();
for (const id in session.threads)
  if (session.threads[id].replyDue) setTimeout(() => finishReply(id), 900);
render(false);
if (welcomeToLabs) {
  session.sawLabs = true;
  save();
}
scheduleActivity();

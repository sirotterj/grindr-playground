'use strict';
function tapButton(id, className = 'icon gold') {
  const joint = session.events.some((e) => e.kind === 'joint' && e.id === id);
  if (joint)
    return button('chat:' + id, icon('superFlame', 34, 'jointFire'), {
      className,
      label: 'Tapped together · Open chat',
    });
  const sent = tapped(id);
  return button(
    'tap:' + id,
    `<img src="media/flame.png" class="profileFire ${sent ? '' : 'jiggle'}" alt="">`,
    { className, label: sent ? 'Tap sent' : 'Send Tap' }
  );
}
function sendTap(id, node) {
  if (!visible(id) || id === 'me') return;
  if (tapped(id)) {
    toast('Tap already sent');
    return;
  }
  event('tap', id);
  save();
  const at = node.getBoundingClientRect(),
    phone = findElement('#phone'),
    box = phone.getBoundingClientRect(),
    scale = box.width / 440;
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 306;
  canvas.className = 'tapFrames';
  canvas.style.left = (at.left + at.width / 2 - box.left) / scale - 32 + 'px';
  canvas.style.top = (at.top + at.height / 2 - box.top) / scale - 86 + 'px';
  node.style.visibility = 'hidden';
  phone.append(canvas);
  const context = canvas.getContext('2d'),
    start = performance.now();
  function run(now) {
    const i = Math.floor((now - start) * 0.06);
    if (i >= 96 || !node.isConnected) {
      canvas.remove();
      node.style.visibility = '';
      if (node.isConnected)
        node.innerHTML = '<img class="profileFire" src="media/flame.png" alt="Tap sent">';
      return;
    }
    context.clearRect(0, 0, 192, 306);
    if (tapFilm.complete && tapFilm.naturalWidth)
      context.drawImage(tapFilm, (i % 12) * 192, Math.floor(i / 12) * 306, 192, 306, 0, 0, 192, 306);
    requestAnimationFrame(run);
  }
  requestAnimationFrame(run);
}
const tapFilm = new Image();
tapFilm.src = 'media/tap-motion.png';

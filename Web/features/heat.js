'use strict';
pages.heat = () => {
  const p = person(route.id),
    v = session.reels[p.id];
  return `<video preload="auto" autoplay playsinline loop ${muted ? 'muted' : ''} poster="media/${escapeText(v.poster)}" src="media/${v.video}"></video>
 <div class="shade"></div><div class="heatTop">${iconButton('back', 'close', 'Back to grid', { size: 27 })}<strong>Heat</strong>${iconButton('mute', muted ? 'mute' : 'sound', 'Sound', { size: 22 })}</div>
 ${button('pause', '', { className: 'videoHit', label: 'Play or pause' })}<div class="reelActions">${tapButton(p.id)}${iconButton('replyHeat:' + p.id, 'reply', 'Reply to Heat', { size: 30 })}${heatIds().length > 1 ? iconButton('reel:1', 'down', 'Next video', { size: 30 }) : ''}</div>
 <div class="caption">${button('profile:' + p.id, avatar(p, 48) + '<span><b>' + handle(p) + '</b><small>' + v.ago + ' ago · ' + formattedDistance(p) + '</small></span>')}<p>${escapeText(v.text)}</p></div>
 <div class="progress"><i></i></div>`;
};
function startReel() {
  const video = findElement('video');
  const hit = findElement('.videoHit');
  const progress = findElement('.progress i');
  const state = () => {
    hit.innerHTML = video.paused ? icon('play', 34) : '';
    hit.setAttribute('aria-label', video.paused ? 'Play Heat' : 'Pause Heat');
  };
  video.onpause = video.onplaying = state;
  video.muted = muted;
  video.ontimeupdate = () => {
    progress.style.width = ((100 * video.currentTime) / video.duration || 0) + '%';
  };
  video.play().catch(() => {
    if (video.isConnected) {
      muted = video.muted = true;
      findElement('[data-do=mute]').innerHTML = icon('mute');
      video.play().catch(() => {
        if (!video.isConnected) return;
        state();
        toast('Tap to play');
      });
    }
  });
}
function heatIds() {
  return gridPeople()
    .filter((p) => session.reels[p.id])
    .map((p) => p.id);
}
function moveReel(dir) {
  const ids = heatIds();
  if (ids.length === 1) {
    toast('One Heat clip matches your filters');
    return;
  }
  if (ids.length) {
    route.id = ids[(ids.indexOf(route.id) + dir + ids.length) % ids.length];
    render();
    const screen = findElement('#screen');
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      screen.animate?.(
        [
          { transform: `translateY(${dir * 22}%)`, opacity: 0.66 },
          { transform: 'translateY(0)', opacity: 1 },
        ],
        { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' }
      );
  }
}

Object.assign(actions, {
  heat: ([id]) => {
    if (experimentOn('heat') && heatIds().includes(id)) go('heat', { id });
  },
  replyHeat: ([id]) => {
    if (route.page === 'heat' && route.id === id && canChat(id)) {
      openChat(id, session.reels[id].poster, true);
    }
  },
  pause: () => {
    const v = findElement('video');
    if (v.paused) v.play().catch(() => toast('Tap to play'));
    else v.pause();
  },
  mute: () => {
    muted = !muted;
    findElement('video').muted = muted;
    const control = findElement('[data-do=mute]');
    control.innerHTML = icon(muted ? 'mute' : 'sound');
    control.setAttribute('aria-label', muted ? 'Turn sound on' : 'Mute');
  },
  reel: ([n]) => moveReel(+n),
});

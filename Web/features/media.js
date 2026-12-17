'use strict';
function canReadAlbum(id) {
  return id === 'me' || session.sharedAlbums.includes(id);
}
function albumFor(id) {
  if (!canReadAlbum(id)) return show('locked', { id });
  go('album', { id });
}
dialogs.locked = () => {
  const p = person(modal.id);
  return sheet(
    'Album',
    `<div class="albumLocked">${image(p.photos[0], 'blur')}<div>${icon('lock', 32)}<h2>${escapeText(p.name)}’s album</h2><p>Private album</p></div></div>`,
    actionButton('previewAlbum:' + p.id, 'Preview shared state') +
      actionButton('close', 'Close', 'secondary')
  );
};
// Both pickers use the same synthetic, per-conversation library.
// Only profile photos and explicitly available albums can populate the list.
function mediaFiles(id = route.id) {
  const p = person(id);
  if (!p || !visible(id)) return [];
  return [
    ...new Set(
      [
        ...p.photos,
        ...(canReadAlbum(id) ? session.albums[id] || [] : []),
        session.mediaVideos[id],
      ].filter(Boolean)
    ),
  ];
}
function videoPoster(file) {
  const id = Object.keys(session.mediaVideos).find((k) => session.mediaVideos[k] === file);
  return session.reels[id]?.poster || person(id)?.photos[0] || 'skyline.webp';
}
function mediaSource(file) {
  return file.endsWith('.mp4')
    ? '<video src="media/' +
        escapeText(file) +
        '" controls muted playsinline preload="metadata"></video>'
    : image(file, '', true);
}
function mediaTiles() {
  const p = person(route.id);
  return mediaFiles()
    .map((file, i) => {
      const movie = file.endsWith('.mp4');
      return button('review:' + i, movie ? image(videoPoster(file)) + icon('play', 24) : image(file), {
        className: 'tile',
        label: 'Preview ' + (p.name || 'profile') + ' · ' + (movie ? 'video' : 'photo ' + (i + 1)),
      });
    })
    .join('');
}
dialogs.media = () => {
  const p = person(route.id),
    album = session.albums[route.id];
  const group = button(
    (album ? 'album:' : 'profile:') + p.id,
    image(p.photos[0], 'blur') +
      avatar(p, 44) +
      '<span>' +
      (p.name ? escapeText(p.name) + '’s ' : '') +
      (album ? 'Album' : 'Photos') +
      '</span>',
    { className: 'tile mediaAlbum' }
  );
  return sheet(
    'Media',
    `<div class="grid mediaGrid">
 ${[
   ['Take Photo', 'camera', 'capture'],
   ['Camera Roll', 'savedPic', 'roll'],
   ['Video', 'video', 'clip'],
 ]
   .map(([t, ic, a]) => button(a, icon(ic, 24) + '<span>' + t + '</span>', { className: 'mediaOption' }))
   .join('')}
 ${group}${mediaTiles()}</div><p class="demoHint">Sample media for ${escapeText(p.name || 'this profile')} · No access to your library</p>`,
    '',
    '',
    '',
    'mediaSheet'
  );
};
dialogs.roll = () =>
  sheet(
    'Camera Roll',
    '<div class="grid mediaGrid">' +
      mediaTiles() +
      '</div><p class="demoHint">' +
      escapeText(person(route.id).name || 'this profile') +
      ' · Sample photos</p>',
    '',
    iconButton('attach', 'back', 'Back to Media')
  );
dialogs.review = () =>
  sheet(
    modal.title || 'Preview',
    `<div class="mediaPreview">${mediaSource(mediaFiles()[modal.i])}</div>`,
    actionButton('sendMedia', 'Send') + actionButton('attach', 'Cancel', 'secondary'),
    iconButton('attach', 'back', 'Media'),
    '',
    'mediaReview'
  );
function mediaControls() {
  return {
    expandPhoto: openPhoto,
    photoReply,
    clearReply: () => {
      delete route.replyPhoto;
      delete route.replyHeat;
      render();
    },
    attach: () => show('media'),
    capture: () => show('review', { i: 0, title: 'Take Photo · Sample' }),
    roll: () => show('roll'),
    clip: () => {
      const i = mediaFiles().findIndex((f) => f.endsWith('.mp4'));
      if (i >= 0) show('review', { i, title: 'Video' });
      else show('noClip');
    },
    review: ([i]) => show('review', { i: +i }),
    sendMedia: () => {
      const file = mediaFiles()[modal.i];
      sendMessage(file.endsWith('.mp4') ? 'Video' : 'Photo', { image: file });
    },
    gifs: () => show('gifs', { q: '', category: '' }),
    album: ([id]) => {
      if (visible(id)) albumFor(id);
    },
    previewAlbum: ([id]) => {
      if (visible(id)) {
        if (!session.sharedAlbums.includes(id)) session.sharedAlbums.push(id);
        save();
        albumFor(id);
      }
    },
  };
}

dialogs.noClip = () =>
  sheet(
    'Video',
    '<p class="infoText">There’s no sample video for ' +
      escapeText(person(route.id).name || 'this profile') +
      ' yet.</p>',
    actionButton('roll', 'See photos'),
    iconButton('attach', 'back', 'Back to Media')
  );

pages.album = () => {
  const p = person(route.id),
    pics = session.albums[p.id] || p.photos;
  return (
    bar(p.id === 'me' ? 'My Albums' : p.name || 'Album') +
    main(
      `<div class="albumHero">${photoPane(pics)}${photoRail({ photos: pics }, route.pic || 0, true)}</div>` +
        rail(
          pics
            .map((f, i) =>
              button('photo:' + i, avatar({ photos: [f] }, 68, false), { label: 'Photo ' + (i + 1) })
            )
            .join('')
        ),
      'albumContent'
    ) +
    (p.id === 'me' ? '' : bottom(actionButton('chat:' + p.id, 'Say something…')))
  );
};

Object.assign(actions, mediaControls(), {
  showAttachment: ([i]) => show('attachment', { file: thread(route.id).items[i].image }),
});
dialogs.attachment = () =>
  sheet('Media', '<div class="mediaPreview">' + mediaSource(modal.file) + '</div>');

'use strict';
// A small local reaction index keeps search and recents available offline.
const reactionSet = [
  ['hi', 'HEY YOU', 'hi hello hey wave welcome', 'theo.mp4'],
  ['look', '👀', 'eyes hi hey looking wow curious'],
  ['dog', 'WAIT FOR ME', 'dog run swimming lake wait omg', 'trailmix.mp4'],
  ['smile', '😊', 'sweet smile happy love shy hey'],
  ['serve', 'YOUR SERVE', 'game sport play beach ball yes', 'finn.mp4'],
  ['heart', '❤️', 'love heart cute kiss thank you'],
  ['splash', 'ON MY WAY', 'omw gelato pistachio ice cream yes', 'milo.mp4'],
  ['lol', '😂', 'laugh lol haha lmao funny'],
  ['kiss', '😘', 'kiss love thanks cute flirty'],
  ['fire', '🔥', 'hot fire wow love'],
  ['yes', 'YES!', 'yass yes yay sure ok okay'],
  ['shrug', '🤷‍♂️', 'idk maybe no shrug'],
  ['wink', '😉', 'wink hello flirting'],
  ['cat', '😻', 'cat pet hearts love adorable'],
  ['no', 'NOPE', 'no nope not really nah'],
  ['party', '🪩', 'disco party dancing lets go'],
];
const stickerSet = [
  ['Hey!', '👋', 'Hiiii', '🤩', 'YASS', '💘', '🎉', 'U UP?', '🕺', '☀️', '🙃', '💞'],
  ['🍑', '🍒', '🍌', '🍕', '🍇', '🍓', '🥑', '🍍'],
  ['🏋️', '💪', '🏆', '👟', '🏐', '🏊', '🥇', '🚴'],
  ['😇', '😈', '😘', '🥹', '😎', '🤠', '🤭', '😏'],
  ['☕', '🍻', '🎟️', '🎤', '🌈', '🪩', '🍸', '🥂'],
  ['🏠', 'ON MY WAY', '🚕', '🗽', 'HOST', '🌃', '📍', '🚇'],
];
function gifContent(id) {
  if (id.startsWith('s.')) {
    const [, k, i] = id.split('.');
    return `<span class="stickerImage">${escapeText(stickerSet[k]?.[i])}</span>`;
  }
  const index = reactionSet.findIndex((a) => a[0] === id),
    entry = reactionSet[index];
  if (!entry) return '';
  const [, label, , movie] = entry;
  return `<span class="reaction look${index % 6}">${movie ? `<video autoplay muted loop playsinline preload="metadata" poster="media/${videoPoster(movie)}" src="media/${movie}"></video>` : ''}<b class="${movie ? 'bottomCaption' : label.length > 3 ? 'wordArt' : 'bigFace'}">${escapeText(label)}</b></span>`;
}
function gifList() {
  const q = (modal.q || '').toLowerCase().trim();
  const matches = reactionSet
    .filter((a) => a.slice(0, 3).join(' ').toLowerCase().includes(q))
    .map((a) => a[0]);
  const recent = session.recentGifs || [];
  const ids = modal.stickers
    ? modal.category === -1
      ? recent.filter((id) => id.startsWith('s.'))
      : stickerSet[modal.category || 0].map((_, i) => 's.' + (modal.category || 0) + '.' + i)
    : modal.recent
      ? recent.filter((id) => matches.includes(id))
      : matches;
  return (
    ids
      .map((id) =>
        button('sendGif:' + id, gifContent(id), {
          className: 'reactionButton',
          label: 'Send ' + (reactionSet.find((a) => a[0] === id)?.[1] || 'sticker'),
        })
      )
      .join('') ||
    `<p class="emptyReaction">${modal.recent || modal.category === -1 ? 'Nothing sent yet.' : 'No results in the offline collection.'}</p>`
  );
}
dialogs.gifs = () => {
  const stickers = !!modal.stickers;
  const top = stickers
    ? `<div class="stickerTabs">${['◷', '✦', '🍌', '💪', '☻', '🥂', '⌂'].map((c, i) => button('stickerGroup:' + (i - 1), c, { className: modal.category === i - 1 ? 'gold' : '', label: 'Sticker category ' + (i + 1) })).join('')}</div>`
    : `<label class="gifSearch">${icon('searchGlass', 17)}<input id="gifQuery" value="${escapeText(modal.q || '')}" placeholder="Search GIPHY" aria-label="Search GIPHY" autocomplete="off"><span>Offline sample</span></label>
 <div class="gifTabs">${button('gifTab:recent', 'Recently Sent', { className: modal.recent ? 'chosen' : '' })}${button('gifTab:trending', 'Trending', { className: modal.recent ? '' : 'chosen' })}</div>`;
  return `<aside class="sheet gifSheet" role="dialog" aria-label="GIPHY"><i class="grip"></i>${top}<div class="sheetbody"><div id="reactions" class="${stickers ? 'stickers' : 'gifs'}">${gifList()}</div></div>
 <div class="reactTools">${button('gifTab:trending', '<b>GIF</b>', { className: stickers ? '' : 'gold', label: 'GIFs' })}${iconButton('stickerGroup:0', 'smile', 'Stickers', { size: 23, className: stickers ? 'gold' : '' })}</div></aside>`;
};
document.addEventListener('input', (e) => {
  if (e.target.id === 'gifQuery') {
    modal.q = e.target.value;
    findElement('#reactions').innerHTML = gifList();
    findElement('.sheetbody').scrollTop = 0;
  }
});
Object.assign(actions, {
  gifTab: ([k]) => {
    show('gifs', { q: modal.q || '', recent: k === 'recent' });
    findElement('.sheetbody').scrollTop = 0;
  },
  stickerGroup: ([i]) => {
    show('gifs', { stickers: true, category: +i });
    findElement('.sheetbody').scrollTop = 0;
  },
  sendGif: ([gif]) => {
    session.recentGifs = [gif, ...(session.recentGifs || []).filter((x) => x !== gif)].slice(0, 30);
    sendMessage(gif.startsWith('s.') ? 'Sticker' : 'GIF', { gif });
  },
});

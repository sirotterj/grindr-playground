'use strict';
// Store atlas coordinates, so a pin means the same thing in the picker and a small chat card.
// These fictional public meeting spots never request the device's location.
const meetingSpots = [
  ['Bedford Av & N 7 St', 0, 0],
  ['McCarren Park', 540, -401],
  ['Marsha P. Johnson State Park', -440, -443],
  ['Domino Park', -869, 323],
  ['Metropolitan Av & Union Av', 485, 699],
].map(([name, x, y]) => ({ name, area: 'Williamsburg', center: { x, y } }));
const pickerScale = 3.1;
function meetingCenter(point) {
  if (point.center) return point.center;
  // Older local chats stored percentages relative to the original 430 × 320 picker.
  const preset = meetingSpots.find((spot) => spot.name === point.name);
  if (preset) return preset.center;
  const origin = mapCenter(point.area === 'Williamsburg' ? 'Current location' : point.area);
  return {
    x: origin.x + ((point.x ?? 50) - 50) * 4.3 * pickerScale,
    y: origin.y + ((point.y ?? 50) - 50) * 3.2 * pickerScale,
  };
}
function openLocationPicker() {
  const home = settings().home || 'Williamsburg';
  const point =
    home === 'Williamsburg' || home === 'Current location'
      ? meetingSpots[0]
      : { name: home, area: home, center: mapCenter(home) };
  show('sharePin', { point: clone(point) });
}
function mapArtwork(point, large = false) {
  const scale = large ? pickerScale : 6.2;
  return mapCanvas({ ...meetingCenter(point), scale }) + '<i class="meetingPin"></i>' + atlasCredit;
}
function locationCard(point) {
  return `<span class="mapCard">${mapArtwork(point)}</span>`;
}
function sendLocationCard() {
  const location = clone(modal.point);
  sendMessage('📍 ' + location.name, { location });
}
dialogs.sharePin = () => {
  const point = modal.point;
  const overview = button('pinHere', mapArtwork(point, true), {
    className: 'mapCard mapPicker',
    label: 'Choose a point on the map',
  });
  const places = meetingSpots
    .map((q, i) =>
      row(
        'meetingSpot:' + i,
        icon('pin', 16) + '　' + escapeText(q.name),
        '',
        '',
        q.name === point.name ? icon('check', 18, 'gold') : ''
      )
    )
    .join('');
  return sheet(
    activeTrip(route.id) ? 'Send New York Location' : 'Send Location',
    overview +
      `<div class="pinCaption"><strong>${escapeText(point.name)}</strong><small>${escapeText(point.area)} · New York</small></div>` +
      places,
    actionButton('sendLocation', 'Send Location'),
    close(),
    iconButton('resetPoint', 'locate', 'Recenter on home', { size: 19 }),
    'placeSheet'
  );
};
dialogs.pinCard = () =>
  sheet(
    'Location',
    `<div class="mapCard mapPicker">${mapArtwork(modal.point, true)}</div><div class="pinCaption"><strong>${escapeText(modal.point.name)}</strong><small>${escapeText(modal.point.area)} · New York</small></div>`,
    actionButton('close', 'Done', 'secondary')
  );
Object.assign(actions, {
  shareLocation: openLocationPicker,
  sendLocation: sendLocationCard,
  viewPin: ([i]) => show('pinCard', { point: thread(route.id).items[i].location }),
  meetingSpot: ([i]) => {
    modal.point = clone(meetingSpots[i]);
    drawModal();
  },
  resetPoint: openLocationPicker,
  pinHere: () => {},
});
document.addEventListener(
  'click',
  (e) => {
    const node = e.target.closest('[data-do="pinHere"]');
    if (!node || modal?.kind !== 'sharePin') return;
    const box = node.getBoundingClientRect();
    const center = meetingCenter(modal.point);
    const offset = (n, size) => Math.round((n - size / 2) * pickerScale);
    modal.point = {
      center: {
        x: center.x + offset(e.clientX - box.left, box.width),
        y: center.y + offset(e.clientY - box.top, box.height),
      },
      name: 'Dropped pin',
      area: modal.point.area,
    };
    drawModal();
    e.stopImmediatePropagation();
  },
  true
);

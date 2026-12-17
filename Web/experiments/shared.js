'use strict';
const displayName = (p) => p.name || 'Unnamed profile';
const headshot = (p, n = 70) => `<span class="tryFace">${avatar(p, n)}${p.online ? dot : ''}</span>`;
const introCopy = (title, body) =>
  `<div class="tryCopy"><h2>${escapeText(title)}</h2><p>${escapeText(body)}</p></div>`;
const guidance = (text) => `<p class="trialHint">${escapeText(text)}</p>`;
const trialRow = (p, note, action) =>
  button(
    action,
    headshot(p, 50) +
      `<span><b>${escapeText(displayName(p))} ${p.age}</b><small>${escapeText(note)}</small></span>` +
      arrow(),
    { className: 'contactRow' }
  );
const previewChip = (action, label, selected) =>
  button(action, escapeText(label), { className: 'chip' + (selected ? ' selected' : '') });
// The demo neighborhood stays in New York even when the tester travels.
const localTime = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
function neighborhoodTime(now = new Date()) {
  const { year, month, day, hour, minute } = Object.fromEntries(
    localTime.formatToParts(now).map((p) => [p.type, p.value])
  );
  return { day: `${year}-${month}-${day}`, hour: Number(hour), minute: Number(minute) };
}
function dateKey(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function shiftDate(n, key) {
  const d = new Date((key || neighborhoodTime().day) + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return dateKey(d);
}
function prettyDate(key, options = { weekday: 'short', month: 'short', day: 'numeric' }) {
  return new Date(key + 'T12:00:00').toLocaleDateString('en-US', options);
}
const weekday = (key) => (new Date(key + 'T12:00:00').getDay() + 6) % 7;
function trialChatActions(id) {
  if (!visible(id) || id === 'me') return '';
  const tools = [];
  if (experimentOn('later') && canPlanWith(id))
    tools.push(button('later:' + id, icon('clock', 15) + ' Later'));
  if (experimentOn('pair') && canSuggest(id) && session.threads[id]?.items.length && !currentPair())
    tools.push(button('pairInvite:' + id, icon('couple', 15) + ' Tap Together'));
  return tools.length ? '<div class="trialChat">' + tools.join('') + '</div>' : '';
}
function browseExperiments() {
  return [
    experimentOn('later') ? pill('later', 'Later') : '',
    experimentOn('same') ? pill('sameInbox', 'Same Page') : '',
    experimentOn('trip') ? pill('trip', 'Trips', false) : '',
    experimentOn('pair') ? pill('pair', 'Tap Together', false) : '',
  ].join('');
}
// This filter uses only explicit preferences and the attributes I display.
function fitsTheirType(p) {
  const { open, ages } = p.trial;
  return (
    open &&
    me().showAge !== false &&
    me().showTribes !== false &&
    me().age >= ages[0] &&
    me().age <= ages[1] &&
    typeOverlap(p).length > 0
  );
}
const typeOverlap = (p) =>
  me().tribes.filter((t) => !['Poz', 'Not Specified', 'Do Not Show'].includes(t) && p.into.includes(t));
function reverseReason(p) {
  if (!experimentOn('reverse') || !session.theirType || p.id === 'me' || !fitsTheirType(p)) return '';
  const reasons = ['Age range', ...typeOverlap(p)]
    .map((label) => `<span>${icon('check', 13)}${escapeText(label)}</span>`)
    .join('');
  return button(
    'reverseInfo',
    icon('eye', 21) +
      `<div><strong>You fit his type</strong><div class="fitDetails">${reasons}</div></div>` +
      icon('info', 16),
    { className: 'fitReason' }
  );
}
function typeCaption(count) {
  if (me().showAge === false || me().showTribes === false || !me().tribes.length)
    return 'Your age and tribes need to be visible';
  if (!count) return 'No matches with these filters';
  return count === 1
    ? 'You fit what 1 guy is looking for'
    : `You fit what ${count} guys are looking for`;
}
const reverseEnabled = () => experimentOn('reverse') && session.theirType;
function gridPeople() {
  const result = list(settings().filterOn ? session.filters : {});
  return reverseEnabled() ? result.filter(fitsTheirType) : result;
}
actions.reverse = () => {
  session.theirType = !session.theirType;
  route.y = 0;
  save();
  render(false);
};
actions.reverseInfo = () =>
  info(
    'Their Type',
    'Your age is in the range he chose, and he’s into at least one of your tribes. This doesn’t mean he’s seen your profile. No Tap was sent.'
  );
function sendTrialMessage(id, message, extra = {}) {
  if (!visible(id) || id === 'me') return;
  pop();
  if (route.page !== 'chat' || route.id !== id) openChat(id);
  sendMessage(message, extra);
}

function chatPrompt(symbol, name, copy, buttons) {
  return `<article class="chatPrompt"><strong>${icon(symbol, 17)}${escapeText(name)}</strong>
    <p>${escapeText(copy)}</p><div>${buttons}</div></article>`;
}

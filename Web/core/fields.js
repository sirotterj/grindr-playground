'use strict';
const labels = {
  star: 'Favorites',
  online: 'Online',
  now: 'Right Now',
  age: 'Age',
  position: 'Position',
  fresh: 'Fresh',
  tags: 'Tags',
  face: 'Has face pics',
  photos: 'Has photos',
  album: 'Has album(s)',
  tribes: 'Their Tribes',
  into: 'Tribes They’re Into',
  body: 'Body Type',
  height: 'Height',
  weight: 'Weight',
  relationship: 'Relationship Status',
  nsfw: 'Accepts NSFW Pics',
  looking: 'Looking For',
  meet: 'Meet At',
  unchatted: 'Haven’t Chatted Today',
  health: 'Health Practices',
  hosting: 'Hosting',
  distance: 'Distance',
  unread: 'Unread',
  video: 'Video',
  met: 'Met Up',
  media: 'Media',
  contender: 'Contender',
  blur: 'Blur',
  name: 'Display Name',
  bio: 'About Me',
  ethnicity: 'Ethnicity',
  trip: 'Add a Trip',
  chatPrefs: 'Chat Preferences',
  gender: 'Gender',
  pronouns: 'Pronouns',
  hiv: 'HIV Status',
  tested: 'Last Tested Date',
  reminders: 'Testing Reminders',
  vaccines: 'Vaccinations',
  instagram: 'Instagram',
  x: 'X',
  facebook: 'Facebook',
  spotify: 'Spotify',
  sound: 'Notification Sound',
  units: 'Unit System',
  laterResponse: 'Later replies',
  visit: 'Visiting Status',
};
const editLabels = { ...labels, tribes: 'My Tribes', into: 'Tribes I’m Into', tags: 'My Tags' };
const tagGroups = {
  'My Kinks': 'Kissing,Massage,Leather,Role Play,Uniforms,Denim,Feet,Gear,Harnesses',
  'My Hobbies':
    'Gym,Coffee,Travel,Art,Dogs,Films,Volleyball,Live music,Cycling,Hiking,Boats,Design,Reading,Swimming,Trivia,Cooking,Records,Beach,Running,Pizza,Food,House,Outdoors,Rugby,Dancing,Dinner,Photography,Games,Theater,Basketball,Cats,Camping,Music,Tennis',
  'My Personality':
    'Introvert,Outgoing,Shy,Funny,Romantic,Creative,Easygoing,Adventurous,Talkative,Curious',
  'My Other Tags':
    'Friends,Local,Visiting,New in town,Early bird,Night owl,Brunch,Dog dad,Sober,Spontaneous',
};
const tribes =
  'Bear,Clean-Cut,Daddy,Discreet,Geek,Jock,Leather,Otter,Poz,Rugged,Trans,Twink,Sober'.split(',');
const options = {
  position: ['Top', 'Vers Top', 'Versatile', 'Vers Bottom', 'Bottom', 'Side', 'Not Specified'],
  relationship: [
    'Committed',
    'Dating',
    'Engaged',
    'Exclusive',
    'Married',
    'Open Relationship',
    'Partnered',
    'Single',
    'Not Specified',
  ],
  body: ['Average', 'Large', 'Muscular', 'Slim', 'Stocky', 'Toned', 'Not Specified'],
  tribes,
  into: tribes,
  nsfw: ['Do Not Show', 'Never', 'Not At First', 'Yes Please'],
  looking: ['Chat', 'Dates', 'Friends', 'Networking', 'Relationship', 'Fun'],
  meet: ['My Place', 'Your Place', 'Bar', 'Coffee Shop', 'Restaurant'],
  chatPrefs: ['Face pics first please', 'Body pics first please', 'Album first please'],
  gender: [
    'Man',
    'Cis Man',
    'Trans Man',
    'Woman',
    'Cis Woman',
    'Trans Woman',
    'Non-Binary',
    'Agender',
    'Genderfluid',
    'Genderqueer',
    'Questioning',
    'Two-Spirit',
  ],
  pronouns: [
    'He/Him/His',
    'She/Her/Hers',
    'They/Them/Theirs',
    'Ze/Hir/Hirs',
    'Ze/Zir/Zirs',
    'Use My Name Only',
    'Ask Me',
  ],
  ethnicity: [
    'Do Not Show',
    'Asian',
    'Black',
    'Latino',
    'Middle Eastern',
    'Mixed',
    'Native American',
    'South Asian',
    'White',
    'Other',
  ],
  hiv: ['Do Not Show', 'Negative', 'Negative, on PrEP', 'Positive', 'Positive, Undetectable'],
  reminders: ['Off', 'Every 3 months', 'Every 6 months'],
  health: ['PrEP', 'DoxyPEP', 'Condoms', 'Regular Testing', 'Not Specified'],
  vaccines: ['Hepatitis A', 'Hepatitis B', 'Meningitis', 'Mpox', 'COVID-19'],
  sound: ['Grindr', 'Tone 1', 'Tone 2', 'Tone 3', 'Tone 4', 'Tone 5'],
  units: ['Imperial (U.S.)', 'Metric'],
  laterResponse: ['Use availability', 'Suggest another time', 'Decline'],
  visit: ['Off', 'On', 'Auto'],
  tags: [
    ...new Set([
      ...Object.values(tagGroups).flatMap((x) => x.split(',')),
      ...session.people.flatMap((p) => p.tags),
    ]),
  ],
};
const numeric = { age: [18, 99], height: [130, 220], weight: [40, 180] };
const multiple = {
  tribes: 3,
  into: 3,
  gender: 3,
  pronouns: 3,
  tags: 10,
  looking: 6,
  meet: 5,
  chatPrefs: 3,
  vaccines: 5,
  health: 5,
};
const formatField = (k, v) =>
  k === 'height'
    ? height(v)
    : k === 'weight'
      ? weight(v)
      : Array.isArray(v)
        ? v.join(', ')
        : String(v ?? '');

const rects = (items, chosen, act) =>
  `<div class="rects">${items.map((v, i) => button(act + ':' + i, escapeText(v), { className: chosen.includes(v) ? 'selected' : '' })).join('')}</div>`;
function wheel(k, items, current, slot) {
  const i = Math.max(0, items.indexOf(current));
  return `<div class="wheel" data-slot="${slot}" data-index="${i}">${items.map((v, index) => button('pickWheel:' + slot + ':' + index, escapeText(formatField(k, v)), { className: index === i ? 'focus' : '' })).join('')}</div>`;
}
const range = (a, b, step = 1) =>
  Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => a + i * step);

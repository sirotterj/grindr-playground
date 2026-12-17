'use strict';
// Number the three available Labs sections in display order.
const experimentGroups = [
  {
    number: '01',
    title: 'AI that brings people closer',
    ideas: [
      {
        id: 'heat',
        title: 'Heat',
        symbol: 'play',
        description: 'Swipe up for more. Reply to start a chat.',
      },
      {
        id: 'reverse',
        title: 'Their Type',
        symbol: 'eye',
        description: 'Open a profile to see why you fit his type.',
      },
      {
        id: 'same',
        title: 'Same Page',
        symbol: 'chatHeart',
        description: 'See what you both want next in chat.',
      },
    ],
  },
  {
    number: '02',
    title: 'Connection in an agentic world',
    ideas: [
      {
        id: 'wingman',
        title: 'Wingman',
        symbol: 'edgeStar',
        description: 'Find nearby guys. Choose who gets a hello.',
      },
      {
        id: 'later',
        title: 'Later',
        symbol: 'clock',
        description: 'Pick your times and see who’s free in your chats.',
      },
    ],
  },
  {
    number: '03',
    title: 'Start over',
    ideas: [
      {
        id: 'trip',
        title: 'Worth the Trip',
        symbol: 'world',
        description: 'Pick a city. Let gAI find your matches.',
      },
      {
        id: 'pair',
        title: 'Tap Together',
        symbol: 'couple',
        description: 'Try a partner’s picks or invite someone in chat.',
      },
    ],
  },
];
const experiments = experimentGroups.flatMap((group) => group.ideas);

const experimentOn = (id) => !!session.flags[id];
const experimentCount = () => experiments.filter(({ id }) => experimentOn(id)).length;
// A one-time cue follows the last switch, even when its chip is offscreen.
// Keep it out of the session so incoming activity never restarts the animation.
const experimentTargets = {
  later: '[data-do="later"]',
  same: '[data-do="sameInbox"]',
  wingman: '.askWingman',
  trip: '[data-do="trip"]',
  pair: '[data-do="pair"]',
  reverse: '[data-do="reverse"]',
  heat: '.heatmark',
};
let pendingCue = experimentOn('later') ? 'later' : '';
function pulseControl(node) {
  if (!node) return;
  node.classList.add('demoCue');
  setTimeout(() => node.classList.remove('demoCue'), 5050);
}
function guideSamePage() {
  const pick = findElement('.samePick');
  if (pick) pulseControl(pick);
  else if (!threads().some(samePageEligible)) toast('Same Page needs a longer two-way chat.');
}
function guideGrid() {
  if (!pendingCue || modal || route.page !== 'browse' || !experimentOn(pendingCue)) return;
  const node = findElement(experimentTargets[pendingCue]);
  if (!node) return;
  pendingCue = '';
  node.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  pulseControl(node);
}
// This hint belongs to the installation, not to a particular experiment.
let welcomeToLabs = !session.sawLabs;
function labsHint() {
  if (!welcomeToLabs) return '';
  return `<aside class="labsHint" aria-label="Getting started">
    ${button('experiments', '<b>Start with Labs</b><span>Tap the flask in the top right to try all 7 experiments.</span>')}
    ${iconButton('dismissLabs', 'close', 'Dismiss Labs tip', { size: 19 })}
  </aside>`;
}
function dismissLabs() {
  welcomeToLabs = false;
  findElement('.labsHint')?.remove();
  findElement('.labButton')?.classList.remove('welcome');
}
actions.dismissLabs = dismissLabs;
function experimentButton() {
  const count = experimentCount();
  return button('experiments', icon('flask', 21) + (count ? `<span>${count}</span>` : ''), {
    className: 'labButton' + (count ? ' active' : '') + (welcomeToLabs ? ' welcome' : ''),
    label: 'Labs · Experiments · ' + count + ' on',
  });
}
function setExperiment(id, on) {
  if (!experiments.some((item) => item.id === id)) return;
  session.flags[id] = on;
  if (!on && pendingCue === id) pendingCue = '';
  if (id === 'pair' && !on) endPair();
  if (id === 'reverse' && !on) {
    delete session.theirType;
    delete session.pausedType;
  }
}
function experimentRow({ id, title, symbol, description }) {
  const details = `<span class="trialCopy"><b>${title}</b><small>${description}</small></span>`;
  const open = button('try:' + id, icon(symbol, 21) + details + icon('next', 13, 'gray'), {
    label: 'Try ' + title + '. ' + description,
  });
  const toggle = `<button data-do="experiment:${id}" role="switch" aria-label="Enable ${title}" aria-checked="${experimentOn(id)}">${switchIndicator(experimentOn(id))}</button>`;
  return `<div class="trialRow">${open}${toggle}</div>`;
}

function experimentSection({ number, title, ideas }) {
  const prefix = number ? `<span>${number}</span>` : '';
  return `<section class="trialGroup"><h3>${prefix}${title}</h3>${ideas.map(experimentRow).join('')}</section>`;
}

dialogs.experiments = () => {
  const intro = `<div class="trialIntro"><b>Ski Hacker House</b><span>Simulated gAI</span></div>
    <p class="trialHelp">Tap a name to start. Switches keep features on in the app.</p>`;

  const filtered =
    settings().filterOn &&
    Object.entries(session.filters).some(([key, value]) => key !== 'photos' && filterActive(value));
  const link =
    session.pausedForPreview || session.pausedType
      ? button('previewFilters', 'Restore grid filters', { className: 'trialHint gold' })
      : filtered
        ? button('previewFilters', 'Pause grid filters for demos', { className: 'trialHint gold' })
        : '';
  return sheet(
    'Experiments',
    intro + link + experimentGroups.map(experimentSection).join(''),
    actionButton('close', 'Done'),
    close(),
    button('baseline', 'Baseline', { className: 'gold' }),
    'experimentSheet tall'
  );
};
function restorePreviewFilters() {
  if (session.pausedType && experimentOn('reverse')) session.theirType = true;
  delete session.pausedType;
  if (session.pausedForPreview) settings().filterOn = true;
  delete session.pausedForPreview;
}
function updateExperiments() {
  const y = findElement('.experimentSheet .sheetbody')?.scrollTop || 0;
  save();
  render();
  show('experiments');
  const body = findElement('.experimentSheet .sheetbody');
  if (body) body.scrollTop = y;
  findElement('.experimentSheet')?.classList.add('updating');
}
actions.previewFilters = () => {
  if (session.pausedForPreview || session.pausedType) restorePreviewFilters();
  else {
    settings().filterOn = false;
    session.pausedForPreview = true;
  }
  updateExperiments();
};
actions.experiments = () => {
  dismissLabs();
  show('experiments');
};
actions.experiment = ([id]) => {
  setExperiment(id, !experimentOn(id));
  if (experimentOn(id) && experimentTargets[id]) pendingCue = id;
  if (id === 'heat' && !experimentOn('heat')) restorePreviewFilters();
  updateExperiments();
};
actions.baseline = () => {
  for (const { id } of experiments) setExperiment(id, false);
  restorePreviewFilters();
  updateExperiments();
};
actions.try = ([id]) => {
  if (!experiments.some((item) => item.id === id)) return;
  setExperiment(id, true);
  pendingCue = experimentTargets[id] ? id : '';
  save();
  pop();
  render();
  switch (id) {
    case 'wingman':
      return openWingman();
    case 'same':
      return actions.sameInbox();
    case 'later':
      return openLater();
    case 'trip':
      return openTrip(true);
    case 'reverse':
      session.theirType = true;
      return home();
    case 'heat': {
      const ids = heatIds();
      if (!ids.length || ids.length === 1) return show('heatFilters');
      home();
      return actions.heat([ids[0]]);
    }
    case 'pair':
      return openPair();
    default:
      return home();
  }
};
dialogs.heatFilters = () =>
  sheet(
    'Heat',
    '<p class="infoText">Your grid filters leave fewer than two clips. You can pause them for this demo and restore them with Baseline.</p>',
    actionButton('playAllHeat', 'Pause filters and play') + actionButton('close', 'Cancel', 'secondary')
  );
actions.playAllHeat = () => {
  if (settings().filterOn) {
    settings().filterOn = false;
    session.pausedForPreview = true;
  }
  if (session.theirType) session.pausedType = true;
  delete session.theirType;
  home();
  const [id] = heatIds();
  if (id) actions.heat([id]);
  else toast('No available videos');
};

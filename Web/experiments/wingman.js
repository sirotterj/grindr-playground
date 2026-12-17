'use strict';
// Only an explicit handoff saves the scene to the local inbox. A generation token
// invalidates callbacks on pause, replay, navigation or a change of scenario.
const scenes = [
  {
    title: 'Free now?',
    id: 'milo',
    place: 'Williamsburg',
    brief: 'Ask Milo if he’s free for a walk in the next hour. Don’t share my location.',
    trigger: 'A mutual Tap · Expires in 60 min',
    messages: [
      ['agent', 'Hey Milo, I’m Theo’s gAI. He’s up for a walk. Free in the next hour?'],
      ['other', 'yeah, just getting gelato. 20 min?'],
      ['agent', 'That works for his time window. Want to suggest a public spot?'],
      ['other', 'Domino Park by the entrance? I’ll bring an extra spoon 😏'],
    ],
    result: 'Domino Park in 20 minutes',
    reason: 'He’s free. You decide whether to meet.',
    reply: 'Pistachio. And I’m collecting that kiss.',
    answer: 'technically you owe me one. happy to go twice',
  },
  {
    title: 'Move a date',
    id: 'matt',
    place: 'Later',
    brief: 'I’m running late. Ask Matt to move our 7 PM date to 8 or 8:30. Keep the same place.',
    trigger: 'Existing chat · Tonight only',
    messages: [
      [
        'agent',
        'Hey Matt, I’m Theo’s gAI. He asked me to check if 8 or 8:30 works instead of 7. Same spot.',
      ],
      ['other', '8:30 is tight. can he do 8?'],
      ['agent', '8 could work. I’ll let him confirm it with you.'],
      ['other', 'tell him i’ll wear the red cap. he likes it 😉'],
    ],
    result: 'Tonight at 8, same place',
    reason: 'The original time stays until you confirm.',
    reply: '8 it is. Leave the cap on.',
    answer: 'haha knew it. see you at the doors',
  },
  {
    title: 'Who can host?',
    id: 'leo',
    place: 'Right Now',
    brief: 'I can travel, but I can’t host. Ask Leo if his place works. Leave the address to me.',
    trigger: 'One chat · No location shared',
    messages: [
      ['agent', 'Hey Leo, I’m Theo’s gAI. He can travel. Can you host tonight?'],
      ['other', 'yeah but my roommate’s here until 9'],
      ['agent', 'What time should I suggest to him?'],
      ['other', '9:15? tell him i’m still waiting on that drink 😉'],
    ],
    result: 'Leo can host after 9',
    reason: 'He suggested 9:15. You decide whether to go.',
    reply: '9:15 works. What are we drinking?',
    answer: 'i have tequila. you bring the limes?',
  },
];
function sceneText(text) {
  return text.replace(/\bTheo\b/g, () => me().name?.trim() || 'your match');
}
let sceneTimer;
function startScene(index) {
  if (!experimentOn('wingman')) return;
  const scene = scenes[index];
  if (
    !scene ||
    !settings().personalize ||
    !canSuggest(scene.id) ||
    session.threads[scene.id]?.simulation?.friends
  )
    return info(
      'Demo unavailable',
      'Choose another scene or check your chat and personalization settings.'
    );
  const state = { page: 'agentDemo', index, step: 0, paused: false, answered: false };
  if (route.page === 'agentDemo') {
    route = state;
    render(false);
  } else go('agentDemo', state);
  scheduleScene();
}
function scheduleScene() {
  clearTimeout(sceneTimer);
  const current = route,
    scene = scenes[current.index];
  if (current.paused || current.step >= scene.messages.length) return;
  sceneTimer = setTimeout(
    () => {
      if (route !== current || modal || current.paused || !experimentOn('wingman')) return;
      current.step += 1;
      render(false);
      scheduleScene();
    },
    current.step ? 1850 : 1050
  );
}
function trialBubble([from, text], animate) {
  return `<div class="message ${from === 'other' ? 'got' : 'sent'}${animate ? ' arriving' : ''}">${from === 'agent' ? '<small>gAI · On your behalf</small>' : ''}<div class="bubble">${escapeText(sceneText(text))}</div></div>`;
}
pages.agentDemo = () => {
  const scene = scenes[route.index || 0],
    p = person(scene.id),
    step = route.step || 0;
  const done = step === scene.messages.length,
    more = (route.index + 1) % scenes.length;
  const tabs = `<div class="sceneTabs">${scenes.map((entry, i) => button('scene:' + i, entry.title, { className: scene === entry ? 'isPlaying' : '' })).join('')}</div>`;
  const messages = scene.messages.slice(0, step);
  if (route.answered) messages.push(['me', scene.reply], ['other', scene.answer]);
  const transcript = messages
    .map((m, i) => trialBubble(m, i === messages.length - 1 && !route.paused))
    .join('');
  const heading = `<div class="sceneHead">${back()}${headshot(p, 40)}<span><b>${escapeText(displayName(p))}</b><small>${scene.place} · Simulated chat</small></span>${button('sceneReplay', 'Replay', { className: 'gold' })}</div>`;
  const task = `<div class="agentOrder"><small>${icon('edgeStar', 15)} Your instructions</small><p>${scene.brief}</p><em>${scene.trigger}</em></div>`;
  const status = `<div class="takeover"><b>${route.answered ? 'Back in your hands' : scene.result}</b><p>${route.answered ? 'gAI has stopped messaging.' : scene.reason}</p></div>`;
  const controls = done
    ? route.answered
      ? actionButton('sceneChat', 'Continue in Messages') +
        button('scene:' + more, 'Next demo · ' + scenes[more].title, { className: 'quietEnd' })
      : actionButton('sceneReply', escapeText(scene.reply), 'handoff') +
        button('sceneSkip', 'Pass · End demo', { className: 'quietEnd' })
    : `<div class="sceneButtons">${button('scenePause', icon(route.paused ? 'play' : 'pause', 15) + (route.paused ? ' Play' : ' Pause'))}${button('sceneStep', 'Next line ' + icon('next', 12))}${button('sceneFinish', 'Skip to result')}</div>`;
  return (
    heading +
    tabs +
    `<div class="playProgress"><i style="width:${(step / scene.messages.length) * 100}%"></i></div>` +
    main(
      task +
        `<div class="messages demoMessages" aria-live="polite">${transcript}${done || route.paused ? '' : '<div class="typing">•••</div>'}</div>`,
      'sceneBody'
    ) +
    bottom((done ? status : '') + controls)
  );
};
Object.assign(actions, {
  sceneChat: () => {
    const scene = scenes[route.index];
    if (
      !route.answered ||
      !canSuggest(scene.id) ||
      !settings().personalize ||
      !experimentOn('wingman') ||
      session.threads[scene.id]?.simulation?.friends
    )
      return;
    const t = thread(scene.id);
    if (!t.items.some((m) => m.scene === scene.title)) {
      for (const [sender, text] of [...scene.messages, ['me', scene.reply], ['other', scene.answer]])
        appendMessage(scene.id, sender === 'other' ? scene.id : 'me', sceneText(text), {
          agent: sender === 'agent',
          scene: scene.title,
        });
    }
    home('inbox');
    openChat(scene.id);
  },
  scene: ([i]) => startScene(+i),
  sceneReplay: () => startScene(route.index),
  scenePause: () => {
    route.paused = !route.paused;
    render();
    scheduleScene();
  },
  sceneStep: () => {
    route.step = Math.min(route.step + 1, scenes[route.index].messages.length);
    route.paused = true;
    render(false);
    scheduleScene();
  },
  sceneFinish: () => {
    route.step = scenes[route.index].messages.length;
    render(false);
    scheduleScene();
  },
  sceneReply: () => {
    if (route.step === scenes[route.index].messages.length) {
      route.answered = true;
      render(false);
    }
  },
  sceneSkip: () => {
    clearTimeout(sceneTimer);
    backOut();
  },
});

// Run in an isolated WebKit test target with the production assets and screens.
(async () => {
  const result = (message) => window.webkit.messageHandlers.results.postMessage(message);
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const passed = [];
  const check = (v, name) => {
    if (!v) throw new Error(name);
    passed.push(name);
  };
  async function snapshot(name) {
    await wait(400);
    const sheetBody = document.querySelector('.sheetbody');
    check(!sheetBody || sheetBody.scrollWidth <= sheetBody.clientWidth + 2, name + ' width');
    await new Promise((resolve) => {
      window.renderedTestFrame = resolve;
      result('snapshot ' + name);
    });
  }
  async function until(test, label) {
    for (let i = 0; i < 100; i++) {
      if (test()) {
        passed.push(label);
        return;
      }
      await wait(100);
    }
    throw new Error(label);
  }

  // Walk the flows in demo order. The account, messages and settings are isolated from the user’s install.
  try {
    await wait(350);
    // The disposable target may already have run. Recreate the fresh-launch state.
    welcomeToLabs = true;
    home();
    const flask = findElement('.labButton.welcome');
    const tip = findElement('.labsHint');
    check(
      flask &&
        tip &&
        tip.textContent.includes('top right') &&
        flask.getBoundingClientRect().left > innerWidth * 0.8,
      'first launch points to top-right Labs'
    );
    await until(() => {
      const photos = Array.from(document.querySelectorAll('.tile img')).slice(0, 9);
      return photos.length === 9 && photos.every((photo) => photo.complete && photo.naturalWidth > 0);
    }, 'first nine portraits decoded on first launch');
    await snapshot('first-launch');
    flask.click();
    check(
      modal.kind === 'experiments' && !findElement('.labsHint'),
      'Labs opens from the highlighted flask'
    );
    pop();
    welcomeToLabs = true;
    render();
    findElement('[data-do="dismissLabs"]').click();
    home();
    check(!findElement('.labsHint') && !modal, 'dismissing Labs leaves Browse available');
    await browseAndRecommendations();
    await mediaAndLocation();
    await navigationAndCheckout();
    await experimentMenuAndSearch();
    await wingmanSuggestions();
    await wingmanHandoff();
    await privateIntentions();
    await mutualAvailability();
    await tripIntroductions();
    await jointTap();
    await reversePreferences();
    await heatViewer();
    await rightNowMap();
    await profileDetails();
    await incomingActivity();
    await reviewHandoffs();
    result('PASS ' + passed.length + ' checks\n' + passed.join('\n'));
  } catch (error) {
    result('FAIL ' + String(error) + '\n' + String(error.stack) + '\n' + passed.join('\n'));
  }

  async function reviewHandoffs() {
    resetDemo();
    settings().liveActivity = false;
    home('inbox');
    go('lab');
    check(
      !!document.querySelector('[data-do="choice:laterResponse"]') &&
        findElement('#screen').textContent.includes('Always match in Same Page'),
      'demo reply controls'
    );
    await snapshot('demo-controls');
    actions.choice(['laterResponse']);
    actions.choose(['1']);
    check(settings().laterResponse === 'Suggest another time', 'choose a counterproposal');
    actions.choice(['laterResponse']);
    actions.choose(['0']);
    home('inbox');
    const presence = document.querySelector('.thread .grow .online');
    check(presence && presence.offsetWidth <= 12, 'presence dot separate from unread count');
    setExperiment('wingman', true);
    openWingman();
    actions.askExample(['1']);
    const selector = '[data-do^="wingProfile:"]';
    const host = document.querySelector(selector);
    check(
      host && !document.querySelector('[data-do="wingSend"]'),
      'browsing hosts does not prepare messages'
    );
    await snapshot('wing-hosts');
    host.click();
    check(route.page === 'profile' && session.now[route.id].hosting, 'host profile matches search');
    backOut();
    check(!!document.querySelector(selector), 'closing profile returns to the shortlist');
    startScene(2);
    actions.sceneFinish();
    check(
      document.querySelector('.takeover').textContent.includes('9:15'),
      'hosting handoff proposes a time'
    );
    await snapshot('wing-host');
    actions.sceneReply();
    actions.sceneChat();
    check(route.id === 'leo' && document.querySelector('.composer'), 'hosting continues in Inbox');
    const draft = document.querySelector('#draft');
    draft.value = 'Still thinking about that drink';
    draft.dispatchEvent(new Event('input', { bubbles: true }));
    backOut();
    openChat('leo');
    check(document.querySelector('#draft').value === draft.value, 'unsent draft survives leaving chat');
    home();
  }

  async function browseAndRecommendations() {
    resetDemo();
    settings().liveActivity = false;
    scheduleActivity();
    home();
    const visiblePhoto = () => document.querySelector('.tile img')?.naturalWidth > 0;
    await until(visiblePhoto, 'instant grid preview');
    await snapshot('grid');
    const forYou = document.querySelector('.forYou');
    check(!!forYou?.querySelector('.adArtwork'), 'For You and ad inserted');
    forYou.scrollIntoView({ block: 'center' });
    await snapshot('foryou');
    const pickCards = () => document.querySelectorAll('.forYou .pickCard:not(.promo)');
    check(pickCards().length === 6, 'six daily recommendations plus an ad');
    const gridOffset = document.querySelector('main.feed').scrollTop;
    check(
      document.querySelector('.browseHeader').getBoundingClientRect().bottom < 0 &&
        document.querySelector('.rail').getBoundingClientRect().top > 0,
      'only the filters stay pinned over For You'
    );
    pickCards()[0].click();
    const firstPick = route.id;
    await until(
      () => document.querySelector('.slide img[data-original]')?.naturalWidth > 0,
      'recommended profile photo'
    );
    check(
      !!document.querySelector('.pickBadge') &&
        !!document.querySelector('.passHint') &&
        !!document.querySelector('.pickActions #pickDraft') &&
        !document.querySelector('.tapFrames,.profileFire,.rightHeader'),
      'recommendation actions'
    );
    await snapshot('for-you-open');
    const field = document.querySelector('#pickDraft');
    const restingTop = document.querySelector('.floatingHeader').getBoundingClientRect().top;
    field.focus();
    await snapshot('for-you-focused');
    check(
      route.page === 'profile' &&
        window.getComputedStyle(document.querySelector('.pickShade')).pointerEvents === 'auto',
      'inline focus dims profile'
    );
    document
      .querySelector('.pickShade')
      .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    check(
      document.activeElement !== field && !session.threads[firstPick],
      'dismiss without creating chat'
    );
    actions.back();
    check(
      Math.abs(document.querySelector('main.feed').scrollTop - gridOffset) < 2 &&
        pickCards().length === 6,
      'view alone preserves carousel and grid'
    );
    pickCards()[1].click();
    const contact = route.id;
    await until(
      () =>
        document.querySelector('.slide img[data-original]')?.naturalWidth > 0 &&
        document.querySelector('#screen').getAnimations().length === 0,
      'second recommendation settles'
    );
    const draft = document.querySelector('#pickDraft');
    draft.focus();
    draft.value = 'Hey, how’s it going?';
    draft.dispatchEvent(new Event('input', { bubbles: true }));
    await snapshot('for-you-reply');
    const focusedTop = document.querySelector('.floatingHeader').getBoundingClientRect().top;
    check(Math.abs(focusedTop - restingTop) < 2, 'focus keeps the recommendation header in place');
    document.querySelector('.pickActions .send').click();
    check(
      route.forYou &&
        route.id === firstPick &&
        !!document.querySelector('.pickBadge') &&
        !document.querySelector('.passHint') &&
        document.querySelector('#pickDraft').value === '',
      'send advances to another badged recommendation with an empty field'
    );
    check(
      session.threads[contact].items[0].text === 'Hey, how’s it going?' && !session.threads[firstPick],
      'message stays with original recipient'
    );
    await snapshot('for-you-next');
    document.querySelector('.pickActions .passPick').click();
    check(
      route.forYou && route.id !== firstPick && visible(firstPick),
      'pass advances and preserves ordinary profile'
    );
    actions.back();
    check(
      pickCards().length === 6 &&
        Math.abs(document.querySelector('main.feed').scrollTop - gridOffset) < 2,
      'close returns to same row after message and pass'
    );
  }

  async function mediaAndLocation() {
    resetDemo();
    home();
    startFilters();
    await snapshot('filters');
    backOut();
    openChat('joel');
    actions.attach();
    await snapshot('media');
    actions.roll();
    await snapshot('roll');
    pop();
    actions.shareLocation();
    const picker = findElement('[data-do="pinHere"]');
    const bounds = picker.getBoundingClientRect();
    picker.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true,
        clientX: bounds.left + bounds.width / 2 + 20,
        clientY: bounds.top + bounds.height / 2 - 10,
      })
    );
    check(
      modal.point.name === 'Dropped pin' &&
        Math.abs(modal.point.center.x - 62) < 4 &&
        Math.abs(modal.point.center.y + 31) < 4,
      'dropping a pin converts the screen offset to map coordinates'
    );
    actions.meetingSpot(['3']);
    check(modal.point.name === 'Domino Park', 'meeting spot can change without sending');
    await snapshot('share-location');
    settings().autoReply = false;
    actions.sendLocation();
    check(
      thread('joel').items.at(-1)?.location.name === 'Domino Park' &&
        !!findElement('.bubble .mapCard canvas'),
      'sent location appears as a map'
    );
    await snapshot('chat-location');
    const pin = findElement('.bubble .mapCard .meetingPin');
    const card = pin.parentNode;
    const canvas = card.querySelector('canvas');
    check(
      Math.abs(pin.offsetLeft - card.clientWidth / 2) < 1 &&
        Math.abs(pin.offsetTop - card.clientHeight / 2) < 1 &&
        Number(canvas.dataset.x) === -869 &&
        Number(canvas.dataset.y) === 323,
      'the chat card centers the same meeting point as the picker'
    );
    actions.gifs();
    await snapshot('gifs');
    pop();
    settings().autoReply = true;
  }

  async function navigationAndCheckout() {
    home('inbox');
    await snapshot('inbox');
    home('albums');
    await snapshot('albums');
    home('activity');
    await snapshot('views');
    home('taps');
    await snapshot('taps');
    home('me');
    await snapshot('my-profile');
    go('edit');
    await snapshot('edit');
    go('settings');
    await snapshot('settings');
    go('privacy');
    await snapshot('privacy');
    go('lab');
    await snapshot('controls');
    home();
    actions.location([]);
    await snapshot('explore');
    check(
      findElement('canvas') && !!findElement('[data-do="viewPlace"]'),
      'Explore uses a map and a grid action'
    );
    pop();
    home();
    actions.edge(['reconnect']);
    await wait(1550);
    await snapshot('edge');
    actions.checkout();
    await snapshot('checkout');
    actions.cancelCheckout();
    pop();
    home();
    check(!settings().edge, 'checkout cancellation keeps Edge locked');
  }

  async function experimentMenuAndSearch() {
    actions.experiments();
    await snapshot('experiments');
    const menuAction = (key) => document.querySelector('.experimentSheet [data-do="' + key + '"]');
    const challengeNumbers = Array.from(
      document.querySelectorAll('.trialGroup h3 span'),
      (e) => e.textContent
    );
    check(challengeNumbers.join(',') === '01,02,03', 'Labs sections numbered in display order');
    check(
      document.querySelectorAll('.experimentSheet [role="switch"]').length === 7 &&
        !menuAction('try:join') &&
        !menuAction('try:cameos'),
      'seven ideas with no Easter egg setting'
    );
    const panel = () => document.querySelector('.experimentSheet .sheetbody');
    panel().scrollTop = panel().scrollHeight;
    const savedTop = panel().scrollTop;
    menuAction('experiment:pair').click();
    check(Math.abs(panel().scrollTop - savedTop) < 2, 'switch preserves scroll');
    check(
      menuAction('experiment:pair').getAttribute('aria-checked') === 'true',
      'last group switch active'
    );
    await snapshot('experiments-end');
    menuAction('baseline').click();
    check(experimentCount() === 0, 'grouped switches reset to baseline');
    menuAction('try:wingman').click();
    await snapshot('wingman');
    check(document.querySelector('.askSubmit use').getBBox().width > 0, 'visible Wingman search icon');
    const type = (value) => {
      const input = document.querySelector('#wingmanInput');
      input.focus();
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return input;
    };
    const typed = type('Guys in Atlantis');
    document.querySelector('.askSubmit').click();
    check(
      typed.isConnected &&
        typed.getAttribute('aria-invalid') === 'true' &&
        document.querySelector('#askHint').textContent.includes('neighborhood'),
      'invalid search keeps the field editable'
    );
    type('Find tops in Chelsea');
    typed.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true })
    );
    check(
      modal.kind === 'ask' && !typed.hasAttribute('aria-invalid'),
      'composition and correction leave the search editable'
    );
    typed.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    check(
      modal.kind === 'wingResults' &&
        modal.name === 'Chelsea' &&
        modal.people.length &&
        modal.people.every(({ p }) => p.position === 'Top') &&
        !modal.count,
      'typed search via Enter'
    );
    await snapshot('wing-custom');
    actions.wingman();
    check(
      document.querySelector('#wingmanInput').value === 'Find tops in Chelsea',
      'editing preserves typed request'
    );
    const phoneInput = type('Guys in their 30s');
    phoneInput.dispatchEvent(
      new InputEvent('beforeinput', { inputType: 'insertLineBreak', bubbles: true, cancelable: true })
    );
    check(
      modal.kind === 'wingResults' &&
        modal.people.length &&
        modal.people.every(({ p }) => p.age >= 30 && p.age < 40),
      'software keyboard submits'
    );
    actions.wingman();
    type('Online guys within 1 mile');
    document.querySelector('.askSubmit').click();
    check(
      modal.kind === 'wingResults' &&
        modal.people.length &&
        modal.people.every(({ p, distance }) => p.online && distance <= 1609),
      'yellow search button uses the live field'
    );
    actions.wingman();
    type('Jocks in Chelsea');
    document.querySelector('.askSubmit').click();
    const select = () => document.querySelectorAll('.wingPick');
    check(
      select().length === 6 && !modal.selected.length && !findElement('[data-do="wingSend"]'),
      'ordinary Chelsea search has six unselected checkboxes'
    );
    await snapshot('wing-jocks');
    select()[0].click();
    select()[1].click();
    const hello = findElement('#wingText');
    hello.value = 'Up for a run?';
    hello.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('.wingPhoto').click();
    backOut();
    check(
      document.querySelectorAll('.wingPick[aria-checked=true]').length === 2 &&
        findElement('#wingText').value === 'Up for a run?' &&
        findElement('[data-do="wingSend"]'),
      'select two from search, edit and return from their photo'
    );
    await snapshot('wing-select');
    actions.wingman();
    type('Guys within 1 foot');
    document.querySelector('[data-do="askExample:0"]').click();
    await snapshot('wing-results');
    const targetIds = [...modal.selected];
    check(targetIds.length === 3 && modal.message === 'hi', 'understands Hell’s Kitchen request');
    document.querySelector('[data-do="wingSend"]').click();
    check(
      route.page === 'inbox' && targetIds.every((id) => threads().slice(0, 3).includes(id)),
      'three separate chats'
    );
    check(
      document.querySelectorAll('.introInbox .thread').length === 3,
      'Wingman recipients first in Inbox'
    );
    await snapshot('wing-inbox');
    openChat(targetIds[0]);
    await until(() => !thread(targetIds[0]).replyDue, 'wingman reply');
    await snapshot('wing-thread');
    check(!!document.querySelector('.replyHint'), 'inline suggestion');
  }

  async function wingmanSuggestions() {
    resetDemo();
    home();
    setExperiment('wingman', true);
    render();
    check(!!document.querySelector('.askWingman'), 'Wingman entry on grid');
    await snapshot('wing-button');
    home('reconnect');
    await until(() => !document.querySelector('.loadingHotties'), 'Reconnect transition completes');
    await snapshot('reconnect');
    check(
      document.querySelectorAll('.rectext p').length === 3 &&
        document.querySelector('.rectext p').textContent.includes('Red cap'),
      'authored Reconnect recaps'
    );
    openChat('milo');
    await snapshot('wing-flirt');
    document.querySelector('.replyHint button').click();
    check(route.draft === 'Can I pay you the kiss up front?', 'contextual hint drafts the line');
    actions.send();
    await until(() => !thread('milo').replyDue, 'banter response');
    check(
      thread('milo').items.at(-1).text.includes('interest went up'),
      'reply follows the jacket joke'
    );
  }

  async function wingmanHandoff() {
    resetDemo();
    home();
    setExperiment('wingman', true);
    for (let i = 0; i < scenes.length; i++) {
      if (i === 0) actions.agentScenes();
      else actions.scene([i]);
      if (i === 0) await until(() => route.step === 4, 'timed playback');
      else {
        actions.scenePause();
        actions.sceneStep();
        actions.sceneFinish();
      }
      check(document.querySelectorAll('.demoMessages .message').length === 4, 'agent script ' + i);
      if (i === 0) await snapshot('agent');
      actions.sceneReply();
      check(document.querySelectorAll('.demoMessages .message').length === 6, 'handoff ' + i);
      actions.sceneReplay();
      check(route.step === 0, 'replay ' + i);
    }
    actions.sceneSkip();
    check(!session.threads.milo.updated, 'script isolation');
    setExperiment('wingman', false);
  }

  async function privateIntentions() {
    setExperiment('same', true);
    for (const id of ['sam', 'alex', 'trailmix', 'matt', 'finn', 'p082', 'sol', 'milo']) {
      openChat(id);
      const shortcut = document.querySelector('.sameShortcut button').getBoundingClientRect();
      const composer = document.querySelector('.composer').getBoundingClientRect();
      check(
        shortcut.left > composer.width / 2 && shortcut.bottom <= composer.top + 1,
        'lower-right Same Page ' + id
      );
    }
    const glowing = (el) => {
      const css = getComputedStyle(el);
      return (
        css.backgroundImage.includes('gradient') &&
        css.boxShadow !== 'none' &&
        (matchMedia('(prefers-reduced-motion: reduce)').matches || css.animationName === 'demoPulse')
      );
    };
    check(
      glowing(findElement('.sameShortcut button')),
      'orange Same Page shortcut with motion preference'
    );
    await snapshot('same-chat');
    setExperiment('later', true);
    setExperiment('pair', true);
    render();
    const shortcuts = Array.from(document.querySelectorAll('.trialChat button'));
    check(
      shortcuts.length === 3 && shortcuts.every(glowing),
      'Later, Same Page and Tap Together have visible cues'
    );
    check(
      findElement('.trialChat').getBoundingClientRect().bottom <=
        findElement('.messages').getBoundingClientRect().top + 1,
      'shortcuts reserve space above the messages'
    );
    await snapshot('chat-cues');
    setExperiment('later', false);
    setExperiment('pair', false);
    openChat('nico');
    check(!document.querySelector('.sameShortcut'), 'short thread hides Same Page');
    setExperiment('same', false);
    home('inbox');
    const previews = document.querySelector('.albumUpdates');
    check(
      previews.querySelectorAll('img').length === 6 &&
        !previews.querySelector('button, a, [data-do]') &&
        getComputedStyle(previews).pointerEvents === 'none',
      'read-only album portraits'
    );
    await snapshot('album-previews');
    actions.try(['same']);
    check(
      route.page === 'inbox' &&
        document.querySelector('.inboxFeed').firstElementChild.matches('.sameInbox'),
      'Same Page above album updates'
    );
    const picks = () => document.querySelectorAll('.samePick');
    check(picks().length === 3 && picks()[0].classList.contains('demoCue'), 'three highlighted chats');
    check(
      picks()[2].getBoundingClientRect().bottom <
        document.querySelector('nav').getBoundingClientRect().top,
      'all first three visible immediately'
    );
    await snapshot('same-inbox');
    document.querySelector('[data-do="expandSame"]').click();
    check(picks().length === threads().filter(samePageEligible).length, 'expand eligible chats');
    document.querySelector('[data-do="same:milo"]').click();
    check(route.id === 'milo' && modal.kind === 'same', 'pick directly from Inbox');
    actions.sameToggle(['date']);
    actions.sameToggle(['friends']);
    await snapshot('same');
    actions.sameSave();
    await snapshot('match');
    check(!modal && !!document.querySelector('.chatPrompt'), 'mutual result directly in Messages');
    check(
      !findElement('.chatPrompt').textContent.includes('friends'),
      'unmatched Same Page choice stays private'
    );
    actions.sameMessage(['date']);
    actions.send();
    await until(() => !thread('milo').replyDue, 'received a date reply');
    check(document.querySelectorAll('.got').length > 0, 'received bubble');
    check(!sameResult('milo') && !findElement('.sameShortcut'), 'sent match leaves chat');
    openSame('milo');
    actions.sameSave();
    check(!!findElement('[data-do="sameDismiss"]'), 'new picks show fresh prompt');
    const input = findElement('#draft');
    input.value = 'Still thinking about that drink';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    findElement('[data-do="send"]').click();
    check(!findElement('[data-do="sameDismiss"]'), 'custom message retires match immediately');
    await until(() => !thread('milo').replyDue, 'custom reply after match');
    openChat('milo');
    check(!findElement('[data-do="sameDismiss"]'), 'match stays closed after reply and reopen');
    actions.profile(['milo']);
    const reminder = findElement('.sameProfile');
    check(
      reminder &&
        reminder.textContent.includes('Go on a date') &&
        !reminder.textContent.includes('friends') &&
        reminder.nextElementSibling.matches('.profileBlock'),
      'private mutual pick above My Tags'
    );
    findElement('.profileScroll').scrollTop = findElement('.portraitStage').offsetHeight - 125;
    await snapshot('same-profile');
    reminder.click();
    check(modal?.kind === 'same' && modal.id === 'milo', 'edit private picks from profile');
    actions.sameClear();
    check(!sameProfile('milo'), 'clear removes private reminder');
  }

  async function mutualAvailability() {
    home();
    actions.experiments();
    actions.experiment(['later']);
    actions.close();
    await until(
      () => document.querySelector('[data-do="later"].demoCue'),
      'Later switch points to the grid chip'
    );
    await snapshot('later-grid');
    document.querySelector('[data-do="later"]').click();
    check(modal.editing && !document.querySelector('#laterDraft'), 'grid Later opens Edit times');
    pop();
    actions.try(['later']);
    check(modal.editing && !!document.querySelector('.dayStrip'), 'experiment opens Edit times');
    check(
      findElement('.laterDate').textContent.includes(laterDate(modal.day)) &&
        !!findElement('.laterClock').textContent.match(/(AM|PM) in New York/),
      'Later displays the actual date and New York clock'
    );
    await snapshot('later-times');
    actions.laterTime(['2']);
    const sheetNode = document.querySelector('.laterSheet');
    const top = sheetNode.getBoundingClientRect().top;
    actions.laterDay([shiftDate(3)]);
    actions.laterTime(['1']);
    check(
      sheetNode === document.querySelector('.laterSheet') &&
        Math.abs(top - sheetNode.getBoundingClientRect().top) < 1,
      'Later keeps sheet still'
    );
    actions.laterTime(['1']);
    actions.laterSave();
    check(!!document.querySelector('#laterDraft'), 'selected availability reveals mutual time');
    actions.laterPick(['milo']);
    await snapshot('later');
    actions.laterEdit();
    actions.laterSave();
    check(modal.id === 'milo', 'editing preserves selected chat');
    await snapshot('overlap');
    const draftNode = document.querySelector('#laterDraft');
    draftNode.value = 'Hey, I’m free tomorrow at 7 PM. Does that work for you?';
    draftNode.dispatchEvent(new Event('input', { bubbles: true }));
    actions.laterSend();
    check(thread('milo').items.at(-1).text === draftNode.value, 'Later preserves edits');
    await until(() => !thread('milo').replyDue, 'later reply');
    check(/\b7\s*pm\b/i.test(thread('milo').items.at(-1).text), 'mutual scheduling');
    await snapshot('conversation');
  }

  async function tripIntroductions() {
    home();
    actions.try(['trip']);
    actions.tripCity(['2']);
    actions.tripInterest(['6']);
    actions.tripInterest(['7']);
    await snapshot('trip');
    actions.tripSave();
    actions.tripPick(['rafa']);
    const second = modal.choices.find((c) => c.trip.interest === 'Bar').id;
    actions.tripPick([second]);
    const chosen = document.querySelector('.introMatch.selected');
    chosen.scrollIntoView({ block: 'center' });
    await snapshot('introduction');
    check(
      getComputedStyle(chosen.querySelector('b')).color !== 'rgb(0, 0, 0)',
      'selected intro is readable'
    );
    actions.tripSend();
    check(
      route.page === 'inbox' &&
        threads().slice(0, 2).includes(second) &&
        threads().slice(0, 2).includes('rafa'),
      'multi-intro inbox'
    );
    check(
      document.querySelector('.inboxFeed').firstElementChild.matches('.introInbox') &&
        document.querySelectorAll('.introInbox .thread').length === 2,
      'travel introductions above Same Page'
    );
    await snapshot('trip-inbox');
    document.querySelector('[data-do="dismissIntros"]').click();
    check(
      !document.querySelector('.introInbox') && !!document.querySelector('.sameInbox'),
      'Done restores Same Page priority'
    );
    openChat('rafa');
    await until(() => !thread('rafa').replyDue, 'travel reply');
    check(thread('rafa').items.at(-1).text.includes('gallery'), 'interest-specific intro');
    await snapshot('travelchat');
    actions.showSpots();
    await snapshot('spots');
    const priorCount = thread('rafa').items.length;
    document.querySelector('.spotChoice').click();
    check(
      thread('rafa').items.length === priorCount && route.draft.includes('How about'),
      'place drafts without sending'
    );
  }

  async function jointTap() {
    home();
    actions.try(['pair']);
    await snapshot('pair-start');
    document.querySelector('.pairSample').click();
    check(document.querySelectorAll('.partnerChoice').length === 3, 'three preset joint picks');
    await snapshot('pair-sample');
    const [target] = currentPair().samplePicks;
    document.querySelector('.partnerChoice').click();
    await until(() => document.querySelector('.pairReply'), 'demo partner match links to reply');
    await snapshot('pair-done');
    check(!!findElement('.jointMark.picked .jointFire'), 'sent grid Tap has two flames');
    actions.profile([target]);
    check(!!findElement('.composeBar .jointFire'), 'joint flame in profile composer');
    await snapshot('pair-profile');
    findElement('.composeBar .jointFire').closest('button').click();
    check(
      route.page === 'chat' && route.id === target && thread(target).items.at(-1).source === 'pair',
      'open the joint Tap reply without switching roles'
    );
    actions.pairEnd();
    home();
    actions.try(['pair']);
    actions.pairAsk(['milo']);
    await snapshot('pair-invite');
    document.querySelector('[data-do="pairAccept"]').click();
    await snapshot('pair-grid');
    document.querySelector('[data-do="pairPick:alex"]').click();
    await snapshot('pair');
    await until(() => currentPair()?.phase === 'linked', 'partner response in background');
    check(
      thread('alex').items.at(-1).source === 'pair' && !pairCanPick('alex'),
      'one direct reply per joint tap'
    );
    openChat('alex');
    await snapshot('pair-reply');
    actions.pairEnd();
  }

  async function reversePreferences() {
    home();
    actions.try(['reverse']);
    await snapshot('theirtype');
    check(
      findElement('[data-do="filter:online"]').getBoundingClientRect().right <= innerWidth,
      'Online remains visible with experiment shortcuts'
    );
    check(document.querySelectorAll('.tile').length === gridPeople().length, 'reverse filter');
    actions.profile([gridPeople()[0].id]);
    await snapshot('type-badge');
    check(
      document.querySelector('.fitReason').getBoundingClientRect().bottom <
        document.querySelector('.profile footer').getBoundingClientRect().top + 12,
      'Their Type clears composer'
    );
    check(!!document.querySelector('.fitDetails'), 'their type shows matching preferences');
    findElement('.fitReason').click();
    check(
      modal?.kind === 'info' && modal.body.includes('No Tap'),
      'type badge explains no contact was made'
    );
    await snapshot('type-explain');
    pop();
    actions.back();
    actions.reverse();
  }

  async function heatViewer() {
    // A fresh, Heat-only demo shows how the clip starts a first conversation.
    resetDemo();
    delete session.threads.finn;
    setExperiment('heat', true);
    home();
    const eventsBefore = JSON.stringify(session.events);
    const chatsBefore = JSON.stringify(session.threads);
    await snapshot('heatgrid');
    const openingHeat = () =>
      Array.from(document.querySelectorAll('.grid .tile'))
        .slice(0, 9)
        .filter((tile) => tile.dataset.do.startsWith('heat:'));
    check(
      openingHeat().length === 3 &&
        openingHeat().every((tile) => getComputedStyle(tile, '::before').boxShadow !== 'none'),
      'three glowing clips'
    );
    session.filters = { position: ['Top'] };
    home();
    await snapshot('heat-filtered');
    check(
      openingHeat().length === 3 && heatIds().every((id) => person(id).position === 'Top'),
      'Top filter keeps three real clips'
    );
    session.filters = { photos: true };
    home();
    actions.try(['heat']);
    const ids = new Set();
    for (let i = 0; i < 5; i++) {
      await until(() => document.querySelector('video')?.currentTime > 0, 'clip ' + route.id);
      const v = document.querySelector('video');
      check(v.duration >= 7.8 && v.duration <= 8.5, '8 second clip ' + v.duration);
      ids.add(route.id);
      moveReel(1);
    }
    check(ids.size === 5, 'five different clips');
    moveReel(-1);
    check(route.id === Array.from(ids).at(-1), 'swipe back');
    home();
    document.querySelector('[data-do="heat:finn"]').click();
    await until(
      () => route.id === 'finn' && findElement('video')?.currentTime > 0.5,
      'Heat grid launches the chosen clip'
    );
    await snapshot('heat-watch');
    check(
      findElement('video').muted &&
        findElement('.caption').textContent.includes(session.reels.finn.text),
      'Heat begins muted with the matching caption'
    );
    check(
      JSON.stringify(session.events) === eventsBefore && JSON.stringify(session.threads) === chatsBefore,
      'swiping alone creates no contact event'
    );
    findElement('.videoHit').click();
    check(findElement('video').paused, 'Heat pauses in place');
    findElement('[data-do=mute]').click();
    check(!findElement('video').muted, 'Heat sound toggles');
    findElement('[data-do=mute]').click();
    const heatCount = thread('finn').items.length;
    findElement('[data-do="replyHeat:finn"]').click();
    check(
      route.id === 'finn' &&
        route.page === 'chat' &&
        findElement('.replyCard')?.textContent.includes('Heat') &&
        thread('finn').items.length === heatCount,
      'opening a Heat reply does not send'
    );
    actions.clearReply();
    check(!route.replyHeat && !route.replyPhoto, 'Heat preview is removable');
    actions.back();
    findElement('[data-do="replyHeat:finn"]').click();
    sendMessage('Was that smile for the camera or for me?');
    await until(() => thread('finn').items.length === heatCount + 2, 'Heat follow-up received');
    check(
      thread('finn').items.at(-2).replyPhoto === session.reels.finn.poster &&
        thread('finn').items.at(-2).heat &&
        /camera.*all afternoon/i.test(thread('finn').items.at(-1).text),
      'Heat reply carries the original clip and correct answer'
    );
    await snapshot('heat-chat');
    home('inbox');
    check(
      threads()[0] === 'finn' && !!findElement('.thread [data-do="chat:finn"]'),
      'Heat chat moves to the top of Inbox'
    );
  }

  async function rightNowMap() {
    home();
    actions.experiments();
    actions.baseline();
    pop();
    home('now');
    await until(
      () =>
        document.querySelectorAll('.mapPerson img').length === 52 &&
        Array.from(document.querySelectorAll('.mapPerson img')).every((el) => el.naturalWidth > 0),
      'all map portraits'
    );
    await snapshot('rightnow');
    check(!!document.querySelector('.worldMap canvas'), 'map canvas');
    actions.mapMode(['list']);
    check(route.list, 'Right Now switches to list');
    await snapshot('rightnow-list');
    actions.mapMode(['map']);
    const beforeJoin = settings().free;
    actions.joinNow();
    check(currentPost() && settings().free === beforeJoin - 1, 'Right Now activates before editing');
    await until(() => modal?.kind === 'now', 'Right Now editor opens after activation');
    clearToast();
    await snapshot('rightnow-edit');
    actions.hosting();
    actions.saveNow();
    check(session.now.me.hosting, 'Right Now hosting saved to local session');
    actions.joinNow();
    actions.activeNow();
    check(
      !currentPost() && settings().free === beforeJoin - 1,
      'Right Now visibility can be paused without using another credit'
    );
    pop();
  }

  async function profileDetails() {
    home();
    go('profile', { id: 'finn' });
    await until(
      () => document.querySelector('.slide img[data-original]')?.naturalHeight > 900,
      'full-resolution profile'
    );
    await snapshot('profile');
    pageImage(1);
    await wait(400);
    check(route.pic === 1, 'profile next image');
    check(document.querySelectorAll('.quickMeasures .pipe').length === 2, 'three summary measurements');
    document.querySelector('.profileDetails').scrollIntoView({ block: 'start' });
    await snapshot('details');
    document.querySelector('main').scrollTop = document.querySelector('main').scrollHeight;
    await snapshot('insights');
  }

  async function incomingActivity() {
    resetDemo();
    home();
    session.live = { last: 'tap', recent: [], lines: [] };
    const arrival = deliverActivity();
    const notice = () => document.querySelector('#activityNotice button');
    check(
      arrival.kind === 'message' && threads()[0] === arrival.id && thread(arrival.id).unread === 1,
      'new message at top of Inbox'
    );
    check(
      notice()?.textContent.includes(thread(arrival.id).items[0].text),
      'arrival preview and thread agree'
    );
    await snapshot('incoming');
    notice().click();
    check(
      route.page === 'chat' && route.id === arrival.id && !thread(arrival.id).unread,
      'message banner opens and reads the correct chat'
    );
    sendMessage('hey');
    await until(() => thread(arrival.id).items.length === 3, 'arrival gets a reply');
    check(
      thread(arrival.id).items.at(-1).text === arrivals[thread(arrival.id).items[0].line][1],
      'first reply remembers the opener'
    );
    home();
    const incomingTap = deliverActivity();
    check(incomingTap.kind === 'tap' && session.badges.includes('taps'), 'new Tap is badged');
    await snapshot('incoming-tap');
    notice().click();
    const tapBack = document.querySelector('.taprow .tapback');
    check(
      route.page === 'taps' &&
        tapBack?.dataset.do === 'tap:' + incomingTap.id &&
        !session.badges.includes('taps'),
      'Tap banner opens newest arrival'
    );
    tapBack.click();
    check(tapped(incomingTap.id), 'Tap back recorded for sender');
    openChat(arrival.id);
    const composerDraft = document.querySelector('#draft');
    composerDraft.value = 'halfway through';
    composerDraft.dispatchEvent(new Event('input', { bubbles: true }));
    deliverActivity();
    check(
      !notice() &&
        composerDraft === document.querySelector('#draft') &&
        route.draft === composerDraft.value,
      'activity preserves drafts'
    );
    home('taps');
    info('Test', 'A sheet stays open');
    const keptSheet = findElement('.sheet');
    const behindSheet = deliverActivity();
    check(keptSheet && !notice() && keptSheet === findElement('.sheet'), 'Tap preserves an open sheet');
    pop();
    await until(
      () => document.querySelector('.taprow .tapback')?.dataset.do === 'tap:' + behindSheet.id,
      'list refreshes after sheet closes'
    );
    go('lab');
    document.querySelector('[data-do="switch:liveActivity"]').click();
    check(
      !settings().liveActivity && !deliverActivity() && settings().autoReply,
      'activity switch is independent of replies'
    );
  }
})();

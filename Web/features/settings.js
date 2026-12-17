'use strict';
function onDemand(action, ic, name, label, color, extra = '') {
  return button(action, icon(ic, 20, color) + '<b>' + name + '</b><span>' + label + '</span>' + extra, {
    className: 'demand',
  });
}
pages.me = () =>
  `<div class="myTitle"><h1>My Profile</h1><div>${iconButton('health', 'healthShield', 'Health Center', { size: 23 })}${iconButton('safety', 'checkedShield', 'Safety and Privacy Center', { size: 23 })}${iconButton('settings', 'gear', 'Settings', { size: 21 })}</div></div>` +
  main(
    `<div class="myCard">${button('profile:me', avatar(me(), 80), { label: 'Preview profile' })}${button('edit', escapeText(me().name) + icon('edit', 15), { className: 'nameEdit', label: 'Edit profile' })}</div>
 <div class="segment">${button('mode:online', dot + ' Online', { className: !settings().incognito ? 'on' : '' })}${button('mode:incognito', icon('ghost', 16) + ' Incognito', { className: settings().incognito ? 'on' : '' })}</div>` +
      section(
        'My subscriptions',
        button(
          'subscription',
          '<b>∞ UNLIMITED</b><small>' +
            (settings().edge ? 'Edge preview active' : 'Subscribed Until Dec 31, 2026') +
            '</small>' +
            arrow(),
          { className: 'membership' }
        )
      ) +
      section(
        'On demand',
        onDemand(
          'boost',
          'bolt',
          'Boost',
          session.boostUntil > Date.now() ? 'Active' : 'Get Noticed',
          'green'
        ) +
          onDemand(
            'joinNow',
            'drops',
            'Right Now',
            'Meet Up',
            'purple',
            '<em>' + (timerLeft() ? timerLeft() + 'm left' : settings().free + ' FREE') + '</em>'
          ) +
          onDemand('location', 'pin', 'Roam', 'Chat Globally', 'bluePin')
      ) +
      section(
        'Subscriptions',
        button(
          settings().edge ? 'lab' : 'edge:discover',
          `<h2>Edge</h2><b>More Action, Less Effort</b><p>✓ Faster Discovery<br>✓ Clear Signal<br>✓ Smarter moves</p><span>${settings().edge ? 'Manage' : 'Upgrade'} →</span>`,
          { className: 'edgeCard' }
        )
      ) +
      section('Health', row('health', icon('heart', 19) + ' Free HIV Home Test')) +
      `<div class="links">${row('edit', icon('edit', 20) + ' Edit Profile') + row('album:me', icon('photo', 20) + ' My Albums') + row('info:Grindr Presents', icon('play', 18) + ' Grindr Presents') + row('health', icon('heart', 18) + ' Free HIV Home Test') + row('lab', icon('sliders', 20) + ' Demo controls')}</div>`,
    'mine'
  );
const menuEntries = (names) => names.map((t) => row('info:' + t, t)).join('');
const plainPage = (t, body, cls = '') =>
  bar(t, '', button('back', icon('back', 20) + ' Back', { className: 'textBack' })) +
  main(body, 'options ' + cls);
pages.settings = () =>
  plainPage(
    'Settings',
    section(
      'Account',
      row('subscription', 'Unlimited Membership') +
        row('account:Email', 'Email', 'theo@example.invalid') +
        row('account:Password', 'Password') +
        row('info:Restore Purchase', 'Restore Purchase', '', '', '')
    ) +
      section(
        'Notifications',
        row(
          'info:Push Notification Settings',
          'Push Notification Settings',
          '<span class="coral">Off</span>',
          '<span class="coral">Push Notifications are off. Turn on to receive the latest.</span>',
          ''
        ) +
          row(
            'choice:sound',
            'Notification Sound',
            '<span class="gold">' + settings().sound + '</span>',
            'Keep the original or choose a discreet option. Changes both Push and In-App notification sounds.',
            ''
          ) +
          row('notify', 'Manage Notifications')
      ) +
      section(
        'Sound & Haptics',
        toggle(
          'effects',
          'In-App Sound Effects',
          'Controls in-app sounds. Does not affect notification sound settings.'
        ) +
          toggle(
            'vibrations',
            'In-App Vibrations',
            'Controls in-app haptics. Does not affect notification vibration settings.'
          )
      ) +
      (experimentOn('later')
        ? section('Later', row('laterSettings', 'My availability', 'Private'))
        : '') +
      section('Chat', toggle('mark', 'Mark Recently Chatted') + row('info:Clear Cache', 'Clear Cache')) +
      section('Media', toggle('carousel', 'Show album previews in Inbox')) +
      section(
        'Security and Privacy',
        row('privacy', 'Privacy Settings') +
          row('safety', 'Safety & Privacy Center') +
          row('icon', 'Discreet App Icon') +
          row('pin', 'PIN') +
          row('blocks', 'Hides and Blocks') +
          row('consent', 'Consent Preference Center') +
          row('info:Download My Data', 'Download My Data')
      ) +
      section(
        'Location',
        row('location:home', 'Home', escapeText(settings().home)) +
          row('choice:visit', 'Visiting Status', settings().visit)
      ) +
      section(
        'Display Preferences',
        toggle('incognito', 'Go Incognito') +
          row('choice:units', 'Unit System', settings().units) +
          toggle('awake', 'Keep Phone Awake') +
          row('info:Nudity in Right Now Content', 'Nudity in Right Now Content')
      ) +
      section('Follow Us', menuEntries(['Instagram', 'Facebook', 'X', 'YouTube', 'LinkedIn'])) +
      section(
        'About',
        menuEntries([
          'Feature Requests',
          'Support',
          'Community Guidelines',
          'Careers',
          'Terms of Service',
          'Privacy Policy',
          'Consumer Health Data Privacy Policy',
          'Your Privacy Choices',
          'Advertise on Grindr',
          'Patents',
        ])
      ) +
      bottom(
        actionButton('info:Log Out', 'Log Out', 'secondary') +
          '<p class="help center">26.28.0 · Offline demo</p>' +
          actionButton('info:Delete Profile', 'Delete Profile', 'danger')
      )
  );
pages.notify = () =>
  plainPage(
    'Manage Notifications',
    section(
      'Timely',
      toggle('favNotify', 'Favorites Online') +
        toggle('picNotify', 'Pic Recipient Online') +
        toggle('tapNotify', 'Received Taps') +
        toggle('returnNotify', 'Tapped Online') +
        toggle('viewsNotify', 'Views')
    ) +
      section(
        'Adaptive',
        toggle('suggestNotify', 'Recommendations') + toggle('reminderNotify', 'Unread Chat Reminder')
      )
  );
pages.privacy = () =>
  plainPage(
    'Privacy Settings',
    section(
      'Show me',
      toggle('explore', 'Show Me in Explore Searches') +
        toggle('distance', 'Show My Distance') +
        toggle('viewed', 'Show Me In Viewed Me List') +
        toggle('forYou', 'Show Me in For You')
    ) +
      section(
        'Sensitive data',
        toggle(
          'personalize',
          'Personalize gAI™ Features',
          'Use profile details, messages and activity for personalized recommendations, summaries and insights.'
        ) +
          toggle(
            'contribute',
            'Contribute to Smarter gAI™',
            'Help improve gAI features. This offline demo never shares data.'
          )
      ) +
      section('Profile insights', row('insights', 'Insights from your activity')) +
      '<p class="help">All examples are fictional. Personalization and contribution are separate choices.</p>'
  );
pages.choice = () =>
  plainPage(
    labels[route.key],
    options[route.key]
      .map((t, i) =>
        row('choose:' + i, t, '', '', settings()[route.key] === t ? icon('check', 21, 'gold') : '')
      )
      .join('')
  );
pages.blocks = () =>
  plainPage(
    'Hides and Blocks',
    ['hidden', 'blocked']
      .map(
        (k) =>
          section(
            k,
            session.people
              .filter((p) => p.restriction === k)
              .map((p) =>
                row(
                  'restore:' + p.id,
                  escapeText(p.name || 'Unnamed profile'),
                  k === 'hidden' ? 'Unhide' : 'Unblock'
                )
              )
              .join('') || '<p class="help">No profiles</p>'
          ) +
          button('restoreAll:' + k, k === 'hidden' ? 'Unhide All' : 'Unblock All', {
            className: 'gold reset',
          })
      )
      .join('')
  );
pages.lab = () =>
  plainPage(
    'Demo controls',
    section(
      'Offline playground',
      row('tab:browse', 'Browse', available().length + ' nearby profiles') +
        row('experiments', 'Experiments', experimentCount() + ' on') +
        row('location', 'Explore', escapeText(settings().location)) +
        row('edit', 'Edit fictional profile', escapeText(me().name)) +
        row('privacy', 'Privacy Settings') +
        row('blocks', 'Hides and Blocks')
    ) +
      section(
        'Preview',
        toggle(
          'liveActivity',
          'Incoming activity',
          'A simulated message or Tap every 30–60 seconds while the demo is open.'
        ) +
          toggle(
            'autoReply',
            'Simulated replies',
            'Fictional people remember the conversation and your plans. Replies stay on this device.'
          ) +
          row(
            'choice:laterResponse',
            'Later replies',
            escapeText(settings().laterResponse),
            'Choose how fictional contacts respond to invitations.'
          ) +
          toggle(
            'demoMatch',
            'Always match in Same Page',
            'In this demo, the other person picks at least one of your choices. Turn off to use their scripted answers.'
          ) +
          toggle('edge', 'Edge access', 'Preview the full Reconnect list locally.')
      ) +
      bottom(actionButton('reset', 'Reset demo data', 'secondary')) +
      '<p class="help">All profiles, posts, messages, purchases and locations stay in this offline demo. Reset restores the original 200 fictional profiles.</p>'
  );
pages.insights = () =>
  plainPage(
    'Insights',
    settings().personalize
      ? Object.entries(session.insights)
          .map(([key, value], i) =>
            section(
              key,
              `<div class="insight"><b>${value}</b>${i < 3 ? '<div class="bars">' + [22, 41, 76, 93, 68, 40].map((n) => '<i style="height:' + n + '%"></i>').join('') + '</div>' : ''}${button('forget:' + i, 'Remove', { className: 'gold' })}</div>`
            )
          )
          .join('') || noResults('No insights yet', '')
      : noResults('Personalization is off', 'privacy', 'Privacy Settings')
  );
pages.subscription = () =>
  plainPage(
    'My Subscription',
    section(
      'Current plan',
      row('info:Manage Subscription', 'Unlimited', 'Manage') +
        row(
          settings().edge ? 'lab' : 'edge:discover',
          'Edge',
          settings().edge ? 'Preview active' : 'Upgrade'
        )
    )
  );
pages.account = () =>
  plainPage(
    route.title,
    section(
      'Preview only',
      (route.title === 'Email'
        ? ['New email', 'Current password']
        : ['Old password', 'New password', 'Confirm password']
      )
        .map((t) => `<div class="row gray">${t}</div>`)
        .join('')
    ) +
      bottom('<button class="cta" disabled>Change ' + route.title + '</button>') +
      '<p class="help">Credentials are disabled in this offline prototype.</p>'
  );
pages.pin = () => plainPage('PIN', toggle('pin', 'Enable PIN', 'Preview only. No PIN is stored.'));
pages.safety = () =>
  plainPage(
    'Safety & Privacy Center',
    `<div class="safetyHero">${icon('shield', 67)}<h1>Safety & Privacy Center</h1></div>` +
      tabsLocal() +
      section(
        'Guides',
        menuEntries(
          route.private
            ? ['Your Privacy & AI', 'Protect your identity', 'Location privacy']
            : ['Meeting up', 'Reporting a profile', 'Staying safe online']
        )
      ) +
      row('privacy', 'Privacy Settings')
  );
function tabsLocal() {
  return `<div class="tabs">${button('safeTab:0', 'Safety', { className: route.private ? '' : 'active' })}${button('safeTab:1', 'Privacy', { className: route.private ? 'active' : '' })}</div>`;
}
pages.health = () =>
  plainPage(
    'Health Center',
    section('Health', menuEntries(['Free HIV Home Test', 'Testing Resources', 'Sexual Health'])) +
      row('edit', 'Edit Profile')
  );
pages.icon = () =>
  plainPage(
    'Discreet App Icon',
    `<div class="iconPreview">${iconChoice(route.preview || settings().icon, 80)}</div><div class="icons">${['Grindr', 'Chat', 'Camera', 'Settings'].map((t) => button('previewIcon:' + t, iconChoice(t, 40) + '<small>' + t + '</small>', { className: (route.preview || settings().icon) === t ? 'gold' : '' })).join('')}</div>` +
      bottom(actionButton('setIcon', 'Update')) +
      '<p class="help">Preview only. Your device icon stays the same.</p>'
  );
function iconChoice(t, n) {
  return t === 'Grindr'
    ? '<img src="media/mask.svg" width="' + n + '" alt="Grindr">'
    : icon({ Chat: 'message', Camera: 'camera', Settings: 'gear' }[t], n);
}

Object.assign(actions, {
  switch: ([k]) => {
    settings()[k] = !settings()[k];
    if (k === 'liveActivity') scheduleActivity();
    if (k === 'autoReply' && !settings().autoReply)
      for (const t of Object.values(session.threads)) {
        delete t.replyDue;
        delete t.pendingStart;
      }
    commit();
  },
  mode: ([mode]) => {
    settings().incognito = mode === 'incognito';
    commit();
  },
  choice: ([key]) => go('choice', { key }),
  choose: ([i]) => {
    settings()[route.key] = options[route.key][i];
    save();
    backOut();
  },
  safeTab: ([n]) => {
    route.private = !!+n;
    render();
  },
  account: ([title]) => go('account', { title }),
  previewIcon: ([name]) => {
    route.preview = name;
    render();
  },
  setIcon: () => {
    settings().icon = route.preview || settings().icon;
    commit();
    toast('Preview updated');
  },
  consent: () =>
    menu('Consent Preference Center', [
      ['privacy', 'Settings'],
      ['close', 'Maybe Later'],
    ]),
  forget: ([index]) => {
    delete session.insights[Object.keys(session.insights)[index]];
    commit();
  },
  reset: () =>
    ask(
      'Reset demo?',
      'Restore the fictional cast and remove changes you made in this demo.',
      'Reset',
      'resetConfirmed'
    ),
  resetConfirmed: () => {
    resetDemo();
    scheduleActivity();
    home();
    toast('Demo reset');
  },
});

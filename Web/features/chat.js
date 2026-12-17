'use strict';
function finishReply(id) {
  const t = session.threads[id];
  if (!t?.replyDue || !canChat(id)) return;
  if (t.replyDue > Date.now()) {
    setTimeout(() => finishReply(id), t.replyDue - Date.now() + 20);
    return;
  }
  delete t.replyDue;
  const inChat = route.page === 'chat' && route.id === id;
  const answer = settings().autoReply === false ? null : demoReply(id, t);
  delete t.pendingStart;
  if (answer) {
    if (!inChat) t.unread = (t.unread || 0) + 1;
    t.turn = (t.turn || 0) + 1;
    appendMessage(id, id, answer);
  } else save();
  refreshAfterActivity(inChat || ['inbox', 'reconnect'].includes(route.page));
}
// Edits keep the action that started a draft. Clearing the field, choosing a
// different phrase or sending it removes that context. Attachments send separately.
function rememberDraft() {
  if (route.page !== 'chat' || !canChat(route.id)) return;
  const drafts = (session.drafts ??= {});
  if (!route.draft?.trim()) {
    delete route.suggestion;
    delete drafts[route.id];
  } else drafts[route.id] = { draft: route.draft, suggestion: route.suggestion };
}
function sendMessage(text, extra = {}) {
  const id = route.id;
  if (!text.trim() || !canChat(id)) return;
  const composed = !extra.image && !extra.gif && !extra.location && !extra.agent;
  if (composed) {
    if (route.suggestion) {
      const action = route.suggestion.extra;
      if (action.source === 'spot') {
        const trip = activeTrip(id);
        if (!trip || trip.code !== action.tripCode || trip.places !== 'shown') {
          delete route.suggestion;
          rememberDraft();
          return toast('Trip changed. Review the draft before sending.');
        }
        trip.places = 'sent';
      }
      if (action.source === 'same') {
        if (!currentIntentions(id).some((i) => i.key === action.choice)) {
          delete route.suggestion;
          rememberDraft();
          return toast('Your shared choice expired. Review the draft.');
        }
      }
      // The scripted Same Page answer only fits the exact suggestion.
      // A rewritten question goes through the ordinary reply rules.
      if (action.source !== 'same' || text.trim() === route.suggestion.text)
        Object.assign(extra, action);
    }
    if (route.replyPhoto) {
      extra.replyPhoto = route.replyPhoto;
      if (route.replyHeat) extra.heat = true;
      delete route.replyHeat;
      delete route.replyPhoto;
    }
    route.draft = '';
    rememberDraft();
  }
  queueOutgoingMessage(id, text, extra);
  render();
}

// Inline introductions and full chats share the same thread and delayed reply.
function queueOutgoingMessage(id, text, extra = {}) {
  const t = thread(id);
  const waiting = Boolean(t.replyDue);
  // Respect a stop immediately, even while another message is queued or replies are off.
  if (requestsStop(text)) stopContact(id, t);
  else if (settings().autoReply !== false) {
    if (!waiting) t.pendingStart = t.items.length;
    t.replyDue = Date.now() + DEMO_GUIDE.delay;
  }
  appendMessage(id, 'me', text.trim(), extra);
  if (!waiting && t.replyDue) setTimeout(() => finishReply(id), DEMO_GUIDE.delay + 50);
}
function setChatDraft(text, extra) {
  if (route.draft?.trim() && route.draft !== route.suggestion?.text)
    return toast('Finish your current draft first');
  route.draft = text;
  route.suggestion = { text, extra };
  rememberDraft();
  render();
  findElement('#draft')?.focus();
}
function openChat(id, replyPhoto, replyHeat = false) {
  if (!canChat(id)) return;
  const conversation = session.threads[id];
  if (conversation?.unread) {
    conversation.unread = 0;
    save();
  }
  go('chat', { id, ...session.drafts?.[id], replyPhoto, replyHeat });
}

function chatMessage(m, i, items) {
  const mine = m.from === 'me',
    last = items[i + 1]?.from !== m.from;
  return `<div class="message ${mine ? 'sent' : 'got'}">
  ${m.agent ? '<small class="trialLabel">' + icon('edgeStar', 12) + ' gAI · On your behalf</small>' : ''}
  ${button((m.location ? 'viewPin:' : m.image ? 'showAttachment:' : 'bubble:') + i, (m.replyPhoto ? quotedPhoto(m) : '') + (m.image ? '<span class="attached">' + (m.image.endsWith('.mp4') ? image(videoPoster(m.image)) + icon('play', 29) : image(m.image)) + '</span>' : '') + (m.location ? locationCard(m.location) : m.gif ? gifContent(m.gif) : escapeText(m.text)) + (m.liked ? '<i>❤️</i>' : ''), { className: 'bubble' + (m.location || m.gif ? ' richBubble' : '') })}
  ${m.location ? '<small>Check out our ' + button('safety', 'Grindr Safety Guide', { className: 'gold' }) + '  ' + escapeText(m.time) + '</small>' : last ? '<small>' + (mine && i === items.length - 1 ? 'Delivered ' : !mine && i === 0 ? 'Double Tap to Like ' : '') + escapeText(m.time) + '</small>' : ''}</div>`;
}
// Preserve the intervals between authored lines while anchoring each sample to
// the same clock used in Inbox. Keep authored messages distinct from new sends.
function conversationTimeline(t) {
  const minute = (m) => {
    const [h, n] = (m.time || '00:00').split(':').map(Number);
    return 60 * h + n;
  };
  const end = t.items.findLast((m) => !m.at);
  const offset = end ? seededAt(t) - minute(end) * 60000 : 0;
  const today = dateKey(new Date());
  let previousDay;
  return t.items
    .map((m, i) => {
      const at = m.at || offset + minute(m) * 60000;
      const day = dateKey(new Date(at));
      const label = day === today ? 'Today' : prettyDate(day);
      const separator = day === previousDay ? '' : `<div class="date">${label}</div>`;
      previousDay = day;
      return (
        separator +
        chatMessage({ ...m, time: clock(at) }, i, t.items) +
        (m.invite ? pairInviteBubble(m, route.id) : '')
      );
    })
    .join('');
}
pages.chat = () => {
  const id = route.id,
    t = session.threads[id] || { items: [] },
    p = person(id);
  return (
    `<header class="chatHead">${back()}${button('profile:' + id, avatar(p, 32, false), { label: p.name || 'View profile' })}${'<div class="chatTitle">' + handle(p) + '<small>' + escapeText((experimentOn('trip') && t.items.findLast((m) => m.trip && m.trip.day >= shiftDate(0))?.trip.city) || profileDistance(p)) + '</small></div>'}${iconButton('chatMenu', 'more', 'Conversation options', { size: 22 })}</header>` +
    trialChatActions(id) +
    main(
      (t.items.length
        ? conversationTimeline(t)
        : `<div class="startChat">${avatar(p, 92)}<h2>${escapeText([p.name, p.age].filter(Boolean).join(', '))}</h2><p>${escapeText(p.bio)}</p></div>`) +
        sameResult(id) +
        tripPrompt(id) +
        (t.replyDue ? '<div class="typing">•••</div>' : ''),
      'messages'
    ) +
    (route.draft ? '' : chatSuggestion(id)) +
    samePageShortcut(id) +
    `<footer class="composer">${route.replyPhoto ? replyCard(route.replyPhoto) : ''}<div class="say"><input id="draft" placeholder="Say something..." aria-label="Message" maxlength="1000" autocomplete="off" value="${escapeText(route.draft || '')}">${iconButton('info:Microphone', 'mic', 'Microphone preview', { size: 19, className: 'microphone' })}${iconButton('send', 'up', 'Send', { size: 20, className: 'send' })}</div>
  <div class="tools">${iconButton('attach', 'camera', 'Share photo', { size: 20 })}${iconButton('gifs', 'smile', 'Search GIPHY', { size: 18 })}${iconButton('shareLocation', 'locate', 'Location', { size: 18 })}${iconButton('saved', 'quotes', 'Saved phrases', { size: 20 })}</div></footer>`
  );
};

Object.assign(actions, {
  chat: ([id]) => openChat(id),
  send: () => sendMessage(findElement('#draft').value),

  saved: () =>
    menu(
      'Saved phrases',
      session.saved.map((t, i) => ['phrase:' + i, escapeText(t)])
    ),
  phrase: ([i]) => {
    delete route.suggestion;
    route.draft = session.saved[i];
    rememberDraft();
    render();
    findElement('#draft').focus();
  },
  chatMenu: () =>
    menu('Chat options', [
      ['profile:' + route.id, 'View profile'],
      ['star:' + route.id, person(route.id)?.star ? 'Remove from Favorites' : 'Add to Favorites'],
      ['manage:' + route.id, 'Hide, block or report'],
    ]),
  bubble: ([i]) => {
    if (route.last === i && Date.now() - route.lastTouch < 420) {
      const m = thread(route.id).items[i];
      m.liked = !m.liked;
      save();
      const bubble = document.querySelectorAll('.message .bubble')[i];
      if (bubble) {
        if (m.liked) bubble.insertAdjacentHTML('beforeend', '<i>❤️</i>');
        else bubble.querySelector(':scope > i:last-child')?.remove();
      }
    }
    route.last = i;
    route.lastTouch = Date.now();
  },
});

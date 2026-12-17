'use strict';
const editField = (k) =>
  row('editField:' + k, editLabels[k], escapeText(formatField(k, me()[k]) || 'Add'));
const editToggle = (k, label) => row('visibility:' + k, label, '', '', switchIndicator(me()[k]));
pages.edit = () =>
  bar('Edit Profile', button('profile:me', 'Preview', { className: 'gold' })) +
  main(
    `<div class="collage">${[0, 1, 2, 3, 4].map((i) => button('editPhoto:' + i, me().photos[i] ? image(me().photos[i]) : icon('plus', 22), { label: 'Photo ' + (i + 1) })).join('')}</div>` +
      editField('name') +
      editField('bio') +
      editField('tags') +
      section(
        'Stats',
        editToggle('showAge', 'Show Age') +
          ['age', 'height', 'weight', 'body'].map(editField).join('') +
          editToggle('showPosition', 'Show Position') +
          ['position', 'ethnicity', 'relationship'].map(editField).join('')
      ) +
      section(
        'Trips',
        experimentOn('trip')
          ? row('trip', me().itinerary ? 'Edit trip' : 'Add a Trip', escapeText(me().trip || 'Add'))
          : editField('trip')
      ) +
      section(
        'Preferences',
        editToggle('showTribes', 'Show My Tribes') +
          ['tribes', 'into', 'looking', 'meet', 'chatPrefs', 'nsfw'].map(editField).join('')
      ) +
      section('Identity', editField('gender') + editField('pronouns')) +
      section(
        'Health',
        ['hiv', 'tested', 'reminders', 'health', 'vaccines'].map(editField).join('') +
          row('health', 'Health Center')
      ) +
      section('Social Links', ['instagram', 'x', 'facebook', 'spotify'].map(editField).join('')),
    'editList'
  );
dialogs.stat = () => {
  const k = modal.key;
  return `<aside class="sheet statPicker"><div><strong>${editLabels[k]}</strong>${button('saveField', 'Done')}</div><div class="wheels">${wheel(k, modal.items, modal.values[0], 0)}</div></aside>`;
};
dialogs.multi = () => {
  const { key: k, values: v } = modal,
    items = options[k],
    max = multiple[k],
    count = v.length + '/' + max;
  let body;
  if (k === 'tags' || k === 'gender' || k === 'pronouns') {
    const chips = (arr) =>
      arr
        .map((t) =>
          button('multi:' + items.indexOf(t), escapeText(t) + (v.includes(t) ? ' ×' : ''), {
            className: 'chip ' + (v.includes(t) ? 'selected' : ''),
          })
        )
        .join('');
    body =
      `<div class="picked wrap">${chips(v)}</div>` +
      (k !== 'pronouns'
        ? '<div class="search"><input id="search" placeholder="Type here" aria-label="Search choices"></div>'
        : '') +
      '<div class="searchHits wrap choices"></div><div class="choiceLists">' +
      (k === 'tags'
        ? Object.entries(tagGroups)
            .map(([title, ts], i) => {
              const tags = ts.split(','),
                open = modal.expanded?.includes(i);
              return section(
                title,
                `<div class="wrap choices">${chips(tags.slice(0, open ? undefined : 7))}${!open ? button('expand:' + i, 'See ' + (tags.length - 7) + ' More', { className: 'gold' }) : ''}</div>`
              );
            })
            .join('') + row('info:Suggest a Tag', 'Suggest a Tag')
        : `<div class="wrap choices">${chips(items)}</div>`) +
      '</div>';
  } else
    body = items
      .map((t, i) =>
        row(
          'multi:' + i,
          t,
          '',
          '',
          max === 3 ? choose(v.includes(t)) : v.includes(t) ? icon('check', 20, 'gold') : ''
        )
      )
      .join('');
  return sheet(
    editLabels[k] + (max === 3 ? '  ' + count : ''),
    body,
    actionButton('saveField', 'Done' + (k === 'tags' ? ' (' + count + ')' : '')),
    close(),
    '',
    'tall'
  );
};
dialogs.text = () => {
  const { key, title, value, max = 100, placeholder = '' } = modal,
    tag = max > 150 ? 'textarea' : 'input';
  return sheet(
    title,
    `<div class="textBox"><${tag} id="field" maxlength="${max}" aria-label="${escapeText(title)}" placeholder="${escapeText(placeholder)}" ${key === 'age' ? 'inputmode="numeric"' : ''} ${tag === 'input' ? 'value="' + escapeText(value) + '"' : ''}>${tag === 'textarea' ? escapeText(value) + '</textarea>' : ''}<small id="count">${String(value || '').length}/${max}</small></div>`,
    actionButton('saveText', 'Done')
  );
};

function openField(k) {
  const v = me()[k];
  if (k === 'health' && !route.disclosed) {
    ask(
      'Sharing sexual health information',
      'Only use fictional examples. These details appear on the demo profile.',
      'Continue',
      'healthContinue'
    );
    return;
  }
  if (multiple[k]) return show('multi', { key: k, values: clone(v || []) });
  if (options[k] || ['weight', 'height'].includes(k)) {
    const items =
      options[k] ||
      (k === 'weight' && settings().units !== 'Metric'
        ? range(90, 395, 5).map((lb) => Math.round((lb / 2.205) * 100) / 100)
        : range(...numeric[k]));
    const current =
      typeof v === 'number' ? items.reduce((a, x) => (Math.abs(x - v) < Math.abs(a - v) ? x : a)) : v;
    return show('stat', { key: k, items, values: [current] });
  }
  textEdit(k, editLabels[k], v, { bio: 255, name: 15, age: 2 }[k] || 60, {
    placeholder: k === 'trip' ? 'City or zip code' : '',
  });
}

Object.assign(actions, {
  editField: ([k]) => openField(k),
  visibility: ([k]) => {
    me()[k] = !me()[k];
    commit();
  },
  healthContinue: () => {
    route.disclosed = true;
    openField('health');
  },
  multi: ([i]) => {
    const { key, values } = modal;
    if (!flip(values, options[key][i], multiple[key])) {
      toast('Choose up to ' + multiple[key]);
      return;
    }
    drawModal();
  },
  expand: ([i]) => {
    (modal.expanded ??= []).push(+i);
    drawModal();
  },
  saveField: () => {
    me()[modal.key] = modal.kind === 'multi' ? modal.values : modal.values[0];
    commit();
  },
  saveText: () => {
    const { key, id } = modal,
      v = findElement('#field').value.trim();
    if (key === 'age' && (!/^\d+$/.test(v) || +v < 18 || +v > 99)) {
      toast('Enter an age from 18 to 99');
      return;
    }
    if (key === 'note') session.notes[id] = v;
    else me()[key] = key === 'age' ? Number(v) : v;
    commit();
  },
  editPhoto: ([i]) => {
    if (me().photos[i])
      menu('Profile photo', [
        ['primary:' + i, 'Make primary'],
        ['removePhoto:' + i, 'Remove photo'],
      ]);
    else
      menu(
        'Choose a photo',
        window.SEED.me.photos.map((_, i) => ['addPhoto:' + i, 'Theo · photo ' + (i + 1)])
      );
  },
  primary: ([i]) => {
    me().photos.unshift(...me().photos.splice(+i, 1));
    commit();
  },
  removePhoto: ([i]) => {
    if (me().photos.length <= 1) {
      toast('Keep one profile photo');
      return;
    }
    me().photos.splice(+i, 1);
    commit();
  },
  addPhoto: ([i]) => {
    const file = window.SEED.me.photos[i];
    if (!me().photos.includes(file)) me().photos.push(file);
    else toast('Already on profile');
    commit();
  },
});

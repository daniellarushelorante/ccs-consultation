(function () {
  var list = document.getElementById('faculty-list');
  if (!list) return;
  var dialog = document.getElementById('confirmed');

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text) n.textContent = text;
    return n;
  }

  function post(url, body) {
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, data: j }; }); });
  }

  function showSlots(card, day) {
    var area = card.querySelector('.js-slot-area');
    var id = card.dataset.faculty;
    area.replaceChildren(el('p', { class: 'slot-note' }, 'Loading times...'));

    fetch('/student/api/slots?faculty=' + encodeURIComponent(id) + '&day=' + encodeURIComponent(day))
      .then(function (r) { return r.json(); })
      .then(function (data) {
        area.replaceChildren();
        if (!data.slots || !data.slots.length) {
          area.appendChild(el('p', { class: 'slot-note' }, 'No open times on ' + day + ' in the next 4 weeks. Try another day.'));
          return;
        }
        area.appendChild(el('h4', {}, data.dateLabel + ' - pick a time'));
        var grid = el('div', { class: 'slots' });
        var selected = null;
        var confirm = el('div', { class: 'confirm-row' });
        var purposes = ['Capstone / Thesis', 'Grades', 'Academic advising', 'Project help', 'Other'];
        var purpose = 'Other';
        var pWrap = el('div', { class: 'purpose' });
        pWrap.appendChild(el('p', { class: 'slot-note' }, 'What do you need help with?'));
        var pChips = el('div', { class: 'chips small-chips' });
        purposes.forEach(function (name) {
          var c = el('button', { type: 'button', class: 'chip', 'aria-pressed': String(name === purpose) }, name);
          c.addEventListener('click', function () {
            pChips.querySelectorAll('.chip').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
            c.setAttribute('aria-pressed', 'true');
            purpose = name;
            updateSummary();
          });
          pChips.appendChild(c);
        });
        pWrap.appendChild(pChips);
        var topicWrap = el('div');
        var topicLabel = el('label', { for: 'topic-' + id }, 'What is it about? (optional)');
        var topic = el('input', { id: 'topic-' + id, maxlength: '120', placeholder: 'Capstone advising' });
        topicWrap.append(topicLabel, topic);
        var summary = el('p', { class: 'summary', 'aria-live': 'polite' }, 'Pick a time to see your booking summary.');
        function updateSummary() {
          if (!selected) return;
          var label = grid.querySelector('.chip[aria-pressed="true"]').textContent;
          summary.textContent = 'You are requesting ' + card.dataset.name + ' on ' + data.dateLabel + ' at ' + label + ', ' + card.dataset.room + ' (' + purpose + '). It is final only after the professor approves.';
        }
        var btn = el('button', { class: 'btn mark', type: 'button', disabled: 'disabled' }, 'Confirm booking');
        var msg = el('p', { class: 'hint', role: 'alert' });
        confirm.append(topicWrap, btn);

        data.slots.forEach(function (s) {
          var b = el('button', { type: 'button', class: 'chip', 'aria-pressed': 'false' }, s.label);
          b.addEventListener('click', function () {
            grid.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
            b.setAttribute('aria-pressed', 'true');
            selected = s.time;
            updateSummary();
            btn.disabled = false;
            msg.textContent = '';
          });
          grid.appendChild(b);
        });

        btn.addEventListener('click', function () {
          if (!selected) return;
          btn.disabled = true;
          post('/student/book', { facultyId: id, date: data.date, time: selected, topic: topic.value, purpose: purpose })
            .then(function (res) {
              if (res.ok) {
                if (dialog && dialog.showModal) dialog.showModal();
                else { alert('BOOKING CONFIRMED'); window.location = '/student/appointments'; }
              } else {
                msg.textContent = res.data.error || 'Could not book that slot.';
                btn.disabled = false;
                if (res.data.error && /no longer|just taken/.test(res.data.error)) showSlots(card, day);
              }
            })
            .catch(function () { msg.textContent = 'Network problem. Please try again.'; btn.disabled = false; });
        });

        area.append(grid, pWrap, summary, confirm, msg);
      })
      .catch(function () { area.replaceChildren(el('p', { class: 'slot-note' }, 'Could not load times. Please try again.')); });
  }

  // Live office status: refresh every 20 seconds while the tab is visible.
  function refreshStatus() {
    if (document.hidden) return;
    fetch('/student/api/status').then(function (r) { return r.json(); }).then(function (rows) {
      rows.forEach(function (row) {
        var node = list.querySelector('.js-status[data-faculty="' + row.id + '"]');
        if (!node || !row.status) return;
        var next = el('p', { class: 'fstatus js-status', 'data-faculty': String(row.id) });
        next.append(el('i', { class: 'dot ' + row.status.key }), el('b', {}, row.status.label));
        if (row.status.note) next.appendChild(el('span', {}, ' \u2013 ' + row.status.note));
        node.replaceWith(next);
      });
    }).catch(function () {});
  }
  setInterval(refreshStatus, 20000);

  list.addEventListener('click', function (e) {
    var view = e.target.closest('.js-view');
    var day = e.target.closest('.js-day');
    var notify = e.target.closest('.js-notify');

    if (view) {
      var card = view.closest('.fcard');
      var panel = card.querySelector('.schedule');
      var open = panel.hidden;
      panel.hidden = !open;
      view.setAttribute('aria-expanded', String(open));
      view.textContent = open ? 'Hide schedule' : 'View schedule';
    } else if (day) {
      var c = day.closest('.fcard');
      c.querySelectorAll('.js-day').forEach(function (d) { d.setAttribute('aria-pressed', 'false'); });
      day.setAttribute('aria-pressed', 'true');
      showSlots(c, day.dataset.day);
    } else if (notify) {
      post('/student/notify/' + notify.dataset.faculty).then(function (res) {
        if (res.ok) { notify.textContent = "We'll tell you"; notify.disabled = true; }
      });
    }
  });
})();

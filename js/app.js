/* Typer – UI, typing engine and progress storage. */
(function () {
  'use strict';

  const STORAGE_KEY = 'typer.v1';
  const $ = id => document.getElementById(id);

  const store = loadStore();
  let course = [];
  let flat = [];
  let keyMap = {};
  let shiftKeys = { left: null, right: null };
  let spaceKey = null;
  let keyEls = [];
  let handsSvg = null;
  let run = null;
  let ticker = null;

  function loadStore() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (data && data.progress) { return data; }
    } catch (e) { /* ignore corrupt or unavailable storage */ }
    return { layout: 'qwertz', progress: {}, hands: true };
  }

  function saveStore() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); } catch (e) { /* storage unavailable */ }
  }

  function progressFor(layoutId) {
    if (!store.progress[layoutId]) { store.progress[layoutId] = {}; }
    return store.progress[layoutId];
  }

  function starsFor(accuracy) {
    if (accuracy >= 96) { return 3; }
    if (accuracy >= 90) { return 2; }
    if (accuracy >= 80) { return 1; }
    return 0;
  }

  function starsHtml(n) {
    return '★'.repeat(n) + '<span class="off">' + '★'.repeat(3 - n) + '</span>';
  }

  function formatTime(ms) {
    const s = Math.floor(ms / 1000);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  /* ---------- Layout / course ---------- */

  function setLayout(layoutId) {
    if (!window.TYPER_LAYOUTS[layoutId]) { layoutId = 'qwertz'; }
    store.layout = layoutId;
    saveStore();
    course = window.TyperCourse.build(layoutId);
    flat = [];
    course.forEach(stage => stage.lessons.forEach(l => flat.push(l)));
    renderKeyboard();
    renderHome();
  }

  function renderKeyboard() {
    const layout = window.TYPER_LAYOUTS[store.layout];
    const kb = $('keyboard');
    kb.innerHTML = '';
    keyMap = {};
    keyEls = [];
    const sideLabels = [[null, '⌫'], ['Tab', null], ['Caps', '⏎'], ['Shift', 'Shift']];

    layout.rows.forEach((row, ri) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'kb-row';
      keyEls.push([]);
      const [leftLabel, rightLabel] = sideLabels[ri];
      if (leftLabel) {
        const el = wideKey(leftLabel, 46 + ri * 14);
        rowEl.appendChild(el);
        if (ri === 3) { shiftKeys.left = el; }
      }
      row.forEach((def, ki) => {
        const base = def[0];
        const isLetter = base.toLowerCase() !== base.toUpperCase() && def.length === 1;
        const shifted = def.length > 1 ? def[1] : (isLetter ? base.toUpperCase() : null);
        const finger = Number(layout.fingers[ri][ki]);
        const el = document.createElement('div');
        el.className = 'key f' + finger;
        if (ri === 2 && (ki === 3 || ki === 6)) { el.classList.add('home'); }
        el.innerHTML = isLetter
          ? '<span>' + escapeHtml(base.toUpperCase()) + '</span>'
          : '<span class="up">' + escapeHtml(shifted || '') + '</span><span>' + escapeHtml(base) + '</span>';
        rowEl.appendChild(el);
        keyEls[ri].push(el);
        if (!layout.deadKeys.includes(base)) { keyMap[base] = { el, shift: false, finger }; }
        if (shifted && !layout.deadKeys.includes(shifted)) { keyMap[shifted] = { el, shift: true, finger }; }
      });
      if (rightLabel) {
        const el = wideKey(rightLabel, 70);
        rowEl.appendChild(el);
        if (ri === 3) { shiftKeys.right = el; }
      }
      kb.appendChild(rowEl);
    });

    const spaceRow = document.createElement('div');
    spaceRow.className = 'kb-row';
    spaceKey = wideKey('', 300);
    spaceKey.classList.add('f8');
    spaceRow.appendChild(spaceKey);
    kb.appendChild(spaceRow);
    keyMap[' '] = { el: spaceKey, shift: false, finger: 8 };

    handsSvg = document.createElementNS(SVG_NS, 'svg');
    handsSvg.setAttribute('class', 'hands');
    kb.appendChild(handsSvg);
    kb.classList.toggle('with-hands', store.hands !== false);
  }

  /* ---------- Hand guide ---------- */

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function svgEl(name, attrs) {
    const el = document.createElementNS(SVG_NS, name);
    Object.keys(attrs).forEach(k => el.setAttribute(k, attrs[k]));
    return el;
  }

  /**
   * Draws both hands over the keyboard. Fingers rest on the home row;
   * the finger for the next key (and the pinky for Shift) reaches to its key.
   * `info` is the keyMap entry of the next char, or null for resting hands.
   */
  function drawHands(info) {
    if (!handsSvg) { return; }
    handsSvg.innerHTML = '';
    if (store.hands === false) { return; }
    const kb = $('keyboard');
    const origin = kb.getBoundingClientRect();
    if (origin.width === 0) { return; }
    handsSvg.setAttribute('viewBox', '0 0 ' + origin.width + ' ' + origin.height);

    const center = el => {
      const r = el.getBoundingClientRect();
      return { x: r.left - origin.left + r.width / 2, y: r.top - origin.top + r.height / 2 };
    };
    const home = keyEls[2];
    const u = home[0].getBoundingClientRect().width / 46; // scale factor relative to the default key size
    const homeIdx = [0, 1, 2, 3, 6, 7, 8, 9];
    const tips = homeIdx.map(i => center(home[i]));
    const active = new Set();

    if (info && info.finger < 8) {
      tips[info.finger] = center(info.el);
      active.add(info.finger);
      if (info.shift) {
        const pinky = info.finger < 4 ? 7 : 0;
        tips[pinky] = center(pinky === 0 ? shiftKeys.left : shiftKeys.right);
        active.add(pinky);
      }
    }

    const space = center(spaceKey);
    const palmY = space.y + 78 * u;
    const lengths = [0.86, 0.96, 1, 0.94]; // relative finger reach, pinky..index
    [0, 1].forEach(hand => {
      const fingers = hand === 0 ? [0, 1, 2, 3] : [7, 6, 5, 4]; // pinky..index
      const dir = hand === 0 ? 1 : -1; // direction from pinky towards thumb
      const restX = fingers.reduce((sum, f) => sum + center(home[homeIdx[f]]).x, 0) / 4;
      const palm = { x: restX + dir * 6 * u, y: palmY };
      const g = svgEl('g', { class: 'hand' });
      g.appendChild(svgEl('ellipse', { cx: palm.x, cy: palm.y, rx: 74 * u, ry: 44 * u, class: 'palm' }));

      fingers.forEach((f, i) => {
        const knuckle = { x: palm.x + dir * (-54 + i * 34) * u, y: palm.y - (26 + 10 * lengths[i]) * u };
        g.appendChild(svgEl('line', {
          x1: knuckle.x, y1: knuckle.y, x2: tips[f].x, y2: tips[f].y,
          'stroke-width': (i === 0 ? 17 : 20) * u, class: 'finger' + (active.has(f) ? ' active' : '')
        }));
      });

      const thumbActive = info && info.finger === 8 && hand === 1;
      g.appendChild(svgEl('line', {
        x1: palm.x + dir * 58 * u, y1: palm.y - 8 * u, x2: space.x - dir * 52 * u, y2: space.y + 4 * u,
        'stroke-width': 22 * u, class: 'finger' + (thumbActive ? ' active' : '')
      }));
      handsSvg.appendChild(g);
    });
  }

  function wideKey(label, width) {
    const el = document.createElement('div');
    el.className = 'key wide';
    el.style.width = width + 'px';
    el.textContent = label;
    return el;
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ---------- Home view ---------- */

  function renderHome() {
    const progress = progressFor(store.layout);
    const wrap = $('stages');
    wrap.innerHTML = '';
    let total = 0;

    course.forEach(stage => {
      const sec = document.createElement('section');
      sec.className = 'stage';
      const h = document.createElement('h2');
      h.innerHTML = escapeHtml(stage.title) + ' <small>' + escapeHtml(stage.subtitle) + '</small>';
      sec.appendChild(h);
      const grid = document.createElement('div');
      grid.className = 'lesson-grid';
      stage.lessons.forEach(lesson => {
        const p = progress[lesson.id];
        if (p) { total += p.stars; }
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'lesson-card' + (p ? ' done' : '');
        btn.innerHTML =
          '<span class="name">' + escapeHtml(lesson.title) + '</span>' +
          '<span class="stars">' + starsHtml(p ? p.stars : 0) + '</span>' +
          '<span class="best">' + (p ? p.wpm + ' WPM · ' + p.acc + ' %' : '') + '</span>';
        btn.addEventListener('click', () => startLesson(lesson.id));
        grid.appendChild(btn);
      });
      sec.appendChild(grid);
      wrap.appendChild(sec);
    });

    $('summary').textContent = '★ ' + total + ' / ' + flat.length * 3;
    showView('home');
  }

  function showView(name) {
    $('homeView').hidden = name !== 'home';
    $('lessonView').hidden = name !== 'lesson';
    $('result').hidden = true;
    if (name === 'home') { stopTicker(); run = null; }
  }

  /* ---------- Lesson ---------- */

  function startLesson(id) {
    const lesson = flat.find(l => l.id === id);
    if (!lesson) { return; }
    stopTicker();
    run = {
      lesson, text: lesson.text, pos: 0, correct: 0, wrong: 0,
      errorAt: new Set(), startedAt: 0, finishedAt: 0, spans: []
    };
    $('lessonTitle').textContent = course[lesson.stage].title + ' – ' + lesson.title;

    const textEl = $('text');
    textEl.innerHTML = '';
    // Group characters per word so lines never break inside a word.
    let word = document.createElement('span');
    word.style.whiteSpace = 'nowrap';
    for (const ch of run.text) {
      const span = document.createElement('span');
      span.textContent = ch === ' ' ? ' ' : ch;
      run.spans.push(span);
      if (ch === ' ') {
        word.appendChild(span); // keep the space at the end of the line, never at the start of the next one
        textEl.appendChild(word);
        textEl.appendChild(document.createTextNode('​'));
        word = document.createElement('span');
        word.style.whiteSpace = 'nowrap';
      } else {
        word.appendChild(span);
      }
    }
    textEl.appendChild(word);

    showView('lesson');
    updateCursor();
    updateStats();
  }

  function expectedChar() {
    return run.text[run.pos];
  }

  function updateCursor() {
    run.spans.forEach((s, i) => {
      s.className = i < run.pos ? ('done' + (run.errorAt.has(i) ? ' err' : '')) : (i === run.pos ? 'cur' : '');
    });
    document.querySelectorAll('.key.next, .key.miss').forEach(k => k.classList.remove('next', 'miss'));
    $('progressBar').style.width = (run.pos / run.text.length * 100) + '%';

    const ch = expectedChar();
    const info = ch === undefined ? null : keyMap[ch];
    drawHands(info || null);
    if (!info) { $('fingerHint').textContent = ''; return; }
    info.el.classList.add('next');
    let hint = window.TYPER_FINGER_NAMES[info.finger];
    hint = hint.charAt(0).toUpperCase() + hint.slice(1);
    if (info.shift) {
      const side = info.finger < 4 ? 'right' : 'left';
      shiftKeys[side].classList.add('next');
      hint += ' + Shift ' + (side === 'left' ? 'links' : 'rechts');
    }
    $('fingerHint').textContent = hint;
  }

  function elapsed() {
    if (!run || !run.startedAt) { return 0; }
    return (run.finishedAt || Date.now()) - run.startedAt;
  }

  function currentWpm() {
    const ms = elapsed();
    return ms < 500 ? 0 : Math.round((run.correct / 5) / (ms / 60000));
  }

  function currentAcc() {
    const total = run.correct + run.wrong;
    return total === 0 ? 100 : Math.round(run.correct / total * 100);
  }

  function updateStats() {
    $('statWpm').textContent = currentWpm();
    $('statAcc').textContent = currentAcc();
    $('statTime').textContent = formatTime(elapsed());
  }

  function stopTicker() {
    if (ticker) { clearInterval(ticker); ticker = null; }
  }

  function handleChar(ch) {
    if (!run.startedAt) {
      run.startedAt = Date.now();
      ticker = setInterval(updateStats, 500);
    }
    if (ch === expectedChar()) {
      run.correct++;
      run.pos++;
      if (run.pos >= run.text.length) { finishLesson(); return; }
      updateCursor();
    } else {
      run.wrong++;
      run.errorAt.add(run.pos);
      const cur = run.spans[run.pos];
      cur.classList.remove('wrong');
      void cur.offsetWidth; // restart the shake animation
      cur.classList.add('wrong');
      const pressed = keyMap[ch];
      if (pressed) {
        pressed.el.classList.add('miss');
        setTimeout(() => pressed.el.classList.remove('miss'), 200);
      }
    }
    updateStats();
  }

  function finishLesson() {
    run.finishedAt = Date.now();
    stopTicker();
    updateCursor();
    updateStats();
    const wpm = currentWpm();
    const acc = currentAcc();
    const stars = starsFor(acc);

    const progress = progressFor(store.layout);
    const prev = progress[run.lesson.id];
    if (!prev || stars > prev.stars || (stars === prev.stars && wpm > prev.wpm)) {
      progress[run.lesson.id] = { stars, wpm, acc };
      saveStore();
    }

    $('resultTitle').textContent = stars > 0 ? 'Lektion geschafft!' : 'Noch einmal versuchen';
    $('resultStars').innerHTML = starsHtml(stars);
    $('resWpm').textContent = wpm;
    $('resAcc').textContent = acc;
    $('resTime').textContent = formatTime(elapsed());
    $('nextBtn').hidden = nextLessonId() === null;
    $('result').hidden = false;
    ($('nextBtn').hidden ? $('retryBtn') : $('nextBtn')).focus();
  }

  function nextLessonId() {
    const i = flat.indexOf(run.lesson);
    return i >= 0 && i < flat.length - 1 ? flat[i + 1].id : null;
  }

  /* ---------- Events ---------- */

  document.addEventListener('keydown', e => {
    if (!run) { return; }
    if (e.key === 'Escape') { renderHome(); return; }
    if (!$('result').hidden) { return; } // dialog buttons handle Enter/Space themselves
    if (e.ctrlKey || e.metaKey || e.altKey && !e.getModifierState('AltGraph')) { return; }
    if (e.key.length !== 1) { return; } // Shift, Dead, Backspace, arrows, ...
    e.preventDefault();
    handleChar(e.key);
  });

  $('homeBtn').addEventListener('click', renderHome);
  $('overviewBtn').addEventListener('click', renderHome);
  $('retryBtn').addEventListener('click', () => startLesson(run.lesson.id));
  $('nextBtn').addEventListener('click', () => {
    const id = nextLessonId();
    if (id) { startLesson(id); } else { renderHome(); }
  });
  $('resetBtn').addEventListener('click', () => {
    if (confirm('Fortschritt für dieses Tastaturlayout wirklich löschen?')) {
      store.progress[store.layout] = {};
      saveStore();
      renderHome();
    }
  });

  const handsToggle = $('handsToggle');
  handsToggle.checked = store.hands !== false;
  handsToggle.addEventListener('change', () => {
    store.hands = handsToggle.checked;
    saveStore();
    handsToggle.blur();
    $('keyboard').classList.toggle('with-hands', store.hands);
    if (run) { updateCursor(); }
  });
  window.addEventListener('resize', () => { if (run) { updateCursor(); } });

  const select = $('layoutSelect');
  Object.keys(window.TYPER_LAYOUTS).forEach(id => {
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = window.TYPER_LAYOUTS[id].name;
    select.appendChild(opt);
  });
  select.value = window.TYPER_LAYOUTS[store.layout] ? store.layout : 'qwertz';
  select.addEventListener('change', () => { select.blur(); setLayout(select.value); });

  setLayout(select.value);
})();

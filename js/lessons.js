/*
 * Course generator: builds stages and lesson texts for a layout.
 * Texts are generated with a seeded RNG so every lesson is stable between visits.
 */
(function () {
  'use strict';

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function pick(rng, list) {
    return list[Math.floor(rng() * list.length)];
  }

  /** Drill made of short letter groups. `focus` chars dominate, `pool` chars are mixed in. */
  function drill(rng, focus, pool, targetLen, intro) {
    const groups = [];
    let len = 0;
    if (intro) {
      for (const c of focus) { groups.push(c + c + c); }
      if (focus.length > 1) { groups.push(focus, focus.split('').reverse().join('')); }
      len = groups.join(' ').length;
    }
    while (len < targetLen) {
      const n = 2 + Math.floor(rng() * 3);
      let g = '';
      for (let i = 0; i < n; i++) {
        g += (pool.length === 0 || rng() < 0.6) ? pick(rng, focus.split('')) : pick(rng, pool.split(''));
      }
      groups.push(g);
      len += g.length + 1;
    }
    return groups.join(' ');
  }

  /** Text made of real words. Words containing a `focus` char are preferred. */
  function wordText(rng, words, focus, learned, targetLen, capitalize) {
    const preferred = words.filter(w => focus.split('').some(c => w.includes(c)));
    const out = [];
    let len = 0;
    let last = '';
    while (len < targetLen) {
      const source = (preferred.length > 2 && rng() < 0.7) ? preferred : words;
      let w = pick(rng, source);
      if (w === last) { continue; }
      last = w;
      if (capitalize && rng() < 0.5) { w = w.charAt(0).toUpperCase() + w.slice(1); }
      const r = rng();
      if (learned.includes(',') && r < 0.1) { w += ','; }
      else if (learned.includes('.') && r > 0.92) { w += '.'; }
      out.push(w);
      len += w.length + 1;
    }
    return out.join(' ');
  }

  function buildCourse(layoutId) {
    const layout = window.TYPER_LAYOUTS[layoutId];
    const allWords = Array.from(new Set(window.TYPER_WORDS[layout.lang]));
    const sentences = window.TYPER_SENTENCES[layout.lang];
    const stages = [];
    let learned = '';

    layout.stages.forEach((keys, si) => {
      const before = learned;
      learned += keys;
      const letters = learned;
      const usable = allWords.filter(w => w.split('').every(c => letters.includes(c)));
      const label = keys.split('').map(c => c.toUpperCase()).join(' ');
      const lessons = [];
      const rng = n => mulberry32(hash(layoutId + ':' + si + ':' + n));

      lessons.push({ title: 'Neue Tasten: ' + label, text: drill(rng(1), keys, '', 60, true) });
      if (before) {
        lessons.push({ title: 'Mischen', text: drill(rng(2), keys, before, 80, false) });
      }
      if (usable.length >= 8) {
        lessons.push({ title: 'Wörter', text: wordText(rng(3), usable, keys, letters, 100, false) });
      } else {
        lessons.push({ title: 'Wiederholung', text: drill(rng(3), letters, '', 90, false) });
      }
      stages.push({ title: 'Stufe ' + (si + 1), subtitle: label, lessons });
    });

    const base = layout.stages.length;
    const rngX = n => mulberry32(hash(layoutId + ':x:' + n));

    stages.push({
      title: 'Stufe ' + (base + 1), subtitle: 'Großbuchstaben (Shift)',
      lessons: [
        { title: 'Shift links und rechts', text: wordText(rngX(1), allWords.filter(w => w.length <= 4), '', '', 80, true) },
        { title: 'Wörter mit Großbuchstaben', text: wordText(rngX(2), allWords, '', learned, 110, true) },
        { title: 'Längere Wörter', text: wordText(rngX(3), allWords.filter(w => w.length >= 5), '', learned, 120, true) }
      ]
    });

    const sentenceLessons = [];
    for (let i = 0; i < sentences.length; i += 3) {
      sentenceLessons.push({ title: 'Sätze ' + (i / 3 + 1), text: sentences.slice(i, i + 3).join(' ') });
    }
    stages.push({ title: 'Stufe ' + (base + 2), subtitle: 'Sätze', lessons: sentenceLessons });

    stages.push({
      title: 'Stufe ' + (base + 3), subtitle: 'Zahlen',
      lessons: [
        { title: 'Zahlen 1 bis 5', text: drill(rngX(4), '12345', '', 60, true) },
        { title: 'Zahlen 6 bis 0', text: drill(rngX(5), '67890', '', 60, true) },
        { title: 'Alle Zahlen', text: drill(rngX(6), '1234567890', '', 90, false) },
        { title: 'Wörter und Zahlen', text: mixNumbers(rngX(7), allWords, 110) }
      ]
    });

    stages.forEach((stage, si) => stage.lessons.forEach((lesson, li) => {
      lesson.id = si + '-' + li;
      lesson.stage = si;
    }));
    return stages;
  }

  function mixNumbers(rng, words, targetLen) {
    const out = [];
    let len = 0;
    while (len < targetLen) {
      const w = rng() < 0.35 ? String(Math.floor(rng() * 990) + 10) : pick(rng, words);
      out.push(w);
      len += w.length + 1;
    }
    return out.join(' ');
  }

  window.TyperCourse = { build: buildCourse };
})();

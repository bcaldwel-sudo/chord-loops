// Song maker: picks progressions that belong together and lays them out as a whole song.
// Music rules only, like theory.js. A song is plain data (a "tune"), so it can be saved with a recording.
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./theory.js'));
  else root.Songs = make(root.Theory);
})(typeof self !== 'undefined' ? self : this, function (Theory) {
  const c = (deg, q, sc, from = 'chord', blue = false) => ({ deg, q, sc, from, blue }), k = (deg, q, sc = 'major') => c(deg, q, sc, 'key');

  // What each chord name means. "plain" keeps to the scale of the key; "jazz" gives each chord its own scale; "blues" adds blues notes.
  const PLAIN = {
    I: k('I', 'maj'), ii: k('II', 'min'), iii: k('III', 'min'), IV: k('IV', 'maj'), V: k('V', 'maj'), vi: k('VI', 'min'),
    Imaj7: k('I', 'maj7'), ii7: k('II', 'm7'), iii7: k('III', 'm7'), IVmaj7: k('IV', 'maj7'), V7: k('V', '7'), vi7: k('VI', 'm7'),
    bVII: k('bVII', 'maj', 'mixolydian'), iv: c('IV', 'min', 'melodic'), bVI: k('bVI', 'maj', 'minor'),
    I7: c('I', '7', 'mixolydian'), II7: c('II', '7', 'mixolydian'), III7: c('III', '7', 'harmonic', 'fourth'), VI7: c('VI', '7', 'harmonic', 'fourth')
  };
  const JAZZ = {
    ...PLAIN, Imaj7: c('I', 'maj7', 'major'), ii7: c('II', 'm7', 'dorian'), iii7: c('III', 'm7', 'phrygian'), IVmaj7: c('IV', 'maj7', 'lydian'),
    V7: c('V', '7', 'mixolydian'), vi7: c('VI', 'm7', 'minor'), II7: c('II', '7', 'lydianDom')
  };
  // Bossa nova slides between chords with diminished and half-step chords.
  Object.assign(JAZZ, { iv7: c('IV', 'm7', 'dorian'), bVII7: c('bVII', '7', 'lydianDom'), bII7: c('bII', '7', 'lydianDom'), '#Idim7': c('#I', 'dim7', 'harmonic', 'half'), bIIIdim7: c('bIII', 'dim7', 'harmonic', 'half') });
  const BLUES = { ...JAZZ, I7: c('I', '7', 'mixolydian', 'chord', true), IV7: c('IV', '7', 'mixolydian', 'chord', true), V7: c('V', '7', 'mixolydian', 'chord', true), II7: PLAIN.II7 };
  const MINOR = {
    i: k('I', 'min', 'minor'), iv: k('IV', 'min', 'minor'), bIII: k('bIII', 'maj', 'minor'), bVI: k('bVI', 'maj', 'minor'), bVII: k('bVII', 'maj', 'minor'), V: k('V', 'maj', 'harmonic'),
    i7: c('I', 'm7', 'minor'), iv7: c('IV', 'm7', 'dorian'), bIIImaj7: c('bIII', 'maj7', 'major'), bVImaj7: c('bVI', 'maj7', 'lydian'), bVII7: c('bVII', '7', 'mixolydian'),
    iiø: c('II', 'm7b5', 'locrian'), V7: k('V', '7', 'harmonic'), i7d: c('I', 'm7', 'dorian'), IV7: c('IV', '7', 'mixolydian'), bVI7: c('bVI', '7', 'lydianDom')
  };
  const MINOR_BLUES = { ...MINOR, i7: c('I', 'm7', 'minor', 'chord', true), iv7: c('IV', 'm7', 'dorian', 'chord', true) };
  const CHORDS = { plain: PLAIN, jazz: JAZZ, blues: BLUES, minor: MINOR, minorBlues: MINOR_BLUES };
  // Gentle songs trade plain chords for softer 7th chords.
  const SOFT = { I: 'Imaj7', ii: 'ii7', iii: 'iii7', IV: 'IVmaj7', V: 'V7', vi: 'vi7' };

  // For each style: verse, pre-chorus, chorus, bridge and ending ideas. A 4-bar idea is played twice, except in a pre-chorus or ending.
  // Pre-choruses and bridges finish on the V chord, which pulls into the chorus.
  const STYLES = {
    Blues: {
      feel: 'shuffle', bpm: 86, swing: 100, set: ['blues', 'minorBlues'],
      major: { verse: ['I7 I7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7', 'I7 IV7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7', 'I7 IV7 I7 I7 IV7 IV7 I7 VI7 ii7 V7 I7 V7'], pre: ['IV7 IV7 V7 V7', 'IV7 IV7 II7 V7'], chorus: ['IV7 IV7 I7 I7 IV7 IV7 V7 V7', 'I7 V7 IV7 IV7 I7 V7 I7 V7', 'IV7 I7 V7 I7'], bridge: ['IV7 IV7 I7 I7 II7 II7 V7 V7', 'vi7 vi7 II7 II7 IV7 IV7 V7 V7'], end: ['V7 IV7 I7 I7', 'II7 V7 I7 I7'], intro: 'V7 IV7 I7 V7' },
      minor: { verse: ['i7 i7 i7 i7 iv7 iv7 i7 i7 bVI7 V7 i7 V7', 'i7 iv7 i7 i7 iv7 iv7 i7 i7 bVI7 V7 i7 V7'], pre: ['iv7 iv7 V7 V7', 'bVImaj7 bVImaj7 iiø V7'], chorus: ['iv7 iv7 i7 i7 bVI7 bVI7 V7 V7', 'iv7 i7 V7 i7'], bridge: ['bVImaj7 bVImaj7 iv7 iv7 bVI7 bVI7 V7 V7', 'bIIImaj7 bIIImaj7 iv7 iv7 iiø iiø V7 V7'], end: ['bVI7 V7 i7 i7'], intro: 'bVI7 V7 i7 V7' }
    },
    Jazz: {
      feel: 'swing', bpm: 98, swing: 90, set: ['jazz', 'minor'],
      major: { verse: ['Imaj7 vi7 ii7 V7', 'Imaj7 VI7 ii7 V7', 'ii7 V7 Imaj7 Imaj7'], pre: ['iii7 VI7 ii7 V7', 'ii7 ii7 V7 V7'], chorus: ['ii7 V7 Imaj7 VI7', 'IVmaj7 iv iii7 VI7 ii7 V7 Imaj7 Imaj7', 'iii7 VI7 ii7 V7 Imaj7 vi7 ii7 V7'], bridge: ['III7 III7 VI7 VI7 II7 II7 V7 V7', 'IVmaj7 IVmaj7 iii7 VI7 II7 II7 ii7 V7'], end: ['ii7 V7 Imaj7 Imaj7', 'IVmaj7 iv Imaj7 Imaj7'] },
      minor: { verse: ['iiø V7 i7 i7', 'i7 iv7 iiø V7'], pre: ['bVImaj7 bVImaj7 iiø V7', 'iv7 iv7 V7 V7'], chorus: ['iv7 bVII7 bIIImaj7 bVImaj7 iiø V7 i7 i7', 'i7 bVImaj7 iiø V7'], bridge: ['bIIImaj7 bIIImaj7 bVImaj7 bVImaj7 iiø iiø V7 V7', 'iv7 bVII7 bIIImaj7 bIIImaj7 bVImaj7 iiø V7 V7'], end: ['iiø V7 i7 i7', 'bVI7 V7 i7 i7'] }
    },
    Pop: {
      feel: 'pop', bpm: 92, swing: 0, set: ['plain', 'minor'],
      major: { verse: ['I V vi IV', 'I vi IV V', 'I iii IV V', 'I IV vi V', 'I IV I V'], pre: ['ii IV V V', 'vi IV ii V', 'IV iii ii V'], chorus: ['I V vi IV', 'IV I V vi', 'vi IV I V', 'IV V I vi', 'I V IV IV'], bridge: ['vi iii IV I ii IV V V', 'IV V iii vi ii IV V V', 'IV iv I I ii IV V V'], end: ['IV V I I', 'IV iv I I', 'vi IV I I'] },
      minor: { verse: ['i bVI bIII bVII', 'i iv bVI V', 'i bVII bVI bVII', 'i bIII bVII iv'], pre: ['iv iv V V', 'bVI bVII iv V'], chorus: ['bVI bVII i i', 'bIII bVII i bVI', 'i bVI bIII bVII', 'iv bVII bIII bVI'], bridge: ['bVI bIII iv i bVI iv V V', 'iv bVII bIII bVI iv iv V V'], end: ['iv V i i', 'bVI bVII i i'] }
    },
    Rock: {
      feel: 'rock', bpm: 106, swing: 0, set: ['plain', 'minor'],
      major: { verse: ['I I IV IV', 'I bVII IV I', 'I IV V IV', 'I I bVII IV'], pre: ['IV IV V V', 'vi V IV V', 'ii IV V V'], chorus: ['I V IV IV', 'I IV V V', 'I bVII IV IV', 'vi IV I V'], bridge: ['vi V IV IV ii IV V V', 'bVI bVII I I bVI bVII V V'], end: ['bVII IV I I', 'IV V I I'] },
      minor: { verse: ['i i bVII bVII', 'i bVII bVI bVII', 'i i bVI bVII'], pre: ['iv iv V V', 'bVI bVII iv V'], chorus: ['i bVI bIII bVII', 'bVI bVII i i', 'bIII bVII i bVI'], bridge: ['bVI bVI bVII bVII iv iv V V', 'iv bVII bIII bVI iv iv V V'], end: ['bVI bVII i i', 'iv V i i'] }
    },
    Gospel: {
      feel: 'gospel', bpm: 72, swing: 60, set: ['plain', 'minor'],
      major: { verse: ['I I7 IV iv', 'I III7 vi IV', 'I IV I V7'], pre: ['ii7 ii7 V V7', 'vi II7 IV V7'], chorus: ['IV V iii vi', 'I III7 vi I7 IV iv I V7', 'IV iv I VI7 II7 V7 I I'], bridge: ['vi iii IV I vi II7 V V7', 'IV IV iii vi II7 II7 V V7'], end: ['IV iv I I', 'II7 V7 I I'] },
      minor: { verse: ['i7 iv7 i7 V7', 'i bVII bVI V'], pre: ['iv7 iv7 V V7', 'bVI bVI V V7'], chorus: ['iv7 bVII7 bIIImaj7 bVImaj7 iiø V7 i7 i7', 'i7 bVImaj7 iv7 V7'], bridge: ['bVImaj7 bIIImaj7 iv7 i7 bVImaj7 iiø V V7', 'bIII bVII iv i bVI iv V V7'], end: ['iv V i i', 'iiø V7 i i'] }
    },
    Funk: {
      feel: 'funk', bpm: 94, swing: 20, set: ['blues', 'minor'],
      major: { verse: ['I7 I7 IV7 I7', 'I7 I7 I7 IV7', 'I7 IV7 I7 IV7'], pre: ['IV7 IV7 V7 V7', 'ii7 ii7 V7 V7'], chorus: ['IV7 I7 IV7 V7', 'I7 bVII IV7 IV7', 'ii7 IV7 I7 I7'], bridge: ['vi7 vi7 ii7 ii7 IV7 IV7 V7 V7', 'ii7 iii7 IVmaj7 V7 ii7 iii7 V7 V7'], end: ['IV7 V7 I7 I7', 'bVII IV7 I7 I7'] },
      minor: { verse: ['i7d IV7 i7d IV7', 'i7 i7 iv7 i7', 'i7d i7d i7d IV7'], pre: ['iv7 iv7 V7 V7', 'bVImaj7 bVII7 V7 V7'], chorus: ['iv7 bVII7 i7 i7', 'bVImaj7 bVII7 i7 i7', 'iv7 i7 bVImaj7 V7'], bridge: ['bIIImaj7 bVImaj7 bIIImaj7 bVImaj7 iv7 iv7 V7 V7', 'bVImaj7 bVImaj7 iv7 iv7 iiø iiø V7 V7'], end: ['bVI7 V7 i7 i7', 'iv7 bVII7 i7 i7'] }
    },
    Latin: {
      feel: 'latin', bpm: 100, swing: 0, set: ['jazz', 'minor'],
      major: { verse: ['Imaj7 Imaj7 II7 II7 ii7 V7 Imaj7 Imaj7', 'Imaj7 VI7 ii7 V7', 'I IV V IV'], pre: ['ii7 ii7 V7 V7', 'iii7 VI7 ii7 V7'], chorus: ['I IV V IV', 'IVmaj7 V7 iii7 vi7 ii7 V7 Imaj7 Imaj7', 'ii7 V7 Imaj7 vi7'], bridge: ['IVmaj7 iv iii7 VI7 ii7 ii7 V7 V7', 'vi7 vi7 II7 II7 ii7 ii7 V7 V7'], end: ['ii7 V7 Imaj7 Imaj7', 'IVmaj7 iv Imaj7 Imaj7'] },
      minor: { verse: ['i7 iv7 V7 i7', 'i bVII bVI V', 'i7 i7 iiø V7'], pre: ['iv7 iv7 V7 V7', 'bVImaj7 bVImaj7 iiø V7'], chorus: ['iv7 bVII7 bIIImaj7 bVImaj7 iiø V7 i7 i7', 'bVImaj7 V7 i7 i7', 'iv i V i'], bridge: ['bIIImaj7 bIIImaj7 iv7 iv7 bVI7 bVI7 V7 V7', 'bVImaj7 bVII7 bIIImaj7 bVImaj7 iiø iiø V7 V7'], end: ['iiø V7 i7 i7', 'bVI V i i'] }
    },
    'Bossa nova': {
      feel: 'latin', bpm: 106, swing: 0, set: ['jazz', 'minor'],
      major: { verse: ['Imaj7 Imaj7 II7 II7 ii7 V7 Imaj7 Imaj7', 'Imaj7 #Idim7 ii7 V7', 'Imaj7 Imaj7 iv7 bVII7'], pre: ['iii7 bIIIdim7 ii7 V7', 'ii7 ii7 V7 V7'], chorus: ['ii7 V7 iii7 VI7 ii7 V7 Imaj7 Imaj7', 'iii7 bIIIdim7 ii7 V7 Imaj7 #Idim7 ii7 V7', 'IVmaj7 bVII7 Imaj7 VI7'], bridge: ['IVmaj7 iv7 iii7 VI7 ii7 ii7 V7 V7', 'vi7 vi7 II7 II7 ii7 ii7 V7 V7'], end: ['ii7 bII7 Imaj7 Imaj7', 'iv7 bVII7 Imaj7 Imaj7'] },
      minor: { verse: ['i7 i7 iv7 iv7 iiø V7 i7 i7', 'i7d IV7 bVImaj7 V7'], pre: ['iv7 iv7 V7 V7', 'bVImaj7 bVImaj7 iiø V7'], chorus: ['iv7 bVII7 bIIImaj7 bVImaj7 iiø V7 i7 i7', 'bVImaj7 V7 i7 i7'], bridge: ['bIIImaj7 bIIImaj7 iv7 iv7 bVI7 bVI7 V7 V7', 'bVImaj7 bVII7 bIIImaj7 bVImaj7 iiø iiø V7 V7'], end: ['iiø V7 i7 i7', 'bVI7 V7 i7 i7'] }
    }
  };
  const MOODS = { Bright: { speed: 1.04 }, Gentle: { speed: 0.82 }, Moody: { speed: 0.94, minor: true } };

  const NAMES = { intro: 'Intro', verse: 'Verse', pre: 'Pre-chorus', chorus: 'Chorus', bridge: 'Bridge', solo: 'Solo', end: 'Ending' };
  const FORMS = [
    'intro verse pre chorus verse pre chorus solo bridge chorus end', 'intro verse chorus verse chorus bridge solo chorus end', 'intro verse pre chorus verse chorus solo solo bridge chorus end',
    'intro verse verse chorus solo verse chorus bridge chorus end', 'intro verse pre chorus solo verse pre chorus bridge chorus end', 'intro chorus verse pre chorus verse solo bridge chorus end'
  ].map(f => f.split(' '));
  const TITLES = {
    Bright: [['Sunday', 'Golden', 'Paper', 'Summer', 'Lucky', 'Open', 'Silver', 'Morning'], ['Lights', 'Parade', 'Avenue', 'Letters', 'Garden', 'Window', 'Postcard', 'Harbour']],
    Gentle: [['Quiet', 'Velvet', 'Slow', 'Winter', 'Lantern', 'Soft', 'Evening', 'Distant'], ['River', 'Snowfall', 'Waltz', 'Moon', 'Shoreline', 'Rain', 'Candle', 'Cloud']],
    Moody: [['Midnight', 'Smoky', 'Hollow', 'Blue', 'Shadow', 'Restless', 'Crooked', 'Midwinter'], ['Train', 'Street', 'Mirror', 'Harbour', 'Alley', 'Storm', 'Corner', 'Signal']]
  };

  // Make a new song. rand is only passed in by tests.
  function make(style, mood, rand = Math.random) {
    const pick = (list, not = []) => { const ok = list.filter(v => !not.includes(v)), from = ok.length ? ok : list; return from[Math.floor(rand() * from.length)]; };
    if (!STYLES[style]) style = pick(Object.keys(STYLES)); if (!MOODS[mood]) mood = pick(Object.keys(MOODS));
    const st = STYLES[style], minor = !!MOODS[mood].minor, pool = minor ? st.minor : st.major, soft = mood === 'Gentle' && !minor;
    const verse = pick(pool.verse), chorus = pick(pool.chorus, [verse]), bridge = pick(pool.bridge), pre = pick(pool.pre), solo = pick([verse, chorus]);
    const chords = (text, twice) => { let a = text.split(' '); if (soft) a = a.map(n => SOFT[n] || n); return twice && a.length === 4 ? [...a, ...a] : a; };
    const parts = { intro: chords(pool.intro || verse).slice(0, 4), verse: chords(verse, true), pre: chords(pre), chorus: chords(chorus, true), bridge: chords(bridge, true), solo: chords(solo, true) };
    parts.end = chords(pick(pool.end, pool.end.filter(e => chords(e)[0] === parts.chorus[parts.chorus.length - 1])));
    const form = pick(FORMS), total = t => form.filter(f => f === t).length, seen = {}, five = soft || minor && CHORDS[st.set[1]] && /7/.test(verse) ? 'V7' : 'V';
    const sections = form.map((type, i) => {
      seen[type] = (seen[type] || 0) + 1; const bars = [...parts[type]], next = form[i + 1] && parts[form[i + 1]];
      // If a part would end on the chord the next part starts with, end it on the V chord instead, so every change is felt.
      if (next && next[0].replace('i7d', 'i7') === bars[bars.length - 1].replace('i7d', 'i7')) bars[bars.length - 1] = /blues|jazz/i.test(st.set[+minor]) ? 'V7' : five;
      return { type, name: NAMES[type] + (['verse', 'solo'].includes(type) && total(type) > 1 ? ` ${seen[type]}` : ''), bars };
    });
    const t = TITLES[mood], bpm = Math.round(st.bpm * MOODS[mood].speed + (rand() * 10 - 5));
    return { title: `${pick(t[0])} ${pick(t[1])}`, style, mood, minor, set: st.set[+minor], feel: soft && st.feel === 'pop' ? 'ballad' : st.feel, bpm, swing: st.swing, sections };
  }

  // How the band plays each part. drums: which ones; hit, bass and touch: how hard; comp: how the backing piano plays.
  const ALL = 'kick snare hat ride clave';
  function arrange(type, turn, last, bar, len) {
    const end = bar === len - 1, fill = end && type !== 'end';
    switch (type) {
      case 'intro': return { drums: bar < 2 ? 'hat ride clave' : 'kick hat ride clave', hit: 0.7, bass: bar < 2 ? 0 : 0.8, comp: 'long', touch: 0.45, fill };
      case 'verse': return { drums: ALL, hit: turn > 1 ? 0.7 : 0.55, bass: 0.8, comp: turn > 1 ? 'usual' : 'long', touch: turn > 1 ? 0.4 : 0.42, fill };
      case 'pre': return { drums: ALL, hit: 0.65 + 0.3 * bar / len, bass: 0.9, comp: 'usual', touch: 0.42 + 0.1 * bar / len, fill };
      case 'chorus': return { drums: ALL, hit: 1, bass: 1, comp: 'full', touch: 0.5, crash: bar === 0 || (last && bar === 4), fill };
      case 'bridge': return bar < len / 2 ? { drums: 'kick ride hat', hit: 0.55, bass: 0.8, comp: 'long', touch: 0.45, crash: bar === 0 } : { drums: ALL, hit: 0.5 + 0.45 * bar / len, bass: 0.9, comp: 'usual', touch: 0.45, fill };
      case 'solo': return { drums: ALL, hit: 0.8, bass: 1, comp: 'light', touch: 0.34, crash: bar === 0, fill };
      default: return end ? { drums: '', hit: 1, bass: 1, comp: 'long', touch: 0.5, crash: true, hold: true } : { drums: ALL, hit: 0.85, bass: 0.9, comp: 'usual', touch: 0.45, fill: bar === len - 2 };
    }
  }

  // Turn a tune into chords in a key, in the same shape as Theory.build, plus its sections.
  function build(tune, keyPc) {
    const prog = { id: 'song', group: tune.style, name: tune.title, feel: tune.feel, bpm: tune.bpm, swing: tune.swing, minor: tune.minor };
    const key = Theory.keyNote(prog, keyPc), bars = [], sections = [], seen = {}, count = t => tune.sections.filter(s => s.type === t).length;
    tune.sections.forEach((s, n) => {
      const sec = { n, type: s.type, name: s.name, from: bars.length, to: bars.length + s.bars.length }, turn = seen[s.type] = (seen[s.type] || 0) + 1; sections.push(sec);
      s.bars.forEach((name, i) => bars.push({ ...Theory.buildChord(CHORDS[tune.set][name], key, tune.minor), sec, band: arrange(s.type, turn, turn === count(s.type), i, s.bars.length) }));
    });
    return { prog, key, keyName: Theory.name(key) + (tune.minor ? ' minor' : ''), bars, sections };
  }
  return { STYLES: Object.keys(STYLES), MOODS: Object.keys(MOODS), make, build, IDEAS: STYLES, CHORDS };
});

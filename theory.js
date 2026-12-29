// Music rules only: no screen or sound code here, so other versions of the app can reuse it.
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.Theory = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const LETTERS = 'CDEFGAB', BASE = [0, 2, 4, 5, 7, 9, 11];
  const mod = (n, m) => ((n % m) + m) % m;
  const note = s => ({ l: LETTERS.indexOf(s[0]), a: s.slice(1) === 'b' ? -1 : s.slice(1) === '#' ? 1 : 0 });
  const pc = n => mod(BASE[n.l] + n.a, 12);
  const name = n => LETTERS[n.l] + (n.a < 0 ? '♭' : n.a > 0 ? '♯' : '');
  const PLAIN = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'].map(note);

  // Move a note by an interval: [letters up, semitones up].
  function add(n, [dl, ds]) {
    const l = (n.l + dl) % 7, a = mod(pc(n) + ds - BASE[l] + 6, 12) - 6;
    return Math.abs(a) > 1 ? PLAIN[mod(pc(n) + ds, 12)] : { l, a };
  }
  const simpleRoot = n => ['C♭', 'F♭', 'E♯', 'B♯'].includes(name(n)) ? PLAIN[pc(n)] : n;

  const DEGREES = { I: [0, 0], '#I': [0, 1], bII: [1, 1], II: [1, 2], bIII: [2, 3], III: [2, 4], IV: [3, 5], '#IV': [3, 6], V: [4, 7], bVI: [5, 8], VI: [5, 9], bVII: [6, 10], VII: [6, 11] };
  // Targets, shown in gold, are the first three notes of a chord: they sound settled together. A 7th is shown as a scale note.
  const CHORDS = {
    maj: { sym: '', iv: [[0, 0], [2, 4], [4, 7]] },
    min: { sym: 'm', iv: [[0, 0], [2, 3], [4, 7]] },
    7: { sym: '7', iv: [[0, 0], [2, 4], [4, 7], [6, 10]] },
    maj7: { sym: 'maj7', iv: [[0, 0], [2, 4], [4, 7], [6, 11]] },
    m7: { sym: 'm7', iv: [[0, 0], [2, 3], [4, 7], [6, 10]] },
    m7b5: { sym: 'm7♭5', iv: [[0, 0], [2, 3], [4, 6], [6, 10]] },
    dim7: { sym: 'dim7', iv: [[0, 0], [2, 3], [4, 6], [6, 9]] }
  };
  const scale = (label, semis) => ({ label, iv: semis.map((s, i) => [i, s]) });
  const SCALES = {
    major: scale('major', [0, 2, 4, 5, 7, 9, 11]),
    dorian: scale('Dorian', [0, 2, 3, 5, 7, 9, 10]),
    lydian: scale('Lydian', [0, 2, 4, 6, 7, 9, 11]),
    mixolydian: scale('Mixolydian', [0, 2, 4, 5, 7, 9, 10]),
    minor: scale('natural minor', [0, 2, 3, 5, 7, 8, 10]),
    phrygian: scale('Phrygian', [0, 1, 3, 5, 7, 8, 10]),
    locrian: scale('Locrian', [0, 1, 3, 5, 6, 8, 10]),
    harmonic: scale('harmonic minor', [0, 2, 3, 5, 7, 8, 11]),
    melodic: scale('melodic minor', [0, 2, 3, 5, 7, 9, 11]),
    lydianDom: scale('Lydian dominant', [0, 2, 4, 6, 7, 9, 10])
  };
  const BLUE = [[2, 3], [4, 6], [6, 10]];

  // c(degree, chord type, scale, where the scale starts: 'chord', 'key', or a 'fourth' or 'half' step above the chord, add blue notes)
  const c = (deg, q, sc, from = 'chord', blue = false) => ({ deg, q, sc, from, blue });
  const x = (n, ch) => Array(n).fill(ch);
  const I7 = c('I', '7', 'mixolydian', 'chord', true), IV7 = c('IV', '7', 'mixolydian', 'chord', true), V7 = c('V', '7', 'mixolydian', 'chord', true);
  const i7 = c('I', 'm7', 'minor', 'chord', true), iv7 = c('IV', 'm7', 'dorian', 'chord', true), V7m = c('V', '7', 'harmonic', 'key');
  const ii = c('II', 'm7', 'dorian'), V = c('V', '7', 'mixolydian'), Imaj7 = c('I', 'maj7', 'major');
  const VI7 = c('VI', '7', 'harmonic', 'fourth'), III7 = c('III', '7', 'harmonic', 'fourth'), bII7 = c('bII', '7', 'lydianDom');
  const iii = c('III', 'm7', 'phrygian'), vi = c('VI', 'm7', 'minor'), IVmaj7 = c('IV', 'maj7', 'lydian');
  const k = (deg, q, sc = 'major') => c(deg, q, sc, 'key');

  const PROGRESSIONS = [
    { id: 'blues12', group: 'Blues', name: '12-bar blues', feel: 'shuffle', bpm: 84, swing: 100, bars: [...x(4, I7), ...x(2, IV7), ...x(2, I7), V7, IV7, I7, V7] },
    { id: 'bluesMinor', group: 'Blues', name: 'Minor blues', minor: true, feel: 'shuffle', bpm: 76, swing: 100, bars: [...x(4, i7), ...x(2, iv7), ...x(2, i7), c('bVI', '7', 'lydianDom'), V7m, i7, V7m] },
    { id: 'bluesJazz', group: 'Blues', name: 'Jazz blues', feel: 'swing', bpm: 100, swing: 90, bars: [I7, IV7, I7, I7, IV7, IV7, I7, c('VI', '7', 'harmonic', 'fourth'), ii, V, I7, V] },
    { id: 'iiVI', group: 'Jazz', name: 'Major ii–V–I', feel: 'swing', bpm: 92, swing: 90, bars: [ii, V, Imaj7, Imaj7] },
    { id: 'iiVi', group: 'Jazz', name: 'Minor ii–V–i', minor: true, feel: 'swing', bpm: 88, swing: 90, bars: [c('II', 'm7b5', 'locrian'), V7m, c('I', 'm7', 'dorian'), c('I', 'm7', 'dorian')] },
    { id: 'turnaround', group: 'Jazz', name: 'I–vi–ii–V turnaround', feel: 'swing', bpm: 96, swing: 90, bars: [Imaj7, c('VI', 'm7', 'minor'), ii, V] },
    { id: 'pop4', group: 'Pop', name: 'I–V–vi–IV', feel: 'pop', bpm: 88, swing: 0, bars: [k('I', 'maj'), k('V', 'maj'), k('VI', 'min'), k('IV', 'maj')] },
    { id: 'fifties', group: 'Pop', name: '1950s ballad (I–vi–IV–V)', feel: 'ballad', bpm: 72, swing: 100, bars: [k('I', 'maj'), k('VI', 'min'), k('IV', 'maj'), k('V', 'maj')] },
    { id: 'rock', group: 'Rock', name: 'I–♭VII–IV rock', feel: 'rock', bpm: 104, swing: 0, bars: [k('I', 'maj', 'mixolydian'), k('bVII', 'maj', 'mixolydian'), k('IV', 'maj', 'mixolydian'), k('IV', 'maj', 'mixolydian')] },
    { id: 'gospel', group: 'Gospel', name: 'Major to minor IV', feel: 'gospel', bpm: 68, swing: 60, bars: [k('I', 'maj'), c('I', '7', 'mixolydian'), c('IV', 'maj', 'lydian'), c('IV', 'min', 'melodic')] },
    { id: 'funk', group: 'Funk', name: 'Dorian vamp', minor: true, feel: 'funk', bpm: 92, swing: 20, bars: [c('I', 'm7', 'dorian'), c('IV', '7', 'mixolydian')] },
    { id: 'montuno', group: 'Latin', name: 'Montuno (I–IV–V–IV)', feel: 'latin', bpm: 92, swing: 0, bars: [k('I', 'maj'), k('IV', 'maj'), k('V', 'maj'), k('IV', 'maj')] },
    { id: 'andalusian', group: 'Latin', name: 'Andalusian cadence', minor: true, feel: 'latin', bpm: 84, swing: 0, bars: [k('I', 'min', 'minor'), k('bVII', 'maj', 'minor'), k('bVI', 'maj', 'minor'), k('V', 'maj', 'harmonic')] },

    { id: 'bluesQuick', group: 'Blues', name: '12-bar blues, quick change', feel: 'shuffle', bpm: 88, swing: 100, bars: [I7, IV7, I7, I7, IV7, IV7, I7, I7, V7, IV7, I7, V7] },
    { id: 'blues8', group: 'Blues', name: '8-bar blues', feel: 'shuffle', bpm: 80, swing: 100, bars: [I7, V7, IV7, IV7, I7, V7, I7, V7] },
    { id: 'iiVIVI', group: 'Jazz', name: 'ii–V–I–VI', feel: 'swing', bpm: 92, swing: 90, bars: [ii, V, Imaj7, VI7] },
    { id: 'iiiVI', group: 'Jazz', name: 'iii–VI–ii–V turnaround', feel: 'swing', bpm: 92, swing: 90, bars: [c('III', 'm7', 'phrygian'), VI7, ii, V] },
    { id: 'fourths', group: 'Jazz', name: 'Circle of fourths in minor', minor: true, feel: 'swing', bpm: 96, swing: 90, bars: [c('IV', 'm7', 'dorian'), c('bVII', '7', 'mixolydian'), c('bIII', 'maj7', 'major'), c('bVI', 'maj7', 'lydian'), c('II', 'm7b5', 'locrian'), V7m, c('I', 'm7', 'minor'), c('I', 'm7', 'minor')] },
    { id: 'dominants', group: 'Jazz', name: 'Chain of 7th chords (III–VI–II–V)', feel: 'swing', bpm: 100, swing: 90, bars: [...x(2, c('III', '7', 'mixolydian')), ...x(2, c('VI', '7', 'mixolydian')), ...x(2, c('II', '7', 'mixolydian')), ...x(2, V)] },
    { id: 'modal', group: 'Jazz', name: 'Modal jazz, up a half step', minor: true, feel: 'swing', bpm: 104, swing: 90, bars: [...x(4, c('I', 'm7', 'dorian')), ...x(4, c('bII', 'm7', 'dorian'))] },
    { id: 'popMinor', group: 'Pop', name: 'vi–IV–I–V', feel: 'pop', bpm: 92, swing: 0, bars: [k('VI', 'min'), k('IV', 'maj'), k('I', 'maj'), k('V', 'maj')] },
    { id: 'popLift', group: 'Pop', name: 'I–IV–vi–V', feel: 'pop', bpm: 96, swing: 0, bars: [k('I', 'maj'), k('IV', 'maj'), k('VI', 'min'), k('V', 'maj')] },
    { id: 'canon', group: 'Pop', name: 'Canon (I–V–vi–iii–IV–I–IV–V)', feel: 'pop', bpm: 76, swing: 0, bars: [k('I', 'maj'), k('V', 'maj'), k('VI', 'min'), k('III', 'min'), k('IV', 'maj'), k('I', 'maj'), k('IV', 'maj'), k('V', 'maj')] },
    { id: 'bittersweet', group: 'Pop', name: 'Bittersweet (IV–V–iii–vi)', feel: 'pop', bpm: 84, swing: 0, bars: [k('IV', 'maj7'), k('V', 'maj'), k('III', 'm7'), k('VI', 'm7')] },
    { id: 'rock3', group: 'Rock', name: 'Three-chord rock (I–IV–V)', feel: 'rock', bpm: 112, swing: 0, bars: [k('I', 'maj'), k('IV', 'maj'), k('V', 'maj'), k('V', 'maj')] },
    { id: 'rockEpic', group: 'Rock', name: 'Minor anthem (i–♭VI–♭III–♭VII)', minor: true, feel: 'rock', bpm: 96, swing: 0, bars: [k('I', 'min', 'minor'), k('bVI', 'maj', 'minor'), k('bIII', 'maj', 'minor'), k('bVII', 'maj', 'minor')] },
    { id: 'rockMinor', group: 'Rock', name: 'Minor rock (i–♭VII–♭VI–♭VII)', minor: true, feel: 'rock', bpm: 104, swing: 0, bars: [k('I', 'min', 'minor'), k('bVII', 'maj', 'minor'), k('bVI', 'maj', 'minor'), k('bVII', 'maj', 'minor')] },
    { id: 'gospel8', group: 'Gospel', name: '8-bar gospel', feel: 'gospel', bpm: 66, swing: 60, bars: [k('I', 'maj'), c('I', '7', 'mixolydian'), c('IV', 'maj', 'lydian'), c('IV', 'min', 'melodic'), k('I', 'maj'), VI7, c('II', '7', 'mixolydian'), V] },
    { id: 'gospelLift', group: 'Gospel', name: 'I–III7–vi–IV', feel: 'gospel', bpm: 70, swing: 60, bars: [k('I', 'maj'), c('III', '7', 'harmonic', 'fourth'), k('VI', 'min'), k('IV', 'maj')] },
    { id: 'funkOne', group: 'Funk', name: 'One-chord groove', feel: 'funk', bpm: 96, swing: 20, bars: x(4, I7) },
    { id: 'soul', group: 'Funk', name: 'Soul vamp (I–IV)', feel: 'funk', bpm: 80, swing: 20, bars: [Imaj7, c('IV', 'maj7', 'lydian')] },
    { id: 'soulMinor', group: 'Funk', name: 'Minor soul vamp (i–iv)', minor: true, feel: 'funk', bpm: 84, swing: 20, bars: [c('I', 'm7', 'minor'), c('IV', 'm7', 'dorian')] },
    { id: 'bossa', group: 'Bossa nova', name: 'Bossa nova', feel: 'latin', bpm: 112, swing: 0, bars: [Imaj7, Imaj7, c('II', '7', 'lydianDom'), c('II', '7', 'lydianDom'), ii, V, Imaj7, Imaj7] },
    { id: 'latinMinor', group: 'Latin', name: 'Minor Latin (i–iv–V–i)', minor: true, feel: 'latin', bpm: 96, swing: 0, bars: [c('I', 'm7', 'minor'), c('IV', 'm7', 'dorian'), V7m, c('I', 'm7', 'minor')] },

    { id: 'blues16', group: 'Blues', name: '16-bar blues', feel: 'shuffle', bpm: 92, swing: 100, bars: [...x(8, I7), IV7, IV7, I7, I7, V7, IV7, I7, V7] },
    { id: 'blues8slow', group: 'Blues', name: 'Slow 8-bar blues', feel: 'shuffle', bpm: 66, swing: 100, bars: [I7, I7, IV7, IV7, I7, V7, I7, V7] },
    { id: 'blues8minor', group: 'Blues', name: 'Minor 8-bar blues', minor: true, feel: 'shuffle', bpm: 72, swing: 100, bars: [i7, i7, iv7, iv7, i7, V7m, i7, V7m] },
    { id: 'rhythm', group: 'Jazz', name: 'Rhythm changes', feel: 'swing', bpm: 112, swing: 90, bars: [Imaj7, VI7, ii, V, iii, VI7, ii, V] },
    { id: 'backdoor', group: 'Jazz', name: 'Backdoor ending (IV–iv–♭VII7–I)', feel: 'swing', bpm: 88, swing: 90, bars: [IVmaj7, c('IV', 'm7', 'dorian'), c('bVII', '7', 'lydianDom'), Imaj7] },
    { id: 'halfStep', group: 'Jazz', name: 'Half-step slide home (ii–♭II7–I)', feel: 'swing', bpm: 92, swing: 90, bars: [ii, bII7, Imaj7, Imaj7] },
    { id: 'climb', group: 'Pop', name: 'Gentle climb (I–iii–IV–V)', feel: 'pop', bpm: 88, swing: 0, bars: [k('I', 'maj'), k('III', 'min'), k('IV', 'maj'), k('V', 'maj')] },
    { id: 'fallRise', group: 'Pop', name: 'Falling and rising (vi–V–IV–V)', feel: 'pop', bpm: 94, swing: 0, bars: [k('VI', 'min'), k('V', 'maj'), k('IV', 'maj'), k('V', 'maj')] },
    { id: 'openEnd', group: 'Pop', name: 'Open-ended chorus (IV–I–V–vi)', feel: 'pop', bpm: 96, swing: 0, bars: [k('IV', 'maj'), k('I', 'maj'), k('V', 'maj'), k('VI', 'min')] },
    { id: 'wistful', group: 'Pop', name: 'Wistful ballad (I–iii–IV–iv)', feel: 'ballad', bpm: 70, swing: 0, bars: [k('I', 'maj'), k('III', 'min'), k('IV', 'maj'), c('IV', 'min', 'melodic')] },
    { id: 'rockClassic', group: 'Rock', name: 'Classic rock (I–V–IV–I)', feel: 'rock', bpm: 108, swing: 0, bars: [k('I', 'maj'), k('V', 'maj'), k('IV', 'maj'), k('I', 'maj')] },
    { id: 'rockRiff', group: 'Rock', name: 'Bluesy riff (I–♭III–IV–I)', feel: 'rock', bpm: 104, swing: 0, bars: [k('I', 'maj', 'mixolydian'), k('bIII', 'maj', 'minor'), k('IV', 'maj', 'mixolydian'), k('I', 'maj', 'mixolydian')] },
    { id: 'rockFinish', group: 'Rock', name: 'Big finish (♭VI–♭VII–I)', feel: 'rock', bpm: 100, swing: 0, bars: [k('bVI', 'maj', 'minor'), k('bVII', 'maj', 'minor'), k('I', 'maj'), k('I', 'maj')] },
    { id: 'rockRoad', group: 'Rock', name: 'Road song (I–V–♭VII–IV)', feel: 'rock', bpm: 110, swing: 0, bars: [k('I', 'maj'), k('V', 'maj'), k('bVII', 'maj', 'mixolydian'), k('IV', 'maj', 'mixolydian')] },
    { id: 'rockMoody', group: 'Rock', name: 'Moody rock (i–♭III–♭VII–IV)', minor: true, feel: 'rock', bpm: 92, swing: 0, bars: [k('I', 'min', 'dorian'), k('bIII', 'maj', 'dorian'), k('bVII', 'maj', 'dorian'), k('IV', 'maj', 'dorian')] },
    { id: 'amen', group: 'Gospel', name: 'Amen (I–IV–I–V7)', feel: 'gospel', bpm: 70, swing: 60, bars: [k('I', 'maj'), k('IV', 'maj'), k('I', 'maj'), V] },
    { id: 'circleHome', group: 'Gospel', name: 'Circle home (vi–ii–V–I)', feel: 'gospel', bpm: 72, swing: 60, bars: [vi, ii, V, k('I', 'maj')] },
    { id: 'walkUp', group: 'Gospel', name: 'Walk-up (ii–V–iii–vi)', feel: 'gospel', bpm: 72, swing: 60, bars: [ii, V, iii, vi] },
    { id: 'preacher', group: 'Gospel', name: 'Preacher’s turn (viiø–III7–vi–I7)', feel: 'gospel', bpm: 68, swing: 60, bars: [c('VII', 'm7b5', 'locrian'), III7, vi, c('I', '7', 'mixolydian')] },
    { id: 'praise', group: 'Gospel', name: 'Praise build (IV–♯IVdim–I–VI7)', feel: 'gospel', bpm: 76, swing: 60, bars: [c('IV', 'maj', 'lydian'), c('#IV', 'dim7', 'harmonic', 'half'), k('I', 'maj'), VI7] },
    { id: 'funkTwo', group: 'Funk', name: 'Two-chord funk (I7–IV7)', feel: 'funk', bpm: 98, swing: 20, bars: [I7, IV7] },
    { id: 'funkStrut', group: 'Funk', name: 'Minor strut (i7–♭VII7)', minor: true, feel: 'funk', bpm: 94, swing: 20, bars: [c('I', 'm7', 'minor'), c('bVII', '7', 'mixolydian')] },
    { id: 'smooth', group: 'Funk', name: 'Smooth groove (ii7–V7)', feel: 'funk', bpm: 86, swing: 20, bars: [ii, V] },
    { id: 'neoSoul', group: 'Funk', name: 'Neo-soul (IV–III7–vi–I7)', feel: 'funk', bpm: 76, swing: 20, bars: [IVmaj7, III7, vi, c('I', '7', 'mixolydian')] },
    { id: 'darkSoul', group: 'Funk', name: 'Dark soul (i–♭VI–♭VII–i)', minor: true, feel: 'funk', bpm: 82, swing: 20, bars: [c('I', 'm7', 'minor'), c('bVI', 'maj7', 'lydian'), k('bVII', 'maj', 'minor'), c('I', 'm7', 'minor')] },
    { id: 'salsa', group: 'Latin', name: 'Salsa (I–V7–V7–I)', feel: 'latin', bpm: 104, swing: 0, bars: [k('I', 'maj'), V, V, k('I', 'maj')] },
    { id: 'samba', group: 'Latin', name: 'Samba (I–VI7–ii–V7)', feel: 'latin', bpm: 116, swing: 0, bars: [Imaj7, VI7, ii, V] },
    { id: 'tango', group: 'Latin', name: 'Tango (i–V7–V7–i)', minor: true, feel: 'latin', bpm: 100, swing: 0, bars: [k('I', 'min', 'minor'), V7m, V7m, k('I', 'min', 'minor')] },
    { id: 'latinPop', group: 'Latin', name: 'Latin pop (i–iv–♭VII–♭III)', minor: true, feel: 'latin', bpm: 96, swing: 0, bars: [k('I', 'min', 'minor'), k('IV', 'min', 'minor'), k('bVII', 'maj', 'minor'), k('bIII', 'maj', 'minor')] },
    { id: 'bossaMinor', group: 'Bossa nova', name: 'Minor bossa', minor: true, feel: 'latin', bpm: 108, swing: 0, bars: [...x(2, c('I', 'm7', 'minor')), ...x(2, c('IV', 'm7', 'dorian')), c('II', 'm7b5', 'locrian'), V7m, ...x(2, c('I', 'm7', 'minor'))] },
    { id: 'bossaDown', group: 'Bossa nova', name: 'Stepping down (iii–♭IIIdim–ii–V)', feel: 'latin', bpm: 104, swing: 0, bars: [iii, c('bIII', 'dim7', 'harmonic', 'half'), ii, V] },
    { id: 'bossaUp', group: 'Bossa nova', name: 'Stepping up (I–♯Idim–ii–V)', feel: 'latin', bpm: 108, swing: 0, bars: [Imaj7, c('#I', 'dim7', 'harmonic', 'half'), ii, V] },
    { id: 'bossaSunset', group: 'Bossa nova', name: 'Sunset (I–I–iv–♭VII7)', feel: 'latin', bpm: 100, swing: 0, bars: [Imaj7, Imaj7, c('IV', 'm7', 'dorian'), c('bVII', '7', 'lydianDom')] },
    { id: 'bossaSlide', group: 'Bossa nova', name: 'Half-step slide (I–I–ii–♭II7)', feel: 'latin', bpm: 108, swing: 0, bars: [Imaj7, Imaj7, ii, bII7] },
    { id: 'bossaSway', group: 'Bossa nova', name: 'Minor sway (i–IV7–♭VI–V7)', minor: true, feel: 'latin', bpm: 104, swing: 0, bars: [c('I', 'm7', 'dorian'), c('IV', '7', 'mixolydian'), c('bVI', 'maj7', 'lydian'), V7m] },
    { id: 'bossaLong', group: 'Bossa nova', name: 'Long way home (ii–V–iii–VI–ii–V–I)', feel: 'latin', bpm: 112, swing: 0, bars: [ii, V, iii, VI7, ii, V, Imaj7, Imaj7] }
  ];

  const MAJOR_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'].map(note);
  const MINOR_KEYS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'].map(note);
  const keyNote = (prog, keyPc) => (prog.minor ? MINOR_KEYS : MAJOR_KEYS)[keyPc];
  const same = (a, b) => a.length === b.length && a.every(p => b.includes(p));

  function buildChord(spec, key, minor) {
    let rootNote = simpleRoot(add(key, DEGREES[spec.deg]));
    // A minor chord a half step up reads more easily in sharps: C♯m7, not D♭m7.
    if (spec.deg === 'bII' && spec.q === 'm7' && ['D♭', 'G♭', 'A♭'].includes(name(rootNote))) rootNote = { l: (rootNote.l + 6) % 7, a: 1 };
    const type = CHORDS[spec.q];
    const tones = type.iv.map(iv => add(rootNote, iv)), pcs = tones.map(pc);
    const from = spec.from === 'key' ? key : spec.from === 'fourth' ? simpleRoot(add(rootNote, [3, 5])) : spec.from === 'half' ? simpleRoot(add(rootNote, [1, 1])) : rootNote;
    const sc = SCALES[spec.sc], notes = sc.iv.map(iv => add(from, iv)), scalePcs = notes.map(pc);
    const blue = spec.blue ? BLUE.map(iv => add(key, iv)).filter(n => !scalePcs.includes(pc(n))) : [];
    const home = SCALES[minor ? 'minor' : 'major'], homePcs = home.iv.map(iv => pc(add(key, iv)));
    const label = `${name(from)} ${sc.label}`, homeLabel = `${name(key)} ${home.label}`;
    return {
      root: rootNote, symbol: name(rootNote) + type.sym, tones, pcs, targets: tones.slice(0, 3),
      scaleName: label, scale: notes, scalePcs, blue, bluePcs: blue.map(pc),
      sameAs: label !== homeLabel && same(scalePcs, homePcs) ? homeLabel : ''
    };
  }

  function build(id, keyPc) {
    const prog = PROGRESSIONS.find(p => p.id === id) || PROGRESSIONS[0], key = keyNote(prog, keyPc);
    return { prog, key, keyName: name(key) + (prog.minor ? ' minor' : ''), bars: prog.bars.map(b => buildChord(b, key, prog.minor)) };
  }

  // How a played note relates to a chord.
  function classify(p, chord) {
    p = mod(p, 12);
    if (chord.targets.some(n => pc(n) === p)) return 'target';
    if (chord.pcs.includes(p) || chord.scalePcs.includes(p)) return 'scale';
    return chord.bluePcs.includes(p) ? 'blue' : 'outside';
  }
  function nameIn(p, chord, key) {
    p = mod(p, 12);
    const hit = [...chord.tones, ...chord.scale, ...chord.blue].find(n => pc(n) === p);
    return name(hit || (key.a < 0 || key.l === 3 ? ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'].map(note) : PLAIN)[p]);
  }
  // Compare held keys with a chord, in any octave or inversion.
  function checkChord(heldPcs, chord) {
    const held = [...new Set(heldPcs.map(p => mod(p, 12)))];
    const missing = chord.pcs.filter(p => !held.includes(p)), extra = held.filter(p => !chord.pcs.includes(p));
    return { ok: !missing.length && !extra.length, missing, extra };
  }
  // Pick the inversion that moves least from the last one.
  function voicing(chord, prev, lo = 52, hi = 72) {
    const centre = prev && prev.length ? prev.reduce((a, b) => a + b) / prev.length : 61;
    let best, dist = Infinity;
    for (let inv = 0; inv < chord.pcs.length; inv++) for (let start = lo; start < lo + 12; start++) {
      if (mod(start, 12) !== chord.pcs[inv]) continue;
      const v = [start];
      for (let i = 1; i < chord.pcs.length; i++) { let n = v[i - 1] + 1; while (mod(n, 12) !== chord.pcs[(inv + i) % chord.pcs.length]) n++; v.push(n); }
      const d = Math.abs(v.reduce((a, b) => a + b) / v.length - centre);
      if (v[v.length - 1] <= hi && d < dist) { best = v; dist = d; }
    }
    return best;
  }
  return { PROGRESSIONS, build, buildChord, classify, nameIn, checkChord, voicing, keyNote, name, pc, mod };
});

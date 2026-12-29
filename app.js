{
const $ = id => document.getElementById(id), KEY = 'chord-loops';
const state = { prog: 'blues12', key: 0, bpm: 84, swing: 100, mode: 'solo', parts: { drums: true, bass: true, comp: true }, level: 0.8, show: 'all', octaves: 2, low: 60, view: 'loops', tune: null, tempos: {}, repeat: false, tuneStyle: 'Any', mood: 'Any' };
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY)) || {}); delete state.delay; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };

// A loop is one progression over and over. A song has parts (song.sections), and each of its bars knows its part.
const inSong = () => state.view === 'songs' && !!state.tune;
const compose = () => inSong() ? Songs.build(state.tune, state.key) : Theory.build(state.prog, state.key);
const whole = { from: 0, get to() { return song.bars.length; } }, part = (i = at) => song.bars[i].sec || whole;
const nextBar = i => { const p = part(i); return i + 1 < p.to ? i + 1 : !song.sections || state.repeat ? p.from : i + 1 < song.bars.length ? i + 1 : -1; };
// In a solo she always improvises, and the backing piano comes back in even if she is playing the chords elsewhere.
const soloing = (i = at) => part(i).type === 'solo', mode = () => soloing() ? 'solo' : state.mode;
let coming = 0; const parts = () => state.mode === 'chords' && soloing(coming) ? { ...state.parts, comp: true } : state.parts;

let song, at = 0, playing = false, marks = [], tally, last, queue = [], lock = null;
const held = new Map(); // midi -> how to stop it
const fresh = () => ({ target: 0, scale: 0, blue: 0, outside: 0 });
const band = new Band(() => ({ ...state, parts: parts(), song, nextBar }), b => { queue.push(b); if (b.end) return; if (b.beat === 0 && song.sections) { coming = b.bar; band.mix(0.005); } followTake(b); }, shift => { queue.forEach(q => q.time += shift); if (rec && rec.t0 !== null) rec.t0 += shift; renewals++; });
const chord = () => song.bars[at], next = () => song.bars[Math.max(0, nextBar(at))];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const say = (...bits) => $('feedback').replaceChildren(...bits.map(b => typeof b === 'string' ? b : el('span', b[1], b[0])));
const list = ns => ns.map(Theory.name).join(', ').replace(/, ([^,]*)$/, ' and $1');

// Menus
const groups = [...new Set(Theory.PROGRESSIONS.map(p => p.group))];
$('prog').append(...groups.map(g => { const o = document.createElement('optgroup'); o.label = g; o.append(...Theory.PROGRESSIONS.filter(p => p.group === g).map(p => new Option(p.name, p.id))); return o; }));
function keyMenu() { $('key').replaceChildren(...Array.from({ length: 12 }, (_, i) => new Option(Theory.name(Theory.keyNote(song.prog, i)) + (song.prog.minor ? ' minor' : ''), i))); $('key').value = state.key; }

// Chart
let shownPart = null;
function drawChart() {
  const p = shownPart = part(); if (!song.sections) { $('style').textContent = song.prog.group; $('songName').textContent = `${song.prog.name}, key of ${song.keyName}`; } else $('style').textContent = p.name;
  $('chart').classList.toggle('long', p.to - p.from > 12);
  $('chart').replaceChildren(...song.bars.slice(p.from, p.to).map((c, n) => { const i = p.from + n; const b = el('button', '', c.symbol); b.append(el('b'), el('small')); b.onclick = () => { if (rec || listening) return; if (playing) { band.jump(i); return; } at = i; marks = []; render(); tryChord(); }; return b; }));
}
function markChart(beat = -1) {
  if (part() !== shownPart) drawChart(); const base = part().from;
  [...$('chart').children].forEach((b, n) => { const i = base + n; const look = [i === at, i === at && beat, marks[i], i].join(); if (b.look === look) return; b.look = look; b.className = (i === at ? 'on ' : '') + (marks[i] || ''); b.style.setProperty('--w', beat < 0 ? '0%' : (beat + 1) * 25 + '%'); b.lastChild.textContent = marks[i] === 'hit' ? '✓' : marks[i] === 'miss' ? '–' : ''; b.setAttribute('aria-label', `Bar ${n + 1}, ${song.bars[i].symbol}`); });
  if (song.sections) markMap(beat);
}

// Song map: every part in order, how far through this one she is, and what comes next.
function drawMap() {
  document.body.classList.toggle('song', state.view === 'songs'); $('view').textContent = state.view === 'songs' ? 'Loops' : 'Songs'; if (!song.sections) return;
  $('map').replaceChildren(...song.sections.map(p => { const b = el('button', p.type === 'solo' ? 'solo' : '', p.name); b.append(el('b')); b.disabled = !!(rec || listening); b.onclick = () => { if (playing) { band.jump(p.from); return; } at = p.from; marks = []; render(); }; return b; }));
}
function markMap(beat) {
  const p = part(), left = p.to - at, after = song.sections[p.n + 1];
  [...$('map').children].forEach((b, i) => { b.setAttribute('aria-current', i === p.n); b.classList.toggle('soon', i === p.n + 1 && left <= 2 && playing && !state.repeat); b.style.setProperty('--w', i === p.n && beat >= 0 ? `${((at - p.from) * 4 + beat + 1) * 25 / (p.to - p.from)}%` : '0%'); });
  const m = $('map'), b = m.children[p.n]; if (b && m.scrollWidth > m.clientWidth && b !== m.seen) { m.seen = b; m.scrollLeft = b.offsetLeft - m.offsetLeft - m.clientWidth / 3; }
  $('songName').textContent = state.repeat ? 'Repeating' : !after ? 'The last part' : !playing || left > 4 ? `Then ${after.name}` : left > 1 ? `${after.name} in ${left} bars` : `${after.name} next`;
}

// Staff
const CLEF = 'M314 801Q300 854 291 906Q282 958 282 1012Q282 1059 288 1100Q295 1142 307 1177Q320 1217 341 1252Q362 1288 386 1311Q409 1334 427 1334Q451 1334 493 1249Q514 1206 524 1156Q534 1106 534 1049Q534 978 515 908Q496 837 460 775Q423 713 372 666L407 498Q422 500 432 501Q442 502 447 502Q508 502 556 468Q604 433 632 377Q661 321 661 254Q661 177 622 116Q582 54 503 25Q508 8 532 -117Q538 -147 541 -164Q544 -182 545 -195Q546 -208 546 -225Q546 -275 522 -314Q497 -354 456 -376Q414 -398 363 -398Q311 -398 271 -378Q231 -359 208 -324Q185 -290 185 -245Q185 -197 212 -165Q238 -133 287 -133Q329 -133 356 -164Q382 -194 382 -236Q382 -272 357 -299Q332 -326 292 -326H282Q308 -365 364 -365Q433 -365 472 -320Q511 -275 511 -205Q511 -188 507 -160Q503 -131 493 -91Q483 -51 478 -25Q472 1 470 12Q436 2 390 2Q304 2 222 52Q142 102 96 184Q50 266 50 361Q50 451 91 530Q132 609 192 675Q253 741 314 801ZM341 826Q364 838 390 870Q416 903 440 945Q464 987 479 1030Q494 1072 494 1106Q494 1142 483 1163Q472 1184 445 1184Q421 1184 398 1162Q376 1140 358 1104Q341 1067 331 1022Q321 977 321 930Q321 898 328 872Q334 846 341 826ZM495 55Q593 97 593 227Q593 270 571 306Q549 341 512 362Q475 383 429 383ZM398 379Q371 373 347 354Q323 334 308 306Q294 279 294 248Q294 223 307 196Q320 170 339 154Q352 142 365 136Q380 129 380 123Q380 120 370 117Q332 126 302 151Q271 176 254 212Q236 247 236 287Q236 330 254 370Q271 410 302 442Q334 474 374 490L345 641Q229 547 174 456Q120 366 120 277Q120 212 154 156Q188 100 247 66Q306 31 380 31Q400 31 420 35Q441 39 464 45Z';
const FLAT = 'M50 615H81V225Q118 262 165 262Q197 262 223 240Q249 219 249 178Q249 146 230 119Q211 92 179 65L110 6Q91 -10 76 -26Q61 -41 50 -55ZM81 12Q107 40 125 64Q143 87 153 105Q164 124 170 140Q175 156 175 170Q175 198 162 210Q149 223 134 223Q118 223 102 212Q87 200 81 180Z';
const SHARP = 'M97 46V189L50 177V277L97 290V486H128V298L195 314V509H226V322L275 333V234L226 220V77L275 89V-14L226 -26V-214H195V-34L128 -52V-247H97V-59L50 -71V32ZM195 70V214L128 197V54Z';
let drawn = '';
function drawStaff() {
  const want = `${chord().symbol} ${next().symbol}`; if (want === drawn) return; drawn = want;
  const base = 92, gap = 10, y = step => base - (step - 30) * gap / 2, glyph = (d, x, yy) => `<path d="${d}" transform="translate(${x} ${yy}) scale(.04 -.04)"/>`; // step 30 = E above middle C
  let s = '';
  for (let i = 0; i < 5; i++) s += `<path d="M4 ${base - i * gap}H326" stroke="#a59b88"/>`;
  s += glyph(CLEF, 4, base) + `<path d="M196 ${base - 40}V${base}" stroke="#a59b88"/>`;
  [[chord(), 66, 1], [next(), 212, 0.42]].forEach(([c, x0, op], n) => {
    const root = c.tones[0].l + 28;
    s += `<g opacity="${op}"><text x="${x0}" y="20" fill="#1c1712">${n ? 'Next: ' : ''}${c.symbol}</text>`;
    c.tones.forEach((t, i) => {
      let st = root + i * 2; while ((st - t.l) % 7) st += (t.l - st % 7 + 7) % 7 === 1 ? 1 : -1;
      const yy = y(st), x = x0 + 52, col = !n && c.targets.includes(t) ? '#8a5a0c' : '#1c1712';
      for (let l = 28; l >= st; l -= 2) s += `<path d="M${x - 11} ${y(l)}h22" stroke="#1c1712"/>`;
      for (let l = 40; l <= st; l += 2) s += `<path d="M${x - 11} ${y(l)}h22" stroke="#1c1712"/>`;
      s += `<ellipse cx="${x}" cy="${yy}" rx="7.4" ry="4.7" fill="${col}"/><ellipse cx="${x}" cy="${yy}" rx="3.2" ry="3.9" transform="rotate(-32 ${x} ${yy})" fill="#fbf6ea"/>`;
      if (t.a) s += `<g fill="${col}">${glyph(t.a < 0 ? FLAT : SHARP, x - 24 - (i % 2) * 12, t.a < 0 ? yy + 4.5 : yy + 5.5)}</g>`;
    });
    s += '</g>';
  });
  $('staff').innerHTML = s;
  $('staff').setAttribute('aria-label', `${chord().symbol}: ${chord().tones.map(Theory.name).join(', ')}. Next: ${next().symbol}`);
}

// Keyboard
const BLACK = [1, 3, 6, 8, 10], keyEls = new Map();
function drawKeys() {
  releaseAll(); keyEls.clear(); const lo = state.low, hi = lo + state.octaves * 12, whites = [];
  for (let m = lo; m <= hi; m++) if (!BLACK.includes(m % 12)) whites.push(m);
  const w = 100 / whites.length, out = [];
  for (let m = lo; m <= hi; m++) {
    const black = BLACK.includes(m % 12), k = el('div', black ? 'bk' : 'w'); k.dataset.m = m; k.append(el('i'));
    if (black) { const i = whites.indexOf(m - 1) + 1; k.style.left = `${i * w - w * 0.31}%`; k.style.width = `${w * 0.62}%`; }
    keyEls.set(m, k); out.push(k);
  }
  $('keys').replaceChildren(...out); $('size').textContent = state.octaves === 2 ? 'Show 3 octaves' : 'Show 2 octaves';
  $('down').disabled = lo <= 36; $('up').disabled = hi >= 96; colourKeys();
}
function colourKeys() {
  const c = chord();
  for (const [m, k] of keyEls) {
    let kind = Theory.classify(m, c); const mine = c.pcs.includes(m % 12);
    if (mode() === 'chords') kind = mine ? 'target' : 'outside';
    if (kind === 'outside' || state.show === 'none' || (state.show === 'target' && kind !== 'target')) kind = '';
    const label = kind ? Theory.nameIn(m, c, song.key) : ''; if (k.shown === kind + label) continue; k.shown = kind + label;
    k.classList.remove('target', 'scale', 'blue'); if (kind) k.classList.add(kind);
    k.firstChild.textContent = label;
  }
}
function render(beat) {
  markChart(beat); drawStaff(); colourKeys(); const c = chord(), chords = mode() === 'chords';
  $('scaleName').textContent = chords ? `${c.symbol}: ${c.tones.map(Theory.name).join(' ')}` : c.scaleName + (c.blue.length ? ' plus blues notes' : '');
  $('scaleText').replaceChildren(...(chords ? ['Hold these together, in any order.'] : ['Aim for ', el('b', '', list(c.targets)), '.' + (c.sameAs ? ` Same notes as ${c.sameAs}.` : '')]));
  $('blueKey').hidden = chords || !song.bars.some(b => b.blue.length); document.querySelector('.k.scale').parentNode.hidden = chords;
  document.querySelector('.k.target').parentNode.lastChild.textContent = chords ? 'Chord' : 'Target';
}

// Playing notes. A MIDI piano can call noteOn and noteOff later in the same way.
const now = () => band.ctx ? band.ctx.currentTime : 0;
function noteOn(m) {
  if (held.has(m)) return;
  held.set(m, band.keyDown(m)); // sound first, then everything on screen
  if (rec && rec.t0 !== null) { const n = [m, position(), 0]; rec.notes.push(n); rec.open.set(m, n); }
  let c = chord(), kind = Theory.classify(m, c);
  // Playing just ahead of a change counts for the coming chord.
  const change = queue.find(q => q.beat === 0 && q.time > now());
  if (playing && change && change.time - now() < 0.15) { const n = song.bars[change.bar], k2 = Theory.classify(m, n), order = ['target', 'scale', 'blue', 'outside']; if (order.indexOf(k2) < order.indexOf(kind)) { c = n; kind = k2; } }
  if (mode() === 'chords') kind = chord().pcs.includes(m % 12) ? 'target' : 'outside';
  const k = keyEls.get(m); if (k) k.classList.add('down', 'p-' + kind);
  if (mode() === 'chords') return tryChord();
  if (playing && tally && !listening) tally[kind]++;
  const text = { target: `target note of ${c.symbol}`, scale: c.pcs.includes(m % 12) ? `in the ${c.symbol} chord` : 'in the scale', blue: 'blues note', outside: 'outside the scale, fine in passing' }[kind];
  say([Theory.nameIn(m, c, song.key), kind], ': ' + text);
}
function noteOff(m) { const stop = held.get(m); if (!stop) return; stop(); held.delete(m); endNote(m); const k = keyEls.get(m); if (k) k.classList.remove('down', 'p-target', 'p-scale', 'p-blue', 'p-outside'); }
function releaseAll() { [...held.keys()].forEach(noteOff); touches.clear(); }
function tryChord() {
  if (mode() !== 'chords' || !held.size) return;
  const c = chord(), r = Theory.checkChord([...held.keys()], c), names = ps => ps.map(p => Theory.nameIn(p, c, song.key)).join(' and ');
  if (r.ok) { marks[at] = 'hit'; markChart(beatNow); say([`${c.symbol} is right`, 'target']); }
  else if (r.extra.length) say([`${names(r.extra)} ${r.extra.length > 1 ? "aren't" : "isn't"} in ${c.symbol}`, 'outside']);
  else say(`Add ${names(r.missing)}`);
}
const touches = new Map(), keyAt = e => { const k = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#keys > div'); return k ? +k.dataset.m : null; };
const pressed = m => [...touches.values()].includes(m);
$('keys').addEventListener('pointerdown', e => { e.preventDefault(); if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId); const m = keyAt(e);
  if (e.isPrimary && touches.size) { touches.forEach(noteOff); touches.clear(); } // the first finger down: anything still held is a lift the iPad never reported
  if (m !== null) { if (held.has(m)) noteOff(m); touches.set(e.pointerId, m); noteOn(m); } });
addEventListener('pointermove', e => { if (!touches.has(e.pointerId)) return; const m = keyAt(e), old = touches.get(e.pointerId); if (m === null || m === old) return; touches.set(e.pointerId, m); if (!pressed(old)) noteOff(old); noteOn(m); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { const m = touches.get(e.pointerId); if (m === undefined) return; touches.delete(e.pointerId); if (!pressed(m)) noteOff(m); });
// Once no finger is on the screen, no key should still be down.
let fingers = 0;
for (const t of ['touchstart', 'touchend', 'touchcancel']) addEventListener(t, e => { fingers = e.touches?.length || 0; if (!fingers && touches.size) setTimeout(() => { if (!fingers) { touches.forEach(noteOff); touches.clear(); } }, 50); }, true);
for (const t of ['touchstart', 'touchmove']) $('keys').addEventListener(t, e => e.preventDefault(), { passive: false });
addEventListener('contextmenu', e => { if (!inField(e)) e.preventDefault(); });
const QWERTY = 'awsedftgyhujkolp;', inField = e => /SELECT|INPUT/.test(e.target.tagName);
addEventListener('keydown', e => { if (e.repeat || e.metaKey || e.ctrlKey || inField(e)) return; if (e.code === 'Space' && e.target === document.body) { e.preventDefault(); toggle(); } const i = QWERTY.indexOf(e.key); if (i >= 0) noteOn(state.low + i); });
addEventListener('keyup', e => { const i = QWERTY.indexOf(e.key); if (i >= 0) noteOff(state.low + i); });
addEventListener('blur', releaseAll);

// Following the band
let beatNow = -1;
function onBeat(b) {
  if (b.end) return finish();
  beatNow = b.beat; if (rec) $('rec').lastChild.textContent = clock(Math.max(0, b.count) * b.len);
  if (listening && b.count >= listening.beats) return stop();
  if (b.beat < 0) { at = b.bar; render(-1); say(`Count in: ${b.beat + 5}`); return; }
  if (b.beat > 0) return markChart(b.beat);
  if (mode() === 'chords' && started && !marks[at]) marks[at] = 'miss';
  if (b.bar === part(b.bar).from) { const told = started && endLoop(); if (song.sections && !listening) introduce(b.bar, told); }
  at = b.bar; marks[at] = ''; started = true; render(0);
  if (mode() === 'chords' && held.size) tryChord();
}
let started = false;
function endLoop() {
  if (listening) return false;
  const p = part(), when = p.name || 'Last time through';
  if (mode() === 'chords') { const n = marks.slice(p.from, p.to).filter(m => m === 'hit').length; say(`${when}: ${n} of ${p.to - p.from} chords`); marks = []; return true; }
  else { const { target: t, scale: s, blue: b, outside: o } = tally; if (t + s + b + o) say(`${when}: `, [`${t} target`, 'target'], `, ${s + b} scale${b ? ' and blues' : ''}, `, [`${o} outside`, 'outside']); tally = fresh(); return t + s + b + o > 0; }
}
// What to try in a part she has just reached. A result from the part before stays up instead, except going into a solo.
const TIPS = { intro: 'Intro: listen for the feel.', verse: 'Verse: keep it simple, the band is lighter here.', pre: 'Pre-chorus: build it up.', chorus: 'Chorus: play out, the band is at its fullest.', bridge: 'Bridge: something new. Watch the chords.', solo: 'Solo: this one is yours. The band leaves you room.', end: 'Ending: land on the last chord and let it ring.' };
function introduce(bar, told) { const p = part(bar); if (!told || (p.type === 'solo' && part() !== p)) say(TIPS[p.type]); }
function finish() { const quiet = rec || listening, t = song.prog.name; stop(true); if (!quiet) say(['The end.', 'target'], ` That was ${t}. Play it again, or tap New song.`); }
function frame() {
  if (playing) { const t = now(); while (queue.length && queue[0].time <= t) onBeat(queue.shift()); }
  requestAnimationFrame(frame);
}
async function start(bar = song.sections ? part().from : at, countIn = true) {
  coming = bar;
  try { await Promise.race([band.wake(), new Promise(r => setTimeout(r, 500))]); } catch (e) {} // older iPads can leave this hanging
  queue = []; marks = []; tally = fresh(); started = false; playing = true; band.start(bar, countIn); buttons(); panel();
  try { lock = await navigator.wakeLock?.request('screen'); } catch (e) {}
}
function stop(ended = false) {
  const wasRec = rec, wasListening = listening, end = wasRec && wasRec.t0 !== null ? position() : 0;
  releaseAll(); band.stop(); playing = false; queue = []; beatNow = -1; marks = []; rec = listening = null; lit.forEach(clearTimeout); lit.clear(); keyEls.forEach(k => k.classList.remove('down', 'p-target', 'p-scale', 'p-blue', 'p-outside'));
  if (wasRec) keepTake(wasRec, end); else if (wasListening) { apply(wasListening.before); say(`That was ${wasListening.name}.`); } else say('Stopped. Tap any chord to look at it and try notes.');
  if (ended === true) at = 0;
  render(); buttons(); try { lock?.release(); } catch (e) {}
}
const toggle = () => playing ? stop() : start();
function buttons() {
  $('play').textContent = playing ? 'Stop' : 'Play'; $('play').setAttribute('aria-pressed', playing);
  $('rec').setAttribute('aria-pressed', !!rec); if (!rec) $('rec').lastChild.textContent = 'Record';
  // Tempo, key and progression stay put while recording or listening, so the notes and band line up.
  for (const id of ['prog', 'key', 'bpm', 'slower', 'faster', 'tap', 'swing', 'mSolo', 'mChords', 'view', 'tuneStyle', 'mood', 'newSong', 'repeat']) $(id).disabled = !!(rec || listening);
  document.querySelectorAll('[data-part]').forEach(b => b.disabled = !!rec); [...$('map').children].forEach(b => b.disabled = !!(rec || listening)); drawTakes();
}

// Recording. A take keeps the notes, timed in beats, plus the band settings, so it is tiny and needs no microphone.
const TAKES = 'chord-loops-takes', SETTINGS = ['prog', 'key', 'bpm', 'swing', 'mode', 'parts', 'octaves', 'low', 'view', 'tune', 'repeat'], lit = new Map();
let takes = [], rec = null, listening = null, kept = true;
try { takes = JSON.parse(localStorage.getItem(TAKES)) || []; } catch (e) {}
const saveTakes = () => { try { localStorage.setItem(TAKES, JSON.stringify(takes)); kept = true; } catch (e) { kept = false; } };
const settings = () => JSON.parse(JSON.stringify(Object.fromEntries(SETTINGS.map(k => [k, state[k]]))));
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const round = v => Math.round(v * 1000) / 1000, position = () => round((now() - rec.t0) * rec.set.bpm / 60);
function endNote(m) { const n = rec?.open.get(m); if (n) { n[2] = round(Math.max(0.05, position() - n[1])); rec.open.delete(m); } }
function apply(s) { releaseAll(); Object.assign(state, { view: 'loops', repeat: false }, s); song = compose(); at = 0; marks = []; keyMenu(); drawMap(); drawChart(); drawKeys(); render(); sync(); }
async function record() {
  if (rec) return stop();
  if (playing) stop();
  at = song.sections && state.repeat ? part().from : 0; const set = settings(); if (!song.sections) delete set.tune;
  rec = { t0: null, notes: [], open: new Map(), set, from: at }; await start(at);
}
function keepTake(r, end) {
  const notes = r.notes.filter(n => n[1] >= -4);
  if (!notes.length) return say('Nothing was played, so there is no recording to keep.');
  const n = takes.reduce((m, t) => Math.max(m, t.n), 0) + 1, beats = Math.ceil(Math.max(end, ...notes.map(x => x[1] + x[2])) - 0.05);
  takes.unshift({ n, name: `Recording ${n}`, at: Date.now(), song: `${song.prog.name}${song.sections ? ` (${song.prog.group} song)` : ''}, ${song.keyName}`, beats: Math.max(1, beats), notes, set: r.set, from: r.from });
  saveTakes(); if ($('takes').hidden) panel('takesBtn', 'takes');
  say([`Recording ${n} saved.`, 'target'], kept ? ' Tap Listen to hear it, or Rename to give it a name.' : ' It will be lost when you close the app, because this app cannot save here.');
}
async function listen(t) {
  if (playing) stop();
  const before = settings(); apply(t.set); listening = { ...t, before }; say(`Listening to ${t.name}`);
  await start(t.from || 0, t.notes.some(n => n[1] < -0.1)); // count in only if there were pick-up notes
}
function followTake(b) {
  if (rec && rec.t0 === null) rec.t0 = b.time - b.count * b.len;
  if (!listening) return;
  for (const [m, pos, dur] of listening.notes) {
    const p = pos < 0 && band.first === 0 ? 0 : pos; if (p < b.count || p >= b.count + 1) continue;
    const t = b.time + (p - b.count) * b.len, secs = Math.max(0.08, dur * b.len), wait = (t - now()) * 1000;
    band.piano(m, t, 0.8, secs, band.bus.take);
    const id = `${m}@${pos}`; lit.set(id, setTimeout(() => { const k = keyEls.get(m), kind = Theory.classify(m, chord()); k?.classList.add('down', 'p-' + kind); lit.set(id, setTimeout(() => { lit.delete(id); if (!held.has(m)) k?.classList.remove('down', 'p-target', 'p-scale', 'p-blue', 'p-outside'); }, secs * 1000)); }, Math.max(0, wait)));
  }
}
function drawTakes() {
  $('takesBtn').textContent = takes.length ? `Recordings (${takes.length})` : 'Recordings';
  if (!takes.length) return $('takes').replaceChildren(el('p', '', 'No recordings yet. Press Record, wait for the four-beat count, and play. Press it again when you finish.'));
  $('takes').replaceChildren(...takes.map(t => {
    const row = el('div'), p = el('p', '', t.name), go = el('button', '', listening?.n === t.n ? 'Stop' : 'Listen'), del = el('button', '', 'Delete');
    p.append(el('small', '', `${t.song}, ${clock(t.beats * 60 / t.set.bpm)}, ${new Date(t.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`));
    go.setAttribute('aria-pressed', listening?.n === t.n); go.disabled = del.disabled = !!rec; if (listening?.n === t.n) del.disabled = true;
    go.onclick = () => listening?.n === t.n ? stop() : listen(t);
    del.onclick = () => { if (del.textContent === 'Delete') { del.textContent = 'Delete for good?'; setTimeout(() => { del.textContent = 'Delete'; }, 4000); return; } takes = takes.filter(x => x !== t); saveTakes(); drawTakes(); };
    const ren = el('button', '', 'Rename'); ren.dataset.typing = ''; ren.disabled = !!rec; ren.onclick = () => rename(t, row, p, ren);
    row.append(p, go, ren, del); return row;
  }));
}
// Type a new name in place. Enter, Save or tapping elsewhere keeps it; an empty name leaves the old one.
function rename(t, row, p, button) {
  const form = el('form'), box = el('input'), ok = el('button', '', 'Save'); let open = true;
  box.value = t.name; box.maxLength = 40; box.enterKeyHint = 'done'; box.autocomplete = 'off'; box.setAttribute('aria-label', `New name for ${t.name}`); ok.type = 'submit';
  const close = keep => {
    if (!open) return; open = false; const name = box.value.trim().replace(/\s+/g, ' ');
    if (keep && name && name !== t.name) { t.name = name; saveTakes(); say('Renamed to ', [name, 'target'], kept ? '.' : ', but this app cannot save here, so it will be lost when you close it.'); }
    drawTakes(); scrollTo(0, 0); // the iPad's keyboard can leave the page pushed up
  };
  form.onsubmit = e => { e.preventDefault(); close(true); }; box.onblur = () => setTimeout(() => close(true), 0); box.onkeydown = e => { if (e.key === 'Escape') close(false); };
  form.append(box, ok); p.replaceWith(form); button.remove(); box.focus(); box.select();
}
$('rec').onclick = record;

document.addEventListener('visibilitychange', async () => { if (document.hidden) { releaseAll(); if (playing) stop(); } });

// Controls
function sync() {
  $('prog').value = state.prog; $('key').value = state.key; $('bpm').value = state.bpm; $('bpmOut').textContent = state.bpm; $('swing').value = state.swing;
  $('swingOut').textContent = state.swing === 0 ? 'Straight' : state.swing === 100 ? 'Full' : state.swing + '%';
  $('tuneStyle').value = state.tuneStyle; $('mood').value = state.mood; $('repeat').setAttribute('aria-pressed', state.repeat);
  $('mSolo').setAttribute('aria-pressed', state.mode === 'solo'); $('mChords').setAttribute('aria-pressed', state.mode === 'chords');
  document.querySelectorAll('[data-part]').forEach(b => b.setAttribute('aria-pressed', state.parts[b.dataset.part]));
  $('level').value = state.level * 100; $('show').value = state.show;
  band.mix(); save();
}
function setSong(reset) {
  song = compose();
  if (reset) { state.bpm = song.prog.bpm; state.swing = song.prog.swing; at = 0; marks = []; keyMenu(); if (playing) { queue = []; tally = fresh(); started = false; coming = 0; band.start(0); } }
  if (playing && !reset) band.hush(now()); // a new key: stop the old chord at once
  drawMap(); drawChart(); render(playing ? beatNow : -1); sync();
}
$('prog').onchange = e => { state.prog = e.target.value; setSong(true); };
// Songs
$('tuneStyle').append(new Option('Surprise me', 'Any'), ...Songs.STYLES.map(s => new Option(s, s))); $('mood').append(new Option('Any mood', 'Any'), ...Songs.MOODS.map(s => new Option(s, s)));
function newSong() { state.tune = Songs.make(state.tuneStyle, state.mood); state.repeat = false; setSong(true); say('New song: ', [state.tune.title, 'target'], `, ${state.tune.style.toLowerCase()}, ${state.tune.mood.toLowerCase()}.`); }
$('newSong').onclick = newSong; $('tuneStyle').onchange = e => { state.tuneStyle = e.target.value; newSong(); }; $('mood').onchange = e => { state.mood = e.target.value; newSong(); };
$('repeat').onclick = () => { state.repeat = !state.repeat; markChart(beatNow); drawn = ''; drawStaff(); sync(); };
$('view').onclick = () => {
  if (playing) stop();
  const from = state.view, to = from === 'songs' ? 'loops' : 'songs', tempos = { ...state.tempos, [from]: { bpm: state.bpm, swing: state.swing } }; // each view keeps its own tempo
  state.view = to; state.tempos = tempos;
  if (state.view === 'songs' && !state.tune) return newSong();
  setSong(true); Object.assign(state, tempos[to]); sync(); say(inSong() ? `${state.tune.title}. Press Play for the whole song, or tap a part to start there.` : 'Press Play, or tap a chord to look at it and try notes.');
};
$('key').onchange = e => { state.key = +e.target.value; setSong(false); };
const tempo = v => { state.bpm = Math.max(40, Math.min(180, Math.round(v))); sync(); };
$('bpm').oninput = e => tempo(+e.target.value); $('slower').onclick = () => tempo(state.bpm - 2); $('faster').onclick = () => tempo(state.bpm + 2);
$('swing').oninput = e => { state.swing = +e.target.value; sync(); };
let taps = []; $('tap').onclick = () => { const t = performance.now(); if (t - taps[taps.length - 1] > 2000) taps = []; taps = [...taps, t].slice(-5); if (taps.length > 2) tempo(60000 * (taps.length - 1) / (t - taps[0])); };
const setMode = m => { if (state.mode === m) return; state.mode = m; state.parts = { ...state.parts, comp: m === 'solo' }; marks = []; tally = fresh(); render(beatNow); say(m === 'solo' ? 'Improvise with one hand while the band plays the chords.' : 'Hold each chord as it comes up. The backing piano is off so you can hear yourself.'); sync(); };
$('mSolo').onclick = () => setMode('solo'); $('mChords').onclick = () => setMode('chords');
document.querySelectorAll('[data-part]').forEach(b => b.onclick = () => { state.parts = { ...state.parts, [b.dataset.part]: !state.parts[b.dataset.part] }; sync(); });
$('level').oninput = e => { state.level = e.target.value / 100; sync(); }; $('show').onchange = e => { state.show = e.target.value; colourKeys(); save(); };
const panel = (btn, id) => { const open = !!id && $(id).hidden; for (const [b, p] of [['more', 'panel'], ['takesBtn', 'takes']]) { const on = p === id && open; $(p).hidden = !on; $(b).setAttribute('aria-expanded', on); $(b).setAttribute('aria-pressed', on); } };
$('more').onclick = () => panel('more', 'panel'); $('takesBtn').onclick = () => { drawTakes(); panel('takesBtn', 'takes'); };
$('size').onclick = () => { state.octaves = state.octaves === 2 ? 3 : 2; state.low = Math.min(state.low, 96 - state.octaves * 12); if (state.octaves === 3 && state.low === 60) state.low = 48; drawKeys(); save(); };
const shift = d => { state.low = Math.max(36, Math.min(96 - state.octaves * 12, state.low + d)); drawKeys(); save(); };
$('down').onclick = () => shift(-12); $('up').onclick = () => shift(12); $('play').onclick = () => toggle();

// Keeping the sound prompt. If it starts running late, or the iPad has been asleep, swap in a fresh audio connection
// at the end of the next touch (iPads only allow sound to start then), when no key is held.
setInterval(() => band.check(), 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden) band.stale = true; });
for (const t of ['touchend', 'click']) addEventListener(t, () => {
  if (!band.ctx) return; if (band.stale && !held.size && !listening) band.renew(); else if (band.ctx.state !== 'running') band.wake().catch(() => {});
}, true);

// Buttons answer to the finger lifting, not to the browser's own "click". An iPad sends no click while another finger is
// down, for example holding a piano key, and can stop sending them altogether after two hands have been on the screen.
let tapped = null;
addEventListener('touchstart', e => {
  for (const t of e.changedTouches || []) {
    const box = t.target.closest?.('button, select'); if (!box) continue;
    const { identifier: id, clientX: x, clientY: y, target } = t, near = p => Math.hypot(p.clientX - x, p.clientY - y) < 14;
    const done = ev => {
      const p = [...ev.changedTouches].find(q => q.identifier === id); if (!p) return;
      target.removeEventListener('touchend', done); target.removeEventListener('touchcancel', done);
      if (ev.type === 'touchcancel' || !near(p)) return;
      const now = document.elementFromPoint(p.clientX, p.clientY)?.closest('button, select'); if (!now || now.disabled) return;
      if (now.tagName === 'SELECT') { const at = performance.now(); setTimeout(() => { if (now.clickedAt > at) return; try { now.showPicker(); } catch (err) { now.focus(); } }, 350); return; }
      if ('typing' in now.dataset) ev.preventDefault(); // or the rest of the tap would close the keyboard again
      tapped = { x: p.clientX, y: p.clientY, at: performance.now() }; now.click();
    };
    target.addEventListener('touchend', done); target.addEventListener('touchcancel', done); // on the target itself: it may be redrawn before the finger lifts
  }
}, { capture: true, passive: true });
addEventListener('mousedown', e => { if (e.isTrusted && tapped && performance.now() - tapped.at < 700 && Math.hypot(e.clientX - tapped.x, e.clientY - tapped.y) < 25) e.preventDefault(); }, true); // keeps the keyboard open
addEventListener('click', e => {
  if (!e.isTrusted) return; const s = e.target.closest?.('select'); if (s) s.clickedAt = performance.now();
  if (tapped && performance.now() - tapped.at < 700 && Math.hypot(e.clientX - tapped.x, e.clientY - tapped.y) < 25) { tapped = null; e.stopImmediatePropagation(); e.preventDefault(); } // the same tap, arriving again
}, true);

// Freeze report. The app keeps the last two minutes of what reached it, on this device only: when fingers touched, how many,
// touches the iPad took back, and any pause in the app itself. That shows whether a freeze is in the app or before it.
const seen = []; let beatAt = performance.now(), renewals = 0;
const note = (what, n = 0) => { const t = performance.now(); seen.push({ t, what, n }); while (seen.length && t - seen[0].t > 120000) seen.shift(); };
note('open');
setInterval(() => { const t = performance.now(), gap = t - beatAt; beatAt = t; if (gap > 700 && !document.hidden) note('pause', gap - 250); }, 250);
for (const t of ['touchstart', 'touchend', 'touchcancel']) addEventListener(t, e => note(t, e.touches?.length || 0), { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { beatAt = performance.now(); note(document.hidden ? 'hidden' : 'open'); });
function freezeReport() {
  const t = performance.now(), secs = ms => (ms / 1000).toFixed(1), from = seen.filter(s => s.what === 'open').pop()?.t ?? 0, log = seen.filter(s => s.t >= from), of = w => log.filter(s => s.what === w);
  // The longest time with no touch at all, leaving out the touches that opened Settings.
  const marks = log.filter(s => s.what.startsWith('touch') || s.what === 'open'); let quiet = 0, end = 0, down = 0;
  for (let i = 1; i < marks.length; i++) if (marks[i].t - marks[i - 1].t > quiet) { quiet = marks[i].t - marks[i - 1].t; end = marks[i].t; down = marks[i - 1].n; }
  const pause = Math.max(0, ...of('pause').map(s => s.n)), most = Math.max(0, ...of('touchstart').map(s => s.n));
  const verdict = pause > 1500 ? 'The app itself paused.' : quiet > 3500 ? 'The app was running, but the iPad sent it no touches for a while.' : 'Touches kept reaching the app the whole time.';
  return [`Version ${VERSION}, ${new Date().toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}, last ${Math.round((t - from) / 1000)} seconds`, verdict,
    `Longest time with no touches: ${secs(quiet)} s, ending ${secs(t - end)} s ago, with ${down} finger${down === 1 ? '' : 's'} still down`,
    `Longest pause in the app: ${secs(pause)} s`, `Touches: ${of('touchstart').length}, taken back by the iPad: ${of('touchcancel').length}, most fingers at once: ${most}`,
    `Sound: ${band.ctx?.state || 'off'}, restarted ${renewals} time${renewals === 1 ? '' : 's'}, ${playing ? 'playing' : 'stopped'}, ${state.view}`];
}
function showReport(lines) { $('report').hidden = !lines; if (lines) $('report').replaceChildren(...lines.map((l, i) => el(i === 1 ? 'b' : 'div', '', l))); }
const REPORT = 'chord-loops-report'; try { showReport(JSON.parse(localStorage.getItem(REPORT))); } catch (e) {}
$('froze').onclick = () => { const r = freezeReport(); showReport(r); try { localStorage.setItem(REPORT, JSON.stringify(r)); } catch (e) {} $('report').scrollIntoView({ block: 'nearest' }); };

// Offline
const VERSION = 13, standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
const line = text => { $('status').textContent = `${text}${text ? ' ' : ''}Version ${VERSION}.`; };
async function offline() {
  $('version').textContent = `Version ${VERSION}`; line('');
  const sw = navigator.serviceWorker, canSave = sw && /^https?:$/.test(location.protocol); $('update').hidden = !canSave; if (!canSave) return;
  // A new version is saved in the background, then the page reloads itself once nothing is being played.
  let had = !!sw.controller, waiting = false;
  sw.addEventListener('controllerchange', () => { if (!had) { had = true; return; } if (waiting) return; waiting = true; const go = () => playing || held.size || !$('takes').hidden ? setTimeout(go, 1000) : location.reload(); go(); });
  try {
    const reg = await sw.register('sw.js'); await sw.ready; try { await navigator.storage?.persist?.(); } catch (e) {}
    line(standalone ? 'Saved on this iPad. Works in airplane mode.' : 'To use this offline: in Safari, tap Share, then Add to Home Screen, and open it once from there.');
    document.addEventListener('visibilitychange', () => { if (!document.hidden && navigator.onLine) reg.update().catch(() => {}); });
    $('update').onclick = async () => {
      $('version').textContent = 'Checking...';
      try { await reg.update(); const w = reg.installing || reg.waiting; $('version').textContent = w || waiting ? 'Updating. The app will restart by itself.' : `Version ${VERSION} is the newest.`; if (w) w.addEventListener('statechange', () => { if (w.state === 'redundant') $('version').textContent = `Version ${VERSION}. The update did not finish, so try again in a few minutes.`; }); }
      catch (e) { $('version').textContent = `Version ${VERSION}. Connect to Wi-Fi to check for updates.`; }
    };
  } catch (e) { line(standalone ? 'Not saved for offline use yet. Open it again while connected.' : ''); }
}

if (state.view === 'songs' && !state.tune) state.view = 'loops'; song = compose(); keyMenu(); drawMap(); drawChart(); drawKeys(); render(); sync(); drawTakes();
say('Press Play, or tap a chord to look at it and try notes.');
frame(); band.prepare(); offline();
}

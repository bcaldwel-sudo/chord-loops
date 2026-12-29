// Makes every sound in the browser, so nothing has to be downloaded.
(function (root) {
  const mod = (n, m) => ((n % m) + m) % m;
  const steps = s => [...s].map((ch, i) => [i, ch === 'X' ? 1 : ch === 'x' ? 0.7 : ch === 'o' ? 0.35 : 0]).filter(e => e[1]);
  // One bar = 16 steps. Bass entries: [step, note, length in steps]. Notes: R root, 3, 5, 6, 7, 8 octave, A the note of this chord closest to the next root.
  // The bass and piano only ever play notes of the chord on screen, so the keys marked for the player always fit.
  const FEELS = {
    shuffle: { kick: 'X.......X.....o.', snare: '....X.......X...', ride: 'x.o.x.o.x.o.x.o.', bass: [[0, 'R', 4], [4, '3', 4], [8, '5', 4], [12, '7', 4]], comp: [[0, 3], [6, 2]] },
    swing: { kick: 'o...o...o...o...', hat: '....x.......x...', ride: 'x...X.o.x...X.o.', bass: [[0, 'R', 4], [4, '3', 4], [8, '5', 4], [12, 'A', 4]], comp: [[0, 3], [6, 2]] },
    pop: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.o.x.o.x.o.x.o.', bass: [[0, 'R', 6], [6, 'R', 2], [8, 'R', 6], [14, '5', 2]], comp: [[0, 7], [8, 7]] },
    ballad: { kick: 'X.......X.....o.', snare: '....x.......x...', hat: 'x.o.x.o.x.o.x.o.', bass: [[0, 'R', 7], [8, '5', 4], [12, 'A', 4]], comp: [[0, 3], [4, 3], [8, 3], [12, 3]] },
    rock: { kick: 'X.....x.X.......', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', bass: [0, 2, 4, 6, 8, 10, 12, 14].map(s => [s, 'R', 2]), comp: [[0, 5], [6, 2], [8, 7]] },
    gospel: { kick: 'X.........x.....', snare: '....x.......x...', hat: 'x.o.x.o.x.o.x.o.', bass: [[0, 'R', 8], [10, '5', 3], [14, 'A', 2]], comp: [[0, 4], [4, 4], [8, 4], [12, 4]] },
    funk: { level: 16, kick: 'X..x......X.....', snare: '....X..o.o..X...', hat: 'xoxoxoxoxoxoxoxo', bass: [[0, 'R', 2], [3, 'R', 1], [6, '7', 2], [10, '8', 2], [14, '5', 2]], comp: [[2, 1], [6, 1], [11, 1]] },
    latin: { kick: 'X.....x.....x...', clave: ['x.....x.....x...', '....x...x.......'], hat: 'x.o.x.o.x.o.x.o.', bass: [[0, 'R', 5], [6, '5', 5], [12, 'A', 4]], comp: [[0, 2], [4, 1], [6, 2], [10, 2], [14, 1]] }
  };

  const render = o => new Promise((ok, no) => { o.oncomplete = e => ok(e.renderedBuffer); const p = o.startRendering(); p?.catch?.(no); });
  function drum(o, kind, noise) {
    const nb = o.createBuffer(1, noise.length, o.sampleRate); nb.getChannelData(0).set(noise);
    const tone = (type, f, f2, glide, amp, dur) => {
      const s = o.createOscillator(), g = o.createGain(); s.type = type; s.frequency.setValueAtTime(f, 0); if (f2) s.frequency.exponentialRampToValueAtTime(f2, glide);
      g.gain.setValueAtTime(amp, 0); g.gain.exponentialRampToValueAtTime(0.0008, dur); s.connect(g).connect(o.destination); s.start(0); s.stop(dur + 0.02);
    };
    const hiss = (type, f, amp, dur, q = 0.7) => {
      const s = o.createBufferSource(), b = o.createBiquadFilter(), g = o.createGain(); s.buffer = nb; b.type = type; b.frequency.value = f; b.Q.value = q;
      g.gain.setValueAtTime(amp, 0); g.gain.exponentialRampToValueAtTime(0.0008, dur); s.connect(b).connect(g).connect(o.destination); s.start(0); s.stop(dur + 0.02);
    };
    if (kind === 'kick') { tone('sine', 130, 48, 0.09, 0.9, 0.28); hiss('lowpass', 900, 0.15, 0.02); }
    if (kind === 'snare') { tone('triangle', 210, 165, 0.05, 0.3, 0.12); hiss('bandpass', 2600, 0.6, 0.17, 0.6); }
    if (kind === 'hat') hiss('highpass', 7500, 0.22, 0.05);
    if (kind === 'ride') { hiss('highpass', 6500, 0.13, 0.32); tone('square', 5230, 0, 0, 0.012, 0.16); tone('square', 3710, 0, 0, 0.012, 0.12); }
    if (kind === 'clave') tone('sine', 2450, 0, 0, 0.35, 0.06);
    if (kind === 'crash') { hiss('highpass', 4200, 0.3, 1.5, 0.5); hiss('bandpass', 8000, 0.14, 0.5); }
    if (kind === 'tom') { tone('sine', 165, 96, 0.12, 0.7, 0.3); hiss('lowpass', 1200, 0.12, 0.03); }
    if (kind === 'click') tone('sine', 1400, 0, 0, 0.5, 0.06);
  }
  function bass(o, midi) {
    const f = 440 * 2 ** ((midi - 69) / 12), g = o.createGain(), lp = o.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(1100, 0); lp.frequency.exponentialRampToValueAtTime(260, 0.3);
    g.gain.setValueAtTime(0.0001, 0); g.gain.exponentialRampToValueAtTime(0.5, 0.008); g.gain.setTargetAtTime(0.22, 0.02, 0.25); g.gain.setTargetAtTime(0, 2.6, 0.08);
    for (const [type, amp] of [['sine', 0.8], ['triangle', 0.4], ['sawtooth', 0.12]]) { const s = o.createOscillator(), a = o.createGain(); s.type = type; s.frequency.value = f; a.gain.value = amp; s.connect(a).connect(lp); s.start(0); }
    lp.connect(g).connect(o.destination);
  }
  const AC = root.AudioContext || root.webkitAudioContext, OAC = root.OfflineAudioContext || root.webkitOfflineAudioContext;
  const DRUM_SECS = { kick: 0.32, snare: 0.22, hat: 0.09, ride: 0.36, clave: 0.09, click: 0.09, crash: 1.6, tom: 0.34 };
  // Drum fills for the second half of a bar that leads into a new part of a song.
  const FILLS = [{ snare: '........x.o.X.X.', tom: '............o...' }, { snare: '........X.......', tom: '..........x.X.X.' }, { snare: '........o.x.....', tom: '............X.X.' }];

  // Every sound is made once, up front. While playing, a note is only a recording and a volume control,
  // both thrown away when they finish, so an older iPad never has much to do and nothing piles up.
  class Band {
    // get() returns the current settings; onBeat is told when each beat will sound; onShift when the audio clock is replaced.
    constructor(get, onBeat, onShift = () => {}) { Object.assign(this, { get, onBeat, onShift, playing: false, samples: new Map(), bassSounds: new Map(), drumSounds: {}, stale: false }); }

    setup() { if (!this.ctx) this.attach(new AC({ latencyHint: 'interactive' })); }
    attach(ctx) {
      this.ctx = ctx; const gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
      this.master = gain(0.85); const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 4;
      this.master.connect(comp).connect(ctx.destination);
      this.keys = gain(0.62); this.keys.connect(ctx.destination); // straight out: the compressor would add a few milliseconds
      this.mark = null; this.slow = 0;
    }
    async prepare() {
      this.setup(); const rest = () => new Promise(r => setTimeout(r));
      const sr = 32000, noise = new Float32Array(sr); for (let i = 0; i < sr; i++) noise[i] = Math.random() * 2 - 1;
      const band = Promise.all([...Object.keys(DRUM_SECS).map(async k => { const o = new OAC(1, sr * DRUM_SECS[k] | 0, sr); drum(o, k, noise); this.drumSounds[k] = await render(o); }),
        ...[30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60].map(async m => { const o = new OAC(1, sr * 3, sr); bass(o, m); this.bassSounds.set(m, await render(o)); })]);
      for (const m of [60, 66, 72, 78, 54, 84, 63, 69, 75, 81, 57, 48, 51, 87, 90, 45, 42, 93, 39, 36, 96, 99]) { this.sample(m); await rest(); }
      await band;
      this.ready = true;
    }

    // Call from a tap: iPads keep sound off until then.
    wake() {
      this.setup();
      if (!this.asked) { this.asked = true; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} }
      return this.ctx.state === 'running' ? Promise.resolve() : this.ctx.resume();
    }
    // Swap in a new audio connection, which is what restarting the app does, without stopping the music.
    async renew() {
      if (this.renewing || !this.ctx) return; this.renewing = true;
      const ctx = new AC({ latencyHint: 'interactive' });
      try {
        await Promise.race([ctx.resume(), new Promise((_, no) => setTimeout(no, 1500))]);
        for (let i = 0; ctx.currentTime === 0; i++) { if (i > 200) throw new Error('No sound'); await new Promise(r => setTimeout(r, 5)); }
        const old = this.ctx, oldBus = this.bus, shift = ctx.currentTime - old.currentTime; this.attach(ctx);
        if (this.playing) { this.makeBus(); this.next += shift; }
        this.onShift(shift); this.stale = false; this.renewedAt = performance.now();
        setTimeout(() => { oldBus?.all.disconnect(); old.close().catch(() => {}); }, 2500); // let ringing notes finish
      } catch (e) { ctx.close().catch(() => {}); }
      this.renewing = false;
    }
    // Is sound coming out late, or is the iPad failing to keep up? Asked about once a second.
    check() {
      const c = this.ctx; if (!c || c.state !== 'running' || document.hidden) { this.mark = null; return; }
      const wall = performance.now(), audio = c.currentTime, was = this.mark; this.mark = { wall, audio }; if (!was || wall - was.wall > 3000) return;
      const lagging = (audio - was.audio) / ((wall - was.wall) / 1000) < 0.93, t = c.getOutputTimestamp?.();
      const late = t && t.performanceTime > 0 ? audio - (t.contextTime + (wall - t.performanceTime) / 1000) : 0;
      this.slow = lagging || late > 0.12 ? this.slow + 1 : 0;
      // In case the delay is outside the app, wait longer each time before trying again: 30 seconds, then 1 minute, then 2...
      if (this.slow >= 2 && !this.stale && !(wall - this.renewedAt < (this.pause || 30000))) { this.stale = true; this.pause = Math.min((this.pause || 30000) * 2, 960000); }
    }

    // A struck-string tone: stacked partials, each fading at its own rate.
    sample(m) {
      if (this.samples.has(m)) return this.samples.get(m);
      const sr = 32000, f0 = 440 * 2 ** ((m - 69) / 12), secs = Math.max(1.6, 4.2 - (m - 36) * 0.038), len = sr * secs | 0;
      const buf = this.ctx.createBuffer(1, len, sr), out = buf.getChannelData(0), B = 0.0002 + (m - 36) * 0.00001;
      for (let p = 1; p <= 16; p++) {
        const f = f0 * p * Math.sqrt(1 + B * p * p); if (f > 9000) break;
        const amp = Math.pow(p, -1.3 - (m - 36) * 0.008) * (p % 8 === 0 ? 0.25 : 1) / (1 + (f / 7000) ** 2);
        for (const [det, share, slow] of [[-0.0003, 0.6, 1], [0.0004, 0.4, 0.45]]) {
          const w = 2 * Math.PI * f * (1 + det) / sr, k = 2 * Math.cos(w), fall = Math.exp(-(1.1 + p * 0.42 + (m - 36) * 0.035) * slow / sr);
          let a = 0, b = Math.sin(w), g = amp * share;
          for (let i = 0; i < len; i++) { out[i] += a * g; const c = k * b - a; a = b; b = c; g *= fall; }
        }
      }
      for (let i = 0, e = 0.1; i < sr * 0.02; i++) { out[i] += (Math.random() * 2 - 1) * e; e *= 0.993; }
      let peak = 0; for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(out[i]));
      const tail = sr * 0.2; for (let i = 0; i < len; i++) out[i] *= 0.7 / peak * Math.min(1, i / 40) * Math.min(1, (len - i) / tail);
      this.samples.set(m, buf); return buf;
    }
    // The closest sound that is ready. A key press never waits for one to be made.
    nearest(map, midi) { let best = null; for (const m of map.keys()) if (best === null || Math.abs(m - midi) < Math.abs(best - midi)) best = m; return best; }
    play(buffer, t, vol, dest, rate = 1) {
      const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = buffer; s.playbackRate.value = rate; g.gain.value = vol;
      s.connect(g).connect(dest); s.onended = () => { s.disconnect(); g.disconnect(); }; s.start(t);
      return (at, fade = 0.08) => { try { g.gain.cancelScheduledValues(at); g.gain.setValueAtTime(vol, at); g.gain.setTargetAtTime(0, at, fade); s.stop(at + fade * 7); } catch (e) {} };
    }
    piano(midi, t, vel, dur, dest) {
      const m = this.nearest(this.samples, midi); if (m === null) return () => {};
      const stop = this.play(this.samples.get(m), t, vel * 0.55, dest, 2 ** ((midi - m) / 12)); if (dur) stop(t + dur); return stop;
    }
    keyDown(midi) {
      this.setup(); const ctx = this.ctx;
      if (ctx.state === 'running') { const stop = this.piano(midi, 0, 0.8, 0, this.keys); return () => stop(ctx.currentTime); }
      // Sound is still waking up: play the note once it has, but only if the key is still down.
      let up = false, stop = null; this.wake().then(() => { if (!up) stop = this.piano(midi, 0, 0.8, 0, this.keys); }, () => {});
      return () => { up = true; stop?.(ctx.currentTime); };
    }
    hit(kind, t, vel, dest = this.bus.drums) { const b = this.drumSounds[kind]; if (b) this.play(b, t, vel, dest, kind === 'click' && vel > 0.9 ? 1.25 : 0.985 + Math.random() * 0.03); }
    bassNote(midi, t, dur, vol = 1) { const m = this.nearest(this.bassSounds, midi); if (m !== null) { const stop = this.play(this.bassSounds.get(m), t, vol, this.bus.bass, 2 ** ((midi - m) / 12)); stop(t + dur * 0.9, 0.03); this.held(at => stop(at, 0.02), t + dur * 0.9); } }

    // Backing notes stop when their chord does, even if the player jumps to another bar or changes key.
    held(stop, end) { (this.ringing = this.ringing || []).push({ stop, end }); }
    hush(t) { for (const n of this.ringing || []) if (n.end > t + 0.02) n.stop(t); this.ringing = []; }

    mix(ramp = 0.03) {
      if (!this.bus) return;
      const s = this.get(), t = this.ctx.currentTime;
      for (const [k, lv] of [['drums', 0.55], ['bass', 0.75], ['comp', 0.5]]) this.bus[k].gain.setTargetAtTime(s.parts[k] ? lv * s.level : 0, t, ramp);
    }
    makeBus() {
      const ctx = this.ctx, b = this.bus = { all: ctx.createGain() }; b.all.connect(this.master);
      for (const k of ['drums', 'bass', 'comp', 'click']) { b[k] = ctx.createGain(); b[k].gain.value = k === 'click' ? 1 : 0; }
      b.drums.connect(b.all); b.bass.connect(b.all); b.click.connect(b.all);
      const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 4400; b.comp.connect(soft).connect(b.all); // one filter for the whole backing piano
      b.take = ctx.createGain(); b.take.connect(this.keys); // recorded notes being played back
      this.mix(0.001);
    }
    start(bar = 0, countIn = true) {
      this.stop(); const ctx = this.ctx; this.makeBus();
      this.playing = true; this.bar = bar; this.beat = this.count = this.first = countIn ? -4 : 0; this.next = ctx.currentTime + 0.12; this.voice = this.voiced = this.sounding = null; this.ringing = [];
      this.timer = setInterval(() => this.tick(), 25); this.tick();
    }
    stop() {
      clearInterval(this.timer); this.playing = false;
      if (this.bus) { const b = this.bus, t = this.ctx.currentTime; for (const k of ['all', 'take']) b[k].gain.setTargetAtTime(0, t, 0.02); setTimeout(() => { b.all.disconnect(); b.take.disconnect(); }, 200); this.bus = null; }
    }
    jump(bar) { this.bar = bar; if (this.beat >= 0) this.beat = 0; }
    tick() {
      const now = this.ctx.currentTime;
      if (this.next < now - 0.3) this.next = now + 0.05; // the iPad was asleep: carry on from here
      while (this.playing && this.next < now + 0.14) {
        const s = this.get(), len = 60 / s.bpm;
        if (this.bar >= s.song.bars.length) this.bar = 0;
        this.onBeat({ time: this.next, bar: this.bar, beat: this.beat, count: this.count++, len });
        if (this.beat < 0) this.hit('click', this.next, this.beat === -4 ? 1 : 0.6, this.bus.click);
        else this.schedule(s, this.next, len);
        this.next += len;
        if (++this.beat > 3) {
          this.beat = 0; const next = s.nextBar(this.bar); if (next >= 0) { this.bar = next; continue; }
          this.onBeat({ time: this.next, end: true }); clearInterval(this.timer); return; // the end of a song: let the last chord ring
        }
      }
    }
    schedule(s, t, len) {
      const feel = FEELS[s.song.prog.feel], chord = s.song.bars[this.bar], nextBar = s.nextBar(this.bar), after = s.song.bars[nextBar < 0 ? this.bar : nextBar], from = this.beat * 4;
      const split = 0.5 + s.swing / 600, bend = v => v < 0.5 ? v * 2 * split : split + (v - 0.5) * 2 * (1 - split);
      const at = step => { const v = (step - from) / 4; return t + len * (feel.level === 16 ? (Math.floor(v * 2) + bend(v * 2 % 1)) / 2 : bend(v)); };
      const here = step => step >= from && step < from + 4;
      // In a song, each bar says how the band should play it. A loop has no such notes and plays the same way throughout.
      if (this.sounding !== chord) { this.hush(t); this.sounding = chord; }
      const how = chord.band, loud = how ? how.hit : 1, fill = how?.fill && this.beat > 1;
      for (const kind of ['kick', 'snare', 'hat', 'ride', 'clave']) {
        if (how && (!how.drums.includes(kind) || (fill && kind !== 'kick'))) continue;
        const pat = Array.isArray(feel[kind]) ? feel[kind][this.bar % 2] : feel[kind];
        if (pat) for (const [step, v] of steps(pat)) if (here(step)) this.hit(kind, at(step), v * loud);
      }
      if (fill) for (const [kind, pat] of Object.entries(FILLS[this.bar % FILLS.length])) for (const [step, v] of steps(pat)) if (here(step)) this.hit(kind, at(step), v * Math.max(0.6, loud) * 0.9);
      if (how?.crash && this.beat === 0) { this.hit('crash', t, 0.6 * loud); if (how.hold) this.hit('kick', t, 0.9); }
      const low = p => 33 + mod(p - 33, 12), R = low(chord.pcs[0]), iv = i => mod(chord.pcs[i] - chord.pcs[0], 12), N = low(after.pcs[0]);
      const near = []; if (N !== R) for (let m = 31; m < 50; m++) if (m !== N && chord.pcs.includes(m % 12)) near.push(m);
      const pitch = { R, 3: R + iv(1), 5: R + iv(2), 7: R + (chord.pcs[3] === undefined ? 12 : iv(3)), 8: R + 12, A: near.length ? near.reduce((a, m) => Math.abs(m - N) < Math.abs(a - N) ? m : a) : R + iv(2) };
      for (const [step, n, l] of how?.hold ? [[0, 'R', 16]] : feel.bass) if (here(step) && (!how || how.bass)) this.bassNote(pitch[n], at(step), len * l / 4, how ? how.bass : 1);
      if (this.beat === 0 || this.voiced !== chord) this.voice = Theory.voicing(chord, this.voice); this.voiced = chord; // also when the key changes mid-bar
      const comp = !how || how.comp === 'usual' || how.comp === 'full' ? feel.comp : how.comp === 'long' ? [[0, 15]] : [feel.comp[0]];
      const voice = how?.comp === 'full' ? [...this.voice, this.voice[0] + 12] : this.voice;
      for (const [step, l] of comp) if (here(step)) voice.forEach((m, i) => {
        const from = at(step) + i * 0.004, end = Math.max(from + 0.05, Math.min(from + len * l / 4, t + len * (4 - this.beat) - 0.1)); // let go just before the next chord
        const stop = this.piano(m, from, how ? how.touch : 0.5, end - from, this.bus.comp); this.held(at => stop(at, 0.03), end);
      });
    }
  }
  root.Band = Band;
})(self);

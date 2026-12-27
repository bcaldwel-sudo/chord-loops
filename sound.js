// Makes every sound in the browser, so nothing has to be downloaded.
(function (root) {
  const mod = (n, m) => ((n % m) + m) % m;
  const steps = s => [...s].map((ch, i) => [i, ch === 'X' ? 1 : ch === 'x' ? 0.7 : ch === 'o' ? 0.35 : 0]).filter(e => e[1]);
  // One bar = 16 steps. Bass entries: [step, note, length in steps]. Notes: R root, 3, 5, 6, 7, 8 octave, A approach to the next root, N next root.
  const FEELS = {
    shuffle: { kick: 'X.......X.....o.', snare: '....X.......X...', ride: 'x.o.x.o.x.o.x.o.', bass: [[0, 'R', 4], [4, '3', 4], [8, '5', 4], [12, '6', 4]], comp: [[0, 3], [6, 2]] },
    swing: { kick: 'o...o...o...o...', hat: '....x.......x...', ride: 'x...X.o.x...X.o.', bass: [[0, 'R', 4], [4, '3', 4], [8, '5', 4], [12, 'A', 4]], comp: [[0, 3], [6, 2]] },
    pop: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.o.x.o.x.o.x.o.', bass: [[0, 'R', 6], [6, 'R', 2], [8, 'R', 6], [14, '5', 2]], comp: [[0, 7], [8, 7]] },
    ballad: { kick: 'X.......X.....o.', snare: '....x.......x...', hat: 'x.o.x.o.x.o.x.o.', bass: [[0, 'R', 7], [8, '5', 4], [12, 'A', 4]], comp: [[0, 3], [4, 3], [8, 3], [12, 3]] },
    rock: { kick: 'X.....x.X.......', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', bass: [0, 2, 4, 6, 8, 10, 12, 14].map(s => [s, 'R', 2]), comp: [[0, 5], [6, 2], [8, 7]] },
    gospel: { kick: 'X.........x.....', snare: '....x.......x...', hat: 'x.o.x.o.x.o.x.o.', bass: [[0, 'R', 8], [10, '5', 3], [14, 'A', 2]], comp: [[0, 4], [4, 4], [8, 4], [12, 4]] },
    funk: { level: 16, kick: 'X..x......X.....', snare: '....X..o.o..X...', hat: 'xoxoxoxoxoxoxoxo', bass: [[0, 'R', 2], [3, 'R', 1], [6, '7', 2], [10, '8', 2], [14, '5', 2]], comp: [[2, 1], [6, 1], [11, 1]] },
    latin: { kick: 'X.....x.....x...', clave: ['x.....x.....x...', '....x...x.......'], hat: 'x.o.x.o.x.o.x.o.', bass: [[0, 'R', 5], [6, '5', 5], [12, 'N', 4]], comp: [[0, 2], [4, 1], [6, 2], [10, 2], [14, 1]] }
  };

  class Band {
    // get() returns the current settings; onBeat is told when each beat will sound.
    constructor(get, onBeat) { this.get = get; this.onBeat = onBeat; this.playing = false; this.samples = new Map(); }

    setup() {
      if (this.ctx) return;
      const AC = root.AudioContext || root.webkitAudioContext, ctx = this.ctx = new AC({ latencyHint: 'interactive' });
      this.master = ctx.createGain(); this.master.gain.value = 0.85;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 4;
      this.master.connect(comp).connect(ctx.destination);
      const len = ctx.sampleRate * 1.3 | 0, ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
      const rev = ctx.createConvolver(); rev.buffer = ir;
      this.send = ctx.createGain(); this.send.gain.value = 0.16; this.send.connect(rev).connect(this.master);
      this.keys = ctx.createGain(); this.keys.gain.value = 0.8; this.keys.connect(this.master); this.keys.connect(this.send);
      const n = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), nd = n.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      this.noise = n;
    }
    async prepare() {
      this.setup();
      for (let m = 36; m <= 99; m += 3) { this.sample(m); await new Promise(r => setTimeout(r)); }
    }
    // Call from a tap: iPads keep sound off until then.
    wake() {
      this.setup();
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      return this.ctx.state === 'running' ? Promise.resolve() : this.ctx.resume();
    }

    // A struck-string tone: stacked partials, each fading at its own rate.
    sample(m) {
      if (this.samples.has(m)) return this.samples.get(m);
      const sr = 32000, f0 = 440 * 2 ** ((m - 69) / 12), secs = Math.max(1.6, 4.2 - (m - 36) * 0.038), len = sr * secs | 0;
      const buf = this.ctx.createBuffer(1, len, sr), out = buf.getChannelData(0), B = 0.0002 + (m - 36) * 0.00001;
      for (let p = 1; p <= 16; p++) {
        const f = f0 * p * Math.sqrt(1 + B * p * p); if (f > 9000) break;
        const amp = Math.pow(p, -1.25 - (m - 36) * 0.008) * (p % 8 === 0 ? 0.25 : 1);
        for (const [det, share, slow] of [[-0.0003, 0.6, 1], [0.0004, 0.4, 0.45]]) {
          const w = 2 * Math.PI * f * (1 + det) / sr, k = 2 * Math.cos(w), fall = Math.exp(-(1.1 + p * 0.42 + (m - 36) * 0.035) * slow / sr);
          let a = 0, b = Math.sin(w), g = amp * share;
          for (let i = 0; i < len; i++) { out[i] += a * g; const c = k * b - a; a = b; b = c; g *= fall; }
        }
      }
      for (let i = 0, e = 0.12; i < sr * 0.02; i++) { out[i] += (Math.random() * 2 - 1) * e; e *= 0.993; }
      let peak = 0; for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(out[i]));
      const tail = sr * 0.2; for (let i = 0; i < len; i++) out[i] *= 0.7 / peak * Math.min(1, i / 40) * Math.min(1, (len - i) / tail);
      this.samples.set(m, buf); return buf;
    }
    piano(midi, t, vel, dur, dest) {
      const near = Math.max(36, Math.min(99, 36 + Math.round((midi - 36) / 3) * 3)), ctx = this.ctx, s = ctx.createBufferSource(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      s.buffer = this.sample(near); s.playbackRate.value = 2 ** ((midi - near) / 12);
      lp.type = 'lowpass'; lp.frequency.value = 900 + vel * 7000; g.gain.value = vel * 0.55;
      s.connect(lp).connect(g).connect(dest); s.start(t);
      const stop = at => { g.gain.cancelScheduledValues(at); g.gain.setValueAtTime(vel * 0.55, at); g.gain.setTargetAtTime(0, at, 0.07); s.stop(at + 0.5); };
      if (dur) stop(t + dur);
      return stop;
    }
    keyDown(midi) { this.setup(); const stop = this.piano(midi, this.ctx.currentTime, 0.8, 0, this.keys); return () => stop(this.ctx.currentTime); }

    hit(kind, t, vel) {
      const ctx = this.ctx, out = ctx.createGain(); out.connect(this.bus.drums);
      const tone = (type, f, f2, glide, amp, dur) => {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + glide);
        g.gain.setValueAtTime(amp * vel, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
      };
      const hiss = (type, f, amp, dur, q = 0.7) => {
        const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q;
        g.gain.setValueAtTime(amp * vel, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.02);
      };
      if (kind === 'kick') { tone('sine', 130, 48, 0.09, 0.9, 0.28); hiss('lowpass', 900, 0.15, 0.02); }
      if (kind === 'snare') { tone('triangle', 210, 165, 0.05, 0.3, 0.12); hiss('bandpass', 2600, 0.6, 0.17, 0.6); }
      if (kind === 'hat') hiss('highpass', 7500, 0.22, 0.05);
      if (kind === 'ride') { hiss('highpass', 6500, 0.13, 0.32); tone('square', 5230, 0, 0, 0.012, 0.16); tone('square', 3710, 0, 0, 0.012, 0.12); }
      if (kind === 'clave') tone('sine', 2450, 0, 0, 0.35, 0.06);
      if (kind === 'click') tone('sine', vel > 0.9 ? 1600 : 1100, 0, 0, 0.5, 0.06);
    }
    bassNote(midi, t, dur) {
      const ctx = this.ctx, f = 440 * 2 ** ((midi - 69) / 12), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(1100, t); lp.frequency.exponentialRampToValueAtTime(260, t + 0.3);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.008); g.gain.setTargetAtTime(0.22, t + 0.02, 0.25); g.gain.setTargetAtTime(0, t + dur * 0.9, 0.03);
      for (const [type, mult, amp] of [['sine', 1, 0.8], ['triangle', 1, 0.4], ['sawtooth', 1, 0.12]]) { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.value = f * mult; a.gain.value = amp; o.connect(a).connect(lp); o.start(t); o.stop(t + dur + 0.25); }
      lp.connect(g).connect(this.bus.bass);
    }

    mix(ramp = 0.03) {
      if (!this.bus) return;
      const s = this.get(), t = this.ctx.currentTime;
      for (const [k, lv] of [['drums', 0.55], ['bass', 0.75], ['comp', 0.5]]) this.bus[k].gain.setTargetAtTime(s.parts[k] ? lv * s.level : 0, t, ramp);
    }
    start(bar = 0, countIn = true) {
      this.stop(); const ctx = this.ctx;
      this.bus = { all: ctx.createGain() }; this.bus.all.connect(this.master);
      for (const k of ['drums', 'bass', 'comp']) { this.bus[k] = ctx.createGain(); this.bus[k].gain.value = 0; this.bus[k].connect(this.bus.all); }
      this.bus.comp.connect(this.send); this.bus.click = ctx.createGain(); this.bus.click.connect(this.bus.all);
      this.bus.take = ctx.createGain(); this.bus.take.connect(this.keys); // recorded notes being played back
      this.mix(0.001);
      this.playing = true; this.bar = bar; this.beat = this.count = this.first = countIn ? -4 : 0; this.next = ctx.currentTime + 0.12; this.voice = null;
      this.timer = setInterval(() => this.tick(), 25); this.tick();
    }
    stop() {
      clearInterval(this.timer); this.playing = false;
      if (this.bus) { const b = this.bus; b.all.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02); for (const k of ['comp', 'take']) b[k].gain.setTargetAtTime(0, this.ctx.currentTime, 0.02); setTimeout(() => { for (const k of ['all', 'comp', 'take']) b[k].disconnect(); }, 200); this.bus = null; }
    }
    jump(bar) { this.bar = bar; if (this.beat >= 0) this.beat = 0; }
    tick() {
      const now = this.ctx.currentTime;
      if (this.next < now - 0.3) this.next = now + 0.05; // the iPad was asleep: carry on from here
      while (this.playing && this.next < now + 0.14) {
        const s = this.get(), len = 60 / s.bpm;
        if (this.bar >= s.song.bars.length) this.bar = 0;
        this.onBeat({ time: this.next, bar: this.bar, beat: this.beat, count: this.count++, len });
        if (this.beat < 0) { const d = this.bus.drums; this.bus.drums = this.bus.click; this.hit('click', this.next, this.beat === -4 ? 1 : 0.7); this.bus.drums = d; }
        else this.schedule(s, this.next, len);
        this.next += len;
        if (++this.beat > 3) { this.beat = 0; this.bar = (this.bar + 1) % s.song.bars.length; }
      }
    }
    schedule(s, t, len) {
      const feel = FEELS[s.song.prog.feel], chord = s.song.bars[this.bar], after = s.song.bars[(this.bar + 1) % s.song.bars.length], from = this.beat * 4;
      const split = 0.5 + s.swing / 600, bend = v => v < 0.5 ? v * 2 * split : split + (v - 0.5) * 2 * (1 - split);
      const at = step => { const v = (step - from) / 4; return t + len * (feel.level === 16 ? (Math.floor(v * 2) + bend(v * 2 % 1)) / 2 : bend(v)); };
      const here = step => step >= from && step < from + 4;
      for (const kind of ['kick', 'snare', 'hat', 'ride', 'clave']) {
        const pat = Array.isArray(feel[kind]) ? feel[kind][this.bar % 2] : feel[kind];
        if (pat) for (const [step, v] of steps(pat)) if (here(step)) this.hit(kind, at(step), v);
      }
      const low = p => 33 + mod(p - 33, 12), R = low(chord.pcs[0]), iv = i => mod(chord.pcs[i] - chord.pcs[0], 12), N = low(after.pcs[0]);
      const third = iv(1), pitch = { R, 3: R + third, 5: R + iv(2), 6: R + (third === 3 ? 10 : 9), 7: R + (chord.pcs[3] === undefined ? 12 : iv(3)), 8: R + 12, A: N + (N === R ? 7 : N > R ? -1 : 1), N };
      for (const [step, n, l] of feel.bass) if (here(step)) this.bassNote(pitch[n], at(step), len * l / 4);
      if (this.beat === 0 || !this.voice) this.voice = Theory.voicing(chord, this.voice);
      for (const [step, l] of feel.comp) if (here(step)) this.voice.forEach((m, i) => this.piano(m, at(step) + i * 0.004, 0.5, len * l / 4, this.bus.comp));
    }
    click(t) { this.setup(); const keep = this.bus; this.bus = { drums: this.master }; this.hit('click', t, 1); this.bus = keep; }
  }
  root.Band = Band;
})(self);

// Barcha tovushlar shu yerda, fayllarsiz – WebAudio bilan hosil qilinadi
const Ovoz = {
  ctx: null, yoqilgan: true,

  boshla() {
    if (this.ctx) return this.ctx.resume();
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.chiqish = this.ctx.createGain();
    this.chiqish.gain.value = .5;
    this.chiqish.connect(this.ctx.destination);
    // muzlatkichlarning past g'uvillashi
    const o = this.ctx.createOscillator(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = 50; f.type = 'lowpass'; f.frequency.value = 120; g.gain.value = .035;
    o.connect(f).connect(g).connect(this.chiqish); o.start();
    this.guv = g;
    // arava g'ildiraklarining polda dumalashi
    const n = this.ctx.sampleRate, b = this.ctx.createBuffer(1, n, n), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (.55 + .45 * Math.sin(i / n * Math.PI * 2 * 22));
    const s = this.ctx.createBufferSource(), bf = this.ctx.createBiquadFilter();
    s.buffer = b; s.loop = true; bf.type = 'bandpass'; bf.frequency.value = 420; bf.Q.value = .7;
    this.dumal = this.ctx.createGain(); this.dumal.gain.value = 0;
    s.connect(bf).connect(this.dumal).connect(this.chiqish); s.start();
  },
  almashtir() {
    this.yoqilgan = !this.yoqilgan;
    if (this.chiqish) this.chiqish.gain.value = this.yoqilgan ? .5 : 0;
    return this.yoqilgan;
  },
  nota(hz, qachon = 0, davom = .1, kuch = .2, tur = 'sine', oxirHz) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + qachon, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = tur; o.frequency.setValueAtTime(hz, t);
    if (oxirHz) o.frequency.exponentialRampToValueAtTime(oxirHz, t + davom);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(kuch, t + .005);
    g.gain.exponentialRampToValueAtTime(.0001, t + davom);
    o.connect(g).connect(this.chiqish); o.start(t); o.stop(t + davom + .02);
  },
  shovqin(qachon, davom, kuch, hz, q = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + qachon, n = this.ctx.sampleRate * davom | 0;
    const b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = q; g.gain.value = kuch;
    s.connect(f).connect(g).connect(this.chiqish); s.start(t);
  },
  arava(v) { if (this.dumal) this.dumal.gain.setTargetAtTime(Math.min(.16, v * .05), this.ctx.currentTime, .08); },
  tushdi() { this.shovqin(0, .07, .22, 900, 1.2); this.nota(1900 + Math.random() * 500, 0, .09, .035, 'triangle'); },
  skaner() { this.nota(2350, 0, .11, .22, 'square'); },
  qadam() { this.shovqin(0, .09, .16, 260 + Math.random() * 120, .8); },
  olish() { this.shovqin(0, .12, .25, 1500, .7); this.nota(520, .03, .09, .12, 'triangle', 780); },
  qaytarish() { this.nota(600, 0, .1, .12, 'triangle', 380); },
  eshik() { this.shovqin(0, .22, .2, 500, .6); },
  pul() { this.shovqin(0, .1, .22, 3200, .6); },
  kassa() { this.shovqin(0, .16, .35, 900, .8); [1568, 2093, 2637].forEach((h, i) => this.nota(h, .1 + i * .05, .5, .1)); },
  tasdiq() { this.nota(1046, 0, .12, .18); this.nota(1568, .13, .28, .18); },
  xato() { this.nota(220, 0, .16, .2, 'square'); this.nota(180, .18, .24, .2, 'square'); },
  printer() { for (let i = 0; i < 12; i++) this.shovqin(i * .07, .05, .2, 2400 + (i % 2) * 500, 2); },
  xush() { [784, 988, 1319].forEach((h, i) => this.nota(h, i * .12, .5, .13)); }
};

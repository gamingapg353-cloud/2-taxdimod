// O'yinchi: yurish, atrofga qarash va g'ildirakli arava
const el = id => document.getElementById(id);

const Oyinchi = {
  joy: new Vector3(), yaw: 0, pitch: -.17, tez: new Vector3(), qadam: 0,
  tugma: {}, qulf: false, joystik: { x: 0, y: 0 }, sichqon: new THREE.Vector2(0, 0),
  savat: [],
  arava: null, aYaw: 0, qoyib: 0, MASOFA: .66, // arava tutqichi odamdan shuncha oldinda

  boshla() {
    this.joy.copy(Dokon.joylar.BOSHLASH);
    const c = Dokon.renderer.domElement;
    // arava: dunyoda alohida turadi, o'yinchi uni itaradi
    const a = this.arava = Dokon.savatModel;
    this.qollar = null; this.gildirak = []; this.vilka = [];
    a.traverse(o => {
      if (o.name.startsWith('QOLLAR')) this.qollar = o;
      if (o.name.startsWith('GILDIRAK')) this.gildirak.push(o);
      if (/^VILKA_[23]/.test(o.name)) this.vilka.push(o);
    });
    const soya = Dokon.soya(.85, 1.35); soya.position.z = -.44; a.add(soya);
    this.ichi = new THREE.Group(); this.ichT = {}; this.xarita = this.yangiXarita();
    a.add(this.ichi);
    Dokon.scene.add(a);
    this.aravaQoy();

    addEventListener('keydown', e => {
      if (e.code === 'Tab') e.preventDefault();
      if (e.repeat) return;
      this.tugma[e.code] = true;
      Oyin.tugma(e.code);
    });
    addEventListener('keyup', e => { this.tugma[e.code] = false; });
    addEventListener('blur', () => { this.tugma = {}; });

    // Sichqon: ekran qulflangan bo'lsa erkin qarash, aks holda bosib turib burish
    let bosildi = null, surildi = 0;
    c.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch' && e.clientX < innerWidth * .35 && e.clientY > innerHeight * .45) return;
      bosildi = { x: e.clientX, y: e.clientY, id: e.pointerId }; surildi = 0;
      if (e.pointerType === 'mouse' && Oyin.holat === 'yurish' && !this.qulf) {
        const p = c.requestPointerLock?.();
        p?.catch?.(() => {});
      }
    });
    addEventListener('pointermove', e => {
      this.sichqon.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
      if (Oyin.holat !== 'yurish') return;
      if (this.qulf) this.bur(e.movementX, e.movementY, .0021);
      else if (bosildi && e.pointerId === bosildi.id) {
        const dx = e.clientX - bosildi.x, dy = e.clientY - bosildi.y;
        surildi += Math.abs(dx) + Math.abs(dy);
        bosildi.x = e.clientX; bosildi.y = e.clientY;
        this.bur(-dx, -dy, .0042);
      }
    });
    addEventListener('pointerup', e => {
      if (!bosildi) return;
      if (surildi < 8 && Oyin.holat === 'yurish') Oyin.korish(e.pointerType === 'touch' ? this.sichqon.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2) : null);
      bosildi = null;
    });
    document.addEventListener('pointerlockchange', () => {
      this.qulf = document.pointerLockElement === c;
      if (this.qulf && Oyin.holat !== 'yurish') document.exitPointerLock(); // oyna ochilgandan keyin kechikib qulflansa
      document.body.classList.toggle('qulf', this.qulf);
    });

    // Telefon uchun joystik
    const j = el('joystik'), t = j.firstElementChild;
    const jm = e => {
      const r = j.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
      const l = Math.max(1, Math.hypot(x, y));
      this.joystik.x = x / l; this.joystik.y = y / l;
      t.style.transform = `translate(${x / l * 34}px,${y / l * 34}px)`;
    };
    j.addEventListener('pointerdown', e => { j.setPointerCapture(e.pointerId); jm(e); });
    j.addEventListener('pointermove', e => { if (j.hasPointerCapture(e.pointerId)) jm(e); });
    const jx = () => { this.joystik.x = this.joystik.y = 0; t.style.transform = ''; };
    j.addEventListener('pointerup', jx); j.addEventListener('pointercancel', jx);
  },

  bur(dx, dy, k) {
    this.yaw -= dx * k;
    this.pitch = Math.max(-1.35, Math.min(1.2, this.pitch - dy * k));
  },
  qulfniOch() { if (document.pointerLockElement) document.exitPointerLock(); },

  yur(dt) {
    const k = this.tugma;
    let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + this.joystik.x;
    let z = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0) + this.joystik.y;
    const l = Math.hypot(x, z);
    if (l > 1) { x /= l; z /= l; }
    const v = k.ShiftLeft || k.ShiftRight ? 4.6 : 2.7, c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    const m = 1 - Math.exp(-dt * 11);
    this.tez.x += ((x * c + z * s) * v - this.tez.x) * m;
    this.tez.z += ((z * c - x * s) * v - this.tez.z) * m;
    // o'qlar bo'yicha alohida siljish – devor bo'ylab sirpanish uchun
    const R = .3, ichida = Oyin.xaridor.band(this.joy.x, this.joy.z, R), band = (px, pz) => this.toqnash(px, pz, R) || (!ichida && Oyin.xaridor.band(px, pz, R));
    const nx = this.joy.x + this.tez.x * dt, nz = this.joy.z + this.tez.z * dt;
    if (!band(nx, this.joy.z)) this.joy.x = nx; else this.tez.x = 0;
    if (!band(this.joy.x, nz)) this.joy.z = nz; else this.tez.z = 0;
    const q = Math.hypot(this.tez.x, this.tez.z);
    const eski = this.qadam;
    this.qadam += q * dt * 1.35;
    if (q > .6 && (eski | 0) !== (this.qadam | 0)) Ovoz.qadam();
    this.silk = Math.min(1, q / 2.7);
    this.aravaYur(dt, q, -z);
    Ovoz.arava(q);
  },

  toqnash: (px, pz, R) => Dokon.devorlar.some(d => px > d.x0 - R && px < d.x1 + R && pz > d.z0 - R && pz < d.z1 + R),

  // ---------- Arava ----------
  aravaSigadi(yaw) { // shu yo'nalishda arava devor yoki javonga tegmaydimi
    const s = -Math.sin(yaw), c = -Math.cos(yaw);
    return ![.12, .45, .8].some(d => {
      const x = this.joy.x + s * (this.MASOFA + d), z = this.joy.z + c * (this.MASOFA + d);
      return this.toqnash(x, z, .24) || Oyin.xaridor.band(x, z, .2);
    });
  },
  aravaYur(dt, tez, oldinga) {
    const fark = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
    // oldinga yurganda arava qaralgan tomonga buriladi; turib qaraganda joyida qoladi
    const istak = tez > .25 && oldinga > .1 ? this.yaw : this.aYaw;
    let eng = null, narx = 1e9;
    for (let i = 0; i < 48; i++) {
      const y = istak + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 24;
      const n = Math.abs(fark(y, istak)) + .35 * Math.abs(fark(y, this.aYaw));
      if (n < narx && this.aravaSigadi(y)) { eng = y; narx = n; }
    }
    if (eng === null) eng = istak;
    const tiqildi = !this.aravaSigadi(this.aYaw); // javonga tegib turgan bo'lsa tezroq chetga chiqadi
    const f = fark(eng, this.aYaw), qad = f * (1 - Math.exp(-dt * (tiqildi ? 14 : 7)));
    const lim = dt * (tiqildi ? 7 : 2.2 + tez * 1.6);
    const b = Math.max(-lim, Math.min(lim, qad));
    this.aYaw += b;
    // g'ildiraklar: yo'lga qarab aylanadi, oldingi vilkalar burilishga ergashadi
    const s = -Math.sin(this.aYaw), c = -Math.cos(this.aYaw), old = this.tez.x * s + this.tez.z * c, yon = this.tez.x * c - this.tez.z * s;
    this.gildirak.forEach(g => { g.rotation.x -= old * dt / .06; });
    const vb = Math.max(-1.2, Math.min(1.2, (b / Math.max(dt, .001)) * .45 + (tez > .3 ? Math.atan2(-yon, Math.abs(old) + .4) * -.4 : 0)));
    this.vilka.forEach(v => { v.rotation.y += (vb - v.rotation.y) * (1 - Math.exp(-dt * 8)); });
    this.aravaQoy();
  },
  aravaQoy() {
    this.arava.position.set(this.joy.x - Math.sin(this.aYaw) * this.MASOFA, 0, this.joy.z - Math.cos(this.aYaw) * this.MASOFA);
    this.arava.rotation.y = this.aYaw;
  },
  aravaKassaga() { // kassada arava lenta yonida turadi
    const a = this.arava, p0 = a.position.clone(), y0 = this.aYaw, y1 = Math.PI / 2;
    const f = Math.atan2(Math.sin(y1 - y0), Math.cos(y1 - y0));
    return tw(.8, t => { a.position.lerpVectors(p0, new Vector3(4.86, 0, 3.98), t); a.rotation.y = this.aYaw = y0 + f * t; });
  },

  kamera(vaqt) {
    const c = Dokon.camera, a = this.qadam * Math.PI;
    const eg = Math.max(0, -Math.sin(this.pitch)) * .11; // boshni egganda ko'z oldinga chiqadi
    c.position.set(this.joy.x - Math.sin(this.yaw) * eg, 1.64 - eg * .3 + Math.sin(a * 2) * .012 * this.silk, this.joy.z - Math.cos(this.yaw) * eg);
    c.rotation.set(this.pitch, this.yaw, 0);
    // yonga burilib yoki tik pastga qaralganda qo'llar tutqichni qo'yib yuboradi
    const yon = Math.abs(Math.atan2(Math.sin(this.yaw - this.aYaw), Math.cos(this.yaw - this.aYaw)));
    this.qoyib += ((yon > .8 || this.pitch < -.62 ? 1 : 0) - this.qoyib) * .14;
    this.qollar.position.set(0, -.75 * this.qoyib, .45 * this.qoyib);
    this.qollar.visible = this.qoyib < .9;
    this.arava.position.y = Math.sin(vaqt * 61) * .0009 * this.silk; // mayda titrash
  },

  // ---------- Arava ichi ----------
  // Savatning ichki shakli (blender/arava.py bilan bir xil): oldinga torayadi, tepaga kengayadi.
  // Har katakda shu joydagi balandlik turadi; buyum labidan oshmaydigan eng past bo'sh joyga tushadi.
  K: .02, NX: 25, NZ: 35, X0: -.25, Z0: -.83,
  tub: z => .512 + (-z - .13) / .67 * .085,
  chuqur(z) { return .955 - (-z - .055) / .81 * .05 - this.tub(z) + .03; }, // tubdan labgacha, ozgina uyum bilan
  yangiXarita() {
    const { K, NX, NZ, X0, Z0 } = this, H = new Float32Array(NX * NZ), a = (p, q, t) => p + (q - p) * t;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x = Math.abs(X0 + (i + .5) * K) + .012, z = Z0 + (j + .5) * K, t = Math.min(1, (-z - .13) / .67);
      const e0 = a(.215, .165, t), e1 = a(.272, .205, t);
      const s = Math.max(0, (x - e0) / (e1 - e0), (-.80 - z + .012) / .065); // devor shu balandlikdan keyin ochiladi
      H[j * NX + i] = s > 1 ? 9 : s * (this.chuqur(z) - .03);
    }
    return H;
  },
  // Bitta buyumga joy topadi va xaritaga yozadi; sig'masa null. majbur – labidan oshsa ham joylaydi.
  // Avval labidan pastda joy qidiradi, bo'lmasa haqiqiy aravadagidek ustiga uyadi (ko'pi bilan 12 sm, tagi savat ichida)
  joyla(H, b, n, majbur) { return this.joyTop(H, b, n, majbur ? 2 : 0) || (majbur ? null : this.joyTop(H, b, n, 1)); },
  joyTop(H, b, n, uyum) {
    const { K, NX, NZ, X0, Z0 } = this, { o, markaz } = Dokon.shakl[b.id], tik = TIK.has(b.p.shape), ey = tik ? o.y : o.z;
    let eng = 1e9, T = null;
    for (const kun of tik ? [0] : [0, 1]) { // yotadigan buyum uzunasiga ham, ko'ndalang ham sinab ko'riladi
      const ex = kun ? o.y : o.x, ez = tik ? o.z : kun ? o.x : o.y;
      const wx = Math.min(NX, Math.max(1, Math.ceil(ex / K - .3))), wz = Math.min(NZ, Math.max(1, Math.ceil(ez / K - .3)));
      for (let j = 0; j <= NZ - wz; j++) {
        const lab = this.chuqur(Z0 + (j + wz / 2) * K), lim = uyum > 1 ? 8 : uyum ? Math.min(lab + .12 - ey, lab - .05) : lab - ey;
        for (let i = 0; i <= NX - wx; i++) {
          let h = 0;
          for (let q = j; q < j + wz && h <= lim; q++) for (let p = i; p < i + wx; p++) if (H[q * NX + p] > h) h = H[q * NX + p];
          if (h > lim) continue;
          const nx = h + j * .0006 + ((i * 7 + n * 5) % 9) * .0004 + (kun ^ (n & 1)) * .003;
          if (nx < eng) { eng = nx; T = { i, j, wx, wz, h, kun }; }
        }
      }
    }
    if (!T) return null;
    T.h2 = T.h + ey * .93;
    this.belgila(H, T);
    const z = Z0 + (T.j + T.wz / 2) * K, q = new Quaternion(), g = { position: new Vector3(X0 + (T.i + T.wx / 2) * K, this.tub(z) + T.h + ey / 2, z), quaternion: q, T };
    if (tik) q.setFromEuler(new Euler(0, n * 1.3, 0));
    else q.setFromEuler(new Euler(.12, T.kun * Math.PI / 2 + ((n * 37) % 11 - 5) * .012, 0)).multiply(new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, 0)));
    g.position.sub(markaz.clone().applyQuaternion(q));
    return g;
  },
  belgila(H, T) { for (let q = T.j; q < T.j + T.wz; q++) H.fill(T.h2, q * this.NX + T.i, q * this.NX + T.i + T.wx); },
  joylar(buyumlar) { const H = this.yangiXarita(); return buyumlar.map((b, n) => this.joyla(H, b, n, true)); },
  solish(b, tayyor) { // aravaga qo'shish; joy bo'lmasa false. tayyor – sinov() topib qo'ygan joy
    const j = tayyor || this.joyla(this.xarita, b, this.savat.length);
    if (!j) return false;
    if (tayyor) this.belgila(this.xarita, j.T);
    b.joy = j; this.savat.push(b);
    return true;
  },
  toldimi() { // eng kichik mahsulotga ham joy qolmaganda arava haqiqatan to'la
    this.kichik ??= Dokon.buyumlar.reduce((a, b) => { const v = q => { const o = Dokon.shakl[q.id].o; return o.x * o.y * o.z; }; return a.id === b.id || v(a) <= v(b) ? a : b; });
    return !this.joyla(this.xarita.slice(), this.kichik, this.savat.length);
  },
  sinov(b) { // shu mahsulotdan nechta sig'ishini sekin-asta aniqlaydi: sigadi(n) – n tasi sig'adimi
    const H = this.xarita.slice(), n0 = this.savat.length, joylar = [];
    let tola = false;
    return { joylar, sigadi: n => {
      while (!tola && joylar.length < n) { const j = this.joyla(H, b, n0 + joylar.length); if (j) joylar.push(j); else tola = true; }
      return joylar.length >= n;
    } };
  },
  olibTashla(id) { // oxirgi solingan shu mahsulotni chiqarish, qolganlari qayta joylashadi
    const i = this.savat.findLastIndex(b => b.id === id), [b] = this.savat.splice(i, 1);
    this.xarita = this.yangiXarita();
    this.savat.forEach((x, n) => { x.joy = this.joyla(this.xarita, x, n) || this.joyla(this.xarita, x, n, true); });
    this.savatniChiz();
    return b;
  },
  boshat() { const s = this.savat.splice(0); this.xarita = this.yangiXarita(); this.savatniChiz(); return s; },
  savatniChiz() { // bir xil mahsulotlar bitta to'plam (InstancedMesh) bo'lib chiziladi: 200 ta bo'lsa ham yengil
    const guruh = {}, m = new Matrix4(), bir = new Vector3(1, 1, 1), oq = new THREE.Color('#ffffff');
    for (const b of this.savat) if (!b.uchmoqda) (guruh[b.id] ??= []).push(b.joy);
    for (const id in this.ichT) if (!guruh[id]) this.ichT[id].forEach(t => { t.visible = false; });
    for (const id in guruh) {
      const ro = guruh[id];
      let T = this.ichT[id];
      if (!T || T[0].userData.sig < ro.length) {
        T?.forEach(t => { this.ichi.remove(t); t.dispose(); });
        const sig = Math.max(12, ro.length * 2);
        T = this.ichT[id] = Dokon.shakl[id].qism.map(q => {
          const t = new THREE.InstancedMesh(q.geo, q.mat, sig);
          t.frustumCulled = false; t.userData = { sig, geo: q.geo, uzoq: q.uzoq };
          for (let i = 0; i < sig; i++) t.setColorAt(i, oq);
          this.ichi.add(t);
          return t;
        });
      }
      T.forEach(t => {
        ro.forEach((j, i) => t.setMatrixAt(i, m.compose(j.position, j.quaternion, bir)));
        t.count = ro.length; t.visible = true; t.instanceMatrix.needsUpdate = true;
        t.geometry = ro.length > 40 ? t.userData.uzoq : t.userData.geo;
      });
    }
  },
  jami() { return this.savat.reduce((s, b) => s + narxi(b.p), 0); }
};

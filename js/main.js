// O'yin boshqaruvi: holatlar, interfeys va asosiy sikl
const jarayonlar = [];
const silliq = t => t * t * (3 - 2 * t);
// Vaqtga bog'liq harakat: tw(soniya, t => ...) tugaganda davom etadi
const tw = (sek, fn, ease = silliq) => new Promise(ok => jarayonlar.push({ t: 0, sek: Math.max(.001, sek), fn, ease, ok }));
const kut = sek => tw(sek, () => {});

const KARTALAR = [
  { nom: 'UZCARD', r1: '#0a4da2', r2: '#062a5c' },
  { nom: 'HUMO', r1: '#d0a040', r2: '#7a5a18' },
  { nom: 'VISA', r1: '#1a1f71', r2: '#3f49c9' }
];
const HAMYON = { 200000: 1, 100000: 2, 50000: 2, 20000: 3, 10000: 2, 5000: 3, 2000: 2, 1000: 1 };
const PUL_RANG = { 200000: '#7a5a9a', 100000: '#4a7a9a', 50000: '#a8604a', 20000: '#5a8a52', 10000: '#4a8a94', 5000: '#8a7a3a', 2000: '#6a6aa8', 1000: '#8a6a52' };

const Oyin = {
  holat: 'yuklanmoqda', nishon: null, kesim: new THREE.Frustum(), kesimM: new Matrix4(), barmoqli: matchMedia('(pointer:coarse)'), pufaklar: [], vaqt: 0,

  async boshla() {
    try {
      await new Promise(r => setTimeout(r, 30));
      await Dokon.yukla(el('sahna'));
    } catch (e) {
      console.error(e);
      el('yuklash').textContent = "3D sahna ochilmadi. Brauzeringizda WebGL yoqilganini tekshiring.";
      return;
    }
    const J = Dokon.joylar;
    this.sotuvchi = new Sotuvchi(Dokon.odamlar.SOTUVCHI, J.SOTUVCHI, Math.PI);
    this.qassob = new Sotuvchi(Dokon.odamlar.QASSOB, J.QASSOB, 0); // kolbasa bo'limi sotuvchisi
    for (const t of ['L', 'R']) this.qassob.qol[t].tinch.set(J.QASSOB.x + (t === 'L' ? .2 : -.2), 1.02, J.QASSOB.z + .27), this.qassob.bosh(t);
    // yana bir xaridor: javonlar orasida aylanib yuradi [x, z, to'xtash (s), qarash x, z]
    this.xaridor = new Xaridor(Dokon.odamlar.XARIDOR, Dokon.aravaNusxa(), [[-2.2, .9], [-2.2, -1.2, 5, -3.9, -1.2], [-2.2, -3.1], [-3.4, -4.2], [-5.4, -4.2], [-6.5, -3.1], [-6.5, -1.4, 6, -8.4, -1.4], [-6.5, .9], [-5.4, 1.9, 4, -5.2, 4], [-3.3, 1.9]]);
    this.xaridor.root.add(Object.assign(Dokon.soya(.95, .8)));
    ['nesquik', 'makaron', 'lays', 'musaffo', 'fanta15', 'oleyna'].map(id => ({ id, p: TOVAR[id] })).forEach((b, i, h) => {
      const j = Oyinchi.joylar(h)[i], n = Dokon.nusxa(b.id); n.position.copy(j.position); n.quaternion.copy(j.quaternion); this.xaridor.arava.add(n);
    });
    Dokon.scene.add(this.sotuvchi.root, this.qassob.root, this.xaridor.root);
    // tanlangan mahsulot atrofidagi sariq chiziq
    this.chiziqMat = new THREE.MeshBasicMaterial({ color: '#ffd400', side: THREE.BackSide, toneMapped: false });
    this.chiziq = new THREE.Group(); this.chiziq.matrixAutoUpdate = false; this.chiziq.visible = false;
    Dokon.scene.add(this.chiziq);

    Kassa.tayyorla();
    Korish.tayyorla();
    Oyinchi.boshla();
    this.interfeys();
    this.yangiRoyxat();
    this.olcham();
    Dokon.isit();
    this.sifatTanla();
    await this.oynalarniIsit();
    addEventListener('resize', () => this.olcham());
    this.holat = 'menyu';
    document.body.dataset.holat = 'menyu';
    el('boshlaBtn').disabled = false;
    el('boshlaBtn').textContent = "Do'konga kirish";
    el('yuklash').hidden = true;
    el('mSoni').textContent = PRODUCTS.length + ' xil';
    el('mDona').textContent = pul(Dokon.buyumlar.length);
    let eski = performance.now();
    const sikl = t => { requestAnimationFrame(sikl); this.haqiqiy = (t - eski) / 1000; eski = t; const t0 = performance.now(); this.kadr(Math.max(0, Math.min(.05, this.haqiqiy))); this.cpu = (this.cpu || 0) + performance.now() - t0; };
    requestAnimationFrame(sikl);
  },

  // ---------- Kirish sahnasi: kamera do'konni kadrma-kadr ko'rsatadi ----------
  KADRLAR: [ // kamera qayerdan → qayerga, nimaga qaraydi: qayerdan → qayerga
    [[-2.6, 2.05, 6.6], [.7, 1.9, 5.4], [-.6, 1.25, -5], [.6, 1.2, -5]],
    [[-6.2, 1.6, 1.6], [-6.2, 1.5, -2.6], [-8.9, 1.25, .1], [-8.9, 1.2, -4.1]],
    [[-3.1, 1.75, -3.5], [1.7, 1.6, -4.1], [-1.4, 1.25, -7], [2.2, 1.2, -7]],
    [[1.75, 1.6, 1.7], [1.75, 1.45, -2.4], [4.2, 1.05, -.6], [4.2, 1, -4.6]],
    [[3.7, 1.72, 3.1], [1.5, 1.58, 3.6], [2.7, 1.2, 5.3], [2.3, 1.28, 5.3]]
  ],
  kino(cam) {
    const SEK = 7.5, n = Math.floor(this.vaqt / SEK), t = this.vaqt / SEK - n, k = this.KADRLAR[n % this.KADRLAR.length];
    const o = (a, b, i) => a[i] + (b[i] - a[i]) * t;
    cam.position.set(o(k[0], k[1], 0), o(k[0], k[1], 1), o(k[0], k[1], 2));
    cam.lookAt(o(k[2], k[3], 0), o(k[2], k[3], 1), o(k[2], k[3], 2));
    el('parda').style.opacity = Math.max(0, 1 - Math.min(t, 1 - t) * SEK / .45);
  },

  olcham() {
    const c = Dokon.camera, w = innerWidth, h = innerHeight;
    Dokon.renderer.setSize(w, h, false);
    Korish.suratniOch();
    c.aspect = w / h;
    c.fov = w < h ? 82 : 68;
    c.updateProjectionMatrix();
  },

  ot(h) { this.holat = h; document.body.dataset.holat = h; },

  // ---------- Har kadr ----------
  kadr(dt) {
    this.vaqt += dt;
    for (let i = jarayonlar.length - 1; i >= 0; i--) {
      const j = jarayonlar[i];
      j.t += dt;
      const t = Math.min(1, j.t / j.sek);
      j.fn(j.ease(t));
      if (t >= 1) { jarayonlar.splice(i, 1); j.ok(); }
    }
    const cam = Dokon.camera;
    if (this.holat === 'yurish') { Oyinchi.yur(dt); Oyinchi.kamera(this.vaqt); this.qidir(); }
    else if (this.holat === 'menyu') {
      this.kino(cam);
    }
    Oyinchi.arava.visible = this.holat !== 'menyu';
    if (!['yurish', 'savat', 'mahsulot'].includes(this.holat)) Oyinchi.qollar.visible = false;
    if (this.holat !== 'yurish') Ovoz.arava(0);
    // sotuvchilar
    if (this.holat !== 'kassa') this.sotuvchi.qara = cam.position.distanceTo(this.sotuvchi.root.position) < 5 ? cam.position.clone() : null;
    this.qassob.qara = cam.position.z < -1.5 && Math.abs(cam.position.x) < 5 ? cam.position.clone() : null;
    cam.updateMatrixWorld();
    this.kesim.setFromProjectionMatrix(this.kesimM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const o of [this.sotuvchi, this.qassob, this.xaridor]) o.korinadimi(this.kesim);
    this.sotuvchi.yangila(dt, this.vaqt);
    this.qassob.yangila(dt, this.vaqt + 1.7);
    this.xaridor.yangila(dt, this.vaqt + .8);
    // muzlatkich eshiklari
    for (const k in Dokon.eshiklar) {
      const e = Dokon.eshiklar[k], och = (this.holat === 'yurish' && this.nishon?.slot.sec === k) || Korish.b?.slot.sec === k ? 1 : 0;
      if (och && e.och < .02) Ovoz.eshik();
      e.och += (och - e.och) * (1 - Math.exp(-dt * 7));
      e.obj.rotation.y = -e.och * 1.75;
    }
    this.pufakYangila(dt);
    if (Oyinchi.chizKerak) { Oyinchi.chizKerak = false; Oyinchi.savatniChiz(); }
    this.tezlik();
    if (!Korish.surat) { // mahsulot oynasi ochiq turganda do'kon qayta chizilmaydi, tayyor surati turadi
      Dokon.soyaYangila(dt);
      Dokon.saralash();
      Dokon.renderer.render(Dokon.scene, cam);
    }
    Korish.chiz(dt);
  },

  async oynalarniIsit() { // har oynani menyu ortida ko'rinmas qilib bir marta chizish: birinchi ochilganda tutilmasin
    const B = document.body, h = this.holat, p = document.createElement('div');
    const kadr = () => new Promise(k => requestAnimationFrame(() => requestAnimationFrame(k)));
    B.classList.add('isitish');
    await Korish.isit();
    p.className = 'pufak'; p.textContent = 'Assalomu alaykum! Mahsulotlaringizni sanab beraman. Naqdmi, kartami yoki QR? 0123456789';
    el('pufaklar').append(p);
    this.ot('kassa');
    for (const u of ['naqd', 'karta']) { this.usulTanla(u); await kadr(); }
    for (const q of ['tolov', 'telefon']) { this.panel(q); await kadr(); }
    this.panel(null); p.remove();
    for (const q of ['savat', 'chek', 'yurish']) { this.ot(q); await kadr(); }
    this.ot(h);
    B.classList.remove('isitish');
  },
  sifatTanla() { // videokarta tezligini o'lchab, silliq yuradigan aniqlikdan boshlaydi
    const r = Dokon.renderer, gl = r.getContext(), px = new Uint8Array(4);
    const olch = n => { const t = performance.now(); for (let i = 0; i < n; i++) r.render(Dokon.scene, Dokon.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t) / n; };
    olch(2);
    this.kadrMs = olch(8);
    if (this.kadrMs > 8.5) { r.setPixelRatio(r.getPixelRatio() * Math.max(.78, Math.sqrt(8.5 / this.kadrMs))); this.olcham(); }
    // videokarta uzilib qayta ulansa, suratlar qaytadan yuklanadi
    r.domElement.addEventListener('webglcontextrestored', () => location.reload());
  },
  tezlik() { // sekin kompyuterda aniqlikni o'zi pasaytiradi, bo'shasa qaytaradi. Kadr chizilishidan oldin chaqiriladi
    const dt = this.haqiqiy;
    if (!(dt < .25)) return; // yashirin oyna – o'lchov emas
    this.fpsT = (this.fpsT || 0) + dt; this.fpsN = (this.fpsN || 0) + 1;
    if (this.fpsT < 1) return;
    this.fps = this.fpsN / this.fpsT;
    const hisob = this.cpu / this.fpsN; // protsessor vaqti: sekinlik shundan bo'lsa aniqlikni pasaytirish yordam bermaydi
    this.fpsT = this.fpsN = this.cpu = 0;
    if (this.holat !== 'yurish') { this.past = 0; return; }
    const hz = this.hz = Math.min(60, Math.max(this.hz || 50, this.fps)); // ekran tezligi (60 dan ortig'i shart emas)
    this.past = this.fps < hz * .93 && hisob < 11 ? (this.past || 0) + 1 : 0;
    this.yaxshi = this.fps > hz * .96 ? (this.yaxshi || 0) + 1 : 0;
    const r = Dokon.renderer, pr = r.getPixelRatio(), eng = Math.min(devicePixelRatio, 1.5);
    let yangi = pr;
    if (this.past > 2) { this.past = 0; yangi = Math.max(eng * .6, pr * .88); this.sinash = (this.sinash || 12) * 2; } // qayta ko'tarishga har safar ko'proq kutadi
    else if (this.yaxshi >= (this.sinash || 12) && pr < eng) { this.yaxshi = 0; yangi = Math.min(eng, pr * 1.14); }
    if (yangi !== pr) { r.setPixelRatio(yangi); this.olcham(); }
  },

  ray: new THREE.Raycaster(),
  qidir() { // o'yinchi nimaga qarayapti
    const cam = Dokon.camera;
    this.ray.setFromCamera(Oyinchi.qulf || this.barmoqli.matches ? new THREE.Vector2(0, 0) : Oyinchi.sichqon, cam);
    cam.updateMatrixWorld();
    const n = Dokon.nishon(this.ray.ray);
    if (n !== this.nishon) {
      this.nishon = n;
      this.chiziq.visible = !!n;
      if (n) {
        this.chiziq.clear();
        const s = Dokon.shakl[n.id], c = s.markaz;
        s.qism.forEach(q => this.chiziq.add(new THREE.Mesh(q.geo, this.chiziqMat)));
        const o = s.quti.getSize(new Vector3()), k = v => 1 + .009 / Math.max(.02, v);
        this.chiziq.matrix.copy(n.m).multiply(new Matrix4().makeTranslation(c.x, c.y, c.z)).multiply(new Matrix4().makeScale(k(o.x), k(o.y), k(o.z))).multiply(new Matrix4().makeTranslation(-c.x, -c.y, -c.z));
        this.chiziq.matrixWorldNeedsUpdate = true;
      }
    }
    const S = this.sotuvchi.root.position, yaqin = Math.hypot(cam.position.x - S.x, cam.position.z - S.z) < 2.9 && cam.position.z < 4.5;
    this.kassada = yaqin;
    const M = el('maslahat');
    let html = '';
    if (n) {
      const p = n.p;
      html = `<b>${p.nom}</b><span class="yorliq${p.eski ? ' aksiya' : ''}">${pul(narxi(p))}<small> so'm</small></span>${p.kg ? `<i>${kgYoz(p.kg)} × ${pul(p.narx)}</i>` : ''}<em>Bosing — ko'rish</em>`;
    } else if (yaqin) html = Oyinchi.savat.length ? `<kbd>E</kbd><b>Kassaga berish</b><i>${Oyinchi.savat.length} ta mahsulot</i>` : '<b>Savatingiz bo\'sh</b><i>Avval mahsulot oling</i>';
    if (M.dataset.h !== html) { M.dataset.h = html; M.innerHTML = html; M.hidden = !html; }
    el('nishon').classList.toggle('faol', !!n);
    el('eBtn').classList.toggle('faol', yaqin && Oyinchi.savat.length > 0);
    if (cam.position.z < -2.6 && Math.abs(cam.position.x) < 4 && !this.qSalom) { this.qSalom = true; this.gapir(this.qassob, 'Marhamat, yangi kolbasalar! Oling, oling.', 4); }
    if (cam.position.z > 1) this.qSalom = false;
    if (yaqin && !this.kSalom) { this.kSalom = true; if (!Oyinchi.savat.length) this.gapir(this.sotuvchi, 'Assalomu alaykum! Xush kelibsiz!', 3); }
    if (!yaqin && cam.position.z < 1) this.kSalom = false;
  },

  // ---------- Mahsulot olish ----------
  korish(joy) { // bosilgan mahsulotni katta qilib ko'rsatish; joy – telefonda barmoq bosilgan nuqta
    if (this.holat !== 'yurish') return;
    if (joy) { this.ray.setFromCamera(joy, Dokon.camera); this.nishon = Dokon.nishon(this.ray.ray) || this.nishon; }
    const b = this.nishon;
    if (!b) return;
    this.nishon = null; this.chiziq.visible = false;
    Korish.och(b);
  },
  ol(ro, boshi, joylar = []) { // donalarni aravaga solish; boshi – birinchisi uchadigan joy (ko'rish oynasidan)
    const kir = [];
    for (const b of ro) { if (!Oyinchi.solish(b, joylar[kir.length])) break; b.uchmoqda = true; kir.push(b); }
    if (!kir.length) { this.xabar("Bu mahsulot aravaga sig'maydi."); Ovoz.xato(); return; }
    Dokon.korsatHammasi(kir, false);
    this.nishon = null; this.chiziq.visible = false;
    Ovoz.olish();
    // birinchi o'ntasi ko'z oldida uchadi, qolgani ular bilan birga arava ichida paydo bo'ladi
    const qad = Math.min(.11, 1 / kir.length);
    kir.forEach((b, i) => {
      const tushdi = () => { b.uchmoqda = false; Oyinchi.chizKerak = true; };
      if (i < 10) this.uchir(b, i ? null : boshi, i * qad).then(tushdi); else kut(.5 + i * qad).then(tushdi);
    });
    this.tepaYangila(kir[0].p);
    this.royxatYangila();
  },
  async uchir(b, boshi, kech) { // javondan (yoki ekrandagi joyidan) aravaga uchib keladi
    const m = Dokon.nusxa(b.id), a = new Vector3(), q0 = new Quaternion(), s = new Vector3(), ich = Oyinchi.ichi;
    b.m.decompose(a, q0, s);
    if (boshi) { q0.copy(boshi.q); a.copy(Dokon.shakl[b.id].markaz).multiplyScalar(-boshi.k).applyQuaternion(q0).add(boshi.joy); }
    m.position.copy(a); m.quaternion.copy(q0); m.scale.setScalar(boshi?.k ?? 1);
    if (kech) await kut(kech);
    Dokon.scene.add(m);
    const oxir = new Vector3(), q1 = new Quaternion();
    await tw(boshi ? .6 : .5, t => {
      if (boshi) m.scale.setScalar(boshi.k + (1 - boshi.k) * Math.min(1, t * 1.6));
      oxir.copy(b.joy.position); ich.localToWorld(oxir);
      ich.getWorldQuaternion(q1).multiply(b.joy.quaternion);
      m.position.lerpVectors(a, oxir, t); m.position.y += Math.sin(t * Math.PI) * .22;
      m.quaternion.slerpQuaternions(q0, q1, t);
    });
    Dokon.scene.remove(m); Ovoz.tushdi();
  },

  qaytar(id) {
    Dokon.korsat(Oyinchi.olibTashla(id), true);
    Ovoz.qaytarish();
    this.savatYangila(); this.tepaYangila(); this.royxatYangila();
  },
  // [{id, nom, narx (jami), n}] – bir xil mahsulotlar bitta qatorda, oxirgi olingani oxirida
  guruhla(ro) {
    const g = new Map();
    for (const c of ro) { const q = g.get(c.id) || { ...c, narx: 0, n: 0 }; q.n += c.n || 1; q.narx += c.narx; g.delete(c.id); g.set(c.id, q); }
    return [...g.values()];
  },

  tugma(k) {
    if (this.holat === 'yurish') {
      if (k === 'KeyE') { if (this.kassada && !this.nishon) this.kassaga(); else if (this.nishon) this.korish(); }
      if (k === 'Tab' || k === 'KeyB') this.savatniOch();
      if (k === 'KeyM') this.ovozAlmash();
    } else if (this.holat === 'mahsulot') {
      if (k === 'Escape') Korish.yop();
      if (k === 'KeyE') Korish.qosh();
    } else if (this.holat === 'savat' && ['Tab', 'KeyB', 'Escape'].includes(k)) this.savatniYop();
  },

  async kassaga() {
    if (!Oyinchi.savat.length) return;
    this.ot('kassa');
    Oyinchi.qulfniOch();
    this.nishon = null; this.chiziq.visible = false; el('maslahat').hidden = true; el('maslahat').dataset.h = '';
    this.sotuvchi.qara = Dokon.joylar.KAMERA.clone();
    this.tepaYangila();
    Oyinchi.aravaKassaga();
    await this.kameraga(Dokon.joylar.KAMERA, new Vector3(2.42, 1.17, 5.1), .8);
    Kassa.boshla();
  },
  kameraga(joy, qaraNuqta, sek) {
    const c = Dokon.camera, a = c.position.clone(), q0 = c.quaternion.clone();
    const q1 = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(joy, qaraNuqta, new Vector3(0, 1, 0)));
    return tw(sek, t => { c.position.lerpVectors(a, joy, t); c.quaternion.slerpQuaternions(q0, q1, t); });
  },

  // ---------- Interfeys ----------
  interfeys() {
    el('boshlaBtn').onclick = () => {
      Ovoz.boshla(); Ovoz.xush();
      el('parda').style.opacity = 1;
      tw(.9, t => { el('parda').style.opacity = 1 - t; });
      this.ot('yurish');
      Dokon.renderer.domElement.requestPointerLock?.()?.catch?.(() => {});
    };
    el('manbaBtn').onclick = () => el('manba').showModal();
    el('ovozBtn').onclick = () => this.ovozAlmash();
    el('savatBtn').onclick = () => this.holat === 'savat' ? this.savatniYop() : this.savatniOch();
    el('savatYop').onclick = () => this.savatniYop();
    el('eBtn').onclick = () => this.tugma('KeyE');
    el('savatRoyxat').onclick = e => { const b = e.target.closest('[data-id]'); if (b) this.qaytar(b.dataset.id); };
    document.querySelectorAll('[data-usul]').forEach(b => { b.onclick = () => this.usulTanla(b.dataset.usul); });
    document.querySelectorAll('[data-orqaga]').forEach(b => { b.onclick = () => this.tolovniOch(); });
    el('kartalar').innerHTML = KARTALAR.map((k, i) => `<button class="karta" data-k="${i}" style="--r1:${k.r1};--r2:${k.r2}"><span class="chip"></span><b>${k.nom}</b><i>•••• 2026</i></button>`).join('');
    el('kartalar').onclick = e => { const b = e.target.closest('[data-k]'); if (b) { this.panel(null); Kassa.karta(KARTALAR[+b.dataset.k]); } };
    el('hamyon').onclick = e => { const b = e.target.closest('[data-p]'); if (b && this.pul[b.dataset.p] > 0) { this.pul[b.dataset.p]--; this.berildi.push(+b.dataset.p); Ovoz.pul(); this.naqdYangila(); } };
    el('berilgan').onclick = e => { const b = e.target.closest('[data-q]'); if (b) { const [v] = this.berildi.splice(+b.dataset.q, 1); this.pul[v]++; Ovoz.pul(); this.naqdYangila(); } };
    el('berBtn').onclick = () => { const s = this.berildi.reduce((a, b) => a + b, 0); this.panel(null); Kassa.naqd(s, this.naqdJami()); };
    el('qrTola').onclick = () => this.qrTola();
    el('yangiBtn').onclick = () => this.yangiXarid();
    this.tepaYangila();
  },

  ovozAlmash() { const y = Ovoz.almashtir(); el('ovozBtn').setAttribute('aria-pressed', y); el('ovozBtn').title = y ? "Ovozni o'chirish" : 'Ovozni yoqish'; },

  tepaYangila(p) {
    const kassa = this.holat === 'kassa', ro = kassa ? Kassa.chek : Oyinchi.savat.map(b => ({ id: b.id, nom: b.p.nom, narx: narxi(b.p) }));
    const ox = kassa ? ro.at(-1) : p ? { id: p.id, nom: p.nom, narx: narxi(p), ean: p.ean, izoh: p.kg ? `${kgYoz(p.kg)} × ${pul(p.narx)}` : '' } : ro.at(-1);
    el('tepaRasm').innerHTML = ox ? Dokon.rasm(ox.id) : '';
    el('tepaNom').textContent = ox ? ox.nom : kassa ? 'Skanerlash boshlanmoqda…' : 'Arava hozircha bo\'sh';
    el('tepaKod').textContent = ox ? [ox.izoh, ox.ean && 'Shtrix-kod ' + ox.ean].filter(Boolean).join('  ·  ') : kassa ? '' : 'Javondan mahsulot tanlang';
    el('tepaNarx').textContent = ox ? pul(ox.narx) : '0';
    el('tepaJami').textContent = pul(kassa ? Kassa.jami : Oyinchi.jami());
    el('tepaSoni').textContent = ro.reduce((s, c) => s + (c.n || 1), 0) + ' ta';
    el('tepaYozuv').textContent = kassa ? 'Skanerlandi' : 'Savatda';
    el('savatSoni').textContent = Oyinchi.savat.length;
    const L = el('tepaRoyxat');
    L.innerHTML = this.guruhla(ro).slice(-8).map(c => `<li>${Dokon.rasm(c.id)}${c.nom}${c.n > 1 ? ` ×${c.n}` : ''}<b>${pul(c.narx)}</b></li>`).join('');
    L.scrollLeft = L.scrollWidth;
    const T = el('tepaYorliq'); T.classList.remove('yangi'); void T.offsetWidth; if (ox) T.classList.add('yangi');
  },

  yangiRoyxat() { // tasodifiy xarid ro'yxati
    const bolim = [['cola15', 'pepsi1', 'fanta1', 'hydro', 'lipton', 'sprite1'], ['moskov', 'doktor', 'andalus', 'zaytun', 'timsosiska', 'ovchi'], ['musaffo', 'qatiq', 'activia', 'nesqchoco'], ['lays', 'milka', 'kitkat', 'nescafe', 'nutella', 'pringles'], ['olma', 'banan', 'non', 'anor', 'limon'], ['oleyna', 'turon', 'guruch', 'makaron', 'heinz', 'domestos']];
    this.royxat = bolim.map(b => b[Math.random() * b.length | 0]).sort(() => Math.random() - .5).slice(0, 5);
    this.royxatYangila();
  },
  royxatYangila() {
    const bor = new Set([...Oyinchi.savat.map(b => b.id), ...Kassa.chek.map(c => c.id)]);
    el('royxat').innerHTML = this.royxat.map(id => `<li class="${bor.has(id) ? 'bor' : ''}">${Dokon.rasm(id)}<span>${TOVAR[id].nom}</span></li>`).join('');
    this.bajarildi = this.royxat.filter(id => bor.has(id)).length;
  },

  savatniOch() { this.ot('savat'); Oyinchi.qulfniOch(); this.savatYangila(); },
  savatniYop() { this.ot('yurish'); Dokon.renderer.domElement.requestPointerLock?.()?.catch?.(() => {}); },
  savatYangila() {
    const s = this.guruhla(Oyinchi.savat.map(b => ({ id: b.id, nom: b.p.nom, narx: narxi(b.p) })));
    el('savatRoyxat').innerHTML = s.length ? s.map(c => `<li>${Dokon.rasm(c.id)}<span>${c.nom}${c.n > 1 ? `<small>${c.n} dona</small>` : ''}</span><b>${pul(c.narx)}</b><button data-id="${c.id}" aria-label="${c.nom} — bittasini javonga qaytarish">Qaytarish</button></li>`).join('') : '<li class="bosh">Savat bo\'sh</li>';
    el('savatJami').textContent = pul(Oyinchi.jami()) + " so'm";
  },

  // ---------- To'lov oynalari ----------
  panel(qaysi) { for (const p of ['tolov', 'naqdPanel', 'kartaPanel', 'telefon']) el(p).hidden = p !== qaysi; },
  tolovniOch() {
    this.sotuvchi.qara = Dokon.joylar.KAMERA.clone();
    if (el('telefon').hidden === false) { Kassa.ekranChiz(); this.kameraga(Dokon.joylar.KAMERA, new Vector3(2.42, 1.17, 5.1), .5); }
    this.panel('tolov');
  },
  usulTanla(u) {
    if (u === 'naqd') { this.pul = { ...HAMYON }; this.berildi = []; this.naqdYangila(); this.panel('naqdPanel'); }
    if (u === 'karta') { this.panel('kartaPanel'); el('kartaSumma').textContent = pul(Kassa.jami) + " so'm"; }
    if (u === 'qr') this.qrBoshla();
  },
  naqdJami() { return Math.floor(Kassa.jami / 50) * 50; }, // eng mayda tanga – 50 so'm
  naqdYangila() {
    const j = this.naqdJami(), s = this.berildi.reduce((a, b) => a + b, 0);
    const kup = (v, attr, n) => `<button class="kupyura" ${attr} style="--r:${PUL_RANG[v]}" aria-label="${pul(v)} so'm"${n === 0 ? ' disabled' : ''}><b>${pul(v)}</b><i>so'm</i>${n != null ? `<span>×${n}</span>` : ''}</button>`;
    el('hamyon').innerHTML = KUPYURA.map(v => kup(v, `data-p="${v}"`, this.pul[v])).join('');
    el('berilgan').innerHTML = this.berildi.length ? this.berildi.map((v, i) => kup(v, `data-q="${i}"`)).join('') : '<p>Pul ustiga bosib, sotuvchiga bering</p>';
    el('naqdJami').textContent = pul(j) + " so'm" + (j !== Kassa.jami ? ' (yaxlitlangan)' : '');
    el('naqdBerildi').textContent = pul(s) + " so'm";
    const yet = s >= j;
    el('naqdQoldi').textContent = yet ? 'Qaytim ' + pul(s - j) + " so'm" : 'Yana ' + pul(j - s) + " so'm kerak";
    el('naqdQoldi').classList.toggle('yetdi', yet);
    el('berBtn').disabled = !yet;
    const bor = Object.entries(this.pul).reduce((a, [v, n]) => a + v * n, 0);
    if (!yet && s + bor < j) el('naqdQoldi').textContent = "Naqd pulingiz yetmaydi — karta yoki QR bilan to'lang";
  },
  async qrBoshla() {
    const T = el('telefon');
    this.panel('telefon');
    T.dataset.bosqich = 'skaner';
    Kassa.ekranChiz(null, Kassa.qrMatn());
    Oyin.gapir(this.sotuvchi, 'Ekrandagi QR kodni skaner qiling.', 3);
    this.sotuvchi.qara = Dokon.EKRAN.getWorldPosition(new Vector3());
    // kamera ekrandagi QR kodga yaqinlashadi – telefon oynasidan o'sha ko'rinadi
    const g = Dokon.EKRAN.geometry; g.computeBoundingBox();
    const mk = Dokon.EKRAN.localToWorld(g.boundingBox.getCenter(new Vector3()));
    const n = new Vector3().fromBufferAttribute(g.attributes.normal, 0).transformDirection(Dokon.EKRAN.matrixWorld);
    const ong = new Vector3().crossVectors(new Vector3(0, 1, 0), n).normalize();
    mk.addScaledVector(ong, -.11).y -= .012;
    await this.kameraga(mk.clone().addScaledVector(n, .5), mk, .7);
    await kut(1.3);
    if (T.hidden) return;
    Ovoz.nota(1800, 0, .09, .16);
    el('qrSumma').textContent = pul(Kassa.jami) + " so'm";
    el('qrChek').textContent = '№ ' + Kassa.chekRaqam;
    T.dataset.bosqich = 'tasdiq';
  },
  async qrTola() {
    const T = el('telefon');
    T.dataset.bosqich = 'kutish';
    await kut(1.1);
    T.dataset.bosqich = 'tayyor';
    Ovoz.tasdiq();
    await kut(1);
    this.panel(null);
    Kassa.termChiz("TO'LANDI", pul(Kassa.jami) + " so'm", '#0f7a3e');
    Kassa.ekranChiz();
    await this.kameraga(Dokon.joylar.KAMERA, new Vector3(2.42, 1.17, 5.1), .6);
    Kassa.tolandi('QR kod');
  },

  chekniKorsat() {
    const u = Kassa.usul, d = new Date(), qator = (a, b, c = '') => `<tr class="${c}"><td>${a}</td><td>${b}</td></tr>`;
    const guruh = {};
    Kassa.chek.forEach(c => { (guruh[c.id] ??= { ...c, narx: c.dona, n: 0 }).n += c.n; });
    el('chekQator').innerHTML = Object.values(guruh).map(c => qator(`${c.nom}<small>${c.izoh || (c.n > 1 ? `${c.n} × ${pul(c.narx)}` : c.ean)}${c.izoh && c.n > 1 ? ` · ${c.n} dona` : ''}</small>`, pul(c.narx * c.n))).join('');
    el('chekJami').innerHTML = (u.yaxlit ? qator('Yaxlitlash', '−' + pul(u.yaxlit)) : '') + qator('JAMI', pul(u.jamiNaqd ?? Kassa.jami) + " so'm", 'jami') + qator("To'lov turi", u.usul) + (u.berildi ? qator('Berildi', pul(u.berildi)) + qator('Qaytim', pul(u.qaytim)) : '');
    el('chekSana').textContent = `${d.toLocaleDateString('ru-RU')} ${d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}  ·  Chek № ${Kassa.chekRaqam}`;
    const n = this.bajarildi;
    el('natija').textContent = n === 5 ? "Xarid ro'yxati to'liq bajarildi. Zo'r!" : `Xarid ro'yxatidan ${n} tasi olindi (5 tadan)`;
    this.ot('chek');
    el('yangiBtn').focus();
  },

  yangiXarid() {
    Dokon.korsatHammasi(Dokon.buyumlar.filter(b => b.olingan), true);
    Kassa.tozala();
    this.yangiRoyxat();
    Oyinchi.joy.set(2.38, 0, 3.0); Oyinchi.yaw = Oyinchi.aYaw = 0; Oyinchi.pitch = -.17; Oyinchi.aravaQoy();
    this.ot('yurish'); this.tepaYangila();
    Dokon.renderer.domElement.requestPointerLock?.()?.catch?.(() => {});
  },

  // ---------- Gap pufakchasi va xabar ----------
  gapir(kim, matn, sek) {
    this.pufaklar = this.pufaklar.filter(p => { if (p.kim === kim) p.e.remove(); return p.kim !== kim; });
    const e = document.createElement('div');
    e.className = 'pufak'; e.textContent = matn;
    el('pufaklar').append(e);
    this.pufaklar.push({ kim, e, t: sek });
    kim.gap = Math.min(sek * .7, matn.length * .055);
  },
  pufakYangila(dt) {
    const c = Dokon.camera;
    c.updateMatrixWorld();
    this.tepaPast = this.pufaklar.length ? el('tepa').getBoundingClientRect().bottom : 0;
    this.pufaklar = this.pufaklar.filter(p => {
      p.t -= dt;
      if (p.t <= 0) { p.e.remove(); return false; }
      const v = p.kim.boshNuqta().project(c), bor = v.z < 1 && Math.abs(v.x) < 1.1 && !['chek', 'menyu'].includes(this.holat);
      p.e.style.opacity = bor ? Math.min(1, p.t * 4) : 0;
      const x = Math.max(150, Math.min(innerWidth - 150, (v.x * .5 + .5) * innerWidth)), y = Math.max(this.tepaPast + p.e.offsetHeight + 12, (.5 - v.y * .5) * innerHeight); // tepa panel ostida qolmasin
      p.e.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
      return true;
    });
  },
  xabar(m) { const x = el('xabar'); x.textContent = m; x.classList.add('bor'); clearTimeout(this.xt); this.xt = setTimeout(() => x.classList.remove('bor'), 2200); }
};

Oyin.boshla();

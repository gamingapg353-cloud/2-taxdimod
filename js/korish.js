// Mahsulotni yaqindan ko'rish: bosilgan narsa javondan ekranga chiqadi, uni aylantirish mumkin,
// yonidagi oynada narxi, muddati, soni va shu bo'limdagi boshqa mahsulotlar turadi.

// Javon bo'limi: [nomi, do'kondagi joyi (kirishdan qaraganda), yaroqlilik muddati – kun]
const BOLIM = {
  ich1: ['Ichimliklar', "Chap devor, 1-muzlatkich", 270], ich2: ['Ichimliklar', "Chap devor, 2-muzlatkich", 270],
  ich3: ['Ichimliklar', "Chap devor, 3-muzlatkich", 270], ich4: ['Ichimliklar', "Chap devor, 4-muzlatkich", 270],
  ich5: ['Ichimliklar', "Chap devor, 5-muzlatkich", 270],
  sut: ['Sut mahsulotlari', "O'ng devor, ochiq muzlatkich", 21],
  kolbasa: ['Kolbasalar', "Do'konning to'ri, peshtaxta", 30], osma: ['Kolbasalar', "Do'konning to'ri, ilgaklarda", 30],
  chips: ['Chips va gazak', 'Chapdagi javon', 180], shirin: ['Shirinliklar', 'Chapdagi javon', 270],
  choy: ['Qahva va nonushta', "O'rtadagi javon", 540], bakaleya: ['Bakaleya', "O'rtadagi javon", 360],
  sous: ['Sous va konserva', "O'ngdagi javon", 540], uy: ['Uy uchun', "O'ngdagi javon", 1080],
  kassa: ['Shirinliklar', 'Kassa yonida', 270], non: ['Issiq non', "O'ng devor, kassa yaqinida", 2],
  ...Object.fromEntries([['olma', 30], ['banan', 7], ['anor', 30], ['nok', 20], ['limon', 30], ['piyoz', 60]]
    .map(([k, kun]) => [k, ['Meva va sabzavot', 'Kirish yonida, chapda', kun]]))
};

const Korish = {
  b: null, surat: false, soni: 1, zum: 1, qora: 0, t: 0, yaw: 0, pitch: 0, suril: null, matlar: new Map(),

  tayyorla() {
    this.sahna = new THREE.Scene();
    this.sahna.environment = Dokon.scene.environment;
    this.sahna.environmentIntensity = .8;
    const d = new THREE.DirectionalLight('#fff8ec', 2.3), o = new THREE.DirectionalLight('#dfeaff', .8);
    d.position.set(-1.6, 2.2, 2.6); o.position.set(2.5, .6, -1);
    this.sahna.add(new THREE.HemisphereLight('#ffffff', '#cfc8bc', 1.35), d, o);
    this.cam = new THREE.PerspectiveCamera(28, 1, .05, 6);
    // orqa fonni qoraytiruvchi parda
    this.pardaMat = new THREE.MeshBasicMaterial({ color: '#0c0d10', transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false });
    const yuza = new THREE.PlaneGeometry(2, 2);
    this.parda = new THREE.Scene(); this.parda.add(new THREE.Mesh(yuza, this.pardaMat));
    // do'konning to'xtatilgan surati: oyna ochiq turganda butun do'konni qayta chizmaslik uchun
    this.suratMat = new THREE.RawShaderMaterial({
      uniforms: { t: { value: null }, k: { value: 0 }, r: { value: new THREE.Color('#0c0d10') } }, depthTest: false, depthWrite: false,
      vertexShader: 'attribute vec3 position; varying vec2 v; void main() { v = position.xy * .5 + .5; gl_Position = vec4( position, 1. ); }',
      fragmentShader: 'precision mediump float; uniform sampler2D t; uniform float k; uniform vec3 r; varying vec2 v; void main() { gl_FragColor = vec4( mix( texture2D( t, v ).rgb, r, k ), 1. ); }'
    });
    this.fon = new THREE.Scene(); this.fon.add(Object.assign(new THREE.Mesh(yuza, this.suratMat), { frustumCulled: false }));
    this.pardaCam = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
    // egish > aylantirish > model markazi
    this.guruh = new THREE.Group(); this.ich = new THREE.Group(); this.guruh.add(this.ich); this.sahna.add(this.guruh);
    // birinchi ochilishda tutilib qolmasligi uchun shaderlar oldindan tayyorlanadi
    const bor = new Set();
    for (const id in Dokon.shakl) Dokon.shakl[id].qism.forEach(q => { if (!bor.has(q.mat)) { bor.add(q.mat); this.ich.add(new THREE.Mesh(q.geo, this.mat(q.mat))); } });
    const r = Dokon.renderer;
    r.setScissorTest(true); r.setScissor(0, 0, 8, 8);
    this.ich.children.forEach(m => { m.frustumCulled = false; });
    r.render(this.sahna, this.cam); r.render(this.parda, this.pardaCam);
    r.setScissorTest(false);
    this.ich.clear();

    const c = Dokon.renderer.domElement;
    c.addEventListener('pointerdown', e => { if (Oyin.holat === 'mahsulot') { this.suril = { x: e.clientX, y: e.clientY, id: e.pointerId }; try { c.setPointerCapture(e.pointerId); } catch {} } });
    c.addEventListener('pointermove', e => {
      const s = this.suril;
      if (!s || s.id !== e.pointerId) return;
      this.yaw += (e.clientX - s.x) * .011;
      this.pitch = Math.max(-.7, Math.min(1.2, this.pitch + (e.clientY - s.y) * .008));
      s.x = e.clientX; s.y = e.clientY;
    });
    for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { this.suril = null; });
    c.addEventListener('wheel', e => { if (this.b) this.zum = Math.max(.7, Math.min(1.5, this.zum * (1 - e.deltaY * .0009))); }, { passive: true });

    el('kYop').onclick = () => this.yop();
    // − va +: bosib tursa tez sanaydi
    for (const [t, d] of [['kKam', -1], ['kKop', 1]]) {
      const e = el(t), qosh = () => { this.soni += d; this.sonYangila(); }, toxta = () => { clearTimeout(this.tk); };
      e.onclick = x => { if (!x.detail) qosh(); }; // klaviaturadan
      e.addEventListener('pointerdown', () => {
        qosh(); toxta();
        const yana = () => { if (e.disabled || !this.b) return; qosh(); this.tk = setTimeout(yana, 60); };
        this.tk = setTimeout(yana, 380);
      });
      for (const n of ['pointerup', 'pointerleave', 'pointercancel']) e.addEventListener(n, toxta);
    }
    el('kQosh').onclick = () => this.qosh();
    el('kQator').onclick = e => { const t = e.target.closest('[data-id]'); if (t) this.almash(t.dataset.id); };
  },
  async isit() { // oynani yuklash pardasi ostida bir marta ochib-yopish: birinchi bosishda tutilmasin
    const o = Oyin.holat, r = Dokon.renderer, kadr = () => new Promise(k => requestAnimationFrame(k));
    Oyin.ot('mahsulot'); el('korish').style.opacity = .01;
    this.qoy(Dokon.buyumlar[0]); this.t = 1; this.qora = .6;
    r.render(this.sahna, this.cam);
    this.chiz(0); this.chiz(0);
    await kadr(); await kadr();
    Dokon.korsat(this.b, true);
    this.belgi = this.b = null; this.ich.clear(); this.qora = 0; this.suratniOch(); jarayonlar.length = 0;
    el('korish').style.opacity = ''; Oyin.ot(o);
  },
  mat(m) { // javondagi materialning shu sahna uchun nusxasi
    if (!this.matlar.has(m)) this.matlar.set(m, m.clone());
    return this.matlar.get(m);
  },

  och(b) {
    if (this.b) Dokon.korsat(this.b, true); // hali joyiga qaytib ulgurmagani
    Oyin.ot('mahsulot');
    Oyinchi.qulfniOch(); Oyinchi.tez.set(0, 0, 0);
    this.qoy(b);
    el('korish').scrollTop = 0;
    el('kQosh').focus({ preventScroll: true });
  },
  almash(id) { // "Shu bo'limdan" ro'yxatidan boshqasini tanlash
    const sec = BOLIM[this.b.slot.sec][0], bosh = Dokon.buyumlar.filter(x => x.id === id && !x.olingan);
    const b = bosh.find(x => BOLIM[x.slot.sec][0] === sec) || bosh[0];
    if (!b) return;
    Dokon.korsat(this.b, true);
    this.qoy(b);
  },
  qoy(b) {
    this.b = b; this.suratniOch(); this.soni = 1; this.zum = 1; this.yaw = -.35; this.suril = null;
    this.pitch = b.p.shape === 'non' ? .95 : .12; // yassi narsaning (non) usti ko'rinib turadi
    Dokon.korsat(b, false);
    this.javonda = this.bosh().length + 1;
    this.sinov = Oyinchi.sinov(b);
    Ovoz.olish();
    const { o, markaz, qism, yaqin } = Dokon.shakl[b.id], g = new THREE.Group();
    (yaqin || qism).forEach(q => g.add(new THREE.Mesh(q.geo, this.mat(q.mat))));
    g.rotation.x = TIKLA[b.id] || 0;
    g.position.copy(markaz).applyEuler(g.rotation).negate();
    this.ich.clear(); this.ich.add(g);
    // kolbasa va baget kabi uzun narsalar qiya ko'rsatiladi
    this.qiya = o.y > o.x * 2.6 && ['sausage', 'baget'].includes(b.p.shape) ? -.8 : 0;
    const tik = TIKLA[b.id], by = tik ? o.z : o.y, en = Math.hypot(o.x, tik ? o.y : o.z), si = Math.abs(Math.sin(this.qiya)), co = Math.cos(this.qiya);
    this.eni = en * co + by * si; this.boyi = by * co + en * si;
    this.harakat(1);
    this.yoz();
  },
  harakat(oxir, sek = .5) {
    const bosh = this.t, belgi = this.belgi = {};
    if (oxir) this.t = 0;
    return tw(sek, k => { if (this.belgi === belgi) this.t = oxir ? k : bosh * (1 - k); }).then(() => this.belgi === belgi);
  },
  async yop() { // olmasdan yopish: mahsulot javonga qaytadi
    if (Oyin.holat !== 'mahsulot') return;
    this.davom();
    Ovoz.qaytarish();
    if (await this.harakat(0, .24)) { Dokon.korsat(this.b, true); this.b = null; this.ich.clear(); }
  },
  davom() { this.suratniOch(); Oyin.ot('yurish'); Dokon.renderer.domElement.requestPointerLock?.()?.catch?.(() => {}); },

  bosh() { return Dokon.buyumlar.filter(x => x.id === this.b.id && !x.olingan); }, // javonda qolganlari
  qosh() {
    if (Oyin.holat !== 'mahsulot') return;
    const n = this.soni;
    if (!this.sinov.sigadi(n)) { Ovoz.xato(); return; }
    const b = this.b, pos = b.pos, qolgan = this.bosh().sort((x, y) => x.pos.distanceToSquared(pos) - y.pos.distanceToSquared(pos)).slice(0, n - 1);
    // ekrandagi joyidan aravaga uchadi
    const cam = Dokon.camera, U = .7, m = this.guruh.position, z = -m.z, H = this.H, W = H * innerWidth / innerHeight;
    const yon = new Vector3(m.x / z / W * 2, m.y / z / H * 2, .5).unproject(cam).sub(cam.position).normalize();
    const boshi = {
      joy: cam.position.clone().addScaledVector(yon, U),
      q: cam.quaternion.clone().multiply(this.guruh.quaternion).multiply(this.ich.quaternion).multiply(this.ich.children[0].quaternion),
      k: this.guruh.scale.x / z * U * 2 * Math.tan(cam.fov * Math.PI / 360) / H
    };
    this.belgi = null; this.b = null; this.ich.clear();
    this.davom();
    Oyin.ol([b, ...qolgan], boshi, this.sinov.joylar);
  },

  // ---------- Har kadr: asosiy tasvir ustiga chiziladi ----------
  chiz(dt) {
    const maq = Oyin.holat === 'mahsulot' ? .6 : 0;
    this.qora += (maq - this.qora) * (1 - Math.exp(-dt * 9));
    if (!this.b && this.qora < .01) return;
    const r = Dokon.renderer;
    r.autoClear = false;
    if (!this.surat && maq && this.t === 1 && maq - this.qora < .01) this.suratOl(r); // hammasi joyiga kelgach fon muzlaydi
    if (this.surat) { this.suratMat.uniforms.k.value = this.qora; r.render(this.fon, this.pardaCam); }
    else { this.pardaMat.opacity = this.qora; r.render(this.parda, this.pardaCam); }
    if (this.b) {
      this.joyla(dt);
      r.clearDepth();
      r.render(this.sahna, this.cam);
    }
    r.autoClear = true;
  },
  suratOl(r) {
    const w = r.domElement.width, h = r.domElement.height, u = this.suratMat.uniforms.t;
    if (u.value?.image.width !== w || u.value?.image.height !== h) { u.value?.dispose(); u.value = new THREE.FramebufferTexture(w, h); }
    r.copyFramebufferToTexture(u.value);
    this.surat = true;
  },
  suratniOch() { this.surat = false; },
  joyla(dt) {
    const c = this.cam, w = innerWidth, h = innerHeight, P = el('korish'), g = this.guruh, t = this.t;
    c.aspect = w / h; c.updateProjectionMatrix();
    const H = this.H = 2 * Math.tan(c.fov * Math.PI / 360), W = H * w / h; // 1 metr naridagi ko'rinish o'lchami
    // oynadan bo'sh qolgan joyning o'rtasi: kompyuterda chapda, telefonda tepada
    if (P.offsetWidth) this.bosh_ = P.offsetWidth > w * .8 ? [w, P.offsetTop] : [P.offsetLeft, h];
    const [bw, bh] = this.bosh_ || [w, h];
    const k1 = Math.min(.66 * bh / h * H / this.boyi, .74 * bw / w * W / this.eni) * this.zum;
    // boshlanishi: javondagi o'z joyi va kattaligi
    const cam = Dokon.camera, v = this.b.pos.clone().project(cam), uz = Math.max(.2, this.b.pos.distanceTo(cam.position));
    const k0 = H / (uz * 2 * Math.tan(cam.fov * Math.PI / 360));
    const L = (a, b) => a + (b - a) * t;
    g.position.set(L(v.x * W / 2, (bw / 2 / w - .5) * W), L(v.y * H / 2, (.5 - bh / 2 / h) * H), -1 - this.boyi * k1 * .5);
    // orqaroq turgani uchun kichrayishini qoplash
    const z = -g.position.z; g.position.x *= z; g.position.y *= z;
    g.scale.setScalar(L(k0, k1) * z);
    if (!this.suril && t > .98) this.yaw += dt * .32;
    g.rotation.set(this.pitch * t, 0, this.qiya * t);
    this.ich.rotation.y = this.yaw * t;
  },

  // ---------- Oyna ----------
  yoz() {
    const { b } = this, p = b.p, [bolim, joy, kun] = BOLIM[b.slot.sec];
    el('kBolim').textContent = bolim;
    el('kNom').textContent = p.nom;
    el('kIzoh').textContent = p.kg ? "Vazni bo'yicha sotiladi" : 'Shtrix-kod ' + p.ean;
    el('kNarx').textContent = pul(p.narx);
    el('kBirlik').textContent = p.kg ? "so'm / kg" : "so'm";
    // muddat o'yin uchun taxminiy: har mahsulotga doimiy ulush, bugungi kundan hisoblanadi
    let x = 7; for (const c of p.id) x = (x * 31 + c.charCodeAt(0)) % 997;
    const qoldi = Math.max(1, Math.round(kun * (.45 + x / 997 * .5))), s = new Date(); s.setDate(s.getDate() + qoldi);
    el('kSana').textContent = [s.getDate(), s.getMonth() + 1, s.getFullYear()].map(v => String(v).padStart(2, '0')).join('.') + ' gacha yaroqli';
    el('kYol').style.width = qoldi / kun * 100 + '%';
    el('kMuddat').textContent = 'Yaroqlilik muddati ' + (kun >= 180 ? kun / 30 + ' oy' : kun + ' kun');
    el('kJoy').textContent = joy;
    el('kBol').textContent = bolim;
    // shu bo'limdagi keyingi uchta mahsulot
    const hamma = [...new Set(Object.keys(PLANOGRAM).filter(k => BOLIM[k][0] === bolim).flatMap(k => PLANOGRAM[k].flat()))], i = hamma.indexOf(p.id);
    const yana = [...hamma.slice(i + 1), ...hamma.slice(0, i)].slice(0, 3).map(id => TOVAR[id]);
    el('kQator').innerHTML = yana.map(q => `<li><button type="button" data-id="${q.id}">${Dokon.rasm(q.id)}<span>${q.nom}${q.kg ? '<small>1 kg</small>' : ''}</span><b>${pul(q.narx)}</b></button></li>`).join('');
    this.sonYangila();
  },
  sonYangila() {
    const p = this.b.p, { sinov, javonda } = this;
    this.soni = Math.max(1, Math.min(this.soni, javonda));
    const joy = sinov.sigadi(this.soni); // birinchisi ham sig'masa – false
    if (!joy) this.soni = Math.max(1, sinov.joylar.length);
    const yoq = !sinov.joylar.length, yana = !yoq && this.soni < javonda && sinov.sigadi(this.soni + 1);
    el('kSoni').textContent = p.kg ? (p.kg * this.soni).toFixed(2).replace('.', ',') + ' kg' : this.soni + ' dona';
    el('kJami').textContent = pul(narxi(p) * this.soni) + " so'm";
    el('kKam').disabled = this.soni <= 1;
    el('kKop').disabled = !yana;
    el('kQosh').disabled = yoq;
    el('kQosh').textContent = yoq ? "Aravaga sig'maydi" : 'Aravaga solish';
    el('kChek').textContent = yoq ? (Oyinchi.toldimi() ? "Arava to'ldi: kassaga boring yoki savatdan biror narsani qaytaring" : "Bunga joy yetmaydi, lekin kichikroq mahsulot hali sig'adi") : yana ? '' : this.soni < javonda ? `Aravaga yana ${this.soni} ta sig'adi` : `Javonda ${javonda} ta qolgan`;
  }
};

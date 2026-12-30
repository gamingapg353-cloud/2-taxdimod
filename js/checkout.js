// Kassa: lenta, skanerlash va to'lov (naqd, karta, QR)
const KUPYURA = [200000, 100000, 50000, 20000, 10000, 5000, 2000, 1000];
const TANGA = [500, 200, 100, 50];

const Kassa = {
  chek: [], jami: 0, buyum: [], xaltada: [], chekRaqam: 100 + Math.floor(Math.random() * 800),

  tayyorla() {
    const ek = (w, h, mesh) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      t.flipY = false; // glTF modelining UV yo'nalishi shunday
      mesh.material = new THREE.MeshBasicMaterial({ map: t, toneMapped: false });
      return { g: c.getContext('2d', { willReadFrequently: true }), t, w, h }; // oddiy xotirada chiziladi – videokartaga tez o'tadi
    };
    this.ekran = ek(752, 464, Dokon.EKRAN);
    this.term = ek(288, 320, Dokon.TERMINAL);
    this.ekranChiz(); this.termChiz('KORZINKA', 'Xush kelibsiz');
    // skaner shu'lasi: haqiqiy chiroq butun do'kondagi hisobni og'irlashtiradi, shuning uchun nurli dog'
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    q.addColorStop(0, 'rgba(255,60,40,1)'); q.addColorStop(.4, 'rgba(255,42,26,.45)'); q.addColorStop(1, 'rgba(255,42,26,0)');
    g.fillStyle = q; g.fillRect(0, 0, 64, 64);
    this.nur = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    this.nur.position.copy(Dokon.joylar.SKANER); this.nur.position.y += .006;
    Dokon.scene.add(this.nur);
  },

  // ---------- 3D ekranlar ----------
  ekranChiz(oxirgi, qr) {
    const { g, t, w, h } = this.ekran;
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e2182a'; g.fillRect(0, 0, w, 74);
    g.fillStyle = '#fff'; g.font = '900 44px "Segoe UI Black", Arial'; g.textAlign = 'left'; g.fillText('KORZINKA', 26, 53);
    g.textAlign = 'right'; g.font = '600 28px "Segoe UI", Arial'; g.fillText('Kassa 1', w - 26, 48);
    if (qr) {
      this.qrChiz(g, 34, 100, 332, qr);
      g.fillStyle = '#1b1d21'; g.textAlign = 'left';
      g.font = '600 32px "Segoe UI", Arial'; g.fillText('Telefoningiz bilan', 400, 170); g.fillText('skaner qiling', 400, 212);
      g.fillStyle = '#e2182a'; g.font = '700 62px Bahnschrift, Arial'; g.fillText(pul(this.jami), 400, 320);
      g.fillStyle = '#1b1d21'; g.font = '600 30px "Segoe UI", Arial'; g.fillText("so'm", 400, 360);
    } else if (!this.chek.length) {
      g.textAlign = 'center'; g.fillStyle = '#1b1d21'; g.font = '900 62px "Segoe UI Black", Arial'; g.fillText('Xush kelibsiz!', w / 2, 240);
      g.fillStyle = '#5a5f66'; g.font = '600 32px "Segoe UI", Arial'; g.fillText('Naqd  ·  Karta  ·  QR', w / 2, 310);
    } else {
      const ro = this.chek.slice(-4);
      ro.forEach((c, i) => {
        const y = 128 + i * 54, ox = i === ro.length - 1;
        if (ox) { g.fillStyle = '#ffe14a'; g.fillRect(14, y - 38, w - 28, 52); }
        g.fillStyle = '#1b1d21'; g.font = `${ox ? 700 : 500} 30px "Segoe UI", Arial`; g.textAlign = 'left';
        const son = c.n > 1 ? ' ×' + c.n : '';
        let nom = c.nom; while (g.measureText(nom + son).width > 500) nom = nom.slice(0, -1);
        g.fillText(nom + son, 28, y); g.textAlign = 'right'; g.font = '700 34px Bahnschrift, Arial'; g.fillText(pul(c.narx), w - 28, y);
      });
      g.fillStyle = '#0f7a3e'; g.fillRect(0, h - 116, w, 116);
      g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '700 40px "Segoe UI", Arial'; g.fillText('JAMI', 28, h - 44);
      g.textAlign = 'right'; g.font = '700 76px Bahnschrift, Arial'; g.fillText(pul(this.jami) + " so'm", w - 28, h - 32);
    }
    t.needsUpdate = true;
  },
  termChiz(a, b, rang = '#0f3a86') {
    const { g, t, w, h } = this.term;
    g.fillStyle = rang; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; g.textAlign = 'center';
    g.font = '900 38px "Segoe UI Black", Arial'; g.fillText(a, w / 2, 130, w - 20);
    g.font = '600 30px "Segoe UI", Arial'; g.fillText(b, w / 2, 190, w - 20);
    t.needsUpdate = true;
  },
  qrChiz(g, x, y, s, matn) {
    const q = THREE.qrcode(0, 'M'); q.addData(matn, 'Byte'); q.make();
    const n = q.getModuleCount(), k = s / n;
    g.fillStyle = '#fff'; g.fillRect(x - 14, y - 14, s + 28, s + 28);
    g.fillStyle = '#000';
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) g.fillRect(x + j * k, y + i * k, k + .6, k + .6);
  },

  // ---------- Skanerlash ----------
  async boshla() {
    const S = Oyin.sotuvchi, J = Dokon.joylar;
    this.chek = []; this.jami = 0;
    this.ekranChiz(); this.termChiz('KASSA 1', 'Kuting...');
    const donalar = this.dastala(Oyinchi.boshat());
    Oyin.gapir(S, 'Assalomu alaykum! Mahsulotlaringizni sanab beraman.', 2.6);

    // mahsulotlar lentaga qo'yiladi
    let x = J.LENTA_BOSH.x + .3;
    this.buyum = donalar.map(({ b, n }) => {
      const m = Dokon.boglam(b.id, n), q = m.olcham, yarim = q.x / 2; // lentada yorlig'i tepaga qarab yotadi
      x += yarim;
      m.position.set(x, J.LENTA_BOSH.y, J.LENTA_BOSH.z);
      m.rotation.y = Math.PI;
      x += yarim + .05;
      Dokon.scene.add(m);
      return { b, n, m, yarim, h: q.y, d: q.z / 2 };
    });
    this.lentaKorinish();
    const tz = donalar.length > 35 ? 3 : donalar.length > 20 ? 2.1 : donalar.length > 9 ? 1.5 : 1;
    await kut(.9);

    while (this.buyum.length) {
      const o = this.buyum[0], m = o.m;
      // lenta yuradi
      const yol = m.position.x - o.yarim - J.LENTA_OXIR.x + .06;
      if (yol > .001) {
        const bosh = this.buyum.map(i => i.m.position.x);
        let eski = 0;
        S.yubor('R', new Vector3(J.LENTA_OXIR.x + .02, 1.03, J.LENTA_OXIR.z + .14));
        S.engashM = .16; S.burM = -.2;
        await tw(yol / 1.15 / tz, t => {
          this.buyum.forEach((i, n) => { i.m.position.x = bosh[n] - yol * t; });
          Dokon.lentaTex.offset.x += (t - eski) * yol * 1.45; eski = t;
          this.lentaKorinish();
        }, q => q);
      }
      S.qara = m.position.clone();
      const ushla = () => new Vector3(m.position.x + .01, m.position.y + o.h + .022, m.position.z + Math.min(.1, o.d * .65)); // kaft buyum ustida
      S.yubor('R', ushla(), 16);
      await kut(.2 / tz);
      this.buyum.shift();

      // skaner ustidan o'tkazish
      const a = m.position.clone(), sk = new Vector3(J.SKANER.x, .915, J.SKANER.z + .07);
      S.burM = 0; S.engashM = .2;
      await tw(.34 / tz, t => {
        m.position.lerpVectors(a, sk, t); m.position.y += Math.sin(t * Math.PI) * .07;
        m.rotation.z = Math.sin(t * Math.PI) * .12;
        S.qol.R.joriy.copy(ushla()); S.qol.R.maqsad.copy(ushla());
        S.qara = m.position.clone();
      });
      this.yozish(o.b, o.n);
      await tw(.24 / tz, t => { m.rotation.z = Math.sin(t * Math.PI * 2) * .1; this.nur.material.opacity = 1 - t; });
      this.nur.material.opacity = 0;

      // chap qo'lga olib, qadoqlash tomonga surish
      const o1 = m.position.clone(), o2 = J.SURISH.clone();
      const chap = () => new Vector3(m.position.x + .02, m.position.y + o.h + .022, m.position.z + Math.min(.1, o.d * .65));
      S.yubor('L', chap(), 20); S.burM = .18;
      S.yubor('R', new Vector3(J.LENTA_OXIR.x + .02, 1.03, J.LENTA_OXIR.z + .14), 8);
      await tw(.3 / tz, t => {
        m.position.lerpVectors(o1, o2, t); m.position.y += Math.sin(t * Math.PI) * .05;
        S.qol.L.maqsad.copy(chap());
      });
      S.bosh('L');
      this.xaltaga(m, o, tz);
    }
    S.bosh('L'); S.bosh('R'); S.engashM = 0; S.burM = 0;
    S.qara = Dokon.camera.position.clone();
    await kut(.5);
    this.termChiz(pul(this.jami), "so'm · to'lang");
    Oyin.gapir(S, `Jami ${pul(this.jami)} so'm bo'ldi. Naqdmi, kartami yoki QR orqalimi?`, 5);
    Oyin.tolovniOch();
  },
  lentaKorinish() { this.buyum.forEach(i => { i.m.visible = i.m.position.x < 4.9; }); },

  async xaltaga(m, o, tz) { // buyum surilib borib xaltaga tushadi
    const a = m.position.clone(), X = Dokon.joylar.XALTA, n = this.xaltada.length;
    const kot = o.yarim > .1; // enlilari yonboshlab tushadi
    const b = new Vector3(X.x + (kot ? .03 : ((n * 7) % 5 - 2) * .03), .9 + Math.min(n, 6) * .018 + (kot ? o.yarim : 0), X.z + (kot ? 0 : ((n * 3) % 3 - 1) * .03));
    this.xaltada.push(m);
    await tw(.42 / tz, t => {
      m.position.lerpVectors(a, b, t); m.position.y += Math.sin(t * Math.PI) * .42;
      m.yot(1 - t); // xaltaga tik tushadi
      if (kot) m.rotation.z = t * 1.45;
    });
    // qog'oz devoridan chiqib qoladiganlari (non, banan) xalta tubida – ko'rinmaydi
    const ichi = new THREE.Box3().setFromObject(Dokon.XALTA), bq = new THREE.Box3().setFromObject(m);
    m.visible = bq.min.x > ichi.min.x + .012 && bq.max.x < ichi.max.x - .012 && bq.min.z > ichi.min.z + .012 && bq.max.z < ichi.max.z - .012;
    while (this.xaltada.length > 7) Dokon.scene.remove(this.xaltada.shift());
  },

  // Ko'p olingan bir xil mahsulot dastalab qo'yiladi: sotuvchi bittasini skanerlab, sonini kiritadi
  dastala(ro) {
    if (ro.length <= 12) return ro.map(b => ({ b, n: 1 }));
    const g = new Map();
    for (const b of ro) g.set(b.id, [...(g.get(b.id) || []), b]);
    return [...g.values()].flatMap(d => {
      const k = d.length < 3 ? d.length : d.length < 7 ? 2 : 3;
      return Array.from({ length: k }, (_, i) => ({ b: d[i], n: Math.floor((d.length + i) / k) }));
    });
  },
  yozish(b, soni = 1) { // chekka bitta qator
    const p = b.p, dona = narxi(p), n = dona * soni;
    this.chek.push({ id: b.id, nom: p.nom, narx: n, dona, n: soni, ean: p.ean, izoh: p.kg ? `${kgYoz(p.kg)} × ${pul(p.narx)}` : '' });
    this.jami += n;
    Ovoz.skaner();
    Oyin.tepaYangila();
    // ekranlar keyingi kadrlarda chiziladi: hammasi bir kadrga to'planib tutilmasin
    requestAnimationFrame(() => { this.ekranChiz(); requestAnimationFrame(() => this.termChiz(pul(this.jami), "so'm")); });
  },

  // ---------- To'lov ----------
  async tolandi(usul, qoshimcha = {}) {
    const S = Oyin.sotuvchi;
    this.usul = { usul, ...qoshimcha };
    Ovoz.printer();
    S.yubor('R', new Vector3(2.86, 1.0, 5.1)); S.qara = new Vector3(2.86, 1, 5.1);
    await kut(.8);
    S.bosh('R'); S.qara = Dokon.camera.position.clone();
    Oyin.gapir(S, 'Xaridingiz uchun rahmat! Yana keling!', 4);
    S.bosQimir = .22; await kut(.35); S.bosQimir = 0;
    Ovoz.xush();
    Oyin.chekniKorsat();
  },

  async naqd(berildi, jamiNaqd) {
    const S = Oyin.sotuvchi, cam = Dokon.camera;
    const m = new THREE.Mesh(new THREE.BoxGeometry(.15, .004, .07), new THREE.MeshStandardMaterial({ color: '#5a9a7a', roughness: .8 }));
    Dokon.scene.add(m);
    const a = cam.localToWorld(new Vector3(.05, -.3, -.4)), b = new Vector3(2.42, 1.12, 4.72);
    S.yubor('R', b.clone().add(new Vector3(0, 0, .04)), 7); S.engashM = .2;
    await tw(.6, t => { m.position.lerpVectors(a, b, t); m.position.y += Math.sin(t * Math.PI) * .06; m.rotation.y = t * .4; });
    Ovoz.pul();
    const c = new Vector3(3.05, .98, 5.12);
    S.yubor('R', c, 7); S.engashM = 0; S.burM = -.25; S.qara = c.clone();
    await tw(.5, t => m.position.lerpVectors(b, c, t));
    Ovoz.kassa();
    const qaytim = berildi - jamiNaqd;
    await kut(.45);
    if (qaytim > 0) {
      S.yubor('R', b.clone().add(new Vector3(0, 0, .04)), 6); S.burM = 0; S.engashM = .2; S.qara = cam.position.clone();
      Oyin.gapir(S, `Mana ${pul(qaytim)} so'm qaytim.`, 2.5);
      await tw(.55, t => m.position.lerpVectors(c, b, t));
      Ovoz.pul();
      await tw(.5, t => m.position.lerpVectors(b, a, t));
    }
    Dokon.scene.remove(m);
    S.engashM = 0; S.burM = 0; S.bosh('R');
    this.termChiz("TO'LANDI", pul(jamiNaqd) + " so'm", '#0f7a3e');
    await this.tolandi('Naqd', { berildi, qaytim, yaxlit: this.jami - jamiNaqd, jamiNaqd });
  },

  async karta(k) {
    const S = Oyin.sotuvchi, cam = Dokon.camera, T = Dokon.joylar.TERMINAL;
    const c = document.createElement('canvas'); c.width = 512; c.height = 322;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 512, 322);
    gr.addColorStop(0, k.r1); gr.addColorStop(1, k.r2); g.fillStyle = gr; g.fillRect(0, 0, 512, 322);
    g.fillStyle = '#e8c766'; g.fillRect(44, 110, 76, 58);
    g.fillStyle = '#fff'; g.font = '900 54px "Segoe UI Black", Arial'; g.fillText(k.nom, 40, 76);
    g.font = '700 40px Bahnschrift, Arial'; g.fillText('•••• •••• •••• 2026', 40, 236);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.BoxGeometry(.0856, .054, .001), new THREE.MeshStandardMaterial({ map: t, roughness: .35 }));
    Dokon.scene.add(m);
    const a = cam.localToWorld(new Vector3(.06, -.24, -.36)), b = T.clone().add(new Vector3(0, .055, .0));
    this.termChiz(pul(this.jami), 'Kartani tegizing');
    S.qara = T.clone();
    m.quaternion.copy(cam.quaternion);
    const q0 = m.quaternion.clone(), q1 = new Quaternion().setFromEuler(new Euler(-.75, Math.PI, 0, 'YXZ'));
    await tw(.7, t => { m.position.lerpVectors(a, b, t); m.quaternion.slerpQuaternions(q0, q1, t); });
    this.termChiz('KUTILMOQDA', 'bank bilan aloqa...', '#8a5a00');
    Ovoz.nota(1400, 0, .08, .15);
    await kut(1.2);
    this.termChiz('TASDIQLANDI', pul(this.jami) + " so'm", '#0f7a3e');
    Ovoz.tasdiq();
    await tw(.6, t => { m.position.lerpVectors(b, a, t); m.quaternion.slerpQuaternions(q1, q0, t); });
    Dokon.scene.remove(m);
    t.dispose();
    await this.tolandi('Karta · ' + k.nom);
  },

  qrMatn() { return `KORZINKA 3D o'yini\nChek: ${this.chekRaqam}\nSumma: ${pul(this.jami)} so'm\n(o'yin cheki, haqiqiy to'lov emas)`; },
  tozala() {
    this.xaltada.forEach(m => Dokon.scene.remove(m)); this.xaltada = [];
    this.chek = []; this.jami = 0; this.chekRaqam++;
    this.ekranChiz(); this.termChiz('KORZINKA', 'Xush kelibsiz');
  }
};

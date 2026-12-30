// Do'kondagi odamlar: suyakli modelni jonlantirish.
// Qo'llar IK bilan nishonga boradi, bosh va ko'z suhbatdoshga qaraydi, ko'z pirpiraydi, gapirganda og'iz ochiladi.
class Sotuvchi {
  constructor(model, joy, burchak) {
    this.root = new THREE.Group();
    this.root.position.copy(joy);
    this.root.rotation.y = burchak;
    this.root.add(model);
    model.position.set(0, 0, 0);
    this.s = {}; this.dam = {};
    model.traverse(o => {
      if (o.isBone) this.s[o.name.replace(/_\d+$/, '')] = o; // bir xil nomli suyaklarga yuklovchi _1, _2 qo'shadi
      if (o.isMesh) o.frustumCulled = false;
    });
    // tinch holatdagi yo'nalishlarni model fazosida eslab qolish
    this.root.updateMatrixWorld(true);
    const rq = this.root.getWorldQuaternion(new Quaternion()).invert();
    const joyi = n => this.s[n].getWorldPosition(new Vector3());
    const bola = { UpperArm: 'ForeArm', ForeArm: 'Hand', Hand: 'Middle' };
    for (const n in this.s) {
      const b = this.s[n], o = b.parent;
      const d = this.dam[n] = {
        q: rq.clone().multiply(b.getWorldQuaternion(new Quaternion())),
        oq: rq.clone().multiply(o.getWorldQuaternion(new Quaternion())).invert(),
        p: b.position.clone()
      };
      const t = bola[n.slice(0, -1)];
      if (t) d.y = joyi(t + n.at(-1)).sub(joyi(n)).normalize().applyQuaternion(rq); // suyak qayoqqa cho'zilgan
      if (t === 'Middle') { // kaft qaysi tomonga qaragan
        const k = joyi(n.at(-1) + 'Finger1').sub(joyi(n.at(-1) + 'Finger4')).applyQuaternion(rq);
        d.n = d.y.clone().cross(k).normalize().multiplyScalar(n.at(-1) === 'L' ? 1 : -1);
      }
    }
    this.L1 = joyi('UpperArmL').distanceTo(joyi('ForeArmL'));
    this.L2 = joyi('ForeArmL').distanceTo(joyi('HandL'));
    this.barmoqlar(.2);
    // qo'l nishonlari (dunyo koordinatasida) – silliq harakat uchun joriy va maqsad
    this.qol = {};
    for (const [t, sg] of [['L', 1], ['R', -1]]) {
      const tinch = this.root.localToWorld(new Vector3(sg * .2, .95, .3));
      this.qol[t] = { tinch, joriy: tinch.clone(), maqsad: tinch.clone(), yon: new Vector3(-sg * .3, -.12, 1), kaft: new Vector3(-sg * .12, -1, 0), tez: 7 };
    }
    this.qara = null; this.boshQ = new Quaternion(); this.engash = 0; this.engashM = 0; this.burM = 0; this.bur = 0;
    // ko'rinmayotganda suyaklari hisoblanmaydi va chizilmaydi
    this.kor = true; this.kenglik = 1.2;
    const asl = this.root.updateMatrixWorld;
    this.root.updateMatrixWorld = f => { if (this.kor) asl.call(this.root, f); };
    this.gap = 0; this.pirpir = 2; this.bosQimir = 0; this.kulgi = 0;
  }

  // Suyakni model o'qlari bo'yicha burish (suyakning o'z o'qlari qanday bo'lishidan qat'i nazar)
  aylan(n, x, y, z) {
    const b = this.s[n], d = this.dam[n];
    b?.quaternion.copy(d.oq).multiply(Sotuvchi.q.setFromEuler(Sotuvchi.e.set(x, y, z, 'YXZ'))).multiply(d.q);
  }
  barmoqlar(k) {
    for (const t of ['L', 'R']) {
      const { y, n: kn } = this.dam['Hand' + t], uq = y.clone().cross(kn).normalize(); // barmoq kaft tomonga bukiladi
      for (const n in this.s) {
        const m = n.match(new RegExp(`^${t}Finger([1-4])(\\d?)$`)) || n.match(new RegExp(`^(Middle)()${t}$`));
        if (!m) continue;
        const d = this.dam[n], q = new Quaternion().setFromAxisAngle(uq, m[2] ? k * 1.35 : k);
        this.s[n].quaternion.copy(d.oq).multiply(q).multiply(d.q);
      }
    }
  }

  yubor(qaysi, nuqta, tez = 9) { this.qol[qaysi].maqsad.copy(nuqta); this.qol[qaysi].tez = tez; }
  bosh(qaysi) { const q = this.qol[qaysi]; q.maqsad.copy(q.tinch); q.tez = 6; }
  boshNuqta() { return this.s.Head.getWorldPosition(new Vector3()).add(new Vector3(0, .27, 0)); }

  yonalt(nom, yon, kaft) { // suyakni dunyo yo'nalishiga burish, ortiqcha buralishsiz
    const b = this.s[nom], d = this.dam[nom];
    const rq = this.root.getWorldQuaternion(new Quaternion());
    const m = yon.clone().normalize().applyQuaternion(rq.clone().invert());
    const bur = new Quaternion();
    if (kaft) { // yo'nalishdan tashqari kaft ham kerakli tomonga qaratiladi
      const asos = (f, n) => { const y = n.clone().addScaledVector(f, -n.dot(f)).normalize(); return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(f, y, f.clone().cross(y))); };
      bur.copy(asos(m, kaft)).multiply(asos(d.y, d.n).invert());
    } else bur.setFromUnitVectors(d.y, m);
    const q = rq.multiply(bur.multiply(d.q));
    b.quaternion.copy(b.parent.getWorldQuaternion(new Quaternion()).invert().multiply(q));
    b.updateMatrixWorld(true);
  }

  qolIK(t, sg) {
    const q = this.qol[t], rq = this.root.quaternion;
    const S = this.s['UpperArm' + t].getWorldPosition(new Vector3());
    const h = q.yon.clone().applyQuaternion(rq).normalize();
    const T = q.joriy.clone().addScaledVector(h, -.1); // bilak nuqtasi, kaft nishonda tursin
    const D = T.sub(S), uz = Math.min(D.length(), this.L1 + this.L2 - .004);
    D.normalize();
    const a = Math.acos(Math.min(1, Math.max(-1, (this.L1 ** 2 + uz ** 2 - this.L2 ** 2) / (2 * this.L1 * uz))));
    const tirsak = new Vector3(sg * .5, -1, -.35).applyQuaternion(rq);
    tirsak.addScaledVector(D, -tirsak.dot(D)).normalize();
    const E = S.clone().addScaledVector(D, Math.cos(a) * this.L1).addScaledVector(tirsak, Math.sin(a) * this.L1);
    const W = S.clone().addScaledVector(D, uz);
    this.yonalt('UpperArm' + t, E.clone().sub(S));
    this.yonalt('ForeArm' + t, W.clone().sub(E));
    this.yonalt('Hand' + t, h, q.kaft);
  }

  korinadimi(kesim) {
    const S = Sotuvchi.s; S.center.copy(this.root.position); S.center.y = 1; S.radius = this.kenglik;
    this.kor = this.root.visible = kesim.intersectsSphere(S);
  }
  yangila(dt, vaqt) {
    if (!this.kor) { this.oyoqlar?.(dt, vaqt); this.gap = Math.max(0, this.gap - dt); return; }
    const k = 1 - Math.exp(-dt * 6);
    // nafas olish, og'irlikni oyoqdan oyoqqa solish va engashish
    this.engash += (this.engashM - this.engash) * k;
    this.bur += (this.burM - this.bur) * k;
    const nafas = Math.sin(vaqt * 1.7) * .012;
    this.aylan('Spine', this.engash * .45, this.bur * .35, Math.sin(vaqt * .6) * .014);
    this.aylan('Spine1', this.engash * .35, this.bur * .35, 0);
    this.aylan('Chest', this.engash * .3 + nafas, this.bur * .3, 0);
    this.oyoqlar?.(dt, vaqt);
    this.root.updateMatrixWorld(true);
    for (const [t, sg] of [['L', 1], ['R', -1]]) {
      const q = this.qol[t];
      if (q.ergash) q.joriy.copy(this.root.localToWorld(q.ergash.clone()));
      else q.joriy.lerp(q.maqsad, 1 - Math.exp(-dt * q.tez));
      this.qolIK(t, sg);
    }
    // bosh nishonga qaraydi, ko'zlar undan oldinroq yetib boradi
    const H = this.s.Head, hp = H.getWorldPosition(new Vector3());
    let yo = 0, pi = .02;
    if (this.qara) {
      const v = this.qara.clone().sub(hp).applyQuaternion(this.root.getWorldQuaternion(new Quaternion()).invert());
      yo = Math.max(-1, Math.min(1, Math.atan2(v.x, v.z)));
      pi = Math.max(-.3, Math.min(.34, -Math.atan2(v.y - .1, Math.hypot(v.x, v.z))));
    }
    this.boshQ.slerp(new Quaternion().setFromEuler(new Euler(pi + this.bosQimir, yo * .75, Math.sin(vaqt * .8) * .02, 'YXZ')), 1 - Math.exp(-dt * 5));
    const dunyo = this.root.getWorldQuaternion(new Quaternion()).multiply(this.boshQ).multiply(this.dam.Head.q);
    H.quaternion.copy(H.parent.getWorldQuaternion(new Quaternion()).invert().multiply(dunyo));
    this.aylan('EyeL', 0, yo * .22 + Math.sin(vaqt * .37) * .03, 0);
    this.aylan('EyeR', 0, yo * .22 + Math.sin(vaqt * .37) * .03, 0);
    // ko'z pirpirashi
    this.pirpir -= dt;
    if (this.pirpir < -.16) this.pirpir = 1.8 + Math.random() * 3.2;
    const yum = this.pirpir < 0 ? Math.sin(Math.min(1, -this.pirpir / .16) * Math.PI) : 0;
    for (const n of ['LidL', 'LidR']) {
      const b = this.s[n], d = this.dam[n];
      if (b) b.position.copy(Sotuvchi.v.set(0, -.0088 * yum, 0).applyQuaternion(d.oq)).add(d.p);
    }
    // gapirish
    this.gap = Math.max(0, this.gap - dt);
    const og = this.gap > 0 ? .35 + .65 * Math.abs(Math.sin(vaqt * 9.5) * Math.sin(vaqt * 4.1)) : 0;
    this.ogiz = (this.ogiz || 0) + (og - (this.ogiz || 0)) * (1 - Math.exp(-dt * 22));
    this.aylan('Jaw', this.ogiz * .085, 0, 0);
  }
}
Sotuvchi.q = new Quaternion(); Sotuvchi.e = new Euler(); Sotuvchi.v = new Vector3(); Sotuvchi.s = new THREE.Sphere();

// Do'konda arava bilan aylanib yurgan xaridor
class Xaridor extends Sotuvchi {
  constructor(model, arava, yol) {
    super(model, new Vector3(yol[0][0], 0, yol[0][1]), 0);
    this.yol = yol; this.i = 1; this.faza = 0; this.v = 0; this.kutish = 2;
    this.arava = arava; arava.position.set(0, 0, .56); arava.rotation.y = Math.PI;
    this.root.add(arava);
    this.gild = []; arava.traverse(o => { if (/^GILDIRAK/.test(o.name)) this.gild.push(o); });
    for (const [t, sg] of [['L', 1], ['R', -1]]) Object.assign(this.qol[t], { ergash: new Vector3(sg * .17, 1.079, .575), yon: new Vector3(-sg * .05, -.08, 1), kaft: new Vector3(0, -1, 0) });
    this.barmoqlar(.95); this.kenglik = 1.9;
  }
  band(x, z, R) { // o'yinchi odam va uning aravasi ustidan o'tolmaydi
    const p = this.root.position, s = Math.sin(this.root.rotation.y), k = Math.cos(this.root.rotation.y);
    return [0, .8, 1.25].some(d => Math.hypot(x - p.x - s * d, z - p.z - k * d) < R + .26);
  }
  oyoqlar(dt) {
    const [tx, tz, sek, qx, qz] = this.yol[this.i], r = this.root, dx = tx - r.position.x, dz = tz - r.position.z, uz = Math.hypot(dx, dz);
    let maq = 0;
    if (this.kutish > 0) { this.kutish -= dt; }
    else if (uz < .12) { this.kutish = sek || 0; this.i = (this.i + 1) % this.yol.length; this.qara = sek && qx != null ? new Vector3(qx, 1.1, qz) : null; }
    else {
      const yo = Math.atan2(dx, dz); let f = yo - r.rotation.y; f = Math.atan2(Math.sin(f), Math.cos(f));
      r.rotation.y += Math.sign(f) * Math.min(Math.abs(f), dt * 1.5);
      maq = Math.abs(f) < .5 ? .72 : .12;
      this.qara = null;
      // o'yinchiga urilmaydi: yo'l bo'shashini kutadi
      const o = Oyinchi.joy, ox = o.x - r.position.x, oz = o.z - r.position.z, old = ox * Math.sin(r.rotation.y) + oz * Math.cos(r.rotation.y);
      if (Oyin.holat !== 'menyu' && Math.hypot(ox, oz) < 2.5 && old > -.3) {
        maq = 0; this.qara = Dokon.camera.position.clone();
        if ((this.kutdi = (this.kutdi || 0) + dt) > 5) { this.yol.reverse(); this.i = (this.yol.length - this.i) % this.yol.length; this.kutdi = 0; } // yo'l band – orqaga qaytadi
      } else this.kutdi = 0;
    }
    this.v += (maq - this.v) * (1 - Math.exp(-dt * 5));
    r.position.x += Math.sin(r.rotation.y) * this.v * dt; r.position.z += Math.cos(r.rotation.y) * this.v * dt;
    this.faza += this.v * dt * 4.6;
    const a = Math.min(1, this.v / .6), s = Math.sin(this.faza), c = Math.cos(this.faza);
    for (const [t, q, qc] of [['L', s, c], ['R', -s, -c]]) {
      const son = -.4 * q * a, tiz = (.12 + .55 * Math.max(0, qc)) * a;
      this.aylan('Thigh' + t, son, 0, 0); this.aylan('Calf' + t, tiz, 0, 0); this.aylan('Foot' + t, (-son - tiz) * .55 * a, 0, 0);
    }
    this.s.Hips.position.copy(this.dam.Hips.p).add(Sotuvchi.v.set(0, -.012 * a + .012 * a * Math.abs(c), 0).applyQuaternion(this.dam.Hips.oq));
    this.gild.forEach(g => { g.rotation.x -= this.v * dt / .06; });
  }
}

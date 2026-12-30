// Do'kon sahnasi: modelni yuklash, yorug'lik, javonlarni to'ldirish, narx yorliqlari
const { Vector3, Quaternion, Matrix4, Euler } = THREE;

const pul = n => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ' ');
// raqam va o'lchov birligi bir qatorda qolsin (342 g)
PRODUCTS.forEach(p => { p.nom = p.nom.replace(/(\d) (kg|g|ml|l|ta)\b/g, '$1\u00a0$2'); });
const TOVAR = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
// Tortib sotiladigan tovar narxi og'irlikka ko'paytiriladi, 10 so'mgacha yaxlitlanadi
const narxi = p => p.kg ? Math.round(p.narx * p.kg / 10) * 10 : p.narx;
// Uzun va yassi narsalar savatda, lentada va ayrim javonlarda yorlig'i tepaga qarab yotadi
const TIK = new Set(['cup', 'non', 'meva']);
const TIKLA = { nok: 1.95 }; // rastada yotgan mevani suratda bandi tepaga qarab turadigan qilish burchagi
const kgYoz = kg => kg.toFixed(3).replace('.', ',') + ' kg';

const Dokon = {
  joylar: {},        // Blenderdagi A_... nuqtalar
  devorlar: [],      // to'qnashuv qutilari {x0,x1,z0,z1}
  buyumlar: [],      // javondagi har bir dona mahsulot
  shakl: {},         // mahsulot modeli: { qism: [{geo, mat}], quti }
  eshiklar: {},

  async yukla(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    // kontrast va to'yinganlik shu yerda, bitta hisobda (CSS filtri butun ekranni qayta bo'yar edi)
    THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
      'vec3 CustomToneMapping( vec3 color ) { vec3 c = sqrt( clamp( NeutralToneMapping( color ), 0., 1. ) ); c = ( c - .5 ) * 1.07 + .5; c = clamp( mix( vec3( dot( c, vec3( .213, .715, .072 ) ) ), c, 1.08 ), 0., 1. ); return c * c; }');
    // MUHIT belgili materiallar: do'kondan qaytgan tarqoq yorug'lik har nuqtada tekstura o'qimasdan, o'lchab olingan son bilan qo'shiladi
    const C = THREE.ShaderChunk, almash = (k, a, b) => { if (!C[k].includes(a)) console.warn('shader topilmadi:', k); C[k] = C[k].replace(a, b); };
    almash('lights_fragment_maps', 'irradiance += getIBLIrradiance( geometryNormal );', '#ifndef MUHIT\n irradiance += getIBLIrradiance( geometryNormal );\n #endif');
    almash('lights_pars_begin', 'vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );',
      'vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );\n #ifdef MUHIT\n float tepa = max( dotNL, 0. ); irradiance += mix( vec3( 1.08, .98, .86 ), vec3( 1.96, 1.86, 1.71 ), tepa * tepa );\n #endif');
    r.toneMapping = THREE.CustomToneMapping;
    r.toneMappingExposure = 1.16;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#c3c8ca');
    this.camera = new THREE.PerspectiveCamera(68, 1, .04, 60);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    let bin;
    if (Uint8Array.fromBase64) bin = Uint8Array.fromBase64(DOKON_GLB).buffer;
    else { const s = atob(DOKON_GLB), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); bin = u.buffer; }
    window.DOKON_GLB = null;
    const gltf = await new THREE.GLTFLoader().parseAsync(bin, '');
    this.ajrat(gltf.scene);
    this.yoruglik();
    this.toldir();
    this.yorliqlar();
    this.turganAravalar();
    this.aks();
    this.rasmlarniChiz();
    this.yengillat();
    r.shadowMap.needsUpdate = true;
  },

  // GLB ichidagi narsalarni vazifasiga qarab ajratish
  ajrat(root) {
    const anis = this.renderer.capabilities.getMaxAnisotropy();
    const mats = new Set();
    this.slotlar = [];
    root.updateMatrixWorld(true);
    root.traverse(o => { if (o.isMesh) mats.add(o.material); });
    mats.forEach(m => {
      m.side = THREE.FrontSide; // orqa yuzalarni chizmaslik – ancha tez
      if (m.map) m.map.anisotropy = Math.min(8, anis);
      if (m.name === 'SIGN') { m.emissive.set('#fff'); m.emissiveMap = m.map; m.emissiveIntensity = .28; }
      if (m.name === 'F_LIGHT') { m.emissiveIntensity = 9; this.chiroq = m; }
      if (m.name === 'P_CLEAR') m.depthWrite = true;
      if (m.name === 'SOT_SOCH') { m.transparent = false; m.alphaTest = .4; m.side = THREE.DoubleSide; }
      if (m.name.startsWith('P_')) m.envMapIntensity = .8;
      if (m.name === 'F_GLASS') m.depthWrite = false;
    });
    this.matlar = Object.fromEntries([...mats].map(m => [m.name, m]));

    const yaqin = {}, uzoq = {};
    for (const o of [...root.children]) {
      const n = o.name;
      if (n.startsWith('SLOT_')) this.slotlar.push({ ...o.userData, m: o.matrixWorld.clone() });
      else if (n.startsWith('COL_')) {
        const { w, d } = o.userData, { x, z } = o.position;
        this.devorlar.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
      } else if (n.startsWith('A_')) this.joylar[n.slice(2)] = o.position.clone();
      else if (n.startsWith('YAQIN_')) { // mevaning silliq nusxasi: faqat katta ko'rinishda ishlatiladi
        const q = yaqin[n.slice(6)] = [];
        o.traverse(c => { if (c.isMesh) q.push({ geo: c.geometry, mat: c.material }); });
      } else if (n.startsWith('UZOQ_')) o.traverse(c => { if (c.isMesh) (uzoq[n.slice(5)] ??= {})[c.material.name] = c.geometry; });
      else if (n.startsWith('P_')) {
        const qism = [];
        o.traverse(c => { if (c.isMesh) qism.push({ geo: c.geometry, mat: c.material }); });
        const quti = new THREE.Box3();
        qism.forEach(q => { q.geo.computeBoundingBox(); quti.union(q.geo.boundingBox); });
        this.shakl[n.slice(2)] = { qism, quti, markaz: quti.getCenter(new Vector3()), o: quti.getSize(new Vector3()) };
      } else {
        if (n.startsWith('ESHIK_')) this.eshiklar['ich' + n.slice(6)] = { obj: o, och: 0 };
        if (n === 'SAVAT') { this.savatModel = o; continue; }
        if (['SOTUVCHI', 'QASSOB', 'XARIDOR'].includes(n)) { (this.odamlar ??= {})[n] = o; continue; }
        this[n] = o;
        this.scene.add(o);
      }
    }
    for (const id in yaqin) this.shakl[id].yaqin = yaqin[id];
    for (const id in uzoq) this.shakl[id].qism.forEach(q => { q.uzoq = uzoq[id][q.mat.name] || q.geo; });
    this.JIHOZ.traverse(c => { if (c.isMesh) c.castShadow = c.receiveShadow = true; });
    this.ENV.traverse(c => { if (c.isMesh) { c.receiveShadow = true; if (!c.material.transparent) c.renderOrder = 5; } }); // devor va pol oxirida: javon to'sgan joyi qayta bo'yalmaydi
    this.KOCHA.material = new THREE.MeshBasicMaterial({ map: this.KOCHA.material.map, toneMapped: false });
    // Blenderda hisoblangan soya polga ko'paytirib qo'yiladi
    this.POL_SOYA.material = new THREE.MeshBasicMaterial({ map: this.POL_SOYA.material.map, vertexColors: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true, transparent: true, depthWrite: false, toneMapped: false });
    this.POL_SOYA.renderOrder = 1;
    this.SKANER_NUR.material = new THREE.MeshBasicMaterial({ color: '#ff2a20', toneMapped: false });
    // Kassa lentasi teksturasi
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#25282d'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#31353b'; for (let i = 0; i < 64; i += 8) g.fillRect(i, 0, 2, 64);
    g.fillStyle = '#1b1d21'; g.fillRect(0, 0, 3, 64);
    this.lentaTex = new THREE.CanvasTexture(c);
    this.lentaTex.wrapS = this.lentaTex.wrapT = THREE.RepeatWrapping;
    this.lentaTex.repeat.set(3, 3);
    this.lentaTex.colorSpace = THREE.SRGBColorSpace;
    this.LENTA.material = new THREE.MeshStandardMaterial({ map: this.lentaTex, roughness: .8 });
    this.LENTA.receiveShadow = true;
  },

  yoruglik() {
    const s = this.scene;
    s.add(new THREE.HemisphereLight('#ffffff', '#e4ded2', 1.15));
    const d = new THREE.DirectionalLight('#fff6e6', 1.7);
    d.position.set(-3.2, 14, 6);
    d.castShadow = true;
    d.shadow.mapSize.set(2048, 2048);
    Object.assign(d.shadow.camera, { left: -10.5, right: 10.5, top: 10.5, bottom: -10.5, near: 1, far: 26 });
    d.shadow.bias = -.0008; d.shadow.normalBias = .03; d.shadow.radius = 2.5;
    s.add(d, d.target);
    // yuradigan narsalar (arava, odamlar) ostidagi yumshoq soya
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(.45, 'rgba(0,0,0,.34)'); q.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = q; g.fillRect(0, 0, 128, 128);
    this.soyaMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false });
    this.soyaGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  },
  soya(w, d) { // polga tushadigan yumshoq dog'
    const m = new THREE.Mesh(this.soyaGeo, this.soyaMat);
    m.scale.set(w, 1, d); m.position.y = .009; m.renderOrder = 2;
    return m;
  },

  // Aravaning mustaqil nusxasi (qo'llarsiz)
  aravaNusxa() {
    const a = this.savatModel.clone();
    a.traverse(o => { if (o.name.startsWith('QOLLAR')) a.userData.q = o; });
    a.userData.q?.removeFromParent();
    const s = this.soya(.8, 1.25); s.position.z = -.44; a.add(s);
    return a;
  },
  turganAravalar() { // kirishda bir-biriga kirib turgan aravalar
    const N = 6, asl = this.savatModel, teskari = asl.matrixWorld.clone().invert(), joy = i => new Matrix4().makeTranslation(-8.42, 0, 7.35 - i * .24);
    asl.traverse(o => { // har qism bitta to'plam bo'lib, oltala aravada birga chiziladi
      if (!o.isMesh) return;
      for (let p = o; p; p = p.parent) if (p.name.startsWith('QOLLAR')) return;
      const t = new THREE.InstancedMesh(o.geometry, o.material, N), m = teskari.clone().multiply(o.matrixWorld);
      for (let i = 0; i < N; i++) t.setMatrixAt(i, joy(i).multiply(m));
      t.computeBoundingSphere();
      this.scene.add(t);
    });
    for (let i = 0; i < N; i++) { const s = this.soya(.8, 1.25); s.position.set(-8.42, .009, 7.35 - i * .24 - .44); this.scene.add(s); }
    this.devorlar.push({ x0: -8.8, x1: -8.05, z0: 5.1, z1: 7.6 });
  },

  // Do'konning o'zini yaltiroq yuzalarda aks ettirish
  aks() {
    const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
    const cc = new THREE.CubeCamera(.1, 60, rt);
    cc.position.set(-2.2, 1.9, 2.4);
    this.scene.add(cc);
    const tm = this.renderer.toneMapping;
    this.renderer.toneMapping = THREE.NoToneMapping;
    cc.update(this.renderer, this.scene);
    this.renderer.toneMapping = tm;
    this.scene.remove(cc);
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromCubemap(rt.texture).texture;
    this.scene.environmentIntensity = .75;
    rt.dispose(); pm.dispose();
    this.chiroq.emissiveIntensity = 1.6;
  },

  // ---------- Javonlarni to'ldirish ----------
  toldir() {
    const guruh = {};
    let urug = 3;
    const tas = (a = 1) => ((urug = urug * 16807 % 2147483647) / 2147483647 - .5) * 2 * a;
    this.yorliqJoy = [];

    for (const s of this.slotlar) {
      const qator = PLANOGRAM[s.sec];
      if (!qator) { console.warn('Planogramma yo\'q:', s.sec); continue; }
      const ids = qator[s.lvl % qator.length];
      const q = new Quaternion().setFromRotationMatrix(s.m);
      s.oldi = new Vector3(0, 0, 1).applyQuaternion(q);
      const qoy = (id, x, y, z, rx, ry, rz, ton, orqa = 0) => {
        const p = TOVAR[id];
        const m = new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(1, 1, 1)).premultiply(s.m);
        const b = { id, p, slot: s, m, inv: m.clone().invert(), pos: this.shakl[id].markaz.clone().applyMatrix4(m), ton, olingan: false };
        this.buyumlar.push(b);
        const k = id + '|' + s.sec + '|' + orqa;
        (guruh[k] ??= []).push(b);
      };

      if (s.mode === 'hang') {
        const n = Math.floor(s.w / .105);
        for (let i = 0; i < n; i++) {
          const id = ids[Math.floor(i / 4 + s.lvl * 5.4) % ids.length], p = TOVAR[id];
          qoy(id, -s.w / 2 + (i + .5) * s.w / n, -p.h - .045, tas(.008), 0, tas(.3), tas(.02), .95);
        }
        continue;
      }
      const eni = s.w / ids.length;
      ids.forEach((id, si) => {
        const p = TOVAR[id], x0 = -s.w / 2 + si * eni, xm = x0 + eni / 2;
        if (s.mode === 'heap') {
          const o = this.shakl[id].o, bir = id === 'banan', kx = o.x * (bir ? .92 : 1.02), kz = Math.min(o.z, o.x * 1.3) * (bir ? .95 : 1.02);
          const nx = Math.floor(s.w / kx), nz = Math.floor(s.d / kz);
          for (let q = 0; q < 2; q++) for (let i = 0; i < nx - q; i++) for (let j = 0; j < nz - q; j++) {
            if (q && (i + j * 3) % 11 === 5) continue;
            qoy(id, -s.w / 2 + (i + .5 + q / 2) * s.w / nx + tas(.004), q * o.y * (bir ? .4 : .72) + tas(.002), -(j + .5 + q / 2) * s.d / nz + tas(.004),
              bir ? tas(.1) : tas(.45), bir ? tas(.5) : tas(3.1), bir ? tas(.1) : tas(.45), q ? 1 : .8, q ? 0 : 2);
          }
          this.yorliqJoy.push({ id, slot: s, x: 0, katta: true });
          return;
        }
        // eniga nechta sig'adi
        const yotgan = ['sausage', 'baget'].includes(p.shape) || (s.sec === 'kolbasa' && p.shape === 'links');
        const w = p.w * (yotgan ? 1.1 : p.shape === 'non' ? 1.04 : 1.07) + .002;
        const n = Math.max(1, Math.floor((eni - .01) / w)), qad = (eni - .01) / n;
        for (let i = 0; i < n; i++) {
          const x = x0 + .005 + (i + .5) * qad;
          if (yotgan) { // chalqancha: yorlig'i tepaga, xaridorga to'g'ri o'qiladi
            const nz = Math.max(1, Math.floor(s.d / (p.h + .02))), nq = p.shape === 'links' ? 3 : p.d < .08 && s.h > .27 ? 2 : 1;
            for (let q = 0; q < nq; q++) for (let j = 0; j < nz; j++)
              if (!(q && (i + 1) % 5 === 0)) qoy(id, x + tas(.003) + (q % 2 && p.shape !== 'links' ? Math.min(.5 * qad, eni / 2) * (i < n - 1) : 0), p.d * (.5 + q * .86), -.02 - j * (p.h + .02) - q * .006, -Math.PI / 2, 0, tas(.02), j ? .85 : 1);
          } else {
            const qavat = { tin: 3, bar: 5, box: 2, cup: 2, non: 3 }[p.shape] || 1;
            const nq = Math.max(1, Math.min(qavat, Math.floor(s.h * .97 / p.h)));
            const chuq = p.d * 1.08 + .002, nz = Math.min(p.d < .03 ? 4 : 3, Math.max(1, Math.floor(s.d / chuq)));
            for (let j = 0; j < nz; j++) for (let q = 0; q < nq; q++)
              qoy(id, x + tas(.003), q * p.h, -(j + .5) * chuq, p.shape === 'plitka' ? -.06 : 0, tas(p.shape === 'non' ? 3 : .05), 0, 1 - j * .17, +(j > 0));
          }
        }
        const nt = Math.max(1, Math.round(eni / 1.1));
        for (let i = 0; i < nt; i++) this.yorliqJoy.push({ id, slot: s, x: x0 + (i + .5) * eni / nt });
      });
    }

    // Har mahsulot + bo'lim uchun bitta InstancedMesh to'plami
    const rang = new THREE.Color();
    this.toplam = [];
    for (const k in guruh) {
      const ro = guruh[k], sh = this.shakl[ro[0].id];
      let bir;
      const meshlar = sh.qism.map(({ geo, mat, uzoq }) => {
        const im = new THREE.InstancedMesh(geo, mat, ro.length);
        if (bir) { im.instanceMatrix = bir.instanceMatrix; im.instanceColor = bir.instanceColor; } // qismlar bir joyda turadi – o'rinlari ham umumiy
        else { bir = im; ro.forEach((b, i) => { im.setMatrixAt(i, b.m); im.setColorAt(i, rang.setScalar(b.ton)); }); }
        im.castShadow = im.receiveShadow = mat.name !== 'P_CLEAR';
        im.computeBoundingSphere();
        im.userData = { geo, uzoq };
        this.scene.add(im);
        return im;
      });
      ro.forEach((b, i) => { b.meshlar = meshlar; b.i = i; });
      // ko'rinish chegarasi: qaysi tomonga qaragan, qayerda turibdi
      const oldi = ro[0].slot.oldi, quti = new THREE.Box3().setFromPoints(ro.map(b => b.pos));
      this.toplam.push({ meshlar, oldi, quti, tekis: Math.min(...ro.map(b => oldi.dot(b.pos))), uyum: ro[0].slot.mode === 'heap', orqa: k.endsWith('|1'), past: !k.endsWith('|0') && ro[0].slot.mode !== 'heap', yaqin: null, ro, keng: quti.clone().expandByScalar(.32) });
    }
  },

  // Teskari qaragan javonlar va uzoqdagi orqa qatorlar chizilmaydi
  saralash() {
    const c = this.camera.position, hammasi = this.renderer.shadowMap.needsUpdate;
    for (const t of this.toplam) {
      const kor = hammasi || ((t.uyum || t.oldi.dot(c) > t.tekis) && (!t.orqa || t.quti.distanceToPoint(c) < 5.5));
      for (const m of t.meshlar) m.visible = kor;
      if (!kor) continue;
      // yaqindagisi (mevalarning pastki qatori ham) to'liq, uzoqdagisi va orqa qatorlar yengil model bilan chiziladi
      const yaqin = !t.past && t.quti.distanceToPoint(c) < (t.yaqin ? 2.7 : 2.3);
      if (yaqin !== t.yaqin) { t.yaqin = yaqin; for (const m of t.meshlar) { const u = m.userData; m.geometry = yaqin ? u.geo : u.uzoq; m.material = yaqin ? u.mat : u.matU; } }
    }
  },

  korsat(b, bor) { this.korsatHammasi([b], bor); },
  korsatHammasi(ro, bor) { // donalarni javondan olish / qaytarish
    const yoq = new Matrix4().makeScale(0, 0, 0);
    for (const b of ro) {
      b.olingan = !bor;
      b.meshlar.forEach(im => { im.setMatrixAt(b.i, bor ? b.m : yoq); im.instanceMatrix.needsUpdate = true; });
    }
    this.soyaKut = .8; // javon soyasi har bosishda emas, ish tinchigach bir marta yangilanadi
  },
  soyaYangila(dt) {
    if (this.soyaKut > 0 && !jarayonlar.length && Oyinchi.tez.lengthSq() < .01 && (this.soyaKut -= dt) <= 0) this.renderer.shadowMap.needsUpdate = true;
  },

  nusxa(id) { // qo'lda / kassada ko'rinadigan alohida model
    const g = new THREE.Group();
    this.shakl[id].qism.forEach(q => g.add(new THREE.Mesh(q.geo, q.mat)));
    return g;
  },
  // Yotiq/tik holatlar orasida silliq o'tadigan nusxa: yot(1) – chalqancha, yot(0) – tik
  boglam(id, n) { // lentadagi dasta: bir necha dona yonma-yon va ustma-ust
    const bir = this.yotuvchi(id), a = bir.olcham;
    const nz = Math.min(n, Math.max(1, Math.min(3, Math.floor(.3 / a.z)))), ny = Math.min(Math.ceil(n / nz), Math.max(1, Math.floor(.15 / a.y)));
    if (nz * ny === 1) return bir;
    const g = new THREE.Group(), ichi = [];
    for (let i = 0; i < Math.min(n, nz * ny); i++) {
      const d = i ? this.yotuvchi(id) : bir;
      d.position.set(0, (i / nz | 0) * a.y, (i % nz - (nz - 1) / 2) * a.z * 1.02);
      g.add(d); ichi.push(d);
    }
    g.yot = k => ichi.forEach(d => d.yot(k));
    g.olcham = { x: a.x, y: a.y * ny, z: a.z * nz * 1.02 };
    return g;
  },
  yotuvchi(id) {
    const g = new THREE.Group(), m = this.nusxa(id), { o } = this.shakl[id], tik = TIK.has(TOVAR[id].shape);
    g.add(m);
    g.yot = k => { if (tik) k = 0; m.rotation.x = -Math.PI / 2 * k; m.position.set(0, o.z / 2 * k, o.y / 2 * k); };
    g.yot(1);
    g.olcham = tik ? { x: o.x, y: o.y, z: o.z } : { x: o.x, y: o.z, z: o.y };
    return g;
  },

  // ---------- Interfeys uchun mahsulot suratchalari (3D modeldan) ----------
  rasmlar: {},
  rasm(id) { return `<img alt="" src="${this.rasmlar[id]}">`; },
  rasmlarniChiz() { // hamma mahsulotning kichik rasmi: ochilishda bitta katta varaqqa chizib, bo'lib olinadi
    const r = this.renderer, N = 160, U = 11, ids = Object.keys(this.shakl), pr = r.getPixelRatio(), tm = r.toneMappingExposure;
    const sahna = new THREE.Scene(); 
    r.setClearColor(0, 0); // foni shaffof
    const d = new THREE.DirectionalLight('#fff', 2); d.position.set(-1.5, 2.5, 3);
    sahna.add(new THREE.HemisphereLight('#fff', '#dcdcdc', 1.9), d);
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 10);
    r.setPixelRatio(1); r.setSize(N * U, N * Math.ceil(ids.length / U), false);
    r.toneMappingExposure = 1.1; r.setScissorTest(true);
    ids.forEach((id, i) => {
      const g = this.nusxa(id), { o, markaz } = this.shakl[id], yoq = o.y > o.x * 2.3 && ['sausage', 'baget'].includes(TOVAR[id].shape);
      const ust = TIK.has(TOVAR[id].shape) ? (TIKLA[id] ? .3 : .75) : .1, k = Math.max(o.x, o.y, TIKLA[id] ? o.z : 0, (yoq ? .74 * o.y : 0)) * (yoq ? .43 : .56);
      sahna.add(g);
      if (TIKLA[id]) { g.rotation.x = TIKLA[id]; g.position.copy(markaz).applyEuler(g.rotation).negate().add(markaz); }
      if (yoq) { g.rotation.z = -.8; g.position.copy(markaz).applyEuler(g.rotation).negate().add(markaz); }
      Object.assign(cam, { left: -k, right: k, top: k, bottom: -k });
      cam.position.set(markaz.x + .35, markaz.y + ust * 1.4, markaz.z + 1.3); cam.lookAt(markaz); cam.updateProjectionMatrix();
      r.setViewport(i % U * N, (i / U | 0) * N, N, N); r.setScissor(i % U * N, (i / U | 0) * N, N, N);
      r.render(sahna, cam);
      sahna.remove(g);
    });
    const V = document.createElement('canvas'); V.width = r.domElement.width; V.height = r.domElement.height;
    V.getContext('2d', { willReadFrequently: true }).drawImage(r.domElement, 0, 0);
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high';
    ids.forEach((id, i) => {
      x.clearRect(0, 0, 128, 128);
      x.drawImage(V, i % U * N, V.height - ((i / U | 0) + 1) * N, N, N, 0, 0, 128, 128);
      this.rasmlar[id] = c.toDataURL('image/webp', .9);
    });
    r.setClearColor(0, 1); r.setScissorTest(false); r.toneMappingExposure = tm; r.setPixelRatio(pr); r.setSize(innerWidth, innerHeight, false);
  },
  yengillat() { // yaltirashi bilinmaydigan matoviy va uzoqdagi narsalarga arzon material
    const L = new Map(), arzon = m => {
      if (!L.has(m)) L.set(m, Object.assign(new THREE.MeshLambertMaterial({ map: m.map, vertexColors: m.vertexColors, color: m.color, emissive: m.emissiveMap ? m.emissive : '#ffffff', emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveMap ? m.emissiveIntensity : .016 }), { name: m.name, defines: { MUHIT: '' } }));
      return L.get(m);
    };
    const matoviy = new Set(['F_MATTE', 'WOOD', 'SIGN']), bor = new Set();
    const belgi = m => { if (m.isMeshStandardMaterial && !bor.has(m)) { bor.add(m); m.defines.MUHIT = ''; m.needsUpdate = true; } };
    this.scene.traverse(o => { if (o.isMesh) { if (matoviy.has(o.material.name)) o.material = arzon(o.material); else belgi(o.material); } });
    for (const id in this.shakl) this.shakl[id].qism.forEach(q => belgi(q.mat));
    for (const t of this.toplam) for (const m of t.meshlar) Object.assign(m.userData, { mat: m.material, matU: m.material.name === 'P_CLEAR' ? m.material : arzon(m.material) });
    this.JIHOZ.traverse(o => { if (o.isMesh) o.renderOrder = 3; }); // mahsulotlardan keyin: ular to'sgan joy qayta bo'yalmaydi
  },
  isit() { // hamma shader, tekstura va shaklni videokartaga oldindan yuklab qo'yish: o'yin paytida tutilmasin
    const r = this.renderer, s = this.scene, vaqt = new THREE.Group(), bor = new Set(), chet = [];
    for (const id in this.shakl) this.shakl[id].qism.forEach(q => { if (!bor.has(q.mat)) { bor.add(q.mat); vaqt.add(new THREE.Mesh(q.geo, q.mat)); } });
    s.add(vaqt);
    s.traverse(o => { if (o.isMesh && o.frustumCulled) { chet.push(o); o.frustumCulled = false; } });
    const kor = this.toplam.flatMap(t => t.meshlar);
    r.setScissorTest(true); r.setScissor(0, 0, 8, 8);
    for (const k of ['uzoq', 'geo']) {
      kor.forEach(m => { m.visible = true; m.geometry = m.userData[k]; m.material = m.userData[k === 'geo' ? 'mat' : 'matU']; });
      r.render(s, this.camera);
    }
    r.setScissorTest(false);
    this.toplam.forEach(t => { t.yaqin = null; });
    // qimirlamaydigan narsalarning o'rni boshqa hisoblanmaydi
    s.updateMatrixWorld(true);
    const turgun = new Set(['ENV', 'JIHOZ', 'KOCHA', 'POL_SOYA', 'OYNALAR', 'VITRINA', 'POL_BELGI', 'ORQA_YOZUV', 'EKRAN', 'TERMINAL', 'LENTA', 'SKANER_NUR', 'XALTA']);
    s.children.forEach(o => { if (o.isInstancedMesh || turgun.has(o.name) || (o.isMesh && o.material === this.soyaMat)) o.updateMatrixWorld = () => {}; });
    // videokartaga yuklangan suratlarning xotiradagi nusxasi endi kerak emas (150 MB atrofida)
    const surat = new Set();
    s.traverse(o => { if (o.isMesh) for (const x of Object.values(o.material)) if (x?.isTexture) surat.add(x); });
    surat.forEach(x => { if (x.image instanceof ImageBitmap) x.image.close(); });
    this.yorliqSurat.width = this.yorliqSurat.height = 1;
    chet.forEach(o => { o.frustumCulled = true; });
    s.remove(vaqt);
    r.shadowMap.needsUpdate = true;
  },

  // ---------- Narx yorliqlari ----------
  yorliqlar() {
    const ids = [...new Set(this.yorliqJoy.map(y => y.id))], W = 320, H = 144, U = 6, Q = Math.ceil(ids.length / U), KI = .75;
    const c = this.yorliqSurat = document.createElement('canvas');
    c.width = W * U * KI; c.height = H * Q * KI;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.scale(KI, KI);
    ids.forEach((id, i) => {
      const p = TOVAR[id], x = i % U * W, y = (i / U | 0) * H;
      g.fillStyle = p.eski ? '#ffd91a' : '#fdfdfb'; g.fillRect(x, y, W, H);
      g.fillStyle = p.eski ? '#d3121c' : '#e2182a'; g.fillRect(x, y, W, 8);
      g.fillStyle = '#1b1d21'; g.textAlign = 'left'; g.font = '600 25px "Segoe UI", Arial';
      let nom = p.nom; while (g.measureText(nom).width > W - 20) nom = nom.slice(0, -1);
      g.fillText(nom, x + 10, y + 36);
      g.fillStyle = p.eski ? '#d3121c' : '#1b1d21'; g.textAlign = 'right'; g.font = '700 74px Bahnschrift, "Arial Narrow", Arial';
      g.fillText(pul(p.narx), x + W - 12, y + 106);
      g.font = '600 19px "Segoe UI", Arial'; g.fillStyle = '#3a3d42';
      g.fillText(p.kg ? "so'm / kg" : "so'm / dona", x + W - 12, y + 134);
      g.textAlign = 'left';
      if (p.eski) { g.fillText(pul(p.eski), x + 12, y + 134); g.fillStyle = '#d3121c'; g.fillRect(x + 10, y + 126, 66, 3); }
      else for (let k = 0; k < 26; k++) { g.fillStyle = '#1b1d21'; g.fillRect(x + 12 + k * 4, y + 118, (k * 7 + i) % 3 + 1, 18); }
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    // bo'limga qarab yorliqning javon chetidan siljishi
    const SIL = { sut: [-.02, .026], kassa: [-.013, .024], non: [-.005, .026] };
    const pos = [], uv = [], idx = [], nor = [], v = new Vector3();
    for (const { id, slot: s, x, katta } of this.yorliqJoy) {
      const i = ids.indexOf(id), u0 = i % U / U, v1 = 1 - (i / U | 0) / Q, u1 = u0 + 1 / U, v0 = v1 - 1 / Q;
      let w = .1, h = .045, m = s.m, dy = -.017, dz = .0285;
      if (s.sec.startsWith('ich')) [dy, dz] = [-.022, .0225];
      if (SIL[s.sec]) [dy, dz] = SIL[s.sec];
      if (s.sec === 'kolbasa') { w = .15; h = .067; [dy, dz] = s.lvl ? [-.03, .034] : [-.055, .11]; }
      if (katta) { w = .29; h = .13; const c0 = new Vector3().setFromMatrixPosition(s.m); m = new Matrix4().makeTranslation(c0.x, .55, c0.z); dy = 0; dz = .072; }
      const b = pos.length / 3;
      for (const [a, e, uu, vv] of [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) {
        v.set(x + a * w / 2, dy + e * h / 2, dz).applyMatrix4(m); pos.push(v.x, v.y, v.z); uv.push(uu, vv);
        v.set(0, 0, 1).transformDirection(m); nor.push(v.x, v.y, v.z);
      }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    this.scene.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: .6, emissive: '#fff', emissiveMap: t, emissiveIntensity: .18 })));
  },

  // Nur qaysi mahsulotga tegayotgani (oynaga qaramaydi)
  nishon(ray, uzoq = 5) {
    let eng = null, engD = uzoq;
    const o = new Vector3(), d = new Vector3(), box = new THREE.Box3(), r2 = new THREE.Ray(), h = new Vector3();
    // avval qaysi javon bo'lagiga qaralayotgani topiladi, keyin faqat o'shaning ichidan qidiriladi
    for (const t of this.toplam) if (t.keng.distanceToPoint(ray.origin) < t.ro[0].slot.reach && ray.intersectsBox(t.keng)) for (const b of t.ro) {
      if (b.olingan) continue;
      const R = b.slot.reach;
      o.copy(b.pos).sub(ray.origin);
      const t = o.dot(ray.direction);
      if (t < 0 || t > R + .3 || o.lengthSq() - t * t > .06 || o.dot(b.slot.oldi) > 0) continue;
      r2.origin.copy(ray.origin).applyMatrix4(b.inv);
      r2.direction.copy(ray.direction).transformDirection(b.inv);
      box.copy(this.shakl[b.id].quti).expandByScalar(.004);
      if (!r2.intersectBox(box, h)) continue;
      const dist = h.distanceTo(r2.origin);
      if (dist < engD && dist < R) { engD = dist; eng = b; }
    }
    return eng;
  }
};

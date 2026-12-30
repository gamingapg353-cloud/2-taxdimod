"""Mahsulot modellari. yasash.py ichida exec qilinadi (Mesh, cell, hx ... o'sha yerdan).

Etiketkalar – haqiqiy mahsulot suratlaridan kesib olingan kataklar (labels.png).
MAH[id].profil – suratdagi siluet: [balandlik ulushi, kenglik ulushi, siljish], yuqoridan pastga.
"""
MAH = json.load(open(MANBA + '/mah.json'))


def soddala(pts, eps):
    """Ramer–Douglas–Peucker: ortiqcha nuqtalarni olib tashlash"""
    if len(pts) < 3:
        return pts
    (x0, y0), (x1, y1) = pts[0], pts[-1]
    L = hypot(x1 - x0, y1 - y0) or 1
    ds = [abs((x1 - x0) * (y0 - y) - (x0 - x) * (y1 - y0)) / L for x, y in pts[1:-1]]
    i = max(range(len(ds)), key=ds.__getitem__)
    if ds[i] <= eps:
        return [pts[0], pts[-1]]
    return soddala(pts[:i + 2], eps)[:-1] + soddala(pts[i + 1:], eps)


def aylana_uv(k, u, um, t, daraja=2):
    """old va orqa tomonga suratni to'g'ridan proyeksiyalash (orqasi ham o'qiladi, ko'zgu emas)"""
    q = math.floor(um * 2)
    b = (u * 2 - q - .5) * pi
    s_ = math.copysign(abs(sin(b)) ** (2 / daraja), sin(b))
    return cell(k, .5 + .5 * s_, t)


def siluet(m, k, halqa, mat, dk=1, daraja=2, seg=18, z0=0):
    """halqa: [(y, radius, t)] pastdan tepaga; t – surat bo'yicha vertikal joy (0 past, 1 tepa)"""
    n = len(halqa) - 1
    sp = lambda t: math.copysign(abs(t) ** (2 / daraja), t)

    def pos(u, v):
        y, r, _ = halqa[round(v * n)]
        a = (u * 2 - .5) * pi
        return (r * sp(sin(a)), y, z0 + r * dk * sp(cos(a)))
    m.grid(seg, n, pos, mat, WHITE, lambda u, v, um: aylana_uv(k, u, um, halqa[round(v * n)][2], daraja), wrap=True)


def disk(m, y, r, mat, col, dk=1, daraja=2, seg=18, tepa=True, uv=None):
    sp = lambda t: math.copysign(abs(t) ** (2 / daraja), t)
    seg = lodseg(seg)
    P = [(r * sp(sin((i / seg * 2 - .5) * pi)), y, r * dk * sp(cos((i / seg * 2 - .5) * pi))) for i in range(seg)]
    U = [cell(uv, .5 + .5 * p[0] / r, .5 - .5 * p[2] / (r * dk)) if uv else WUV for p in P]
    if not tepa:
        P, U = P[::-1], U[::-1]
    m.face([m.vert(p) for p in P], U, col, mat, False)


def make_product(p):
    m = Mesh()
    k, w, h, d, sh = p['id'], p['w'], p['h'], p['d'], p['shape']
    M = MAH.get(k, {})
    rang = {a: hx(b) for a, b in (M.get('rang') or {}).items()}
    r = w / 2
    cap, liq = hx(M.get('cap', '#ffffff')), hx(M.get('liq', '#ffffff'))
    prof = None
    if M.get('profil'):
        tap = M.get('tap', 1)   # surat tepadan olingan bo'lsa, pastki qismi kichrayib qolgan – to'g'rilaymiz
        q = [(t, f * lerp(tap, 1, t)) for t, f, _ in M['profil']][::-1]
        mx = max(f for _, f in q)
        prof = [(t, f / mx) for t, f in q]

    if sh in ('shisha', 'flakon') or (sh == 'cup' and prof):
        dk, e = M.get('dk', 1), M.get('daraja', 2 if sh == 'shisha' else 2.35)
        qk = M.get('qopqoq', 0)
        H = h * (1 - qk)
        pts = soddala([(t * H, f * r) for t, f in prof], r * (.05 if YENGIL else .022))
        hal = [(y, rr, y / H) for y, rr in pts]
        seg = 16 if e == 2 else 24
        siluet(m, k, hal, 'P_GLOSS', dk, e, seg)
        disk(m, 0, hal[0][1], 'P_GLOSS', rang['past'], dk, e, seg, False)
        rt = hal[-1][1]
        disk(m, H, rt, 'P_GLOSS', rang['tepa'], dk, e, seg)
        if qk:   # suratga sig'magan qopqoq
            c = min(rt * M.get('keng', .8), rt)
            cz = c * (dk if dk > .6 or M.get('keng') else .62)
            m.sloft(0, 0, [(H - .002, c, cz, 2.2), (h - .003, c * .97, cz * .97, 2.2), (h, c * .9, cz * .9, 2.2)], 'P_GLOSS', cap, 16)
    elif sh == 'sausage':
        dk = M.get('dk', 1)
        pts = [(t, f * r) for t, f in prof]
        # suratda kesilib qolgan uchlarini yumaloqlab yopamiz
        a, b = pts[0], pts[-1]
        ea, eb = (a[1] * .62 if a[1] > r * .5 else 0), (b[1] * .62 if b[1] > r * .5 else 0)
        L = h - ea - eb
        hal = [(ea + y, rr, y / L) for y, rr in soddala([(t * L, rr) for t, rr in pts], r * (.07 if YENGIL else .03))]
        qub = (.98, .85, .62, .3)
        if ea:
            hal = [(ea * (1 - s_), a[1] * math.sqrt(1 - s_ * s_) + .002, .004) for s_ in qub] + hal
        if eb:
            hal += [(h - eb + eb * s_, b[1] * math.sqrt(1 - s_ * s_) + .002, .996) for s_ in qub[::-1]]
        siluet(m, k, hal, 'P_GLOSS', dk, 2, 16)
        c = tuple(q * .8 for q in rang['tepa'][:3]) + (1,)
        for y, rr, s_ in ((0, hal[0][1], -1), (h, hal[-1][1], 1)):
            disk(m, y, rr, 'P_GLOSS', c, dk, 2, 16, s_ > 0)
            m.tube([(0, y - s_ * .003, 0), (0, y + s_ * .006, 0)], .0042, 'P_METAL', hx('#d4d6d8'), 8)
            m.tube([(0, y + s_ * .006, 0), (.002, y + s_ * .013, 0)], lambda t: .0025 + .004 * t, 'P_GLOSS', c, 6)
    elif sh == 'baget':
        dk = M.get('dk', .8)
        hal = [(t * h, f * r, t) for t, f in soddala([(t, f) for t, f in prof], .03)]
        siluet(m, k, hal, 'P_GLOSS', dk, 2, 16)
        disk(m, 0, hal[0][1], 'P_GLOSS', rang['past'], dk, 2, 16, False)
        disk(m, h, hal[-1][1], 'P_GLOSS', rang['tepa'], dk, 2, 16)
    elif sh == 'pet':
        body = 'P_CLEAR' if M.get('clear') else 'P_GLOSS'
        dk = tuple(c * .75 for c in liq[:3]) + (1,)
        lh = w / M['nisbat'] / h / 2        # etiketka bo'yining yarmi (h ulushida)
        a, b = .47 - lh, .47 + lh
        m.lathe(0, 0, 0, [
            ([(0, .012 * h), (r * .5, .004 * h), (r * .84, 0)], body, dk, None),
            ([(r * .84, 0), (r * .97, .025 * h), (r, .06 * h), (r * .95, a * .45 * h), (r * .985, a * .7 * h), (r * .955, a * .85 * h), (r * .985, a * h)], body, liq, None),
            ([(r * .985, a * h), (r * 1.003, (a + .003) * h), (r * 1.003, (b - .003) * h), (r * .985, b * h)], 'P_GLOSS', WHITE, k),
            ([(r * .985, b * h), (r * .97, lerp(b, .9, .12) * h), (r * .86, lerp(b, .9, .42) * h), (r * .56, lerp(b, .9, .8) * h), (r * .33, .905 * h), (r * .3, .93 * h)], body, liq, None),
            ([(r * .42, .925 * h), (r * .42, .932 * h), (r * .3, .934 * h)], 'P_GLOSS', cap, None),
            ([(r * .36, .936 * h), (r * .365, .99 * h), (r * .33, h)], 'P_GLOSS', cap, None),
            ([(r * .33, h), (0, h)], 'P_GLOSS', cap, None)], 18)
    elif sh == 'can':
        sil = hx('#d8dadc')
        m.lathe(0, 0, 0, [
            ([(r * .75, .008 * h), (r * .78, 0), (r * .95, .045 * h)], 'P_METAL', sil, None),
            ([(r * .95, .045 * h), (r, .07 * h), (r, .88 * h), (r * .9, .945 * h)], 'P_GLOSS', WHITE, k),
            ([(r * .9, .945 * h), (r * .84, .975 * h), (r * .85, h), (r * .8, h), (r * .78, .982 * h), (0, .982 * h)], 'P_METAL', sil, None)], 18)
        m.box(0, .985 * h, r * .22, r * .3, .004, r * .5, 'P_METAL', hx('#b9bcc0'), 'FBLRT')
    elif sh == 'cup':   # qatiq chelakchasi
        ust = k + '_ust' if M.get('ust') else None
        m.lathe(0, 0, 0, [
            ([(0, .003), (r * .84, 0), (r * .85, .03 * h)], 'P_GLOSS', WHITE, None),
            ([(r * .85, .03 * h), (r * .95, .86 * h)], 'P_GLOSS', WHITE, k),
            ([(r * .97, .855 * h), (r, .865 * h), (r, .97 * h), (r * .97, h)], 'P_GLOSS', cap, None),
            ([(r * .97, h), (0, h * .985)], 'P_GLOSS', WHITE, (ust, 'top') if ust else None)], 24)
    elif sh == 'tube':
        m.lathe(0, 0, 0, [
            ([(0, .002), (r * .98, 0), (r, .025 * h)], 'P_METAL', hx('#c9ccd0'), None),
            ([(r * .985, .025 * h), (r * .985, .95 * h)], 'P_GLOSS', WHITE, k),
            ([(r, .945 * h), (r, h), (r * .97, h)], 'P_GLOSS', cap, None),
            ([(r * .97, h), (0, h * .995)], 'P_GLOSS', cap, None)], 20)
    elif sh == 'tin':
        sil = hx('#d2d4d6')
        m.lathe(0, 0, 0, [
            ([(0, .004), (r * .95, .004), (r, 0), (r, .04 * h)], 'P_METAL', sil, None),
            ([(r * .985, .04 * h), (r * .985, .96 * h)], 'P_GLOSS', WHITE, k),
            ([(r, .96 * h), (r, h), (r * .94, h), (r * .93, .97 * h), (r * .6, .97 * h), (r * .58, .98 * h), (0, .98 * h)], 'P_METAL', sil, None)], 20)
    elif sh in ('box', 'tetra', 'plitka'):
        def uv(f):
            a, b = (0, 1) if f in 'FB' or (sh == 'tetra' and f in 'LR') else (.004, .03)
            v0, v1 = (0, 1) if f in 'FBLR' else ((.97, 1) if f == 'T' else (0, .03))
            return [cell(k, a, v0), cell(k, b, v0), cell(k, b, v1), cell(k, a, v1)]
        H = h * (.955 if sh == 'tetra' else 1)
        if sh == 'tetra':   # tepasi biroz qiya "gable" qadoq
            m.box(0, 0, 0, w, H, d, 'P_GLOSS', WHITE, 'FBLRD', uv)
            m.box(0, H, 0, w, .0015, d, 'P_GLOSS', rang['tepa'], 'FBLRT')
            m.lathe(w * .14, H + .001, d * .08, [([(.0145, 0), (.0145, h * .05), (.013, h * .058)], 'P_GLOSS', cap, None), ([(.013, h * .058), (0, h * .058)], 'P_GLOSS', cap, None)], 14)
        else:
            m.box(0, 0, 0, w, h, d, 'P_GLOSS', WHITE, 'FBLRTD', uv)
    elif sh in ('bag', 'bar', 'links'):
        nx, ny = ({'bag': (6, 6), 'bar': (6, 4), 'links': (12, 4)} if YENGIL else {'bag': (10, 10), 'bar': (12, 6), 'links': (24, 8)})[sh]
        cr = .05 if sh == 'bag' else .06   # chok eni
        rnd = random.Random(k)
        wr = [[rnd.uniform(-1, 1) for _ in range(ny + 1)] for _ in range(nx + 1)]
        son = M.get('soni', 6)

        def bal(u, v):
            if sh == 'bag':
                t = (v - cr) / (1 - 2 * cr)
                return (sin(pi * u) ** .55) * sin(pi * t) ** .6 if 0 < t < 1 and 0 < u < 1 else 0
            if sh == 'links':
                e = max(0, min(1, min(u, 1 - u) / .05, min(v, 1 - v) / .08))
                return e ** .5 * (.66 + .34 * abs(sin(son * pi * u)) ** .8)
            t = (u - cr) / (1 - 2 * cr)
            return min(1, min(t, 1 - t) / .06) * min(1, min(v, 1 - v) / .1) ** .5 if 0 < t < 1 and 0 < v < 1 else 0
        for side in (1, -1):
            def pos(u, v):
                q = max(0, bal(u, v))
                i, j = round((u if side > 0 else 1 - u) * nx), round(v * ny)
                z = d / 2 * q * (1 + .06 * wr[i][j] * (q > .2)) + .0006
                x = (u - .5) * w * side
                if sh == 'bag':
                    x *= 1 - .06 * sin(pi * v)
                return (x, v * h, z * side)
            m.grid(nx, ny, pos, 'P_GLOSS', WHITE, lambda u, v, um: cell(k, u, v))
    elif sh == 'pouch':
        rings = [(0, w * .47, d * .46, 5), (h * .02, w * .495, d * .5, 5), (h * .4, w * .5, d * .52, 4.5), (h * .74, w * .5, d * .47, 5),
                 (h * .88, w * .5, d * .28, 5), (h * .95, w * .5, .003, 5), (h, w * .5, .0025, 5)]

        def uvp(u, v, um):
            a = (u * 2 - .5) * pi
            t = .5 + math.copysign(abs(sin(a)) ** .4, sin(a)) * .5
            return cell(k, t if um < .5 else 1 - t, rings[round(v * 6)][0] / h)
        m.sloft(0, 0, rings, 'P_GLOSS', WHITE, 24, uvp)
    elif sh == 'non':
        R = w / 2
        jig = hx('#b9803c')
        m.lathe(0, 0, 0, [([(0, .002), (R * .9, 0), (R * .99, h * .3)], 'P_MATTE', jig, None),
                          ([(R * .99, h * .3), (R, h * .5), (R * .95, h * .82), (R * .84, h), (R * .7, h * .95), (R * .56, h * .62), (R * .42, h * .5), (R * .2, h * .52), (0, h * .52)], 'P_MATTE', WHITE, (k, 'top'))], 32)
    elif sh == 'meva':
        if YENGIL:
            return meva(p, 'UZOQ_', 70)
        meva(p, 'YAQIN_', 9000)   # katta qilib ko'rsatiladigan silliq nusxa (js/korish.js)
        return meva(p)
    else:
        raise ValueError(sh)
    return m.build(('UZOQ_' if YENGIL else 'P_') + p['id'])


def meva(p, old_nom='P_', uch=0):
    """Poly Haven (CC0) skanerlangan mevalar: yengillashtirib, umumiy 'meva' atlasiga ko'chiriladi"""
    t = MEVA[p['id']]
    old = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(MANBA, t['fayl']))
    yangi = [o for o in bpy.data.objects if o not in old]
    obs = [o for o in yangi if o.type == 'MESH' and t.get('obyekt', '') in o.name]   # to'plamdan bitta dona
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1:
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    nomi = ob.name
    for o in [o for o in bpy.data.objects if o not in old and o.name != nomi]:
        bpy.data.objects.remove(o)
    # UV choklarida ajralib turgan nuqtalar ulanadi, aks holda yengillashtirganda yoriq paydo bo'ladi
    bm_ = bmesh.new()
    bm_.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm_, verts=bm_.verts, dist=max(ob.dimensions) * 1e-4)
    bm_.to_mesh(ob.data)
    bm_.free()
    if ob.data.has_custom_normals:
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    md = ob.modifiers.new('d', 'DECIMATE')
    md.ratio = min(1, (uch or t.get('uch', 700)) / sum(len(f.vertices) - 2 for f in ob.data.polygons))
    bpy.ops.object.modifier_apply(modifier='d')
    me = ob.data
    lo = [min(v.co[i] for v in me.vertices) for i in range(3)]
    hi = [max(v.co[i] for v in me.vertices) for i in range(3)]
    s_ = p['h'] / (hi[2] - lo[2])
    for v in me.vertices:
        v.co = ((v.co.x - (lo[0] + hi[0]) / 2) * s_, (v.co.y - (lo[1] + hi[1]) / 2) * s_, (v.co.z - lo[2]) * s_)
    print('OK meva', p['id'], [round((hi[i] - lo[i]) * s_, 3) for i in range(3)], len(me.polygons))
    x0, y0, x1, y1 = t['katak']
    for l in me.uv_layers[0].data:
        u, v = l.uv
        l.uv = (lerp(x0, x1, u % 1 if u not in (0, 1) else u), lerp(y0, y1, v % 1 if v not in (0, 1) else v))
    me.uv_layers[0].name = 'UVMap'
    for c in list(me.color_attributes):
        me.color_attributes.remove(c)
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    ca.data.foreach_set('color', [1.0] * 4 * len(me.loops))
    me.color_attributes.active_color = ca
    me.materials.clear()
    me.materials.append(MAT['P_MEVA'])
    for f in me.polygons:
        f.material_index, f.use_smooth = 0, True
    ob.name = me.name = old_nom + p['id']
    return ob


for YENGIL in (False, True):   # P_ – yaqindan, UZOQ_ – 2,5 metrdan uzoqda ko'rinadigan yengil model
    for p in PRODUCTS:
        make_product(p)
YENGIL = False
print('OK mahsulotlar', len(PRODUCTS))

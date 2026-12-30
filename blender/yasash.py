"""3D Korzinka: barcha modellarni Blenderda yasaydi va GLB qilib chiqaradi.

blender --background --python yasash.py -- <build papkasi>

Barcha koordinatalar three.js uslubida yozilgan: x – o'ngga, y – tepaga, z – kuzatuvchiga.
Blenderga o'tkazish faqat bitta joyda (Mesh.build) bajariladi.
"""
import bmesh, bpy, json, math, os, re, sys, random
from math import sin, cos, pi, radians, hypot

BUILD = sys.argv[sys.argv.index('--') + 1]
HERE = os.path.dirname(os.path.abspath(__file__))
random.seed(5)

src = open(os.path.join(HERE, '../js/products.js'), encoding='utf-8').read()
PRODUCTS = json.loads(re.search(r'window\.PRODUCTS = (\[.*?\n\]);', re.sub(r'^\s*//.*$', '', src, flags=re.M), re.S).group(1))
MANBA = os.path.join(HERE, 'manba')   # tayyor manbalar: qadoq suratlari atlasi, mevalar, odamlar
CELLS = json.load(open(MANBA + '/cells.json'))
SIGNS = json.load(open(BUILD + '/signs.json'))
MEVA = json.load(open(MANBA + '/meva.json'))

for coll in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
    for it in list(coll):
        coll.remove(it)
scene = bpy.context.scene


# ------------------------------------------------------------ ranglar va materiallar
def lin(c):
    return c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4


def hx(h, k=1.0, a=1.0):
    if not isinstance(h, str):
        return (h[0] * k, h[1] * k, h[2] * k, h[3] if len(h) > 3 else a)
    h = h.lstrip('#')
    if len(h) == 3:
        h = ''.join(c * 2 for c in h)
    return tuple(lin(int(h[i:i + 2], 16) / 255) * k for i in (0, 2, 4)) + (a,)


WHITE = (1, 1, 1, 1)
IMG = {}


def image(name):
    if name not in IMG:
        yol = next(p for p in (f'{BUILD}/{name}.png', f'{MANBA}/{name}.webp') if os.path.exists(p))
        IMG[name] = bpy.data.images.load(yol)
    return IMG[name]


def material(name, tex=None, color=WHITE, rough=.6, metal=0, emit=None, power=1, alpha=1, vcol=True):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Base Color'].default_value = color
    b.inputs['Alpha'].default_value = alpha
    if alpha < 1:
        m.surface_render_method = 'BLENDED'
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = image(tex)
        if vcol:
            a = nt.nodes.new('ShaderNodeVertexColor')
            a.layer_name = 'Col'
            mx = nt.nodes.new('ShaderNodeMix')
            mx.data_type, mx.blend_type = 'RGBA', 'MULTIPLY'
            mx.inputs[0].default_value = 1
            nt.links.new(t.outputs['Color'], mx.inputs[6])
            nt.links.new(a.outputs['Color'], mx.inputs[7])
            nt.links.new(mx.outputs[2], b.inputs['Base Color'])
        else:
            nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    elif vcol:
        a = nt.nodes.new('ShaderNodeVertexColor')
        a.layer_name = 'Col'
        nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
    if emit:
        b.inputs['Emission Color'].default_value = emit
        b.inputs['Emission Strength'].default_value = power
    return m


MAT = {
    'P_MATTE': material('P_MATTE', 'labels', rough=.62),
    'P_GLOSS': material('P_GLOSS', 'labels', rough=.33),
    'P_MEVA': material('P_MEVA', 'meva', rough=.42),
    'P_METAL': material('P_METAL', 'labels', rough=.28, metal=.75),
    'P_CLEAR': material('P_CLEAR', 'labels', rough=.08, alpha=.55),
    'F_MATTE': material('F_MATTE', rough=.7),
    'F_GLOSS': material('F_GLOSS', rough=.3),
    'F_METAL': material('F_METAL', rough=.32, metal=.85),
    'F_GLASS': material('F_GLASS', color=(.75, .9, .95, 1), rough=.04, alpha=.13, vcol=False),
    'F_LIGHT': material('F_LIGHT', color=WHITE, emit=(1, .97, .9, 1), power=1, vcol=False),
    'SIGN': material('SIGN', 'signs', rough=.5, vcol=False),
    'FLOOR': material('FLOOR', 'floor', rough=.28, vcol=False),
    'WOOD': material('WOOD', 'wood', rough=.65),
    'STREET': material('STREET', 'street', rough=1, vcol=False),
    'BELT': material('BELT', color=hx('#202226'), rough=.75, vcol=False),
    'SCREEN': material('SCREEN', color=hx('#0a0c10'), rough=.3, vcol=False),
}


# ------------------------------------------------------------ geometriya yig'uvchi
# Uzoqdan ko'rinadigan yengil nusxa yasalayotganda aylanma qirralar soni ikki baravar kamayadi
YENGIL = False


def lodseg(n):
    return max(6, 2 * round(n / 4)) if YENGIL else n


class Mesh:
    def __init__(s):
        s.v, s.f, s.uv, s.col, s.mat, s.w = [], [], [], [], [], {}
        s.smooth = []
        s.bone = None
        s.xf = []

    def push(s, fn):
        s.xf.append(fn)
        return s

    def pop(s):
        s.xf.pop()

    def vert(s, p, w=None):
        for fn in reversed(s.xf):
            p = fn(*p)
        s.v.append(p)
        i = len(s.v) - 1
        if w or s.bone:
            s.w[i] = w or {s.bone: 1}
        return i

    def face(s, ids, uvs, cols, mat, smooth=True):
        s.f.append(ids)
        s.uv += uvs
        s.col += cols if isinstance(cols, list) else [cols] * len(ids)
        s.mat.append(mat)
        s.smooth.append(smooth)

    def grid(s, nu, nv, pos, mat, col=WHITE, uv=None, wrap=False, smooth=True, weight=None):
        """pos(u,v)->xyz; uv(u,v,um)->(U,V); um – katak o'rtasi (etiketka chokini to'g'ri bo'lish uchun)"""
        if wrap:
            nu = lodseg(nu)
        ids = [[s.vert(pos(i / nu, j / nv), weight(i / nu, j / nv) if weight else None) for i in range(nu if wrap else nu + 1)] for j in range(nv + 1)]
        for j in range(nv):
            for i in range(nu):
                k = (i + 1) % nu if wrap else i + 1
                c = [(i / nu, j / nv), ((i + 1) / nu, j / nv), ((i + 1) / nu, (j + 1) / nv), (i / nu, (j + 1) / nv)]
                um = (i + .5) / nu
                q = [ids[j][i], ids[j][k], ids[j + 1][k], ids[j + 1][i]]
                uvs = [uv(u, v, um) if uv else WUV for u, v in c]
                cs = [col(u, v) for u, v in c] if callable(col) else col
                # qutbdagi nol yuzali kataklarni uchburchakka aylantirish
                pts = [s.v[a] for a in q]
                keep = [n for n in range(4) if pts[n] != pts[n - 1]]
                if len(keep) < 3:
                    continue
                s.face([q[n] for n in keep], [uvs[n] for n in keep], [cs[n] for n in keep] if isinstance(cs, list) else cs, mat, smooth)

    def quad(s, p, mat, col=WHITE, uv=None):
        s.face([s.vert(a) for a in p], uv or [WUV] * 4, col, mat, False)

    def box(s, x, y, z, w, h, d, mat, col=WHITE, faces='FBLRTD', uv=None, ao=0):
        """markaz x,z va PASTKI y bo'yicha quti; ao – pastga qarab qorayish"""
        X, Y, Z = (x - w / 2, x + w / 2), (y, y + h), (z - d / 2, z + d / 2)
        lo = tuple(c * (1 - ao) for c in col[:3]) + (col[3],)
        P = {
            'F': [(X[0], Y[0], Z[1]), (X[1], Y[0], Z[1]), (X[1], Y[1], Z[1]), (X[0], Y[1], Z[1])],
            'B': [(X[1], Y[0], Z[0]), (X[0], Y[0], Z[0]), (X[0], Y[1], Z[0]), (X[1], Y[1], Z[0])],
            'R': [(X[1], Y[0], Z[1]), (X[1], Y[0], Z[0]), (X[1], Y[1], Z[0]), (X[1], Y[1], Z[1])],
            'L': [(X[0], Y[0], Z[0]), (X[0], Y[0], Z[1]), (X[0], Y[1], Z[1]), (X[0], Y[1], Z[0])],
            'T': [(X[0], Y[1], Z[1]), (X[1], Y[1], Z[1]), (X[1], Y[1], Z[0]), (X[0], Y[1], Z[0])],
            'D': [(X[0], Y[0], Z[0]), (X[1], Y[0], Z[0]), (X[1], Y[0], Z[1]), (X[0], Y[0], Z[1])],
        }
        for k in faces:
            cs = [lo, lo, col, col] if ao and k in 'FBLR' else col
            s.quad(P[k], mat, cs, uv(k) if uv else None)

    def lathe(s, x, y, z, strips, seg=16, axis='y'):
        """strips: (nuqtalar[(r,h)], mat, rang, uvrejim). Har bir strip orasida qirra o'tkir."""
        for pts, mat, col, mode in strips:
            n = len(pts) - 1
            h0, h1 = pts[0][1], pts[-1][1]

            def pos(u, v, pts=pts, n=n):
                r, h = pts[round(v * n)]
                a = (u * 2 - .5) * pi
                if axis == 'x':
                    return (x + h, y + r * sin(a), z + r * cos(a))
                return (x + r * sin(a), y + h, z + r * cos(a))

            def uv(u, v, um, pts=pts, n=n, mode=mode, h0=h0, h1=h1):
                if mode is None:
                    return WUV
                c, kind = mode if isinstance(mode, tuple) else (mode, 'half')
                r, h = pts[round(v * n)]
                t = (h - h0) / ((h1 - h0) or 1)
                if kind == 'half':
                    b = (u * 2 - math.floor(um * 2) - .5) * pi   # surat to'g'ridan olingan: yon tomonga siqilib boradi
                    return cell(c, .5 + .5 * sin(b), t)
                if kind == 'full':
                    return cell(c, u, max(.01, min(.99, t)))   # qo'shni etiketkaga chiqib ketmasin
                a = (u * 2 - .5) * pi  # 'top' – tepadan proyeksiya
                R = max(p[0] for p in pts)
                return cell(c, .5 + sin(a) * r / R * .49, .5 - cos(a) * r / R * .49)
            s.grid(seg, n, pos, mat, col, uv, wrap=True)

    def tube(s, path, r, mat, col=WHITE, seg=8, uv=None, caps=True):
        """yo'l bo'ylab naycha; r – son yoki funksiya(t)"""
        rr = r if callable(r) else (lambda t: r)
        n = len(path) - 1
        fr = []
        up = (0, 0, 1)
        for i in range(n + 1):
            a, b = path[max(0, i - 1)], path[min(n, i + 1)]
            t = norm(sub(b, a))
            side = cross(t, up)
            if hypot(*side) < .1:
                side = cross(t, (1, 0, 0))
            side = norm(side)
            nn = cross(side, t)
            up = nn
            fr.append((side, nn))

        def pos(u, v):
            i = round(v * n)
            a = u * 2 * pi
            S, N = fr[i]
            q = rr(v)
            return tuple(path[i][k] + (S[k] * cos(a) - N[k] * sin(a)) * q for k in range(3))
        s.grid(seg, n, pos, mat, col, uv, wrap=True)
        if caps:
            for i, sg in ((0, 1), (n, -1)):
                pr = [pos(k / seg, i / n) for k in range(seg)]
                if sg < 0:
                    pass
                else:
                    pr = pr[::-1]
                s.face([s.vert(p) for p in pr], [WUV] * seg, col if not callable(col) else col(0, i / n), mat, False)

    def sloft(s, x, z, rings, mat, col=WHITE, seg=20, uv=None, wfn=None, caps=True):
        """superellips halqalar: (y, rx, rz, daraja[, dx, dz])"""
        n = len(rings) - 1

        def pt(u, v):
            r = rings[round(v * n)]
            y, rx, rz, p = r[:4]
            dx, dz = (r[4], r[5]) if len(r) > 4 else (0, 0)
            a = (u * 2 - .5) * pi
            sp = lambda t: math.copysign(abs(t) ** (2 / p), t)
            return (x + dx + rx * sp(sin(a)), y, z + dz + rz * sp(cos(a)))
        s.grid(seg, n, pt, mat, col, uv, wrap=True, weight=(lambda u, v: wfn(rings[round(v * n)][0])) if wfn else None)
        if caps:
            for v, rev in ((0, True), (1, False)):
                pr = [pt(k / seg, v) for k in range(seg)]
                if rev:
                    pr = pr[::-1]
                w = wfn(rings[round(v * n)][0]) if wfn else None
                s.face([s.vert(p, w) for p in pr], [WUV] * seg, col if not callable(col) else col(0, v), mat, False)

    def ball(s, x, y, z, rx, ry, rz, mat, col=WHITE, seg=16, rings=10, uv=None, fn=None):
        def pos(u, v):
            a, b = (u * 2 - .5) * pi, (v - .5) * pi
            if v in (0, 1):
                a = 0
            p = (cos(b) * sin(a), sin(b), cos(b) * cos(a))
            if v in (0, 1):
                p = (0, p[1], 0)
            if fn:
                p = fn(*p)
            return (x + p[0] * rx, y + p[1] * ry, z + p[2] * rz)
        s.grid(seg, rings, pos, mat, col, uv, wrap=True)

    def build(s, name, origin=(0, 0, 0), parent=None, coll=None):
        me = bpy.data.meshes.new(name)
        o = origin
        me.from_pydata([(p[0] - o[0], -(p[2] - o[2]), p[1] - o[1]) for p in s.v], [], s.f)
        mats = sorted(set(s.mat))
        for m in mats:
            me.materials.append(MAT[m])
        me.polygons.foreach_set('material_index', [mats.index(m) for m in s.mat])
        me.polygons.foreach_set('use_smooth', s.smooth)
        me.uv_layers.new(name='UVMap').data.foreach_set('uv', [c for uv in s.uv for c in uv])
        ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
        ca.data.foreach_set('color', [c for q in s.col for c in q])
        me.color_attributes.active_color = ca
        me.update()
        ob = bpy.data.objects.new(name, me)
        ob.location = (o[0], -o[2], o[1])
        scene.collection.objects.link(ob)
        if parent:
            ob.parent = parent
        for i, w in s.w.items():
            for b, k in w.items():
                g = ob.vertex_groups.get(b) or ob.vertex_groups.new(name=b)
                g.add([i], k, 'REPLACE')
        return ob


def sub(a, b): return tuple(x - y for x, y in zip(a, b))
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def norm(a):
    l = hypot(*a) or 1
    return tuple(x / l for x in a)
def lerp(a, b, t): return a + (b - a) * t
def sstep(a, b, x):
    t = max(0, min(1, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def cell(k, u, v):
    a = CELLS[k]
    return (lerp(a[0], a[2], u), lerp(a[1], a[3], v))


def scell(k, u, v):
    a = SIGNS[k]
    return (lerp(a[0], a[2], u), lerp(a[1], a[3], v))


WUV = cell('white', .5, .5)


def rot_y(a, cx=0, cz=0):
    c, s_ = cos(a), sin(a)
    return lambda x, y, z: (cx + x * c + z * s_, y, cz - x * s_ + z * c)


def rot_x(a, cy=0, cz=0):
    c, s_ = cos(a), sin(a)
    return lambda x, y, z: (x, cy + (y - cy) * c - (z - cz) * s_, cz + (y - cy) * s_ + (z - cz) * c)


def move(dx, dy, dz): return lambda x, y, z: (x + dx, y + dy, z + dz)


def empty(name, pos, ry=0, rx=0, **extra):
    """bo'sh nuqta (joy belgisi). ry – y o'qi atrofida, rx – old tomonga qiyalik"""
    from mathutils import Euler, Matrix
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = .1
    e.location = (pos[0], -pos[2], pos[1])
    e.rotation_euler = (Matrix.Rotation(ry, 3, 'Z') @ Matrix.Rotation(rx, 3, 'X')).to_euler()
    scene.collection.objects.link(e)
    for k, v in extra.items():
        e[k] = v
    return e


ncol = 0
def collide(x, z, w, d):
    global ncol
    ncol += 1
    empty(f'COL_{ncol}', (x, 0, z), w=w, d=d)


def slot(sec, lvl, pos, w, h, d, ry=0, rx=0, mode='shelf', reach=2.6):
    """mahsulot qo'yiladigan javon: pos – old chetining o'rtasi"""
    empty(f'SLOT_{sec}_{lvl}', pos, ry, rx, sec=sec, lvl=lvl, w=w, h=h, d=d, mode=mode, reach=reach)


# ============================================================ MAHSULOTLAR
exec(compile(open(os.path.join(HERE, 'mahsulot.py'), encoding='utf-8').read(), 'mahsulot.py', 'exec'))

# ============================================================ DO'KON
X, Z, H = 9, 8, 3.6
wall, trim = hx('#efece4'), hx('#e2182a')
steel, dark, shelf = hx('#c4c8cc'), hx('#2a2d33'), hx('#eceded')

env = Mesh()
# pol: har 1.2 metrda takrorlanadi
env.quad([(-X, 0, Z), (X, 0, Z), (X, 0, -Z), (-X, 0, -Z)], 'FLOOR', WHITE, [(0, 0), (2 * X / 1.2, 0), (2 * X / 1.2, 2 * Z / 1.2), (0, 2 * Z / 1.2)])
# devorlar
def wall_quad(a, b, y0, y1, col, mat='F_MATTE'):
    env.quad([(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])], mat, col)
for a, b in (((-X, Z), (-X, -Z)), ((-X, -Z), (X, -Z)), ((X, -Z), (X, Z))):
    wall_quad(a, b, 0, .12, hx('#4a4f57'))
    wall_quad(a, b, .12, 2.45, wall)
    wall_quad(a, b, 2.45, 2.52, trim)
    wall_quad(a, b, 2.52, H, hx('#f7f5f0'))
# old devor: vitrina oynasi va eshik
for y0, y1, c in ((0, .4, hx('#4a4f57')), (3.0, H, hx('#f7f5f0'))):
    wall_quad((X, Z), (-X, Z), y0, y1, c)
for x in [-9, -6.6, -4.2, -1.9, .3, 2.5, 4.7, 6.9, 9]:
    env.box(x, 0, Z, .09, 3.0, .12, 'F_GLOSS', dark)
env.box(0, .4, Z, 2 * X, .06, .12, 'F_GLOSS', dark)
env.box(0, 2.95, Z, 2 * X, .08, .12, 'F_GLOSS', dark)
env.box(-5.4, 0, Z - .02, .05, 3.0, .1, 'F_GLOSS', dark)
env.box(-5.4, 2.3, Z - .02, 2.4, .07, .1, 'F_GLOSS', dark)
for x in (-5.5, -5.3):
    env.box(x, .85, Z - .1, .03, .55, .03, 'F_METAL', steel)
env.quad([(-5.4 - 1.3, .004, 7.6), (-5.4 + 1.3, .004, 7.6), (-5.4 + 1.3, .004, 6.5), (-5.4 - 1.3, .004, 6.5)], 'F_MATTE', hx('#3a3d42'))
# shift: kvadrat panellar chizig'i
env.quad([(-X, H, -Z), (X, H, -Z), (X, H, Z), (-X, H, Z)], 'F_MATTE', hx('#e9e8e4'))
for i in range(-7, 8):
    env.box(i * 1.2, H - .012, 0, .02, .014, 2 * Z, 'F_MATTE', hx('#c4c3be'), 'DLR')
for i in range(-6, 7):
    env.box(0, H - .012, i * 1.2, 2 * X, .014, .02, 'F_MATTE', hx('#c4c3be'), 'DFB')
for x in (-6.6, -2.2, 2.2, 6.4):
    for z in (-6.4, -4, -1.6, .8, 3.2, 5.6):
        env.box(x, H - .06, z, .34, .06, 1.9, 'F_MATTE', hx('#dcdcd8'), 'FBLR')
        env.quad([(x - .15, H - .061, z - .92), (x + .15, H - .061, z - .92), (x + .15, H - .061, z + .92), (x - .15, H - .061, z + .92)], 'F_LIGHT')
env.build('ENV')

g = Mesh()
g.quad([(X, .4, Z - .01), (-X, .4, Z - .01), (-X, 3, Z - .01), (X, 3, Z - .01)], 'F_GLASS')
g.build('VITRINA')
st = Mesh()
st.quad([(16, -1.1, 15), (-16, -1.1, 15), (-16, 8, 15), (16, 8, 15)], 'STREET', WHITE, [(0, 0), (1, 0), (1, 1), (0, 1)])
st.build('KOCHA')


def sign(m, key, x, y, z, w, h, ry=0, both=False, depth=.05, back='#30343a'):
    """yozuvli taxta; y – pastki chet"""
    m.push(rot_y(ry, x, z))
    m.box(0, y, 0, w, h, depth, 'F_MATTE', hx(back))
    q = lambda a, b: scell(key, a, b)
    uv = [q(0, 0), q(1, 0), q(1, 1), q(0, 1)]
    e = depth / 2 + .002
    m.quad([(-w / 2, y, e), (w / 2, y, e), (w / 2, y + h, e), (-w / 2, y + h, e)], 'SIGN', WHITE, uv)
    if both:
        m.quad([(w / 2, y, -e), (-w / 2, y, -e), (-w / 2, y + h, -e), (w / 2, y + h, -e)], 'SIGN', WHITE, uv)
    m.pop()


sg = Mesh()
sign(sg, 'kolbasa', 0, 2.53, -Z + .06, 3.88, .97)
sign(sg, 'halol', -3.1, 2.55, -Z + .06, .95, .95)
sign(sg, 'halol', 3.1, 2.55, -Z + .06, .95, .95)
sign(sg, 'logo', -5.4, 2.42, Z - .12, 2.1, .525, pi)
sign(sg, 'kirish', -5.4, 3.02, Z - .1, 2.1, .525, pi)
sign(sg, 'soat', 3.4, 3.03, Z - .08, .5, .5, pi)
for i, (a, b) in enumerate((('ichimlik', 'chips'), ('shirin', 'choy'), ('bakaleya', 'sous'), ('uy', 'sut'))):
    x = (-6.55, -2.2, 2.2, 6.5)[i]
    sign(sg, a, x, 2.93, 1.0, 1.76, .44, 0, True)
    sign(sg, b, x, 2.47, 1.0, 1.76, .44, 0, True)
    for dx in (-.7, .7):
        sg.box(x + dx, 3.37, 1.0, .012, .25, .012, 'F_METAL', steel)
sign(sg, 'javob', X - .05, 2.62, 3.9, 3.0, .75, -pi / 2)
for i, k in enumerate(('p1', 'p2', 'p3', 'p4')):
    sign(sg, k, (-X + .05) if i < 2 else X - .05, 1.0, (4.6, 6.2, 6.4, 7.5)[i] if i < 2 else (0, 0, 6.35, 7.4)[i], 1.15 if i < 2 else .95, 1.15 if i < 2 else .95, pi / 2 if i < 2 else -pi / 2)
sg.build('YOZUVLAR')

# ---------- Gondola javonlar ----------
fx = Mesh()
GL, GH = 4.4, 1.92           # uzunligi, balandligi
LEV = [.14, .5, .86, 1.2, 1.52]


def shade(c, k): return tuple(q * k for q in c[:3]) + (1,)


def gondola(cx, left, right):
    cz = -1.4
    back = hx('#dcdedf')
    fx.box(cx, 0, cz, 1.0, .13, GL, 'F_MATTE', hx('#3a3e45'), 'FBLR')
    fx.box(cx, .13, cz, .04, GH - .13, GL, 'F_MATTE', back, 'T')
    for side in (-1, 1):
        for i, y in enumerate(LEV):
            y1 = LEV[i + 1] if i < 4 else GH
            sx = cx + side * .021
            a, b = cz + side * GL / 2, cz - side * GL / 2
            # orqa panel: tepaga qarab qorayadi (javon soyasi)
            fx.quad([(sx, y, a), (sx, y, b), (sx, y1, b), (sx, y1, a)], 'F_MATTE', [shade(back, .62)] * 2 + [shade(back, .3 if i < 4 else .8)] * 2)
            dep = .47 if i == 0 else .4
            x0, x1 = cx + side * .02, cx + side * (.02 + dep)
            t = .022
            top = [(x0, y, a), (x1, y, a), (x1, y, b), (x0, y, b)] if side > 0 else [(x0, y, a), (x1, y, a), (x1, y, b), (x0, y, b)]
            fx.quad(top, 'F_MATTE', [shade(shelf, .45), shade(shelf, .9), shade(shelf, .9), shade(shelf, .45)])
            fx.quad([(x1, y - t, a), (x0, y - t, a), (x0, y - t, b), (x1, y - t, b)], 'F_MATTE', shade(shelf, .4))
            # narx yorlig'i tasmasi
            fx.box(x1 + side * .006, y - .042, cz, .012, .05, GL, 'F_GLOSS', hx('#d7dade'))
            for e in (a, b):
                fx.box((x0 + x1) / 2, y - t, e, dep, t, .004, 'F_MATTE', shelf, 'FB')
            nxt = (LEV[i + 1] - .03 if i < 4 else 1.95) - y
            slot(left if side < 0 else right, i, (x1 - side * .015, y, cz), GL - .08, nxt, dep - .04, side * pi / 2)
    for e in (-1, 1):  # yon devorlar
        z = cz + e * (GL / 2 + .015)
        fx.box(cx, 0, z, .98, GH, .03, 'F_MATTE', hx('#e2182a') if e > 0 else hx('#d9dbdd'), ao=.25)
    collide(cx, cz, 1.0, GL + .06)


gondola(-4.4, 'chips', 'shirin')
gondola(0, 'choy', 'bakaleya')
gondola(4.4, 'sous', 'uy')
for x, a, b in ((-4.4, 'chips', 'shirin'), (0, 'choy', 'bakaleya'), (4.4, 'sous', 'uy')):
    sign(fx, a, x, 1.5, .85, .9, .225, 0, depth=.02)
    sign(fx, b, x, 1.24, .85, .9, .225, 0, depth=.02)
sign(fx, 'p1', -4.4, .4, .85, .72, .72, 0, depth=.02)
sign(fx, 'p2', 0, .4, .85, .72, .72, 0, depth=.02)
sign(fx, 'p4', 4.4, .4, .85, .72, .72, 0, depth=.02)

# ---------- Eshikli muzlatkichlar (chap devor) ----------
glass = Mesh()
FL = [.2, .565, .93, 1.28, 1.63]
for n in range(5):
    cz = 1.0 - n * 1.02 - .5
    m = fx
    m.push(rot_y(pi / 2, -X + .04, cz))   # mahalliy: x – eniga, z – oldinga
    W, D, HH = 1.0, .74, 2.25
    ins = hx('#f2f5f7')
    for sx in (-1, 1):
        m.box(sx * (W / 2 - .02), 0, D / 2, .04, HH, D, 'F_GLOSS', hx('#33373d'))
        m.quad([(sx * (W / 2 - .041), .17, D if sx < 0 else .04), (sx * (W / 2 - .041), .17, .04 if sx < 0 else D), (sx * (W / 2 - .041), 1.98, .04 if sx < 0 else D), (sx * (W / 2 - .041), 1.98, D if sx < 0 else .04)], 'F_MATTE', shade(ins, .8))
    m.box(0, 0, D / 2, W - .08, .17, D - .02, 'F_GLOSS', hx('#24272c'))
    for i in range(6):
        m.box(0, .035 + i * .02, D - .005, W * .7, .008, .006, 'F_METAL', hx('#777'))
    m.box(0, 1.98, D / 2, W - .08, .27, D, 'F_GLOSS', hx('#0b57b8'))
    m.quad([(-W / 2 + .04, .17, .045), (W / 2 - .04, .17, .045), (W / 2 - .04, 1.98, .045), (-W / 2 + .04, 1.98, .045)], 'F_MATTE', [shade(ins, .7)] * 2 + [ins] * 2)
    m.box(-W / 2 + .055, .2, D - .1, .02, 1.75, .02, 'F_LIGHT')
    m.box(W / 2 - .055, .2, D - .1, .02, 1.75, .02, 'F_LIGHT')
    for i, y in enumerate(FL):
        m.box(0, y - .014, D / 2 - .05, W - .1, .012, D - .2, 'F_METAL', hx('#d5d9dd'))
        m.box(0, y - .045, D - .135, W - .1, .045, .008, 'F_GLOSS', hx('#e4e7ea'))
    q = lambda a, b: scell('ichimlik', a, b)
    m.quad([(-.46, 2.0, D + .004), (.46, 2.0, D + .004), (.46, 2.23, D + .004), (-.46, 2.23, D + .004)], 'SIGN', WHITE, [q(0, 0), q(1, 0), q(1, 1), q(0, 1)])
    m.pop()
    for i, y in enumerate(FL):
        nxt = (FL[i + 1] if i < 4 else 1.96) - y - .03
        slot(f'ich{n + 1}', i, (-X + .04 + D - .15, y, cz), W - .12, nxt, D - .24, pi / 2)
    # eshik – alohida obyekt, ilgagi chap tomonda (ochiladi)
    dr = Mesh()
    hinge = (-X + .04 + D + .025, 0, cz + .48)
    dr.push(rot_y(pi / 2, hinge[0], hinge[2]))
    for bx, bw in ((.03, .06), (.93, .06)):
        dr.box(bx, .18, 0, bw, 1.79, .035, 'F_GLOSS', hx('#1c1e22'))
    dr.box(.48, .18, 0, .84, .06, .035, 'F_GLOSS', hx('#1c1e22'))
    dr.box(.48, 1.91, 0, .84, .06, .035, 'F_GLOSS', hx('#1c1e22'))
    dr.box(.91, .75, .04, .022, .62, .03, 'F_METAL', steel)
    dr.quad([(.06, .24, .004), (.9, .24, .004), (.9, 1.91, .004), (.06, 1.91, .004)], 'F_GLASS')
    dr.pop()
    dr.build(f'ESHIK_{n + 1}', hinge)
collide(-X + .4, 1.0 - 2.55, .86, 5.1)

# ---------- Ochiq sovutgich: sut mahsulotlari (o'ng devor) ----------
DL = 5.0
fx.push(rot_y(-pi / 2, X - .03, -1.5))
fx.box(0, 0, .42, DL, .3, .84, 'F_GLOSS', hx('#f4f6f8'), ao=.3)
fx.box(0, .3, .8, DL, .1, .05, 'F_GLOSS', hx('#1b86d6'))
fx.quad([(-DL / 2, .3, .05), (DL / 2, .3, .05), (DL / 2, 2.05, .05), (-DL / 2, 2.05, .05)], 'F_MATTE', [hx('#b9c3cb')] * 2 + [hx('#f4f8fb')] * 2)
for sx in (-1, 1):
    fx.box(sx * (DL / 2 + .03), 0, .4, .06, 2.15, .8, 'F_GLOSS', hx('#f4f6f8'))
fx.box(0, 1.98, .36, DL, .2, .72, 'F_GLOSS', hx('#1b86d6'))
fx.box(0, 1.965, .55, DL - .1, .015, .05, 'F_LIGHT')
SL = [.32, .66, .98, 1.28, 1.58]
for i, y in enumerate(SL):
    dep = .7 if i == 0 else .5 - i * .02
    if i:
        fx.box(0, y - .02, .05 + dep / 2, DL, .02, dep, 'F_MATTE', hx('#eef1f3'))
        fx.box(0, y - .045, .05 + dep + .004, DL, .05, .01, 'F_GLOSS', hx('#e4e7ea'))
        fx.box(0, y - .026, .05 + dep - .06, DL - .1, .006, .02, 'F_LIGHT')
fx.pop()
for i, y in enumerate(SL):
    dep = .7 if i == 0 else .5 - i * .02
    slot('sut', i, (X - .03 - .05 - dep + .015, y, -1.5), DL - .1, (SL[i + 1] if i < 4 else 1.95) - y - .04, dep - .06, -pi / 2)
for k in (-1.25, 1.25):
    sign(fx, 'sut', X - .03 - .73, 1.985, -1.5 + k, .76, .19, -pi / 2, depth=.012)
collide(X - .43, -1.5, .9, DL + .12)

# ---------- KOLBASA bo'limi (orqa tomon) ----------
KW = 7.0
fx.box(0, 0, -5.7, KW, .12, 1.0, 'F_MATTE', hx('#33363b'))
fx.box(0, .12, -5.66, KW, .56, 1.06, 'F_GLOSS', hx('#8c0f18'), ao=.35)
for i in range(9):
    fx.box(-KW / 2 + .4 + i * (KW - .8) / 8, .14, -5.125, .018, .5, .012, 'F_METAL', hx('#e2b23c'))
fx.box(0, .66, -5.62, KW, .05, 1.14, 'F_METAL', steel)
# past qavat patnisi (qiya), ustki oyna javon
fx.push(rot_x(radians(10), .74, -5.12))
fx.quad([(-KW / 2 + .03, .76, -5.13), (KW / 2 - .03, .76, -5.13), (KW / 2 - .03, .76, -5.95), (-KW / 2 + .03, .76, -5.95)], 'F_METAL', hx('#d6dadd'))
fx.pop()
fx.box(0, .71, -5.09, KW, .06, .03, 'F_GLOSS', hx('#e4e7ea'))
fx.quad([(-KW / 2, .7, -6.1), (KW / 2, .7, -6.1), (KW / 2, 1.42, -6.1), (-KW / 2, 1.42, -6.1)], 'F_MATTE', hx('#cfd6da'))
fx.box(0, 1.12, -5.86, KW - .06, .014, .44, 'F_METAL', hx('#cfd6da'))
fx.box(0, 1.085, -5.645, KW - .06, .05, .012, 'F_GLOSS', hx('#e4e7ea'))
fx.box(0, 1.42, -5.8, KW, .035, .62, 'F_METAL', steel)
fx.box(0, 1.405, -5.62, KW - .1, .014, .04, 'F_LIGHT')
for sx in (-1, 1):
    fx.box(sx * (KW / 2 + .02), 0, -5.66, .05, 1.455, 1.12, 'F_GLOSS', hx('#e9ecee'))
# egilgan old oyna
glass.grid(1, 8, lambda u, v: ((u - .5) * KW, .72 + .70 * v, -5.08 - .42 * (v ** 3)), 'F_GLASS')
slot('kolbasa', 0, (0, .775, -5.17), KW - .3, .3, .72, 0, radians(10), reach=3.2)
slot('kolbasa', 1, (0, 1.135, -5.67), KW - .3, .26, .36, 0, radians(4), reach=3.2)
collide(0, -6.6, KW + .1, 3.0)
# tarozi va kassa apparati
fx.box(2.55, 1.455, -5.78, .34, .07, .3, 'F_GLOSS', hx('#eceff1'))
fx.box(2.55, 1.525, -5.78, .3, .012, .26, 'F_METAL', steel)
fx.box(2.55, 1.5, -5.93, .05, .3, .03, 'F_GLOSS', hx('#eceff1'))
fx.box(2.55, 1.76, -5.93, .26, .1, .04, 'F_GLOSS', hx('#22262b'))
# orqa devor: yog'och panel, relslar
def wood_uv(w_, h_): return lambda k: [(0, 0), (w_ / 1.2, 0), (w_ / 1.2, h_ / 1.2), (0, h_ / 1.2)]
fx.box(0, .12, -Z + .05, KW, 2.34, .06, 'WOOD', shade(WHITE, .62), 'FLRT', wood_uv(KW, 2.34))
for i, (y, z) in enumerate(((2.28, -7.55), (1.72, -7.62))):
    fx.tube([(-KW / 2 + .1, y, z), (KW / 2 - .1, y, z)], .014, 'F_METAL', hx('#d9dcdf'), 8)
    for sx in (-1, -.33, .33, 1):
        fx.box(sx * (KW / 2 - .15), y - .012, (z - Z) / 2, .025, .025, Z + z, 'F_METAL', steel)
    slot('osma', i, (0, y, z), KW - .3, .45, .12, 0, mode='hang', reach=4.6)
fx.box(0, 0, -7.7, KW, .9, .5, 'F_GLOSS', hx('#e7eaec'), ao=.3)
fx.box(0, .9, -7.7, KW + .02, .04, .54, 'F_METAL', steel)
fx.box(-1.6, .94, -7.7, .5, .035, .32, 'WOOD', WHITE, 'FBLRT', wood_uv(.5, .3))
fx.box(1.4, .94, -7.7, .4, .3, .34, 'F_METAL', hx('#cdd2d6'))
fx.lathe(1.4, 1.1, -7.5, [([(.13, -.01), (.13, .01), (0, .012)], 'F_METAL', hx('#eef1f3'), None)], 24)
# ikki yon burchak: yashiklar va eshik
for sx in (-1, 1):
    x = sx * 6.3
    collide(x, -7.35, 5.3 if False else 4.6, 1.2)
    for i in range(3):
        for j in range(3 - (i + (sx > 0)) % 2):
            fx.box(x - 1.3 + i * .75, j * .34, -7.6, .66, .32, .5, 'WOOD', shade(WHITE, .95 - .07 * ((i + j) % 3)), 'FBLRT', wood_uv(.66, .32))
    fx.box(x + 1.55, 0, -Z + .04, 1.0, 2.15, .06, 'F_GLOSS', hx('#8d969e'))
    fx.box(x + 1.55, 1.25, -Z + .075, .5, .5, .01, 'F_GLOSS', hx('#d7e6ee'))
    fx.box(x + 1.18, 1.0, -Z + .1, .04, .16, .04, 'F_METAL', steel)

# ---------- Meva-sabzavot peshtaxtasi ----------
for i, k in enumerate(('olma', 'banan', 'anor', 'nok', 'limon', 'piyoz')):
    x = -7.2 + i * .98
    a = radians(16)
    zf, yf = 4.75, .72
    fx.box(x, 0, 4.25, .94, .6, .9, 'WOOD', shade(WHITE, .8), 'FBLR', wood_uv(.94, .6), ao=.35)
    fx.push(rot_x(a, yf - .1, zf))
    for bx, bz, bw, bd in ((x, zf - .01, .96, .03), (x, zf - .97, .96, .03), (x - .47, zf - .49, .03, .98), (x + .47, zf - .49, .03, .98)):
        fx.box(bx, yf - .12, bz, bw, .2, bd, 'WOOD', WHITE, 'FBLRT', wood_uv(bw + bd, .2))
    fx.quad([(x - .46, yf - .06, zf), (x + .46, yf - .06, zf), (x + .46, yf - .06, zf - .97), (x - .46, yf - .06, zf - .97)], 'F_MATTE', hx('#2f7a35'))
    fx.pop()
    fx.box(x, .5, zf + .03, .3, .1, .012, 'F_GLOSS', hx('#222'))
    ca, sa = cos(a), sin(a)
    slot(k, 0, (x, yf - .055, zf - .03), .88, .3, .9, 0, a, mode='heap')
sign(fx, 'meva', -4.75, 1.86, 3.72, 2.2, .55, 0, True, depth=.04)
for dx in (-.98, .98):
    fx.box(-4.75 + dx, 0, 3.72, .04, 1.88, .04, 'F_METAL', steel)
collide(-4.75, 4.27, 5.95, 1.15)

# ---------- Non javoni ----------
fx.push(rot_y(-pi / 2, X - .03, 3.9))
NW = 2.6
for sx in (-1, 1):
    fx.box(sx * NW / 2, 0, .33, .06, 2.0, .66, 'WOOD', WHITE, 'FBLRT', wood_uv(.66, 2.0))
fx.box(0, .05, .02, NW, 1.95, .03, 'WOOD', shade(WHITE, .55), 'F', wood_uv(NW, 1.95))
fx.box(0, 2.0, .33, NW + .06, .05, .66, 'WOOD', WHITE, 'FBLRTD', wood_uv(NW, .05))
fx.box(0, 1.985, .5, NW - .2, .015, .04, 'F_LIGHT')
NL = [.3, .84, 1.36]
for i, y in enumerate(NL):
    fx.push(rot_x(radians(20), y, .62))
    fx.box(0, y - .03, .33, NW - .06, .025, .56, 'WOOD', shade(WHITE, .9), 'FBLRTD', wood_uv(NW, .5))
    fx.box(0, y - .04, .615, NW - .06, .07, .015, 'WOOD', WHITE, 'FBLRTD', wood_uv(NW, .07))
    fx.pop()
fx.pop()
for i, y in enumerate(NL):
    slot('non', i, (X - .03 - .6, y, 3.9), NW - .12, .2, .52, -pi / 2, radians(20))
sign(fx, 'non', X - .03 - .68, 2.06, 3.9, 1.9, .475, -pi / 2, depth=.03)
collide(X - .36, 3.9, .72, NW + .1)

# ---------- KASSA ----------
KZ = 4.76   # stol o'rtasi (z)
fx.box(2.95, 0, KZ, 4.1, .1, .62, 'F_MATTE', hx('#2a2d33'))
fx.box(2.95, .1, KZ, 4.1, .74, .7, 'F_GLOSS', hx('#f1f2f3'), ao=.25)
fx.box(2.95, .3, KZ - .355, 4.1, .16, .012, 'F_GLOSS', hx('#e2182a'))
fx.box(2.95, .5, KZ - .355, 4.1, .03, .012, 'F_GLOSS', hx('#0f7a3e'))
sign(fx, 'tolov', 2.45, .52, KZ - .36, 1.0, .25, pi, depth=.014)
fx.box(2.95, .84, KZ, 4.16, .035, .76, 'F_METAL', hx('#b9bec3'))
for z in (KZ - .28, KZ + .30):   # lenta bortlari
    fx.box(3.86, .875, z, 2.1, .045, .035, 'F_METAL', steel)
fx.box(4.93, .875, KZ + .01, .03, .045, .6, 'F_METAL', steel)
fx.box(1.5, .875, KZ + .01, .9, .008, .6, 'F_METAL', hx('#d3d7da'))   # qadoqlash joyi
for z in (KZ - .33, KZ + .34):
    fx.box(1.42, .875, z, 1.04, .05, .02, 'F_METAL', steel)
# skaner
fx.box(2.45, .875, KZ + .01, .46, .012, .5, 'F_METAL', hx('#cfd4d8'))
fx.box(2.45, .887, KZ + .01, .26, .004, .3, 'F_GLOSS', hx('#07090c'))
sc = Mesh()
for a in (-.09, -.03, .03, .09):
    sc.box(2.45 + a, .8925, KZ + .01, .004, .001, .26, 'F_LIGHT', WHITE, 'T')
sc.box(2.45, .8925, KZ + .01, .22, .001, .004, 'F_LIGHT', WHITE, 'T')
sc.build('SKANER_NUR')
# lenta
bl = Mesh()
bl.quad([(2.84, .905, KZ + .28), (4.91, .905, KZ + .28), (4.91, .905, KZ - .26), (2.84, .905, KZ - .26)], 'BELT', WHITE, [(0, 0), (4, 0), (4, 1), (0, 1)])
bl.build('LENTA')
fx.tube([(2.83, .895, KZ - .26), (2.83, .895, KZ + .28)], .014, 'F_METAL', hx('#888'), 10)
# mijoz ekrani
fx.box(1.82, .875, KZ + .22, .05, .5, .04, 'F_GLOSS', hx('#22262b'))
fx.box(1.82, .875, KZ + .22, .18, .012, .16, 'F_GLOSS', hx('#22262b'))
fx.push(rot_y(pi + .22, 1.82, KZ + .2))
fx.push(rot_x(radians(-8), 1.45, 0))
fx.box(0, 1.29, 0, .5, .32, .03, 'F_GLOSS', hx('#16191d'))
fx.pop(); fx.pop()
scr = Mesh()
scr.push(rot_y(pi + .22, 1.82, KZ + .2)); scr.push(rot_x(radians(-8), 1.45, 0))
scr.quad([(-.235, 1.305, .017), (.235, 1.305, .017), (.235, 1.595, .017), (-.235, 1.595, .017)], 'SCREEN', WHITE, [(0, 0), (1, 0), (1, 1), (0, 1)])
scr.pop(); scr.pop()
scr.build('EKRAN')
# sotuvchi monitori (orqasi mijozga)
fx.box(3.2, .84, KZ + .36, .05, .42, .04, 'F_GLOSS', hx('#22262b'))
fx.push(rot_y(-.35, 3.2, KZ + .38))
fx.box(0, 1.2, 0, .4, .27, .03, 'F_GLOSS', hx('#1c1f24'))
fx.quad([(-.06, 1.3, -.017), (.06, 1.3, -.017), (.06, 1.36, -.017), (-.06, 1.36, -.017)][::-1], 'F_GLOSS', hx('#e2182a'))
fx.pop()
# karta terminali
fx.box(2.02, .875, KZ - .24, .1, .03, .1, 'F_GLOSS', hx('#22262b'))
fx.push(rot_y(pi, 2.02, KZ - .24)); fx.push(rot_x(radians(-42), .96, 0))
fx.box(0, .87, 0, .088, .19, .03, 'F_GLOSS', hx('#2b2f36'))
for i in range(4):
    for j in range(3):
        c = '#d8dbdf' if i else ('#d9363e', '#f0c02a', '#2fa84f')[j]
        fx.box(-.025 + j * .025, .885 + i * .018, .016, .018, .012, .004, 'F_GLOSS', hx(c))
fx.pop(); fx.pop()
tr = Mesh()
tr.push(rot_y(pi, 2.02, KZ - .24)); tr.push(rot_x(radians(-42), .96, 0))
tr.quad([(-.036, .965, .0165), (.036, .965, .0165), (.036, 1.045, .0165), (-.036, 1.045, .0165)], 'SCREEN', WHITE, [(0, 0), (1, 0), (1, 1), (0, 1)])
tr.pop(); tr.pop()
tr.build('TERMINAL')
# chek printeri
fx.box(2.86, .875, KZ + .34, .13, .1, .12, 'F_GLOSS', hx('#2b2f36'))
# qog'oz xalta
bg = Mesh()
kr, bx, bz = hx('#c79a62'), 1.22, KZ + .02
for (x0, z0), (x1, z1), k in (((-.17, .1), (.17, .1), 1), ((.17, .1), (.17, -.1), .8), ((.17, -.1), (-.17, -.1), .92), ((-.17, -.1), (-.17, .1), .85)):
    o_ = [(bx + x0, .885, bz + z0), (bx + x1, .885, bz + z1), (bx + x1, 1.25, bz + z1), (bx + x0, 1.25, bz + z0)]
    bg.quad(o_, 'F_MATTE', [shade(kr, .7 * k)] * 2 + [shade(kr, k)] * 2)
    bg.quad(o_[::-1], 'F_MATTE', [shade(kr, .55 * k)] * 2 + [shade(kr, .2 * k)] * 2)
for s_ in (-1, 1):
    bg.tube([(bx - .07, 1.24, bz + s_ * .1), (bx - .06, 1.33, bz + s_ * .1), (bx, 1.36, bz + s_ * .1), (bx + .06, 1.33, bz + s_ * .1), (bx + .07, 1.24, bz + s_ * .1)], .005, 'F_MATTE', shade(kr, .8), 6)
q = lambda a, b: scell('logo', a, b)
bg.quad([(bx + .15, 1.02, bz - .102), (bx - .15, 1.02, bz - .102), (bx - .15, 1.095, bz - .102), (bx + .15, 1.095, bz - .102)], 'SIGN', WHITE, [q(0, 0), q(1, 0), q(1, 1), q(0, 1)])
bg.build('XALTA')
# orqa panel: logotip
fx.box(2.6, 0, 6.75, 4.6, 2.3, .08, 'F_GLOSS', hx('#f3f3f1'), ao=.15)
fx.box(2.6, 0, 6.7, 4.6, .9, .06, 'F_GLOSS', hx('#e2182a'), ao=.2)
sign(fx, 'logo', 2.6, 1.28, 6.68, 3.2, .8, pi, depth=.04, back='#8c0f18')
sign(fx, 'kassa', 2.45, 2.72, 5.3, 2.0, .5, 0, True)
for dx in (-.8, .8):
    fx.box(2.45 + dx, 3.2, 5.3, .012, .42, .012, 'F_METAL', steel)
collide(2.95, KZ + .1, 4.2, .9)
collide(2.6, 6.0, 4.7, 1.7)
# kassa oldidagi shokolad stendi
fx.push(rot_y(pi, 5.55, KZ + .1))
fx.box(0, 0, 0, .74, .12, .5, 'F_MATTE', dark)
fx.box(0, .12, -.2, .74, 1.3, .04, 'F_GLOSS', hx('#e2182a'))
for sx in (-1, 1):
    fx.box(sx * .365, .12, 0, .02, 1.05, .44, 'F_GLOSS', hx('#f1f2f3'))
for i, y in enumerate((.45, .78, 1.1)):
    fx.box(0, y - .02, .02, .71, .02, .38, 'F_MATTE', shelf)
    fx.box(0, y - .04, .215, .71, .055, .012, 'F_GLOSS', hx('#e4e7ea'))
fx.pop()
for i, y in enumerate((.45, .78, 1.1)):
    slot('kassa', i, (5.55, y, KZ + .1 - .2), .66, .3, .3, pi)
collide(5.55, KZ + .1, .8, .56)
# polga yopishtirilgan ko'rsatkich
sg2 = Mesh()
q = lambda a, b: scell('pol', a, b)
sg2.quad([(3.0, .004, 3.2), (1.9, .004, 3.2), (1.9, .004, 2.1), (3.0, .004, 2.1)][::-1], 'SIGN', WHITE, [q(1, 0), q(0, 0), q(0, 1), q(1, 1)][::-1])
sg2.build('POL_BELGI')
fx.build('JIHOZ')
glass.build('OYNALAR')
collide(-9.2, 0, .3, 17); collide(9.2, 0, .3, 17); collide(0, -8.2, 19, .3); collide(0, 8.1, 19, .3)

for name, pos in {
    'A_LENTA_BOSH': (4.7, .905, KZ + .01), 'A_LENTA_OXIR': (2.98, .905, KZ + .01), 'A_SKANER': (2.45, .99, KZ + .01),
    'A_SURISH': (1.95, .885, KZ + .01), 'A_XALTA': (1.22, 1.0, KZ + .02), 'A_TERMINAL': (2.02, 1.03, KZ - .33),
    'A_SOTUVCHI': (2.45, 0, KZ + .58), 'A_QASSOB': (.9, 0, -6.62), 'A_KAMERA': (2.38, 1.6, KZ - 1.36), 'A_BOSHLASH': (-.8, 0, 6.5),
}.items():
    empty(name, pos)
print('OK dokon')

# ============================================================ ARAVA va ODAMLAR
exec(compile(open(os.path.join(HERE, 'arava.py'), encoding='utf-8').read(), 'arava.py', 'exec'))
exec(compile(open(os.path.join(HERE, 'odam.py'), encoding='utf-8').read(), 'odam.py', 'exec'))

# ============================================================ POL SOYASI (Cycles AO)
bpy.context.view_layer.update()
hidden = [o for o in bpy.data.objects if o.name.startswith(('P_', 'YAQIN_', 'UZOQ_', 'SAVAT', 'VILKA', 'GILDIRAK', 'QOLLAR', 'SOTUVCHI', 'QASSOB', 'XARIDOR', 'BEJIK', 'ORQA_YOZUV', 'VITRINA', 'KOCHA', 'OYNALAR', 'POL_BELGI', 'ESHIK', 'LENTA', 'XALTA'))]
for o in hidden:
    o.hide_render = True
ao = Mesh()
ao.quad([(-X, .006, Z), (X, .006, Z), (X, .006, -Z), (-X, .006, -Z)], 'F_MATTE', WHITE, [(0, 0), (1, 0), (1, 1), (0, 1)])
aob = ao.build('POL_SOYA')
TEZ = os.environ.get('TEZ') and os.path.exists(BUILD + '/pol_soya.png')   # tez rejim: tayyor soya rasmi ishlatiladi
aoi = bpy.data.images.load(BUILD + '/pol_soya.png') if TEZ else bpy.data.images.new('pol_soya', 1024, 910)
m = bpy.data.materials.new('SOYA')
m.use_nodes = True
tn = m.node_tree.nodes.new('ShaderNodeTexImage')
tn.image = aoi
m.node_tree.nodes.active = tn
aob.data.materials.clear()
aob.data.materials.append(m)
# mahsulotlar soyasi uchun javon hajmlari
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
scene.cycles.use_denoising = False
scene.world = scene.world or bpy.data.worlds.new('W')
scene.world.light_settings.distance = 1.3
bpy.ops.object.select_all(action='DESELECT')
aob.select_set(True)
bpy.context.view_layer.objects.active = aob
if not TEZ:
    bpy.ops.object.bake(type='AO', margin=2)
    aoi.filepath_raw = BUILD + '/pol_soya.png'
    aoi.file_format = 'PNG'
    aoi.save()
m.node_tree.links.new(tn.outputs['Color'], m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
for o in hidden:
    o.hide_render = False
print('OK soya')

# ============================================================ EKSPORT
scene.render.engine = 'BLENDER_EEVEE'
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=BUILD + '/dokon.glb', export_format='GLB', export_image_format='WEBP', export_image_quality=88,
                          export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True,
                          export_extras=True, export_animations=False, export_morph=False, export_skins=True, export_yup=True, export_apply=False)
for im in bpy.data.images:
    if im.has_data and im.name != 'Render Result':
        im.pack()
bpy.ops.wm.save_as_mainfile(filepath=BUILD + '/korzinka.blend', compress=True)
tri = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons)
print('OK eksport, uchburchaklar:', tri)

"""G'ildirakli savat (arava). Boshlang'ich nuqta: tutqich o'rtasining polga tushirilgan soyasi, oldi -z tomonda."""
CH, CH2 = hx('#c9cdd1'), hx('#a9aeb4')
QZ = hx('#e2182a')
b = Mesh()


def arq(t, y):   # t: 0 orqa (odam tomoni) .. 1 old;  y: 0 tub .. 1 lab -> (yarim eni, balandlik, z)
    past = (lerp(.215, .165, t), lerp(.50, .585, t), lerp(-.13, -.80, t))
    ust = (lerp(.272, .205, t), lerp(.955, .905, t), lerp(-.055, -.865, t))
    return tuple(lerp(p, q, y) for p, q in zip(past, ust))


def sim(*pts, r=.0021, seg=4, mat='F_METAL', col=CH):
    b.tube(list(pts), r, mat, col, seg, caps=False)


for s_ in (-1, 1):
    for i in range(17):      # yon panjara
        t = i / 16
        a, c = arq(t, 0), arq(t, 1)
        sim((s_ * a[0], a[1], a[2]), (s_ * c[0], c[1], c[2]))
    for y in (0, .2, .4, .6, .8):
        a, c = arq(0, y), arq(1, y)
        sim((s_ * a[0], a[1], a[2]), (s_ * c[0], c[1], c[2]), r=.0028)
for y in (0, .2, .4, .6, .8):  # old panjara
    w_, h_, z_ = arq(1, y)
    sim((-w_, h_, z_), (w_, h_, z_), r=.0028)
for i in range(9):
    k = i / 4 - 1
    a, c = arq(1, 0), arq(1, 1)
    sim((k * a[0], a[1], a[2]), (k * c[0], c[1], c[2]))
for i in range(11):           # tub
    k = i / 5 - 1
    a, c = arq(0, 0), arq(1, 0)
    sim((k * a[0], a[1], a[2]), (k * c[0], c[1], c[2]))
for i in range(12):
    w_, h_, z_ = arq(i / 11, 0)
    sim((-w_, h_, z_), (w_, h_, z_))
for i in range(11):           # orqa qopqoq
    k = i / 5 - 1
    a, c = arq(0, 0), arq(0, .93)
    sim((k * a[0], a[1], a[2]), (k * c[0], c[1], c[2] - .004))
for y in (.3, .62, .93):
    w_, h_, z_ = arq(0, y)
    sim((-w_, h_, z_), (w_, h_, z_), r=.0028)
lab = [(-arq(0, 1)[0], *arq(0, 1)[1:]), (-arq(1, 1)[0], *arq(1, 1)[1:])]
f_ = arq(1, 1)
sim((-.272, .955, -.055), (-f_[0], f_[1], f_[2] + .03), (-f_[0] + .03, f_[1], f_[2]), (f_[0] - .03, f_[1], f_[2]), (f_[0], f_[1], f_[2] + .03), (.272, .955, -.055), r=.0062, seg=8)
# bolalar o'rindig'i (qizil plastik) va old burchak himoyasi
b.box(0, .735, -.108, .40, .15, .006, 'F_GLOSS', QZ)
for s_ in (-1, 1):
    b.box(s_ * (f_[0] - .009), .70, f_[2] + .014, .026, .19, .026, 'F_GLOSS', QZ)
# old yozuv
b.box(0, .665, -.846, .30, .092, .008, 'F_GLOSS', QZ)
q = lambda a, c: scell('logo', a, c)
b.quad([(.145, .668, -.851), (-.145, .668, -.851), (-.145, .754, -.851), (.145, .754, -.851)], 'SIGN', WHITE, [q(0, .02), q(1, .02), q(1, .98), q(0, .98)])
# rama
for s_ in (-1, 1):
    b.tube([(s_ * .262, 1.035, -.004), (s_ * .266, 1.0, -.03), (s_ * .268, .93, -.052), (s_ * .235, .60, -.12), (s_ * .225, .40, -.105), (s_ * .222, .22, -.06), (s_ * .218, .165, -.08), (s_ * .20, .155, -.20), (s_ * .148, .155, -.76), (s_ * .14, .165, -.80)], .0115, 'F_METAL', CH, 10)
    b.tube([(s_ * .20, .155, -.22), (s_ * .19, .32, -.34), (s_ * .185, .51, -.40)], .008, 'F_METAL', CH2, 8)
    b.tube([(s_ * .15, .155, -.74), (s_ * .16, .36, -.76), (s_ * .165, .575, -.78)], .009, 'F_METAL', CH2, 8)
for z_, w_ in ((-.10, .215), (-.42, .18), (-.78, .143)):
    sim((-w_, .157, z_), (w_, .157, z_), r=.007, seg=8)
for i in range(7):
    k = i / 3 - 1
    sim((k * .19, .163, -.12), (k * .135, .163, -.78), r=.003)
# tutqich: qizil plastik, o'rtasida yozuvli plastinka
b.tube([(-.262, 1.038, 0), (.262, 1.038, 0)], .0165, 'F_GLOSS', QZ, 16)
for s_ in (-1, 1):
    b.tube([(s_ * .25, 1.038, 0), (s_ * .285, 1.036, -.004)], .0215, 'F_GLOSS', hx('#2a2d32'), 14)
b.push(rot_x(radians(-42), 1.038, 0))      # itaruvchining ko'ziga qaragan
b.box(0, 1.046, -.004, .206, .066, .013, 'F_GLOSS', QZ)
b.quad([(-.092, 1.0585, .0032), (.092, 1.0585, .0032), (.092, 1.1045, .0032), (-.092, 1.1045, .0032)], 'SIGN', WHITE, [q(.0, .02), q(1, .02), q(1, .98), q(0, .98)])
b.pop()
arava = b.build('SAVAT')

# g'ildiraklar: vilka (buriladi) + g'ildirak (aylanadi)
for i, (x, z_) in enumerate(((-.205, -.10), (.205, -.10), (-.142, -.79), (.142, -.79))):
    v = Mesh()
    v.lathe(0, .128, 0, [([(.02, 0), (.02, .02), (.012, .028)], 'F_METAL', CH2, None)], 12)
    for s_ in (-1, 1):
        v.box(s_ * .019, .05, .012, .004, .085, .03, 'F_METAL', CH2)
    vo = v.build(f'VILKA_{i}', parent=arava)
    vo.location = (x, -z_, 0)
    g_ = Mesh()
    R = .0605
    g_.lathe(0, 0, 0, [([(R * .62, -.013), (R * .93, -.0135), (R, -.008), (R, .008), (R * .93, .0135), (R * .62, .013)], 'F_MATTE', hx('#33363b'), None)], 22, 'x')
    for s_ in (-1, 1):
        for a0 in range(5):   # kegaylar aylanishi ko'rinib tursin
            a = a0 * 2 * pi / 5
            g_.tube([(s_ * .0125, .008 * sin(a), .008 * cos(a)), (s_ * .0125, R * .66 * sin(a), R * .66 * cos(a))], .005, 'F_GLOSS', hx('#d8dadd'), 5)
        g_.lathe(s_ * .0125, 0, 0, [([(.013, -.004), (.013, .004), (0, .005)][::1 if s_ > 0 else -1], 'F_METAL', CH, None)], 10, 'x')
    go = g_.build(f'GILDIRAK_{i}', parent=vo)
    go.location = (0, -.012, R)
print('OK arava')

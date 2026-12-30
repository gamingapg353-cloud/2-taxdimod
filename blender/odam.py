"""Odamlar: Microsoft Rocketbox avatarlari (MIT). Suyaklari o'yin nomlariga o'tkaziladi."""
from mathutils import Matrix, Vector, Quaternion as Quat
from mathutils.bvhtree import BVHTree
ODAM = os.environ.get('ODAM_DIR') or os.path.join(HERE, 'manba/odam')
for n, t in {'SOT_TANA': 'sot_tana', 'SOT_BOSH': 'sot_bosh', 'SOT_SOCH': 'sot_soch', 'QAS_TANA': 'qas_tana', 'QAS_BOSH': 'qas_bosh', 'XAR_TANA': 'xar_tana', 'XAR_BOSH': 'xar_bosh'}.items():
    MAT[n] = material(n, t, rough=.62 if n.endswith('TANA') else .5, vcol=False)
_nt = MAT['SOT_SOCH'].node_tree
_nt.links.new(next(x for x in _nt.nodes if x.type == 'TEX_IMAGE').outputs['Alpha'], _nt.nodes['Principled BSDF'].inputs['Alpha'])
MAT['SOT_SOCH'].surface_render_method = 'DITHERED'

NOM = {'Pelvis': 'Hips', 'Spine': 'Spine', 'Spine1': 'Spine1', 'Spine2': 'Chest', 'Neck': 'Neck', 'Head': 'Head', 'MJaw': 'Jaw', 'LEye': 'EyeL', 'REye': 'EyeR',
       'LEyeBlinkTop': 'LidL', 'REyeBlinkTop': 'LidR'}
for a in 'LR':
    NOM.update({f'{a} Clavicle': 'Clavicle' + a, f'{a} UpperArm': 'UpperArm' + a, f'{a} Forearm': 'ForeArm' + a, f'{a} Hand': 'Hand' + a, f'{a} Finger2': 'Middle' + a,
                f'{a} Thigh': 'Thigh' + a, f'{a} Calf': 'Calf' + a, f'{a} Foot': 'Foot' + a, f'{a} Toe0': 'Toe' + a})


def odam(fayl, nom, mats):
    old = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=f'{ODAM}/{fayl}.fbx', use_anim=False)
    yangi = [o for o in bpy.data.objects if o not in old]
    rig = next(o for o in yangi if o.type == 'ARMATURE')
    ms = [o for o in yangi if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in [rig] + ms:
        o.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for b_ in rig.data.bones:
        k = b_.name.replace('Bip01 ', '')
        b_.name = NOM.get(k, k.replace(' ', '').replace('_', ''))
    for o in ms:
        me = o.data
        kerak = []
        for i, m_ in enumerate(me.materials):
            k = next((v for a, v in mats.items() if a in m_.name.lower()), None)
            kerak.append(k)
            if k:
                me.materials[i] = MAT[k]
        if None in kerak:   # shaffof kipriklar uchun rasm yo'q – o'chiriladi
            bpy.ops.object.select_all(action='DESELECT')
            bpy.context.view_layer.objects.active = o
            o.select_set(True)
            bpy.ops.object.mode_set(mode='EDIT')
            bpy.ops.mesh.select_all(action='DESELECT')
            bpy.ops.object.mode_set(mode='OBJECT')
            for f in me.polygons:
                f.select = kerak[f.material_index] is None
            bpy.ops.object.mode_set(mode='EDIT')
            bpy.ops.mesh.delete(type='FACE')
            bpy.ops.object.mode_set(mode='OBJECT')
            for i in range(len(kerak) - 1, -1, -1):
                if kerak[i] is None:
                    me.materials.pop(index=i)
        o.name = me.name = nom + '_TANA'
    rig.name = nom
    rig.location = (0, 0, 0)
    return rig, ms[0]


def sirt(ob, x, y, old=1):
    """gavda sirtidagi nuqta: oldindan (old=1) yoki orqadan nur"""
    bv = BVHTree.FromObject(ob, bpy.context.evaluated_depsgraph_get())
    p, n, _, _ = bv.ray_cast(Vector((x, -2 * old, y)), Vector((0, old, 0)))
    return p, n


def yopishtir(rig, ob, kalit, x, y, w, h, nom, old=1):
    """ko'krak yoki orqaga yozuv: suyakka bog'lanadi"""
    p, n = sirt(ob, x, y, old)
    m = Mesh()
    N = 6

    def pos(u, v):
        a, b_ = x + (u - .5) * w * old, y + (v - .5) * h
        s_, _n = sirt(ob, a, b_, old)
        d = s_.y if s_ else p.y
        return (a, b_, -(d - .004 * old))
    m.grid(N, 3, pos, 'SIGN', WHITE, lambda u, v, um: scell(kalit, lerp(.0, 1, u), v))
    o = m.build(nom)
    # ostidagi mato bilan birga egilsin: eng yaqin nuqtaning suyak og'irliklari olinadi
    from mathutils.kdtree import KDTree
    kd = KDTree(len(ob.data.vertices))
    for v in ob.data.vertices:
        kd.insert(ob.matrix_world @ v.co, v.index)
    kd.balance()
    for v in o.data.vertices:
        for g_ in ob.data.vertices[kd.find(o.matrix_world @ v.co)[1]].groups:
            gn = ob.vertex_groups[g_.group].name
            (o.vertex_groups.get(gn) or o.vertex_groups.new(name=gn)).add([v.index], g_.weight, 'REPLACE')
    o.parent = rig
    o.modifiers.new('Armature', 'ARMATURE').object = rig
    return o


rig, tana = odam('sotuvchi', 'SOTUVCHI', {'body': 'SOT_TANA', 'head': 'SOT_BOSH', 'opacity': 'SOT_SOCH'})
yopishtir(rig, tana, 'bejik', .082, 1.262, .062, .062, 'BEJIK')
yopishtir(rig, tana, 'logo', 0, 1.27, .20, .05, 'ORQA_YOZUV', -1)
odam('qassob', 'QASSOB', {'body': 'QAS_TANA', 'head': 'QAS_BOSH'})
xr, xm = odam('xaridor', 'XARIDOR', {'body': 'XAR_TANA', 'head': 'XAR_BOSH'})

# ---------- O'yinchining qo'llari: arava tutqichini ushlagan holat ----------
qr, qm = odam('xaridor', 'QOLRIG', {'body': 'XAR_TANA', 'head': 'XAR_BOSH'})
bpy.context.view_layer.update()
pb = qr.pose.bones
qr.location = (0, -.56, -.02)     # odam tutqichdan orqada turadi
bpy.context.view_layer.update()


def qarat(b_, yonalish, burab=None):
    """suyakni (bola suyakka qarab) berilgan dunyo yo'nalishiga burish"""
    p = pb[b_]
    M = qr.matrix_world @ p.matrix
    bola = {'UpperArm': 'ForeArm', 'ForeArm': 'Hand', 'Hand': 'Middle'}[b_[:-1]] + b_[-1]
    d0 = ((qr.matrix_world @ pb[bola].matrix).translation - M.translation).normalized()
    R = d0.rotation_difference(Vector(yonalish).normalized()).to_matrix().to_4x4()
    if burab:
        R = Matrix.Rotation(burab, 4, Vector(yonalish).normalized()) @ R
    p.matrix = qr.matrix_world.inverted() @ Matrix.Translation(M.translation) @ R @ Matrix.Translation(-M.translation) @ M
    bpy.context.view_layer.update()


W_ = lambda n: (qr.matrix_world @ pb[n].matrix).translation.copy()
for a, sg in (('L', 1), ('R', -1)):
    # three.js: (x, y, z) -> Blender (x, -z, y). Bilak tutqich ustida, kaft pastga
    bilak = Vector((sg * .172, -.075, 1.078))
    S_ = W_('UpperArm' + a)
    l1, l2 = (W_('ForeArm' + a) - S_).length, (W_('Hand' + a) - W_('ForeArm' + a)).length
    D = bilak - S_
    uz = min(D.length, l1 + l2 - .002)
    D.normalize()
    al = math.acos(max(-1, min(1, (l1 * l1 + uz * uz - l2 * l2) / (2 * l1 * uz))))
    tir = Vector((sg * .5, 0, -1))
    tir = (tir - D * tir.dot(D)).normalized()
    E = S_ + D * cos(al) * l1 + tir * sin(al) * l1
    qarat('UpperArm' + a, E - S_)
    qarat('ForeArm' + a, S_ + D * uz - E)
    qarat('Hand' + a, (-sg * .04, 1, -.16), float(os.environ.get('KAFT', '0')) * sg)
    for b_ in pb:   # barmoqlarni tutqich atrofida bukish
        m_ = re.match(rf'{a}Finger(\d)(\d?)$', b_.name) or (re.match(rf'()()Middle{a}$', b_.name))
        if not m_:
            continue
        bosh = b_.name.startswith(a + 'Finger0')
        M = qr.matrix_world @ b_.matrix
        T = M.translation.copy()
        if bosh:
            R = Matrix.Rotation(radians(16) * sg, 4, 'Y') @ Matrix.Rotation(radians(-14), 4, 'X')
        else:
            R = Matrix.Rotation(radians(-62 if m_.group(2) else -34), 4, 'X')
        b_.matrix = qr.matrix_world.inverted() @ Matrix.Translation(T) @ R @ Matrix.Translation(-T) @ M
        bpy.context.view_layer.update()
gr = {g_.index: g_.name for g_ in qm.vertex_groups}
# faqat qo'l: gavda yoki yelkaga ham bog'langan nuqtalar olinmaydi (uchi yirtiq chiqmasin)
qol = [sum(g_.weight for g_ in v.groups if re.search(r'Hand|ForeArm|Finger|Middle|UpperArm', gr[g_.group])) > .93 for v in qm.data.vertices]
dg = bpy.context.evaluated_depsgraph_get()
me = bpy.data.meshes.new_from_object(qm.evaluated_get(dg))
me.transform(qm.matrix_world)
import bmesh
bm = bmesh.new()
bm.from_mesh(me)
bm.verts.ensure_lookup_table()
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not qol[v.index]], context='VERTS')
for v in bm.verts:      # yeng yelkaga qarab cho'ziladi: pastga qaralganda ham uchi kadrga tushmaydi
    k = max(0, min(1, (-.2 - v.co.y) / .34))
    v.co.y -= .24 * k * k
    v.co.z -= .10 * k * k
bm.to_mesh(me)
bm.free()
qo = bpy.data.objects.new('QOLLAR', me)
scene.collection.objects.link(qo)
qo.parent = arava
for o in (qm, qr):
    bpy.data.objects.remove(o)
print('OK odamlar')

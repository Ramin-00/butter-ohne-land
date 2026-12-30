"""Helfer Team KUNST-B. Alles in Spielkoordinaten (x rechts, y oben, z nach vorn, Meter); erst `objekt` dreht nach Blender."""
import bpy, bmesh, math, os
from math import sin, cos, pi, sqrt, acos, atan2
WURZEL = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
TAU = 2 * pi
def klemm(x, a=0., b=1.): return max(a, min(b, x))
def misch(a, b, t): return a + (b - a) * t
def sanft(a, b, x): t = klemm((x - a) / (b - a)); return t * t * (3 - 2 * t)
def P(p, y=0., r=0.): return (p, y, r)

class Teil:
    """Netzsuppe: Ecken, Flächen, UV je Flächenecke, Farbe je Fläche"""
    def __init__(s): s.v = []; s.f = []; s.uv = []; s.c = []
    def __add__(a, b):
        if isinstance(b, int): return a
        t = Teil(); n = len(a.v); t.v = a.v + b.v; t.f = a.f + [tuple(i + n for i in f) for f in b.f]; t.uv = a.uv + b.uv; t.c = a.c + b.c; return t
    def __radd__(b, a): return b if a == 0 else a + b
    def farbe(s, c): s.c = [c] * len(s.f); return s
    def abb(s, fn): s.v = [tuple(fn(*p)) for p in s.v]; return s
    def schieb(s, x=0, y=0, z=0): return s.abb(lambda a, b, c: (a + x, b + y, c + z))
    def skal(s, x=1, y=None, z=None):
        y = x if y is None else y; z = x if z is None else z; return s.abb(lambda a, b, c: (a * x, b * y, c * z))
    def rot(s, achse, grad):
        w = math.radians(grad); k, n = cos(w), sin(w)
        fn = {'x': lambda x, y, z: (x, y * k - z * n, y * n + z * k), 'y': lambda x, y, z: (x * k + z * n, y, -x * n + z * k), 'z': lambda x, y, z: (x * k - y * n, x * n + y * k, z)}[achse]
        return s.abb(fn)
    def kopie(s): t = Teil(); t.v = list(s.v); t.f = list(s.f); t.uv = list(s.uv); t.c = list(s.c); return t
    def spiegel(s): return s.kopie().skal(-1, 1, 1)
    def paar(s): return s + s.spiegel()

def gitter(fn, nu, nv, zu=False, uv=None):
    """fn(i,j) -> Punkt, i 0..nu, j 0..nv; zu: u-Richtung geschlossen"""
    t = Teil(); m = nu if zu else nu + 1
    for j in range(nv + 1):
        for i in range(m): t.v.append(tuple(fn(i, j)))
    uv = uv or (lambda i, j: (i / nu, j / nv))
    for j in range(nv):
        for i in range(nu):
            a, b = j * m + i, j * m + (i + 1) % m
            t.f.append((a, b, b + m, a + m)); t.uv.append((uv(i, j), uv(i + 1, j), uv(i + 1, j + 1), uv(i, j + 1)))
    return t.farbe((0, 0, 0))

def glatt(pts, je=4):
    """Catmull-Rom durch beliebig-dimensionale Punkte"""
    out = []; n = len(pts)
    for i in range(n - 1):
        p0, p1, p2, p3 = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(n - 1, i + 2)]
        for k in range(je):
            t = k / je
            out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(p0, p1, p2, p3)))
    return out + [tuple(pts[-1])]

def dreh(profil, n=36, tiefe=1., je=0, uvr=None):
    """Drechseln: Profil [(r,y)...]"""
    p = glatt(profil, je) if je else profil
    p = [(max(0, a), b) for a, b in p]; R = uvr or max(a for a, _ in p); l = [0]
    for a, b in zip(p, p[1:]): l.append(l[-1] + math.dist(a, b))
    return gitter(lambda i, j: (p[j][0] * sin(TAU * i / n), p[j][1], tiefe * p[j][0] * cos(TAU * i / n)), n, len(p) - 1, True, lambda i, j: (i / n * TAU * R, l[j]))

def kugel(r, pos=(0, 0, 0), nu=16, nv=10):
    rx, ry, rz = (r, r, r) if isinstance(r, (int, float)) else r
    return gitter(lambda i, j: (pos[0] + rx * sin(pi * j / nv) * sin(TAU * i / nu), pos[1] + ry * cos(pi * j / nv), pos[2] + rz * sin(pi * j / nv) * cos(TAU * i / nu)), nu, nv, True, lambda i, j: (i / nu * TAU * rx, j / nv * pi * ry))

def _sub(a, b): return tuple(x - y for x, y in zip(a, b))
def _norm(a): l = sqrt(sum(x * x for x in a)) or 1; return tuple(x / l for x in a)
def _kreuz(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def _dot(a, b): return sum(x * y for x, y in zip(a, b))

def rohr(pfad, r, n=10, je=0, zu=False, flach=1.):
    """Rohr entlang Pfad, runde Kappen. r: Zahl, Liste (interpoliert) oder fn(t). flach: Querschnitt gestaucht"""
    p = glatt(pfad, je) if je else [tuple(map(float, q)) for q in pfad]
    if zu: p = p[:-1] if math.dist(p[0], p[-1]) < 1e-6 else p
    m = len(p)
    def rad(t):
        if callable(r): return r(t)
        if isinstance(r, (list, tuple)): k = t * (len(r) - 1); i = min(int(k), len(r) - 2); return misch(r[i], r[i + 1], k - i)
        return r
    tang = [_norm(_sub(p[(i + 1) % m] if zu or i < m - 1 else p[i], p[i - 1] if zu or i > 0 else p[i])) for i in range(m)]
    t0 = tang[0]; h = (0, 0, 1) if abs(t0[2]) < .9 else (1, 0, 0); nn = _norm(_kreuz(_kreuz(t0, h), t0)); ringe = []; l = 0
    for i in range(m):
        t = tang[i]; nn = _norm(tuple(a - b * _dot(nn, t) for a, b in zip(nn, t))); bn = _kreuz(t, nn); rr = rad(i / max(1, m - 1))
        if i: l += math.dist(p[i], p[i - 1])
        ringe.append((p[i], nn, bn, rr, l, t))
    if not zu:
        a, e = ringe[0], ringe[-1]; vor, nach = [], []
        for k in (0, .5, .85): w = k * pi / 2; vor.append((tuple(x - y * a[3] * cos(w) for x, y in zip(a[0], a[5])), a[1], a[2], a[3] * sin(w), 0, a[5])); nach.insert(0, (tuple(x + y * e[3] * cos(w) for x, y in zip(e[0], e[5])), e[1], e[2], e[3] * sin(w), e[4], e[5]))
        ringe = vor + ringe + nach
    else: ringe.append(ringe[0])
    R = rad(.5)
    def pt(i, j):
        q, a, b, rr, _, _ = ringe[j]; w = TAU * i / n; return tuple(q[k] + rr * (a[k] * cos(w) * flach + b[k] * sin(w)) for k in range(3))
    return gitter(pt, n, len(ringe) - 1, True, lambda i, j: (i / n * TAU * R, ringe[j][4]))

def _aus_bm(bm):
    t = Teil(); bm.verts.ensure_lookup_table(); bm.verts.index_update(); t.v = [tuple(v.co) for v in bm.verts]
    for f in bm.faces:
        t.f.append(tuple(v.index for v in f.verts)); n = f.normal; ax = max(range(3), key=lambda k: abs(n[k])); a, b = [(2, 1), (0, 2), (0, 1)][ax]
        t.uv.append(tuple((v.co[a], v.co[b]) for v in f.verts))
    bm.free(); return t.farbe((0, 0, 0))

def kasten(b, h, t, rund=.01, seg=2, pos=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = (v.co.x * b, v.co.y * h, v.co.z * t)
    if rund: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(rund, min(b, h, t) * .49), segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
    bm.normal_update(); return _aus_bm(bm).schieb(*pos)

def prisma(umriss, dicke, rund=.004, seg=2):
    """Umriss in xy, Dicke in z (mittig), Kanten gefast"""
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, -dicke / 2)) for x, y in umriss]); bm.normal_update()
    r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, dicke), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]); bm.normal_update()
    if rund: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6], offset=min(rund, dicke * .45), segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
    bm.normal_update(); return _aus_bm(bm)

def flicken(S, karte, dicke=.008, nu=12, nv=12, ecke=.25, versenkt=.006):
    """Aufgesetzter Stoff auf Fläche S(u,v,d)->Punkt. karte(a,b), a,b in 0..1 -> (u,v). Runde Ecken, weicher Rand."""
    def reihe(n): return [(0, -versenkt), (0, dicke * .6), (.35 / n, dicke)] + [(k / n, dicke) for k in range(1, n)] + [(1 - .35 / n, dicke), (1, dicke * .6), (1, -versenkt)]
    A, B = reihe(nu), reihe(nv)
    def pt(i, j):
        a, da = A[i]; b, db = B[j]; x, y = 2 * a - 1, 2 * b - 1
        rx, ry = x * sqrt(max(0, 1 - y * y / 2)), y * sqrt(max(0, 1 - x * x / 2)); k = ecke * (x * x * y * y)
        x, y = misch(x, rx, min(1, k * 1.6)), misch(y, ry, min(1, k * 1.6)); return S(*karte((x + 1) / 2, (y + 1) / 2), min(da, db))
    def uv(i, j): u, v = karte(A[i][0], B[j][0]); return (u * .28, v)
    return gitter(pt, len(A) - 1, len(B) - 1, False, uv)

def kiste(b, h, t, farbe, unten=(0, 0, 0), rund=.006, kante=None, seg=2):
    """Kasten auf Mitte der Unterseite; kante = Farbe der gefasten Lichtkanten"""
    k = kasten(b, h, t, rund, seg, (unten[0], unten[1] + h / 2, unten[2])).farbe(farbe)
    if kante is not None:
        for i, f in enumerate(k.f):
            ps = [k.v[j] for j in f]
            if not any(max(p[a] for p in ps) - min(p[a] for p in ps) < 1e-7 for a in range(3)): k.c[i] = kante
    return k

def text(zeile, hoehe=.1, dicke=.004, schrift=None, mitte=True):
    """Schrift als Körper in xy, Höhe = Versalhöhe ungefähr"""
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = zeile; cu.extrude = dicke / 2; cu.resolution_u = 3; cu.align_x = 'CENTER' if mitte else 'LEFT'
    if schrift: cu.font = bpy.data.fonts.load(os.path.join(WURZEL, 'node_modules/@fontsource', schrift), check_existing=True)
    o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bm = bmesh.new(); bm.from_mesh(me)
    k = hoehe / .7
    for v in bm.verts: v.co = (v.co.x * k, v.co.y * k, v.co.z)
    bm.normal_update(); bpy.data.objects.remove(o); return _aus_bm(bm)
CAP = 'caprasimo/files/caprasimo-latin-400-normal.woff2'

def leer(name, pos=(0, 0, 0), eltern=None):
    o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o); o.location = (pos[0], -pos[2], pos[1]); o.parent = eltern; return o

def objekt(name, teil, winkel=42, pos=(0, 0, 0), eltern=None):
    """Teil in Koordinaten relativ zu pos (Drehpunkt)"""
    me = bpy.data.meshes.new(name); me.from_pydata([(x, -z, y) for x, y, z in teil.v], [], teil.f)
    ul = me.uv_layers.new(name='UVMap'); ca = me.color_attributes.new('Farbe', 'FLOAT_COLOR', 'CORNER'); k = 0
    for f, uv, c in zip(teil.f, teil.uv, teil.c):
        for e in range(len(f)): ul.data[k].uv = uv[e]; ca.data[k].color = (c[0], c[1], c[2], 1); k += 1
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(winkel)); me.color_attributes.active_color = me.color_attributes['Farbe']
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.location = (pos[0], -pos[2], pos[1]); o.parent = eltern; return o

def neu():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def schlank(ziel, uv, kurz16=False):
    """GLB verkleinern: Normalen und Farben als Bytes (KHR_mesh_quantization), UV nur wenn gebraucht"""
    import json, struct, numpy as np
    d = open(ziel, 'rb').read(); nj = struct.unpack('<I', d[12:16])[0]; g = json.loads(d[20:20 + nj]); bin_ = d[28 + nj:]
    DT = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; KN = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
    aus = bytearray(); bv = []; ac = []
    def lies(i): a = g['accessors'][i]; b = g['bufferViews'][a['bufferView']]; n = KN[a['type']]; return a, np.frombuffer(bin_, DT[a['componentType']], a['count'] * n, b.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n)
    def schreib(arr, ct, typ, norm=False, ziel_=34962, **kw):
        while len(aus) % 4: aus.append(0)
        r = arr.tobytes(); v = {'buffer': 0, 'byteOffset': len(aus), 'byteLength': len(r), 'target': ziel_}
        if ziel_ == 34962: v['byteStride'] = arr.itemsize * arr.shape[1]
        bv.append(v); aus.extend(r); a = {'bufferView': len(bv) - 1, 'componentType': ct, 'count': len(arr), 'type': typ, **kw}
        if norm: a['normalized'] = True
        ac.append(a); return len(ac) - 1
    for mi, m in enumerate(g['meshes']):
        mass = max(max(map(abs, g['accessors'][p['attributes']['POSITION']][k])) for p in m['primitives'] for k in ('min', 'max'))
        if kurz16:
            for kn in g['nodes']:
                if kn.get('mesh') == mi: kn['scale'] = [mass] * 3
        for p in m['primitives']:
            A = p['attributes']; neu_ = {}
            a, v = lies(A['POSITION']); 
            if kurz16: q = np.zeros((len(v), 4), '<i2'); q[:, :3] = np.round(v / mass * 32767); neu_['POSITION'] = schreib(q, 5122, 'VEC3', True, min=[int(x) for x in q[:, :3].min(0)], max=[int(x) for x in q[:, :3].max(0)])
            else: neu_['POSITION'] = schreib(v.astype('<f4'), 5126, 'VEC3', min=a['min'], max=a['max'])
            _, v = lies(A['NORMAL']); q = np.zeros((len(v), 4), 'i1'); q[:, :3] = np.round(v * 127); neu_['NORMAL'] = schreib(q, 5120, 'VEC3', True)
            if (uv is True or uv and m['name'] in uv) and 'TEXCOORD_0' in A: neu_['TEXCOORD_0'] = schreib(np.round(np.clip(lies(A['TEXCOORD_0'])[1] / 4, -1, 1) * 32767).astype('<i2'), 5122, 'VEC2', True) if kurz16 else schreib(lies(A['TEXCOORD_0'])[1].astype('<f4'), 5126, 'VEC2')  # kurz16: UV / 4
            a, v = lies(A['COLOR_0']); f = v.astype('f8') / {5121: 255, 5123: 65535, 5126: 1}[a['componentType']]; q = np.full((len(v), 4), 255, 'u1'); q[:, :3] = np.round(np.clip(f[:, :3], 0, 1) * 255); neu_['COLOR_0'] = schreib(q, 5121, 'VEC4', True)
            _, v = lies(p['indices']); kurz = v.max() < 65535; p['indices'] = schreib(v.astype('<u2' if kurz else '<u4'), 5123 if kurz else 5125, 'SCALAR', ziel_=34963); p['attributes'] = neu_
    while len(aus) % 4: aus.append(0)
    g['accessors'], g['bufferViews'], g['buffers'] = ac, bv, [{'byteLength': len(aus)}]
    for k in ('extensionsUsed', 'extensionsRequired'): g[k] = sorted(set(g.get(k, []) + ['KHR_mesh_quantization']))
    j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(ziel, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(aus)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(aus), 0x4E4942) + bytes(aus))

def export(datei, uv=False, kurz16=False):
    ziel = os.path.join(WURZEL, 'src/modelle', datei)
    bpy.ops.export_scene.gltf(filepath=ziel, export_format='GLB', export_yup=True, export_vertex_color='ACTIVE', export_normals=True, export_texcoords=True, export_materials='NONE', export_animations=False, export_skins=False, export_morph=False)
    schlank(ziel, uv, kurz16)
    n = sum(len(o.data.loop_triangles) or sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
    print('EXPORT', datei, os.path.getsize(ziel) // 1024, 'kB', n, 'Dreiecke')

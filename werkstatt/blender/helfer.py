"""Gemeinsame Bauhelfer fuer alle Modell-Skripte (KUNST-A, KUNST-B).

Aufruf:   /Applications/Blender.app/Contents/MacOS/Blender -b -P werkstatt/blender/<skript>.py
Im Skript: import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from helfer import *

KOORDINATEN sind ueberall die des Spiels: X rechts, Y OBEN, +Z nach vorn (zur Kamera), Meter. Es wird NICHTS umgerechnet.
Ursprung = unten mittig (wer haengt, baut nach -Y).

    m = Modell('kiste')
    m.quader((0, 0, 0), (1, .5, .4), PAPIER, fase=.02)        # Position = Mitte der UNTERSEITE
    with m.an((0, .5, 0), dreh=(0, 30, 0)):                   # verschachtelte Lage (Grad, Reihenfolge Y*X*Z)
        m.zylinder((0, 0, 0), .1, .3, ROT)
    k = m.knoten('kurbel', (.5, .3, 0))                       # beweglicher Kindknoten mit eigenem Ursprung
    k.rohr((0, 0, 0), (0, .2, 0), .01, PETROL)                # Koordinaten relativ zu diesem Ursprung
    m.passend(1, .8, .4)                                      # optional: exakt auf Mass bringen
    speichern('datei', [m, ...])                              # -> src/modelle/datei.glb

FARBEN sind Plattendeckungen (P, Y, R), linear in COLOR_0. Y nur an Butter! Eine Farbe darf ein viertes Element
haben: Linien-ID 0..1 (landet in COLOR_0.a, heute ohne Wirkung). Knotennamen muessen je Datei eindeutig sein.
Volltonkoerper (P=1) verlieren ihre Form: kante=KANTE_P o.ae. druckt die Fasen heller (Lichtkante).
Mesh-Aufwand: 1 Mesh je Modell + 1 je knoten(). Normalen: flaechengewichtet, Fasen laufen weich, Flaechen bleiben plan.
"""
import json, math, os, struct
from contextlib import contextmanager
import bmesh, bpy
import numpy as np
from mathutils import Euler, Matrix, Vector
from mathutils.geometry import tessellate_polygon

WURZEL = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
MODELLE = os.path.join(WURZEL, 'src', 'modelle')

PAPIER = (0, 0, 0)
PETROL = (1, 0, 0)
DUNKEL = (.95, 0, 0)
HELLGRAU = (.12, 0, 0)       # nur kleine Flaechen
GRAU = (.28, 0, 0)           # nur kleine Flaechen
BUTTER = (0, 1, 0)           # NUR abgabenfreie Butter
ROT = (0, 0, 1)
BACKSTEIN = (.2, 0, 1)
ZIEGEL = (.1, 0, 1)
BRAUN = (.8, 0, .9)          # Holz dunkel, Schiffsboden
SCHWARZ = (1, 0, 1)
KANTE_P = (.5, 0, 0)         # Lichtkante auf Petrol
KANTE_B = (.3, 0, .8)        # Lichtkante auf Braun
KANTE_Y = (0, .35, 0)        # Lichtkante auf Butter
ROSA = (0, 0, .22)           # Haut/Holz hell, nur kleine Flaechen


def rundrechteck(b, h, r, n=3, mitte=(0, 0)):
    """2D-Umriss eines gerundeten Rechtecks (gegen den Uhrzeigersinn)."""
    r = min(r, b / 2 - 1e-5, h / 2 - 1e-5); p = []
    for i, (sx, sy) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
        for k in range(n + 1):
            w = math.radians(90 * i + 90 * k / n)
            p.append((mitte[0] + sx * (b / 2 - r) + r * math.cos(w), mitte[1] + sy * (h / 2 - r) + r * math.sin(w)))
    return p


def kreis(r, n=16, mitte=(0, 0), start=0):
    return [(mitte[0] + r * math.cos(math.radians(start) + 2 * math.pi * i / n), mitte[1] + r * math.sin(math.radians(start) + 2 * math.pi * i / n)) for i in range(n)]


class Modell:
    def __init__(self, name, ursprung=(0, 0, 0)):
        self.name, self.ursprung = name, Vector(ursprung)
        self.kinder, self.teile = [], []       # teile: (punkte Nx3, [(indizes, normalen, farbe)])
        self._lage = [Matrix.Identity(4)]

    # ---- Aufbau ----
    def knoten(self, name, ursprung=(0, 0, 0)):
        k = Modell(name, ursprung); self.kinder.append(k); return k

    @contextmanager
    def an(self, ort=(0, 0, 0), dreh=(0, 0, 0), skala=1):
        s = (skala,) * 3 if isinstance(skala, (int, float)) else skala
        d = Euler([math.radians(w) for w in dreh], 'ZXY').to_matrix().to_4x4()
        self._lage.append(self._lage[-1] @ Matrix.Translation(ort) @ d @ Matrix.Diagonal((*s, 1)))
        try: yield self
        finally: self._lage.pop()

    def _fertig(self, bm, farben, fase=0, segmente=1, glatt=50, fasenwinkel=30, geschlossen=True, kante=None):
        """bmesh (material_index = Farbindex) fasen, Normalen rechnen, einlagern."""
        if geschlossen: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if kante is not None: farben = [*farben, kante]
        if fase > 0:
            bm.normal_update()
            k = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(fasenwinkel)]
            if k: bmesh.ops.bevel(bm, geom=k, offset=fase, offset_type='OFFSET', segments=segmente, profile=.5, affect='EDGES', clamp_overlap=True, material=len(farben) - 1 if kante is not None else -1)
        bmesh.ops.dissolve_degenerate(bm, dist=1e-6, edges=bm.edges)
        bm.transform(self._lage[-1])
        if self._lage[-1].determinant() < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bm.normal_update(); bm.verts.index_update()
        grenze = math.cos(math.radians(glatt)); polys = []
        flaeche = {f: f.calc_area() for f in bm.faces}
        for f in bm.faces:
            ns = []
            for v in f.verts:
                n = Vector()
                for g in v.link_faces:
                    if g is f or g.normal.dot(f.normal) > grenze: n += g.normal * flaeche[g]
                ns.append((n if n.length > 1e-14 else f.normal).normalized())
            polys.append(([v.index for v in f.verts], ns, farben[min(f.material_index, len(farben) - 1)]))
        self.teile.append(([v.co.copy() for v in bm.verts], polys)); bm.free()

    def netz(self, punkte, flaechen, farbe, indizes=None, **k):
        """Freies Netz. farbe: eine Farbe oder Liste, dann nennt indizes je Flaeche den Farbindex."""
        bm = bmesh.new(); vs = [bm.verts.new(p) for p in punkte]
        for i, f in enumerate(flaechen):
            try: x = bm.faces.new([vs[j] for j in f])
            except ValueError: continue
            if indizes: x.material_index = indizes[i]
        self._fertig(bm, farbe if isinstance(farbe, list) else [farbe], **k)

    def quader(self, unten, groesse, farbe, fase=0, segmente=1, seiten=None, oben=None, **k):
        """seiten: {'oben'|'unten'|'vorn'|'hinten'|'links'|'rechts': farbe}; oben=(b,t) macht einen Pyramidenstumpf."""
        x, y, z = unten; b, h, t = groesse; B, T = oben or (b, t)
        p = [(x + sx * (b if u == 0 else B) / 2, y + u * h, z + sz * (t if u == 0 else T) / 2) for u in (0, 1) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        f = [(0, 1, 2, 3), (7, 6, 5, 4), (3, 2, 6, 7), (1, 0, 4, 5), (0, 3, 7, 4), (2, 1, 5, 6)]
        namen = ['unten', 'oben', 'vorn', 'hinten', 'links', 'rechts']; s = seiten or {}
        self.netz(p, f, [s.get(n, farbe) for n in namen], indizes=range(6), fase=fase, segmente=segmente, **k)

    def prisma(self, umriss, z0, z1, farbe, fase=0, achse='z', deckel=None, **k):
        """2D-Umriss extrudiert. achse 'z': (x,y) entlang Z · 'y': (x,z) entlang Y · 'x': (z,y) entlang X."""
        n = len(umriss); q = {'z': lambda a, b, c: (a, b, c), 'y': lambda a, b, c: (a, c, b), 'x': lambda a, b, c: (c, b, a)}[achse]
        p = [q(a, b, c) for c in (z0, z1) for a, b in umriss]
        f = [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        self.netz(p, f, [farbe, deckel or farbe], indizes=[1, 1] + [0] * n, fase=fase, **k)

    def drehkoerper(self, profil, farbe, unten=(0, 0, 0), seiten=16, **k):
        """profil: [(radius, y), ...] von unten nach oben. farbe: eine oder je Abschnitt (len(profil)-1). r=0 schliesst."""
        x, y, z = unten; p, ringe = [], []
        for r, h in profil:
            if r < 1e-6: ringe.append([len(p)]); p.append((x, y + h, z))
            else:
                ringe.append(list(range(len(p), len(p) + seiten)))
                p += [(x + r * math.sin(2 * math.pi * (i + .5) / seiten), y + h, z + r * math.cos(2 * math.pi * (i + .5) / seiten)) for i in range(seiten)]
        f, ix = [], []; F = farbe if isinstance(farbe, list) else [farbe]
        for j in range(len(ringe) - 1):
            a, b = ringe[j], ringe[j + 1]
            for i in range(seiten):
                i2 = (i + 1) % seiten
                if len(a) == 1 and len(b) == 1: continue
                f.append((a[0], b[i2], b[i]) if len(a) == 1 else (a[i], a[i2], b[0]) if len(b) == 1 else (a[i], a[i2], b[i2], b[i]))
                ix.append(min(j, len(F) - 1))
        if len(ringe[0]) > 1: f.append(tuple(reversed(ringe[0]))); ix.append(0)
        if len(ringe[-1]) > 1: f.append(tuple(ringe[-1])); ix.append(len(F) - 1)
        self.netz(p, f, F, indizes=ix, **k)

    def zylinder(self, unten, r, h, farbe, r2=None, seiten=16, fase=0, achse='y', deckel=None, **k):
        """achse 'y' steht auf unten; 'x'/'z' beginnen bei unten und laufen in +Richtung."""
        r2 = r if r2 is None else r2
        dreh = {'y': (0, 0, 0), 'x': (0, 0, -90), 'z': (90, 0, 0)}[achse]
        prof = [(0, 0), (r, 0), (r2, h), (0, h)] if not fase else [(0, 0), (r - fase, 0), (r, fase), (r2, h - fase), (r2 - fase, h), (0, h)]
        F = [deckel or farbe] + [farbe] * (len(prof) - 3) + [deckel or farbe]
        with self.an(unten, dreh): self.drehkoerper(prof, F, seiten=seiten, **k)

    def kugel(self, mitte, radien, farbe, seiten=14, ringe=8, von=0, bis=180, **k):
        rx, ry, rz = (radien,) * 3 if isinstance(radien, (int, float)) else radien
        prof = [(math.sin(math.radians(von + (bis - von) * i / ringe)), -math.cos(math.radians(von + (bis - von) * i / ringe))) for i in range(ringe + 1)]
        with self.an(mitte, skala=(rx, ry, rz)): self.drehkoerper(prof, farbe, seiten=seiten, glatt=70, **k)

    def schlauch(self, pfad, r, farbe, seiten=6, zu=False, kappen=True, r2=None):
        """Rohr entlang eines Linienzugs (Reling, Seil, Kabel, Griff). zu=True schliesst den Ring."""
        P = [Vector(p) for p in pfad]; n = len(P); p, f = [], []; quer = None
        for i in range(n):
            d = (P[(i + 1) % n] - P[i - 1]) if zu or 0 < i < n - 1 else (P[1] - P[0] if i == 0 else P[-1] - P[-2])
            d.normalize()
            if quer is None: quer = d.cross(Vector((0, 1, 0)) if abs(d.y) < .9 else Vector((1, 0, 0)))
            quer = (quer - d * quer.dot(d)).normalized(); hoch = d.cross(quer)
            R = r if r2 is None else r + (r2 - r) * i / (n - 1)
            p += [P[i] + quer * R * math.cos(2 * math.pi * (j + .5) / seiten) + hoch * R * math.sin(2 * math.pi * (j + .5) / seiten) for j in range(seiten)]
        for i in range(n if zu else n - 1):
            a, b = i * seiten, ((i + 1) % n) * seiten
            f += [(a + j, a + (j + 1) % seiten, b + (j + 1) % seiten, b + j) for j in range(seiten)]
        if kappen and not zu: f += [tuple(range(seiten)), tuple(range((n - 1) * seiten, n * seiten))]
        self.netz(p, f, farbe, glatt=75)

    def rohr(self, a, b, r, farbe, seiten=6, **k): self.schlauch([a, b], r, farbe, seiten, **k)

    def ring(self, mitte, R, r, farbe, n=20, seiten=6, achse='z'):
        """Torus. achse = Richtung der Ringachse."""
        q = {'z': lambda a, b: (a, b, 0), 'y': lambda a, b: (a, 0, b), 'x': lambda a, b: (0, a, b)}[achse]
        self.schlauch([Vector(mitte) + Vector(q(a, b)) for a, b in kreis(R, n)], r, farbe, seiten, zu=True)

    def loft(self, ringe, farbe, zu=True, deckel=True, indizes=None, **k):
        """Querschnitte gleicher Punktzahl verbinden. indizes(i, j) -> Farbindex fuer Feld zwischen Ring i/i+1, Punkt j/j+1."""
        n = len(ringe[0]); p = [q for r in ringe for q in r]; f, ix = [], []
        for i in range(len(ringe) - 1):
            for j in range(n if zu else n - 1):
                f.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j)); ix.append(indizes(i, j) if indizes else 0)
        if deckel and zu: f += [tuple(range(n)), tuple(range((len(ringe) - 1) * n, len(ringe) * n))]; ix += [0, 0]
        self.netz(p, f, farbe, indizes=ix, **k)

    def flaeche(self, punkte, farbe, dicke=0):
        """Ebenes Vieleck, einseitig gebaut (Material ist doppelseitig)."""
        self.netz(punkte, [tuple(range(len(punkte)))], farbe, geschlossen=False)

    def tafel(self, mitte, b, h, farbe, tiefe=.01, r=0, fase=0, n=3):
        """Aufgesetzte Platte/Etikett/Scheibe in der XY-Ebene, ragt von mitte um tiefe nach +Z."""
        x, y, z = mitte
        u = rundrechteck(b, h, r, n, (x, y)) if r else [(x + b / 2, y + h / 2), (x - b / 2, y + h / 2), (x - b / 2, y - h / 2), (x + b / 2, y - h / 2)]
        self.prisma(u, z, z + tiefe, farbe, fase=fase)

    def text(self, wort, hoehe, farbe, abbildung=None, schrift=None, weite=1.0):
        """Schrift als flache Flaechen, zentriert um x=0, Grundlinie y=0. abbildung(x, y) -> (x, y, z) legt sie auf Kruemmungen."""
        c = bpy.data.curves.new('t', 'FONT'); c.body = wort; c.align_x = 'CENTER'; c.size = hoehe * 1.4; c.resolution_u = 2; c.space_character = weite
        if schrift: c.font = bpy.data.fonts.load(schrift, check_existing=True)
        o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o)
        bpy.context.view_layer.update()
        me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        q = abbildung or (lambda x, y: (x, y, 0))
        p = [q(v.co.x, v.co.y) for v in me.vertices]; f = [tuple(x.vertices) for x in me.polygons]
        bpy.data.objects.remove(o); self.netz(p, f, farbe, geschlossen=False)

    # ---- Auswertung ----
    def grenzen(self, versatz=Vector((0, 0, 0))):
        l = [np.array([q + versatz for q in t[0]]) for t in self.teile if t[0]]
        for k in self.kinder:
            g = k.grenzen(versatz + k.ursprung)
            if g is not None: l.append(np.array(g))
        if not l: return None
        a = np.concatenate(l); return a.min(0), a.max(0)

    def _skaliere(self, s, d):
        inv = Vector((1 / s[0], 1 / s[1], 1 / s[2]))
        for i, (p, polys) in enumerate(self.teile):
            self.teile[i] = ([Vector((q[0] * s[0] + d[0], q[1] * s[1] + d[1], q[2] * s[2] + d[2])) for q in p],
                             [(ix, [Vector((n[0] * inv[0], n[1] * inv[1], n[2] * inv[2])).normalized() for n in ns], f) for ix, ns, f in polys])
        for k in self.kinder:
            k.ursprung = Vector([k.ursprung[a] * s[a] + d[a] for a in range(3)]); k._skaliere(s, (0, 0, 0))

    def passend(self, b=None, h=None, t=None, haengend=False):
        """Auf exakte Aussenmasse skalieren und Ursprung unten (haengend: oben) mittig setzen."""
        lo, hi = self.grenzen(); g = hi - lo; s = [z / g[i] if z else 1 for i, z in enumerate((b, h, t))]
        if max(s) > 1.08 or min(s) < .92: print(f'  ! {self.name}: Skalierung {[round(float(x), 3) for x in s]}')
        m = (lo + hi) / 2; y = hi[1] if haengend else lo[1]
        self._skaliere(s, (-m[0] * s[0], -y * s[1], -m[2] * s[2])); return self

    def dreiecke(self): return sum(len(ix) - 2 for t in self.teile for ix, _, _ in t[1]) + sum(k.dreiecke() for k in self.kinder)

    def _puffer(self):
        index, ecken, idx = {}, [], []
        for p, polys in self.teile:
            for ix, ns, farbe in polys:
                c = tuple(int(round(max(0, min(1, x)) * 255)) for x in farbe[:3]) + (int(round((farbe[3] if len(farbe) > 3 else 1) * 255)),)
                dr = [(0, 1, 2)] if len(ix) == 3 else tessellate_polygon([[p[i] for i in ix]])
                fn = Vector()
                for a in range(len(ix)): fn += p[ix[a]].cross(p[ix[(a + 1) % len(ix)]])
                for d in dr:
                    a, b, e = (p[ix[i]] for i in d)
                    if (b - a).cross(e - a).length < 1e-12: continue
                    if (b - a).cross(e - a).dot(fn) < 0: d = (d[0], d[2], d[1])
                    for i in d:
                        q, n = p[ix[i]], ns[i]
                        s = (round(q[0], 5), round(q[1], 5), round(q[2], 5), *(int(round(x * 127)) for x in n), c)
                        if s not in index: index[s] = len(ecken); ecken.append(s)
                        idx.append(index[s])
        return ecken, idx


def speichern(datei, modelle):
    """Schreibt src/modelle/<datei>.glb: Position float32, Normale int8, Farbe uint8 (20 Byte je Ecke), ohne Materialien."""
    puffer, sichten, zugriffe, netze, knoten = bytearray(), [], [], [], []

    def sicht(roh, ziel, schritt=None):
        while len(puffer) % 4: puffer.append(0)
        sichten.append({'buffer': 0, 'byteOffset': len(puffer), 'byteLength': len(roh), 'target': ziel, **({'byteStride': schritt} if schritt else {})}); puffer.extend(roh)
        return len(sichten) - 1

    def baue(m, oben):
        k = {'name': m.name}; nr = len(knoten); knoten.append(k)
        if not oben: k['translation'] = [round(float(x), 5) for x in m.ursprung]
        e, ix = m._puffer()
        if e:
            v = sicht(b''.join(struct.pack('<3f4b4B', *q[:6], 0, *q[6]) for q in e), 34962, 20); n = len(e); a = len(zugriffe)
            P = np.array([q[:3] for q in e], dtype=np.float32)
            zugriffe.append({'bufferView': v, 'componentType': 5126, 'count': n, 'type': 'VEC3', 'min': P.min(0).tolist(), 'max': P.max(0).tolist()})
            zugriffe.append({'bufferView': v, 'byteOffset': 12, 'componentType': 5120, 'normalized': True, 'count': n, 'type': 'VEC3'})
            zugriffe.append({'bufferView': v, 'byteOffset': 16, 'componentType': 5121, 'normalized': True, 'count': n, 'type': 'VEC4'})
            gross = n > 65535
            zugriffe.append({'bufferView': sicht(np.array(ix, dtype='<u4' if gross else '<u2').tobytes(), 34963), 'componentType': 5125 if gross else 5123, 'count': len(ix), 'type': 'SCALAR'})
            netze.append({'primitives': [{'attributes': {'POSITION': a, 'NORMAL': a + 1, 'COLOR_0': a + 2}, 'indices': a + 3}]}); k['mesh'] = len(netze) - 1
        if m.kinder: k['children'] = [baue(c, False) for c in m.kinder]
        return nr

    namen = []
    def sammeln(m): namen.append(m.name); [sammeln(c) for c in m.kinder]
    for m in modelle: sammeln(m)
    doppelt = {n for n in namen if namen.count(n) > 1}
    if doppelt: raise ValueError(f'Knotennamen doppelt: {doppelt}')
    wurzeln = [baue(m, True) for m in modelle]
    while len(puffer) % 4: puffer.append(0)
    j = json.dumps({'asset': {'version': '2.0', 'generator': 'butter-ohne-land'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'],
                    'scene': 0, 'scenes': [{'nodes': wurzeln}], 'nodes': knoten, 'meshes': netze, 'accessors': zugriffe, 'bufferViews': sichten, 'buffers': [{'byteLength': len(puffer)}]}, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4); pfad = os.path.join(MODELLE, datei + '.glb')
    with open(pfad + '.neu', 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(puffer)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(puffer), b'BIN\0') + puffer)
    os.replace(pfad + '.neu', pfad)
    for m in modelle:
        lo, hi = m.grenzen(); g = hi - lo
        print(f'  {m.name:18s} {g[0]:7.3f} x {g[1]:7.3f} x {g[2]:7.3f}  y0={lo[1]:.3f}  {m.dreiecke():6d} Dreiecke  Knoten: {[k.name for k in m.kinder]}')
    print(f'{datei}.glb  {os.path.getsize(pfad) / 1024:.0f} KB')

"""waren.glb: alles, was ueber den Tresen geht. Erfundene Verpackungen; Gelb nur an der Butter."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helfer import *

D = .0009   # Druckschicht: so weit steht ein Etikett vor


def stern(n, R, r, mitte=(0, 0), start=90):
    return [(mitte[0] + (R if i % 2 == 0 else r) * math.cos(math.radians(start) + math.pi * i / n), mitte[1] + (R if i % 2 == 0 else r) * math.sin(math.radians(start) + math.pi * i / n)) for i in range(2 * n)]


def linse(l, b, n=6):
    """Blatt/Bohnenform entlang X."""
    o = [(-l / 2 + l * i / n, b / 2 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    return o + [(x, -y) for x, y in reversed(o[1:-1])]


def bogenband(m, prof, von, bis, farbe, n=8, ab=D):
    """Etikett auf einem Drehkoerper: prof = [(r, y)], Winkel in Grad, 0 = vorn. Steht um ab vor."""
    ringe = [[((r + ab) * math.sin(math.radians(von + (bis - von) * i / n)), y, (r + ab) * math.cos(math.radians(von + (bis - von) * i / n))) for i in range(n + 1)] for r, y in prof]
    m.loft(ringe, farbe, zu=False, geschlossen=False)


def auf_rund(m, umriss, r, y0, farbe, ab=2 * D):
    """Kleines Motiv auf einer Zylinderflaeche."""
    bm = bmesh.new(); bm.faces.new([bm.verts.new((x, y, 0)) for x, y in umriss]); xs = [x for x, _ in umriss]; schritt = r * .22
    for i in range(math.ceil(min(xs) / schritt), math.floor(max(xs) / schritt) + 1):                       # in Streifen schneiden, sonst versinkt die Mitte
        bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=(i * schritt, 0, 0), plane_no=(1, 0, 0))
    for v in bm.verts: v.co = ((r + ab) * math.sin(v.co.x / r), y0 + v.co.y, (r + ab) * math.cos(v.co.x / r))
    m._fertig(bm, [farbe], geschlossen=False)


def umschlag(m, mitte, b, h, farbe, dreh):
    """Falz wie bei Butterpapier: zwei Laschen von den Seiten, eine von oben, eine von unten."""
    with m.an(mitte, dreh):
        t = min(b, h) * .5
        for s in (-1, 1):
            m.prisma([(s * b / 2, -h / 2), (s * b / 2, h / 2), (s * (b / 2 - t), 0)], 0, .0012, farbe, fase=.0004)
        m.prisma([(-b / 2 + .001, h / 2), (b / 2 - .001, h / 2), (b / 2 - t * 1.05, -h * .06), (-b / 2 + t * 1.05, -h * .06)], 0, .0028, farbe, fase=.0011)


# ---------------------------------------------------------------- Butter: vier Pakete im Papierband
def butter():
    m = Modell('butter'); b, h, t = .1085, .0585, .156
    for i, (x, y) in enumerate([(-1, 0), (1, 0), (-1, 1), (1, 1)]):
        with m.an((x * .0548, y * .0598, 0), (0, [.6, -.8, -1.2, .9][i], 0)):
            m.quader((0, 0, 0), (b, h, t), BUTTER, fase=.005, segmente=1, kante=KANTE_Y)
            umschlag(m, (x * b / 2, h / 2, 0), t - .012, h - .011, BUTTER, (0, x * 90, 0))
            for k in range(3):                                   # Grammteilung: Druckstriche an Oberkante vorn
                m.tafel((x * (.016 + k * .0145), .0115, t / 2), .0022, .013 if k == 1 else .009, PETROL, D)
    H, T, w = .1192, .1585, .078
    band = rundrechteck(T, H, .007, 3, (0, H / 2))
    aussen = [(z, y) for z, y in band]
    def streifen(x0, x1, dicke, farbe):
        s = 1 + dicke
        r = [[(x, H / 2 + (y - H / 2) * (1 + 2 * d / H), z * (1 + 2 * d / T)) for z, y in aussen] for x, d in ((x0, .0002), (x0, dicke), (x1, dicke), (x1, .0002))]
        m.loft(r, farbe, deckel=False, geschlossen=False, glatt=35)
    streifen(-w / 2, w / 2, .0014, PAPIER)
    for x in (-1, 1): streifen(x * .0325 - .0022, x * .0325 + .0022, .0022, PETROL)
    # Siegel: Kleeblatt, oben und vorn
    for ort, dreh in (((0, H + .0014, 0), (-90, 0, 0)), ((0, H / 2, T / 2 + .0014), (0, 0, 0))):
        with m.an(ort, dreh):
            m.prisma(kreis(.0235, 22), 0, .0012, PETROL)
            for a in (90, 210, 330):
                q = (.0085 * math.cos(math.radians(a)), .0085 * math.sin(math.radians(a)) + .002)
                m.prisma(kreis(.0074, 10, q), .0012, .002, PAPIER)
            m.prisma([(-.0012, .001), (.0012, .001), (.0032, -.0175), (.0006, -.0175)], .0012, .002, PAPIER)
    return m.passend(.22, .12, .16)


# ---------------------------------------------------------------- Kaese: Viertellaib, rotes Wachs, echte Loecher
def kaese():
    m = Modell('kaese'); R, H, w = .2, .13, .0075; n = 14
    def viertel(r0, y0, y1, f, wulst):
        prof = [(r0 - wulst, y0), (r0, y0 + wulst), (r0, y1 - wulst), (r0 - wulst, y1)]
        ringe = []
        for i in range(n + 1):
            a = math.radians(90 * i / n); ringe.append([(0.1, y0, .1)] + [(.1 - r * math.cos(a), y, .1 - r * math.sin(a)) for r, y in prof] + [(.1, y1, .1)])
        return ringe
    def objekt(ringe, deckel=True):
        bm = bmesh.new(); k = len(ringe[0]); V = [[bm.verts.new(p) for p in r] for r in ringe]
        ax0 = V[0][0]; ax1 = V[0][-1]
        for r in V[1:]: bm.verts.remove(r[0]); bm.verts.remove(r[-1]); r[0], r[-1] = ax0, ax1
        for i in range(n):
            for j in range(k - 1):
                q = [V[i][j], V[i][j + 1], V[i + 1][j + 1], V[i + 1][j]]; q = list(dict.fromkeys(q)); bm.faces.new(q)
        if deckel: bm.faces.new(V[0]); bm.faces.new(V[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
    # Wachs als Schale: an den Schnittflaechen einen Hauch zurueck
    aussen = objekt(viertel(R, 0, H, ROT, .012), False); m._fertig(aussen, [ROT], glatt=40, geschlossen=False)
    # Teig: steht an den beiden Schnittflaechen 1.5 mm vor
    innen = objekt([[(x + .0015 if j in (0, 5) or i == n else x + .0015, y, z + .0015) for j, (x, y, z) in enumerate(r)] for i, r in enumerate(viertel(R - w, w, H - w, PAPIER, .009))])
    def zu_objekt(bm, name):
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
    a = zu_objekt(innen, 'teig'); loch = bmesh.new()
    L = [(-.045, .083, .1015, .017), (.018, .045, .1015, .021), (.066, .095, .1015, .0125), (-.012, .1, .1015, .008), (-.066, .036, .1015, .0115), (.058, .03, .1015, .007), (-.02, .05, .1015, .0065),
         (.1015, .088, .05, .015), (.1015, .042, .012, .02), (.1015, .094, -.03, .0105), (.1015, .035, -.058, .013), (.1015, .06, .068, .009), (.1015, .07, -.005, .006)]
    for x, y, z, r in L: bmesh.ops.create_icosphere(loch, subdivisions=2, radius=r, matrix=Matrix.Translation((x + (.35 * r if x > .1 else 0), y, z + (.35 * r if x < .1 else 0))))
    for f in loch.faces: f.material_index = 1
    b = zu_objekt(loch, 'loch')
    for o in (a, b):
        for _ in range(2): o.data.materials.append(bpy.data.materials.get('m%d' % _) or bpy.data.materials.new('m%d' % _))
    mod = a.modifiers.new('b', 'BOOLEAN'); mod.object = b; mod.operation = 'DIFFERENCE'; mod.solver = 'EXACT'
    bpy.context.view_layer.update()
    bm = bmesh.new(); bm.from_mesh(a.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh())
    m._fertig(bm, [PAPIER, (.3, 0, 0)], glatt=45, geschlossen=False)
    bpy.data.objects.remove(a); bpy.data.objects.remove(b)
    # Etikett oben auf dem Wachs: Viertelscheibe mit Strahlen
    e = [(.1 - .004, H, .1 - .004)]
    for r0, r1, f, d in ((.03, .155, PAPIER, D), (.042, .05, PETROL, 2 * D), (.138, .146, PETROL, 2 * D)):
        ringe = [[(.1 - r * math.cos(math.radians(6 + 78 * i / 12)), H + d, .1 - r * math.sin(math.radians(6 + 78 * i / 12))) for i in range(13)] for r in (r0, r1)]
        m.loft(ringe, f, zu=False, geschlossen=False)
    for k in range(6):
        a0, a1 = 12 + k * 12.2, 12 + k * 12.2 + 5
        m.flaeche([(.1 - r * math.cos(math.radians(a)), H + 2 * D, .1 - r * math.sin(math.radians(a))) for r, a in ((.06, a0 + 1.5), (.128, a0), (.128, a1), (.06, a1 - 1.5))], ROT)
    return m.passend(.20, .13, .20)


# ---------------------------------------------------------------- Fleisch: Rollschinken im Garn, schraeg angeschnitten
def fleisch():
    m = Modell('fleisch'); n = 20; ry, rz = .048, .068
    xs = [(-.118, .0), (-.114, .42), (-.103, .7), (-.085, .88), (-.06, .97), (-.03, 1), (.0, .985), (.03, 1), (.06, .985)]
    schnitt = lambda z: .092 - z * .42                                    # Schnittflaeche dreht sich zum Betrachter
    ringe = []
    for x, s in xs[1:]:
        ringe.append([(x, .05 + ry * s * math.sin(2 * math.pi * j / n) * (1 if math.sin(2 * math.pi * j / n) > 0 else .96), rz * s * math.cos(2 * math.pi * j / n)) for j in range(n)])
    ringe.append([(schnitt(rz * math.cos(2 * math.pi * j / n)), .05 + ry * math.sin(2 * math.pi * j / n), rz * math.cos(2 * math.pi * j / n)) for j in range(n)])
    haut = (.3, 0, 1); m.loft(ringe, haut, glatt=60)
    def scheibe(f, d, farbe, dy=0, verform=None):
        u = []
        for j in range(n + 4):
            a = 2 * math.pi * j / (n + 4); k = f * (verform(a) if verform else 1); z, y = rz * k * math.cos(a), ry * k * math.sin(a)
            u.append((schnitt(z) + d, .05 + y + dy, z))
        m.flaeche(u, farbe)
    scheibe(.985, .0008, PAPIER)                                           # Fettrand
    scheibe(.78, .0016, (0, 0, .5), -.001, lambda a: 1 + .05 * math.sin(3 * a + 1))
    for cz, cy, l, w in ((.012, .012, .05, 25), (-.018, -.008, .042, -18), (.02, -.016, .026, 8)):   # Maserung
        c, s = math.cos(math.radians(w)), math.sin(math.radians(w))
        m.flaeche([(schnitt(cz + x * c - y * s) + .0024, .05 + cy + x * s + y * c, cz + x * c - y * s) for x, y in linse(l, .009)], PAPIER)
    # Garn
    for x in (-.088, -.056, -.024, .008, .04):
        s = 1.012 if x > -.06 else (.985 if x > -.08 else .89)
        m.schlauch([(x + .002 * math.sin(a * 2), .05 + (ry * s + .0012) * math.sin(a), (rz * s + .0012) * math.cos(a)) for a in [2 * math.pi * j / 18 for j in range(18)]], .0021, PAPIER, 4, zu=True)
    for a in (55, 125):
        m.schlauch([(x, .05 + (ry * s + .002) * math.sin(math.radians(a)), (rz * s + .002) * math.cos(math.radians(a))) for x, s in xs[1:]], .0019, PAPIER, 4)
    # Anhaenger
    with m.an((-.03, .083, .0555), (-32, 4, 9)):
        m.prisma([(-.019, -.016), (.019, -.016), (.019, .009), (.012, .016), (-.012, .016), (-.019, .009)], 0, .0016, PAPIER)
        for y, l in ((-.001, .027), (-.0065, .027), (-.0115, .017)): m.tafel((0, y, .0016), l, .0022, PETROL, .0007)
        m.prisma(kreis(.0028, 8, (0, .0105)), .0016, .0024, PETROL)
    return m.passend(.24, .10, .14)


# ---------------------------------------------------------------- Kaffee: Vakuumpaket mit gefaltetem Kopf
def kaffee(name, b, h, t):
    m = Modell(name); k = h * .78; f = b * .05
    m.quader((0, 0, 0), (b, k, t), PETROL, fase=f * .8, kante=KANTE_P)
    # Giebelfalz: laeuft nach oben auf eine schmale Kante zu
    m.quader((0, k - f * 1.2, 0), (b - f * 1.1, h * .15, t - f * 1.1), PETROL, oben=(b - f * 1.1, t * .2), fase=f * .4, kante=KANTE_P)
    m.quader((0, h * .885, 0), (b * .985, h * .115, t * .2), ROT, fase=f * .3, segmente=2)
    for s in (-1, 1): m.quader((s * b * .47, h * .905, 0), (b * .065, h * .075, t * .25), PETROL, fase=f * .2, kante=KANTE_P)     # Blechklammer
    for s in (-1, 1):
        with m.an((s * b * .5, k * .5, 0), (0, s * 90, 0)):
            m.prisma([(-t * .36, k * .44), (t * .36, k * .44), (0, k * .2)], 0, D * 1.5, PETROL, fase=.0004)
            m.tafel((0, -k * .1, 0), t * .55, k * .022, PAPIER, D); m.tafel((0, -k * .16, 0), t * .55, k * .022, PAPIER, D)
    z = t / 2
    m.tafel((0, k * .1, z), b * .9, k * .075, ROT, D); m.tafel((0, k * .17, z), b * .9, k * .018, PAPIER, D)
    m.prisma([(b * .37 * x, k * .57 + b * .43 * y) for x, y in kreis(1, 32)], z, z + D, PAPIER)
    m.prisma([(b * .325 * x, k * .57 + b * .385 * y) for x, y in kreis(1, 32)], z + D, z + 2 * D, ROT)
    m.prisma([(b * .305 * x, k * .57 + b * .365 * y) for x, y in kreis(1, 32)], z + 2 * D, z + 3 * D, PAPIER)
    for dx, dy, w, s in ((-.085, .06, 62, 1), (.095, -.015, 118, .92), (-.05, -.155, 28, .74)):                    # drei Bohnen
        with m.an((dx * b, k * .57 + dy * b, z + 3 * D), (0, 0, w)):
            m.kugel((0, 0, 0), (b * .125 * s, b * .082 * s, b * .03 * s), BRAUN, seiten=12, ringe=6) if name == 'kaffee' else m.prisma([(b * .125 * s * x, b * .082 * s * y) for x, y in kreis(1, 14)], 0, D, BRAUN)
            q = b * .03 * s if name == 'kaffee' else D
            m.schlauch([(b * .1 * s * u, b * .016 * s * math.sin(u * 3), q * math.sqrt(max(0, 1 - (u * .8) ** 2)) + .0002) for u in (-1, -.6, -.2, .2, .6, 1)], b * .008, PAPIER, 4)
    # Rueckseite: Streifen
    for i in range(4): m.tafel((0, k * (.3 + .13 * i), -z - D), b * .62, k * .03, PAPIER, D)
    return m.passend(b, h, t)


# ---------------------------------------------------------------- Tee: Blechdose mit Stuelpdeckel
def tee(name, b, h, t):
    m = Modell(name); r = b * .14; e = b / .12
    koerper = lambda s, y0, y1, f, fase: m.prisma(rundrechteck(b * s, t * 1.0 * s if s == 1 else t - b * (1 - s), r, 4), y0, y1, f, fase=fase, achse='y', kante=KANTE_P if f == PETROL else (0, 0, .5))
    koerper(.95, 0, h * .8, ROT, .002 * e)
    koerper(1, h * .7, h * .93, PETROL, .004 * e)
    koerper(.72, h * .9, h * .975, PETROL, .003 * e)
    koerper(1, 0, h * .045, PETROL, .0015 * e)
    m.prisma(rundrechteck(b * .97, t - b * .03 + .0022, r, 4), h * .665, h * .69, PAPIER, achse='y')
    m.kugel((0, h * .975, 0), (b * .085, h * .03, b * .085), ROT, 12, 4)
    z = (t - b * .05) / 2
    m.prisma([(0, h * .63), (b * .3, h * .355), (0, h * .08), (-b * .3, h * .355)], z, z + D, PAPIER)
    m.prisma([(0, h * .585), (b * .25, h * .355), (0, h * .125), (-b * .25, h * .355)], z + D, z + 2 * D, PETROL)
    for w, l, dx, dy in ((90, .30, 0, .065), (28, .21, .085, -.03), (152, .21, -.085, -.03)):                       # zwei Blaetter und die Knospe
        with m.an((dx * b, h * .345 + dy * b, z + 2 * D), (0, 0, w)):
            m.prisma([(b * x, b * y) for x, y in linse(l, .1, 8)], 0, D, PAPIER); m.tafel((0, 0, D), b * l * .72, b * .008, PETROL, D * .7)
    m.tafel((0, h * .345 - b * .11, z + 2 * D), b * .014, b * .13, PAPIER, D)
    for s in (-1, 1):                                                                                             # Seiten: Fischgraet
        with m.an((s * b * .475, 0, 0), (0, s * 90, 0)):
            for i in range(4):
                y = h * (.14 + .125 * i); w = t * .26
                for q in (-1, 1): m.prisma([(0, y), (q * w, y + h * .06), (q * w, y + h * .1), (0, y + h * .04)], 0, D, PAPIER)
    return m.passend(b, h, t)


# ---------------------------------------------------------------- Zigaretten
def schachtel(m, offen=False):
    """eine Schachtel .056 x .088 x .023, steht"""
    b, h, t = .056, .088, .023; k = .062
    m.quader((0, 0, 0), (b, k, t), PAPIER, fase=.0012); z = t / 2
    m.prisma([(-b / 2 + .001, .014), (b / 2 - .001, .034), (b / 2 - .001, .0555), (-b / 2 + .001, .0355)], z, z + D, PETROL)
    m.prisma([(-b / 2 + .001, .0085), (b / 2 - .001, .0285), (b / 2 - .001, .0315), (-b / 2 + .001, .0115)], z, z + D, ROT)
    m.prisma(kreis(.0125, 24, (0, .035)), z + D, z + 2 * D, PAPIER); m.prisma(stern(8, .0105, .0058, (0, .035)), z + 2 * D, z + 3 * D, ROT)
    if offen:
        m.quader((0, k - .002, .001), (b - .003, .009, t - .004), PAPIER, fase=.0006)
        for i in range(5):
            y = [.080, .080, .091, .080, .0845][i]
            for zz in (-.0045, .0045):
                q = y if zz < 0 or i in (0, 1, 3) else y - .003
                m.zylinder((-.0205 + i * .01025, .062, zz), .0042, q - .062, PAPIER if zz > 0 else PAPIER, seiten=10, deckel=(.25, 0, 0))
        with m.an((0, k, -t / 2), (-118, 0, 0)):
            m.quader((0, 0, t / 2), (b, h - k, t), PETROL, fase=.0012, kante=KANTE_P, seiten={'unten': PAPIER})
    else:
        m.quader((0, k + .0006, 0), (b, h - k - .0006, t), PETROL, fase=.0012, kante=KANTE_P)
        m.quader((0, k - .0002, 0), (b + .0012, .0022, t + .0012), ROT)


def zigaretten():
    m = Modell('zigaretten'); b, h, t = .2975, .0885, .0885
    m.quader((0, 0, 0), (b, h, t), PAPIER, fase=.002)
    z = t / 2
    m.tafel((0, h * .885, z), b - .006, h * .17, PETROL, D)
    m.tafel((0, h * .765, z), b - .006, .003, ROT, D)
    m.tafel((0, h * .05, z), b - .006, .003, ROT, D)
    for i in range(5):                                                     # fuenf Schachtelbilder
        x = (i - 2) * .0585
        m.prisma([(x - .0285, .0125), (x + .0285, .0325), (x + .0285, .0545), (x - .0285, .0345)], z, z + D, PETROL)
        m.prisma(kreis(.0128, 22, (x, .0335)), z + D, z + 2 * D, PAPIER); m.prisma(stern(8, .0108, .006, (x, .0335)), z + 2 * D, z + 3 * D, ROT)
    with m.an((0, h, 0), (-90, 0, 0)):                                      # Oberseite
        m.tafel((0, 0, 0), b - .006, .05, PETROL, D); m.tafel((0, .0325, 0), b - .006, .003, ROT, D); m.tafel((0, -.0325, 0), b - .006, .003, ROT, D)
        m.prisma(kreis(.0195, 28), D, 2 * D, PAPIER); m.prisma(stern(8, .017, .0095), 2 * D, 3 * D, ROT)
        for s in (-1, 1):
            for i in range(4): m.prisma([(s * (.034 + i * .024), -.012), (s * (.040 + i * .024), -.012), (s * (.052 + i * .024), .012), (s * (.046 + i * .024), .012)], D, 2 * D, PAPIER)
    for s in (-1, 1):                                                       # Stirnseiten: gefaltete Laschen
        with m.an((s * b / 2, h / 2, 0), (0, s * 90, 0)):
            m.prisma([(-t / 2 + .003, h / 2 - .003), (t / 2 - .003, h / 2 - .003), (t / 2 - .012, -.004), (-t / 2 + .012, -.004)], 0, .0022, PETROL, fase=.0008)
            m.prisma([(-t / 2 + .003, -h / 2 + .003), (t / 2 - .003, -h / 2 + .003), (t / 2 - .012, .002), (-t / 2 + .012, .002)], 0, .0011, PAPIER, fase=.0005)
            m.prisma(kreis(.011, 20, (0, .019)), .0022, .0022 + D, PAPIER)
    return m.passend(.30, .09, .09)


def zigaretten_klein():
    m = Modell('zigaretten_klein')
    with m.an((-.018, 0, -.006), (0, 7, 0)): schachtel(m, True)
    with m.an((.046, .0115, .012), (-90, -24, 0)): 
        with m.an((0, -.044, 0)): schachtel(m)
    lo, hi = m.grenzen(); g = hi - lo; return m.passend(g[0], g[1], g[2])


# ---------------------------------------------------------------- Flaschen
def schnaps():
    m = Modell('schnaps'); R = .0498
    m.drehkoerper([(R - .004, 0), (R, .004), (R, .2), (R * .985, .212), (R * .9, .226), (R * .68, .24), (R * .42, .251), (.0175, .262), (.0165, .274)], PAPIER, seiten=28)
    m.drehkoerper([(.0165, .274), (.0195, .275), (.0195, .280), (.0165, .281)], PAPIER, seiten=20)
    m.drehkoerper([(.0182, .281), (.0182, .317), (.0168, .32), (0, .32)], ROT, seiten=20)
    for i in range(20):                                                     # Riffelung der Kappe
        a = 2 * math.pi * i / 20; m.rohr((.0182 * math.sin(a), .284, .0182 * math.cos(a)), (.0182 * math.sin(a), .314, .0182 * math.cos(a)), .0011, ROT, 3)
    bogenband(m, [(R, .045), (R, .165)], -98, 98, PETROL, 22)
    for y0, y1 in ((.050, .0525), (.1575, .16)): bogenband(m, [(R, y0), (R, y1)], -94, 94, PAPIER, 22, 2 * D)
    # Motiv: Boje auf drei Wellen
    auf_rund(m, [(x, y) for x, y in kreis(.0325, 32)], R, .106, PAPIER)
    for i, y in enumerate((-.021, -.0145, -.008)):
        br = .029 - (2 - i) * .0045; k = 14
        o = [(-br + 2 * br * j / k, y + .0016 * math.sin(j * math.pi / 1.75) + .0011) for j in range(k + 1)]
        for j in range(k): auf_rund(m, [o[j], (o[j][0], o[j][1] - .0024), (o[j + 1][0], o[j + 1][1] - .0024), o[j + 1]], R, .106, PETROL, 3 * D)
    auf_rund(m, [(-.011, -.004), (.011, -.004), (.0045, .017), (-.0045, .017)], R, .106, ROT, 3 * D)
    auf_rund(m, kreis(.0052, 14, (0, .0215)), R, .106, ROT, 3 * D)
    auf_rund(m, [(-.0088, .003), (.0088, .003), (.0072, .0085), (-.0072, .0085)], R, .106, PAPIER, 4 * D)
    bogenband(m, [(R, .010), (R, .020)], -180, 180, (.28, 0, 0), 28, .0004)    # Glasboden
    bogenband(m, [(.0177, .2625), (.0169, .2735)], -180, 180, PETROL, 20, .0006)                         # Halsschlaufe
    return m.passend(.10, .32, .10)


def glanz(m, prof, a0, a1, farbe=PAPIER):
    bogenband(m, prof, a0, a1, farbe, 2, .0007)


def wein():
    m = Modell('wein'); R = .0448
    prof = [(R - .004, 0), (R, .004), (R, .135), (R * .985, .155), (R * .93, .175), (R * .83, .197), (R * .69, .22), (R * .54, .243), (R * .42, .263), (.0163, .28), (.0152, .3)]
    glas = (1, 0, 0); m.drehkoerper(prof, glas, seiten=28)
    m.drehkoerper([(.0162, .268), (.0168, .27), (.0158, .3), (.0156, .32), (.0176, .321), (.0176, .334), (.0163, .34), (0, .34)], ROT, seiten=20)
    bogenband(m, [(.0157, .3), (.0156, .303)], -180, 180, PAPIER, 20, .0012)
    bogenband(m, [(R, .028), (R, .125)], -82, 82, PAPIER, 18)
    for y0, y1, f in ((.032, .034, PETROL), (.119, .121, PETROL), (.0385, .0465, ROT)): bogenband(m, [(R, y0), (R, y1)], -78, 78, f, 18, 2 * D)
    # Weinberg: Sonne als Kreis (rot), zwei Huegel mit Zeilen
    auf_rund(m, kreis(.0125, 24, (.012, .023)), R, .076, ROT)
    huegel = lambda x: -.004 + .013 * math.cos((x + .012) * 48)
    k = 16; xs = [-.044 + .088 * j / k for j in range(k + 1)]
    for a, b in zip(xs, xs[1:]): auf_rund(m, [(a, -.026), (b, -.026), (b, huegel(b)), (a, huegel(a))], R, .076, PETROL, 3 * D)
    for i in range(6):
        x = -.036 + i * .0135; auf_rund(m, [(x, -.0245), (x + .0025, -.0245), (x * .72 - .0018 + .0012, huegel(x * .72) - .003), (x * .72 - .0018, huegel(x * .72) - .003)], R, .076, PAPIER, 4 * D)
    bogenband(m, [(R * .93, .175), (R * .83, .197)], -30, 30, PAPIER, 8)                                   # Halsetikett
    glanz(m, prof[3:6], -26, -17); glanz(m, prof[6:9], -32, -20); glanz(m, [(R, .130), (R, .135), prof[3]], -26, -17); glanz(m, [(R, .008), (R, .023)], -26, -17); glanz(m, [(R, .130), *prof[2:5]], -12, -9.5)
    return m.passend(.09, .34, .09)


def schnaps_klein():
    """Flachmann-Flaeschchen"""
    m = Modell('schnaps_klein'); b, t = .072, .03
    def ring(s, y, q=1): return [(x * s, y, z * q) for x, z in rundrechteck(b, t, .0145, 5)]
    m.loft([ring(.95, 0, .9), ring(1, .003), ring(1, .078), ring(.95, .088, .97), ring(.72, .0975, .85), ring(.36, .1035, .7)], PAPIER, glatt=50)
    m.zylinder((0, .102, 0), .0105, .008, PAPIER, seiten=18)
    m.zylinder((0, .1085, 0), .0128, .0185, ROT, seiten=18, fase=.0015)
    for i in range(18):
        a = 2 * math.pi * i / 18; m.rohr((.0128 * math.sin(a), .111, .0128 * math.cos(a)), (.0128 * math.sin(a), .1245, .0128 * math.cos(a)), .0008, ROT, 3)
    for s, z in ((1, t / 2), (-1, -t / 2)):
        with m.an((0, 0, z), (0, 0 if s > 0 else 180, 0)):
            m.tafel((0, .044, 0), .046, .056, PETROL, D, r=.002)
            m.tafel((0, .0195, D), .041, .0014, PAPIER, D); m.tafel((0, .0685, D), .041, .0014, PAPIER, D)
            m.prisma(kreis(.0175, 26, (0, .044)), D, 2 * D, PAPIER)
            m.prisma([(-.0072, .036), (.0072, .036), (.003, .053), (-.003, .053)], 2 * D, 3 * D, ROT); m.prisma(kreis(.0032, 12, (0, .0555)), 2 * D, 3 * D, ROT)
            for y in (.0335, .037): m.tafel((0, y, 2 * D), .022, .0014, PETROL, D * 1.5)
    return m.passend(.072, .127, .03)


# ---------------------------------------------------------------- Parfuem: geschliffener Flakon
def parfuem():
    m = Modell('parfuem'); b, h, t = .0895, .072, .0595
    m.quader((0, 0, 0), (b, h, t), ROT, fase=.0125, kante=(0, 0, .55))                                                     # breite Schliffkanten
    for s in (1, -1):
        with m.an((0, h / 2, s * t / 2), (0, 0 if s > 0 else 180, 0)):
            m.prisma([(0, .021), (.025, 0), (0, -.021), (-.025, 0)], 0, .0018, PAPIER, fase=.0009)
            m.prisma([(0, .017), (.0205, 0), (0, -.017), (-.0205, 0)], .0018, .0018 + D, ROT)
            for w in (0, 60, 120):
                with m.an((0, 0, .0018 + D), (0, 0, w + 30)): m.prisma([(x, y) for x, y in linse(.022, .0055)], 0, D, PAPIER)
    # Glanzlichter auf den Schliffkanten
    m.netz([(-.030, h - .0058, t / 2 - .0055), (.004, h - .0058, t / 2 - .0055), (.004, h - .0083, t / 2 - .003), (-.030, h - .0083, t / 2 - .003)], [(0, 1, 2, 3)], PAPIER, geschlossen=False)
    m.netz([(-b / 2 + .0058, .056, t / 2 - .0055), (-b / 2 + .0058, .024, t / 2 - .0055), (-b / 2 + .0083, .024, t / 2 - .003), (-b / 2 + .0083, .056, t / 2 - .003)], [(0, 1, 2, 3)], PAPIER, geschlossen=False)
    m.drehkoerper([(.019, h - .001), (.019, h + .004), (.0145, h + .006), (.0145, h + .012), (.017, h + .0125), (.017, h + .0155), (.012, h + .0165)], PAPIER, seiten=20)
    # Stopfen: facettierte Kugel
    m.drehkoerper([(.009, h + .0155), (.0195, h + .0235), (.0225, h + .0325), (.0165, h + .043), (.0075, h + .048), (0, h + .048)], [PETROL, (.55, 0, 0), PETROL, (.55, 0, 0), PETROL], seiten=8, glatt=10)
    return m.passend(.09, .12, .06)


# ---------------------------------------------------------------- Schokolade: Huelle, Silberpapier, angebrochen
def schokolade():
    m = Modell('schokolade'); b, h, t = .18, .03, .09
    # Tafel: Rippen schauen rechts heraus
    m.quader((.04, .003, 0), (.098, .012, t - .009), BRAUN, fase=.0014, kante=KANTE_B)
    for i in range(3):
        for j in range(4):
            if i == 2 and j == 3: continue
            m.quader((.0405 + i * .0195 - .0005, .014, (j - 1.5) * .0198), (.0178, .0085, .0182), BRAUN, oben=(.0128, .0132), fase=.0011, kante=KANTE_B)
    # Silberpapier: gezackter, hochgebogener Rand
    rand = [(-t / 2 + t * i / 14) for i in range(15)]; z1 = [0, .006, .001, .008, .003, .0095, .002, .007, .0005, .008, .003, .0065, .001, .005, 0]
    for y0, y1, s in ((.0245, .0285, 1), (.0015, .0008, -1)):
        r = [[(.012, y0 - .002, z * .97) for z in rand], [(.024, y0, z * .97) for z in rand], [(.0315 + k * (1 if s > 0 else 2.4), y1 + k * (.35 if s > 0 else 0), z * .98) for z, k in zip(rand, z1)]]
        m.loft(r, (.14, 0, 0), zu=False, geschlossen=False, glatt=20)
    # Papierhuelle
    x0, x1 = -b / 2, .017; m.quader(((x0 + x1) / 2, 0, 0), (x1 - x0, h * .93, t), PETROL, fase=.0028, kante=KANTE_P)
    with m.an(((x0 + x1) / 2, h * .93, 0), (-90, 0, 0)):
        L = x1 - x0
        for s in (-1, 1): m.tafel((0, s * (t / 2 - .0085), 0), L - .007, .0022, PAPIER, D)
        m.tafel((-L / 2 + .0145, 0, 0), .0125, t - .024, ROT, D); m.tafel((L / 2 - .0105, 0, 0), .0045, t - .024, ROT, D)
        m.prisma([(x + .006, y) for x, y in kreis(.0245, 30)], 0, D, PAPIER)
        m.prisma([(x + .006, y) for x, y in stern(8, .0215, .0098)], D, 2 * D, ROT); m.prisma([(x + .006, y) for x, y in kreis(.0065, 16)], 2 * D, 3 * D, PAPIER)
    with m.an((x0, h * .465, 0), (0, -90, 0)): m.prisma([(-t / 2 + .005, h * .4), (t / 2 - .005, h * .4), (t / 2 - .018, -h * .12), (-t / 2 + .018, -h * .12)], 0, .0012, PETROL, fase=.0005)
    m.tafel(((x0 + x1) / 2, h * .46, t / 2), x1 - x0 - .009, .006, PAPIER, D)
    return m.passend(.18, .03, .09)


speichern('waren', [butter(), kaese(), fleisch(), kaffee('kaffee', .12, .20, .09), tee('tee', .12, .12, .09), zigaretten(), schnaps(), wein(), parfuem(), schokolade(),
                    zigaretten_klein(), schnaps_klein(), kaffee('kaffee_klein', .075, .12, .055), tee('tee_klein', .075, .072, .055)])

"""schiff.glb: MS Goldbutt, ein erfundenes Baederschiff. Wasserlinie bei y = 1.75 (Modell um -1.75 versenken)."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from schiffsbau import *
SCHRIFT = None
BODEN = (.35, 0, 1)
WL = 1.75


def goldbutt():
    m = Modell('goldbutt')
    ober = lambda s: 4.1 + 1.75 * max(0, (s - .55) / .45) ** 1.9 + .12 * max(0, (.25 - s) / .25) ** 2       # Oberkante mit Schanzkleid
    R = Rumpf(36, 8.8, ober, steven=(.76, 1.0), wasser=WL)
    def hoehen(s): o = ober(s); return [0, .12, .4, .85, 1.35, WL, 2.02, 2.02 + (o - 2.02) * .4, 2.02 + (o - 2.02) * .75, o]
    st = [0, .012, .035, .07, .11, .16, .22, .3, .4, .48, .55, .61, .66, .71, .755, .8, .84, .88, .915, .945, .97, .99, 1]
    schanz = lambda s: .95 * min(1, max(0, (s - .70) / .06)) + .02
    R.bauen(m, st, hoehen, [BODEN] * 5 + [PETROL] + [PAPIER] * 3, PETROL, schanz)
    R.leiste(m, lambda s: ober(s) + .02, .0, 1, .075, PETROL, 40)                                     # Handlauf / Deckskante
    R.leiste(m, lambda s: 2.75, .03, .66, .085, PETROL, 26)                                            # Scheuerleiste
    m.schlauch([R.punkt(0, ober(0) + .02, 1), R.punkt(0, ober(0) + .02, -1)], .075, PETROL, 4)
    # Bugzier: drei schnelle Streifen
    for q in (1, -1):
        for i in range(3):
            y = 4.95 - i * .24; a, b = .965 - .014 * i, .85 + .032 * i
            m.loft([[R.punkt(a + (b - a) * k / 5, y + dy, q, .03) for k in range(6)] for dy in (0, .1)], ROT, zu=False, geschlossen=False)
        # Name
        m.text('GOLDBUTT', .72, PETROL, lambda x, y, q=q: R.bei_x(9.3 + q * x * 1.02, 3.2 + y + .06 * (9.3 + q * x - 7), q, .035), weite=1.12)
        # Anker in der Tasche
        ax, ay, az = R.bei_x(13.55, 3.05, q, .02)
        with m.an((ax, ay, az), (0, q * 0 + (90 - 62 if q > 0 else 180 - 28), 0)):
            m.prisma(rundrechteck(.95, .95, .2), 0, .05, PETROL)
            m.rohr((0, .5, .12), (0, -.32, .12), .055, PAPIER, 5); m.schlauch([(-.33, -.06, .14), (-.2, -.27, .16), (0, -.34, .17), (.2, -.27, .16), (.33, -.06, .14)], .06, PAPIER, 5)
    for wort, gr, y0 in (('GOLDBUTT', .5, 3.3), ('TRAVEMÜNDE', .28, 2.78)): m.text(wort, gr, PETROL, lambda x, y, y0=y0: (R.x(0, y0 + y) - .035, y0 + y, x))
    # Rumpffenster: Reihe Bullaugen, Rahmen im Schiff, Scheiben als Knoten
    for name, q in (('stb', 1), ('bb', -1)):
        f = m.knoten('fenster_rumpf_' + name)
        for i in range(13):
            x = -13.2 + i * 1.45
            if i == 3: continue
            p = R.bei_x(x, 3.33, q, .0); p2 = R.bei_x(x + .3, 3.33, q, .0); w = math.degrees(math.atan2(-(p2[2] - p[2]), .3))
            with f.an(p, (0, w if q > 0 else 180 + w, 0)): f.prisma(kreis(.2, 12), 0, .05, DUNKEL)
            with m.an(p, (0, w if q > 0 else 180 + w, 0)): m.ring((0, 0, .03), .235, .05, PAPIER, 12, 4)
        # Einstiegspforte
        p = R.bei_x(-8.85, 2.05, q, .0)
        with m.an(p, (0, 0 if q > 0 else 180, 0)):
            m.tafel((0, 1.02, 0), 1.15, 1.75, PETROL, .05, r=.12); m.tafel((0, 1.02, .05), 1.0, 1.6, PAPIER, .03, r=.08); m.prisma(kreis(.17, 12, (0, 1.35)), .08, .1, DUNKEL); m.quader((0, .02, .15), (1.4, .08, .3), PETROL)

    # ---- Salondeck: durchgehende Fensterreihe, runde Front ----
    d0 = 4.08; d1 = 6.55; hint, vorn = -13.4, 9.0
    def seite(x): return min(4.12, R.bei_x(x, 4.05)[2] - .16)
    bogen = superbogen(5.0, vorn, seite(5.0), 8)
    li = [(x, seite(x)) for x in (hint, -11, -8, -4, 0, 3)]
    um = li + bogen + [(x, -z) for x, z in reversed(li)]
    m.prisma(um, d0 - .1, d1, PAPIER, achse='y', glatt=40)
    pf = Pfad(um)
    band = lambda y0, y1, ab, farbe, P=um: m.loft([[(x + ab * nx, y, z + ab * nz) for (x, z), (nx, nz) in zip(P, normalen(P))] for y in (y0, y1)], farbe, zu=False, geschlossen=False)
    band(d0 + .52, d0 + .62, .03, PETROL); band(d0 + .74, d0 + .8, .03, ROT)
    # Fenster entlang der Bogenlaenge
    gl = {k: m.knoten('fenster_salon_' + k) for k in ('stb', 'bug', 'bb')}
    n = 34; fb = .98
    for i in range(n):
        d = 1.05 + (pf.lang - 2.1) * i / (n - 1); q, r = pf.richtung(d, fb); w = math.degrees(math.atan2(-r.y, r.x))
        g = gl['stb' if d < pf.lang * .385 else 'bb' if d > pf.lang * .615 else 'bug']
        with m.an((q.x, d0 + 1.5, q.y), (0, w, 0)): m.tafel((0, 0, -.05), fb + .14, 1.12, PAPIER, .09, r=.2, n=2)
        with g.an((q.x, d0 + 1.5, q.y), (0, w, 0)): g.tafel((0, 0, 0), fb, .98, DUNKEL, .07, r=.15, n=3)
    # Achterkante des Salons: Tueren
    h = m.knoten('fenster_heck')
    with m.an((hint, d0, 0), (0, -90, 0)):
        for z in (-1.5, 1.5): m.tafel((z, 1.0, 0), 1.05, 2.0, PETROL, .04, r=.1); m.tafel((z, 1.0, .04), .9, 1.86, PAPIER, .02, r=.06)
    with h.an((hint, d0, 0), (0, -90, 0)):
        for z in (-1.5, 1.5): h.tafel((z, 1.35, .05), .56, .72, DUNKEL, .03, r=.1)
        for z in (-3.1, 0, 3.1): h.tafel((z, 1.5, 0), .95, .9, DUNKEL, .05, r=.15)

    # ---- Sonnendeck ----
    kante = [(-17.0, 2.9), (-16.6, 3.55), (-15.6, 3.98)] + [(x, seite(x) + .16) for x in (hint, -8, -4, 0, 3)] + superbogen(5.0, vorn + .35, seite(5) + .16, 8)
    sd = kante + [(x, -z) for x, z in reversed(kante[:8])]
    m.prisma(sd, d1, d1 + .16, PAPIER, achse='y', deckel=PAPIER, fase=.04)
    innen = [(x * .985 + .08, z * .965) for x, z in sd]; m.prisma(innen, d1 + .1, d1 + .175, PETROL, achse='y')
    band(d1 + .03, d1 + .13, .04, PETROL, sd)
    for z in (-3.3, 3.3):
        for x in (-16.2, -14.8): m.rohr((x, ober(.05) - .1, z * (.9 if x < -16 else 1)), (x, d1, z * (.9 if x < -16 else 1)), .075, PAPIER, 6)
    dk = d1 + .17
    # Reling Sonnendeck: hinten herum bis zur Bruecke
    rl = [p for p in kante[:8]]; rl = [(x + .1, z - .1) for x, z in rl]
    reling(m, [(x, dk, z) for x, z in rl] , 1.0, 1.35, .032); reling(m, [(x, dk, -z) for x, z in rl], 1.0, 1.35, .032); reling(m, [(-16.9, dk, 2.8), (-16.9, dk, -2.8)], 1.0, 1.35, .032)
    reling(m, [(x - .15, dk, z * .97) for x, z in superbogen(5.0, vorn + .35, seite(5) + .16, 6)], .95, 1.3, .032)
    # Persenning mit Rettungsringen an der Reling
    for q in (1, -1):
        for x in (-11.8, -6.2, -.4):
            z = q * (seite(x) + .16); m.ring((x, dk + .52, z), .3, .085, PAPIER, 16, 6)
            for a in (45, 135, 225, 315): m.schlauch([(x + .3 * math.cos(math.radians(a + d)), dk + .52 + .3 * math.sin(math.radians(a + d)), z) for d in (-16, 0, 16)], .093, ROT, 6)
    # Hauptdeck achtern
    reling(m, [R.punkt(s, ober(s), 1, -.1) for s in (.012, .035, .07, .1, .13)], .95, 1.2, .03); reling(m, [R.punkt(s, ober(s), -1, -.1) for s in (.012, .035, .07, .1, .13)], .95, 1.2, .03)
    reling(m, [R.punkt(.012, ober(0), q, -.1) for q in (1, -1)], .95, 1.2, .03)

    # ---- Bruecke ----
    b0 = dk; b1 = dk + 2.35; bv = 7.7; bh = 1.6; bb_ = 2.75
    bu = [(bh, bb_), (3.5, bb_)] + superbogen(5.0, bv, bb_, 7) + [(3.5, -bb_), (bh, -bb_)]
    m.prisma(bu, b0 - .05, b1, PAPIER, achse='y', glatt=40)
    g = m.knoten('fenster_bruecke'); pb = Pfad(superbogen(4.1, bv, bb_, 9))
    nb = 11
    for i in range(nb):
        d = .5 + (pb.lang - 1.0) * i / (nb - 1); q, r = pb.richtung(d, .66); w = math.degrees(math.atan2(-r.y, r.x))
        with m.an((q.x, b0 + 1.52, q.y), (0, w, 0)): m.tafel((0, 0, -.12), .84, 1.0, PAPIER, .17, r=.2, n=2)
        with g.an((q.x, b0 + 1.52, q.y), (0, w, 0)): g.tafel((0, 0, -.05), .68, .84, DUNKEL, .13, r=.16, n=3)
    for q in (1, -1):                                                        # Rundfenster an den Seiten, Tuer
        with m.an((2.35, b0, q * bb_), (0, 0 if q > 0 else 180, 0)): m.ring((0, 1.5, .03), .36, .06, PETROL, 18, 5)
        with g.an((2.35, b0, q * bb_), (0, 0 if q > 0 else 180, 0)): g.prisma(kreis(.34, 18, (0, 1.5)), -.03, .04, DUNKEL)
        # Nock
        m.quader((4.55, b0 + .02, q * 3.55), (1.7, .12, 1.7), PAPIER, fase=.03)
        m.quader((5.35, b0 + .1, q * 3.6), (.09, 1.0, 1.7), PAPIER, fase=.02); m.quader((4.55, b0 + .1, q * 4.36), (1.7, 1.0, .09), PAPIER, fase=.02)
        m.tafel((4.55, b0 + .62, q * 4.36 + (.05 if q > 0 else -.08)), 1.3, .34, ROT, .03); m.quader((4.55, b0 + 1.08, q * 4.36), (1.8, .06, .16), PETROL)
        m.kugel((5.2, b0 + 1.45, q * 4.2), .15, (PETROL if q < 0 else ROT), 10, 6); m.rohr((5.2, b0 + 1.08, q * 4.2), (5.2, b0 + 1.35, q * 4.2), .04, PETROL, 5)
    dach = [(x + (.32 if x > 4 else -.3), z * 1.1) for x, z in bu]
    m.prisma(dach, b1, b1 + .16, PAPIER, achse='y', fase=.04)
    band(b1 + .03, b1 + .13, .03, PETROL, dach + [dach[0]])
    top = b1 + .16
    reling(m, [(x * .985 + .05, top, z * .93) for x, z in dach + [dach[0]]], .7, 1.4, .026, zuege=2)
    # ---- Fockmast auf dem Ruderhaus: Saling, Radar, Lampen ----
    fm = (3.6, 14.6, 0); m.schlauch([(4.0, top, 0), (3.85, top + 1.6, 0), fm], .17, PAPIER, 8, r2=.05)
    for q in (1, -1): m.rohr((3.2, top, q * .75), (3.8, top + 2.1, 0), .06, PAPIER, 5)
    m.rohr((3.72, top + 3.1, -1.5), (3.72, top + 3.1, 1.5), .05, PAPIER, 5); m.quader((4.25, top + 1.5, 0), (.8, .08, .8), PAPIER)
    with m.an((4.35, top + 1.58, 0), (0, 25, 0)): m.zylinder((0, 0, 0), .16, .22, PETROL, seiten=10); m.quader((0, .22, 0), (.2, .16, 2.0), PAPIER, fase=.04)
    m.zylinder((3.9, top + 2.35, 0), .13, .24, PETROL, seiten=8); m.quader((3.95, top + 4.0, 0), (.2, .24, .2), PETROL)
    m.schlauch([(4.9, top + .5, .9), (5.35, top + .55, .9)], .06, PETROL, 8, r2=.17)                           # Typhon
    m.rohr((4.9, top, .9), (4.9, top + .55, .9), .035, PETROL, 4)
    m.drehkoerper([(.05, 0), (.22, .05), (.3, .3), (.22, .55), (0, .62)], PAPIER, (6.0, top + .15, -1.1), 12); m.rohr((6, top, -1.1), (6, top + .2, -1.1), .08, PETROL, 6)

    # ---- Schornsteinaufbau ----
    m.quader((-3.1, dk - .02, 0), (5.0, 1.35, 2.9), PAPIER, fase=.1, segmente=2)
    for q in (1, -1):
        with m.an((-3.1, dk, q * 1.45), (0, 0 if q > 0 else 180, 0)):
            for i in range(5): m.quader((-1.35, .35 + i * .15, .02), (1.3, .07, .06), PETROL)
            m.tafel((1.2, .62, 0), .7, 1.12, PETROL, .03, r=.08); m.tafel((1.2, .62, .03), .58, 1.0, PAPIER, .02, r=.05)
    k = m.knoten('schornstein', (-2.9, dk + 1.3, 0))
    def oval(y, l, b, x): return [(x + l * math.copysign(abs(math.cos(a)) ** .8, math.cos(a)), y, b * math.copysign(abs(math.sin(a)) ** .9, math.sin(a))) for a in [2 * math.pi * i / 26 for i in range(26)]]
    kl = [(0, 1.62, 1.06, 0), (.12, 1.56, 1.02, -.02), (2.35, 1.32, .86, -.42), (2.35, 1.35, .89, -.42), (2.5, 1.33, .88, -.44), (2.5, 1.30, .85, -.44), (3.15, 1.24, .8, -.55), (3.28, 1.2, .77, -.57), (3.28, 1.02, .62, -.57), (3.0, 1.0, .6, -.53)]
    kf = [PAPIER, ROT, PAPIER, PAPIER, PAPIER, PETROL, PETROL, PETROL, PETROL]
    F = [PAPIER, ROT, PETROL]; k.loft([oval(*z) for z in kl], F, indizes=lambda i, j: F.index(kf[i]), glatt=40)
    for i in range(3): k.zylinder((-.95 + i * .42, 2.9, 0), .15, .62 - i * .05, PETROL, seiten=8)
    for q in (1, -1):                                                        # Reedereizeichen: der Butt im weissen Kreis
        def z(x, y):
            f = (y - .12) / 2.23; l, b, xc = 1.56 - .24 * f, 1.02 - .16 * f, -.02 - .4 * f
            return q * (b * max(0, 1 - min(1, abs(x - xc) / l) ** 2.5) ** .45 + .03)
        def leg(u, farbe, ab):
            bm = bmesh.new(); bm.faces.new([bm.verts.new((x, y, 0)) for x, y in u]); xs = [x for x, _ in u]
            for i in range(-8, 9): bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=(i * .1, 0, 0), plane_no=(1, 0, 0))
            for v in bm.verts: x, y = v.co.x - .24, v.co.y + 1.28; v.co = (x, y, z(x, y) + q * ab)
            k._fertig(bm, [farbe], geschlossen=False)
        leg(kreis(.72, 32), PAPIER, 0)
        for u, auge in plattfisch(1.18): leg(u, PAPIER if auge else PETROL, .05 if auge else .025)

    # ---- Rettungsinseln, Boote, Baenke, Luefter ----
    for q in (1, -1):
        for x in (-.1, 1.0 - 2.2):
            with m.an((x, dk, q * 3.35)):
                m.quader((-.3, 0, 0), (.1, .34, .7), PETROL); m.quader((.3, 0, 0), (.1, .34, .7), PETROL)
                with m.an((0, .6, 0), (0, 0, 90)): m.drehkoerper([(0, -.62), (.22, -.62), (.33, -.52), (.33, -.06), (.36, -.06), (.36, .06), (.33, .06), (.33, .52), (.22, .62), (0, .62)], [PAPIER, PAPIER, PAPIER, ROT, ROT, ROT, PAPIER, PAPIER, PAPIER], seiten=12)
        # Rettungsboot in Davits
        with m.an((-8.3, dk + 1.0, q * 3.55)):
            B = [(-2.0, .28), (-1.7, .62), (-1.0, .84), (0, .9), (1.0, .82), (1.7, .5), (2.05, .06)]
            m.loft([[(x, .62 + .1 * (x / 2) ** 2, w), (x, .3, w * .93), (x, .06, w * .6), (x, 0, 0), (x, .06, -w * .6), (x, .3, -w * .93), (x, .62 + .1 * (x / 2) ** 2, -w)] for x, w in B], PAPIER, zu=False, geschlossen=False, glatt=60)
            m.loft([[(x, .62 + .1 * (x / 2) ** 2, w * 1.03), (x, .66 + .1 * (x / 2) ** 2 + .28 * (w / .9), 0), (x, .62 + .1 * (x / 2) ** 2, -w * 1.03)] for x, w in B], ROT, zu=False, geschlossen=False, glatt=10)
            for x in (-1.35, 1.35): m.schlauch([(x, -1.0, -q * .95), (x, .7, -q * .95), (x, 1.35, -q * .6), (x, 1.5, 0), (x, 1.4, q * .1)], .07, PAPIER, 6); m.rohr((x, 1.42, 0), (x, .7, 0), .02, PETROL, 3)
            for x in (-.7, .7): m.quader((x, -1.0, 0), (.12, 1.1, .8), PAPIER, fase=.02)
    for x in (-14.6, -13.2, -11.8):
        for z in (-1.15, 1.15):
            for dy, dz in ((.42, -.12), (.42, .02), (.42, .16)): m.quader((x + dz, dk + dy, z), (.11, .05, 1.8), PAPIER)
            for dy in (.62, .8): m.quader((x + .3, dk + dy, z), (.05, .12, 1.8), PAPIER)
            for s in (-.7, .7): m.quader((x + .05, dk, z + s), (.42, .43, .06), PAPIER); m.quader((x + .29, dk + .4, z + s), (.04, .52, .06), PAPIER)
    for x, z in ((.6, 1.0), (.6, -1.0), (-6.4, 0)):                            # Pilzluefter
        m.schlauch([(x, dk, z), (x, dk + 1.0, z), (x + .08, dk + 1.25, z), (x + .34, dk + 1.42, z)], .17, PAPIER, 10); m.schlauch([(x + .3, dk + 1.40, z), (x + .52, dk + 1.48, z)], .2, ROT, 12, r2=.32)
    # ---- Achtermast mit Ladebaum ----
    am = (-9.9, 13.0, 0); m.schlauch([(-9.6, dk, 0), am], .14, PAPIER, 8, r2=.045); m.rohr((-9.72, 10.6, -.9), (-9.72, 10.6, .9), .04, PAPIER, 5)
    m.quader((-9.55, 11.4, 0), (.18, .22, .18), PETROL)
    # ---- Vorschiff: Ankerwinde, Poller, Luke, Bugstag, Goesch ----
    fd = lambda x: 4.1 + 1.75 * max(0, ((x + 18) / 36 - .55) / .45) ** 1.9 - .95
    y = fd(12.4)
    m.quader((12.2, y - .1, 0), (1.1, .35, 1.9), PAPIER, fase=.05)
    m.zylinder((12.2, y + .55, -.95), .3, .5, PETROL, achse='z', seiten=12, kante=KANTE_P); m.zylinder((12.2, y + .55, .45), .3, .5, PETROL, achse='z', seiten=12, kante=KANTE_P); m.zylinder((12.2, y + .55, -.5), .14, 1.0, PAPIER, achse='z', seiten=8)
    m.quader((10.2, fd(10.2) - .1, 0), (1.3, .5, 1.5), PAPIER, fase=.08); m.quader((10.2, fd(10.2) + .4, 0), (1.4, .1, 1.6), PETROL, fase=.03, kante=KANTE_P)
    for q in (1, -1):
        for x in (13.6, 14.1): m.zylinder((x, fd(x) - .1, q * .85), .12, .55, PETROL, r2=.14, seiten=8)
    bug = (17.75, 7.1, 0); m.rohr((17.5, 5.6, 0), bug, .045, PAPIER, 5)
    # ---- Leinen und Flaggen ----
    flaggenleine(m, (17.7, 7.0, 0), (3.6, 14.5, 0), .55, .02, 13, .62)
    flaggenleine(m, (3.6, 14.5, 0), (-9.9, 12.9, 0), 1.0, .02, 14, .62, farben=(PETROL, ROT, PAPIER))
    flaggenleine(m, (-9.9, 12.9, 0), (-17.3, dk + 1.7, 0), .35, .02, 8, .62)
    for q in (1, -1): m.rohr((3.6, 14.1, 0), (2.2, top, q * 2.6), .018, PETROL, 3, kappen=False); m.rohr((-9.88, 12.6, 0), (-11.0, dk, q * 3.6), .018, PETROL, 3, kappen=False)
    # Heckflagge: Luebeck, weiss ueber rot
    m.rohr((-16.95, dk, 0), (-17.5, dk + 2.6, 0), .04, PAPIER, 5)
    for i, f in enumerate((ROT, PAPIER)):
        m.loft([[(-17.33 - .22 * (j / 7) - 1.35 * j / 7, dk + 1.2 + (i + e) * .55 + .1 * math.sin(j * .9) - .12 * j / 7, .16 * math.sin(j * 1.05)) for j in range(8)] for e in (0, 1)], f, zu=False, geschlossen=False, glatt=80)
    return m.passend(36, None, 9)


def normalen(P):
    zu = (Vector(P[0]) - Vector(P[-1])).length < 1e-6; r = []
    for i in range(len(P)):
        a = Vector(P[i - 1]) if i else (Vector(P[-2]) if zu else Vector(P[0])); b = Vector(P[i + 1]) if i < len(P) - 1 else (Vector(P[1]) if zu else Vector(P[-1])); d = (b - a).normalized(); r.append((-d.y, d.x))
    c = sum((Vector(p) for p in P), Vector((0, 0))) / len(P); s = sum((Vector(p) - c).dot(Vector(n)) for p, n in zip(P, r)); return r if s > 0 else [(-a, -b) for a, b in r]


def goldbutt_klein():
    """Kartenmodell: 2 m, wie ein Blechspielzeug; Aufbauten ueberhoeht, damit es von oben lesbar bleibt. Wasserlinie y = .06"""
    m = Modell('goldbutt_klein'); o = lambda s: .25 + .14 * max(0, (s - .5) / .5) ** 2
    R = Rumpf(2, .6, o, steven=(.82, 1), wasser=.06, kimm=.09, spiegel=.6)
    R.bauen(m, [0, .02, .06, .12, .25, .45, .6, .7, .78, .85, .91, .96, 1], lambda s: [0, .03, .06, .1, .1 + (o(s) - .1) * .5, o(s)], [BODEN, BODEN, ROT, PAPIER, PAPIER], PAPIER, lambda s: .03 * min(1, max(0, (s - .7) / .1)) + .002)
    R.leiste(m, o, 0, 1, .009, PAPIER, 20); m.quader((.62, .28, 0), (.13, .035, .13), PETROL, fase=.01)
    def haus(x0, x1, xv, b, y0, y1, f, fase=.0):
        u = [(x0, b), (x1, b)] + superbogen(x1 + .001, xv, b, 5) + [(x1, -b), (x0, -b)]; m.prisma(u, y0, y1, f, achse='y', glatt=40, fase=fase); return u
    haus(-.74, .24, .46, .235, .24, .43, PAPIER); haus(-.70, .24, .466, .241, .30, .375, PETROL)
    for i in range(12):
        for q in (1, -1): m.quader((-.66 + i * .082, .295, q * .2405), (.014, .085, .012), PAPIER)
    haus(-.92, .24, .49, .25, .43, .452, PAPIER, .006); haus(.06, .24, .4, .165, .45, .58, PAPIER); haus(.10, .24, .406, .171, .5, .55, PETROL); haus(.04, .24, .425, .185, .58, .6, PAPIER, .006)
    m.quader((-.2, .45, 0), (.3, .07, .2), PAPIER, fase=.012)
    e = lambda y, l, b, x: [(x + l * math.cos(2 * math.pi * i / 16), y, b * math.sin(2 * math.pi * i / 16)) for i in range(16)]
    # Schornstein wie beim grossen Schiff: rot, weisser Ring, Petrolkappe, der Butt im weissen Kreis
    F = [ROT, PAPIER, PETROL]; m.loft([e(.51, .115, .078, -.2), e(.68, .102, .069, -.228), e(.695, .101, .068, -.23), e(.76, .094, .063, -.241)], F, indizes=lambda i, j: i, glatt=50)
    for q in (1, -1):
        with m.an((-.215, .597, q * .067), (0, 0 if q > 0 else 180, 0)):
            m.prisma(kreis(.052, 20), -.01, .009, PAPIER)
            for u, auge in plattfisch(.084)[:2]: m.prisma(u, .008, .012, PETROL)
    # Heckflagge: Luebeck, weiss ueber rot
    m.rohr((-.85, .45, 0), (-.88, .64, 0), .006, PAPIER, 5)
    for i, f in enumerate((ROT, PAPIER)):
        m.loft([[(-.872 - .115 * j / 5, .545 + (i + e_) * .042 + .006 * math.sin(j * .9) - .01 * j / 5, .012 * math.sin(j * 1.1)) for j in range(6)] for e_ in (0, 1)], f, zu=False, geschlossen=False, glatt=80)
    m.schlauch([(.2, .6, 0), (.18, .92, 0)], .012, PAPIER, 6, r2=.007); m.schlauch([(-.5, .45, 0), (-.52, .82, 0)], .011, PAPIER, 6, r2=.007)
    flaggenleine(m, (.97, .42, 0), (.18, .91, 0), .03, .004, 6, .06, tau=PAPIER, farben=(ROT, PAPIER)); flaggenleine(m, (.18, .91, 0), (-.52, .81, 0), .05, .004, 6, .06, tau=PAPIER, farben=(ROT, PAPIER)); flaggenleine(m, (-.52, .81, 0), (-.95, .46, 0), .02, .004, 3, .06, tau=PAPIER, farben=(ROT, PAPIER))
    for q in (1, -1): m.quader((-.55, .455, q * .17), (.22, .05, .075), PAPIER, fase=.02); m.quader((-.55, .5, q * .17), (.2, .012, .065), ROT)
    return m.passend(2, None, .6)


if __name__ == '__main__': speichern('schiff', [goldbutt(), goldbutt_klein()])

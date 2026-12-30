"""stadt.glb: Travemuende und Niendorf. Fassaden und Fronten zeigen nach +Z, Schiffe und Fahrzeuge nach +X."""
import os, random, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from schiffsbau import *

STEIN = (.12, 0, 1)
FUGE = (.62, 0, 1)
SCHIEFER = (1, 0, 0)


# ================================================================ Haeuser
def fenster(m, x, y, b, h, z, sprossen=(1, 1), bogen=False, bank=True, rahmen=PAPIER, sturz=None):
    """y = Unterkante. Rahmen ragt vor, Scheibe dunkel, Sprossen hell."""
    r = .09
    def u(B, H, dy): 
        if not bogen: return [(x + B / 2, y + dy + H), (x - B / 2, y + dy + H), (x - B / 2, y + dy), (x + B / 2, y + dy)]
        return [(x + B / 2 * math.cos(math.radians(a)), y + dy + H - b * .28 + b * .28 * math.sin(math.radians(a)) * B / b) for a in range(0, 181, 30)] + [(x - B / 2, y + dy), (x + B / 2, y + dy)]
    m.prisma(u(b + 2 * r, h + 2 * r, -r), z - .05, z + .07, rahmen); m.prisma(u(b, h, 0), z + .07, z + .078, DUNKEL)
    if .85 < b < 1.2 and not bogen:                                            # Gardinen, mal gerafft, mal als Scheibengardine
        g = int(abs(x * 7 + y * 13)) % 3
        if g == 0: [m.flaeche([(x + q * b / 2, y + h, z + .084), (x + q * b * .06, y + h, z + .084), (x + q * b * .30, y + h * .5, z + .084), (x + q * b * .36, y + .05, z + .084), (x + q * b / 2, y + .05, z + .084)], PAPIER) for q in (1, -1)]
        elif g == 1: m.tafel((x, y + h * .2, z + .078), b, h * .34, PAPIER, .006)
    for i in range(sprossen[0]): m.tafel((x - b / 2 + b * (i + 1) / (sprossen[0] + 1), y + h / 2, z + .078), .06, h, rahmen, .02)
    for i in range(sprossen[1]): m.tafel((x, y + h * (.66 if sprossen[1] == 1 else (i + 1) / (sprossen[1] + 1)), z + .078), b, .06, rahmen, .02)
    if bank: m.quader((x, y - r - .1, z + .09), (b + .4, .1, .24), rahmen if sturz is None else PAPIER)
    if sturz: m.tafel((x, y + h + .24, z), b + .36, .22, sturz, .1)


def tuer(m, x, b, h, z, farbe=PETROL):
    m.tafel((x, h / 2 + .1, z - .05), b + .28, h + .35, PAPIER, .14); m.tafel((x, h * .5, z + .09), b, h, farbe, .02)
    m.tafel((x, h * .66, z + .11), b * .62, h * .4, PAPIER if farbe != PAPIER else PETROL, .015); m.tafel((x, h * .66, z + .125), b * .5, h * .34, DUNKEL, .01)
    m.quader((x, 0, z + .3), (b + .5, .14, .55), PAPIER, fase=.02); m.kugel((x + b * .4, h * .42, z + .14), .05, ROT, 6, 4)


def markise(m, x, y, b, tief, z, farbe, n=9, fall=.75):
    """gestreift, mit Volant"""
    s = b / n
    for i in range(n):
        f = farbe if i % 2 == 0 else PAPIER; a = x - b / 2 + i * s; c = a + s
        m.netz([(a, y, z), (c, y, z), (c, y - fall, z + tief), (a, y - fall, z + tief), (a, y - fall - .22, z + tief), ((a + c) / 2, y - fall - .34, z + tief), (c, y - fall - .22, z + tief)], [(0, 1, 2, 3), (3, 2, 6, 5, 4)], f, geschlossen=False, glatt=10)
    for q in (-1, 1): m.flaeche([(x + q * b / 2, y, z), (x + q * b / 2, y - fall, z + tief), (x + q * b / 2, y - fall, z)], farbe)


def satteldach(m, b, y, h, z0, z1, farbe, ueber=.3, dicke=.16):
    """First entlang Z (Giebel nach vorn)."""
    st = Vector((b / 2, -h)); n = Vector((h, b / 2)).normalized() * dicke; e = st * (1 + ueber / st.length)
    for q in (1, -1):
        m.prisma([(0, y + h), (q * e.x, y + h + e.y), (q * (e.x + n.x), y + h + e.y + n.y), (0, y + h + dicke * 1.25)], z0, z1, farbe, kante=None)
        for i in range(1, 6): p = e * (i / 6); m.prisma([(q * (p.x + n.x), y + h + p.y + n.y), (q * (p.x + n.x + .05), y + h + p.y + n.y - .1), (q * (p.x + n.x * 1.3 + .05), y + h + p.y + n.y * 1.3 - .08)], z0, z1, KANTE_P if farbe == SCHIEFER else (.3, 0, 1))
    m.quader((0, y + h + dicke * .8, (z0 + z1) / 2), (.26, .14, z1 - z0 + .04), farbe)


def schornstein(m, x, y, z, h=1.3, farbe=STEIN):
    m.quader((x, y, z), (.6, h, .6), farbe); m.quader((x, y + h - .12, z), (.74, .16, .74), PAPIER); m.zylinder((x, y + h, z), .14, .3, ROT, seiten=8)


def ziegel(m, n, x0, x1, y0, y1, z, frei, saat):
    """einzelne dunkle Steine im Verband, sparsam"""
    r = random.Random(saat); k = 0
    while k < n:
        x = round(r.uniform(x0, x1) / .3) * .3; y = round(r.uniform(y0, y1) / .16) * .16
        if any(a - .35 < x < b + .35 and c - .3 < y < d + .35 for a, b, c, d in frei): n -= .2; continue
        m.tafel((x, y, z), .22, .07, FUGE, .006); k += 1
        if r.random() < .5: m.tafel((x + .31, y, z), .22, .07, FUGE, .006)


def haus_a():
    """Backstein, Treppengiebel, Laden mit rotweisser Markise"""
    m = Modell('haus_a'); b, zf = 6.7, 3.0; m.quader((0, 0, -.45), (b, 5.7, 6.9), STEIN)
    giebel = [(-b / 2, 5.6)]; stufen = 5; g = []
    for i in range(stufen): xx = b / 2 - i * .62; yy = 6.0 + i * .62; g += [(xx, yy), (xx - .62, yy)]
    u = [(b / 2, 5.6)] + g + [(-x, y) for x, y in reversed(g)] + [(-b / 2, 5.6)]
    m.prisma(u, zf - .4, zf, STEIN)
    for i in range(stufen):
        for q in (1, -1): m.quader((q * (b / 2 - i * .62 - .31), 6.0 + i * .62, zf - .2), (.72, .1, .54), PAPIER)
    m.quader((0, 6.0 + (stufen - 1) * .62, zf - .2), (.65, .1, .54), PAPIER)
    satteldach(m, b - .3, 5.7, 2.75, -3.95, zf - .4, SCHIEFER, .1)
    F = []
    for x in (-2.1, 0, 2.1): fenster(m, x, 3.75, 1.05, 1.45, zf, sturz=PAPIER); F.append((x - .7, x + .7, 3.5, 5.6))
    for x in (-.85, .85): fenster(m, x, 6.25, .8, 1.0, zf); F.append((x - .5, x + .5, 6, 7.4))
    m.ring((0, 7.95, zf + .02), .24, .07, PAPIER, 14, 4); m.prisma(kreis(.22, 12, (0, 7.95)), zf, zf + .03, DUNKEL)
    m.quader((0, 3.2, zf + .04), (b + .1, .16, .2), PAPIER); m.quader((0, 5.78, zf + .02), (b, .08, .12), PAPIER)
    m.tafel((-1.0, 1.4, zf), 3.9, 2.3, PAPIER, .1); m.tafel((-1.0, 1.5, zf + .1), 3.6, 1.85, DUNKEL, .01)
    for x in (-1.6, -.4): m.tafel((x - .0, 1.5, zf + .11), .07, 1.85, PAPIER, .02)
    tuer(m, 2.25, 1.05, 2.25, zf); markise(m, -1.0, 3.1, 4.3, 1.25, zf + .1, ROT)
    ziegel(m, 34, -3.1, 3.1, .3, 5.6, zf, F + [(-3.1, 3.2, 0, 3.4)], 1); schornstein(m, 1.7, 6.9, -2.3)
    for q in (1, -1):
        for z in (-2.4, .4): 
            with m.an((q * b / 2, 0, z), (0, q * 90, 0)): fenster(m, 0, 3.8, .9, 1.2, 0)
    return m.passend(7, 9.6, 8)


def veranda(m, x, b, y, h, z, tief, n, farbe=PAPIER, dach=True):
    """verglaster Vorbau: Bruestung mit Feldern, schmale hohe Scheiben, Oberlichter"""
    m.quader((x, y, z + tief / 2), (b, h, tief), farbe); s = b / n; zf = z + tief
    for i in range(n):
        xx = x - b / 2 + s * (i + .5); m.tafel((xx, y + h * .52, zf), s * .78, h * .42, DUNKEL, .02); m.tafel((xx, y + h * .85, zf), s * .78, h * .12, DUNKEL, .02); m.tafel((xx, y + h * .15, zf), s * .7, h * .17, PETROL, .015); m.tafel((xx, y + h * .15, zf + .015), s * .7 - .1, h * .17 - .1, PAPIER, .01)
        m.tafel((xx, y + h * .52, zf + .02), .05, h * .42, farbe, .02)
    for i in range(n + 1): m.quader((x - b / 2 + s * i, y, zf + .02), (.12, h, .1), farbe)
    for q in (1, -1):
        for zz in (.28, .72): 
            with m.an((x + q * b / 2, y, z + tief * zz), (0, q * 90, 0)): m.tafel((0, h * .52, 0), tief * .36, h * .42, DUNKEL, .02); m.tafel((0, h * .85, 0), tief * .36, h * .12, DUNKEL, .02)
    if dach: m.quader((x, y + h, z + tief / 2 + .06), (b + .36, .16, tief + .3), farbe, fase=.03); m.quader((x, y + h + .16, z + tief / 2), (b + .1, .06, tief), PETROL)


def haus_b():
    """weiss verputzt, Dreiecksgiebel, zweistoeckige Glasveranda"""
    m = Modell('haus_b'); b, zf = 6.8, 2.2; h = 6.3
    m.quader((0, 0, -.9), (b, h, 6.2), PAPIER); m.quader((0, 0, -.9), (b + .12, .55, 6.32), PETROL)
    m.prisma([(-b / 2, h), (b / 2, h), (0, h + 2.1)], zf - .3, zf, PAPIER); satteldach(m, b, h, 2.1, -4.05, zf - .02, ROT, .28)
    m.quader((0, h - .12, zf + .06), (b + .5, .2, .3), PAPIER, fase=.03)
    for q in (1, -1): m.prisma([(0, h + 2.42), (0, h + 2.16), (q * (b / 2 + .1), h + .06), (q * (b / 2 + .38), h + .06)], zf - .05, zf + .22, PAPIER)
    m.prisma(kreis(.42, 20, (0, h + .85)), zf, zf + .06, PETROL); m.prisma(kreis(.33, 20, (0, h + .85)), zf + .06, zf + .07, PAPIER); m.prisma(kreis(.27, 20, (0, h + .85)), zf + .07, zf + .08, DUNKEL)
    veranda(m, 0, 5.2, .5, 2.55, zf, 1.6, 6); veranda(m, 0, 4.6, 3.3, 2.15, zf, 1.35, 5)
    for q in (1, -1): fenster(m, q * 2.85, 3.75, .6, 1.4, zf, (0, 1))
    for i in range(4): m.quader((0, i * .125, zf + 1.6 + .75 - i * .19), (1.6, .125, .5), PAPIER)
    schornstein(m, -1.6, 7.2, -1.6)
    for q in (1, -1):
        for z in (-2.9, -.6):
            with m.an((q * b / 2, 0, z), (0, q * 90, 0)): fenster(m, 0, 1.3, .9, 1.3, 0); fenster(m, 0, 4.0, .9, 1.3, 0)
    return m.passend(7, 9, 8)


def haus_c():
    """weiss, geschweifter Giebel, Balkon, blaue Markise"""
    m = Modell('haus_c'); b, zf = 6.4, 2.9; h = 6.4
    m.quader((0, 0, -.55), (b, h, 6.9), PAPIER)
    s = []                                                                      # Schweifgiebel: Volute, Absatz, Rundbogen
    for i in range(7): a = math.radians(90 * i / 6); s.append((b / 2 - 1.15 * math.sin(a) * 1, h + .55 + 1.0 * (1 - math.cos(a))))
    s += [(1.75, h + 1.62)] + [(1.6 * math.cos(math.radians(a)), h + 1.62 + 1.25 * math.sin(math.radians(a))) for a in range(0, 91, 15)]
    u = [(b / 2, h - .1), (b / 2, h + .5)] + s; u = u + [(-x, y) for x, y in reversed(u[:-1])]
    m.prisma(u, zf - .4, zf, PAPIER, fase=.05); K = [(x, y) for x, y in u[1:-1]]
    m.schlauch([(x, y + .04, zf - .1) for x, y in K], .1, PETROL, 5)
    satteldach(m, b - .5, h, 2.05, -3.95, zf - .4, ROT, .12)
    m.quader((0, h - .1, zf + .04), (b + .24, .18, .3), PAPIER, fase=.03); m.quader((0, h - .16, zf + .02), (b + .1, .06, .16), PETROL)
    fenster(m, 0, h + .55, 1.3, 1.25, zf, (2, 1), bogen=True); m.prisma([(-.35, h + 2.3), (0, h + 2.55), (.35, h + 2.3), (0, h + 2.05)], zf, zf + .06, ROT)
    for x in (-2.2, 0, 2.2): fenster(m, x, 3.75, 1.1, 1.75, zf, bogen=True, bank=False)
    # Balkon
    m.quader((0, 3.3, zf + .55), (5.9, .18, 1.15), PAPIER, fase=.04)
    reling(m, [(-2.85, 3.48, zf + .05), (-2.85, 3.48, zf + 1.02), (2.85, 3.48, zf + 1.02), (2.85, 3.48, zf + .05)], .9, .24, .028, PETROL, 2)
    for x in (-2.6, 2.6): m.prisma([(zf, 2.6), (zf, 3.3), (zf + .85, 3.3), (zf + .75, 3.12)], x - .1, x + .1, PAPIER, achse='x')
    m.tafel((-1.55, 1.45, zf), 2.5, 2.35, PETROL, .08); m.tafel((-1.55, 1.55, zf + .08), 2.25, 1.9, DUNKEL, .01); m.tafel((-1.55, 1.55, zf + .09), .08, 1.9, PAPIER, .02)
    m.tafel((1.9, 1.5, zf), 1.7, 1.9, PETROL, .08); m.tafel((1.9, 1.5, zf + .08), 1.45, 1.65, DUNKEL, .01); m.tafel((1.9, 1.5, zf + .09), .08, 1.65, PAPIER, .02)
    tuer(m, .38, .95, 2.2, zf, ROT); markise(m, -1.55, 2.95, 2.7, 1.0, zf + .08, PETROL, 7, .6); markise(m, 1.9, 2.95, 1.9, 1.0, zf + .08, PETROL, 5, .6)
    m.quader((0, 0, -.55), (b + .1, .35, 7.0), PETROL); schornstein(m, 1.5, 7.6, -2.2)
    for q in (1, -1):
        for z in (-2.7, -.2):
            with m.an((q * b / 2, 0, z), (0, q * 90, 0)): fenster(m, 0, 1.2, .9, 1.3, 0); fenster(m, 0, 4.0, .9, 1.4, 0)
    return m.passend(7, 9.4, 8)


def traufdach(m, b, y, h, z0, z1, farbe, ueber=.35):
    """First entlang X, mit Ziegelreihen"""
    zm = (z0 + z1) / 2; t = (z1 - z0) / 2 + ueber; d = .16
    for q in (1, -1):
        m.prisma([(zm, y + h), (zm + q * t, y - h * ueber / (t - ueber)), (zm + q * t, y - h * ueber / (t - ueber) + d * 1.3), (zm, y + h + d * 1.3)], -b / 2 - .15, b / 2 + .15, farbe, achse='x')
        for i in range(1, 8):
            f = i / 8; yy = y + h + d * 1.3 - f * (h + h * ueber / (t - ueber)); m.quader((0, yy - .02, zm + q * t * f), (b + .3, .06, .07), KANTE_P if farbe == SCHIEFER else (.35, 0, 1))
    m.quader((0, y + h + d * .7, zm), (b + .34, .2, .28), farbe)


def gaube(m, x, y, z, b, h, farbe, tief=1.7):
    m.quader((x, y, z - tief / 2), (b, h, tief), PAPIER); fenster(m, x, y + .2, b - .5, h - .35, z, (1, 0), bank=False)
    for q in (1, -1): m.prisma([(x, y + h + b * .32), (x + q * (b / 2 + .15), y + h - .08), (x + q * (b / 2 + .15), y + h + .08), (x, y + h + b * .32 + .17)], z - tief, z + .2, farbe)
    m.prisma([(x - b / 2, y + h), (x + b / 2, y + h), (x, y + h + b * .32)], z - .1, z, PAPIER)


def haus_d():
    """Backstein, Traufe zur Strasse, Ziegeldach mit zwei Gauben, weisse Veranda"""
    m = Modell('haus_d'); b, zf = 6.8, 2.3; h = 5.6
    m.quader((0, 0, -.75), (b, h, 6.1), STEIN)
    for q in (1, -1): m.prisma([(-3.8, h), (zf, h), ((zf - 3.8) / 2, h + 2.7)], q * b / 2 - (.3 if q > 0 else 0), q * b / 2 + (.3 if q < 0 else 0), STEIN, achse='x')
    traufdach(m, b, h, 2.7, -3.8, zf, SCHIEFER); m.quader((0, h - .22, zf + .06), (b + .1, .22, .2), PAPIER)
    for x in (-1.75, 1.75): gaube(m, x, h + .35, zf - .55, 1.5, 1.05, SCHIEFER)
    veranda(m, 0, 5.8, .25, 2.7, zf, 1.5, 7); m.quader((0, 0, zf + .75), (6.0, .25, 1.6), PETROL)
    F = []
    for x in (-2.3, 0, 2.3): fenster(m, x, 3.75, 1.0, 1.35, zf, sturz=PAPIER); F.append((x - .7, x + .7, 3.4, 5.6))
    ziegel(m, 16, -3.2, 3.2, 3.3, 5.3, zf, F, 4); schornstein(m, 0, h + 2.1, -1.0, 1.5)
    for q in (1, -1):
        with m.an((q * b / 2, 0, 0), (0, q * 90, 0)):
            for x in (-1.4, 1.4): fenster(m, q * .75 + x, 1.2, .9, 1.3, 0); fenster(m, q * .75 + x, 3.8, .9, 1.3, 0)
            fenster(m, q * .75, h + .7, .8, .9, 0)
    return m.passend(7, 9.6, 8)


def haus_e():
    """weiss, flaches Dach mit Balustrade, runder Erker ueber zwei Stockwerke"""
    m = Modell('haus_e'); b, zf = 6.5, 2.7; h = 8.0
    m.quader((0, 0, -.65), (b, h, 6.7), PAPIER); m.quader((0, 0, -.65), (b + .1, .4, 6.8), PETROL)
    m.quader((0, h, -.6), (b + .5, .22, 7.2), PAPIER, fase=.05); m.quader((0, h - .1, -.6), (b + .2, .1, 6.95), PETROL)
    for i in range(15): m.drehkoerper([(.05, 0), (.1, .18), (.05, .52)], PAPIER, (-2.98 + i * .4257, h + .22, zf - .05), 5)
    m.quader((0, h + .74, zf - .05), (b + .1, .12, .3), PAPIER, fase=.02)
    for q in (1, -1): m.quader((q * (b / 2 - .12), h + .2, zf - .05), (.36, .8, .36), PAPIER, fase=.03); m.kugel((q * (b / 2 - .12), h + 1.14, zf - .05), .2, PETROL, 10, 6); m.quader((q * (b / 2 - .1), h + .22, -.9), (.2, .5, 6.3), PAPIER)
    r = 1.45; c = (0, zf + .12)                                                   # Erker
    def bog(R, y0, y1, f, **k): m.prisma([(c[0] + R * math.cos(math.radians(a)), c[1] + R * .85 * math.sin(math.radians(a))) for a in range(-4, 185, 21)], y0, y1, f, achse='y', **k)
    bog(r, 2.9, 7.55, PAPIER, glatt=40); bog(r + .12, 2.8, 3.0, PETROL, glatt=40); bog(r + .1, 5.0, 5.22, PAPIER, glatt=40); bog(r + .2, 7.5, 7.68, PAPIER, glatt=40); bog(r + .08, 7.68, 7.78, PETROL, glatt=40); bog(r * .7, 2.45, 2.8, PAPIER, glatt=40)
    for y in (3.45, 5.7):
        for a in (22, 56, 90, 124, 158):
            w = math.radians(a)
            with m.an((c[0] + r * math.cos(w), y, c[1] + r * .85 * math.sin(w)), (0, 90 - a, 0)): m.tafel((0, .62, -.06), .62, 1.3, DUNKEL, .1); m.tafel((0, .86, .04), .62, .05, PAPIER, .02); m.tafel((0, -.12, -.06), .66, .08, PETROL, .12)
    for q in (1, -1):
        for y in (3.5, 5.75): fenster(m, q * 2.4, y, .95, 1.4, zf)
    m.tafel((-1.95, 1.4, zf), 2.0, 2.2, PETROL, .08); m.tafel((-1.95, 1.5, zf + .08), 1.75, 1.75, DUNKEL, .01); m.tafel((1.95, 1.4, zf), 2.0, 2.2, PETROL, .08); m.tafel((1.95, 1.5, zf + .08), 1.75, 1.75, DUNKEL, .01)
    for q in (1, -1): m.tafel((q * 1.95, 1.5, zf + .09), .07, 1.75, PAPIER, .02); markise(m, q * 1.95, 2.75, 2.2, .9, zf + .08, ROT, 7, .5)
    tuer(m, 0, 1.1, 2.15, zf, PETROL)
    for q in (1, -1):
        for z in (-2.4,):
            with m.an((q * b / 2, 0, z + .9), (0, q * 90, 0)): [fenster(m, 0, y, .9, 1.35, 0) for y in (1.2, 3.6, 5.8)]
    return m.passend(7, 9.3, 8)


def haus_f():
    """Backstein, steiler Giebel mit weissen Lisenen, Vordach auf Saeulen, Ausleger"""
    m = Modell('haus_f'); b, zf = 6.6, 3.0; h = 5.2; g = 4.1
    m.quader((0, 0, -.45), (b, h, 6.9), STEIN); m.prisma([(-b / 2, h), (b / 2, h), (0, h + g)], zf - .3, zf, STEIN); satteldach(m, b, h, g, -3.95, zf - .02, ROT, .3)
    for q in (1, -1): m.prisma([(0, h + g + .1), (0, h + g - .22), (q * (b / 2 - .06), h - .1), (q * (b / 2 + .16), h - .1)], zf, zf + .14, PAPIER)
    for x in (-2.0, -.68, .68, 2.0): m.tafel((x, h + (g - abs(x) * g * 2 / b) / 2 - .1, zf), .14, g - abs(x) * g * 2 / b - .1, PAPIER, .06)
    for y in (h, h + 2.0): w = b * (1 - (y - h) / g); m.quader((0, y, zf + .03), (w, .13, .12), PAPIER)
    F = []
    for x in (-1.34, 0, 1.34): fenster(m, x, h + .5, .72, 1.05, zf, (0, 1), bank=False)
    fenster(m, 0, h + 2.35, .62, .8, zf, (0, 1), bank=False)
    for x in (-2.15, 0, 2.15): fenster(m, x, 3.2, 1.1, 1.4, zf, sturz=PAPIER); F.append((x - .7, x + .7, 3, 5))
    for x in (-2.15, 2.15): fenster(m, x, .95, 1.25, 1.45, zf, (2, 1)); F.append((x - .85, x + .85, .6, 2.7))
    tuer(m, 0, 1.2, 2.2, zf); m.quader((0, 2.62, zf + .5), (2.3, .16, 1.15), PAPIER, fase=.03); m.quader((0, 2.78, zf + .5), (2.0, .07, 1.0), PETROL)
    for x in (-.95, .95): m.zylinder((x, 0, zf + .88), .09, 2.62, PAPIER, seiten=8)
    m.rohr((2.95, 3.0, zf), (2.95, 3.0, zf + .85), .035, PETROL, 5)                   # Nasenschild: Anker
    m.zylinder((2.91, 2.56, zf + .5), .37, .08, PETROL, achse='x', seiten=20)
    for q, x in ((1, 2.995), (-1, 2.905)): m.rohr((x, 2.8, zf + .5), (x, 2.36, zf + .5), .025, PAPIER, 4); m.schlauch([(x, 2.5, zf + .3), (x, 2.37, zf + .4), (x, 2.34, zf + .5), (x, 2.37, zf + .6), (x, 2.5, zf + .7)], .025, PAPIER, 4); m.rohr((x, 2.7, zf + .4), (x, 2.7, zf + .6), .02, PAPIER, 4)
    ziegel(m, 40, -3.1, 3.1, .3, 5.0, zf, F + [(-1.2, 1.2, 0, 3)], 9); schornstein(m, 1.4, 7.6, -2.4, 1.5); schornstein(m, -1.4, 7.6, .4, 1.5)
    for q in (1, -1):
        for z in (-2.6, .1):
            with m.an((q * b / 2, 0, z), (0, q * 90, 0)): fenster(m, 0, 1.0, .9, 1.3, 0); fenster(m, 0, 3.3, .9, 1.3, 0)
    return m.passend(7, 9.6, 8)


# ================================================================ Tuerme
def leuchtturm_alt():
    m = Modell('leuchtturm_alt'); n = 8
    prof = [(3.95, 0), (3.95, 1.1), (3.7, 1.3), (3.45, 8), (3.6, 8.05), (3.6, 8.5), (3.35, 8.6), (3.1, 16), (3.25, 16.05), (3.25, 16.5), (3.0, 16.6), (2.8, 22.6), (3.0, 22.8), (3.35, 23.6), (3.35, 24.0), (2.0, 24.0)]
    f = [FUGE, FUGE, STEIN, PAPIER, PAPIER, PAPIER, STEIN, PAPIER, PAPIER, PAPIER, STEIN, STEIN, PAPIER, PAPIER, PETROL]
    m.drehkoerper(prof, f, seiten=n, glatt=20)
    reling(m, [(3.15 * math.sin(2 * math.pi * (i + .5) / 8), 24.0, 3.15 * math.cos(2 * math.pi * (i + .5) / 8)) for i in range(9)], 1.1, 1.25, .05, PETROL, 2)
    m.drehkoerper([(1.95, 24), (1.9, 26.2), (2.05, 26.3), (2.05, 26.5)], [STEIN, PAPIER, PAPIER], seiten=n, glatt=20)
    l = m.knoten('turmlicht', (0, 26.5, 0)); l.drehkoerper([(1.55, 0), (1.55, 1.9)], DUNKEL, seiten=n, glatt=20)
    for i in range(n): a = 2 * math.pi * (i + .5) / n; m.rohr((1.62 * math.sin(a), 26.5, 1.62 * math.cos(a)), (1.62 * math.sin(a), 28.4, 1.62 * math.cos(a)), .07, PAPIER, 4)
    m.drehkoerper([(1.62, 27.4), (1.66, 27.4), (1.66, 27.5), (1.62, 27.5)], PAPIER, seiten=n)
    m.drehkoerper([(2.0, 28.4), (1.9, 28.6), (1.25, 29.5), (.35, 30.05), (0, 30.1)], [PETROL, KANTE_P, PETROL, PETROL], seiten=n, glatt=20); m.kugel((0, 30.25, 0), .22, ROT, 8, 5); m.rohr((0, 30.3, 0), (0, 31, 0), .05, PETROL, 4)
    for y, r, ws in ((4.5, 3.57, (0, 180)), (11.5, 3.27, (0, 90, 270)), (19.5, 2.9, (0, 90, 180, 270)), (13.7, 3.18, (45, 225)), (6.3, 3.5, (315, 135))):
        for w in ws:
            with m.an((r * .924 * math.sin(math.radians(w)), 0, r * .924 * math.cos(math.radians(w))), (0, w, 0)): fenster(m, 0, y, .62, 1.3, 0, (0, 1), bogen=True, bank=False)
    with m.an((0, 0, 3.6)): tuer(m, 0, 1.2, 2.3, 0)
    for k, w in enumerate(range(0, 360, 45)):
        for y0, r in ((2.2, 3.62), (9.5, 3.3), (17.5, 2.95)):
            with m.an((r * .924 * math.sin(math.radians(w)), 0, r * .924 * math.cos(math.radians(w))), (-.9, w, 0)): ziegel(m, 5, -1.0, 1.0, y0, y0 + 4.6, .03, [(-.6, .6, 0, 30)], k * 7 + int(y0))
    return m.passend(8, 31, 8)


def maritim():
    """schlanke Scheibe, umlaufende Balkonbaender; ganz oben das Leuchtfeuer"""
    m = Modell('maritim'); b, t = 24.2, 17.2; n = 34; y0 = 9; dy = 2.95
    m.quader((0, 0, 0), (25, 4.6, 18), DUNKEL); m.quader((0, 4.2, 0), (25, 1.2, 18), PAPIER); m.quader((0, 5.4, 0), (b - 3, 3.6, t - 3), DUNKEL)
    m.quader((0, 5, 0), (b - 1.7, y0 + n * dy - 5, t - 1.7), DUNKEL)
    for i in range(n): m.quader((0, y0 + i * dy, 0), (b, 1.28, t), PAPIER)
    H = y0 + n * dy
    for x in (-b / 2 + .1, -b / 6, b / 6, b / 2 - .1):
        for z in (-t / 2 + .1, t / 2 - .1): m.quader((x, y0, z), (.7, H - y0, .7), PAPIER)
    for q in (1, -1): m.quader((q * (b / 2 - .55), y0, 0), (1.12, H - y0, 4.4), PAPIER)
    m.quader((0, H, 0), (b, 1.5, t), PAPIER); m.quader((0, H + 1.5, 0), (b - 4, 3.6, t - 4), PETROL); m.quader((0, H + 5.1, 0), (b - 3.4, .7, t - 3.4), PAPIER)
    m.quader((-5, H + 5.8, 0), (6, 1.9, 6), PAPIER); f = m.knoten('maritimfeuer', (7, H + 5.8, 0)); f.zylinder((0, 0, 0), 1.0, 1.7, ROT, seiten=12); m.zylinder((7, H + 7.5, 0), 1.3, .35, PETROL, seiten=12); m.rohr((-5, H + 7.6, 0), (-5, H + 13, 0), .16, PETROL, 5)
    return m.passend(25, 119, 18)


def molenfeuer():
    m = Modell('molenfeuer')
    m.drehkoerper([(1.0, 0), (1.0, .5), (.8, .62), (.8, .9), (.62, 1.0), (.58, 3.1), (.55, 5.2), (.52, 7.3), (.5, 8.7), (.86, 9.0), (.9, 9.0), (.9, 9.14), (.42, 9.14)], [PETROL, PETROL, PETROL, PETROL, PAPIER, ROT, PAPIER, ROT, PAPIER, PETROL, PETROL, PETROL], seiten=20, glatt=30)
    reling(m, [(.84 * math.sin(2 * math.pi * i / 10), 9.14, .84 * math.cos(2 * math.pi * i / 10)) for i in range(11)], .85, .55, .025, PETROL, 2)
    l = m.knoten('molenlicht', (0, 9.14, 0)); l.zylinder((0, 0, 0), .4, 1.15, DUNKEL, seiten=12)
    for i in range(6): a = 2 * math.pi * i / 6; m.rohr((.43 * math.sin(a), 9.14, .43 * math.cos(a)), (.43 * math.sin(a), 10.3, .43 * math.cos(a)), .03, PAPIER, 4)
    m.drehkoerper([(.6, 10.28), (.56, 10.38), (.32, 10.78), (.0, 10.9)], [ROT, ROT, ROT], seiten=16); m.kugel((0, 10.95, 0), .1, ROT, 8, 5); m.rohr((0, 11, 0), (0, 12, 0), .025, PETROL, 4)
    with m.an((0, .5, .62)): m.tafel((0, 1.0, -.1), .6, 1.7, PETROL, .16, r=.1); m.tafel((0, 1.35, .06), .25, .3, PAPIER, .02, r=.05)
    for i in range(24): m.rohr((-.14, 2.6 + i * .27, -.62 + i * .0045), (.14, 2.6 + i * .27, -.62 + i * .0045), .016, PETROL, 3)
    for q in (1, -1): m.rohr((q * .14, 2.4, -.63), (q * .14, 9.1, -.52), .02, PETROL, 3)
    return m.passend(2, 12, 2)


# ================================================================ Passat
def passat():
    """Viermastbark am Liegeplatz, Segel geborgen. Wasserlinie y = 4."""
    m = Modell('passat'); L = 98; o = lambda s: 11 + 3.0 * max(0, (s - .55) / .45) ** 2 + 1.6 * max(0, (.35 - s) / .35) ** 2
    R = Rumpf(L, 14.4, o, steven=(.90, 1.04), wasser=4, kimm=3.6, voll=(.62, .74), spitz=(1.5, 2.3), spiegel=.45, heckrund=.26, heck=.05)
    ho = lambda s: [0, .5, 1.6, 4, 4.9, 4.9 + (o(s) - 4.9) * .5, o(s) - 1.25, o(s) - .55, o(s)]
    R.bauen(m, [0, .02, .05, .1, .16, .24, .36, .5, .62, .7, .77, .83, .88, .92, .955, .98, 1], ho, [(.35, 0, 1)] * 3 + [PAPIER, PETROL, PETROL, PAPIER, PETROL], PAPIER, lambda s: 1.1 if .2 < s < .82 else .1)
    R.leiste(m, lambda s: o(s), 0, 1, .16, PAPIER, 26)
    dk = lambda x: o((x + L / 2) / L)
    # Aufbauten
    for x, l, b, h in ((30, 9, 7, 2.6), (4, 13, 8, 2.8), (-20, 8, 6.5, 2.7)):
        y = dk(x) - 1.2; m.quader((x, y, 0), (l, h, b), PAPIER); m.quader((x, y + h, 0), (l + .7, .3, b + .7), PETROL)
        for q in (1, -1):
            for i in range(int(l / 2.2)): m.tafel((x - l / 2 + 1.4 + i * 2.2, y + h * .58, q * b / 2 - (0 if q > 0 else .08)), 1.0, .9, DUNKEL, .08)
    m.quader((-41, dk(-41) - .1, 0), (7, 2.3, 5.5), PAPIER); m.quader((-41, dk(-41) + 2.2, 0), (7.6, .3, 6.1), PETROL)
    for x in (17, -8.5): m.quader((x, dk(x) - 1.2, 0), (5, 1.0, 5), PETROL); 
    for x in (30, 4, 4.01): 
        for q in (1, -1): 
            if x != 4.01: m.loft([[(x + u, dk(x) + 1.95 + .7, q * 2.2 + w), (x + u, dk(x) + 1.7, q * 2.2 + w * .4), (x + u, dk(x) + 1.7, q * 2.2 - w * .4), (x + u, dk(x) + 1.95 + .7, q * 2.2 - w)] for u, w in ((-3.4, .3), (-2, 1), (2, 1), (3.4, .1))], PAPIER)
    # Galionsspriet
    sp0, sp1 = Vector((46, 13.4, 0)), Vector((65.6, 19.6, 0)); m.schlauch([sp0, sp1], .42, PAPIER, 6, r2=.18)
    for a in (.55, .8, 1): p = sp0.lerp(sp1, a); m.rohr(p, (50, 9.6, 0), .05, PETROL, 3, kappen=False)
    # Masten: drei mit Rahen, einer mit Gaffeln
    T = .055; tops = []
    for mi, x in enumerate((31.5, 9.5, -13)):
        y = dk(x) - 1.2; H = 56 if mi == 1 else 54.5; nei = -.9 - .25 * mi
        P = lambda h, x=x, y=y, nei=nei, H=H: Vector((x + nei * (h - y) / (H - y), h, 0))
        m.schlauch([P(y), P(26)], .46, PAPIER, 8); m.schlauch([P(25), P(41)], .32, PAPIER, 6); m.schlauch([P(40), P(H)], .22, PAPIER, 6, r2=.1)
        for h in (25.4, 40.2): m.quader(tuple(P(h)), (2.0, .25, 3.4 if h < 30 else 2.0), PETROL)
        rahen = ((19, 14.6, .30), (25.2, 13.6, .27), (29.6, 12.8, .25), (35.2, 11.2, .22), (39.6, 10.2, .2), (45.6, 8.4, .17))
        for h, w, r in rahen:
            c = P(h) + Vector((.65, 0, 0)); 
            for q in (1, -1): m.schlauch([c, c + Vector((0, 0, q * w))], r, PETROL, 5, r2=r * .45)
            for q in (1, -1): m.schlauch([c + Vector((.15, .5, q * .5)), c + Vector((.15, .52, q * w * .5)), c + Vector((.12, .22, q * w * .88))], .52 * r / .25, PAPIER, 5, r2=.16)    # beschlagenes Segel
            for q in (1, -1): m.rohr(c + Vector((0, 0, q * w * .94)), P(min(H - 1, h + w * .42)), .035, PETROL, 3, kappen=False)      # Toppnant
        for q in (1, -1):                                                                 # Wanten und Webeleinen
            fuss = [Vector((x - 3.4 + i * 1.05, y + 1.0, q * (R.bei_x(x - 3 + i, y)[2] - .15))) for i in range(5)]; kopf = P(25.2) + Vector((0, 0, q * 1.4))
            for f in fuss: m.rohr(f, kopf, T, PETROL, 3, kappen=False)
            for j in range(1, 8): t = j / 8.5; m.rohr(fuss[0].lerp(kopf, t), fuss[-1].lerp(kopf, t), .035, PETROL, 3, kappen=False)
            for i in range(3): m.rohr(kopf + Vector((-.7 + i * .7, 0, .2 * q)), P(40.2) + Vector((0, 0, q * .8)), .045, PETROL, 3, kappen=False)
            for h, dx in ((40.4, -5.2), (H - 1.5, -6.6)): m.rohr(P(h), (x + dx, y + 1, fuss[0].z), .045, PETROL, 3, kappen=False)                                  # Pardunen
        tops.append(P)
    xb = -34; yb = dk(xb) - .2; B = lambda h: Vector((xb - 1.6 * (h - yb) / 34, h, 0)); m.schlauch([B(yb), B(28)], .42, PAPIER, 8); m.schlauch([B(27), B(49.5)], .27, PAPIER, 6, r2=.1); m.quader(tuple(B(27.5)), (1.8, .25, 2.8), PETROL)
    m.schlauch([B(17.5) + Vector((-.4, 0, 0)), (-51.5, 18.6, 0)], .28, PETROL, 6, r2=.18)
    for h, l, st in ((25, 11, 5), (32.5, 9.5, 5.5)): m.schlauch([B(h) + Vector((-.4, 0, 0)), B(h) + Vector((-l, st, 0))], .22, PETROL, 5, r2=.1); m.rohr(B(h) + Vector((-l, st, 0)), B(min(49, h + 10)), .035, PETROL, 3, kappen=False)
    for q in (1, -1):
        fuss = [Vector((xb - 3 + i * 1.1, yb + .3, q * (R.bei_x(xb - 3 + i, yb)[2] - .15))) for i in range(4)]; kopf = B(27.4) + Vector((0, 0, q * 1.2))
        for f in fuss: m.rohr(f, kopf, T, PETROL, 3, kappen=False)
        for j in range(1, 7): m.rohr(fuss[0].lerp(kopf, j / 7.5), fuss[-1].lerp(kopf, j / 7.5), .035, PETROL, 3, kappen=False)
        m.rohr(kopf, B(41), .045, PETROL, 3, kappen=False); m.rohr(B(48.5), (xb - 7, yb + .3, fuss[0].z * .95), .045, PETROL, 3, kappen=False)
    # Stage
    for h, a in ((25.6, .22), (32, .5), (40.4, .75), (53, .99)): m.rohr(tops[0](h), sp0.lerp(sp1, a), T, PETROL, 3, kappen=False)
    for v, w in ((1, 0), (2, 1)):
        for h0, h1 in ((25.6, None), (40.4, 25.4), (54, 40.4)): z1 = tops[w](h1) if h1 else Vector((tops[w](14).x - 2, dk(tops[w](14).x) - .5, 0)); m.rohr(tops[v](h0), z1, T, PETROL, 3, kappen=False)
    for h0, h1 in ((27.4, None), (39, 25.4), (48.5, 40.4)): z1 = tops[2](h1) if h1 else Vector((-15.5, dk(-15.5), 0)); m.rohr(B(h0), z1, T, PETROL, 3, kappen=False)
    for i, f in enumerate((PAPIER, ROT)): m.loft([[(-52.0 - 3.6 * j / 4, dk(-49) + 4.3 - i * 1.1 + dy + .25 * math.sin(j * 1.3), .35 * math.sin(j * 1.6)) for j in range(5)] for dy in (0, -1.1)], f, zu=False, geschlossen=False)
    m.rohr((-49, dk(-49), 0), (-52.1, dk(-49) + 4.8, 0), .09, PAPIER, 4)
    return m.passend(115, None, None)


# ================================================================ Fahrzeuge
def rad(m, x, z, r, b, farbe=PETROL):
    with m.an((x, r, z), (90 if z > 0 else -90, 0, 0)):
        m.drehkoerper([(r * .7, -b), (r, -b * .85), (r, -.12 * b), (r * .9, 0), (r * .62, 0), (r * .56, -.02), (0, -.02)], [farbe, farbe, KANTE_P, farbe, PAPIER, PAPIER], seiten=18, glatt=35)
        m.kugel((0, -.02, 0), (r * .22, r * .12, r * .22), PETROL, 8, 4)


def bus():
    m = Modell('bus'); l, h, b = 11, 3, 2.42
    prof = [(-5.45, .55), (-5.5, .9), (-5.42, 2.2), (-5.15, 2.68), (-4.8, 2.82), (4.45, 2.82), (4.85, 2.66), (5.18, 1.72), (5.46, 1.42), (5.5, .8), (5.4, .55)]
    m.prisma(prof, -b / 2, b / 2, PAPIER, fase=.13, segmente=2, glatt=40)
    for q in (1, -1):
        with m.an((0, 0, q * b / 2), (0, 0 if q > 0 else 180, 0)):
            m.tafel((0, 1.17, -.02), 10.72, .16, ROT, .04); m.tafel((0, .98, -.02), 10.8, .07, PETROL, .04); m.tafel((0, .56, -.05), 10.6, .1, PETROL, .07)
            v = q                                                                   # Bug liegt bei +X
            for i in range(7): m.tafel((v * (-4.45 + i * 1.2), 1.88, -.02), 1.08, .92, DUNKEL, .045, r=.12); m.tafel((v * (-4.45 + i * 1.2), 2.1, .025), 1.08, .035, PAPIER, .01)
            if q > 0:
                m.tafel((4.05, 1.5, -.02), .92, 2.05, PETROL, .05, r=.1); m.tafel((4.05, 1.5, .03), .8, 1.93, PAPIER, .01, r=.08); m.tafel((3.86, 1.62, .04), .3, 1.5, DUNKEL, .01, r=.05); m.tafel((4.24, 1.62, .04), .3, 1.5, DUNKEL, .01, r=.05)
            else: m.tafel((v * 4.1, 1.88, -.02), 1.05, .92, DUNKEL, .045, r=.12)
            for i in range(3): m.tafel((v * (-1.6 + i * 1.45), .78, -.02), 1.3, .26, PAPIER, .035, r=.03); m.tafel((v * (-1.6 + i * 1.45), .86, .015), .2, .03, PETROL, .01)
        for x in (-3.3, 3.0):
            m.prisma([(x + .66 * math.cos(math.radians(a)), .52 + .62 * math.sin(math.radians(a))) for a in range(0, 181, 15)] + [(x - .66, .45), (x + .66, .45)], q * b / 2 - .06, q * b / 2 + .035, PETROL); rad(m, x, q * (b / 2 + .04), .5, .3)
    # Frontscheibe schraeg, geteilt
    a = math.atan2(.33, .94)
    with m.an((5.02, 2.19, 0), (0, 90, 0)):
        with m.an((0, 0, .02), (-math.degrees(a), 0, 0)):
            for q in (1, -1): m.tafel((q * .54, 0, -.02), 1.02, .9, DUNKEL, .04, r=.1); m.rohr((q * .2, -.42, .04), (q * .5, .1, .04), .012, PAPIER, 3)
    with m.an((5.49, 0, 0), (0, 90, 0)):
        for q in (1, -1): m.prisma(kreis(.15, 16, (q * .85, 1.05)), -.06, .03, PETROL); m.prisma(kreis(.11, 16, (q * .85, 1.05)), .03, .045, PAPIER); m.prisma(kreis(.055, 10, (q * .53, 1.0)), -.06, .03, ROT)
        m.tafel((0, 1.05, -.06), .7, .28, PETROL, .08, r=.04); [m.tafel((0, .96 + i * .06, .02), .62, .02, PAPIER, .01) for i in range(4)]
        m.quader((0, .5, -.05), (2.3, .2, .16), PETROL, fase=.03, kante=KANTE_P); m.tafel((0, .6, .03), .5, .11, PAPIER, .01)
    with m.an((-5.47, 0, 0), (0, -90, 0)):
        m.tafel((0, 2.0, -.02), 1.9, .75, DUNKEL, .06, r=.12); m.quader((0, .5, 0), (2.3, .2, .14), PETROL, fase=.03, kante=KANTE_P)
        for q in (1, -1): m.tafel((q * .95, 1.05, -.02), .16, .36, ROT, .05, r=.03)
        m.tafel((0, .85, -.02), 1.3, .5, PETROL, .035, r=.04); [m.tafel((0, .7 + i * .1, .015), 1.15, .035, PAPIER, .01) for i in range(4)]
    m.tafel((0, 0, 0), .01, .01, PAPIER, .01)
    m.quader((-1.5, 2.8, 0), (5.2, .1, 1.7), PETROL, fase=.03, kante=KANTE_P); m.quader((3.2, 2.8, 0), (.8, .13, .8), PAPIER, fase=.04)
    for q in (1, -1): m.schlauch([(5.0, 2.55, q * 1.15), (5.35, 2.6, q * 1.3), (5.4, 2.35, q * 1.32)], .022, PETROL, 4); m.quader((5.4, 2.05, q * 1.32), (.05, .32, .18), PETROL)
    return m.passend(11, 3, None)


def auto(name, prof, dach, farbe, kombi):
    """prof: Seitenansicht (x,y) der Karosserie; dach: Umriss der Kabine"""
    m = Modell(name); b = 1.62; ka = {PETROL: KANTE_P, PAPIER: PAPIER, ROT: (0, 0, .5)}[farbe]
    m.prisma(prof, -b / 2, b / 2, farbe, fase=.09, segmente=1, kante=ka, glatt=30)
    zz = lambda y: b / 2 - .07 - (y - dach[0][1]) * .26
    m.loft([[(x, y, q * zz(y)) for x, y in dach] for q in (1, -1)], PAPIER if farbe != PAPIER else PAPIER, glatt=30)
    mx = sum(x for x, _ in dach) / len(dach); my = sum(y for _, y in dach) / len(dach)
    ys = [y for _, y in dach]; y0, y1 = min(ys) + .06, max(ys) - .09
    def kante_x(y, vorn):
        best = []
        for (xa, ya), (xb, yb) in zip(dach, dach[1:] + dach[:1]):
            if min(ya, yb) <= y <= max(ya, yb) and abs(ya - yb) > 1e-6: best.append(xa + (xb - xa) * (y - ya) / (yb - ya))
        return max(best) if vorn else min(best)
    for q in (1, -1):
        teile = 3 if kombi else 2
        for i in range(teile):
            def X(y, f): a, c = kante_x(y, False) + .11, kante_x(y, True) - .11; return a + (c - a) * f
            f0, f1 = i / teile + .015, (i + 1) / teile - .015
            m.flaeche([(X(y, f), y, q * (zz(y) + .012)) for y, f in ((y0, f0), (y0, f1), (y1, f1), (y1, f0))], DUNKEL)
        m.tafel((-.05, .5, q * b / 2 - (.0 if q > 0 else .012)), 2.0, .025, PAPIER if farbe == PETROL else PETROL, .012)
        m.tafel((mx - .02, .74, q * b / 2 - (0 if q > 0 else .012)), .016, .42, PAPIER if farbe == PETROL else PETROL, .012); m.tafel((mx + .16, .84, q * b / 2 - (0 if q > 0 else .03)), .14, .03, PAPIER if farbe == PETROL else PETROL, .03)
        for x in (-1.24, 1.28): m.prisma([(x + .37 * math.cos(math.radians(a)), .3 + .37 * math.sin(math.radians(a))) for a in range(0, 181, 20)], q * b / 2 - .05, q * b / 2 + .012, KANTE_P if farbe == PETROL else PETROL); rad(m, x, q * (b / 2 + .02), .31, .2)
    for vorn in (True, False):                                                  # Front- und Heckscheibe
        P = [(kante_x(y, vorn) + (.014 if vorn else -.014), y, w * (zz(y) - .1)) for y, w in ((y0, 1), (y0, -1), (y1, -1), (y1, 1))]; m.flaeche(P, DUNKEL)
    xv = max(x for x, _ in prof); xh = min(x for x, _ in prof)
    with m.an((xv, 0, 0), (0, 90, 0)):
        m.tafel((0, .62, -.03), 1.1, .17, PETROL if farbe != PETROL else PAPIER, .04, r=.02)
        for q in (1, -1): m.prisma(kreis(.105, 14, (q * .62, .62)), -.05, .03, PAPIER); m.prisma(kreis(.07, 14, (q * .62, .62)), .03, .036, KANTE_P)
        m.quader((0, .36, .0), (1.64, .1, .12), PAPIER, fase=.025); m.tafel((0, .41, .06), .42, .085, PAPIER, .012); m.tafel((0, .41, .072), .34, .035, PETROL, .002)
    with m.an((xh, 0, 0), (0, -90, 0)):
        for q in (1, -1): m.tafel((q * .62, .64, -.03), .22, .15, ROT, .045, r=.02)
        m.quader((0, .36, .0), (1.64, .1, .12), PAPIER, fase=.025); m.tafel((0, .55, -.03), .42, .09, PAPIER, .045)
    return m


def auto_a():
    return auto('auto_a', [(-2.0, .3), (-2.03, .6), (-1.95, .86), (-1.1, .92), (1.0, .92), (1.95, .82), (2.03, .6), (2.0, .3)], [(-1.45, .88), (-.95, 1.4), (.25, 1.4), (.88, .88)], PETROL, False).passend(4.2, 1.4, None)


def auto_b():
    m = auto('auto_b', [(-2.05, .3), (-2.08, .6), (-2.04, .9), (-1.1, .93), (1.0, .93), (1.92, .84), (2.03, .6), (2.0, .3)], [(-1.98, .88), (-1.78, 1.42), (.3, 1.42), (.9, .88)], ROT, True)
    for q in (1, -1): m.rohr((-1.5, 1.52, q * .5), (.1, 1.52, q * .5), .018, PETROL, 4)                                   # Dachtraeger mit Koffer
    for x in (-1.3, -.7, -.1): m.rohr((x, 1.52, -.52), (x, 1.52, .52), .016, PETROL, 4); [m.rohr((x, 1.4, q * .5), (x, 1.52, q * .5), .016, PETROL, 4) for q in (1, -1)]
    m.quader((-.95, 1.535, .05), (.8, .2, .55), PETROL, fase=.025, kante=KANTE_P); m.quader((-.2, 1.535, -.1), (.5, .16, .42), PAPIER, fase=.02)
    return m.passend(4.3, 1.75, None)


# ================================================================ Kai
def gangway():
    m = Modell('gangway')
    for q in (1, -1): m.quader((q * .5, .0, 0), (.07, .16, 5), PETROL, fase=.012, kante=KANTE_P)
    m.quader((0, .1, 0), (.96, .035, 4.96), PAPIER)
    for i in range(14): m.quader((0, .135, -2.3 + i * .354), (.94, .022, .05), PETROL)
    for q in (1, -1):
        for k, r in ((1.0, .024), (.58, .014)): m.rohr((q * .55, k - .024, -2.45), (q * .55, k - .024, 2.45), r, PAPIER, 6)
        for i in range(6): m.rohr((q * .55, .06, -2.4 + i * .96), (q * .55, .976, -2.4 + i * .96), .019, PAPIER, 6)
        m.netz([(q * .562, y, -2.35 + 4.7 * j / 1) for y in (.28, .86) for j in (0, 1)], [(0, 1, 3, 2)], PAPIER, geschlossen=False)
        for i in range(6): z = -2.0 + i * .8; m.flaeche([(q * .57, .30, z - .28), (q * .57, .30, z + .02), (q * .57, .84, z + .28), (q * .57, .84, z - .02)], ROT)
    for z in (-2.42, 2.42): m.zylinder((-.42, .06, z), .055, .84, PETROL, achse='x', seiten=10)
    return m.passend(1.2, 1, 5)


def poller():
    m = Modell('poller')
    m.drehkoerper([(.34, 0), (.34, .05), (.24, .09), (.175, .2), (.17, .38), (.26, .47), (.29, .52), (.29, .58), (.22, .64), (0, .66)], [PETROL, KANTE_P, PETROL, PETROL, PETROL, PETROL, KANTE_P, PETROL, PETROL], seiten=20, glatt=45)
    for i in range(6): a = 2 * math.pi * i / 6; m.zylinder((.29 * math.cos(a), .05, .29 * math.sin(a)), .025, .025, PAPIER, seiten=6)
    m.schlauch([(.21 * math.cos(a), .17 + .012 * a, .21 * math.sin(a)) for a in [2 * math.pi * i / 14 for i in range(33)]], .036, PAPIER, 6)
    m.schlauch([(.2, .34, .08), (.3, .2, .3), (.42, .045, .55), (.6, .04, .85)], .036, PAPIER, 6)
    return m


def laterne():
    """Knoten leuchte: Glaskugeln"""
    m = Modell('laterne'); m.drehkoerper([(.17, 0), (.17, .1), (.11, .18), (.1, .9), (.065, 1.0), (.045, 4.1), (.045, 4.35)], [PETROL, KANTE_P, PETROL, PETROL, PETROL, PETROL], seiten=12, glatt=40)
    m.ring((0, 1.05, 0), .075, .03, PAPIER, 12, 5, achse='y'); l = m.knoten('leuchte', (0, 4.35, 0))
    for q in (1, -1):
        m.schlauch([(0, 3.8, 0), (q * .25, 4.02, 0), (q * .52, 4.08, 0), (q * .6, 4.0, 0)], .028, PETROL, 6); m.drehkoerper([(.05, 0), (.13, -.05), (.14, -.09)], PETROL, (q * .6, 4.02, 0), 12); l.kugel((q * .6, -.52, 0), .19, PAPIER, 14, 8)
    m.drehkoerper([(.05, 4.35), (.13, 4.38), (.13, 4.42)], PETROL, seiten=12); l.kugel((0, .23, 0), .2, PAPIER, 14, 8)
    return m


def zollbude():
    m = Modell('zollbude'); b, t, zf = 2.7, 2.1, .95
    m.quader((0, 0, -.1), (b + .1, .14, t + .1), PETROL); m.quader((0, .14, -.1), (b, 2.08, t), PAPIER, fase=.03)
    for i in range(9):
        for q in (1, -1): m.tafel((-b / 2 + .15 + i * .3, .6, zf - (.0 if q > 0 else t + .012)), .025, .85, PETROL, .012)                  # Bretterfugen
    m.quader((0, 2.24, 0), (3.0, .16, 2.5), PETROL, fase=.03, kante=KANTE_P); m.quader((0, 2.18, 0), (2.9, .07, 2.4), PAPIER)
    fenster(m, -.55, 1.15, 1.15, .95, zf, (1, 0)); m.quader((-.55, 1.0, zf + .16), (1.4, .05, .32), PETROL); 
    m.tafel((.85, 1.17, zf - .03), .82, 2.03, PETROL, .07); m.tafel((.85, 1.17, zf + .04), .7, 1.9, PAPIER, .02); m.tafel((.85, 1.55, zf + .06), .44, .75, DUNKEL, .012); m.kugel((.6, 1.05, zf + .08), .035, ROT, 8, 5)
    m.quader((-.45, 2.36, 1.12), (1.5, .4, .07), ROT, fase=.012, kante=(0, 0, .5)); m.tafel((-.45, 2.56, 1.155), 1.38, .29, PAPIER, .003); m.tafel((-.45, 2.56, 1.158), 1.33, .24, ROT, .003)
    m.text('ZOLL', .19, PAPIER, lambda x, y: (-.45 + x, 2.468 + y, 1.164), weite=1.3)
    for q in (1, -1):
        with m.an((q * b / 2, 0, -.1), (0, q * 90, 0)): fenster(m, 0, 1.15, 1.1, .95, 0, (1, 0))
    # Schlagbaumstange, hochgestellt an der Ecke; Runddeckel "Halt"
    for i in range(6): m.rohr((1.42, .15 + i * .38, zf + .12), (1.42, .15 + (i + 1) * .38, zf + .12), .042, ROT if i % 2 == 0 else PAPIER, 8)
    with m.an((-1.42, 0, zf + .08)): m.rohr((0, 0, 0), (0, 1.75, 0), .022, PETROL, 6); m.prisma(kreis(.26, 24, (0, 1.9)), .0, .025, ROT); m.prisma(kreis(.19, 24, (0, 1.9)), .025, .03, PAPIER); m.tafel((0, 1.9, .03), .3, .035, PETROL, .004)
    m.rohr((-.9, 2.3, -.6), (-.9, 2.8, -.6), .06, PETROL, 8)
    return m.passend(3, 2.8, 2.5)


def laub(m, mitte, r, saat, stauch=.85):
    """Laubballen: dunkel, die lichtzugewandten Buckel gerastert"""
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1); rn = random.Random(saat); licht = Vector((-.5, .8, .5)).normalized()
    for v in bm.verts: v.co *= 1 + rn.uniform(-.1, .1)
    bm.normal_update()
    for f in bm.faces: f.material_index = 1 if f.normal.dot(licht) + rn.uniform(-.2, .2) > .72 else 0
    with m.an(mitte, skala=(r, r * stauch, r)): m._fertig(bm, [PETROL, (.42, 0, 0)], glatt=75)


def baum():
    m = Modell('baum'); 
    m.schlauch([(0, 0, 0), (.04, .8, 0), (-.03, 1.7, .02), (0, 2.6, 0)], .17, BRAUN, 8, r2=.1)
    for a, l in ((20, .9), (140, .8), (255, .85)): m.schlauch([(0, 1.7, 0), (l * .5 * math.cos(math.radians(a)), 2.2, l * .5 * math.sin(math.radians(a))), (l * math.cos(math.radians(a)), 2.8, l * math.sin(math.radians(a)))], .08, BRAUN, 5, r2=.04)
    for i, (x, y, z, r) in enumerate(((0, 3.5, 0, 1.25), (-.95, 3.1, .35, .85), (.95, 3.05, .2, .9), (.1, 3.0, .95, .8), (.0, 3.1, -.95, .85), (-.45, 4.3, .15, .85), (.55, 4.2, -.1, .85), (.05, 4.75, .05, .6))): laub(m, (x, y, z), r, i)
    m.quader((0, 0, 0), (1.1, .1, 1.1), PAPIER, fase=.02); m.quader((0, .1, 0), (.9, .015, .9), PETROL)
    return m


def moewe():
    """Spannweite 1.3; Knoten fluegel_links / fluegel_rechts drehen um Z an der Schulter. Kopf nach +Z."""
    m = Modell('moewe')
    m.loft([[(r * math.cos(2 * math.pi * j / 10), y + r * .95 * math.sin(2 * math.pi * j / 10), z) for j in range(10)] for z, y, r in ((-.24, .14, .012), (-.17, .13, .045), (-.05, .115, .078), (.06, .12, .08), (.14, .145, .055), (.19, .17, .05), (.235, .175, .045), (.265, .172, .015))], PAPIER, glatt=80)
    m.loft([[(x, .17 + dy, z) for x, dy in ((-.012, 0), (0, .012), (.012, 0), (0, -.012))] for z in (.255, .285)] + [[(x * .6, .163 + dy * .6, .315) for x, dy in ((-.012, 0), (0, .012), (.012, 0), (0, -.012))]], ROT)
    for q in (1, -1): m.kugel((q * .037, .188, .222), .0085, PETROL, 6, 4); m.schlauch([(q * .025, .05, -.08), (q * .02, .035, -.2)], .006, ROT, 4)
    m.netz([(-.03, .135, -.18), (.03, .135, -.18), (.075, .14, -.33), (0, .14, -.35), (-.075, .14, -.33)], [(0, 1, 2, 3, 4)], PAPIER, geschlossen=False)
    for name, q in (('fluegel_rechts', 1), ('fluegel_links', -1)):
        f = m.knoten(name, (q * .055, .165, .03))
        S = [(0, 0, .085, -.095), (.14, .05, .11, -.08), (.29, .075, .10, -.075), (.43, .06, .05, -.09), (.52, .04, .0, -.105), (.60, .02, -.07, -.12)]
        F = [PAPIER, (.18, 0, 0), PETROL]
        f.loft([[(q * x, y, v), (q * x, y + .014, v * .4 + h * .6), (q * x, y + .002, h), (q * x, y - .006, v * .4 + h * .6)] for x, y, v, h in S], F, indizes=lambda i, j: 2 if i >= 3 else 0, glatt=60)
    return m


def kutter():
    """Niendorfer Fischkutter, 10 m. Wasserlinie y = .75"""
    m = Modell('kutter'); o = lambda s: 1.75 + .95 * max(0, (s - .45) / .55) ** 2 + .25 * max(0, (.3 - s) / .3) ** 2
    R = Rumpf(10, 3.3, o, steven=(.84, 1), wasser=.75, kimm=.9, voll=(.4, .5), spitz=(1.4, 2.0), spiegel=.55, heckrund=.25, heck=.04)
    R.bauen(m, [0, .03, .08, .16, .25, .4, .5, .6, .7, .78, .85, .91, .96, 1], lambda s: [0, .15, .4, .75, .9, .9 + (o(s) - .9) * .6, o(s) - .16, o(s)], [(.35, 0, 1)] * 3 + [PAPIER, PETROL, PETROL, PAPIER], PAPIER, .42)
    R.leiste(m, o, 0, 1, .045, ROT, 22); dk = 1.35
    m.prisma([(-2.6, .78), (-1.0, .78), (-.75, .55), (-.75, -.55), (-1.0, -.78), (-2.6, -.78)], dk - .1, dk + 1.95, PAPIER, achse='y'); m.prisma([(-2.85, .95), (-.95, .95), (-.55, .65), (-.55, -.65), (-.95, -.95), (-2.85, -.95)], dk + 1.95, dk + 2.07, ROT, achse='y')
    for q in (1, -1):
        for x in (-2.2, -1.5): m.tafel((x, dk + 1.35, q * .78 - (0 if q > 0 else .03)), .5, .55, DUNKEL, .03, r=.08)
    with m.an((-.745, dk, 0), (0, 90, 0)): [m.tafel((x, 1.35, -.01), .42, .55, DUNKEL, .03, r=.08) for x in (-.27, .27)]
    m.schlauch([(1.3, dk - .1, 0), (1.15, 5.6, 0)], .09, PAPIER, 8, r2=.05); m.schlauch([(1.25, 2.6, 0), (-1.9, 4.3, 0)], .05, PAPIER, 6)
    m.rohr((-2.4, dk + 2, 0), (-2.4, dk + 3.3, 0), .035, PAPIER, 5)
    for a, b in (((1.15, 5.5, 0), (4.85, 2.7, 0)), ((1.15, 5.5, 0), (-4.7, 2.05, 0)), ((1.15, 5.4, 0), (.6, 1.8, 1.5)), ((1.15, 5.4, 0), (.6, 1.8, -1.5)), ((1.15, 5.4, 0), (-1.9, 4.3, 0))): m.rohr(a, b, .014, PETROL, 3, kappen=False)
    m.zylinder((.35, dk + .25, -.45), .2, .9, PETROL, achse='z', seiten=10, kante=KANTE_P); m.quader((2.4, dk, 0), (1.0, .4, 1.1), PETROL, fase=.04, kante=KANTE_P)
    for i, (x, z) in enumerate(((-3.3, .55), (-3.3, -.1), (-3.85, .3))): m.quader((x, dk - .05 + (0 if i < 2 else 0), z), (.5, .28, .55), ROT if i != 1 else PETROL, fase=.02)
    for i in range(7): a = i * .9; m.kugel((-3.5 + .35 * math.cos(a), dk + .1 + .05 * (i % 3), -.75 + .25 * math.sin(a)), (.3, .16, .24), PETROL if i % 2 else (.42, 0, 0), 8, 5)       # Netz
    for i in range(5): m.kugel((-3.8 + i * .16, dk + .32, -.75 + .12 * math.sin(i * 2)), .055, ROT, 7, 4)
    for x in (.2, .55, .9): m.rohr((x + 1.8, dk + .05, -1.0), (x + 1.8 - .3, dk + 2.2, -1.05), .012, PAPIER, 3); m.flaeche([(x + 1.5, dk + 2.2, -1.05), (x + 1.55, dk + 1.85, -1.05), (x + 1.1, dk + 2.0, -1.02)], (ROT, PETROL, ROT)[int(x * 2.9) % 3])
    for q in (1, -1): m.ring((-1.85, dk + .55, q * .8), .21, .055, ROT, 14, 5)
    return m.passend(10, None, None)


def strandkorb():
    """Offen nach +Z"""
    m = Modell('strandkorb'); b, t = 1.15, .82
    m.quader((0, .06, 0), (b, .42, t), PAPIER, fase=.02); m.quader((0, 0, 0), (b - .1, .07, t - .1), PETROL)
    for q in (1, -1): 
        with m.an((q * b / 2, 0, 0), (0, q * 90, 0)): m.prisma([(q * -.40, .47), (q * -.40, .70), (q * -.12, .76), (q * .02, 1.36), (q * .12, 1.5), (q * .42, 1.45), (q * .41, .47)], -.05, 0, PAPIER)
        for i in range(5): m.quader((q * (b / 2 + .004), .13 + i * .075, 0), (.012, .022, t - .06), PETROL)
        for i in range(8): m.quader((q * (b / 2 + .004), .52 + i * .115, -.16 - .015 * (i > 2)), (.012, .026, .42), PETROL)
        m.schlauch([(q * (b / 2 - .02), .73, .4), (q * (b / 2 - .02), .77, .14)], .035, PETROL, 6)
    for i in range(5): m.quader((0, .13 + i * .075, t / 2 - .004), (b - .06, .022, .012), PETROL)
    m.quader((0, .47, -.38), (b - .02, .98, .05), PAPIER)
    for i in range(8): m.quader((0, .52 + i * .115, -.407), (b - .06, .026, .01), PETROL)
    m.quader((0, 1.42, -.14), (b, .1, .56), PAPIER, fase=.03)
    n = 9; s = (b - .12) / n                                                                      # Streifenstoff: Sitz, Lehne, Dach
    P = [(.36, .52), (-.24, .5), (-.33, 1.38), (.12, 1.39)]
    for i in range(n):
        f = ROT if i % 2 == 0 else PAPIER; x = -b / 2 + .06 + i * s; m.loft([[(x, y, z), (x + s, y, z)] for z, y in P], f, zu=False, geschlossen=False, glatt=10)
        xa, w = -b / 2 + i * b / n, b / n; m.netz([(xa, 1.528, .12), (xa + w, 1.528, .12), (xa + w, 1.37, .43), (xa, 1.37, .43), (xa + w, 1.27, .45), (xa + w / 2, 1.22, .45), (xa, 1.27, .45), (xa, 1.528, -.38), (xa + w, 1.528, -.38), (xa, 1.40, -.43), (xa + w, 1.40, -.43)], [(0, 1, 2, 3), (3, 2, 4, 5, 6), (7, 8, 1, 0), (9, 10, 8, 7)], f, geschlossen=False, glatt=10)
    m.quader((0, .40, t / 2 + .05), (b - .3, .05, .12), PETROL)
    return m.passend(1.2, 1.6, 1.0)


if __name__ == '__main__':
    speichern('stadt', [haus_a(), haus_b(), haus_c(), haus_d(), haus_e(), haus_f(), leuchtturm_alt(), maritim(), passat(), molenfeuer(), bus(), auto_a(), auto_b(), gangway(), poller(), laterne(), zollbude(), baum(), moewe(), kutter(), strandkorb()])

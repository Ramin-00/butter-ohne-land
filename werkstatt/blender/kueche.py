"""Käthes Küche 1999 -> src/modelle/kueche.glb. Warm, dicht, liebevoll. Gelb ist hier nur die Butter in der Dose (Knoten `butter`)."""
import sys, os, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helfer_b import *
neu(); random.seed(5)
W, D, B, ROT, ROSA, HOLZ, HELL, KR = P(0), P(.96), P(1), P(0, 0, 1), P(0, 0, .3), P(.6, 0, .95), P(.12, 0, .6), P(.3, 0, .95)
BUTTER = P(0, 1, 0)
def ebene(x, y, z=0): return (x, y, z)
def bluete(r, f=ROT, mitte=W, n=5):
    """Blüte in xy, nach +z"""
    return sum((kugel((r * .46, r * .46, r * .16), (r * .55 * cos(a), r * .55 * sin(a), 0), 8, 5) for a in [TAU * k / n + .3 for k in range(n)]), 0).farbe(f) + kugel((r * .3, r * .3, r * .2), (0, 0, r * .06), 8, 6).farbe(mitte)
def blatt(l, w, f=B): return prisma([(l * k / 9, w * sin(pi * (k / 9) ** .8)) for k in range(10)] + [(l * k / 9, -w * sin(pi * (k / 9) ** .8)) for k in range(8, 0, -1)], .0016, .0005, 1).farbe(f).rot('z', 0)
def zweig(s=1.): # Dekor: Blüte mit zwei Blättern und Knospen
    return bluete(.013 * s) + blatt(.03 * s, .008 * s).rot('z', 18).schieb(.013 * s, .002 * s) + blatt(.03 * s, .008 * s).rot('z', 162).schieb(-.013 * s, .002 * s) + kugel(.0036 * s, (.026 * s, .018 * s, 0), 8, 6).farbe(ROT) + kugel(.0036 * s, (-.026 * s, .018 * s, 0), 8, 6).farbe(ROT) + blatt(.018 * s, .005 * s).rot('z', -40).schieb(.014 * s, -.006 * s) + blatt(.018 * s, .005 * s).rot('z', 220).schieb(-.014 * s, -.006 * s)

# ── Tisch mit Wachstuch: Karo aus Flächen, Bogenkante
def tuch():
    nx, nz, c = 34, 20, .049; HX, HZ = nx * c / 2, nz * c / 2; v = Teil(); fall = 4
    def pt(i, j):
        x, z = (i - nx / 2) * c, (j - nz / 2) * c; ox, oz = max(0, abs(x) - .8), max(0, abs(z) - .45); u = ox + oz
        return x, z, u
    def ort(i, j): # i,j in Zellen, überhängende Zellen fallen herunter
        a, b = klemm(i, 0, nx), klemm(j, 0, nz); x, z = (a - nx / 2) * c, (b - nz / 2) * c; hx, hz = abs(i - a) * c, abs(j - b) * c; h = hx + hz
        w = .012 * sin(i * 1.05) * (hz > 0) + .012 * sin(j * 1.15) * (hx > 0); k = min(1, h / .1)
        return (x + (.012 + w * k) * (1 if i > nx else -1 if i < 0 else 0), .752 - h + .0 * w, z + (.012 + w * k) * (1 if j > nz else -1 if j < 0 else 0))
    t = Teil(); idx = {}
    def ecke(i, j):
        if (i, j) not in idx: idx[(i, j)] = len(t.v); t.v.append(ort(i, j))
        return idx[(i, j)]
    for i in range(-fall, nx + fall):
        for j in range(-fall, nz + fall):
            if (i < 0 or i >= nx) and (j < 0 or j >= nz): continue
            t.f.append((ecke(i, j), ecke(i + 1, j), ecke(i + 1, j + 1), ecke(i, j + 1))); t.uv.append(((0, 0),) * 4); t.c.append([W, P(0, 0, .42), ROT][(i % 2) + (j % 2)])
    return t
def bein(x, z): return dreh([(0, 0), (.022, 0), (.026, .02), (.02, .05), (.03, .12), (.034, .3), (.026, .42), (.036, .46), (.026, .5), (.036, .53), (.036, .56), (0, .56)], 16).schieb(x, 0, z).farbe(HOLZ) + kiste(.075, .18, .075, HOLZ, (x, .55, z), .006, HELL)
t = tuch() + sum((bein(sx * .7, sz * .36) for sx in (1, -1) for sz in (1, -1)), 0) + kiste(1.4, .1, .03, HOLZ, (0, .62, .36), .004) + kiste(1.4, .1, .03, HOLZ, (0, .62, -.36), .004) + kiste(1.58, .03, .88, HOLZ, (0, .715, 0), .006)
objekt('tisch', t)

# ── Brot: angeschnittener Laib, Schnitt nach +X; Querschnitt wie die Scheibe
KRUSTE, KRUME, PORE = P(.5, 0, .85), P(0, 0, 0), P(.34, 0, .12)
def kontur(x, z, a=0): # Einheitsrund -> Brotumriss: Boden bei +z, Schultern bei -z
    f = .93 + .1 * sanft(.16, -.3, z) - .02 * math.exp(-((z - .12) / .1) ** 2); z = z * (1.02 if z > 0 else 1 + .06 * cos(x * 1.5)) ; return x * f * .0665 * (1 + .005 * sin(7 * a)), z * .0515 * (1 + .006 * sin(5 * a + 1))
def laib():
    n, m = 72, 30; umr = []
    for i in range(n):
        a = TAU * i / n; c, s_ = cos(a), sin(a); r = (abs(c) ** 3.2 + abs(s_) ** 3.2) ** (-1 / 3.2); umr.append(kontur(r * c, r * s_, a))
    def form(i, k): x, z = umr[i % n]; return -z * k + .0525, x * k          # y, z im Raum
    def pt(i, j):
        u = j / m; k = min(1, .0 + (1 - (1 - min(1, u / .3)) ** 2.6)) ** .5; y, z = form(i, k); return (-.13 + .23 * u, y + .0045 * sin(u * 13) * max(0, y - .05) / .06, z * (1 + .012 * sin(u * 17)))
    g = gitter(pt, n, m, True); g.farbe(KRUSTE)
    for i, f in enumerate(g.f):
        y = sum(g.v[q][1] for q in f) / 4
        if y < .012: g.c[i] = P(.3, 0, .7)
    ring = [form(i, 1) for i in range(n)]; schnitt = prisma([(-z * .955, .0525 + (y - .0525) * .945) for y, z in ring], .004, .001, 1).rot('y', 90).schieb(.1, 0, 0).farbe(KRUME)
    random.seed(9)
    for _ in range(64):
        a, q = random.random() * TAU, sqrt(random.random()) * .82; rr = random.choice((.0011, .0015, .002, .0028)); schnitt = schnitt + kugel((.0007, rr, rr * 1.35), (.1021, .0525 + .046 * q * sin(a), .058 * q * cos(a)), 8, 4).farbe(PORE)
    dach = sorted((z, y) for y, z in ring if y > .05)
    def oben(x, z):
        u = (x + .13) / .23; k = min(1, 1 - (1 - min(1, u / .3)) ** 2.6) ** .5; q = z / k
        for (z0, y0), (z1, y1) in zip(dach, dach[1:]):
            if z0 <= q <= z1: y = .0525 + (misch(y0, y1, (q - z0) / max(1e-9, z1 - z0)) - .0525) * k; return y + .0045 * sin(u * 13) * max(0, y - .05) / .06
        return .05
    for x0 in (-.07, -.028, .014, .056): # Einschnitte: heller Teig springt auf
        g = g + gitter(lambda i, j: (lambda t, q: (x0 - .016 + .032 * t + (q - .5) * .019 * sin(pi * t), oben(x0 - .016 + .032 * t + (q - .5) * .019 * sin(pi * t), (t - .5) * .078) + .003 * sin(pi * q) * sin(pi * t) - .0008, (t - .5) * .078))(i / 14, j / 4), 14, 4).farbe(KRUME)
    for _ in range(60):
        x, z = random.uniform(-.1, .09), random.gauss(0, .02); r = random.uniform(.0008, .003); g = g + kugel((r, .0007, r), (x, oben(x, z) + .0004, z), 7, 4).farbe(KRUME)
    return g + schnitt
objekt('brot', laib())

# ── Brotscheibe, liegt flach, .14 x .015 x .11; Oberseite trägt UV 0..1 (x→u, z→v) zum Bestreichen
def scheibe():
    n = 144; umr = []
    for i in range(n): # Kastenbrot-Umriss: Boden bei +z, zwei Schultern bei -z
        a = TAU * i / n; c, s = cos(a), sin(a); r = (abs(c) ** 3.2 + abs(s) ** 3.2) ** (-1 / 3.2); x, z = r * c, r * s
        umr.append(kontur(x, z, a))
    poren = []
    while len(poren) < 120:
        a, q = random.random() * TAU, sqrt(random.random()) * .84; poren.append((.062 * q * cos(a), .05 * q * sin(a), random.choice((.0011, .0013, .0016, .002, .0027)), random.uniform(.0006, .0013)))
    H = .0145; ringe = [(0, None), (.06, 0)] + [(k / 44, 0) for k in range(3, 41)] + [(.925, 0), (.94, .0003), (.965, .0006), (.985, -.0002), (.997, -.003), (1, -.0072), (.996, -.0115), (.98, -.0142), (.9, -.0145), (0, -.0145)]
    def tief(x, z):
        d = .00022 * sin(x * 120 + 1) * sin(z * 140) + .00012 * sin(x * 330 + 2) * sin(z * 300 + 1)
        for px, pz, r, t in poren:
            e = math.hypot((x - px), (z - pz) * 1.25) / r
            if e < 1.15: d -= t * (1 - min(1, e) ** 3)
        return d
    def pt(i, j):
        k, y = ringe[j]; x, z = umr[i % n][0] * k, umr[i % n][1] * k; return (x, H + (tief(x, z) if y == 0 or y is None else y), z)
    g = gitter(pt, n, len(ringe) - 1, True); q = 0
    for f_i, f in enumerate(g.f):
        j = f_i // n; ps = [g.v[k] for k in f]; m = [sum(p[a] for p in ps) / 4 for a in range(3)]
        g.uv[f_i] = tuple((p[0] / .14 + .5, p[2] / .11 + .5) for p in ps)
        if j < 40: g.c[f_i] = PORE if m[1] < H - .00058 else KRUME
        elif j < 42: g.c[f_i] = P(.12, 0, .4)
        else: g.c[f_i] = KRUSTE
    return g
objekt('brotscheibe', scheibe(), 60)

# ── Brett, Messer
br = prisma([(x, y) for x, y in [(-.18 + .02 * (1 - cos(a)) , 0) for a in ()]] or [(sx * (.18 - .025) + .025 * cos(w), sy * (.11 - .025) + .025 * sin(w)) for k, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))) for w in [pi / 2 * (k + q / 6) for q in range(7)]], .02, .005).rot('x', -90).schieb(0, .01, 0).farbe(HELL)
br = br + sum((rohr([(-.165, .0201, z), (-.05, .0201, z + .004 * sin(z * 90)), (.06, .0201, z - .004), (.165 - .02 * (k % 2), .0201, z + .003)], .0011, 5, 4) for k, z in enumerate((-.088, -.066, -.047, -.02, .006, .03, .052, .075, .092))), 0).farbe(HOLZ) + rohr([(.15 + .011 * cos(a), .0202, .0 + .011 * sin(a)) for a in [TAU * k / 16 for k in range(17)]], .0022, 6, zu=True).farbe(HOLZ) + kasten(.018, .0008, .018, 0, 1, (.15, .0201, 0)).farbe(D)
objekt('brett', br)
kl = [(-.0095, -.045), (-.0105, -.09), (-.0115, -.14), (-.0115, -.165), (-.007, -.18), (.0, -.185), (.0075, -.178), (.0098, -.16), (.0085, -.12), (.0075, -.08), (.0065, -.045)]
ms = prisma([(x, -z) for x, z in kl], .0022, .0008, 1).rot('x', -90).schieb(0, .006, 0).farbe(W) + rohr([(0, .006, -.052), (0, .006, -.038)], [.0062, .0082], 12).farbe(W) + rohr([(0, .006, -.036), (0, .0065, 0), (0, .006, .045), (0, .0055, .062)], [.0082, .0098, .0108, .0085], 14, 4, flach=.72).farbe(HOLZ) + sum((kugel((.0024, .0012, .0024), (0, .0132, z), 8, 5).farbe(W) for z in (-.02, .008, .036)), 0)
objekt('messer', ms)

# ── Butterdose: Porzellan mit Blütendekor; Knoten `deckel` und `butter`
def rr(b, t, n=12, e=3.4): return [(lambda c, s, r: (b * r * c, t * r * s))(cos(a), sin(a), (abs(cos(a)) ** e + abs(sin(a)) ** e) ** (-1 / e)) for a in [TAU * k / (4 * n) for k in range(4 * n)]]
def schale(prof, b, t, f, n=12, e=3.4): # Profil [(k,y)], Grundriss Rechteckoval
    u = rr(1, 1, n, e); return gitter(lambda i, j: ((b + prof[j][0]) * u[i][0] if prof[j][0] > -min(b, t) else 0, prof[j][1], (t + prof[j][0]) * u[i][1] if prof[j][0] > -min(b, t) else 0), 4 * n, len(prof) - 1, True).farbe(f)
dose = schale([(-.05, .006), (-.028, .006), (-.028, 0), (-.022, 0), (-.02, .008), (.0, .012), (.012, .02), (.0145, .0225), (.012, .0245), (.0, .0185), (-.012, .017), (-.05, .017)], .1, .062, W) + schale([(.0128, .0222), (.0152, .0228), (.0126, .0252), (.0112, .0238)], .1, .062, B)
do = objekt('butterdose', dose)
objekt('butter', kasten(.128, .04, .068, .005, 3, (0, .02, 0)).abb(lambda x, y, z: (x + .0009 * sin(y * 200 + z * 80), y + .0011 * sin(x * 70) * (y > .02), z + .0008 * sin(x * 90))).farbe(BUTTER) + sum((rohr([(x, .0402, -.03), (x, .0402, .03)], .0007, 5).farbe(P(0, .55, 0)) for x in (-.032, 0, .032)), 0), pos=(0, .0175, 0), eltern=do)
def dk():
    prof = [(-.0025, 0), (.0015, .001), (.0015, .005), (-.001, .008), (-.002, .03), (-.006, .046), (-.017, .058), (-.034, .064), (-.05, .066)]
    b, t = .088, .05; d = schale(glatt(prof, 3), b, t, W) + schale([(.0008, .0062), (.0022, .0075), (-.0002, .009)], b, t, B) + schale([(-.0008, .0445), (-.0042, .046), (-.0072, .0478)], b, t, ROT)
    d = d + dreh([(0, 0), (.011, 0), (.007, .004), (.006, .009), (.0125, .015), (.014, .021), (.009, .0265), (0, .028)], 20, 1, 2).schieb(0, .0655, 0).farbe(W) + dreh([(.0128, .0145), (.0149, .019), (.0142, .0225)], 20).schieb(0, .0655, 0).farbe(ROT)
    for s in (1, -1):
        for x, k, y in ((0, 1.0, .0255), (-.052, .6, .026), (.052, .6, .026)): d = d + (zweig(k).abb(lambda a, b_, c: (a, b_, c * .5))).schieb(x, y, .0482).rot('y', 0 if s > 0 else 180)
    for s in (1, -1): d = d + zweig(.8).abb(lambda a, b_, c: (a, b_, c * .5)).schieb(0, .026, .0862).rot('y', 90 * s)
    return d
objekt('deckel', dk(), pos=(0, .0195, 0), eltern=do)

# ── Teller, Tasse, Kanne im selben Dekor
te = dreh([(0, .003), (.055, .003), (.058, 0), (.064, 0), (.07, .006), (.085, .01), (.108, .0165), (.119, .0195), (.12, .0215), (.117, .0225), (.1, .0175), (.078, .0115), (.066, .0085), (0, .0085)], 56).farbe(W) + dreh([(.1165, .0215), (.1212, .0205), (.1205, .0232), (.1155, .0232)], 56).farbe(B) + dreh([(.0725, .0098), (.0745, .0115), (.0765, .0118)], 56).farbe(ROT)
for k in range(4): te = te + zweig(.95).abb(lambda a, b, c: (a, b, c * .4)).rot('x', -76).schieb(0, .0172, .0965).rot('y', 45 + 90 * k)
objekt('teller', te)
ta = dreh([(0, .004), (.03, .004), (.032, 0), (.036, 0), (.05, .006), (.072, .012), (.0735, .014), (.071, .015), (.05, .0095), (0, .0085)], 40).farbe(W) + dreh([(.0705, .0138), (.0742, .0132), (.0738, .0155), (.07, .0155)], 40).farbe(B)
ta = ta + dreh([(0, .012), (.021, .0085), (.023, .012), (.021, .017), (.032, .03), (.04, .05), (.043, .072), (.0445, .0735), (.0415, .0735), (.038, .05), (.03, .032), (0, .024)], 36, 1, 2).farbe(W) + dreh([(.0415, .0732), (.0452, .0725), (.0448, .0752), (.041, .0752)], 36).farbe(B) + dreh([(0, .063), (.0412, .063)], 36).farbe(P(.75, 0, 1)) + rohr([(.039, .06, 0), (.058, .064, 0), (.066, .05, 0), (.055, .034, 0), (.034, .034, 0)], .0036, 8, 5).farbe(W) + zweig(.9).abb(lambda a, b, c: (a, b, c * .6)).rot('x', -10).schieb(0, .047, .0395)
objekt('tasse', ta)
ka = dreh([(0, .004), (.045, 0), (.05, .004), (.047, .012), (.066, .045), (.074, .085), (.066, .125), (.049, .16), (.046, .178), (.051, .19), (.046, .19), (0, .184)], 40, 1, 3).farbe(W) + dreh([(.0455, .186), (.0525, .188), (.05, .193)], 40).farbe(B)
ka = ka + dreh([(.05, .188), (.046, .196), (.034, .206), (.014, .212), (.007, .216), (.011, .224), (.012, .231), (.006, .237), (0, .238)], 32, 1, 2).farbe(W) + dreh([(.0105, .2235), (.0135, .228), (.0118, .2325)], 20).farbe(ROT) + dreh([(.0505, .19), (.0525, .192), (.0465, .197)], 40).farbe(ROT)
ka = ka + rohr([(-.058, .06, 0), (-.092, .085, 0), (-.102, .135, 0), (-.125, .178, 0), (-.142, .186, 0)], [.021, .017, .012, .0095, .0085], 16, 6).farbe(W) + rohr([(.046, .165, 0), (.085, .172, 0), (.108, .135, 0), (.096, .085, 0), (.068, .065, 0)], [.006, .0075, .008, .0075, .006], 10, 6).farbe(W) + rohr([(-.138, .1845, 0), (-.143, .1868, 0)], .0095, 12).farbe(B)
for s in (0, 180): ka = ka + zweig(1.9).abb(lambda a, b, c: (a, b, c * .6)).abb(lambda x, y, z: (.0755 * sin(x / .0755), y, z + .0755 * cos(x / .0755) - .001)).schieb(0, .084, 0).rot('y', s)
objekt('kanne', ka)

# ── Küchenlampe (Ursprung oben an der Decke), Emailschirm
la = dreh([(0, 0), (.045, 0), (.042, -.014), (.012, -.024), (0, -.024)], 24).farbe(W) + rohr([(0, -.02, 0), (0, -.36, 0)], .0032, 6).farbe(D) + dreh([(0, -.35), (.014, -.352), (.022, -.37), (.022, -.4), (.0, -.4)], 20).farbe(D)
la = la + dreh([(.02, -.388), (.05, -.396), (.1, -.42), (.155, -.468), (.19, -.525), (.193, -.53), (.188, -.53), (.15, -.476), (.096, -.429), (.02, -.4)], 48, 1, 2).farbe(W) + dreh([(.187, -.517), (.1945, -.529), (.1935, -.536), (.1855, -.531)], 48).farbe(ROT) + kugel((.034, .038, .034), (0, -.455, 0), 18, 12).farbe(W)
objekt('kuechenlampe', la)

# ── Fenster mit Häkelgardine und Geranie; Knoten `gardine_links`, `gardine_rechts`
fe = sum((kiste(.06, 1.2, .09, W, (s * .57, .06, 0), .01) for s in (1, -1)), 0) + kiste(1.2, .06, .09, W, (0, 1.2, 0), .01) + kiste(1.2, .06, .09, W, (0, .05, 0), .01) + kiste(.05, 1.1, .06, W, (0, .1, 0), .008) + sum((kiste(1.1, .032, .045, W, (0, y, 0), .006) for y in (.8,)), 0) + kiste(1.36, .035, .24, W, (0, .02, .09), .012) + kugel((.012, .018, .02), (.03, .6, .045), 10, 8).farbe(D)
stange = rohr([(-.68, 1.29, .11), (.68, 1.29, .11)], .011, 10).farbe(HOLZ) + kugel(.022, (.69, 1.29, .11), 12, 8).paar().farbe(HOLZ)
# Scheibengardine: unten gehäkelte Bögen mit Löchern
def scheib(x0, x1, y0, y1):
    g = gitter(lambda i, j: (misch(x0, x1, i / 60), misch(y1, y0, j / 5) - (.022 * abs(sin(pi * i / 6)) if j == 5 else 0), .062 + .011 * sin(i * .95)), 60, 5).farbe(W)
    for k in range(10): x = misch(x0, x1, (k + .5) / 10); g = g + bluete(.017, D, W).schieb(x, y0 + .03, .078)
    return g + rohr([(x0 - .02, y1 + .004, .062), (x1 + .02, y1 + .004, .062)], .005, 8).farbe(HOLZ)
def pott(x, z=.13, y=.055):
    q = dreh([(0, 0), (.045, 0), (.062, .085), (.068, .085), (.068, .105), (.056, .105), (0, .096)], 24).farbe(P(.1, 0, .85)) + dreh([(0, -.004), (.07, 0), (.078, .012), (.072, .012), (0, .006)], 24).farbe(W); random.seed(int(x * 99))
    for k in range(9):
        a, l = k * 2.4, random.uniform(.05, .12); sx, sz, h = cos(a) * l * .7, sin(a) * l * .45, .13 + random.uniform(0, .1); q = q + rohr([(0, .1, 0), (sx * .5, .1 + h * .5, sz * .5), (sx, h + .08, sz)], .003, 5, 3).farbe(B) + dreh([(0, 0), (.026, .004), (.036, .012), (0, .003)], 9).rot('x', 25).rot('y', 90 - math.degrees(a)).schieb(sx, h + .06, sz + .012).farbe(B)
    for k in range(4):
        x1, y1 = (-.05, .02, .07, -.015)[k], (.24, .3, .23, .33)[k]; q = q + rohr([(0, .1, 0), (x1, y1, .02)], .0026, 5).farbe(B) + sum((bluete(.018, ROT, ROSA).rot('y', random.uniform(-50, 50)).rot('x', random.uniform(-40, 20)).schieb(x1 + random.uniform(-.024, .024), y1 + random.uniform(-.016, .022), .03 + random.uniform(-.008, .014)) for _ in range(7)), 0)
    return q.schieb(x, y, z)
fo = objekt('kuechenfenster', fe + stange + scheib(-.53, .53, .4, .8) + pott(-.3) + pott(.36))
def vorhang(s):
    def pt(i, j):
        v = j / 14; u = i / 30; breit = misch(.27, .1, sanft(.0, .55, v)) if v < .55 else misch(.1, .2, sanft(.55, 1, v)); innen = misch(.0, .0, v); return (s * (.06 + .0 - .27 + .27 - breit * u), -1.02 * v, .012 + .016 * sin(u * 30) * (1 - .5 * math.exp(-((v - .55) / .08) ** 2)) + .02 * v)
    g = gitter(pt, 30, 14)
    for k in range(len(g.f)): i, j = k % 30, k // 30; g.c[k] = [W, P(0, 0, .42), ROT][(i // 2 % 2) + (j % 2)]
    return g + rohr([(s * .065, -.56, .02), (s * .01, -.572, .062), (s * -.045, -.56, .02)], .012, 8, 5).farbe(ROT)
objekt('gardine_links', vorhang(-1), pos=(-.6, 1.285, .1), eltern=fo); objekt('gardine_rechts', vorhang(1), pos=(.6, 1.285, .1), eltern=fo)

# ── Küchenbuffet mit Tellern, Tassen, Vorratsdosen
bu = kiste(1.2, .8, .46, W, (0, .06, 0), .012) + kiste(1.16, .06, .42, D, (0, 0, -.01), .004) + kiste(1.26, .035, .5, HOLZ, (0, .86, .01), .01, HELL) + kiste(1.16, 1.0, .02, P(.96), (0, .9, -.215), .003)
for x in (-.58, .58): bu = bu + kiste(.03, 1.0, .26, W, (x, .895, -.1), .006)
for y in (1.2, 1.52, 1.86): bu = bu + kiste(1.16, .025, .25, W, (0, y, -.1), .005)
bu = bu + kiste(1.28, .05, .32, W, (0, 1.885, -.09), .016) + gitter(lambda i, j: (-.565 + 1.13 * i / 60, 1.86 - (0 if j == 0 else .025 + .025 * abs(sin(pi * i / 5))), .028), 60, 1).farbe(ROT) + sum((gitter(lambda i, j, y=y: (-.565 + 1.13 * i / 60, y + .025 - (0 if j == 0 else .03 + .016 * abs(sin(pi * i / 5))), .027), 60, 1).farbe(W) for y in (1.2, 1.52)), 0)
for i in range(3):
    x = (i - 1) * .39; bu = bu + kiste(.36, .15, .02, W, (x, .69, .232), .008) + kugel((.016, .016, .013), (x, .765, .252), 12, 8).farbe(ROT) + kiste(.36, .57, .02, W, (x, .09, .232), .008) + kiste(.26, .45, .012, P(0, 0, .3), (x, .15, .24), .01) + kiste(.24, .43, .014, W, (x, .16, .241), .01) + kugel((.016, .016, .013), (x + .145, .42, .252), 12, 8).farbe(ROT)
tk = dreh([(0, 0), (.07, .003), (.112, .014), (.112, .018), (.066, .008), (0, .008)], 28).farbe(W) + dreh([(.106, .0152), (.114, .0158), (.112, .0192), (.104, .0182)], 28).farbe(B) + zweig(1.3).abb(lambda a, b, c: (a, b, c * .5)).rot('x', -90).schieb(0, .009, .004)
for i in range(4): bu = bu + tk.kopie().rot('x', 80).schieb((i - 1.5) * .27, 1.66, -.15)
tt = dreh([(0, 0), (.022, 0), (.034, .02), (.042, .06), (.038, .06), (0, .02)], 20).farbe(W) + dreh([(.0405, .0575), (.0432, .058), (.0425, .062)], 20).farbe(B) + rohr([(.036, .048, 0), (.056, .05, 0), (.058, .028, 0), (.034, .022, 0)], .0035, 6, 4).farbe(W) + kugel((.011, .011, .004), (0, .035, .0385), 10, 6).farbe(ROT)
for i in range(6): bu = bu + tt.kopie().rot('y', -35).schieb((i - 2.5) * .18, 1.225, -.06)
for i, (r, h, f1, f2) in enumerate(((.062, .19, ROT, W), (.055, .16, ROT, W), (.048, .13, ROT, W), (.042, .1, ROT, W))): x = -.48 + sum((.14, .125, .11, .1)[:i]); bu = bu + dreh([(0, 0), (r, 0), (r, h), (0, h)], 24).schieb(x, .895, -.08).farbe(f1) + dreh([(0, h), (r * 1.04, h - .004), (r * 1.04, h + .018), (r * .5, h + .026), (.0, h + .026)], 24).schieb(x, .895, -.08).farbe(f2) + kiste(r * 1.05, h * .32, .004, W, (x, .895 + h * .34, -.08 + r * .99), .001) + kiste(r * .7, .006, .002, D, (x, .895 + h * .5, -.077 + r * .99), 0, seg=1)
objekt('kuechenbuffet', bu)

# ── Gasherd mit Kessel
he = kiste(.52, .8, .52, W, (0, .05, 0), .018) + kiste(.48, .05, .46, D, (0, 0, -.01), .004) + kiste(.54, .03, .54, W, (0, .85, 0), .01) + kiste(.4, .36, .02, W, (0, .2, .262), .012) + kiste(.28, .17, .012, D, (0, .3, .27), .012) + rohr([(-.16, .535, .265), (-.16, .535, .3), (.16, .535, .3), (.16, .535, .265)], .009, 8).farbe(D) + kiste(.48, .1, .012, P(0, 0, .3), (0, .7, .262), .006) + kiste(.54, .16, .02, W, (0, .88, -.26), .006)
for i in range(5): he = he + dreh([(0, 0), (.02, 0), (.018, .02), (0, .022)], 16).rot('x', 90).schieb((i - 2) * .09, .75, .268).farbe(D if i != 2 else ROT) + kiste(.004, .016, .003, W, ((i - 2) * .09, .753, .29), 0, seg=1)
for x in (-.13, .13):
    for z in (-.11, .12): he = he + dreh([(.0, .88), (.045, .88), (.04, .892), (0, .895)], 20).schieb(x, 0, z).farbe(D) + sum((rohr([(x + .09 * cos(a), .9, z + .09 * sin(a)), (x + .03 * cos(a), .905, z + .03 * sin(a))], .005, 6) for a in [TAU * k / 4 + pi / 4 for k in range(4)]), 0).farbe(D)
objekt('herd', he)
ke = dreh([(0, 0), (.085, 0), (.095, .02), (.092, .07), (.07, .115), (.04, .13), (.038, .138), (.0, .148)], 32, 1, 3).farbe(ROT) + kugel(.012, (0, .155, 0), 12, 8).farbe(D) + rohr([(-.075, .06, 0), (-.115, .09, 0), (-.13, .125, 0)], [.02, .014, .011], 12, 4).farbe(ROT) + rohr([(-.07, .11, 0), (-.06, .2, 0), (0, .225, 0), (.06, .2, 0), (.07, .11, 0)], .007, 8, 6).farbe(D) + sum((kugel((.012, .012, .004), (0, .055, .0935), 10, 6).rot('y', k * 30) for k in range(12)), 0).farbe(W)
objekt('kessel', ke)

# ── Bild an der Wand: Hut und Kopftuch auf dem Schiff
fo = kiste(.26, .32, .02, HOLZ, (0, 0, 0), .006, HELL) + kiste(.22, .28, .012, W, (0, .02, .006), .002) + kiste(.17, .21, .006, P(.3), (0, .055, .0115), .001)
def huegel(x, y, r, f, z): return prisma([(x + r * cos(a) * 1.05, y + r * 1.5 * sin(a)) for a in [pi * k / 14 for k in range(15)]], .004, .001).schieb(0, 0, z).farbe(f)
fo = fo + kiste(.17, .05, .003, D, (0, .06, .0145), 0, seg=1) + huegel(-.035, .058, .038, D, .0175) + huegel(.036, .058, .036, ROT, .0185) + prisma([(-.035 + .021 * cos(a), .13 + .025 * sin(a)) for a in [TAU * k / 20 for k in range(20)]], .004, .001).schieb(0, 0, .019).farbe(W) + kiste(.062, .006, .004, D, (-.035, .145, .021), .001) + kiste(.036, .022, .004, D, (-.035, .15, .021), .004)
fo = fo + prisma([(.034 + .025 * cos(a), .124 + .029 * sin(a)) for a in [TAU * k / 20 for k in range(20)]], .004, .001).schieb(0, 0, .02).farbe(ROT) + prisma([(.034 + .017 * cos(a), .12 + .019 * sin(a)) for a in [TAU * k / 20 for k in range(20)]], .004, .001).schieb(0, 0, .0215).farbe(W) + sum((kugel((.0022, .0028, .001), (x, y, z), 8, 5) for x, y, z in ((-.042, .13, .0212), (-.028, .13, .0212), (.028, .122, .0237), (.04, .122, .0237))), 0).farbe(D) + kugel((.004, .0035, .002), (-.035, .123, .0212), 8, 5).farbe(P(0, 0, .5)) + kugel((.004, .0035, .002), (.034, .115, .0237), 8, 5).farbe(P(0, 0, .5))
objekt('foto', fo)
uh = dreh([(0, 0), (.13, 0), (.14, .012), (.135, .03), (.12, .03), (.118, .018), (0, .018)], 40).rot('x', 90).schieb(0, .14, 0).farbe(ROT) + dreh([(0, 0), (.119, 0)], 40).rot('x', 90).schieb(0, .14, .0185).farbe(W) + sum((kiste(.006 if k % 3 else .011, .022, .002, D, (0, .083, 0), 0, seg=1).rot('z', 30 * k).schieb(0, .14, .02) for k in range(12)), 0)
uo = objekt('kuechenuhr', uh)
objekt('stundenzeiger', kiste(.011, .072, .003, D, (0, -.014, 0), .001), pos=(0, .14, .023), eltern=uo); objekt('minutenzeiger', kiste(.007, .104, .003, D, (0, -.016, 0), .001) + kugel((.009, .009, .004), nu=10, nv=6).farbe(ROT), pos=(0, .14, .027), eltern=uo)
export('kueche.glb', uv={'brotscheibe'})

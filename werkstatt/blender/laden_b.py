"""Vaters Laden in Niendorf -> src/modelle/laden.glb. Nur Petrol und Papier, etwas Rot. Kein Gelb: auch die Butter ist papierweiß."""
import sys, os, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helfer_b import *
neu(); random.seed(12)
W, D, G, LK, ROT, HOLZ, HK_ = P(0), P(.96), P(.3), P(.45), P(0, 0, 1), P(.62, 0, .95), P(.2, 0, .7)
def knauf(x, y, z, r=.014, f=W): return (kugel((r, r, r * .8), (x, y, z + r * .9), 12, 8) + rohr([(x, y, z - .004), (x, y, z + r * .5)], r * .45, 8)).farbe(f)

# ── Ladentheke: vorn Kassetten, hinten Schubladen, Platte aus hellem Stein
t = kiste(2.6, .045, .7, W, (0, .905, 0), .012) + kiste(2.54, .03, .64, D, (0, .876, 0), .008, LK) + kiste(2.5, .08, .56, D, (0, 0, 0), .006) + kiste(2.48, .8, .58, D, (0, .076, 0), .008, LK)
for i in range(5):
    x = (i - 2) * .485
    rahmen = [(-.21, .15, .02, .68), (.21, .15, .02, .68)]
    t = t + kiste(.42, .66, .012, W, (x, .145, .29), .005) + kiste(.385, .625, .014, D, (x, .1625, .293), .005) + kiste(.29, .53, .02, D, (x, .21, .298), .012, W)
for i in range(6): t = t + kiste(.022, .74, .03, D, ((i - 2.5) * .485, .1, .292), .009, LK) + kugel((.017, .017, .012), ((i - 2.5) * .485, .85, .302), 12, 8).farbe(W)
for i in range(4):
    x = (i - 1.5) * .6
    for y, h in ((.7, .15), (.48, .19), (.14, .31)): t = t + kiste(.555, h, .018, W, (x, y, -.292), .006) + kiste(.52, h - .035, .008, D, (x, y + .0175, -.299), .004) + rohr([(x - .05, y + h / 2, -.303), (x - .05, y + h / 2, -.325), (x + .05, y + h / 2, -.325), (x + .05, y + h / 2, -.303)], .006, 8).farbe(W)
objekt('ladentheke', t)

# ── Regal, Bretter auf .08/.48/.88/1.28/1.68 (laden.ts BRETTER), zwei Felder
t = kiste(2.16, 2.12, .02, D, (0, .06, -.185), .003)
for y in (.08, .48, .88, 1.28, 1.68, 2.1): t = t + kiste(2.14, .03, .37, W, (0, y - .03, 0), .006)
for x in (-1.08, 0, 1.08): t = t + kiste(.04, 2.1, .385, W, (x, 0, 0), .007)
for y in (.48, .88, 1.28, 1.68):
    for s in (-1, 1): t = t + gitter(lambda i, j: (s * .54 - .5 + i / 40, y - .03 - (0 if j == 0 else .018 + .014 * abs(sin(pi * i / 5))), .188), 40, 1).farbe(D)
t = t + kiste(2.24, .05, .42, W, (0, 2.1, 0), .014) + kiste(2.2, .03, .4, D, (0, 2.148, 0), .01) + kiste(2.18, .05, .36, W, (0, 0, 0), .005)
objekt('ladenregal', t)

# ── Schubladenregal: vierzig kleine Kästen für Mehl, Zucker, Nägel
t = kiste(1.1, 2.12, .36, D, (0, .04, -.01), .006, LK) + kiste(1.18, .05, .42, W, (0, 2.15, 0), .014) + kiste(1.12, .05, .38, W, (0, 0, 0), .006) + kiste(1.14, .03, .42, W, (0, .86, 0), .008)
def lade(x, y, b, h, schild=True):
    q = kiste(b, h, .02, W, (x, y, .172), .007) + knauf(x, y + h * .32, .18, .013, D)
    return q + (kiste(b * .56, h * .24, .006, D, (x, y + h * .56, .182), .002) + kiste(b * .5, h * .17, .003, W, (x, y + h * .595, .1855), .001) + kiste(b * (.2 + .2 * random.random()), .006, .002, D, (x, y + h * .67, .187), 0, seg=1) if schild else 0)
for r in range(7):
    for c in range(5): t = t + lade((c - 2) * .21, .905 + r * .175, .195, .158)
for r in range(3):
    for c in range(3): t = t + lade((c - 1) * .35, .07 + r * .262, .335, .245)
objekt('schubladenregal', t)

# ── Balkenwaage
w = kiste(.44, .035, .2, D, (0, 0, 0), .012, LK) + kiste(.36, .02, .15, W, (0, .035, 0), .008) + dreh([(0, .055), (.03, .055), (.032, .065), (.016, .08), (.012, .13), (.02, .15), (.012, .17), (.009, .27), (.016, .285), (.016, .3), (0, .3)], 20).farbe(D)
w = w + prisma([(.05 * sin(a), .05 * cos(a)) for a in [(-1 + 2 * k / 12) for k in range(13)]] + [(.036 * sin(a), .036 * cos(a)) for a in [(1 - 2 * k / 12) for k in range(13)]], .004, .001).rot('z', 180).schieb(0, .215, .014).farbe(W) + kiste(.003, .014, .002, ROT, (0, .165, .018), 0, seg=1)
wo = objekt('waage', w)
b = rohr([(-.17, .0, 0), (-.13, .014, 0), (-.06, .008, 0), (0, .016, 0), (.06, .008, 0), (.13, .014, 0), (.17, .0, 0)], [.006, .008, .0085, .012, .0085, .008, .006], 10, 4).farbe(W) + kugel((.02, .02, .014), (0, .008, 0), 16, 10).farbe(W) + kugel((.008, .008, .008), (0, .008, .012), 10, 6).farbe(ROT) + prisma([(-.004, 0), (.004, 0), (.0012, -.098), (-.0012, -.098)], .003, 0).schieb(0, 0, .018).farbe(ROT) + dreh([(0, .02), (.007, .026), (.004, .036), (.008, .046), (0, .056)], 12).farbe(W)
b = b + sum((rohr([(s * .17 + .008 * cos(a), .0 + .008 * sin(a), 0) for a in [TAU * k / 10 for k in range(11)]], .0024, 6, zu=True) for s in (1, -1)), 0).farbe(D)
objekt('balken', b, pos=(0, .3, 0), eltern=wo)
for n, s in (('schale_links', -1), ('schale_rechts', 1)):
    q = dreh([(0, 0), (.04, 0), (.066, .004), (.082, .013), (.085, .0145), (.083, .017), (.064, .0085), (.04, .0045), (0, .0045)], 32).farbe(W) + sum((rohr([(.082 * sin(a), .015, .082 * cos(a)), (.0, .185, 0)], .0015, 5) for a in (.3, .3 + TAU / 3, .3 + 2 * TAU / 3)), 0).farbe(W) + rohr([(0, .183, 0), (0, .2, 0)], .003, 6).farbe(W)
    objekt(n, q, pos=(s * .17, .092, 0), eltern=wo)
for g, d, h in ((50, .034, .046), (100, .042, .056), (250, .056, .074)):
    r = d / 2; q = dreh([(0, 0), (r * .94, 0), (r, h * .04), (r, h * .56), (r * .92, h * .62), (r * .4, h * .66), (r * .3, h * .74), (r * .52, h * .82), (r * .52, h * .92), (r * .3, h), (0, h)], 24).farbe(D)
    for i, f in enumerate(q.f):
        y = sum(q.v[j][1] for j in f) / 4
        if h * .56 < y < h * .64: q.c[i] = LK
    z = text(str(g), h * .24, .002, CAP); q = q + z.abb(lambda x, y, zz: (r * 1.01 * sin(x / r), y + h * .2, (r * 1.01 + zz) * cos(x / r))).farbe(W); objekt(f'gewicht_{g}', q)

# ── Butterblock, papierweiß, auf Pergament und Brett
def block(i, j, n, m): pass
bl = kasten(.36, .2, .2, .012, 3, (0, .128, 0)).abb(lambda x, y, z: (x + .003 * sin(y * 40 + z * 30), y + .0025 * sin(x * 31) * (y > .1), z + .003 * sin(x * 24 + y * 18))).farbe(W)
muster = sum((prisma([(.018 * cos(a) * (1 + .55 * cos(5 * a)), .018 * sin(a) * (1 + .55 * cos(5 * a))) for a in [TAU * k / 40 for k in range(40)]], .004, .0015).rot('x', -90).schieb(x, .2285, 0) for x in (-.1, 0, .1)), 0).farbe(P(.14)) + (rohr([(-.155, .229, -.075), (.155, .229, -.075), (.155, .229, .075), (-.155, .229, .075)], .0028, 6, zu=True)).farbe(P(.14))
perg = gitter(lambda i, j: (-.2 + .4 * i / 16, .026 + .006 * abs(sin(i * 1.7)) * (j in (0, 6)) + .008 * (i in (0, 16)), -.122 + .244 * j / 6), 16, 6).farbe(W)
objekt('butterblock', bl + muster + perg + kiste(.4, .022, .25, HOLZ, (0, 0, 0), .007, HK_))
griff = dreh([(0, -.05), (.009, -.049), (.013, -.042), (.0105, -.03), (.0145, 0), (.0105, .03), (.013, .042), (.009, .049), (0, .05)], 16, 1, 2).rot('x', 90)
objekt('draht', rohr([(-.165, 0, 0), (.165, 0, 0)], .0013, 6).farbe(D) + (griff.kopie().schieb(.165) + griff.kopie().schieb(-.165)).farbe(HOLZ) + (rohr([(.151, 0, 0), (.149, 0, 0)], .004, 8) + rohr([(-.151, 0, 0), (-.149, 0, 0)], .004, 8)).farbe(W))

# ── Ladentür mit Glocke (Zimmerseite +Z)
rh = sum((kiste(.06, 2.12, .1, W, (s * .49, 0, -.01), .008) for s in (1, -1)), 0) + kiste(1.04, .07, .1, W, (0, 2.095, -.01), .01) + kiste(.92, .012, .1, D, (0, 0, -.01), .003)
to = objekt('ladentuer', rh)
f = kiste(.1, 2.06, .045, D, (.055, .015, 0), .006, LK) + kiste(.1, 2.06, .045, D, (.845, .015, 0), .006, LK) + kiste(.72, .1, .044, D, (.45, 1.975, 0), .006, LK) + kiste(.72, .12, .044, D, (.45, .8, 0), .006, LK) + kiste(.72, .14, .044, D, (.45, .015, 0), .006, LK) + kiste(.7, .66, .022, D, (.45, .15, 0), .003)
f = f + kiste(.56, .5, .034, W, (.45, .23, 0), .01) + kiste(.53, .47, .038, D, (.45, .245, 0), .01, LK) + kiste(.7, .022, .026, D, (.45, 1.72, 0), .004) + sum((kiste(.022, .24, .026, D, (x, 1.735, 0), .004) for x in (.275, .45, .625)), 0)
f = f + sum(((rohr([(.845, 1.02, s * .02), (.845, 1.02, s * .055), (.75, 1.022, s * .058), (.735, 1.014, s * .056)], [.009, .01, .011, .009], 10, 3).farbe(W) + kiste(.045, .2, .006, W, (.845, .92, s * .025), .002) + kugel((.006, .009, .003), (.845, .962, s * .0285), 8, 6).farbe(D)) for s in (1, -1)), 0) + kiste(.2, .045, .006, W, (.45, .84, .024), .002) + kiste(.17, .008, .003, D, (.45, .858, .028), 0, seg=1)
objekt('fluegel', f, pos=(-.45, 0, 0), eltern=to)
gl = rohr([(-.0, .02, -.03), (0, .034, .01), (.0, .02, .035), (0, -.006, .035)], .0045, 8, 5, flach=.5).farbe(D) + dreh([(0, -.006), (.012, -.008), (.021, -.022), (.026, -.045), (.037, -.062), (.035, -.066), (.022, -.048), (0, -.02)], 24).schieb(0, 0, .035).farbe(W) + kugel(.0085, (0, -.068, .035), 10, 8).farbe(D) + kiste(.03, .014, .03, D, (0, .012, -.03), .003)
objekt('glocke', gl, pos=(.1, 2.09, .07), eltern=to)

# ── Radio
r = kiste(.45, .245, .185, HOLZ, (0, .012, 0), .022, HK_, 3) + kiste(.415, .21, .008, W, (0, .029, .0905), .003) + sum((kiste(.03, .014, .03, D, (x, 0, z), .004) for x in (-.18, .18) for z in (-.06, .06)), 0)
r = r + kiste(.235, .185, .008, D, (-.08, .041, .0935), .004) + sum((kiste(.225, .006, .006, W, (-.08, .052 + .0168 * k, .097), .0015, seg=1) for k in range(10)), 0)
r = r + kiste(.125, .062, .006, D, (.125, .164, .0945), .003) + sum((kiste(.0025, .012 if k % 4 else .022, .002, W, (.075 + .0083 * k, .196, .0985), 0, seg=1) for k in range(13)), 0) + kiste(.105, .003, .002, W, (.125, .184, .0985), 0, seg=1) + kiste(.004, .046, .004, ROT, (.142, .172, .099), .001)
for x, y, R in ((.09, .115, .023), (.16, .115, .023)): r = r + (dreh([(0, 0), (R, 0), (R, .012), (R * .86, .016), (0, .016)], 24).rot('x', 90).schieb(x, y, .0945).farbe(D) + kiste(.004, R * .8, .003, W, (x, y + .001, .111), 0, seg=1))
r = r + sum((kiste(.021, .016, .012, W if k != 1 else ROT, (.085 + .0265 * k, .055, .096), .004) for k in range(4)), 0) + rohr([(.17, .258, -.06), (.05, .33, -.075), (-.12, .43, -.095)], [.004, .003, .002], 6).farbe(D) + kugel(.006, (-.12, .43, -.095), 8, 6).farbe(D) + kiste(.03, .02, .03, D, (.17, .247, -.06), .005)
objekt('radio', r)

# ── Zeitung: nur Balken statt erfundener Schlagzeilen
z = gitter(lambda i, j: (-.155 + .31 * i / 12, .017 - .003 * sin(pi * i / 12) + (-.012 if j == 0 else 0) + .0015 * sin(i), .11 - .22 * j / 8), 12, 8).farbe(W) + sum((gitter(lambda i, j, k=k: (-.155 + .001 * k + .31 * i / 12, .002 + .0035 * k - .001 * sin(i), .11 - .003 * k - .22 * j / 2), 12, 2).farbe(P(.1 * (k % 2))) for k in range(4)), 0) + rohr([(-.155, .009, -.11), (.155, .009, -.11)], .0085, 8).farbe(W)
def druck(x, zz, b, h, f=D): return kasten(b, .0012, h, 0, 1, (x, .0165, zz)).farbe(f)
z = z + druck(0, -.088, .2, .017) + druck(0, -.07, .28, .0022) + druck(-.04, -.054, .19, .012) + druck(-.06, -.038, .15, .009)
for c, x in enumerate((-.105, -.035, .035, .105)):
    for k in range(17):
        if (c < 2 and k < 8) : continue
        if c == 3 and k < 1: continue
        z = z + druck(x - .004 * (k % 3 == 2), -.022 + .0072 * k, .058 - .008 * (k % 3 == 2), .0026)
z = z + druck(-.07, .006, .13, .05, P(.55)) + druck(-.09, .016, .05, .03, D) + druck(-.05, -.006, .02, .012, W)
objekt('zeitung', z)

# ── Stuhl mit Sprossenlehne und Binsensitz
def stange(a, b, r=.016): return rohr([a, tuple(misch(x, y, .5) for x, y in zip(a, b)), b], [r * .82, r * 1.12, r * .82], 10, 3)
s = sum((stange((sx * .19, .0, .18), (sx * .185, .46, .175), .02) for sx in (1, -1)), 0) + sum((rohr([(sx * .17, 0, -.2), (sx * .175, .45, -.17), (sx * .18, .7, -.19), (sx * .18, .92, -.235)], [.017, .02, .018, .015], 10, 4) + kugel((.02, .024, .02), (sx * .18, .93, -.237), 12, 8) for sx in (1, -1)), 0)
s = s + sum((stange((sx * .188, y, .175), (sx * .172, y, -.185), .012) for sx in (1, -1) for y in (.16, .28)), 0) + stange((-.188, .22, .178), (.188, .22, .178), .012) + stange((-.17, .22, -.19), (.17, .22, -.19), .012)
for y, z0 in ((.62, -.18), (.75, -.198), (.87, -.224)): s = s + gitter(lambda i, j: (lambda a, w: (-.175 + .35 * a, y + (.024 + .012 * sin(pi * a)) * cos(w), z0 - .03 * sin(pi * a) + .008 * sin(w)))(i / 14, TAU * j / 10), 14, 10)
sitz = gitter(lambda i, j: (lambda a, w: ((-1 + 2 * a) * .21 * (1 if w < 2 else 1), 0, 0))(i / 2, j), 2, 2)
s = s.farbe(HOLZ) + kasten(.41, .035, .4, .014, 3, (0, .455, 0)).abb(lambda x, y, z: (x * (1 - .06 * (z < 0)), y - .006 * (1 - (x / .2) ** 2) * (y > .455), z)).farbe(W)
for k in range(1, 9):
    a = .2 * k / 9; s = s + (rohr([(-a, .4745, -a * .95), (a, .4745, -a * .95), (a, .4745, a * .95), (-a, .4745, a * .95)], .0032, 5, zu=True)).farbe(HOLZ)
objekt('stuhl', s)

# ── Emailleschild, gewölbt, abgeplatzte Ecken. Erfunden: der Laden selbst
def em(b, h, r=.05, n=6): return [(sx * (b / 2 - r) + r * cos(w), sy * (h / 2 - r) + r * sin(w)) for k, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))) for w in [pi / 2 * (k + q / n) for q in range(n + 1)]]
wo_ = lambda x, y, z: (x, y + .25, z + .02 * (1 - (x / .36) ** 2))
e = prisma(em(.72, .5), .008, .003).farbe(D) + prisma(em(.68, .46, .036), .004, .001).schieb(0, 0, .005).farbe(W) + prisma(em(.655, .435, .026), .004, .001).schieb(0, 0, .0065).farbe(D) + text('Harms', .125, .003, CAP).schieb(0, -.008, .0095).farbe(W) + text('KAUFMANN IN NIENDORF', .024, .003, 'jost-variable/files/jost-latin-wght-normal.woff2' if False else CAP).schieb(0, -.09, .0095).farbe(W) + kasten(.5, .004, .003, 0, 1, (0, .145, .0095)).farbe(W) + kasten(.5, .004, .003, 0, 1, (0, -.13, .0095)).farbe(W)
e = e + sum((kugel((.012, .012, .006), (sx * .325, sy * .215, .009), 10, 6).farbe(W) for sx in (1, -1) for sy in (1, -1)), 0) + sum((prisma([(cx + r * (.7 + .5 * random.random()) * cos(a), cy + r * (.7 + .5 * random.random()) * sin(a)) for a in [TAU * k / 9 for k in range(9)]], .003, 0).schieb(0, 0, .0092).farbe(ROT) for cx, cy, r in ((.3, -.16, .022), (-.31, .12, .013), (.27, -.2, .012), (-.2, -.205, .01))), 0)
objekt('emailleschild', e.abb(wo_))
# ── Papierabroller und Bonbonglas
a = sum((kiste(.02, .17, .16, D, (s_ * .24, 0, 0), .006, LK) for s_ in (1, -1)), 0) + kiste(.5, .018, .2, HOLZ, (0, 0, 0), .006, HK_) + rohr([(-.22, .1, 0), (.22, .1, 0)], .055, 24).farbe(W) + rohr([(-.26, .1, 0), (.26, .1, 0)], .012, 10).farbe(D) + kiste(.44, .012, .02, D, (0, .035, .085), .002) + gitter(lambda i, j: (-.21 + .42 * i / 4, [.1, .06, .05, .052, .046][j], [.0551, .075, .1, .15, .19][j]), 4, 4).farbe(W)
objekt('papierrolle', a)
g = dreh([(0, 0), (.062, 0), (.07, .01), (.072, .12), (.06, .15), (.05, .158)], 28, 1, 2).farbe(W) + dreh([(0, .206), (.012, .2), (.014, .186), (.05, .176), (.058, .16), (.058, .152), (0, .152)], 28).farbe(D)
for k in range(46):
    th, y = k * 2.4, .018 + .1 * k / 46; g = g + kugel((.0125, .0125, .006), (0, 0, .0725), 8, 6).rot('z', k * 50).rot('y', math.degrees(th)).schieb(0, y, 0).farbe(ROT if k % 2 else D)
objekt('bonbonglas', g)
export('laden.glb')

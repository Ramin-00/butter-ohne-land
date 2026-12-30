"""Baukasten der Figuren -> src/modelle/figuren.glb. Zusammenbau in src/modelle/figur.ts.
Farbkanal r = Slot (s+.5)/32, g = Variante (feine Nahtlinie), b = 1: ohne Muster."""
import sys, os, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helfer_b import *
neu()
HAUT, NASE, HAAR, AUGE, BRAUE, MANTEL, BESATZ, KNOPF, HEMD, SCHLIPS, HOSE, SCHUH, SOHLE, HUT, BAND, BRILLE, TASCHE, TASCHE2, METALL, AERMEL, TUCH, STRUMPF, PAPIER, DUNKEL = range(24)
def S(slot, var=0, glattf=0): return ((slot + .5) / 32, var, glattf)
TEILE = {}
def teil(name, t, winkel=50): TEILE[name] = t; objekt('f_' + name, t, winkel)

# ───────── Kopf (Drehpunkt Halsansatz, y 0 .. .46)
KX, KY, KZ, KM = .205, .23, .198, .23
def _hk(th, ph):
    s = max(0, sin(ph)) ** .86; c = cos(ph); return (KX * s * sin(th), KM + KY * c, KZ * s * cos(th))
def HK(th, y, d=0.):
    """Kopffläche über Winkel (0 = vorn, + = rechts) und Höhe"""
    return HP(th, acos(klemm((y - KM) / KY, -1, 1)), d)
def HP(th, ph, d=0.):
    p = _hk(th, ph); n = _norm3((p[0] / KX ** 2, (p[1] - KM) / KY ** 2, p[2] / KZ ** 2)); return tuple(a + b * d for a, b in zip(p, n))
def _norm3(a): l = sqrt(sum(x * x for x in a)) or 1; return tuple(x / l for x in a)
def phi(y): return acos(klemm((y - KM) / KY, -1, 1))
def kappe(yh, d, n=48, m=14, rand=.6):
    """Kappe vom Scheitel bis zur Linie yh(th); Dicke d(th,s)"""
    zeilen = [(k / m, 1) for k in range(m)] + [(.985, .95), (1, rand), (1, -.35)]
    def pt(i, j):
        th = TAU * i / n - pi; s, k = zeilen[j]; w = th if th > -pi + 1e-9 else -pi
        return HP(w, phi(yh(w)) * s, d(w, s) * k if k > 0 else -.004)
    return gitter(pt, n, len(zeilen) - 1, True, lambda i, j: (lambda w: (w * .2, phi(yh(max(-pi, min(pi, w)))) * zeilen[j][0] * -.23 + (.03 if zeilen[j][1] < 0 else .012 * (1 - zeilen[j][1]))))(TAU * i / n - pi))
def rille(th, s, k=13, t=.007, zug=2.2): return t * abs(sin((th + zug * .1 * s) * k)) ** .7 * sanft(.05, .35, s)
def vorn(th): return .5 + .5 * cos(th)      # 1 vorn, 0 hinten
def aufs(x, y, d=0.):                        # Punkt der Gesichtsfläche an (x,y)
    return HK(math.asin(klemm(x / (KX * max(.05, sin(phi(y))) ** .86), -1, 1)), y, d)

kopf = gitter(lambda i, j: HP(TAU * i / 48 - pi, pi * j / 32), 48, 32, True, lambda i, j: (i * .02, j * .02)).farbe(S(HAUT))
teil('kopf', kopf)
teil('hals', dreh([(.0, -.06), (.086, -.06), (.082, 0), (.09, .06), (0, .06)], 24).farbe(S(HAUT)))
teil('auge', kugel((.0175, .0225, .009), nu=18, nv=10).farbe(S(AUGE)) + kugel((.0052, .0058, .003), (-.0055, .0085, .0082), 10, 6).farbe(S(PAPIER)))
teil('braue', rohr([(-.034, -.006, 0), (-.012, .004, .006), (.014, .005, .004), (.036, -.006, -.006)], [.005, .0085, .009, .006], 8, 4, flach=.8).farbe(S(BRAUE)))
teil('braue_buschig', rohr([(-.04, -.008, 0), (-.012, .005, .008), (.016, .008, .006), (.046, -.012, -.01)], [.008, .014, .015, .006], 8, 4).farbe(S(BRAUE)))
teil('ohr', (kugel((.02, .042, .034), nu=14, nv=10) ).farbe(S(HAUT)) + kugel((.012, .022, .017), (.012, .002, .005), 12, 8).farbe(S(NASE)))
teil('nase_kugel', kugel((.037, .035, .036), (0, 0, .02)).farbe(S(NASE)))
teil('nase_stups', kugel((.029, .026, .034), (0, .004, .014)).farbe(S(NASE)))
teil('nase_knolle', (kugel((.046, .04, .046), (0, 0, .028), 20, 14) + kugel((.024, .022, .026), (.038, -.008, .008), 12, 8).paar()).farbe(S(NASE)))
teil('nase_lang', rohr([(0, .06, -.004), (0, .03, .02), (0, -.012, .05), (0, -.035, .05)], [.012, .022, .033, .029], 16, 4).farbe(S(NASE)))
teil('nase_haken', rohr([(0, .062, -.006), (0, .045, .024), (0, .012, .052), (0, -.028, .044)], [.012, .021, .025, .021], 16, 4).farbe(S(NASE)))
teil('nase_spitz', rohr([(0, .035, -.006), (0, .008, .03), (0, .004, .074)], [.026, .026, .012], 16, 4).farbe(S(NASE)))
# feine Falten
def strich(pts, r=.0024): return rohr([aufs(x, y, .0005) for x, y in pts], r, 6, 4).farbe(S(DUNKEL))
AUGF = strich([(.053, .228), (.076, .221), (.099, .229)], .002)
KRAEHE = strich([(.124, .272), (.143, .283)], .002) + strich([(.126, .258), (.147, .257)], .002)
teil('falten_1', AUGF.paar())
teil('falten_2', (AUGF + strich([(.06, .215), (.08, .209), (.1, .217)], .0018) + KRAEHE).paar() + strich([(-.05, .345), (0, .351), (.05, .345)], .002) + strich([(-.035, .362), (0, .366), (.035, .362)], .0018))

# ───────── Haare
def r_kurz(th): return misch(.125, .36, sanft(.42, .72, vorn(th))) if vorn(th) < .72 else .36 + .012 * sin(th * 3)
def scheitel(th, s, d=.02): return d * (.6 + .4 * sin(pi * min(1, s * .9 + .25))) + .012 * sanft(-.2, .5, sin(th - .5)) * (1 - s) * vorn(th)
teil('haar_kurz', (kappe(lambda t: r_kurz(t), lambda t, s: scheitel(t, s, .02) + .012 * vorn(t) * sanft(.55, .9, s) + rille(t, s, 9), 72)
     + flicken(lambda u, v, d: HK(u, v, d + .004), lambda a, b: (1.36 + a * .3, .2 + b * .12), .009, 3, 6, .6).paar()).farbe(S(HAAR)))
def locke_tolle(): # geschwungene Tolle
    return rohr([HK(-.62, .375, .02), HK(-.2, .395, .04), HK(.35, .385, .045), HK(.85, .345, .024)], [.022, .034, .03, .012], 12, 5, flach=.8)
teil('haar_tolle', (kappe(lambda t: r_kurz(t), lambda t, s: scheitel(t, s, .02) + rille(t, s, 9), 72) + locke_tolle() + flicken(lambda u, v, d: HK(u, v, d + .004), lambda a, b: (1.3 + a * .36, .17 + b * .15), .011, 3, 6, .6).paar()).farbe(S(HAAR)))
def kranz(y0, y1, d, von=.5): # Haarkranz: hinter den Ohren, tiefer im Nacken
    def pt(i, j):
        t = i / 44; th = (von + t * (2 - 2 * von)) * pi; mitte = sin(pi * t) ** .6; u = y0 - .1 * mitte; o = y1 + .015 * mitte; y, k = [(u, -.004), (u, d * .7), (misch(u, o, .3), d), (misch(u, o, .7), d * .85), (o, d * .4), (o, -.004)][j]
        return HK(th, y, k + (.005 * abs(sin(t * 40)) if 0 < j < 5 else 0)) if 0 < i < 44 else HK(th, y, -.004)
    return gitter(pt, 44, 5)
teil('haar_kranz', (kranz(.17, .32, .036) + kugel((.018, .05, .03), HK(.42 * pi, .285, .004), 12, 8).paar()).farbe(S(HAAR)))
teil('haar_kranz_duenn', kranz(.18, .285, .02, .54).farbe(S(HAAR)))
teil('haar_strich', sum((rohr([HK(a, .27 + .02 * k, .006), HK(a * .5, .43, .008), HK(-1.2 + .1 * k, .3, .006)], .006, 6, 6) for k, a in enumerate((1.5, 1.32, 1.14))), 0).farbe(S(HAAR)))
random.seed(4)
def locken(yh, r0, n=70, offen=None, saat=4):
    random.seed(saat); t = kappe(yh, lambda th, s: r0 * .55, 36, 8)
    for i in range(n):
        y = 1 - 2 * (i + .5) / n; th = (i * 2.399963) % TAU - pi; ph = acos(y); hy = KM + KY * y
        if hy < yh(th) - .004: continue
        r = r0 * random.uniform(.85, 1.12); p = HP(th, ph, r0 * .55); t = t + kugel((r, r * .92, r), p, 10, 6)
    return t.farbe(S(HAAR))
teil('haar_dauerwelle', locken(lambda t: misch(.13, .37, sanft(.45, .74, vorn(t))), .046, 84))
teil('haar_dauerwelle_gross', locken(lambda t: misch(.05, .365, sanft(.5, .76, vorn(t))), .064, 70, saat=9))
teil('haar_kurzlocken', locken(lambda t: misch(.17, .385, sanft(.4, .72, vorn(t))), .034, 120, saat=2))
def lang(y_seite, y_hinten, stirn, d=.03, ausstell=0.):
    def yh(t): v = vorn(t); return misch(misch(y_hinten, y_seite, sanft(.1, .5, v)), stirn, sanft(.62, .74, v))
    return kappe(yh, lambda t, s: d * (.7 + .5 * sin(pi * min(1, s * .7))) + ausstell * sanft(.75, 1, s) * (1 - sanft(.5, .7, vorn(t))) + rille(t, s, 11), 88, 16)
teil('haar_bob', (lang(.075, .06, .345, .034, .014)).farbe(S(HAAR)))
teil('haar_lang', (lang(.03, .01, .37, .03, .03) + rohr([HK(-1.12, .25, .05), HK(-.8, .35, .056), HK(-.4, .41, .05), HK(-.04, .438, .04)], [.012, .026, .03, .02], 12, 5).paar()).farbe(S(HAAR)))
teil('haar_beatle', (lang(.085, .03, .315, .03, .02) + sum((rohr([HK(a * .5, .42, .02), HK(a * .85, .36, .03), HK(a, .312, .022)], [.02, .024, .012], 8, 4, flach=.7) for a in (-.7, -.35, 0, .35, .7)), 0)).farbe(S(HAAR)))
def zopf(): return rohr([HK(pi, .33, .02), (0, .31, -.27), (0, .2, -.32), (0, .08, -.29), (0, .03, -.31)], [.026, .05, .056, .04, .008], 14, 5)
teil('haar_zopf', (kappe(lambda t: misch(.12, .375, sanft(.4, .7, vorn(t))), lambda t, s: .015 + rille(t, s, 9), 72) + zopf()).farbe(S(HAAR)) + rohr([(.034 * cos(a), .325 + .034 * sin(a), -.232) for a in [TAU * k / 14 for k in range(15)]], .011, 8, zu=True).farbe(S(BAND)))
teil('haar_dutt', (kappe(lambda t: misch(.13, .378, sanft(.42, .74, vorn(t))) - .02 * abs(sin(t)) * (vorn(t) > .6), lambda t, s: .022 + .012 * abs(sin(t)) ** .5 * sanft(.3, .8, s) + rille(t, s, 9, .008), 72) + kugel((.078, .066, .078), (0, .488, -.05), 20, 12) + sum((rohr([(.076 * cos(w) * sin(q), .488 + .066 * cos(q), -.05 + .078 * sin(w) * sin(q)) for w, q in [(a + 1.6 * k / 8, .25 + 1.35 * k / 8) for k in range(9)]], .012, 6) for a in [TAU * m / 7 for m in range(7)]), 0)).farbe(S(HAAR)))
teil('haar_vokuhila', (kappe(lambda t: misch(-0.0, .372, sanft(.36, .66, vorn(t))), lambda t, s: .024 + .02 * sanft(.8, 1, s) * (1 - vorn(t)) + .02 * vorn(t) * sanft(.5, .9, s) + rille(t, s, 11), 88) + sum((kugel((.03, .045, .024), HK(a, .4 + .01 * cos(a * 5), .024), 10, 8) for a in (-.75, -.4, 0, .4, .75)), 0)).farbe(S(HAAR)))
teil('haar_fransen', sum((rohr([HK(a, .4, .008), HK(a * 1.12, .352, .02), HK(a * 1.2, .325, .014)], [.02, .024, .008], 10, 4, flach=.7) for a in (-.62, -.3, .02, .34, .66)), 0).farbe(S(HAAR)))
teil('haar_stirnlocken', sum((kugel(.034, HK(a, .372 - .012 * abs(a), .012), 12, 8) for a in (-.85, -.55, -.27, 0, .27, .55, .85)), 0).farbe(S(HAAR)))
teil('haarband', gitter(lambda i, j: (lambda a, b: ((KX + .046 + .006 * cos(b)) * sin(a), KM + (KY + .046 + .006 * cos(b)) * cos(a), .02 + .024 * sin(b)))(-1.75 + 3.5 * i / 40, TAU * j / 10), 40, 10).farbe(S(BAND)))
# Bärte
def bart(d=.035, unten=0.):
    def karte(a, b): th = (a * 2 - 1) * 1.62; o = misch(.178, .262, sanft(.55, 1.5, abs(th))) ; return th, misch(.012 - unten, o, b)
    return flicken(lambda u, v, dd: HK(u, max(.004, v), dd * (1 + .5 * (vorn(u) > .5) * (1 - v / .2)) if dd > 0 else dd), karte, d, 24, 10, .1)
schnauz = rohr([(0, .176, .215), (.034, .17, .212), (.072, .15, .196), (.094, .15, .172)], [.017, .021, .016, .005], 12, 5).paar()
teil('schnauzer', schnauz.kopie().farbe(S(HAAR, 1)))
teil('vollbart', (bart(.04) + kugel((.1, .075, .06), (0, .035, .15), 20, 12)).farbe(S(HAAR)) + schnauz.kopie().farbe(S(HAAR, 1)))
teil('koteletten', flicken(lambda u, v, d: HK(u, v, d), lambda a, b: (misch(1.05 + .2 * b, 1.6, a), .09 + b * .2), .016, 5, 8, .5).paar().farbe(S(HAAR)))

# ───────── Kopfbedeckungen
def tuchlinie(t): v = vorn(t); return misch(misch(.02, .035, sanft(0, .4, v)), .362, sanft(.56, .74, v))
def kopftuch():
    k = kappe(tuchlinie, lambda t, s: .03 + .014 * vorn(t) * sanft(.6, .95, s) + .02 * (1 - vorn(t)) * sanft(.3, .9, s), 60, 18, .75)
    zipfel = gitter(lambda i, j: (lambda a, b: (misch(-.17, .17, a) * (1 - b), misch(.12, -.09, b), -.222 - .02 * sin(pi * a) - .02 * b))(i / 8, j / 6), 8, 6)
    band = rohr([HK(1.32, .1, .02), HK(.95, .03, .018), (.045, -.008, .135), (0, -.012, .155)], [.032, .028, .02, .016], 12, 5, flach=.6).paar()
    knoten = kugel((.026, .022, .022), (0, -.012, .165), 14, 10)
    ecken = rohr([(.01, -.014, .17), (.045, -.035, .19), (.07, -.085, .185)], [.012, .026, .008], 10, 5, flach=.45) + rohr([(-.01, -.014, .17), (-.035, -.045, .192), (-.045, -.1, .185)], [.012, .024, .007], 10, 5, flach=.45)
    return (k + zipfel + band).farbe(S(TUCH)) + (knoten + ecken).farbe(S(TUCH, 1))
teil('kopftuch', kopftuch())
def krempe(r0, r1, y, senk, dicke=.012, vornsenk=0., n=48):
    pr = [(r0, .0), (misch(r0, r1, .5), senk * .3), (r1, senk), (r1 + dicke * .5, senk + dicke * .5), (r1, senk + dicke), (misch(r0, r1, .5), senk * .3 + dicke), (r0, dicke)]
    return gitter(lambda i, j: (lambda w: (pr[j][0] * sin(w), y + pr[j][1] - vornsenk * max(0, cos(w)) * (pr[j][0] - r0) / (r1 - r0) + .35 * vornsenk * abs(sin(w)) ** 3 * (pr[j][0] - r0) / (r1 - r0), pr[j][0] * .97 * cos(w)))(TAU * i / n), n, len(pr) - 1, True)
def hut():
    pr = glatt([(.214, 0), (.212, .05), (.2, .11), (.176, .152), (.12, .162), (.05, .15), (0, .146)], 4)
    def pt(i, j):
        w = TAU * i / 48; r, y = pr[j]; x, z = r * sin(w), r * .98 * cos(w); h = sanft(.09, .15, y)
        y -= h * .045 * math.exp(-(x / .05) ** 2) * (1 + .3 * cos(w)); x *= 1 - h * .18 * sanft(0, .15, z); return (x, .345 + y, z)
    krone = gitter(pt, 48, len(pr) - 1, True).farbe(S(HUT)); bandt = dreh([(.214, .0), (.222, .002), (.221, .036), (.21, .04)], 48, .98).schieb(0, .347).farbe(S(BAND))
    schleife = kasten(.012, .034, .05, .005, 2, (.222, .366, .0)).farbe(S(BAND, 1))
    return (krone + bandt + schleife + krempe(.2, .298, .343, .004, .012, .03).farbe(S(HUT, 1))).rot('x', -5).schieb(0, 0, -.03)
teil('hut', hut())
teil('damenhut', (dreh([(.222, -.02), (.232, .0), (.226, .06), (.19, .125), (.12, .152), (0, .156)], 48, .98, 4).schieb(0, .335).farbe(S(HUT)) + krempe(.2, .262, .325, -.03, .014, .0).farbe(S(HUT, 1)) + dreh([(.226, .0), (.241, .004), (.238, .036), (.226, .04)], 48, .98).schieb(0, .335).farbe(S(BAND))
     + sum((kugel((.026, .026, .014), (.03 * cos(a), .362 + .03 * sin(a), 0), 10, 8).rot('y', 0) for a in [TAU * k / 5 for k in range(5)]), 0).rot('y', 0).abb(lambda x, y, z: (x * .8 + .13, y, z + .2)).farbe(S(BAND, 1)) + kugel(.014, (.13, .362, .214), 10, 8).farbe(S(KNOPF))).rot('x', -6).schieb(0, .0, -.035))
def schirm(y, tiefe, breit=.98, neig=.35, d=.012):
    def pt(i, j):
        a = (i / 20 * 2 - 1) * breit; k, dy = [(0, 0), (.5, 0), (.92, 0), (1, d * .5), (.92, d), (.5, d), (0, d)][j]
        r = .2 + k * tiefe * cos(a / breit * pi / 2) ** .7; return (r * sin(a), y + dy - neig * (r - .2) - .035 * k * sin(a) ** 2 * 1.5, r * .99 * cos(a))
    return gitter(pt, 20, 6)
def tellermuetze(hoch=.075, teller=.262):
    steg = dreh([(.2, -.012), (.216, -.012), (.22, .055), (.2, .058)], 48, .98).schieb(0, .345).farbe(S(BAND))
    tel = dreh([(.215, .052), (.235, .06), (teller, .06 + hoch * .55), (teller - .006, .06 + hoch * .8), (teller * .75, .06 + hoch), (0, .066 + hoch)], 48, .98, 4).abb(lambda x, y, z: (x, y + .345 + z * .16, z)).farbe(S(HUT))
    return steg, tel
def dienst():
    s, t = tellermuetze(.085, .272); paspel = dreh([(.219, .0), (.225, .004), (.219, .009)], 48, .98)
    return (s + t + paspel.kopie().schieb(0, .396).farbe(S(BESATZ)) + schirm(.342, .095, .95, .45).farbe(S(DUNKEL)) + kugel((.02, .024, .008), (0, .374, .216), 14, 8).farbe(S(METALL)) + kugel((.03, .024, .008), (0, .432, .252), 14, 8).farbe(S(METALL)) + rohr([(.2 * sin(a), .352 - .004 * cos(a), .214 * cos(a) + .006) for a in [(-1.1 + 2.2 * k / 14) for k in range(15)]], .006, 8).farbe(S(METALL, 1))).rot('x', -5).schieb(0, 0, -.018)
teil('dienstmuetze', dienst())
def kapitaen():
    s, t = tellermuetze(.07, .262); anker = (rohr([(0, .395, .224), (0, .362, .224)], .0045, 6) + rohr([(-.018, .374, .222), (-.011, .362, .225), (0, .359, .226), (.011, .362, .225), (.018, .374, .222)], .0045, 6, 3) + rohr([(-.011, .387, .224), (.011, .387, .224)], .004, 6)).farbe(S(METALL))
    return (s + t + anker + schirm(.342, .085, .95, .4).farbe(S(DUNKEL)) + rohr([(.2 * sin(a), .353, .214 * cos(a) + .006) for a in [(-1.1 + 2.2 * k / 14) for k in range(15)]], .007, 8).farbe(S(METALL, 1))).rot('x', -7).schieb(0, 0, -.02)
teil('kapitaensmuetze', kapitaen())
teil('elbsegler', (dreh([(.2, -.012), (.215, -.012), (.217, .04), (.2, .042)], 48, .98).schieb(0, .345).farbe(S(BAND)) + dreh([(.212, .036), (.244, .05), (.246, .075), (.2, .1), (0, .108)], 48, .98, 4).abb(lambda x, y, z: (x, y + .345 + z * .1, z)).farbe(S(HUT)) + schirm(.342, .07, .9, .45).farbe(S(DUNKEL)) + rohr([(.2 * sin(a), .354 + .004 * cos(a * 9), .214 * cos(a) + .006) for a in [(-1.1 + 2.2 * k / 30) for k in range(31)]], .007, 8).farbe(S(KNOPF))).rot('x', -6).schieb(0, 0, -.018))
teil('schiebermuetze', (kappe(lambda t: misch(.29, .35, vorn(t)), lambda t, s: .03 + .012 * sin(pi * s), 48, 12).farbe(S(HUT)) + gitter(lambda i, j: (lambda w, k: ((.245 * k) * sin(w), .455 - .055 * k ** 3 + .0 * k + (-.055 * k * cos(w)), .045 + .235 * k * cos(w)))(TAU * i / 40, (0, .35, .7, .9, 1, .97, .8)[j]) if j < 5 else (lambda w, k: (.245 * k * sin(w), .455 - .055 - .022 * (j - 4) - .055 * k * cos(w), .045 + .235 * k * cos(w)))(TAU * i / 40, (0, 0, 0, 0, 1, .97, .8)[j]), 40, 6, True).farbe(S(HUT)) + schirm(.345, .085, .85, .5, .013).farbe(S(HUT, 1)) + kugel((.014, .008, .014), (0, .458, .045), 10, 6).farbe(S(HUT, 1))))
def strickmuetze(bommel=True):
    k = kappe(lambda t: .33, lambda t, s: .028 + .022 * (1 - s), 48, 12).farbe(S(HUT)) + gitter(lambda i, j: (lambda a: HK(TAU * i / 48 - pi, .345 + .034 * sin(a), .03 + .017 * cos(a)))(TAU * j / 10), 48, 10, True).farbe(S(BAND))
    if bommel:
        random.seed(3); k = k + sum((kugel(.03, tuple(a + b for a, b in zip((0, .535, 0), _norm3((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))))) if False else (lambda q: (q[0] * .038, .53 + q[1] * .036, q[2] * .038))(_norm3((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1)))), 8, 6) for _ in range(22)), 0).farbe(S(BAND, 1))
    return k
teil('pudelmuetze', strickmuetze())
teil('baskenmuetze', (dreh([(.2, -.01), (.214, -.008), (.216, .012), (.27, .03), (.275, .06), (.2, .095), (0, .108)], 48, .96, 4).abb(lambda x, y, z: (x + .02, y + .355 - .12 * x, z)).farbe(S(HUT)) + rohr([(.02, .455, 0), (.024, .485, 0)], .007, 8).farbe(S(HUT, 1))))
teil('schirmmuetze', (kappe(lambda t: .335, lambda t, s: .022 + .012 * sin(pi * s) + .01 * vorn(t) * sanft(.3, .8, s), 48, 12).farbe(S(HUT)) + schirm(.342, .13, .8, .22, .012).farbe(S(BAND)) + kugel((.012, .007, .012), (0, .486, 0), 10, 6).farbe(S(BAND)) + flicken(HK, lambda a, b: (a * .8 - .4, .362 + b * .055), .032, 8, 5, .8).farbe(S(BESATZ))))
def kapuze(): return None

# ───────── Brillen (Augen bei x ±.075, y .262)
AX, AY = .075, .262
def brille(form, r=.0062, dy=0., dz=.022):
    t = Teil()
    for s in (1, -1):
        p = []
        for k in range(28):
            a = TAU * k / 28; e = form(a); x, y = s * AX + s * e[0], AY + dy + e[1]; z = aufs(s * AX, y * .3 + AY * .7)[2] + dz - .35 * max(0, abs(x) - AX) ; p.append((x, y, z))
        t = t + rohr(p, r, 8, zu=True)
    zv = aufs(0, AY)[2] + dz
    t = t + rohr([(-.034, AY + dy + .006, zv - .008), (0, AY + dy + .014, zv + .002), (.034, AY + dy + .006, zv - .008)], r, 8, 4)
    t = t + rohr([(.122, AY + dy + .008, .165 + dz - .012), (.19, AY + .012, .115), (.222, AY + .01, .03), (.226, AY - .012, -.02)], r * .9, 8, 5).paar()
    return t.farbe(S(BRILLE))
teil('brille_rund', brille(lambda a: (.043 * cos(a), .043 * sin(a))))
teil('brille_horn', brille(lambda a: (.05 * cos(a) * (1 + .05 * sin(a)), .036 * sin(a) + .008 * cos(a) * (sin(a) > 0)), .0095))
teil('brille_gross', brille(lambda a: (.055 * (abs(cos(a)) ** .75) * (1 if cos(a) > 0 else -1), .05 * (abs(sin(a)) ** .75) * (1 if sin(a) > 0 else -1) - .006), .0068))
teil('brille_schmal', brille(lambda a: (.04 * cos(a), .021 * sin(a)), .0044, -.031, .034))
teil('ohrring', kugel(.013, (.212, .175, .01), 12, 8).paar().farbe(S(METALL)))
teil('bleistift', (rohr([(.222, .272, .13), (.236, .3, -.06)], .0085, 6).farbe(S(KNOPF)) + rohr([(.222, .272, .13), (.2215, .268, .15)], [.008, .002], 6).farbe(S(PAPIER)) + rohr([(.236, .3, -.06), (.2368, .302, -.072)], .009, 6).farbe(S(DUNKEL))))
teil('pfeife', (rohr([(.05, .128, .2), (.07, .105, .26), (.078, .085, .3), (.08, .09, .318)], [.0065, .007, .009, .012], 10, 5).farbe(S(DUNKEL)) + dreh([(0, -.035), (.022, -.033), (.028, -.01), (.027, .028), (.02, .03), (.018, .012), (0, .01)], 18).schieb(.08, .118, .326).farbe(S(TASCHE))))

# ───────── Körper: Profile [(y, rx, rz)] von oben nach unten
SCHULTER = [(1.262, .078, .078), (1.236, .1, .092), (1.2, .165, .13), (1.145, .222, .163)]
PR = {
 'mantel': SCHULTER + [(1.05, .243, .186), (.9, .255, .208), (.75, .283, .24), (.6, .315, .272), (.48, .338, .296), (.415, .345, .302)],
 'kleid': SCHULTER + [(1.05, .236, .19), (.93, .224, .185), (.85, .222, .182), (.76, .262, .22), (.6, .32, .275), (.45, .355, .31), (.42, .358, .312)],
 'schuerze': SCHULTER + [(1.05, .246, .198), (.92, .258, .22), (.75, .29, .25), (.58, .315, .274), (.48, .322, .28), (.44, .323, .28)],
 'kittel': SCHULTER + [(1.05, .244, .186), (.9, .254, .2), (.75, .27, .214), (.6, .285, .228), (.48, .296, .238), (.43, .298, .24)],
 'jacke': SCHULTER + [(1.05, .246, .188), (.92, .256, .204), (.78, .266, .214), (.66, .276, .222), (.6, .279, .225)],
 'strick': SCHULTER + [(1.05, .246, .192), (.92, .262, .214), (.78, .276, .23), (.66, .286, .238), (.58, .278, .23)],
 'blouson': [(1.262, .08, .08), (1.236, .11, .096), (1.206, .185, .132), (1.15, .245, .168), (1.05, .266, .196), (.92, .278, .212), (.8, .286, .22), (.72, .272, .212), (.68, .245, .196), (.62, .243, .194)],
}
_fein = {k: sorted(glatt(v, 6)) for k, v in PR.items()}
def profil(art, y):
    p = _fein[art]
    if y <= p[0][0]: return p[0][1:]
    for a, b in zip(p, p[1:]):
        if y <= b[0]: t = (y - a[0]) / max(1e-6, b[0] - a[0]); return misch(a[1], b[1], t), misch(a[2], b[2], t)
    return p[-1][1:]
def KS(art, puff=None):
    def pos(u, y):
        rx, rz = profil(art, y); k = 1 + (puff(y) if puff else 0); return (rx * k * sin(u), y, rz * k * cos(u))
    def f(u, y, d=0.):
        p = pos(u, y); a = _sub3(pos(u + .02, y), pos(u - .02, y)); b = _sub3(pos(u, min(1.26, y + .01)), pos(u, y - .01)); n = _norm3((a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]))
        return tuple(q + m * d for q, m in zip(p, n))
    return f
def _sub3(a, b): return tuple(x - y for x, y in zip(a, b))
def rumpf(art, puff=None, n=44, m=30):
    f = KS(art, puff); y0, y1 = PR[art][-1][0], PR[art][0][0]; R = .28
    zeil = [(misch(y1, y0, j / m), 1) for j in range(m + 1)] + [(y0 - .012, .985), (y0 - .008, .93), (y0 + .03, .88), (y0 + .04, 0)]
    def pt(i, j): y, k = zeil[j]; x, _, z = f(TAU * i / n - pi, max(y0, y)); return (x * k, y, z * k)
    return gitter(pt, n, len(zeil) - 1, True, lambda i, j: ((i / n - .5) * TAU * R, zeil[j][0]))
def knopf(f, u, y, r=.017, slot=KNOPF, d=.012): 
    p, q = f(u, y, d), f(u, y, d + .01); n = _norm3(_sub3(q, p)); k = kugel((r, r, r * .42), nu=14, nv=8); gier = atan2(n[0], n[2]); nick = -math.asin(n[1])
    return k.rot('x', math.degrees(nick)).rot('y', math.degrees(gier)).schieb(*p).farbe(S(slot))
def leiste(f, u0, u1, y0, y1, slot, var=1, d=.009, glattf=0, ecke=.15, nu=5, nv=20): return flicken(f, lambda a, b: (misch(u0, u1, a), misch(y0, y1, b)), d, nu, nv, ecke).farbe(S(slot, var, glattf))
def tasche(f, u, y, b=.3, h=.11, slot=MANTEL, klappe=True, d=.011):
    t = leiste(f, u - b / 2, u + b / 2, y - h, y, slot, 1, d, 0, .35, 6, 6)
    return t + (leiste(f, u - b / 2 - .015, u + b / 2 + .015, y - .03, y + .008, slot, 0, d + .007, 0, .3, 6, 3) if klappe else 0)
def rundkragen(f, slot=BESATZ, tief=.085, d=.014, offen=.05, var=0):
    return flicken(f, lambda a, b: (lambda u: (u, misch(1.236 - tief * (1 + .35 * math.exp(-((abs(u) - .5) / .5) ** 2)), 1.258, b)))(misch(offen, TAU - offen, a) if False else misch(-pi + 0, pi, a)), d, 48, 5, 0).farbe(S(slot, var, 1))
def bubikragen(f, slot=BESATZ, tief=.09, d=.015, var=0):
    h = flicken(f, lambda a, b: (misch(.03, pi, a), misch(1.24 - tief * (.75 + .45 * math.exp(-((a * pi - .5) / .45) ** 2)), 1.259, b)), d, 26, 6, .35); return h.paar().farbe(S(slot, var, 1))
def revers(f, unten=.93, slot=BESATZ, var=0, breit=.62, d=.013):
    def karte(a, b): y = misch(unten, 1.235, b); innen = .03 + .42 * b ** 1.1; aussen = innen + breit * (.12 + .88 * sin(pi * min(1, .12 + b * .62))) ; return misch(innen, aussen, a), y
    r = flicken(f, karte, d, 7, 14, .1); k = flicken(f, lambda a, b: (misch(.52, pi, a), misch(1.165 + .02 * a, 1.262, b)), d + .006, 22, 5, .3)
    return r.paar().farbe(S(slot, var, 1)) + k.paar().farbe(S(slot, 1 - var, 1))
def hemd_v(f, unten=.93, breit=.5, schlips=True, slot=HEMD):
    h = flicken(f, lambda a, b: (lambda y: ((a * 2 - 1) * (.02 + breit * b ** 1.1), y))(misch(unten, 1.25, b)), .005, 10, 14, 0, .002).farbe(S(slot, 0, 0))
    kr = (flicken(f, lambda a, b: (misch(.06 + .12 * (1 - b), .8, a), misch(1.185 + .035 * a, 1.262, b)), .017, 8, 5, .2)).paar().farbe(S(slot, 1, 1)); t = h + kr
    if schlips:
        t = t + flicken(f, lambda a, b: ((a * 2 - 1) * misch(.15, .075, b), misch(unten - .0, 1.2, b)), .011, 5, 12, .2).farbe(S(SCHLIPS, 0)) + kugel((.026, .022, .016), f(0, 1.205, .014), 12, 8).farbe(S(SCHLIPS, 1, 0))
    return t
def saum(f, art, h=.05, slot=BESATZ, d=.01): y0 = PR[art][-1][0]; return gitter(lambda i, j: f(TAU * i / 48 - pi, *[(y0, -.002), (y0 + .002, d), (y0 + h * .5, d * 1.25), (y0 + h, d), (y0 + h + .002, -.002)][j]), 48, 4, True, lambda i, j: (i / 48 * 1.76, j * h / 4)).farbe(S(slot))

# Damenmantel
f = KS('mantel'); teil('mantel', rumpf('mantel').farbe(S(MANTEL)) + leiste(f, -.09, .26, .418, 1.24, MANTEL, 1, .009, 0, .05) + sum((knopf(f, .1, y, .023) for y in (1.09, .95, .81, .67)), 0) + bubikragen(f) + tasche(f, .78, .77, .42, .13) + tasche(f, -.78, .77, .42, .13))
# schwerer Wintermantel mit Pelzkragen
random.seed(8); pelz = sum((kugel(.05 * random.uniform(.85, 1.15), (lambda u: f(u, 1.215 - .03 * max(0, cos(u)), .018))(TAU * k / 22), 10, 6) for k in range(22)), 0)
teil('mantel_pelz', rumpf('mantel').farbe(S(MANTEL)) + leiste(f, -.09, .26, .418, 1.24, MANTEL, 1, .009, 0, .05) + sum((knopf(f, .1, y, .025) for y in (1.03, .87, .71)), 0) + pelz.farbe(S(BESATZ)) + tasche(f, .78, .77, .42, .13) + tasche(f, -.78, .77, .42, .13))
# Herrenmantel
f = KS('kittel'); teil('herrenmantel', rumpf('kittel').farbe(S(MANTEL)) + hemd_v(f, .98) + leiste(f, -.1, .24, .432, .99, MANTEL, 1, .008, 0, .05) + revers(f, .97, MANTEL, 1) + sum((knopf(f, .1, y, .019) for y in (.93, .79, .65)), 0) + tasche(f, .82, .74, .46, .14) + tasche(f, -.82, .74, .46, .14))
# Kaufmannskittel
teil('kittel', rumpf('kittel').farbe(S(MANTEL)) + hemd_v(f, 1.0) + leiste(f, -.08, .2, .432, 1.0, MANTEL, 1, .007, 0, .05) + revers(f, .99, MANTEL, 1, .5) + sum((knopf(f, .08, y, .016) for y in (.95, .83, .71, .59)), 0) + tasche(f, .84, .74, .5, .16, klappe=False) + tasche(f, -.84, .74, .5, .16, klappe=False)
     + tasche(f, .62, 1.055, .36, .095, klappe=False) + rohr([f(.56, 1.0, .018), f(.555, 1.095, .02)], .0085, 6).farbe(S(KNOPF)) + rohr([f(.66, 1.0, .018), f(.665, 1.085, .02)], .008, 6).farbe(S(DUNKEL)))
# Kittelschürze über Bluse
f = KS('schuerze'); paspel = lambda pts: rohr([f(u, y, .008) for u, y in pts], .007, 8, 4).farbe(S(BESATZ, 0, 1))
teil('kittelschuerze', rumpf('schuerze').farbe(S(MANTEL)) + hemd_v(f, 1.06, .56, False) + leiste(f, -.08, .2, .442, 1.07, MANTEL, 1, .007, 0, .05) + paspel([(0, 1.06), (.3, 1.14), (.55, 1.215), (.9, 1.245)]) + paspel([(0, 1.06), (-.3, 1.14), (-.55, 1.215), (-.9, 1.245)]) + sum((knopf(f, .06, y, .017) for y in (1.01, .89, .77, .65, .53)), 0)
     + tasche(f, .78, .78, .5, .16, klappe=False) + tasche(f, -.78, .78, .5, .16, klappe=False) + paspel([(.52, .782), (.78, .784), (1.04, .782)]) + paspel([(-.52, .782), (-.78, .784), (-1.04, .782)]))
# Strickjacke
f = KS('strick'); teil('strickjacke', rumpf('strick').farbe(S(MANTEL)) + hemd_v(f, .86, .5, False) + sum((flicken(f, lambda a, b, s=s: (lambda y: (s * (.02 + .5 * klemm((y - .84) / .4) ** 1.1 + .13 * a), y))(misch(.585, 1.255, b)), .013, 3, 24, 0).farbe(S(BESATZ, 0)) for s in (1, -1)), 0) + saum(f, 'strick') + sum((knopf(f, .07, y, .015, d=.016) for y in (.83, .74, .65)), 0) + tasche(f, .8, .77, .42, .12, klappe=False) + tasche(f, -.8, .77, .42, .12, klappe=False))
# Pullover, Hemdkragen
teil('pullover', rumpf('strick').farbe(S(MANTEL)) + hemd_v(f, 1.1, .5, False) + saum(f, 'strick') + rohr([f(u, 1.1 + .145 * min(1, abs(u) / .62) ** .8, .006) for u in [(-pi + TAU * k / 40) for k in range(41)]], .012, 8).farbe(S(BESATZ, 0, 1)))
teil('weste', rumpf('strick').farbe(S(HEMD)) + flicken(f, lambda a, b: (lambda y: (misch(-1.18 + .0 * b, 1.18, a), y))(misch(.59, 1.17, b)), .012, 20, 18, .25).farbe(S(MANTEL)) + flicken(f, lambda a, b: (pi + misch(-1.18, 1.18, a), misch(.59, 1.17, b)), .012, 20, 18, .25).farbe(S(MANTEL)) + flicken(f, lambda a, b: (lambda y: ((a * 2 - 1) * (.02 + .5 * b), y))(misch(1.03, 1.19, b)), .015, 8, 6, 0).farbe(S(HEMD)) + hemd_v(f, 1.03, .5, True) + saum(f, 'strick'))
# Uniform
f = KS('jacke'); achsel = kasten(.1, .014, .055, .006, 2).rot('z', -24).schieb(.165, 1.212, 0).paar()
teil('uniform', rumpf('jacke').farbe(S(MANTEL)) + hemd_v(f, 1.0) + leiste(f, -.08, .2, .603, 1.01, MANTEL, 1, .008, 0, .05) + revers(f, 1.0, MANTEL, 1, .5) + sum((knopf(f, .08, y, .016, METALL) for y in (.95, .85, .75, .66)), 0) + sum((tasche(f, s * .62, 1.03, .34, .1) + knopf(f, s * .62, 1.012, .011, METALL, .02) + tasche(f, s * .8, .76, .42, .12) for s in (1, -1)), 0) + achsel.farbe(S(BESATZ)) + knopf(lambda u, v, d: (.13, 1.232, d - .008), 0, 0, .01, METALL) + knopf(lambda u, v, d: (-.13, 1.232, d - .008), 0, 0, .01, METALL))
# Kapitän, Zweireiher
teil('zweireiher', rumpf('jacke').farbe(S(MANTEL)) + hemd_v(f, 1.02) + leiste(f, -.42, .3, .603, 1.03, MANTEL, 1, .009, 0, .05) + revers(f, 1.0, MANTEL, 1, .62) + sum((knopf(f, s * .26 - .05, y, .019, METALL, .014) for y in (.96, .84, .72) for s in (1, -1)), 0) + tasche(f, .9, .74, .4, .1) + tasche(f, -.9, .74, .4, .1))
# Anorak mit Steppwülsten und Kapuze
puff = lambda y: .085 * abs(sin((y - .6) / .098 * pi)) ** .6 * (1 - sanft(1.14, 1.2, y)); f = KS('jacke', puff); f0 = KS('jacke')
teil('anorak', rumpf('jacke', puff, 48, 66).farbe(S(MANTEL)) + leiste(f0, -.07, .07, .6, 1.24, BESATZ, 0, .02, 1, .1, 4, 24) + rohr([f0(0, .62, .024), f0(0, .9, .024), f0(0, 1.2, .024)], .004, 6, 6).farbe(S(METALL)) + rohr([(.135 * sin(a) * 1.05, 1.215 + .03 * (1 - cos(a)) / 2, .125 * cos(a) * (1.0 if cos(a) > 0 else 1.25)) for a in [.32 + (TAU - .64) * k / 24 for k in range(25)]], [.03, .045, .06, .07, .06, .045, .03], 14).farbe(S(MANTEL, 1)) + tasche(f0, .8, .8, .42, .12, d=.03) + tasche(f0, -.8, .8, .42, .12, d=.03) + rohr([f0(.2, 1.2, .03), f0(.22, 1.12, .035), f0(.2, 1.06, .035)], .005, 6, 4).paar().farbe(S(PAPIER)))
# Blouson
f = KS('blouson'); teil('blouson', rumpf('blouson').farbe(S(MANTEL)) + leiste(f, -.05, .05, .66, 1.245, METALL, 0, .009, 0, .1, 3, 24) + leiste(f, -1.35, -.07, .98, 1.1, BESATZ, 0, .008, 0, .05, 16, 6) + leiste(f, .07, 1.35, .98, 1.1, BESATZ, 0, .008, 0, .05, 16, 6) + saum(f, 'blouson', .06, BESATZ, .012) + gitter(lambda i, j: (lambda w: ([.098, .118, .116, .1][j] * sin(w), [1.225, 1.23, 1.285, 1.288][j] - .02 * max(0, cos(w)), [.098, .118, .116, .1][j] * cos(w)))(.18 + (TAU - .36) * i / 40), 40, 3).farbe(S(BESATZ, 1)) + tasche(f, .75, .82, .3, .09) + tasche(f, -.75, .82, .3, .09) + tasche(f, .62, 1.17, .3, .06))
# Windjacke der 90er, Farbblöcke
f = KS('blouson'); zack = lambda u: 1.0 + .07 * abs(((u / .9) % 2) - 1)
teil('windjacke', rumpf('blouson').farbe(S(MANTEL)) + flicken(f, lambda a, b: (lambda u: (u, misch(zack(u), 1.24, b)))(misch(-pi, pi, a)), .007, 56, 10, 0).farbe(S(BESATZ)) + flicken(f, lambda a, b: (lambda u: (u, zack(u) - .055 + .05 * b))(misch(-pi, pi, a)), .008, 56, 3, 0).farbe(S(HEMD)) + leiste(f, -.045, .045, .62, 1.25, METALL, 0, .014, 0, .1, 3, 24) + saum(f, 'blouson', .055, BESATZ, .01) + rohr([(.12 * sin(a), 1.235 + .02 * (1 - cos(a)) / 2, .115 * cos(a)) for a in [.2 + (TAU - .4) * k / 24 for k in range(25)]], .038, 12).farbe(S(BESATZ, 1)) + tasche(f, .8, .84, .34, .1) + tasche(f, -.8, .84, .34, .1))
# Kleid
f = KS('kleid'); teil('kleid', rumpf('kleid').farbe(S(MANTEL)) + hemd_v(f, 1.1, .5, False, HAUT) + bubikragen(f, BESATZ, .075) + gitter(lambda i, j: f(TAU * i / 48 - pi, *[(.862, -.002), (.865, .01), (.905, .01), (.908, -.002)][j]), 48, 3, True).farbe(S(BESATZ, 1, 1)) + kasten(.05, .055, .012, .005, 2, f(0, .885, .014)).farbe(S(METALL)))
# Blümchenhemd 70er mit riesigem Kragen
f = KS('strick'); teil('hemd', rumpf('strick').farbe(S(MANTEL)) + hemd_v(f, 1.06, .42, False, HAUT) + leiste(f, -.05, .12, .585, 1.08, MANTEL, 1, .006, 0, .05) + sum((knopf(f, .035, y, .011) for y in (1.02, .92, .82, .72)), 0) + flicken(f, lambda a, b: (misch(.16 + .5 * (1 - b), pi, a) if a < .25 else misch(.16 + .5 * (1 - b), pi, a), misch(1.085 + .11 * sanft(0, .35, a), 1.26, b)), .018, 24, 7, 0).paar().farbe(S(BESATZ, 0)))
teil('schal', (rohr([(.115 * sin(a), 1.245 + .01 * cos(a), .11 * cos(a)) for a in [TAU * k / 28 for k in range(29)]], .036, 12, zu=True) + flicken(KS('mantel'), lambda a, b: (.12 + a * .3 + .1 * (1 - b), misch(.92, 1.2, b)), .024, 5, 12, .2)).farbe(S(TUCH)) + kugel((.045, .04, .035), (.03, 1.235, .135), 14, 10).farbe(S(TUCH, 1)))
teil('halstuch', (rohr([(.1 * sin(a), 1.25, .098 * cos(a)) for a in [TAU * k / 28 for k in range(29)]], .02, 10, zu=True) + rohr([(0, 1.245, .115), (.03, 1.2, .135), (.05, 1.15, .155)], [.01, .026, .006], 10, 5, flach=.5) + rohr([(0, 1.245, .115), (-.035, 1.205, .135), (-.06, 1.17, .15)], [.01, .024, .006], 10, 5, flach=.5)).farbe(S(TUCH)) + kugel(.02, (0, 1.245, .118), 12, 8).farbe(S(TUCH, 1)))
teil('kette', sum((kugel(.0125, KS('mantel')(u, 1.19 - .055 * cos(u), .016), 10, 8) for u in [(-1.5 + 3 * k / 18) for k in range(19)]), 0).farbe(S(PAPIER)))

# ───────── Unterteile
teil('rock', dreh([(0, .72), (.235, .72), (.262, .6), (.288, .48), (.3, .4), (.302, .385), (.28, .38), (.26, .42), (0, .43)], 40, .86).farbe(S(HOSE)))
teil('becken', dreh([(0, .74), (.236, .74), (.242, .64), (.232, .55), (.16, .49), (0, .48)], 40, .82, 0).farbe(S(HOSE)))
def bein(r, unten=.075): return dreh([(0, .58), (r[0], .57), (r[0], .48), (r[1], .3), (r[2], .14), (r[3], unten), (r[3] * .8, unten - .005), (0, unten + .01)], 20, 1, 3)
teil('bein_strumpf', bein([.062, .056, .043, .043], .05).farbe(S(STRUMPF)))
teil('bein_hose', bein([.108, .098, .088, .092], .06).farbe(S(HOSE)))
teil('bein_schlag', bein([.1, .082, .108, .148], .03).farbe(S(HOSE)))
teil('bein_jeans', bein([.104, .09, .072, .068], .085).farbe(S(HOSE)) + rohr([(.074 * cos(a), .094, .074 * sin(a)) for a in [TAU * k / 16 for k in range(17)]], .013, 8, zu=True).farbe(S(HOSE, 1)))
def schuh(b, l, h, sohle=.02, z=.045): return gitter(lambda i, j: (lambda w, k: (b * sin(k * pi / 2) ** .7 * sin(w) * (1 - .12 * max(0, -cos(w))), sohle + h * cos(k * pi / 2) * (1 - .38 * max(0, cos(w)) * sin(k * pi / 2)), z + l * sin(k * pi / 2) ** .8 * cos(w)))(TAU * i / 28, j / 8), 28, 8, True)
def sohle(b, l, h, z=.045): return dreh([(0, 0), (.97, 0), (1.02, h * .4), (1.02, h), (0, h)], 28).abb(lambda x, y, zz: (x * b * (1 - .12 * max(0, -zz)), y, zz * l + z))
teil('schuh_herr', schuh(.07, .125, .085).farbe(S(SCHUH)) + sohle(.072, .128, .022).farbe(S(SOHLE)) + sum((rohr([(-.026, .1 - .012 * k, .062 + .022 * k), (.026, .1 - .012 * k, .062 + .022 * k)], .0045, 6) for k in range(3)), 0).farbe(S(PAPIER)))
teil('schuh_dame', schuh(.058, .105, .07, .02).farbe(S(SCHUH)) + sohle(.06, .108, .016).farbe(S(SOHLE)) + kasten(.06, .03, .05, .008, 2, (0, .014, -.045)).farbe(S(SOHLE)) + rohr([(-.05, .066, .05), (0, .1, .055), (.05, .066, .05)], .008, 8, 5).farbe(S(SCHUH, 1)))
teil('schuh_turn', schuh(.07, .13, .085, .03).farbe(S(SCHUH)) + sohle(.076, .137, .034).farbe(S(SOHLE)) + sum((rohr([(s * .068, .04, .02 + .024 * k), (s * .058, .085, -.004 + .024 * k)], .007, 6) for k in range(3) for s in (1, -1)), 0).farbe(S(BESATZ)))
teil('stiefel', (dreh([(0, .24), (.07, .24), (.074, .235), (.07, .2), (.064, .1), (.066, .05), (0, .04)], 20, 1, 3).farbe(S(SCHUH)) + dreh([(.07, .225), (.082, .23), (.082, .25), (.066, .254)], 20).farbe(S(BESATZ)) + schuh(.066, .12, .08).farbe(S(SCHUH)) + sohle(.07, .125, .024).farbe(S(SOHLE))))

# ───────── Arme (Drehpunkt Schulter, hängend, rechte Seite; Ellbogen -.19, Handgelenk -.36)
def aermel(r=(.078, .078, .07, .062, .06), n=20, puff=None):
    p = [(0, .075), (r[0] * .55, .062), (r[0] * .9, .03)] + [(misch(r[min(3, int(k / 12 * 4))], r[min(3, int(k / 12 * 4)) + 1], k / 12 * 4 - min(3, int(k / 12 * 4))) + (puff(k / 12) if puff else 0), -.36 * k / 12) for k in range(13)] + [(r[-1] * .8, -.364), (0, -.35)]
    return dreh(p, n)
def ring(r, y, h, d=.01): return dreh([(r - .006, y), (r + d, y + .003), (r + d, y + h - .003), (r - .006, y + h)], 20)
teil('arm', aermel().farbe(S(AERMEL)))
teil('arm_manschette', aermel().farbe(S(AERMEL)) + ring(.062, -.362, .05).farbe(S(BESATZ)))
teil('arm_hemd', aermel((.074, .072, .064, .056, .05)).farbe(S(AERMEL)) + ring(.05, -.375, .04, .008).farbe(S(HEMD, 1)))
teil('arm_uniform', aermel().farbe(S(AERMEL)) + ring(.062, -.325, .012, .006).farbe(S(BESATZ)) + ring(.05, -.375, .02, .004).farbe(S(HEMD, 1)) + knopf(lambda u, v, d: (.065 + d - .012, v, 0), 0, -.335, .009, METALL).kopie().farbe(S(METALL)))
teil('arm_kapitaen', aermel().farbe(S(AERMEL)) + sum((ring(.062, -.33 + .022 * k, .012, .006) for k in range(4)), 0).farbe(S(METALL)) + ring(.05, -.375, .02, .004).farbe(S(HEMD, 1)))
teil('arm_anorak', dreh([(0, .075), (.05, .06)] + [(.066 + .02 * abs(sin(pi * k / 12 * 1)) ** .6, .03 - .39 * k / 60) for k in range(61)] + [(.05, -.364), (0, -.35)], 20).farbe(S(AERMEL)) + ring(.054, -.385, .03, .008).farbe(S(BESATZ)))
teil('arm_kurz', aermel((.052, .05, .046, .042, .04)).farbe(S(HAUT)) + dreh([(0, .08), (.05, .066), (.078, .03), (.082, -.05), (.084, -.12), (.078, -.122), (.05, -.1)], 20).farbe(S(AERMEL)))
hand = kugel((.043, .062, .05), (0, -.41, .004), 18, 12) + rohr([(-.012, -.385, .03), (-.02, -.405, .058), (-.022, -.432, .066)], [.018, .019, .016], 12, 4)
teil('hand', hand.farbe(S(HAUT)))
teil('handschuh', (hand.kopie() + ring(.044, -.375, .03, .012)).farbe(S(BESATZ)))

# ───────── Dinge an der Hand (Ursprung Griff, hängend)
def henkel(b, h, r=.009): return rohr([(0, -h, -b), (0, -h * .35, -b * .9), (0, 0, -b * .35), (0, 0, b * .35), (0, -h * .35, b * .9), (0, -h, b)], r, 8, 6)
def sack(b, h, t, y, oben=.55, je=5): # weiche Taschenform, breit in z
    p = glatt([(0, 0), (.8, .0), (1, .12), (1.02, .45), (.9, .85), (oben, 1), (0, 1)], je); return dreh(p, 36).abb(lambda x, yy, z: (lambda k: (x * t * k, y - h + yy * h, (abs(z) ** .6 * (1 if z > 0 else -1)) * b * (1 if yy < .8 else 1)))(1))
teil('ding_handtasche', sack(.13, .17, .055, -.1, .3).farbe(S(TASCHE)) + henkel(.075, .115).farbe(S(TASCHE, 1)) + rohr([(0, -.1, -.115), (0, -.094, 0), (0, -.1, .115)], .011, 8, 4).farbe(S(METALL)) + kugel(.012, (0, -.078, .01), 10, 8).farbe(S(METALL)) + kugel(.012, (0, -.078, -.012), 10, 8).farbe(S(METALL)))
teil('ding_einkaufstasche', kasten(.13, .25, .34, .035, 4, (0, -.29, 0)).abb(lambda x, y, z: (x * (1 + .35 * (-.17 - y)), y, z * (1 + .25 * (-.17 - y) - .3 * max(0, y + .19)))).farbe(S(TASCHE)) + kasten(.145, .025, .345, .01, 2, (0, -.175, 0)).farbe(S(TASCHE2)) + (henkel(.09, .17, .0095).schieb(.03).farbe(S(TASCHE2)) + henkel(.09, .17, .0095).schieb(-.03).farbe(S(TASCHE2))) + kasten(.02, .11, .2, .008, 2, (.082, -.31, 0)).farbe(S(TASCHE, 1)) + kasten(.028, .035, .03, .006, 2, (.087, -.262, 0)).farbe(S(METALL)))
teil('ding_kuehltasche', kasten(.19, .23, .32, .03, 3, (0, -.29, 0)).farbe(S(TASCHE)) + kasten(.2, .035, .33, .012, 2, (0, -.185, 0)).farbe(S(TASCHE2)) + kasten(.196, .03, .326, .01, 2, (0, -.385, 0)).farbe(S(TASCHE2)) + henkel(.1, .175, .011).farbe(S(TASCHE2, 1)) + (rohr([(.1, -.24, 0), (.1, -.33, 0)], .006, 6) + rohr([(.1, -.262, -.039), (.1, -.308, .039)], .006, 6) + rohr([(.1, -.262, .039), (.1, -.308, -.039)], .006, 6)).farbe(S(PAPIER)))
def korb():
    t = Teil(); B, H, T = .18, .17, .12
    for k in range(5): y = -.16 - H * k / 4; g = 1 - .12 * k / 4; t = t + rohr([(x * T * g, y, z * B * g) for x, z in ((-.8, -1), (.8, -1), (1, -.8), (1, .8), (.8, 1), (-.8, 1), (-1, .8), (-1, -.8))], .008 if k in (0, 4) else .0045, 6, zu=True)
    for z in [-1 + 2 * k / 7 for k in range(8)]: t = t + rohr([(T, -.16, z * B * .95), (T * .88, -.33, z * B * .84), (-T * .88, -.33, z * B * .84), (-T, -.16, z * B * .95)], .0045, 6)
    for x in (-.5, 0, .5): t = t + rohr([(x * T, -.16, -B), (x * T, -.33, -B * .88), (x * T, -.33, B * .88), (x * T, -.16, B)], .0045, 6)
    return t.farbe(S(METALL)) + rohr([(0, -.16, -B), (0, -.04, -B * .8), (0, 0, -.05), (0, 0, .05), (0, -.04, B * .8), (0, -.16, B)], .008, 8, 4).farbe(S(METALL)) + rohr([(0, 0, -.05), (0, 0, .05)], .014, 10).farbe(S(TASCHE2))
teil('ding_drahtkorb', korb())
teil('ding_aktentasche', kasten(.085, .24, .36, .018, 3, (0, -.22, 0)).farbe(S(TASCHE)) + kasten(.095, .12, .365, .012, 2, (0, -.155, 0)).farbe(S(TASCHE, 1)) + (kasten(.012, .05, .03, .004, 2, (.05, -.21, .09)) + kasten(.012, .05, .03, .004, 2, (.05, -.21, -.09))).farbe(S(METALL)) + henkel(.055, .1, .011).farbe(S(TASCHE2)))
teil('ding_beutel', sack(.15, .27, .085, -.12, .25).farbe(S(TASCHE)) + henkel(.05, .14, .007).schieb(.012).farbe(S(TASCHE, 1)) + henkel(.05, .14, .007).schieb(-.012).farbe(S(TASCHE, 1)))
teil('ding_stock', rohr([(0, -.03, .09), (0, .012, .075), (0, .022, .03), (0, .0, -.0), (0, -.1, -.004), (0, -.74, .0)], .0125, 10, 5).farbe(S(TASCHE2)) + rohr([(0, -.72, 0), (0, -.765, 0)], .017, 10).farbe(S(DUNKEL)))
teil('ding_klemmbrett', (kasten(.2, .27, .014, .006, 2).farbe(S(TASCHE2)) + kasten(.175, .225, .006, .002, 1, (0, -.012, .009)).farbe(S(PAPIER)) + kasten(.07, .03, .02, .006, 2, (0, .12, .01)).farbe(S(METALL)) + sum((kasten(.12 - .03 * (k % 2), .005, .002, 0, 1, (-.01, .06 - .03 * k, .013)) for k in range(5)), 0).farbe(S(DUNKEL))).rot('x', -62).schieb(-.02, .02, .1))
teil('ding_zettel', (kasten(.1, .15, .004, .001, 1).farbe(S(PAPIER)) + sum((kasten(.06 - .012 * (k % 3), .005, .002, 0, 1, (-.008, .045 - .024 * k, .003)) for k in range(4)), 0).farbe(S(DUNKEL))).rot('x', -30).schieb(0, .02, .07))
teil('ding_karten', sum(((kasten(.075, .115, .003, .001, 1).farbe(S(PAPIER, k % 2)) + kasten(.057, .095, .002, .001, 1, (0, 0, .0018)).farbe(S(HOSE)) + kasten(.022, .026, .002, .002, 1, (0, .015, -.002)).farbe(S(DUNKEL))).schieb(0, .075, -.005 * k).rot('z', 44 - 22 * k) for k in range(5)), 0).rot('y', 180).rot('x', 14).schieb(0, .02, .06))
export('figuren.glb', uv=True, kurz16=True)
print('dick:', sorted(((len(t.f), n) for n, t in TEILE.items()), reverse=True)[:22])
print(len(TEILE), 'Teile')

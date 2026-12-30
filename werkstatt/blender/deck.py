"""deck.glb: Einrichtung des Zwischendecks."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helfer import *


def tresen():
    m = Modell('tresen'); b = 3.2
    m.quader((0, 0, -.02), (b - .16, .09, .5), PETROL)                                             # Sockel, zurueckgesetzt
    m.quader((0, .09, 0), (b - .06, .78, .6), PAPIER, fase=.012)
    for s in (1, -1):                                                                             # Fuellungen auf beiden Seiten
        with m.an((0, 0, s * .3), (0, 0 if s > 0 else 180, 0)):
            for i in range(5):
                x = (i - 2) * .61
                m.tafel((x, .47, 0), .55, .62, PETROL, .012, r=.03, fase=.004); m.tafel((x, .47, .012), .50, .57, PAPIER, .004, r=.02)
                for k in range(7): m.quader((x - .21 + k * .07, .2, .02), (.026, .54, .016), PETROL, fase=.005, kante=KANTE_P)
            m.quader((0, .845, .01), (b - .06, .02, .02), ROT)
    m.prisma(rundrechteck(b, .7, .06, 4), .87, .925, PAPIER, fase=.008, achse='y')
    m.prisma(rundrechteck(b + .004, .704, .062, 4), .883, .912, ROT, achse='y')                     # Kantenband
    m.prisma(rundrechteck(b - .07, .63, .04, 4), .925, .9275, PAPIER, achse='y')
    # Schlingerleiste zur Kundenseite, auf kleinen Stuetzen
    m.schlauch([(-b / 2 + .07, .938, -.12), (-b / 2 + .06, .941, -.27), (-b / 2 + .11, .941, -.315), (b / 2 - .11, .941, -.315), (b / 2 - .06, .941, -.27), (b / 2 - .07, .938, -.12)], .009, PETROL, 6)
    for i in range(9): m.zylinder((-1.44 + i * .36, .924, -.315), .009, .014, PETROL, seiten=6)
    return m.passend(3.2, .95, .7)


def kasse():
    m = Modell('kasse')
    m.quader((0, 0, 0), (.44, .018, .43), PETROL, fase=.004)
    m.quader((0, .018, 0), (.44, .105, .42), PETROL, fase=.01, kante=KANTE_P)
    # Koerper mit schraegem Tastenfeld (Profil in z,y)
    prof = [(.2, .123), (.2, .155), (.06, .262), (.02, .30), (.02, .385), (-.02, .405), (-.17, .405), (-.205, .37), (-.205, .123)]
    m.prisma([(z, y) for z, y in prof], -.215, .215, PETROL, fase=.009, achse='x', kante=KANTE_P)
    # Anzeige: Fenster mit springenden Ziffernschildern
    m.tafel((0, .345, .02), .36, .07, PAPIER, .006, r=.012, fase=.002)
    m.tafel((0, .345, .026), .34, .054, DUNKEL, .001, r=.008)
    for i in range(5):
        x = -.125 + i * .0625; m.tafel((x, .345 + (.004 if i == 3 else 0), .027), .046, .042, PAPIER, .003, r=.004)
    for i, z in enumerate('00000'):
        with m.an((-.125 + i * .0625, .345 + (.004 if i == 3 else 0), .0302)): m.netz([(x * .0095, y * .0145, 0) for x, y in kreis(1, 14)] + [(x * .005, y * .0098, 0) for x, y in kreis(1, 14)], [(j, (j + 1) % 14, 14 + (j + 1) % 14, 14 + j) for j in range(14)], PETROL if i < 3 else ROT, geschlossen=False)
    # Tasten auf der Schraege
    w = math.degrees(math.atan2(.107, .14))
    with m.an((0, .2085, .13), (-(90 - w), 0, 0)):
        for r in range(4):
            for c in range(6):
                f = ROT if c == 5 else PAPIER
                with m.an((-.155 + c * .054, -.058 + r * .038, 0), (90, 0, 0)):
                    if c == 5 and r == 0: continue
                    if c == 5 and r == 1:
                        m.zylinder((.004, 0, .019), .0195, .017, ROT, r2=.0175, seiten=12, fase=.003); continue
                    m.zylinder((.004 if c == 5 else 0, 0, 0), .0155, .0145, f, r2=.0135, seiten=10, fase=.003)
    # Haube: Bondruecker mit Papierzunge, Zierstreifen
    m.quader((.12, .398, -.09), (.13, .02, .15), PETROL, fase=.005, kante=KANTE_P)
    m.loft([[(.08, .415, -.12), (.16, .415, -.12)], [(.08, .432, -.10), (.16, .432, -.10)], [(.08, .444, -.07), (.16, .444, -.07)], [(.08, .449, -.035), (.16, .449, -.035)]], PAPIER, zu=False, geschlossen=False)
    for y, z in ((.431, -.0985),): m.flaeche([(.09, .4335, -.0995), (.14, .4335, -.0995), (.14, .4365, -.0915), (.09, .4365, -.0915)], PETROL)
    m.kugel((-.12, .404, -.09), (.042, .03, .042), PAPIER, 14, 5, von=90); m.zylinder((-.12, .432, -.09), .006, .012, ROT, seiten=8)              # Glocke
    for s in (-1, 1): m.tafel((s * .19, .345, .02), .012, .07, ROT, .004)
    # Kurbel rechts
    m.zylinder((.21, .235, -.07), .032, .012, PAPIER, seiten=14, achse='x')
    k = m.knoten('kurbel', (.222, .235, -.07))
    k.zylinder((0, 0, 0), .017, .014, ROT, achse='x', seiten=12); k.rohr((.012, 0, 0), (.012, .085, .035), .0065, PAPIER, 6); k.zylinder((.0, .085, .035), .0125, .028, ROT, achse='x', seiten=10, fase=.003)
    # Lade: faehrt nach +Z
    l = m.knoten('lade', (0, .03, .205))
    l.quader((0, 0, .004), (.40, .082, .016), PAPIER, fase=.004); l.quader((0, .0, .012), (.38, .012, .004), ROT)
    l.prisma(kreis(.011, 12, (0, .056)), .012, .016, PETROL)
    l.schlauch([(-.06, .032, .012), (-.055, .03, .026), (.055, .03, .026), (.06, .032, .012)], .005, PETROL, 6)
    l.quader((0, .004, -.18), (.38, .006, .36), PETROL)
    for x in (-.187, .187): l.quader((x, .01, -.18), (.006, .05, .36), PETROL)
    for x in (-.112, -.037, .037, .112): l.quader((x, .01, -.12), (.005, .04, .235), PAPIER)
    l.quader((0, .01, -.24), (.37, .045, .005), PAPIER); l.quader((0, .01, -.357), (.38, .05, .006), PETROL)
    return m.passend(.5, .45, .45)


def mikrofon():
    m = Modell('mikrofon')
    m.drehkoerper([(0, 0), (.078, 0), (.08, .006), (.08, .016), (.068, .032), (.05, .036), (0, .036)], [PETROL, PETROL, PETROL, KANTE_P, PETROL, PETROL], seiten=24)
    m.zylinder((0, .034, .032), .021, .006, PAPIER, seiten=16); t = m.knoten('taste', (0, .04, .032)); t.zylinder((0, 0, 0), .0165, .011, ROT, seiten=16, fase=.004, kante=(0, 0, .5))
    hals = [(0, .034, -.03), (0, .06, -.031), (0, .16, -.036), (0, .25, -.032), (0, .31, -.018), (0, .345, .004)]
    m.schlauch(hals, .0065, PAPIER, 8)
    for i in range(16):
        t_ = .07 + .235 * i / 15; z = -.031 - .006 * math.sin((t_ - .06) / .19 * math.pi) if t_ < .25 else -.032 + (t_ - .25) / .06 * .014
        m.ring((0, t_, z), .0068, .0022, PETROL, 8, 3, achse='y')
    m.drehkoerper([(0, 0), (.013, 0), (.017, .012), (.017, .028), (0, .028)], PETROL, (0, .034, -.03), 12)
    with m.an((0, .338, -.002), (62, 0, 0)):
        m.drehkoerper([(.009, 0), (.017, .012), (.0265, .03), (.0275, .042)], PETROL, seiten=16, glatt=60)
        m.drehkoerper([(.029, .041), (.029, .049)], ROT, seiten=16)
        m.kugel((0, .05, 0), (.0275, .031, .0275), PAPIER, 16, 6, von=90)
        for a in range(0, 180, 30): m.schlauch([(.028 * math.cos(b) * math.cos(math.radians(a)), .05 + .0315 * math.sin(b), .028 * math.cos(b) * math.sin(math.radians(a))) for b in [math.pi * i / 8 for i in range(9)]], .0011, PETROL, 3)
        for h in (.3, .6, .85): m.ring((0, .05 + .031 * h, 0), .028 * math.sqrt(1 - h * h), .0011, PETROL, 16, 3, achse='y')
    m.schlauch([(0, .012, -.075), (.0, .008, -.079)], .004, PETROL, 6)
    return m.passend(.16, .42, .16)


REGALBOEDEN = (.10, .52, .94, 1.36)          # Oberkanten der Boeden; Lichte .39


def regal():
    m = Modell('regal'); b, h, t = 1.3, 1.9, .4
    m.quader((0, .02, -.185), (b - .06, h - .06, .02), PETROL)
    for s in (-1, 1): m.quader((s * (b / 2 - .02), 0, 0), (.04, h - .02, t), PAPIER, fase=.008)
    m.quader((0, h - .08, 0), (b, .08, t), PAPIER, fase=.012); m.quader((0, h - .055, .198), (b - .02, .03, .006), ROT)
    m.quader((0, 0, .0), (b - .08, .08, t - .05), PETROL)
    for y in REGALBOEDEN:
        m.quader((0, y - .025, 0), (b - .078, .025, t - .012), PAPIER, fase=.003); m.quader((0, y - .021, t / 2 - .008), (b - .08, .017, .006), PETROL)
        m.rohr((-b / 2 + .035, y + .055, t / 2 - .018), (b / 2 - .035, y + .055, t / 2 - .018), .0075, PAPIER, 6)              # Schlingerstange
        for x in (-.31, .31): m.rohr((x, y - .005, t / 2 - .018), (x, y + .055, t / 2 - .018), .0055, PAPIER, 5)
        for s in (-1, 1): m.zylinder((s * (b / 2 - .045), y + .055, t / 2 - .018), .013, .012, PETROL, seiten=8, achse='x')
        for x in (-.4, 0, .4): m.tafel((x + .1, y - .0125, t / 2 - .002), .07, .034, PAPIER, .003, r=.003); m.tafel((x + .1, y - .009, t / 2 + .001), .05, .004, ROT, .0008); m.tafel((x + .09, y - .018, t / 2 + .001), .03, .004, PETROL, .0008)
    return m.passend(b, h, t)


def lochscheibe(m, aussen, innen, z0, z1, farbe, n=32, mitte=(0, 0)):
    A, I = kreis(aussen, n, mitte), kreis(innen, n, mitte)
    m.loft([[(*A[i], z0) for i in range(n)], [(*A[i], z1) for i in range(n)], [(*I[i], z1) for i in range(n)], [(*I[i], z0) for i in range(n)], [(*A[i], z0) for i in range(n)]], farbe, deckel=False, glatt=35)


def bullauge():
    """Oeffnung innen r = .205, Mitte y = .30. Knoten glas laesst sich ausblenden oder ersetzen; Wandseite ist z = -.075."""
    m = Modell('bullauge'); c = (0, .3)
    lochscheibe(m, .30, .205, -.075, -.045, PAPIER, mitte=c); lochscheibe(m, .262, .205, -.045, .0, PAPIER, mitte=c); lochscheibe(m, .25, .212, .0, .022, PAPIER, mitte=c)
    lochscheibe(m, .2125, .2, -.02, .010, PETROL, mitte=c)
    for i in range(12):
        a = 2 * math.pi * (i + .5) / 12; m.prisma(kreis(.0105, 6, (c[0] + .281 * math.cos(a), c[1] + .281 * math.sin(a))), -.045, -.036, PETROL)
    for w in (35, 145, 270):                                                       # Vorreiber mit Fluegelmuttern
        with m.an((0, .3, 0), (0, 0, w)):
            m.quader((.252, -.022, .008), (.06, .044, .03), PAPIER, fase=.006); m.zylinder((.262, 0, .03), .0095, .034, PETROL, achse='z', seiten=8)
            m.quader((.262, -.026, .054), (.013, .052, .015), ROT, fase=.004); m.zylinder((.262, 0, .045), .014, .014, ROT, achse='z', seiten=10)
    for y in (.24, .36): m.rohr((-.272, y - .025, .012), (-.272, y + .025, .012), .015, PETROL, 8)
    g = m.knoten('glas', (0, .3, -.03)); g.prisma(kreis(.206, 32), 0, .004, PETROL)
    g.flaeche([(-.12, .09, .0055), (-.095, .115, .0055), (.045, -.14, .0055), (.015, -.155, .0055)], PAPIER); g.flaeche([(-.07, .132, .0055), (-.055, .14, .0055), (.09, -.12, .0055), (.075, -.13, .0055)], PAPIER)
    return m.passend(.6, .6, .15)


def lampe():
    """Ursprung oben (Aufhaengung). Knoten birne: kann leuchten."""
    m = Modell('lampe')
    m.zylinder((0, -.014, 0), .042, .014, PETROL, seiten=18, fase=.004); m.rohr((0, -.014, 0), (0, -.085, 0), .0055, PETROL, 6)
    aus = [(.022, -.075), (.03, -.085), (.036, -.112), (.062, -.128), (.112, -.156), (.147, -.196), (.150, -.204)]
    m.loft([[(r * math.cos(2 * math.pi * i / 28), y, r * math.sin(2 * math.pi * i / 28)) for i in range(28)] for r, y in aus], [PETROL, KANTE_P], deckel=False, geschlossen=False, indizes=lambda i, j: 1 if i == 5 else 0, glatt=50)
    m.loft([[(r * math.cos(2 * math.pi * i / 28), y, r * math.sin(2 * math.pi * i / 28)) for i in range(28)] for r, y in [(.150, -.204), (.143, -.200), (.108, -.161), (.058, -.134), (.03, -.125), (.001, -.124)]], PAPIER, deckel=False, geschlossen=False, glatt=50)
    b = m.knoten('birne', (0, -.178, 0)); b.drehkoerper([(0, -.056), (.02, -.052), (.036, -.036), (.041, -.016), (.036, .006), (.022, .026), (.016, .046)], PAPIER, seiten=16, glatt=70)
    for a in (0, 60, 120): m.schlauch([(math.cos(math.radians(a)) * r, y, math.sin(math.radians(a)) * r) for r, y in ((-.056, -.135), (-.058, -.19), (-.045, -.228), (0, -.245), (.045, -.228), (.058, -.19), (.056, -.135))], .0024, PETROL, 4)
    m.ring((0, -.195, 0), .058, .0024, PETROL, 20, 4, achse='y')
    return m.passend(.30, .25, .30, haengend=True)


def drahtkorb():
    m = Modell('drahtkorb'); b, h, t = .4, .19, .3; r = .0021; o = .86
    def rahmen(y, s): return [(x * s, y, z * s) for x, z in rundrechteck(b - .012, t - .012, .035, 3)]
    m.schlauch(rahmen(h, 1), .005, PETROL, 6, zu=True); m.schlauch(rahmen(.005, o), .0045, PETROL, 5, zu=True)
    for k in (1, 2, 3): m.schlauch(rahmen(.005 + (h - .005) * k / 4, o + (1 - o) * k / 4), r, PETROL, 4, zu=True)
    B, T = b / 2 - .006, t / 2 - .006
    for i in range(11):
        x = (-.5 + (i + .5) / 11) * 2 * (B - .012); m.schlauch([(x, h, T), (x * o, .005, T * o), (x * o, .005, -T * o), (x, h, -T)], r, PETROL, 4)
    for i in range(8):
        z = (-.5 + (i + .5) / 8) * 2 * (T - .012); m.schlauch([(B, h, z), (B * o, .003, z * o), (-B * o, .003, z * o), (-B, h, z)], r, PETROL, 4)
    for s, w in ((1, 24), (-1, -52)):                                               # Buegel, einer aufgestellt
        L = [(-.085, 0), (-.08, .035), (-.06, .058), (.06, .058), (.08, .035), (.085, 0)]
        with m.an((0, h, s * T), (-w if s > 0 else -w, 0, 0)): m.schlauch([(x, y, 0) for x, y in L], .0036, PETROL, 5); m.rohr((-.05, .058, 0), (.05, .058, 0), .009, ROT, 8)
    return m.passend(.4, .25, .3)


def bank():
    m = Modell('bank'); b = 1.6
    for s in (-1, 1):
        x = s * .66
        m.schlauch([(x, .012, .25), (x, .36, .22)], .02, PETROL, 8); m.schlauch([(x, .012, -.27), (x, .38, -.2), (x, .60, -.215), (x, .88, -.275)], .02, PETROL, 8); m.rohr((x, .36, .24), (x, .37, -.21), .017, PETROL, 8)
        for z in (.25, -.27): m.zylinder((x, 0, z), .034, .014, PETROL, seiten=10)
        m.schlauch([(s * .77, .39, .2), (s * .77, .6, .21), (s * .77, .63, .14), (s * .77, .62, -.22)], .017, PETROL, 8)
    m.rohr((-.66, .15, -.24), (.66, .15, -.24), .012, PETROL, 6)
    for i in range(3):                                                              # Kunstlederpolster in drei Feldern
        x = (i - 1) * .492
        with m.an((x, .375, .02), (-2.5, 0, 0)):
            m.quader((0, 0, 0), (.486, .085, .53), ROT, fase=.022, kante=(0, 0, .5)); m.quader((0, .034, 0), (.491, .014, .535), PAPIER, fase=.004)
            for kx in (-.12, .12):
                for kz in (-.12, .12): m.zylinder((kx, .083, kz), .011, .006, PAPIER, seiten=8)
        with m.an((x, .505, -.195), (-11, 0, 0)):
            m.quader((0, 0, 0), (.486, .37, .075), ROT, fase=.02, kante=(0, 0, .5)); m.quader((0, .003, 0), (.491, .364, .013), PAPIER, fase=.004)
            for kx in (-.12, .12): m.zylinder((kx, .2, .036), .011, .005, PAPIER, achse='z', seiten=8)
    return m.passend(1.6, .9, .6)


def automat():
    """Einarmiger Geldspieler auf Sockel. Knoten hebel dreht um X."""
    m = Modell('automat'); b = .5
    m.quader((0, 0, 0), (b, .06, .46), PETROL, fase=.008, kante=KANTE_P); m.quader((0, .06, -.01), (b - .05, .62, .4), PETROL, fase=.012, kante=KANTE_P)
    m.tafel((0, .37, .19), .36, .48, PAPIER, .008, r=.03, fase=.002)
    for i in range(5): m.prisma([(-.16, .16 + i * .085), (.0, .20 + i * .085), (.16, .16 + i * .085), (.16, .195 + i * .085), (0, .235 + i * .085), (-.16, .195 + i * .085)], .198, .2, ROT if i % 2 else PETROL)
    prof = [(.23, .68), (.23, .82), (.14, .92), (.11, 1.42), (.02, 1.5), (-.2, 1.5), (-.22, 1.46), (-.22, .68)]
    m.prisma(prof, -b / 2, b / 2, ROT, achse='x', fase=.016, segmente=2)
    # Muenzschale
    m.quader((0, .70, .225), (.34, .02, .05), PAPIER, fase=.004); m.quader((0, .72, .247), (.34, .035, .008), PAPIER, fase=.002)
    for s in (-1, 1): m.quader((s * .166, .72, .225), (.008, .035, .05), PAPIER)
    m.tafel((0, .765, .2305), .3, .06, DUNKEL, .001, r=.01)
    # Gesicht (leicht geneigt)
    with m.an((0, .92, .14), (-math.degrees(math.atan2(.03, .5)), 0, 0)):
        m.tafel((0, .25, 0), .43, .46, PAPIER, .012, r=.04, fase=.004)
        m.tafel((0, .19, .012), .37, .16, PETROL, .008, r=.02, fase=.003); m.tafel((0, .19, .02), .345, .135, DUNKEL, .0005)
        for i in range(3):
            x = (i - 1) * .113; m.loft([[(x + sx * .05, .19 + .064 * math.sin(a), .019 + .014 * math.cos(a)) for sx in (-1, 1)] for a in [math.radians(w) for w in (-90, -60, -30, 0, 30, 60, 90)]], PAPIER, zu=False, geschlossen=False)
            with m.an((x, .19, .0345)):
                if i == 0:                                                          # Kirschen
                    for q in (-1, 1): m.prisma(kreis(.0145, 14, (q * .0165, -.016)), 0, .0012, ROT); m.schlauch([(q * .0165, -.004, .001), (q * .008, .014, .001), (.002, .028, .001)], .0016, PETROL, 3)
                elif i == 1:                                                        # Fisch
                    m.prisma([(.027 * x_ + .005, .015 * y_) for x_, y_ in kreis(1, 16)], 0, .0012, PETROL); m.prisma([(-.017, 0), (-.036, .015), (-.036, -.015)], 0, .0012, PETROL); m.prisma(kreis(.003, 8, (.02, .004)), .0012, .002, PAPIER)
                else:                                                               # Stern
                    m.prisma([(((.028 if j % 2 == 0 else .012)) * math.cos(math.pi / 2 + math.pi * j / 5), ((.028 if j % 2 == 0 else .012)) * math.sin(math.pi / 2 + math.pi * j / 5)) for j in range(10)], 0, .0012, ROT)
        m.tafel((0, .19, .034), .36, .0028, ROT, .001)
        for i in range(9):                                                          # Sonne: Strahlen ueber den Walzen
            a = math.radians(18 + 18 * i); m.prisma([(.05 * math.cos(a - .07), .315 + .05 * math.sin(a - .07)), (.05 * math.cos(a + .07), .315 + .05 * math.sin(a + .07)), (.13 * math.cos(a + .06), .315 + .13 * math.sin(a + .06)), (.13 * math.cos(a - .06), .315 + .13 * math.sin(a - .06))], .012, .014, ROT if i % 2 == 0 else PETROL)
        m.prisma([(.038 * math.cos(math.radians(a)), .315 + .038 * math.sin(math.radians(a))) for a in range(0, 181, 15)], .012, .015, ROT)
        for i, x in enumerate((-.13, -.045)): m.zylinder((x, .06, .012), .021, .014, (ROT, PETROL)[i], achse='z', seiten=14, fase=.004)
        m.tafel((.12, .06, .012), .075, .05, PETROL, .006, r=.006); m.tafel((.12, .06, .018), .006, .034, PAPIER, .002)
    # Dach mit Laempchen
    m.prisma([(.22 * math.cos(math.radians(a)), 1.485 + .19 * math.sin(math.radians(a))) for a in range(0, 181, 12)], -.12, .06, PETROL, fase=.01, kante=KANTE_P)
    m.prisma([(.175 * math.cos(math.radians(a)), 1.5 + .145 * math.sin(math.radians(a))) for a in range(0, 181, 12)], .06, .066, PAPIER)
    for a in range(18, 171, 24): m.kugel((.198 * math.cos(math.radians(a)), 1.49 + .168 * math.sin(math.radians(a)), .064), .0115, ROT, 8, 4)
    m.prisma([(.0, 1.625), (.05, 1.565), (0, 1.505), (-.05, 1.565)], .066, .072, ROT)
    m.zylinder((b / 2, 1.05, -.02), .036, .022, PAPIER, achse='x', seiten=14)
    k = m.knoten('hebel', (b / 2 + .02, 1.05, -.02)); k.zylinder((0, 0, 0), .026, .03, PETROL, achse='x', seiten=12); k.schlauch([(.018, 0, 0), (.03, .12, .03), (.03, .3, .035)], .0105, PAPIER, 8); k.kugel((.03, .325, .035), .031, ROT, 14, 8)
    lo, hi = m.grenzen(); m.passend(.6, 1.7, .5); return m


def muenzteller():
    m = Modell('muenzteller')
    m.drehkoerper([(0, 0), (.07, 0), (.078, .005), (.098, .034), (.1, .04), (.094, .04), (.076, .012), (0, .012)], [PETROL, PETROL, PETROL, ROT, ROT, PAPIER, PETROL], seiten=32, glatt=40)
    for r, n in ((.016, 5), (.036, 10), (.056, 16)):
        for i in range(n): a = 2 * math.pi * (i + (r > .03) * .5) / n; m.kugel((r * math.cos(a), .012, r * math.sin(a)), (.0036, .0045, .0036), PAPIER, 6, 3, von=90)
    return m.passend(.2, .04, .2)


def muenze():
    m = Modell('muenze'); r = .015
    m.drehkoerper([(0, .0006), (r * .84, .0006), (r * .86, 0), (r * .97, 0), (r, .0004), (r, .0036), (r * .97, .004), (r * .86, .004), (r * .84, .0032), (0, .0032)], [PAPIER, GRAU, PAPIER, PAPIER, GRAU, PAPIER, PAPIER, GRAU, PAPIER], seiten=28, glatt=30)
    for y, d in ((.0032, -90), (.0006, 90)):
        with m.an((0, y, 0), (d, 0, 0)):
            m.prisma([(-.0036, .0042), (-.001, .0066), (.0014, .0066), (.0014, -.0048), (.004, -.0048), (.004, -.0068), (-.0038, -.0068), (-.0038, -.0048), (-.0012, -.0048), (-.0012, .0036), (-.0036, .0018)], 0, .0006, PETROL)
            for s in (-1, 1):
                for i in range(3): a = math.radians(-50 + 38 * i); m.prisma([(s * (.0098 * math.cos(a) + .0008 * u), .0098 * math.sin(a) + .0021 * v) for u, v in kreis(1, 6)], 0, .0004, PETROL)
    return m.passend(.03, .004, .03)


def kursschreiber():
    """Papierfenster x -.185...185, y .085...285, Vorderseite z = .034. Knoten stift: auf Papier verschieben."""
    m = Modell('kursschreiber')
    m.quader((0, 0, -.015), (.5, .35, .085), PETROL, fase=.012, segmente=1, kante=KANTE_P)
    lochrahmen(m, .43, .255, .375, .205, (0, .185), .0275, .046, PAPIER)
    m.tafel((0, .185, .0275), .38, .21, PAPIER, .005)
    z = .0326
    for i in range(1, 12): m.tafel((-.19 + .38 * i / 12, .185, z), .0011, .205, (.35, 0, 0), .0002)
    for i in range(1, 7): m.tafel((0, .08 + .21 * i / 7, z), .375, .0011, (.35, 0, 0), .0002)
    kurve = [(-.18, .11), (-.15, .115), (-.12, .13), (-.09, .16), (-.06, .2), (-.03, .225), (0, .235)]
    m.schlauch([(x, y, z + .0004) for x, y in kurve], .0016, PETROL, 4)
    m.schlauch([(-.185, .206, z + .0004), (-.05, .19, z + .0004), (.06, .196, z + .0004), (.185, .176, z + .0004)], .0014, ROT, 4)
    s = m.knoten('stift', (0, .235, .034)); s.kugel((0, 0, .003), .0055, ROT, 10, 6); s.rohr((0, 0, .006), (.03, .05, .009), .0022, PETROL, 5)
    for x in (-.205, .205): m.zylinder((x, .09, .0275), .010, .19, PAPIER, seiten=10); [m.zylinder((x, y, .0275), .0135, .012, PETROL, seiten=10) for y in (.08, .28)]
    for i, x in enumerate((-.15, -.095)): m.zylinder((x, .04, .0275), .0165, .017, PAPIER, achse='z', seiten=14, fase=.003); m.quader((x, .038, .0445), (.003, .014, .002), PETROL)
    m.kugel((.0, .04, .029), (.009, .009, .007), ROT, 10, 6); m.tafel((.115, .04, .0275), .13, .024, PAPIER, .002, r=.003); m.tafel((.115, .043, .0295), .1, .0035, PETROL, .0005); m.tafel((.1, .036, .0295), .07, .0035, PETROL, .0005)
    for s_ in (-1, 1):
        for y in (.018, .332): m.zylinder((s_ * .232, y, .0265), .0065, .003, PAPIER, achse='z', seiten=8)
        m.quader((s_ * .15, .1, -.0585), (.05, .15, .004), PETROL)
    return m.passend(.5, .35, .12)


def lochrahmen(m, B, H, b, h, mitte, z0, z1, farbe, r=.02):
    A, I = rundrechteck(B, H, r, 3, mitte), rundrechteck(b, h, r * .4, 3, mitte)
    m.loft([[(*p, z0) for p in A], [(*p, z1) for p in A], [(*p, z1) for p in I], [(*p, z0) for p in I]], farbe, deckel=False, geschlossen=False, glatt=30)


if __name__ == '__main__': speichern('deck', [tresen(), kasse(), mikrofon(), regal(), bullauge(), lampe(), drahtkorb(), bank(), automat(), muenzteller(), muenze(), kursschreiber()])

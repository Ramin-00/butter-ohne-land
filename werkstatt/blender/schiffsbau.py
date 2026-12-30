"""Rumpf, Reling, Fenster, Flaggenleine: Teile, die Goldbutt, Kutter und Passat gemeinsam haben. Bug = +X, Steuerbord = +Z."""
from helfer import *


class Rumpf:
    """Rumpfflaeche als Funktion punkt(s, t): s 0 Heck .. 1 Steven, t = Hoehe in m. deck(s) = Hoehe der Oberkante."""
    def __init__(self, L, B, deck, steven=(.8, 1), heck=.02, wasser=1.7, kimm=1.5, voll=(.42, .62), spitz=(1.35, 2.4), spiegel=.6, heckrund=.14):
        self.__dict__.update(L=L, B=B, deck=deck, steven=steven, heck=heck, wasser=wasser, kimm=kimm, voll=voll, spitz=spitz, spiegel=spiegel, heckrund=heckrund)
        self.hoch = deck(1)

    def breite(self, s, y):
        w = max(0, min(1, y / self.hoch)); v = self.voll[0] + (self.voll[1] - self.voll[0]) * w; p = self.spitz[0] + (self.spitz[1] - self.spitz[0]) * w
        b = 1 - max(0, (s - v) / (1 - v)) ** p
        sp = self.spiegel * (.35 + .65 * min(1, y / (self.wasser * 1.25)) ** .8)
        if s < self.heckrund: b *= sp + (1 - sp) * math.sin(s / self.heckrund * math.pi / 2) ** .9
        if y < self.kimm: b *= max(0, 1 - (1 - y / self.kimm) ** 2.6) ** .5 * .94 + .06
        return max(b, 0) * self.B / 2

    def x(self, s, y):
        w = max(0, y / self.hoch); vorn = self.L / 2 * (self.steven[0] + (self.steven[1] - self.steven[0]) * w ** 1.15)
        hinten = -self.L / 2 * (1 - self.heck * (1 - w) * 3)
        return hinten + (vorn - hinten) * s

    def punkt(self, s, y, seite=1, ab=0): return (self.x(s, y), y, seite * (self.breite(s, y) + ab))

    def bei_x(self, x, y, seite=1, ab=0):
        a, b = 0, 1
        for _ in range(30):
            c = (a + b) / 2
            if self.x(c, y) < x: a = c
            else: b = c
        return (x, y, seite * (self.breite(a, y) + ab))

    def bauen(self, m, stationen, hoehen, farben, deckfarbe, deck_ab=0):
        """hoehen(s) -> Liste der Hoehen je Station; farben je Streifen (len-1). deck_ab: Deck so weit unter der Oberkante (Schanzkleid)."""
        ringe = []
        for s in stationen:
            h = hoehen(s); st = [self.punkt(s, y, 1) for y in h]; bb = [self.punkt(s, y, -1) for y in h]
            ringe.append(list(reversed(st)) + bb)
        k = len(hoehen(0)); F = list(dict.fromkeys(farben)); nr = [F.index(f) for f in farben]
        def ix(i, j):
            if j == k - 1: return nr[0]
            return nr[k - 2 - j] if j < k - 1 else nr[j - k]
        m.loft(ringe, F, zu=False, indizes=ix, geschlossen=False, glatt=60)
        n = 2 * k; h0 = hoehen(0)                                            # Heckspiegel
        for j in range(k - 1): m.netz([self.punkt(0, h0[j], 1), self.punkt(0, h0[j + 1], 1), self.punkt(0, h0[j + 1], -1), self.punkt(0, h0[j], -1)], [(0, 1, 2, 3)], farben[j], geschlossen=False)
        d = lambda s: self.deck(s) - (deck_ab(s) if callable(deck_ab) else deck_ab)
        m.loft([[self.punkt(s, d(s), 1, -.02), self.punkt(s, d(s), -1, -.02)] for s in stationen], deckfarbe, zu=False, geschlossen=False)

    def leiste(self, m, y_von_s, s0, s1, r, farbe, n=24, seiten=4, ab=0):
        for q in (1, -1): m.schlauch([self.punkt(s0 + (s1 - s0) * i / n, y_von_s(s0 + (s1 - s0) * i / n), q, ab) for i in range(n + 1)], r, farbe, seiten)


class Pfad:
    """Linienzug im Grundriss (x, z) mit Bogenlaenge."""
    def __init__(self, punkte, zu=False):
        self.p = [Vector((a, b)) for a, b in punkte] + ([Vector(punkte[0])] if zu else [])
        self.l = [0]
        for a, b in zip(self.p, self.p[1:]): self.l.append(self.l[-1] + (b - a).length)
        self.lang = self.l[-1]

    def bei(self, d):
        d = max(0, min(self.lang, d)); i = 0
        while i < len(self.l) - 2 and self.l[i + 1] < d: i += 1
        t = (d - self.l[i]) / max(1e-9, self.l[i + 1] - self.l[i]); q = self.p[i].lerp(self.p[i + 1], t); r = (self.p[i + 1] - self.p[i]).normalized()
        return q, r

    def richtung(self, d, breite):
        """Mittlere Richtung ueber eine Fensterbreite, Ort auf der Sehne."""
        a, _ = self.bei(d - breite / 2); b, _ = self.bei(d + breite / 2); m, _ = self.bei(d); r = (b - a).normalized(); return m, r


def reling(m, pfad3, hoehe=1.0, abstand=1.4, r=.03, farbe=PAPIER, zuege=3, stuetze=None):
    """Gelaender ueber einem 3D-Linienzug (Fusspunkte)."""
    P = [Vector(p) for p in pfad3]
    for k in range(zuege):
        h = hoehe * (k + 1) / zuege; m.schlauch([p + Vector((0, h, 0)) for p in P], r * (1.35 if k == zuege - 1 else .8), farbe, 4 if k == zuege - 1 else 3)
    l = [0]
    for a, b in zip(P, P[1:]): l.append(l[-1] + (b - a).length)
    n = max(1, round(l[-1] / abstand))
    for i in range(n + 1):
        d = l[-1] * i / n; j = 0
        while j < len(l) - 2 and l[j + 1] < d: j += 1
        q = P[j].lerp(P[j + 1], (d - l[j]) / max(1e-9, l[j + 1] - l[j])); m.schlauch([q, q + Vector((0, hoehe, 0))], r, stuetze or farbe, 4, kappen=False)


def flaggenleine(m, a, b, durchhang, r, wimpel=0, gross=.5, farben=(ROT, PAPIER, PETROL), tau=PETROL, n=14):
    A, B = Vector(a), Vector(b); q = lambda t: A.lerp(B, t) - Vector((0, durchhang * 4 * t * (1 - t), 0))
    m.schlauch([q(i / n) for i in range(n + 1)], r, tau, 3, kappen=False)
    for i in range(wimpel):
        t0 = (i + .6) / (wimpel + .2); d = gross * .62 / (B - A).length; c = (q(t0) + q(t0 + d)) / 2 - Vector((0, gross, 0)); c.z += gross * .18 * (1 if i % 2 else -1)
        m.flaeche([q(t0), q(t0 + d), c], farben[i % len(farben)])


def superbogen(x0, x1, zb, n=9, px=.75, pz=.5):
    """Runde Front eines Aufbaus: von (x0, +zb) ueber (x1, 0) nach (x0, -zb)."""
    r = []
    for i in range(2 * n + 1):
        a = math.pi / 2 * (i / n - 1); s, c = math.cos(a), math.sin(-a)
        r.append((x0 + (x1 - x0) * s ** px, zb * math.copysign(abs(c) ** pz, c)))
    return r


def plattfisch(l):
    """Der Goldbutt: Umriss, Schwanzflosse, zwei Augen. Kopf bei +X. -> Liste (umriss, istAuge)"""
    n = 12; k = [(l * (-.32 + .74 * i / n), l * .27 * math.sin(math.pi * (i / n) ** .85) ** .8) for i in range(n + 1)]
    u = k + [(x, -y) for x, y in reversed(k[1:-1])]
    return [(u, 0), ([(l * -.27, 0), (l * -.5, l * .16), (l * -.44, 0), (l * -.5, -l * .16)], 0), (kreis(l * .034, 10, (l * .26, l * .07)), 1), (kreis(l * .034, 10, (l * .27, -l * .035)), 1),
            ([(l * -.2, l * -.012), (l * .16, l * -.012), (l * .16, l * .012), (l * -.2, l * .012)], 1)]

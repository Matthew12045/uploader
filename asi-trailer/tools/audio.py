#!/usr/bin/env python3
"""Synthesise the whole soundtrack (score + sound design) with numpy/scipy. No samples, no TTS, no recorded audio.
Reads tools/timeline.json (exported from src/timeline.js) so every hit lands on the exact frame of its cut.
usage: python3 tools/audio.py <out.wav> [--lufs -14] [--tp -1.2]"""
import json, sys, subprocess, re, wave, os
import numpy as np
from scipy import signal
from scipy.ndimage import minimum_filter1d, uniform_filter1d

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, 'timeline.json')))
S = {i: t for i, t in TL['shots']}
DUR = TL['duration']; N = int(DUR * SR)
BEAT = 60 / TL['bpm']; BAR = BEAT * 4
rng = np.random.default_rng(20260606)

def mtof(m): return 440.0 * 2 ** ((np.asarray(m, float) - 69) / 12)
def tt(d): return np.arange(int(d * SR)) / SR
def noise(d): return rng.standard_normal(int(d * SR))
def sos(kind, fc, order=2):
    return signal.butter(order, fc, kind, fs=SR, output='sos')
def lp(x, fc, o=2): return signal.sosfilt(sos('low', min(fc, SR * .45), o), x)
def hp(x, fc, o=2): return signal.sosfilt(sos('high', fc, o), x)
def bp(x, lo, hi, o=2): return signal.sosfilt(sos('band', [lo, min(hi, SR * .45)], o), x)
def env_ad(n, a, d_tau):
    t = np.arange(n) / SR
    return np.minimum(t / max(a, 1e-4), 1.0) * np.exp(-t / d_tau)
def env_ar(n, a, r):
    t = np.arange(n) / SR; e = np.minimum(t / max(a, 1e-4), 1.0)
    rr = np.minimum((n / SR - t) / max(r, 1e-4), 1.0); return e * np.clip(rr, 0, 1)
def sweep_filter(x, f0, f1, q_kind='band', bw=.5, chunk=1024):
    """time-varying band/low-pass over a signal (chunked, state kept)"""
    out = np.zeros_like(x); zi = None; n = len(x)
    for i in range(0, n, chunk):
        fc = f0 * (f1 / f0) ** (i / max(n, 1))
        if q_kind == 'band': s = sos('band', [max(40, fc * (1 - bw / 2)), min(SR * .45, fc * (1 + bw / 2))])
        else: s = sos('low', min(fc, SR * .45))
        if zi is None or zi.shape[0] != s.shape[0]: zi = np.zeros((s.shape[0], 2))
        y, zi = signal.sosfilt(s, x[i:i + chunk], zi=zi); out[i:i + chunk] = y
    return out

# ------------------------------------------------------------------ buses
class Bus:
    def __init__(self):
        self.L = np.zeros(N); self.R = np.zeros(N); self.hall = np.zeros(N); self.plate = np.zeros(N)
    def put(self, x, t, g=1.0, pan=0.0, hall=0.0, plate=0.0):
        i0 = int(round(t * SR));
        if i0 >= N or i0 + len(x) <= 0: return
        if i0 < 0: x = x[-i0:]; i0 = 0
        x = x[:N - i0]; n = len(x); a = (pan + 1) * np.pi / 4
        self.L[i0:i0 + n] += x * g * np.cos(a); self.R[i0:i0 + n] += x * g * np.sin(a)
        if hall: self.hall[i0:i0 + n] += x * g * hall
        if plate: self.plate[i0:i0 + n] += x * g * plate
def make_ir(dur, tau, seed, lo=180, hi=7000, early=True):
    r = np.random.default_rng(seed); n = int(dur * SR); t = np.arange(n) / SR
    ir = r.standard_normal(n) * np.exp(-t / tau)
    ir = signal.sosfilt(sos('high', lo), signal.sosfilt(sos('low', hi), ir))
    if early:
        for k in range(14):
            ir[int((.008 + k * .0063 + r.random() * .004) * SR)] += (1.3 - k * .07) * (1 if r.random() < .5 else -1)
    return ir / np.sqrt(np.sum(ir ** 2)) * 2.2
IR_HALL = [make_ir(3.8, .95, 11), make_ir(3.8, .95, 12)]
IR_PLATE = [make_ir(1.4, .32, 21, 250, 9000), make_ir(1.4, .32, 22, 250, 9000)]
def render(bus, hall_k=1.0, plate_k=1.0):
    L = bus.L.copy(); R = bus.R.copy()
    if np.any(bus.hall): L += hall_k * signal.fftconvolve(bus.hall, IR_HALL[0])[:N]; R += hall_k * signal.fftconvolve(bus.hall, IR_HALL[1])[:N]
    if np.any(bus.plate): L += plate_k * signal.fftconvolve(bus.plate, IR_PLATE[0])[:N]; R += plate_k * signal.fftconvolve(bus.plate, IR_PLATE[1])[:N]
    return L, R

# ------------------------------------------------------------------ voices
def epiano(m, d=2.2, vel=1.0):
    f = float(mtof(m)); n = int(d * SR); t = np.arange(n) / SR
    idx = (1.8 + 1.2 * vel) * np.exp(-t * 5.0)
    y = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * t))
    y += .35 * np.sin(2 * np.pi * f * 2 * t + .6 * idx * np.sin(2 * np.pi * f * 7 * t)) * np.exp(-t * 8)
    y += .12 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 14)
    return y * env_ad(n, .003, d / 3.2) * (.35 + .5 * vel) * np.minimum(1, (d - t) / .12)
def pluck(m, d=1.2, g=.996):
    f = float(mtof(m)); L = int(SR / f); n = int(d * SR)
    x = np.zeros(n); x[:L] = rng.uniform(-1, 1, L)
    a = np.zeros(L + 2); a[0] = 1; a[L] = -g * .5; a[L + 1] = -g * .5
    y = signal.lfilter([1.0], a, x); return y * .5 * np.minimum(1, (n / SR - np.arange(n) / SR) / .1)
def bell(f, d=2.0, decay=.7, inh=(1, 2.0, 2.76, 5.4, 8.93), amps=(1, .55, .5, .25, .14)):
    t = tt(d); y = np.zeros_like(t)
    for k, (r, a) in enumerate(zip(inh, amps)):
        y += a * np.sin(2 * np.pi * f * r * t + k) * np.exp(-t / (decay / (1 + .6 * k)))
    return y * np.minimum(1, t / .002) * .5
def pad(ms, d, a=1.2, r=1.2, bright=2400, det=.0035, vib=.0):
    n = int(d * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for m in np.atleast_1d(ms):
        f0 = float(mtof(m))
        for dd in (-det, 0, det):
            f = f0 * (1 + dd); K = int(min(18, 9000 / f)); ph = 2 * np.pi * f * t + (vib * np.sin(2 * np.pi * 5.2 * t) if vib else 0) + rng.random() * 6.28
            for k in range(1, K + 1): y += np.sin(k * ph) / k ** 1.1
    y = lp(y, bright) * env_ar(n, a, r); return y / max(1, len(np.atleast_1d(ms))) * .30
VOW = {'a': [(800, 90, 1), (1150, 100, .5), (2900, 150, .15)], 'o': [(450, 70, 1), (800, 90, .45), (2830, 150, .08)], 'u': [(325, 60, 1), (700, 80, .3), (2530, 150, .05)], 'e': [(400, 70, 1), (1700, 110, .4), (2600, 150, .12)]}
def choir(m, d, vowel='a', a=1.0, r=1.0, voices=4, vib=.006, breath=.03, vow2=None, morph=None):
    """formant-synth voices (wordless). vow2+morph: vowel crossfade (list of (t,vowel) handled via morph=(t0,t1))"""
    n = int(d * SR); t = np.arange(n) / SR; y = np.zeros(n); f0 = float(mtof(m))
    def amps(v, f):
        H = int(min(48, 5200 / f)); h = np.arange(1, H + 1); A = np.zeros(H)
        for (F, bw, g) in VOW[v]: A += g * np.exp(-.5 * ((h * f - F) / bw) ** 2)
        return h, A / h ** .45 + .01 / h
    for v in range(voices):
        det = (v - (voices - 1) / 2) * 6.0 / 1200 * 2; ph = rng.random() * 6.28
        vibr = 1 + vib * np.sin(2 * np.pi * (5.1 + .3 * v) * t + ph) * np.minimum(1, t / 1.2)
        phase = 2 * np.pi * f0 * (1 + det) * np.cumsum(vibr) / SR
        h, A = amps(vowel, f0)
        sig = np.zeros(n)
        for hh, aa in zip(h, A): sig += aa * np.sin(hh * phase + hh * v)
        if vow2:
            h2, A2 = amps(vow2, f0); s2 = np.zeros(n)
            for hh, aa in zip(h2, A2): s2 += aa * np.sin(hh * phase + hh * v)
            x = np.clip((t - morph[0]) / max(morph[1] - morph[0], 1e-3), 0, 1); sig = sig * (1 - x) + s2 * x
        y += sig
    y += breath * lp(hp(noise(d), 1500), 7000) * .6
    return y * env_ar(n, a, r) / voices * .22
def kick(g=1.0, f0=130, f1=42, d=.5):
    t = tt(d); f = f1 + (f0 - f1) * np.exp(-t * 28); ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) * np.exp(-t * 7.5); c = hp(noise(.006), 1800) * .6; y[:len(c)] += c
    return y * g
def taiko(g=1.0, f0=190, f1=62, d=1.1):
    t = tt(d); f = f1 + (f0 - f1) * np.exp(-t * 22); ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) * np.exp(-t * 3.8) + .35 * np.sin(2 * ph * 1.5) * np.exp(-t * 9)
    th = lp(noise(.08), 900); y[:len(th)] += th * np.exp(-np.arange(len(th)) / SR / .02) * 1.5
    return y * g
def snare(g=1.0, d=.3):
    t = tt(d); n = bp(noise(d), 1200, 9000) * np.exp(-t / .09); b = np.sin(2 * np.pi * 190 * t * (1 + .3 * np.exp(-t * 40))) * np.exp(-t / .07)
    return (n * .9 + b * .7) * g
def hat(g=1.0, d=.08, o=False):
    t = tt(.25 if o else d); return hp(noise(len(t) / SR), 7000) * np.exp(-t / (.09 if o else .018)) * g * .5
def boom(d=4.0, g=1.0):
    t = tt(d); f = 24 + 70 * np.exp(-t * 2.2); ph = 2 * np.pi * np.cumsum(f) / SR
    sub = np.sin(ph) * np.exp(-t / 1.3)
    n1 = lp(noise(d), 500) * np.exp(-t / .5) * 1.3
    cr = hp(noise(d), 3500) * np.exp(-t / .9) * .45
    cl = np.pad(hp(noise(.012), 1500) * 1.2, (0, len(t) - int(.012 * SR)))
    mid = np.sin(2 * np.pi * 55 * t * (1 + .1 * np.exp(-t * 6))) * np.exp(-t / .6) * .6
    return (sub * 1.1 + n1 + cr + cl + mid) * g
def riser(d, f0=300, f1=7000, g=1.0, curve=2.0):
    x = noise(d); y = sweep_filter(x, f0, f1, 'band', .7)
    t = np.arange(len(y)) / SR; amp = (t / d) ** curve
    sw = np.zeros_like(y)
    for k, base in enumerate((220, 330, 440, 660)):
        f = base * (1 + 3.0 * (t / d) ** 2) * (1 + .003 * k); sw += np.sin(2 * np.pi * np.cumsum(f) / SR) * .12
    return (y * 2.0 + sw) * amp * g
def whoosh(d=.6, f0=500, f1=5000, g=1.0, rev=False):
    x = sweep_filter(noise(d), f0, f1, 'band', .9); t = np.arange(len(x)) / SR
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2 if not rev else (t / d) ** 3
    return x * e * g * 2.2
def tick(g=1.0): t = tt(.05); return bp(noise(.05), 1800, 4200) * np.exp(-t / .006) * g * 2.2
def thud(g=1.0, f=62, d=.7):
    t = tt(d); y = np.sin(2 * np.pi * f * t * (1 + .6 * np.exp(-t * 25))) * np.exp(-t / .22) + lp(noise(d), 300) * np.exp(-t / .05) * .6; return y * g
def heart(g=1.0):
    a = thud(g, 58, .5); b = thud(g * .7, 52, .45); y = np.zeros(int(.7 * SR)); y[:len(a)] += a; y[int(.26 * SR):int(.26 * SR) + len(b)] += b[:len(y) - int(.26 * SR)]; return y
def step(g=1.0):
    t = tt(.12); return (lp(noise(.12), 1800) * np.exp(-t / .015) * .5 + np.sin(2 * np.pi * 90 * t) * np.exp(-t / .03) * .6) * g
def gull(g=1.0, d=.7, f=2000):
    t = tt(d); fr = f * (1 + .35 * np.sin(np.pi * t / d) + .04 * np.sin(2 * np.pi * 28 * t)); ph = 2 * np.pi * np.cumsum(fr) / SR
    y = (np.sin(ph) + .5 * np.sin(2 * ph) + .25 * np.sin(3 * ph)) * np.sin(np.pi * t / d) ** 1.5; return y * g * .25
def wind(d, g=1.0, seed=0, f=700):
    r = np.random.default_rng(seed); x = r.standard_normal(int(d * SR)); y = lp(hp(x, 90), f * 2.2)
    n = int(d * SR); gust = np.interp(np.arange(n) / SR, np.arange(0, d + 1, .7), r.random(int(d + 1) // 1 * 0 + len(np.arange(0, d + 1, .7))))
    gust = .25 + .75 * uniform_filter1d(gust, int(.35 * SR))
    z = bp(x, f * .6, f * 1.4, 2) * 1.6
    return (y * .7 + z * .6) * gust * g
def waves(d, g=1.0):
    x = lp(noise(d), 700, 2); t = tt(d); return x * (.3 + .7 * (.5 + .5 * np.sin(2 * np.pi * .11 * t - 1.0)) ** 2) * g * 1.4
def sparkle(m, g=1.0, d=.9):
    return bell(float(mtof(m)), d, .45, (1, 2.7, 5.2), (1, .35, .15)) * g
def breathy_voice(m, d, g=1.0): return choir(m, d, 'o', a=.3, r=.6, voices=2, vib=.012, breath=.12) * g

# ------------------------------------------------------------------ stems
MUS = Bus(); SFX = Bus()
duck = np.ones(N)   # music duck envelope
def duck_range(t0, t1, level=0.0, fi=.01, fo=.01):
    global duck
    i0, i1 = int(t0 * SR), int(t1 * SR); a = int(fi * SR); b = int(fo * SR); e = np.ones(N)
    if a > 0 and i0 - a >= 0: e[i0 - a:i0] = np.linspace(1, level, a)
    e[i0:i1] = level
    if b > 0:
        m = min(b, N - i1)
        if m > 0: e[i1:i1 + m] = np.linspace(level, 1, m)
    duck = np.minimum(duck, e)

A = lambda sid, dt=0.0: S[sid] + dt
Am, F, C, G = [57, 60, 64, 69], [53, 57, 60, 65], [55, 60, 64, 67], [55, 59, 62, 67]
BASS = {'Am': 33, 'F': 29, 'C': 36, 'G': 31}
CH = {'Am': Am, 'F': F, 'C': C, 'G': G}
MOT = {'Am': [76, 81, 84, 83], 'F': [72, 77, 81, 79], 'C': [76, 79, 84, 83], 'G': [74, 79, 83, 81]}
PROG = ['Am', 'F', 'C', 'G']
def bar_t(b): return (b - 1) * BAR
def chord_at(b, start=5): return PROG[(b - start) % 4]

# ---------------- 0. HOOK (0 - 2 s)
SFX.put(boom(3.5, .55), 0.0, 1.0, 0, .5, .3)
SFX.put(hp(noise(.3), 2500) * np.exp(-tt(.3) / .05) * .7, 0.0, .9, 0, .2, .5)             # hairline crack
SFX.put(whoosh(.45, 800, 7000, .9, rev=True), 0.0, 1.0, 0, .2, .3)                              # seam opens
SFX.put(riser(1.25, 400, 9000, .35, 2.2), 0.0, 1, 0, .3, .2)
SFX.put(heart(.9), A('h2_eye'), 1.0)
for k, m in enumerate((81, 88, 93)): SFX.put(sparkle(m, .3, 2.0), 0.15 + k * .09, .6, (-.5 + k * .5))
SFX.put(boom(3.2, .8), A('h3_title1'), 1.0, 0, .6, .3); SFX.put(boom(2.8, .55), A('h3_title1', .375), 1.0, 0, .6, .3)
SFX.put(snare(.8), A('h3_title1'), .8, 0, .2, .3); SFX.put(snare(.9), A('h3_title1', .375), .9, 0, .2, .3)
MUS.put(pad([33, 45, 52], 4.0, a=.05, r=1.2, bright=900), 0.0, .75, 0, .5)
MUS.put(choir(57, 4.0, 'o', a=.5, r=1.5, voices=3), A('h3_title1'), .4, 0, .7)

# ---------------- 1. ACT 1 (2 - 18 s) : sparse
SFX.put(waves(14, .55), 2.0, 1.0, 0, .0); SFX.put(wind(16, .45, 3, 500), 2.0, 1.0, 0, .0)
for t0 in (2.6, 3.4, 10.4, 13.6): SFX.put(gull(.8, .7, 1800 + 200 * (t0 % 3)), t0, 1.0, -.3 + (t0 % 1), .5, .2)
MUS.put(pad([33, 45, 52, 57], 7.0, a=1.4, r=1.8, bright=1300), 2.0, .9, 0, .6)
MUS.put(pad([33, 45, 57, 60, 64], 8.0, a=1.0, r=1.8, bright=1500), 9.0, .8, 0, .6)
# piano motif sparse (from bar 2)
for b in range(2, 5):
    ch = 'Am'; seq = MOT[ch]
    for k, m in enumerate(seq[:2 + (b > 2)]): MUS.put(epiano(m, 3.0, .55 + .1 * k), bar_t(b) + k * BEAT * 2, .8, -.1 + .1 * k, .55, .2)
# a2 crossing bell
for k in range(int(1.5 * 4)):
    t0 = A('a2_crossing') + k * .25; f = 1040 if k % 2 == 0 else 880
    SFX.put(bell(f, .5, .09, (1, 2.4, 4.1, 6.3), (1, .6, .35, .2)) * 1.1, t0, 1.0, -.45 if k % 2 == 0 else -.3, .25, .2)
SFX.put(thud(.8, 45, 1.0), A('a2_crossing'), .8, 0, .2)
# a3 TV alert tones
for k in range(3):
    t0 = A('a3_tv') + .15 + k * .5; tl = tt(.34)
    SFX.put((np.sin(2 * np.pi * 853 * tl) + np.sin(2 * np.pi * 960 * tl)) * .22 * np.minimum(1, tl / .005) * np.minimum(1, (.34 - tl) / .01), t0, .6, .25, .1, .3)
SFX.put(lp(hp(noise(1.5), 4000), 9000) * .05, A('a3_tv'), 1, .3)
# a4 cards
SFX.put(boom(3.0, .6), A('a4_card1'), 1.0, 0, .6, .3); SFX.put(boom(3.4, .8), A('a4_card1', .5), 1.0, 0, .6, .3)
SFX.put(whoosh(.5, 500, 6000, .8), A('a4_card1', -.05), 1.0); SFX.put(whoosh(.5, 400, 4000, .7), A('a4_card1', .45), 1.0)
for k, m in enumerate((88, 93, 100)): SFX.put(sparkle(m, .35, 2.4), A('a4_card1', 1.0 + k * .2), .8, -.4 + k * .4, .6)
# a5 walk: footsteps 3/s, kick-heartbeat enters (bar 5 = 8s)
for k in range(int(2.5 * 3)):
    t0 = A('a5_walk') + k / 3.0
    SFX.put(step(1.0), t0, 1.0, .1 * (-1) ** k, .1, .1)
for t0 in (9.6, 10.9): SFX.put(whoosh(1.0, 300, 2000, .4), t0, 1.0, -.6 if t0 < 10 else -.5)
for b in range(5, 18):
    MUS.put(heart(.55 if b < 10 else .7), bar_t(b), 1.0, 0, .2)
# motif proper
for b in range(5, 10):
    ch = chord_at(b); seq = MOT[ch]
    for k in range(4): MUS.put(epiano(seq[k], 2.4, .5 + .12 * k), bar_t(b) + k * BEAT, .8, -.15 + .1 * k, .55, .2)
    MUS.put(pad(CH[ch], 2.4, a=.6, r=1.0, bright=1100), bar_t(b), .55, 0, .5)
    MUS.put(pad([BASS[ch] + 12], 2.4, a=.2, r=.6, bright=500), bar_t(b), 1.0, 0)
# a6 jar clink + fireflies, a7 convoy rumble, a8 cards
SFX.put(bell(2400, 1.2, .2, (1, 2.3, 4.0), (1, .4, .2)), A('a6_jar'), .8, .1, .5, .3)
for k in range(9): SFX.put(sparkle(88 + [0, 4, 7, 12, 9][k % 5], .25, 1.5), A('a6_jar', .2 + k * .17), 1.0, -.7 + k * .17, .5, .3)
SFX.put(lp(noise(1.5), 220) * .35 * np.sin(np.pi * np.linspace(0, 1, int(1.5 * SR))), A('a7_convoy'), 1.0, .3)
SFX.put(boom(2.6, .5), A('a8_card2'), 1.0, 0, .6, .3); SFX.put(boom(2.6, .5), A('a8_card2', .45), 1.0, 0, .6, .3)
SFX.put(boom(3.5, .95), A('a8_card2', 1.0), 1.0, 0, .6, .3); SFX.put(riser(1.0, 300, 6000, .4), A('a8_card2'), 1.0)
for b in (9,): MUS.put(choir(57, 4.0, 'a', a=1.2, r=1.5, voices=3), bar_t(b), .35, 0, .7)
for b in range(8, 10): MUS.put(pad([45, 52, 57, 64], 2.5, a=.8, r=1.0, bright=1800, vib=.001), bar_t(b), .5, 0, .6)

# ---------------- 2. ACT 2 build (18 - 44 s)
for b in range(10, 22):
    ch = chord_at(b); t0 = bar_t(b); seq = MOT[ch]; lvl = np.interp(t0, [18, 44], [.55, 1.0])
    # 8th arpeggio pluck from bar 10, 16ths from bar 15
    steps = 8 if b < 15 else 16; per = BAR / steps
    for k in range(steps):
        m = CH[ch][k % 4] + 12 * (1 + (k % 8 > 3))
        MUS.put(pluck(m, .6) * .55, t0 + k * per, lvl * .7, -.4 + .8 * (k / steps), .35, .2)
    MUS.put(pad(CH[ch], BAR + .3, a=.5, r=.8, bright=1800 + 1200 * lvl, vib=.002), t0, .65 * lvl + .2, 0, .5)
    MUS.put(pad([BASS[ch] + 12], BAR, a=.1, r=.4, bright=400 + 200 * lvl), t0, 1.2, 0)
    for k in range(4): MUS.put(epiano(seq[k] + 12 * (b > 14), 1.6, .6 + .3 * lvl), t0 + k * BEAT, .5 * lvl + .25, .2, .5, .2)
    MUS.put(kick(.9 * (.5 + .5 * lvl)), t0, 1.0, 0, 0, .1); MUS.put(kick(.8 * (.5 + .5 * lvl)), t0 + 2 * BEAT, 1.0)
    if b >= 12: MUS.put(kick(.7), t0 + BEAT, 1.0); MUS.put(kick(.7), t0 + 3 * BEAT, 1.0)
    if b >= 14:
        MUS.put(taiko(1.0, 170, 60), t0, 1.0, 0, .2, .3); MUS.put(taiko(.9, 150, 55), t0 + 2 * BEAT, 1.0, 0, .2, .3)
        for k in range(8): MUS.put(hat(.5, o=(k % 2 == 1)), t0 + k * BEAT / 2, .5 + .3 * lvl, .3)
        MUS.put(snare(.8), t0 + BEAT, .8, 0, .1, .3); MUS.put(snare(.9), t0 + 3 * BEAT, .8, 0, .1, .3)
    if b >= 19:
        for k in range(8): MUS.put(taiko(.7, 160, 58), t0 + k * BEAT / 2, 1.0, 0, .15, .3)
        MUS.put(pad([m for m in CH[ch]] + [m + 12 for m in CH[ch][:2]], BAR, a=.05, r=.5, bright=3200) * 1.0, t0, .6)     # stabs
# string swells
MUS.put(pad([57, 64, 69, 72], 8.0, a=4.0, r=.6, bright=2600, vib=.002), 18.0, .8, 0, .6)
MUS.put(pad([57, 64, 69, 72], 8.0, a=5.0, r=.6, bright=3200, vib=.002), 28.0, .95, 0, .6)
# SFX for cuts
SFX.put(whoosh(.5, 400, 6000, .9), A('b1_climb', -.1), 1.0)
for sid, g in (('b2_lighthouse', .8), ('b3_birds', .8), ('b4_summit', .9), ('b5_eye', .7), ('b6_sea', .7), ('b7_tear', 1.0), ('b8_rings', 1.0)):
    SFX.put(boom(2.4, g * .6), A(sid), 1.0, 0, .5, .3); SFX.put(whoosh(.45, 600, 6500, .8), A(sid, -.08), 1.0, -.2 + .4 * rng.random(), .2, .2)
SFX.put(wind(26, .7, 5, 800) * np.linspace(.4, 1.3, int(26 * SR)), 18.0, 1.0, 0)
SFX.put(lp(noise(2.0), 300) * .5 * np.sin(np.pi * np.linspace(0, 1, int(2.0 * SR))) , A('b2_lighthouse'), 1.0, .4)
for k in range(24): SFX.put(lp(hp(noise(.06), 1500), 6000) * np.exp(-tt(.06) / .02) * .35, A('b3_birds', .05 + k * .035), 1.0, -.8 + 1.6 * rng.random(), .2, .2)  # wing flutter
SFX.put(riser(2.0, 300, 8000, .6, 2.0), A('b7_tear', -.5), 1.0, 0, .3, .3)
SFX.put(lp(hp(noise(1.6), 1200), 7000) * np.exp(-tt(1.6) / .6) * .5, A('b7_tear'), 1.0, 0, .3, .5)     # tearing crackle
for k in range(18): SFX.put(bell(float(mtof(81 + [0, 3, 7, 12, 10, 5][k % 6])), 2.5, 1.2, (1, 2.01, 3.0, 4.2), (1, .5, .3, .2)) * .5, A('b8_rings') + k * .11, .6, -.8 + .09 * k, .8, .3)
SFX.put(riser(3.0, 200, 5000, .6), A('b8_rings', -.2), 1.0)
for k, (sid, kind) in enumerate((('b9a_jar', 'jar'), ('b9b_signal', 'sig'), ('b9c_tv', 'tv'), ('b9d_birds', 'bird'), ('b9e_step', 'step'))):
    t0 = A(sid); SFX.put(boom(1.8, .55), t0, 1.0, 0, .4, .3); SFX.put(kick(1.2), t0, 1.0); SFX.put(snare(.7), t0, .8)
    if kind == 'jar': SFX.put(bell(2300, 1.0, .25), t0, .8, .2, .5, .3)
    if kind == 'sig':
        for j in range(4): SFX.put(bell(1040 if j % 2 == 0 else 880, .3, .08, (1, 2.4, 4.1), (1, .6, .3)) * 1.1, t0 + j * .125, 1.0, -.2 + .4 * (j % 2))
    if kind == 'tv': SFX.put((np.sin(2 * np.pi * 853 * tt(.4)) + np.sin(2 * np.pi * 960 * tt(.4))) * .2, t0, .7, 0, .1, .2)
    if kind == 'bird': SFX.put(whoosh(.5, 800, 7000, .8), t0, 1.0)
    if kind == 'step': SFX.put(thud(1.4, 48, 1.0), t0 + .15, 1.0, 0, .3, .3); SFX.put(lp(noise(.6), 700) * np.exp(-tt(.6) / .2) * .6, t0 + .15, 1.0)
SFX.put(boom(3.0, .8), A('b10_pose'), 1.0, 0, .6, .3)
# snare roll 33.5 -> 43.25 (accelerating, crescendo)
t = A('b10_pose'); i = 0
while t < 43.25:
    prog = (t - 33.5) / (43.25 - 33.5); gap = BEAT / (2 + 6 * prog ** 1.5)
    MUS.put(snare(.35 + .7 * prog), t, 1.0, 0, .05, .3); t += gap
# countdown ticks 34..43 (every second) + low tom
for k in range(10):
    t0 = 34.0 + k; SFX.put(tick(.9), t0, 1.0, .2, .1, .3); SFX.put(taiko(.7 + .03 * k, 120, 55), t0, 1.0, 0, .2, .3)
    SFX.put(bell(float(mtof(93 - (k % 3) * 0)), 1.0, .3, (1, 2.4, 5.0), (1, .3, .15)) * (.15 + .03 * k), t0, 1.0, .3, .5, .3)
SFX.put(riser(9.2, 200, 9000, 1.0, 2.6), 34.0, 1.0, 0, .3, .3)
SFX.put(whoosh(.6, 500, 7000, .8), A('c1_over_town', -.1), 1.0); SFX.put(whoosh(.6, 500, 7000, .8), A('c2_face_light', -.1), 1.0)
SFX.put(whoosh(.8, 300, 5000, .8), A('c4_vortex', -.1), 1.0); SFX.put(whoosh(1.2, 200, 6000, 1.0, rev=True), A('c5_pushin'), 1.0)
SFX.put(heart(1.4), A('c2_face_light'), 1.0); SFX.put(heart(1.4), A('c2_face_light', 1.0), 1.0)
for k in range(10): SFX.put(sparkle(88 + [0, 4, 7][k % 3], .3, 1.4), A('c3_jar_dim') + k * .06, .8, -.5 + .1 * k, .5, .3)
# ----- the hush: 43.25 -> 44.0 : cut everything but sub, inhale
duck_range(A('c6_black'), 44.0, 0.04, .03, .005)
SFX_hush_start = A('c6_black')
MUS.put(pad([33, 45], 1.6, a=.3, r=.3, bright=300), A('c6_black') - .05, 1.4, 0)
SFX.put(lp(hp(noise(.75), 600), 6000) * np.linspace(0, 1, int(.75 * SR)) ** 2 * .45, A('c6_black'), 1.0, 0, .2, .3)   # inhale
SFX.put(whoosh(.7, 200, 9000, 1.0, rev=True), A('c6_black'), 1.0)

# ---------------- 3. DROP (44 - 52 s)
t0 = S['d1_burst']
SFX.put(boom(5.0, 1.45), t0, 1.0, 0, .8, .2); SFX.put(boom(4.0, .9), t0 + .1, 1.0, 0, .8, .2)
SFX.put(lp(hp(noise(1.2), 1200), 9000) * np.exp(-tt(1.2) / .4) * 1.1, t0, 1.0, 0, .3, .5)
for k in range(22): SFX.put(bell(float(mtof(76 + [0, 5, 7, 12, 14, 19][k % 6] + 12 * (k // 12))), 3.5, 1.6, (1, 2.01, 2.76, 4.2, 6.1), (1, .6, .45, .3, .2)) * .6, t0 + .05 + k * .05, .6, -.9 + k * .085, .9, .3)
duck_range(t0 + 2 / 24, t0 + 4 / 24, .0, .002, .004)       # 2 white frames then ink: gate for the stinger
SFX.put(boom(1.2, .8), t0 + 4 / 24, 1.0, 0, .3, .2)
MUS.put(choir(57, 8.0, 'a', a=.15, r=1.5, voices=6), t0, 1.0, 0, .9)
MUS.put(choir(64, 8.0, 'a', a=.2, r=1.5, voices=5), t0, .8, -.3, .9)
MUS.put(choir(69, 8.0, 'a', a=.2, r=1.5, voices=5), t0, .8, .3, .9)
MUS.put(choir(72, 8.0, 'o', a=.4, r=1.5, voices=4), t0 + 2.0, .7, 0, .9)
for b in range(23, 27):
    ch = chord_at(b, 23); tb = bar_t(b)
    MUS.put(pad(CH[ch] + [CH[ch][0] + 24], BAR, a=.02, r=.4, bright=4200), tb, 1.0, 0, .5)
    MUS.put(pad([BASS[ch], BASS[ch] + 12], BAR, a=.02, r=.3, bright=500), tb, 1.5, 0)
    for k in range(4):
        MUS.put(kick(1.1), tb + k * BEAT, 1.0); MUS.put(taiko(1.0 if k % 2 == 0 else .7, 170, 58), tb + k * BEAT, 1.0, 0, .2, .3)
    MUS.put(snare(1.0), tb + BEAT, 1.0, 0, .1, .3); MUS.put(snare(1.1), tb + 3 * BEAT, 1.0, 0, .1, .3)
    for k in range(8): MUS.put(hat(.7, o=(k % 2 == 1)), tb + k * BEAT / 2, .6, .3)
    for k in range(16): MUS.put(pluck(CH[ch][k % 4] + 24, .5) * .6, tb + k * BAR / 16, .8, -.5 + k / 16)
    seq = MOT[ch]
    for k in range(4): MUS.put(epiano(seq[k] + 12, 1.4, 1.0), tb + k * BEAT, .6, 0, .5, .3)
    MUS.put(hp(noise(.8), 5000) * np.exp(-tt(.8) / .35) * .35, tb, 1.0, 0, .3, .4)   # crash
for sid, g in (('d3a_below', 1.0), ('d3b_aperture', 1.0), ('d4_inside', .8), ('d5_gaze', .9), ('d6_beam', .7)):
    SFX.put(boom(2.2, g * .7), A(sid), 1.0, 0, .6, .3); SFX.put(whoosh(.5, 400, 8000, .9), A(sid, -.1), 1.0, 0, .2, .3)
SFX.put(riser(1.5, 300, 9000, .8), A('d4_inside'), 1.0)
for k in range(10): SFX.put(sparkle(93 + (k % 3) * 4, .3, 1.6), A('d5_gaze') + k * .15, .8, -.8 + .16 * k, .5, .3)
MUS.put(choir(76, 3.0, 'a', a=.6, r=1.0, voices=6), A('d5_gaze'), 1.0, 0, .9)
# freeze at 51.5: low-pass collapse & silence
duck_range(A('d7_freeze'), 52.0 + .0, .05, .35, .02)
SFX.put(whoosh(.5, 8000, 300, .9), A('d7_freeze') - .05, 1.0)
SFX.put(boom(2.0, .5), A('d7_freeze'), 1.0, 0, .6, .3)

# ---------------- 4. THE TURN (52 - 62 s)
SFX.put(wind(10, .22, 9, 400), 52.0, 1.0, 0, .0)
SFX.put(lp(noise(10), 500) * .035 * (.6 + .4 * np.sin(np.arange(int(10 * SR)) / SR * .5)), 52.0, 1.0)
MUS.put(pad([33, 45, 57], 10.0, a=2.0, r=2.0, bright=700), 52.0, .8, 0, .6)
MUS.put(pad([53, 60, 65, 69], 8.0, a=3.0, r=2.0, bright=1100, vib=.002), 54.0, .45, 0, .7)
ep = [(52.3, 69), (53.0, 72), (53.7, 76), (54.4, 74), (55.4, 72), (56.0, 69), (57.0, 71), (57.8, 76)]
for t_, m in ep: MUS.put(epiano(m, 3.4, .45), t_, .75, .0, .75, .3)
for k in range(14): SFX.put(sparkle(88 + [0, 4, 7, 12, 9, 5, 2][k % 7], .2, 2.0), 52.4 + k * .37, .7, -.8 + .12 * k, .6, .3)
MUS.put(choir(57, 4.5, 'u', a=1.2, r=1.2, voices=2, vib=.006), 54.0, .55, .1, .8)
MUS.put(heart(.9), 54.0, 1.0); MUS.put(heart(.9), 55.0, 1.0); MUS.put(heart(1.0), 56.0, 1.0)
# the Mind speaks (a trembling child-like glass voice)
MUS.put(choir(76, 2.4, 'o', a=.3, r=.8, voices=2, vib=.014, breath=.12, vow2='a', morph=(.5, 1.6)), A('e3_ask', .2), .85, .0, .9)
MUS.put(choir(81, 1.6, 'a', a=.15, r=1.0, voices=2, vib=.016, breath=.14), A('e3_ask', 1.5), .75, .0, .9)
MUS.put(pad([48, 55, 60, 64, 67], 6.0, a=2.5, r=1.6, bright=1800, vib=.002), 56.0, .7, 0, .7)
# jar opens 58.0
SFX.put(bell(2400, 1.4, .25, (1, 2.3, 4.0), (1, .4, .2)), A('e4_jar_open', .0), .7, .1, .6, .3)
SFX.put(lp(hp(noise(.3), 800), 3000) * np.exp(-tt(.3) / .06) * .5, A('e4_jar_open', .15), 1.0, .1, .2)
for k in range(28): SFX.put(sparkle(84 + [0, 4, 7, 12, 16, 19, 14][k % 7] + (k // 7) * 0, .22, 1.6), A('e4_jar_open', .3 + k * .06), 1.0, -.8 + .057 * k, .6, .3)
for k, m in enumerate((72, 76, 79, 84, 88, 91, 96)): MUS.put(pluck(m, 1.4) * .7, A('e4_jar_open', .5 + k * .16), .7, -.6 + .2 * k, .6, .3)
MUS.put(riser(2.0, 500, 8000, .25, 2.0), 58.0, 1.0, 0, .5, .3)
MUS.put(pad([48, 55, 64, 67, 72], 4.0, a=1.2, r=1.2, bright=2400, vib=.002), 58.0, .8, 0, .7)
# the naming: 'ho - ta - ru' sung (wordless) : o / a / u with a soft t
n0 = S['e5_name'] + .5
MUS.put(choir(72, .55, 'o', a=.08, r=.1, voices=3, vib=.004, breath=.06), n0, .95, -.1, .8)
SFX.put(bp(noise(.04), 2500, 6500) * np.exp(-tt(.04) / .01) * .5, n0 + .55, 1.0, 0, .3)
MUS.put(choir(76, .6, 'a', a=.06, r=.1, voices=3, vib=.004), n0 + .56, 1.0, 0, .8)
MUS.put(choir(79, 1.6, 'u', a=.08, r=1.0, voices=4, vib=.008, vow2='a', morph=(.4, 1.2)), n0 + 1.18, 1.0, .1, .9)
MUS.put(pad([48, 55, 60, 64, 67, 71], 3.0, a=.5, r=1.5, bright=2600, vib=.002), A('e5_name'), .9, 0, .7)
MUS.put(choir(60, 3.0, 'a', a=.8, r=1.2, voices=4), A('e5_name'), .6, 0, .8)
for k, m in enumerate((84, 88, 91, 96)): MUS.put(pluck(m, 1.2) * .6, A('e5_name', .1 + k * .12), .6, -.4 + .27 * k, .6, .3)
# collapse 62 -> 62.9 (implosion), silence, then Hotaru's first 'ping'
SFX.put(whoosh(.9, 9000, 200, 1.1), A('f1_collapse'), 1.0, 0, .3, .2)
SFX.put(riser(.9, 300, 8000, .7, 3.0), A('f1_collapse'), 1.0)
duck_range(A('f1_collapse', .85), A('f1_collapse', 1.15), .0, .02, .05)
SFX.put(bell(1568, 3.2, 1.1, (1, 2.0, 3.0, 4.07), (1, .45, .25, .12)) * .95, A('f1_collapse', .96), 1.0, 0, .8, .3)   # G6 ping
SFX.put(thud(.5, 55, 1.0), A('f1_collapse', .95), 1.0, 0, .3)
SFX.put(heart(.7), A('f2_hotaru', .5), 1.0); SFX.put(heart(.7), A('f2_hotaru', 1.1), 1.0)

# ---------------- 5. FINALE (62 - 72 s)  C - G - Am - F, major lift
FIN = {'C': [60, 64, 67, 71], 'G': [55, 59, 62, 67], 'Am': [57, 60, 64, 69], 'F': [53, 57, 60, 65]}
FB = {'C': 36, 'G': 31, 'Am': 33, 'F': 29}; FMOT = {'C': [76, 79, 84, 88], 'G': [74, 79, 83, 86], 'Am': [76, 81, 84, 88], 'F': [72, 77, 81, 84]}
for b in range(32, 37):
    ch = ['C', 'G', 'Am', 'F', 'C'][b - 32]; tb = bar_t(b); full = b >= 34
    MUS.put(pad(FIN[ch] + [FIN[ch][0] + 12], BAR + .4, a=.4, r=.9, bright=3000, vib=.002), tb, .9, 0, .6)
    MUS.put(pad([FB[ch] + 12], BAR, a=.05, r=.4, bright=450), tb, 1.3, 0)
    MUS.put(choir(FIN[ch][2] + 12 if b % 2 else FIN[ch][1] + 12, BAR + .5, 'a', a=.5, r=.8, voices=4), tb, .55 + .3 * full, 0, .8)
    for k in range(8): MUS.put(epiano(FMOT[ch][k % 4] + (12 if k > 3 else 0), 1.6, .8), tb + k * BEAT / 2, .55, -.3 + .6 * (k / 8), .55, .3)
    for k in range(16 if b >= 33 else 8): MUS.put(pluck(FIN[ch][k % 4] + 24, .6) * .5, tb + k * BAR / (16 if b >= 33 else 8), .55, -.5 + .06 * k, .4, .3)
    MUS.put(kick(1.0), tb, 1.0); MUS.put(kick(.9), tb + 2 * BEAT, 1.0)
    if b >= 33: MUS.put(kick(.8), tb + BEAT, 1.0); MUS.put(kick(.8), tb + 3 * BEAT, 1.0)
    MUS.put(taiko(1.1, 170, 58), tb, 1.0, 0, .2, .3); MUS.put(taiko(.8, 150, 55), tb + 2 * BEAT, 1.0, 0, .2, .3)
    if full:
        for k in range(8): MUS.put(taiko(.55, 160, 58), tb + k * BEAT / 2, 1.0, 0, .15, .3)
        MUS.put(snare(.9), tb + BEAT, 1.0, 0, .1, .3); MUS.put(snare(1.0), tb + 3 * BEAT, 1.0, 0, .1, .3)
        for k in range(8): MUS.put(hat(.6, o=(k % 2 == 1)), tb + k * BEAT / 2, .6, .3)
    MUS.put(hp(noise(.8), 5000) * np.exp(-tt(.8) / .35) * .3, tb, 1.0, 0, .3, .4)
SFX.put(wind(8, .18, 12, 500), 63.0, 1.0)
for k in range(8): SFX.put(sparkle(88 + [0, 4, 7, 12][k % 4], .2, 1.8), 64.0 + k * .55, .8, -.7 + .2 * k, .6, .3)
for t_ in (A('f3_walk_dawn'), A('f4_lights'), A('f5_cliff_dawn')): SFX.put(whoosh(.5, 400, 6000, .6), t_ - .08, 1.0)
for k in range(int(2.0 * 3)): SFX.put(step(.7), A('f3_walk_dawn') + k / 3.0, 1.0, .1 * (-1) ** k)
for k in range(14): SFX.put(bell(float(mtof(88 + 12 * (k % 2))), .5, .08, (1, 2.4, 4.1), (1, .5, .2)) * .5, A('f4_lights') + .1 + k * .13, .6, -.8 + .12 * k, .5, .3)   # town lights switching on: tiny taps
SFX.put(boom(2.6, .8), A('f6_card'), 1.0, 0, .6, .3); SFX.put(boom(3.0, 1.0), A('f6_card', .75), 1.0, 0, .6, .3)
SFX.put(riser(1.5, 300, 9000, .6, 2.0), 70.5, 1.0)
duck_range(71.78, 72.0, .0, .03, .003)   # tiny breath before the title

# ---------------- 6. TITLE (72 - 80 s)
t0 = S['g1_title']
SFX.put(boom(6.0, 1.3), t0, 1.0, 0, .8, .2); SFX.put(snare(1.0), t0, .9, 0, .3, .3); SFX.put(lp(hp(noise(1.5), 1200), 9000) * np.exp(-tt(1.5) / .5) * .9, t0, 1.0, 0, .3, .5)
for k in range(14): SFX.put(bell(float(mtof(72 + [0, 4, 7, 12, 16, 19, 24][k % 7])), 3.0, 1.4, (1, 2.01, 3.0, 4.2), (1, .5, .3, .2)) * .5, t0 + .02 + k * .06, .6, -.8 + .11 * k, .9, .3)
MUS.put(choir(60, 7.5, 'a', a=.1, r=2.5, voices=6), t0, 1.0, 0, .9); MUS.put(choir(67, 7.5, 'a', a=.1, r=2.5, voices=5), t0, .8, -.3, .9)
MUS.put(choir(72, 7.5, 'a', a=.15, r=2.5, voices=5), t0, .8, .3, .9); MUS.put(choir(76, 6.0, 'o', a=.6, r=2.5, voices=4), t0 + 1, .7, 0, .9)
MUS.put(pad([36, 48, 55, 60, 64, 67, 71], 7.5, a=.2, r=2.5, bright=3000, vib=.002), t0, 1.0, 0, .7)
MUS.put(pad([36, 48], 8.0, a=.1, r=2.5, bright=400), t0, 1.4, 0)
for k in range(8): MUS.put(taiko(.8 - .05 * k, 160, 58), t0 + k * BEAT, 1.0, 0, .2, .3)
MUS.put(kick(1.0), t0, 1.0); MUS.put(kick(.8), t0 + BEAT * 2, 1.0)
SFX.put(sparkle(100, .45, 3.0), A('g1_title', 1.2), 1.0, .3, .7, .3)
for k in range(5): SFX.put(sparkle(88 + [0, 7, 12, 16, 19][k], .3, 2.5), A('g1_title', 1.8 + k * .22), .9, -.6 + .3 * k, .6, .3)
SFX.put(bell(2093, 3.5, 1.4, (1, 2.0, 3.0), (1, .4, .2)) * .8, A('g1_title', 3.2), 1.0, 0, .8, .3)     # Hotaru lands as the dot of the I
# the question + final motif (E A C B, now resolved to major 6th)
for k, m in enumerate((76, 81, 84, 88)): MUS.put(epiano(m, 4.0, .7 + .1 * k), A('g2_ask', .6 + k * BEAT), .8, -.2 + .15 * k, .8, .3)
MUS.put(sparkle(100, .35, 4.0), A('g2_ask', 2.7), 1.0, 0, .9, .3)
SFX.put(heart(.7), A('g2_ask', 1.5), 1.0)
# loop button: soft hairline tone, fading
SFX.put(np.sin(2 * np.pi * 55 * tt(1.5)) * np.sin(np.pi * np.linspace(0, 1, int(1.5 * SR))) ** 2 * .6, A('g3_loop', .1), 1.0)
SFX.put(bell(float(mtof(105)), 1.2, .5, (1, 2.3), (1, .3)) * .4, A('g3_loop', .6), 1.0, 0, .8, .3)

# ------------------------------------------------------------------ mix
def mix():
    mL, mR = render(MUS, 1.0, .8); sL, sR = render(SFX, 1.0, .8)
    mL *= duck; mR *= duck
    L = mL * .85 + sL; R = mR * .85 + sR
    # gentle sub-bass highpass + master soft saturation
    # section loudness arc (dB): sparse opening -> build -> DROP -> hush -> warm finale -> title
    pts = [(0, 1.5), (1.8, 1.5), (2.3, -5.5), (8.6, -5.5), (9.4, -3.0), (17.5, -3.0), (18.4, -1.0), (35, 0.0), (43, 1.0), (44.0, 1.8), (51.0, 1.8), (51.8, -3.0), (52.4, -7.0), (61.4, -7.0), (62.0, -4.0), (62.95, -2.0), (64.0, .5), (71.8, .5), (72.0, 1.5), (76, 1.0), (80, -1.0)]
    ga = 10 ** (np.interp(np.arange(N) / SR, [p[0] for p in pts], [p[1] for p in pts]) / 20)
    L = L * ga; R = R * ga
    L = hp(L, 28, 2); R = hp(R, 28, 2)
    L = np.tanh(L * .8) / .8; R = np.tanh(R * .8) / .8
    return np.stack([L, R], 1)

def true_peak_db(x):
    up = np.stack([signal.resample_poly(x[:, c], 4, 1) for c in range(2)], 1); return 20 * np.log10(np.max(np.abs(up)) + 1e-12)
def limiter(x, ceil_db, look=int(.004 * SR), rel=int(.08 * SR)):
    ceil = 10 ** (ceil_db / 20); pk = np.max(np.abs(x), 1); g = np.minimum(1.0, ceil / np.maximum(pk, 1e-9))
    g = minimum_filter1d(g, look * 2 + 1); g = uniform_filter1d(g, look * 2 + 1)
    g = np.minimum(g, uniform_filter1d(g, rel)) if False else g
    # release smoothing: one-pole toward 1
    out = g.copy(); a = np.exp(-1 / (.12 * SR))
    for i in range(1, len(out)):
        o = out[i - 1] * a + (1 - a) * 1.0
        out[i] = min(g[i], o) if g[i] < o else o
    # the loop above is sequential; vectorised fallback below keeps it fast enough with numba-free numpy by chunking
    return x * out[:, None]
def write_wav(path, x):
    pcm = np.clip(x, -1, 1); pcm = np.round(pcm * 8388607).astype('<i4')
    b = pcm.reshape(-1).view(np.uint8).reshape(-1, 4)[:, :3].tobytes()
    with wave.open(path, 'wb') as w: w.setnchannels(2); w.setsampwidth(3); w.setframerate(SR); w.writeframes(b)
def measure(path):
    r = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-i', path, '-filter_complex', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]); tp = float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', r)[-1]); lra = float(re.findall(r'LRA:\s+([\d.]+) LU', r)[-1]); return I, tp, lra

if __name__ == '__main__':
    out = sys.argv[1]; target = float(sys.argv[sys.argv.index('--lufs') + 1]) if '--lufs' in sys.argv else -14.0
    tpmax = float(sys.argv[sys.argv.index('--tp') + 1]) if '--tp' in sys.argv else -1.2
    x = mix(); print('mixed', x.shape, 'raw peak', 20 * np.log10(np.abs(x).max()), 'dB')
    gain_db = -6.0
    for it in range(6):
        y = x * 10 ** (gain_db / 20)
        # soft-knee compression stage to keep hits from dominating, then true-peak limiter
        y = limiter(y, tpmax - .3)
        write_wav(out, y); I, tp, lra = measure(out); print(f'iter {it}: gain {gain_db:+.2f} dB -> {I:.2f} LUFS, TP {tp:.2f} dBTP, LRA {lra:.1f}')
        if abs(I - target) < .15 and tp <= tpmax: break
        gain_db += (target - I) * .95
    print('FINAL', I, tp)

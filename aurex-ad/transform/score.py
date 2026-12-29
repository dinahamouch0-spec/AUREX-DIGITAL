"""Original score for the transformation film. Synthesised, no samples. usage: score.py OUT.wav"""
import sys, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR = 48000; N = SR*15; rng = np.random.default_rng(7); T = np.arange(N)/SR
dry = np.zeros((2, N+SR*4)); wet = np.zeros_like(dry)
def filt(x, f, kind='low', o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x)
def add(x, t, g=1, pan=0, send=.3):
    i = int(max(0, t)*SR); l, r = np.cos((pan+1)*np.pi/4)*1.41, np.sin((pan+1)*np.pi/4)*1.41
    x = np.atleast_2d(x)
    for c, k in ((0, l), (1, r)):
        y = x[c % len(x)]*g*k; y = y[:dry.shape[1]-i]; dry[c, i:i+len(y)] += y; wet[c, i:i+len(y)] += y*send
def env(n, a, d, p=1): t = np.arange(n)/SR; return np.minimum(1, t/max(a, 1e-4))*np.exp(-np.maximum(0, t-a)/d)**p
def boom(t, g=1, f0=72, f1=34, d=.55):                       # felt more than heard
    n = int(SR*2.2); x = np.arange(n)/SR; f = f1+(f0-f1)*np.exp(-x/.06); s = np.sin(2*np.pi*np.cumsum(f)/SR)*env(n, .004, d)
    k = filt(rng.normal(0, 1, n), 900)*env(n, .001, .018)*.5; add(np.tanh(1.5*(s+k)), t, g, send=.22)
def tick(t, g=.1, pan=0):                                       # precise mechanical accent for type
    n = int(SR*.25); x = filt(filt(rng.normal(0, 1, n), 2600, 'high'), 9000)*env(n, .0008, .012); add(x, t, g, pan, .5)
def metal(t, base, g=.1, d=1.6, pan=0):                         # struck bar: inharmonic partials
    n = int(SR*4); x = np.arange(n)/SR; s = sum(a*np.sin(2*np.pi*base*r*x+p)*np.exp(-x/(d/(1+.55*i))) for i, (r, a, p) in enumerate(((1,1,0),(2.756,.5,1),(5.404,.28,2),(8.933,.12,.5))))
    add(s*np.minimum(1, x/.003), t, g, pan, 1.0)
def whoosh(t, dur=.8, g=.3, lo=180, hi=3200, pan=(-.6,.6)):     # peaks at t
    n = int(SR*dur*1.5); x = np.arange(n)/SR; pk = dur; e = np.where(x < pk, (x/pk)**3.2, np.exp(-(x-pk)/(dur*.13))); src = rng.normal(0, 1, (2, n)); y = np.zeros((2, n)); B = 14
    for i in range(B):
        f = lo*(hi/lo)**(i/(B-1)); c = np.log(f/lo)/np.log(hi/lo); w = np.exp(-((c-np.clip(e, 0, 1)*.8)/.22)**2)
        for ch in (0, 1): y[ch] += filt(src[ch], (f*.82, f*1.2), 'band')*w
    k = np.clip(x/(1.3*dur), 0, 1); p = pan[0]+(pan[1]-pan[0])*k; y[0] *= np.sqrt((1-p)/2)*1.4; y[1] *= np.sqrt((1+p)/2)*1.4
    add(y*e, t-pk, g, send=.35)
def pad(t0, t1, notes, g=.05, a=.8, r=.8, cut=900):
    n = int((t1-t0+r)*SR); x = np.arange(n)/SR; y = np.zeros((2, n))
    for m in notes:
        f = 440*2**((m-69)/12)
        for v in range(6):
            dt = f*2**(rng.uniform(-7, 7)/1200); ph = rng.uniform(0, 6.28); s = sum(np.sin(2*np.pi*dt*h*x+ph*h)/h**1.25 for h in range(1, 9)); q = rng.uniform(-.8, .8); y[0] += s*(1-q)/2; y[1] += s*(1+q)/2
    e = np.clip(x/a, 0, 1)*np.clip((t1-t0+r-x)/r, 0, 1); e = e*e*(3-2*e); add(np.stack([filt(c, cut) for c in y])*e, t0, g, send=.55)
F = lambda f: f/30
F = lambda f: f/30
def pluck(f, m, g, p=0, dur=.5):   # dry, plain, a little toy-like: the basic website
    n = int(SR*dur); x = np.arange(n)/SR; add((np.sin(2*np.pi*m*x)+.3*np.sin(4*np.pi*m*x))*env(n, .003, .11), F(f), g, p, .04)
for i, m in enumerate((293.7, 349.2, 440, 349.2, 293.7, 349.2, 440)):
    if i < 7: pluck(4+i*9, m, .085, .15*(-1)**i); tick(F(4+i*9), .035, .3)
boom(F(4), .22, 80, 50, .2); boom(F(40), .22, 80, 50, .2)
whoosh(F(86), 1.0, .42, 200, 6000); tick(F(87), .16)
# the lights go out: everything drops to one low note, then each light has its own glint
pad(F(88), F(160), (26, 38), .060, .5, .3, 260); boom(F(104), .85, 70, 30, .8); pad(F(112), F(160), (45, 53, 57), .026, 1.0, .3, 1400)
for f, m, g in ((104, 587.3, .034), (112, 880, .030), (122, 1174.7, .026), (134, 1396.9, .020)): metal(F(f), m, g, 1.6, (f-118)/20)
whoosh(F(160), .8, .30)
# the new site: full harmony and pulse
pad(F(160), F(222), (34, 46, 53, 58, 65), .040, .12, .3, 1500); pad(F(222), F(276), (31, 43, 50, 58, 62), .038, .12, .3, 1500); pad(F(276), F(340), (36, 48, 55, 60, 64), .038, .12, .3, 1500)
pad(F(340), F(384), (33, 45, 52), .048, .1, .2, 500); pad(F(384), F(428), (26, 38, 45, 54, 57, 62, 66), .042, .04, .8, 2300)
R = lambda f: 58.3 if f < 222 else 49 if f < 276 else 65.4
for i in range(40):
    f = 160+i*4.5
    if f >= 336: break
    n = int(SR*.24); x = np.arange(n)/SR; q = R(f)*(2 if i % 8 in (3, 6) else 1)
    if i % 4 != 2: add(filt(np.sign(np.sin(2*np.pi*q*x))*.35+np.sin(2*np.pi*q*x), 300+260*(i % 4 == 0))*env(n, .004, .075), F(f), .15*(1.2 if i % 4 == 0 else .7), .2*(-1)**i, .14)
    if i % 4 == 0: boom(F(f), .26, 88, 44, .16)
    if i % 4 == 2: tick(F(f), .07, .35*(-1)**(i//4))
boom(F(160), .65); boom(F(222), .5); whoosh(F(222), .4, .3); whoosh(F(276), .45, .4); boom(F(276), .65)
for f in (242, 264): tick(F(f), .26); metal(F(f), 1174.7, .010, .35)
tick(F(284), .1, -.2); tick(F(298), .12, .2); metal(F(298), 784, .026, 1.2)
boom(F(343), .7, 62, 33, .7); tick(F(347), .1, -.2); tick(F(351), .1, .2)
whoosh(F(383), .8, .5, 220, 4200); boom(F(384), 1.0, 80, 36.7, .9)
for i, m in enumerate((587.3, 740, 880, 1174.7, 1480)): metal(F(389+i*1.5), m, .020, 1.8, -.6+.3*i)
# --- room
n = int(SR*2.8); x = np.arange(n)/SR; ir = np.stack([filt(filt(rng.normal(0, 1, n), 5200), 180, 'high')*np.exp(-x/.62)*np.minimum(1, x/.012) for _ in 'lr']); ir /= np.sqrt((ir**2).sum(1, keepdims=True))
mixd = dry+np.stack([fftconvolve(wet[c], ir[c])[:dry.shape[1]] for c in (0, 1)])*.55
mixd = filt(mixd, 24, 'high')[:, :N]; mixd = np.tanh(mixd/np.abs(mixd).max()*1.15); mixd *= np.clip((15-T)/.6, 0, 1)**1.5*np.clip(T/.004, 0, 1); mixd *= .84/np.abs(mixd).max()
wavfile.write(sys.argv[1], SR, (mixd.T*32767).astype('int16'))

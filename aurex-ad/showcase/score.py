"""Original score for the showcase film, 100 bpm, cut to picture. Synthesised, no samples. usage: score.py OUT.wav"""
import sys, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR = 48000; N = SR*20; rng = np.random.default_rng(7); T = np.arange(N)/SR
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
# harmony moves with each website, and opens to D major on the logo
pad(0, F(78), (26, 38, 45, 57), .042, .6, .3, 520)
pad(F(78), F(222), (34, 46, 53, 58, 65), .036, .12, .3, 1200)
pad(F(222), F(348), (31, 43, 50, 58, 62), .036, .12, .3, 900)
pad(F(348), F(438), (36, 48, 55, 60, 64), .036, .12, .3, 1300)
pad(F(438), F(470), (33, 45, 52, 57, 64), .038, .12, .5, 1300); pad(F(470), F(536), (33, 45), .050, .1, .2, 420)
pad(F(536), F(580), (26, 38, 45, 54, 57, 62, 66), .040, .04, .9, 2200)
# pulse
ROOT = lambda f: 73.4 if f < 78 else 58.3 if f < 222 else 49 if f < 348 else 65.4 if f < 438 else 55
for i in range(4*30):
    f = 6+i*4.5
    if f < 78 or f >= 468: continue
    n = int(SR*.24); x = np.arange(n)/SR; q = ROOT(f)*(2 if i % 8 in (3, 6) else 1)
    if i % 4 != 2: add(filt(np.sign(np.sin(2*np.pi*q*x))*.35+np.sin(2*np.pi*q*x), 300+260*(i % 4 == 0))*env(n, .004, .075), F(f), .15*(1.2 if i % 4 == 0 else .7), .2*(-1)**i, .14)
    if i % 4 == 0: boom(F(f), .26, 88, 44, .16)
    if i % 4 == 2: tick(F(f), .075, .35*(-1)**(i//4))
    if i % 2: tick(F(f), .022, -.4)
boom(.04, .5); metal(.1, 293.7, .04); tick(F(3), .1, -.3); tick(F(13), .12, .2); tick(F(23), .1); 
for f, m in ((33, 440), (39, 523.3), (45, 659.3)): metal(F(f), m, .034, 1.0, (f-39)/14)      # screens wake
whoosh(F(77), .8, .5); boom(F(78), .7)
for f in (150, 294): whoosh(F(f), .35, .22); boom(F(f), .45)
for f in (222, 348, 438): whoosh(F(f), .45, .42); boom(F(f), .65)
for f in (176, 199, 243, 271, 395, 406, 417): tick(F(f), .26); metal(F(f), 1174.7, .010, .35)   # every real click in the picture
for f, m in ((468, 659.3), (472, 523.3), (476, 440)): metal(F(f), m/2, .035, 1.2); tick(F(f), .14)
boom(F(478), .7, 62, 33, .7); tick(F(483), .12, -.2); tick(F(488), .12, .2)
whoosh(F(535), .8, .5, 220, 4200); boom(F(536), 1.0, 80, 36.7, .9)
for i, m in enumerate((587.3, 740, 880, 1174.7, 1480)): metal(F(541+i*1.5), m, .020, 1.8, -.6+.3*i)
# --- room
n = int(SR*2.8); x = np.arange(n)/SR; ir = np.stack([filt(filt(rng.normal(0, 1, n), 5200), 180, 'high')*np.exp(-x/.62)*np.minimum(1, x/.012) for _ in 'lr']); ir /= np.sqrt((ir**2).sum(1, keepdims=True))
mixd = dry+np.stack([fftconvolve(wet[c], ir[c])[:dry.shape[1]] for c in (0, 1)])*.55
mixd = filt(mixd, 24, 'high')[:, :N]; mixd = np.tanh(mixd/np.abs(mixd).max()*1.15); mixd *= np.clip((20-T)/.6, 0, 1)**1.5*np.clip(T/.004, 0, 1); mixd *= .84/np.abs(mixd).max()
wavfile.write(sys.argv[1], SR, (mixd.T*32767).astype('int16'))

"""Original score and sound design, synthesised from scratch. No samples, nothing to license. usage: score.py OUT.wav"""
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
# --- harmony: D minor, held back until the logo opens it to major
pad(0, 3.0, (26, 38, 45), .050, .5, .4, 420); pad(3.0, 6.0, (26, 38, 45, 53), .044, .25, .4, 700)
pad(6.0, 7.33, (34, 46, 53, 62), .036, .1, .25, 1100); pad(7.33, 8.66, (31, 43, 50, 58), .036, .1, .25, 1100); pad(8.66, 9.95, (36, 48, 55, 64), .038, .1, .25, 1300)
pad(10.0, 12.85, (33, 45, 52, 57), .044, .1, .3, 800); pad(13.0, 14.3, (26, 38, 45, 54, 57, 62, 66), .040, .05, .9, 2000)
# --- pulse: a quiet engine at 90 bpm that carries 3s to 13s
for i in range(60):
    t = 3+i*(1/6)
    if t < 12.7 and not 5.7 < t < 6 and not 9.75 < t < 10:
        n = int(SR*.22); x = np.arange(n)/SR; f = {0:73.4,1:73.4,2:87.3,3:73.4}[(i//4) % 4]*(1 if t < 10 else .749)
        add(filt(np.sign(np.sin(2*np.pi*f*x))*.4+np.sin(2*np.pi*f*x), 260+240*(i % 4 == 0)+30*max(0, t-6))*env(n, .004, .06), t, .10*(1.25 if i % 4 == 0 else .75), .25*(-1)**i, .15)
        if t >= 6 and i % 2: tick(t, .035, .5*(-1)**(i//2))
# --- picture-locked events
boom(.08, .55); metal(.10, 293.7, .045); tick(.12, .10, -.4); tick(.57, .12, .2); boom(1.10, .42); metal(1.12, 220, .05); tick(1.10, .12)
whoosh(2.86, 1.0, .55); boom(3.0, .85); metal(3.02, 146.8, .06, 2.4, -.3)
whoosh(3.95, .7, .22, pan=(.5,-.5)); boom(4.32, .5); metal(4.34, 440, .03, 1.2, .3)
whoosh(5.98, .75, .50); boom(6.03, .7)
for t in (7.33, 8.66): whoosh(t, .42, .42); boom(t+.05, .55); metal(t+.06, {7.33:392, 8.66:523.3}[t], .028)
whoosh(9.98, .5, .5); boom(10.10, .85); tick(10.30, .14, .3); boom(11.42, .85, 66); tick(11.62, .14, -.3); metal(11.44, 220, .045)
whoosh(12.88, .95, .55, 220, 4200); boom(13.0, 1.0, 80, 36.7, .9)
for i, f in enumerate((587.3, 740, 880, 1174.7, 1480)): metal(13.24+i*.05, f, .020, 1.8, -.6+.3*i)
tick(13.64, .09, -.2); tick(13.74, .09, .2)
# --- room
n = int(SR*2.8); x = np.arange(n)/SR; ir = np.stack([filt(filt(rng.normal(0, 1, n), 5200), 180, 'high')*np.exp(-x/.62)*np.minimum(1, x/.012) for _ in 'lr']); ir /= np.sqrt((ir**2).sum(1, keepdims=True))
mixd = dry+np.stack([fftconvolve(wet[c], ir[c])[:dry.shape[1]] for c in (0, 1)])*.55
mixd = filt(mixd, 24, 'high')[:, :N]; mixd = np.tanh(mixd/np.abs(mixd).max()*1.15); mixd *= np.clip((15-T)/.55, 0, 1)**1.5*np.clip(T/.004, 0, 1); mixd *= .84/np.abs(mixd).max()
wavfile.write(sys.argv[1], SR, (mixd.T*32767).astype('int16'))

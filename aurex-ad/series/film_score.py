"""Scores for the editorial films, cut to each edit. usage: film_score.py FILM OUT.wav"""
import sys, os; KIND = sys.argv.pop(1); src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'transform', 'score.py')).read()
exec(src[src.index('import sys'):src.index('F = lambda')]); F = lambda f: f/30
# key, chord per section, section starts, hits (frame, strength), sparkle on every fix, steps per beat grid
KEY, CH, CUT, FIX, GRID = dict(signs=(0, ((36,48,51,55),(32,44,51,56,60),(34,46,53,58,62),(29,41,48,53,56),(31,43,50)), (0,76,180,276,344,384), (134,236,326), 4.5),
    macro=(-3, ((36,48,55,59,64),(33,45,52,55,60),(41,53,57,60,64),(43,55,59,62),(41,48,53,57)), (0,84,168,246,336,384), (268,300), 9), lux=(2, ((36,48,55),(41,53,57,60,64),(33,45,52,55,60),(38,50,53,57,60),(43,55,59,62),(36,43,48)), (0,70,140,210,280,346,384), (98,164,234,322), 4.5),
    test=(-2, ((36,48,51,55),(32,44,51,56),(41,53,56,60),(34,46,53,58,62),(36,48,52,55,60)), (0,96,152,246,308,384), (32,62,92,238,250), 4.5), corvane=(-5, ((36,48,55,58,62),(32,44,51,55,60),(41,48,53,56,60),(34,46,53,57),(36,43,48,55)), (0,82,164,250,340,384), (170,196,222), 9),
    talk=(1, ((36,48,51,55),(36,48,49,55),(34,46,53,56),(32,44,51,56),(41,53,57,60,64),(36,48,52,55,60)), (0,64,128,200,256,340,384), (138,200,304), 9), lowfire=(5, ((36,48,55,59,64),(33,45,52,55,60),(41,53,57,60,64),(43,55,59,62)), (0,104,214,342,384), (262,290,314), 4.5),
    night=(-4, ((36,48,51,55),(32,44,51,55),(41,53,56,60),(43,55,59,62,64),(36,48,52,55,60)), (0,62,126,242,334,384), (182,260,273,286), 9), font=(3, ((36,48,55,59),(33,45,52,57,60),(41,53,57,60),(36,48,55,60),(38,50,53,57,60),(43,55,59,62)), (0,72,126,180,234,288,384), (293,298,303), 4.5),
    build=(0, ((36,48,55),(33,45,52,57),(41,53,57,60),(38,50,53,57,60),(43,55,59,62),(41,53,57,60,64),(36,48,52,55,60)), (0,62,112,166,220,274,336,384), (112,117,122,127,172), 4.5))[KIND]
SOFT, BRIGHT = KIND in ('macro', 'corvane', 'talk', 'night'), KIND in ('lux', 'lowfire', 'font', 'build') # pulse without drums; melody on top
hz = lambda n: 440*2**((n+KEY-69)/12); sec = lambda f: max(i for i, c in enumerate(CUT) if f >= c)
def pluck(f, m, g, p=0): n = int(SR*.9); x = np.arange(n)/SR; add((np.sin(2*np.pi*m*x)+.35*np.sin(4*np.pi*m*x)*np.exp(-x/.08))*env(n, .003, .19), F(f), g, p, .6)
for i, c in enumerate(CH): pad(F(CUT[i]), F(CUT[i+1]), tuple(n+KEY for n in c), .040, .15 if i else .5, .35, (700 if i in (0, len(CH)-1) else 1500) if not SOFT else 1100)
for i, c in enumerate(CUT[1:-1]): whoosh(F(c), .5, .34); boom(F(c), .6)
i = 0
while i*GRID < CUT[-2]:
    f = 4+i*GRID; c = CH[min(sec(f), len(CH)-1)]
    if SOFT: pluck(f, hz(c[1+(i*2) % (len(c)-1)]+12), .050, .45*(-1)**i); (i % 4 == 0) and boom(F(f), .20, 70, 42, .2)
    else:
        q = hz(c[0])*(2 if i % 8 in (3, 6) else 1); n = int(SR*.24); x = np.arange(n)/SR
        if i % 4 != 2 and f > 40: add(filt(np.sign(np.sin(2*np.pi*q*x))*.35+np.sin(2*np.pi*q*x), 300+260*(i % 4 == 0))*env(n, .004, .075), F(f), .16, .2*(-1)**i, .14)
        if i % 4 == 0: boom(F(f), .26, 88, 44, .16)
        if i % 4 == 2: tick(F(f), .08, .35*(-1)**(i//4))
        if BRIGHT and f > CUT[1] and i % 2 == 0: pluck(f, hz(c[1+(i//2) % (len(c)-1)]+12), .022*(1+sec(f)*.35), .4*(-1)**(i//2))
    i += 1
for a in (3, 8, 13): tick(F(a), .12, .2*(-1)**a)
for f in FIX: tick(F(f), .22); metal(F(f), hz(84), .026, 1.1); metal(F(f+3), hz(91), .018, 1.3, .3)
whoosh(F(383), .8, .5, 220, 4200); boom(F(384), 1.0, 80, 36.7, .9); pad(F(384), F(428), tuple(n+KEY for n in (24,36,43,52,55,60,64)), .042, .04, .8, 2300)
for i, m in enumerate((72, 76, 79, 84, 88)): metal(F(389+i*1.5), hz(m), .020, 1.8, -.6+.3*i)
if KIND == 'font': [tick(F(7.2*j), .2, .3*(-1)**j) for j in range(10)]
exec(src[src.index('# --- room'):])

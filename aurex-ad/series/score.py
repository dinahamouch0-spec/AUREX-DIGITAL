"""Scores for the transformation series: same instruments, a different key, motif and groove for each brand. usage: score.py ring|cup|house|serum OUT.wav"""
import sys, os; KIND = sys.argv.pop(1); src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'transform', 'score.py')).read()
exec(src[src.index('import sys'):src.index('F = lambda')]); F = lambda f: f/30
KEY, MOTIF, STEP, GROOVE = dict(ring=(3, (7,3,0,7,12,7,3), 9, (0,3,6)), cup=(-2, (0,4,7,9,7,4,7), 9, (0,2,3,6)), house=(5, (0,7,3,7,0,7,3), 9, (0,6)), serum=(-4, (12,7,4,7,12,16,12), 9, (0,3,4,6)))[KIND]
hz = lambda n: 261.63*2**((n+KEY)/12); P_ = lambda a, b, notes, *k: pad(F(a), F(b), tuple(n+KEY for n in notes), *k); maj = KIND in ('cup', 'serum')
def pluck(f, m, g, p=0, dur=.5): n = int(SR*dur); x = np.arange(n)/SR; add((np.sin(2*np.pi*m*x)+.3*np.sin(4*np.pi*m*x))*env(n, .003, .11), F(f), g, p, .04)
for i, m in enumerate(MOTIF): pluck(4+i*STEP, hz(m), .085, .15*(-1)**i); tick(F(4+i*STEP), .035, .3)
boom(F(4), .22, 80, 50, .2); boom(F(40), .22, 80, 50, .2); whoosh(F(86), 1.0, .42, 200, 6000); tick(F(87), .16)
if maj: P_(88, 160, (36,48,55), .046, .6, .3, 700); boom(F(104), .6, 70, 34, .7); P_(108, 160, (60,64,67), .026, 1.0, .3, 1900)
else: P_(88, 160, (24,36), .060, .5, .3, 260); boom(F(104), .85, 70, 30, .8); P_(112, 160, (43,51,55), .026, 1.0, .3, 1400)
for i, f in enumerate((104, 112, 122, 134, 146)): metal(F(f), hz((12,19,24,27+maj,31)[i]), .034-.004*i, 1.6, (f-124)/24)
whoosh(F(160), .8, .30); CH = ((41,53,57,60,64),(43,55,59,62,65),(36,48,55,60,64)) if maj else ((32,44,51,56,63),(34,46,53,58,62),(36,48,51,55,63)); W = (160,222,276,340)
for i in range(3): P_(W[i], W[i+1], CH[i], .038, .12, .3, 1500)
P_(340, 384, (31,43,50), .048, .1, .2, 500); P_(384, 428, (24,36,43,52,55,60,64), .042, .04, .8, 2300)
for i in range(40):
    f = 160+i*4.5
    if f >= 336: break
    q = 440*2**((CH[sum(f >= w for w in W[1:3])][0]+KEY-69)/12)*(2 if i % 8 in (3, 6) else 1); n = int(SR*.24); x = np.arange(n)/SR
    if i % 8 in GROOVE or i % 4 == 0: add(filt(np.sign(np.sin(2*np.pi*q*x))*.35+np.sin(2*np.pi*q*x), 300+260*(i % 4 == 0))*env(n, .004, .075), F(f), .17, .2*(-1)**i, .14)
    if i % (8 if KIND == 'house' else 4) == 0: boom(F(f), .26, 88, 44, .16)
    if i % 4 == 2: tick(F(f), .07, .35*(-1)**(i//4))
    if KIND == 'cup' and i % 2: tick(F(f), .025, -.4)
    if maj and i % 3 == 0: pluck(f, hz(CH[sum(f >= w for w in W[1:3])][2+i//3 % 3]-60+12), .030, .4*(-1)**i)
boom(F(160), .65); boom(F(222), .5); whoosh(F(222), .4, .3); whoosh(F(276), .45, .4); boom(F(276), .65)
for f in (242, 264): tick(F(f), .26); metal(F(f), hz(24), .010, .35)
tick(F(284), .1, -.2); tick(F(298), .12, .2); metal(F(298), hz(19), .026, 1.2); boom(F(343), .7, 62, 33, .7); tick(F(347), .1, .2)
whoosh(F(383), .8, .5, 220, 4200); boom(F(384), 1.0, 80, 36.7, .9)
for i, m in enumerate((12, 16, 19, 24, 28)): metal(F(389+i*1.5), hz(m), .020, 1.8, -.6+.3*i)
exec(src[src.index('# --- room'):])

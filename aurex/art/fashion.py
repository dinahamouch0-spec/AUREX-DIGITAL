"""SERAC concept (fashion): a column gown worn by no one, and a structured bag.
usage: fashion.py OUT (gown|wide|bag|detail) WIDTH SPP"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
import random
out, shot, W, spp = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
H = {'gown': int(W*1.25), 'bag': int(W*1.25), 'detail': int(W*1.25), 'wide': int(W*9/16)}[shot]
s = reset(W, H, spp, threads=int(os.environ.get('T', 0)), world=(.72,.78,.82), ws=.35, look='AgX - Base Contrast')
wall = mat('wall', (.56,.61,.63), .85, bump=(2,.04)); ice = mat('ice', (.42,.49,.52), .55, bump=(3,.12))
silk = mat('silk', (.86,.83,.77), .36, sheen=.35, bump=(60,.02,(1,1,.15)))
leather = mat('leather', (.018,.017,.018), .34, bump=(90,.10)); metal = mat('m', (.8,.8,.8), .18, 1)
# seamless cyclorama
pr = [(-12,0)] + [(4,0)] + [(4+2*math.sin(a), 2-2*math.cos(a)) for a in [i*math.pi/2/16 for i in range(1,17)]] + [(6,14)]
v = [(x,y,z) for y,z in pr for x in (-20,20)]
obj('cyc', v, [(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(pr)-1)], wall, smooth=True)
def gown(loc, m, rot=0):
    ks = [(0,.46,.50),(.05,.37,.39),(.16,.315,.31),(.45,.265,.245),(.80,.235,.205),(1.00,.225,.185),(1.18,.20,.155),(1.30,.165,.125),(1.42,.185,.14),(1.55,.215,.165),(1.64,.205,.155),(1.72,.185,.12),(1.80,.165,.085)]
    n, nz = 720, 260; vs = []
    def prof(z):
        for i in range(len(ks)-1):
            a, b = ks[i], ks[i+1]
            if z <= b[0]:
                t = (z-a[0])/(b[0]-a[0]); t = t*t*(3-2*t); return a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t
        return ks[-1][1:]
    for iz in range(nz+1):
        z = 1.80*iz/nz; rx, ry = prof(z)
        fold = max(0, (1.32-z)/1.32)**.75; up = max(0, (z-1.30)/.5)
        for j in range(n):
            t = 2*math.pi*j/n; tw = t + .9*(1.3-z)*.6 + .06*math.sin(z*5+t*2)
            f = .5*math.sin(tw*23)+.36*math.sin(tw*41+1.3+z*.8)+.26*math.sin(tw*13+2.1)
            f = math.copysign(abs(f)**.8, f)
            r = 1 + .115*fold*f + .018*up*math.sin(t*40+z*30)
            zz = z
            if z > 1.62: zz = z - .075*max(0,(z-1.62)/.18)*(1-abs(math.cos(t))**1.2)   # neckline dips front/back
            if z < .1: zz = z + .014*math.sin(tw*6)*(1-z/.1)
            vs.append((rx*r*math.cos(t), ry*r*math.sin(t), zz))
    fs = [(i*n+j, i*n+(j+1)%n, (i+1)*n+(j+1)%n, (i+1)*n+j) for i in range(nz) for j in range(n)]
    o = obj('gown', vs, fs, m, smooth=True); o.location = loc; o.rotation_euler[2] = rot
    sol = o.modifiers.new('t','SOLIDIFY'); sol.thickness = .006
    return o
def bag(loc, k=1.0, rot=0):
    w, d, h = .34*k, .13*k, .24*k
    vs = [(sx*w*(1 if z==0 else .80)/2, sy*d*(1 if z==0 else .42)/2, z*h) for z in (0,1) for sx,sy in ((-1,-1),(1,-1),(1,1),(-1,1))]
    parts = [obj('bag', vs, [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)], leather, bevel=.012*k, seg=6)]
    # flap edge, clasp and single arched handle
    parts.append(box('flap', (0,-d*.36,h*.72), (w*.875,.006*k,h*.5), leather, bevel=.003*k)); parts[-1].rotation_euler[0] = 0
    parts.append(box('clasp', (0,-d*.40,h*.50), (.052*k,.010*k,.012*k), metal, bevel=.002*k))
    c = bpy.data.curves.new('h','CURVE'); c.dimensions = '3D'; c.bevel_depth = .0085*k; c.bevel_resolution = 8
    sp = c.splines.new('POLY'); P = [(-.105*k*math.cos(a), 0, h*.99+.155*k*math.sin(a)) for a in [i*math.pi/48 for i in range(49)]]
    sp.points.add(len(P)-1)
    for p, q in zip(sp.points, P): p.co = (*q, 1)
    ho = bpy.data.objects.new('h', c); c.materials.append(leather); bpy.context.collection.objects.link(ho); parts.append(ho)
    for sx in (-1,1): parts.append(lathe('ring', [(.0001,0),(.0125*k,0),(.0125*k,.018*k),(.0001,.018*k)], metal, (sx*.105*k,0,h*.985), 40))
    e = bpy.data.objects.new('e', None); bpy.context.collection.objects.link(e)
    for p in parts: p.parent = e
    e.location = loc; e.rotation_euler[2] = rot
random.seed(4)
def block(c, d, rot=0):
    b = box('ice', (0,0,0), d, ice, bevel=.006); b.location = c; b.rotation_euler[2] = rot
if shot in ('gown','wide','detail'):
    gown((0,0,.30), silk, .3)
    block((0,0,.15), (1.35,1.25,.30)); 
    if shot != 'gown': block((1.25,.5,.62), (.62,.62,1.24), .2); bag((1.25,.42,1.24), 1.25, .35)
    if shot == 'wide': block((-2.1,1.6,1.5), (.9,.9,3.0), -.2)
    area('sun', (-5,-3.4,5.2), (0,0,1.1), (.7,.7), 900, (1,.96,.90)); area('fill', (5,-4,3), (0,0,1), (4,4), 60, (.8,.9,1))
    if shot == 'gown': camera((.1,-6,1.25), (0,0,1.18), 66)
    if shot == 'wide': camera((-.5,-6.2,1.25), (-.5,0,1.25), 46, shift=(0,.02))
    if shot == 'detail': camera((-.5,-2.6,1.2), (.05,0,1.0), 85, fstop=2.8, focus=(0,-.3,1))
else:
    block((0,0,.35), (.75,.6,.70)); block((.42,.35,.5), (.5,.4,1.35), .1); bag((-.04,-.03,.70), 1.25, .32)
    area('sun', (-3.2,-2.6,3.0), (0,0,.8), (.35,.35), 330, (1,.96,.9)); area('fill', (3,-3,2), (0,0,.8), (3,3), 34, (.8,.9,1))
    camera((.1,-2.9,1.12), (.02,0,.86), 72)
render(f'{out}-{shot}.png')

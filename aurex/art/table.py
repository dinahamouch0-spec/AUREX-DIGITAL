"""LOWFIRE concept (restaurant): a set table in hard evening sun.
usage: table.py OUT (wide|tall|plate) WIDTH SPP"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
import random
out, shot, W, spp = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
H = {'wide': int(W*9/16), 'tall': int(W*1.4), 'plate': int(W*1.0)}[shot]
s = reset(W, H, spp, threads=int(os.environ.get('T', 0)), world=(.9,.55,.42), ws=.26, look='AgX - Medium High Contrast')
s.cycles.caustics_refractive = True; s.cycles.max_bounces = 12
cloth = mat('cloth', (.62,.085,.025), .8, sheen=.2, bump=(220,.12)); cer = mat('cer', (.80,.76,.69), .3, bump=(9,.05), rvar=(6,.22,.42))
dark = mat('dark', (.035,.022,.018), .32, bump=(12,.12)); steel = mat('st', (.78,.74,.68), .16, 1)
glass = mat('glass', (1,1,1), 0, trans=1, ior=1.45); wine = mat('wine', (.95,.42,.10), 0, trans=1, ior=1.33)
fruit = mat('fruit', (.80,.20,.015), .3, coat=.3, bump=(40,.05)); leaf = mat('leaf', (.05,.09,.025), .45, bump=(20,.2))
scal = mat('scal', (.82,.62,.40), .42, bump=(26,.35)); sear = mat('sear', (.20,.07,.02), .4, coat=.4, bump=(30,.8)); oil = mat('oil', (.16,.24,.02), .05, coat=1); sauce = mat('sauce', (.72,.16,.02), .12, coat=1)
# cloth with soft creases
n=220; v=[]
for i in range(n):
    for j in range(n):
        x=(i/(n-1)-.5)*3.4; y=(j/(n-1)-.5)*3.4
        z=.006*math.exp(-((x*.8+y*.6-.35)/.02)**2)+.006*math.exp(-((x*.6-y*.8+.62)/.02)**2)+.004*math.sin(x*3+y*2)*.5
        v.append((x,y,z-.008))
obj('cloth', v, [(i*n+j,(i+1)*n+j,(i+1)*n+j+1,i*n+j+1) for i in range(n-1) for j in range(n-1)], cloth, smooth=True)
def plate(loc, r, m, rim=.022):
    lathe('plate', [(.0001,.004),(r*.55,.004),(r*.62,.006),(r*.97,rim),(r,rim+.002),(r*1.0,rim+.005),(r*.965,rim+.007),(r*.66,.013),(r*.58,.011),(.0001,.011)], m, loc)
def bowl(loc, r, h, m):
    p=[(.0001,.0),(r*.4,0),(r*.42,.006)]+[(r*(.42+.58*math.sin(a)),.006+h*(1-math.cos(a))) for a in [i*math.pi/2/14 for i in range(1,15)]]
    q=[(x*.95 if i<len(p)-1 else x*.97, z+.005) for i,(x,z) in enumerate(p[2:])][::-1]
    lathe('bowl', p+q+[(.0001,.011)], m, loc)
def wineglass(loc, k=1, fill=.5):
    b=[(.0001,.092)]+[(.041*math.sin(a)**.8,.092+.052*(1-math.cos(a))) for a in [i*math.pi/2/14 for i in range(1,15)]]+[(.0405,.165),(.0395,.175),(.038,.185),(.036,.199),(.0345,.209),(.0342,.2108),(.034,.212)]
    outer=[(.0001,0),(.036,0),(.036,.0015),(.008,.005),(.0035,.012),(.003,.05),(.0035,.085)]+[(x+.0008,z-.0012) for x,z in b[1:]]
    inner=b[::-1]; pts=[(x*k,z*k) for x,z in outer+inner]; lathe('g', pts, glass, loc)
    w=[(x*.995,z+.0004) for x,z in b if z<=.092+.075*fill]; top=w[-1][1]; lathe('w', [(x*k,z*k) for x,z in w+[(.0001,top)]], wine, loc)
def ball(loc, r, m, sq=.82):
    p=[(max(.0001,r*math.sin(a)*(1+.04*math.cos(a))), r*sq*(1-math.cos(a)) - (.18*r*math.exp(-((a-math.pi)/.35)**2))) for a in [i*math.pi/40 for i in range(41)]]
    return lathe('b', p, m, loc)
def lf(loc, l, w, rot, tilt=.3):
    vs=[]; k=12
    for i in range(k+1):
        t=i/k; ww=w*math.sin(math.pi*t**.8)*(1-t*.2)
        for sx in (-1,0,1): vs.append((t*l, sx*ww, .02*l*math.sin(t*3)+.25*ww*abs(sx)))
    o=obj('leaf', vs, [(i*3+j,(i+1)*3+j,(i+1)*3+j+1,i*3+j+1) for i in range(k) for j in range(2)], leaf, smooth=True, sub=2); o.location=loc; o.rotation_euler=(0,-tilt,rot)
def knife(loc, rot):
    parts=[box('hd',(0,-.055,.004),(.014,.105,.007),steel,bevel=.003)]
    parts.append(obj('bl',[(-.007,0,.003),(.007,0,.003),(.0095,.09,.003),(.002,.125,.003),(-.007,.118,.003)]+[(-.007,0,.005),(.007,0,.005),(.0095,.09,.0035),(.002,.125,.0035),(-.007,.118,.005)],[(4,3,2,1,0),(5,6,7,8,9)]+[(i,(i+1)%5,5+(i+1)%5,5+i) for i in range(5)],steel))
    for p in parts: p.location=loc; p.rotation_euler[2]=rot
def scallop(loc, r):
    lathe('s', [(.0001,0),(r*.93,0),(r,.004),(r*1.01,.012),(r*.97,.017)], scal, loc, 40); lathe('t', [(r*.97,.017),(r*.86,.0205),(.0001,.0215)], sear, loc, 40)
def blob(loc, r, m, sx=1):
    p=[(max(.0001,r*math.sin(a)), r*.24*math.cos(a)) for a in [i*math.pi/2/10 for i in range(11)]]; o=lathe('o', p, m, (0,0,0), 32); o.location=loc; o.scale[0]=sx
random.seed(7)
def dish(c, r):
    x,y=c; plate((x,y,0), r, cer); blob((x-.012,y+.004,.0112), .062, sauce, 1.15)
    for dx,dy,q in ((-.035,.018,.021),(.018,.030,.0195),(.008,-.026,.022)): scallop((x+dx,y+dy,.0135), q)
    for i in range(16):
        a=random.random()*6.28; d=.05+random.random()*.035; blob((x+d*math.cos(a),y+d*math.sin(a),.0112), .0022+random.random()*.0035, oil)
    for i,(dx,dy) in enumerate(((-.03,.02),(.02,.03),(.01,-.02),(-.005,.01),(-.05,-.01))): lf((x+dx,y+dy,.034 if i<4 else .016), .030, .0075, i*1.7, .2)
dish((0,0), .15)
bowl((.30,.17,0), .075, .045, dark); 
for i in range(5): ball((.30+.03*math.cos(i*1.26),.17+.03*math.sin(i*1.26),.018), .017, fruit, .95)
wineglass((-.03,.37,0), 1.05, .55); wineglass((.12,.30,0), 1.05, .35)
ball((-.33,.03,0), .042, fruit); lf((-.33,.03,.064), .055, .016, .6, .1); lf((-.33,.03,.064), .05, .015, 2.6, .1); lf((-.33,.03,.064), .045, .014, 4.4, .1)
ball((-.395,.115,0), .038, fruit); lf((-.395,.115,.058), .05, .015, 1.5, .1); lf((-.395,.115,.058), .05, .015, 3.9, .1)
knife((.195,-.01,0), 0.06); plate((-.43,-.17,0), .085, dark, .014); plate((.47,-.08,0), .10, cer)
ball((.47,-.08,.012), .036, fruit); lf((.47,-.08,.066), .05, .015, 5.4, .1); lf((.47,-.08,.066), .046, .014, 2.2, .1)
area('sun', (-1.9,1.5,1.25), (0,0,0), (.11,.11), 105, (1,.82,.62)); area('fill', (1,-2,2), (0,0,0), (2,2), 5, (1,.75,.62))
if shot=='wide': camera((.02,-.80,.62), (.02,.065,.03), 42, fstop=5.6, focus=(0,-.02,.03))
if shot=='tall': camera((.0,-.42,1.05), (.0,.05,0), 45, fstop=8)
if shot=='plate': camera((.0,-.05,.80), (.0,.0,0), 62)
render(f'{out}-{shot}.png')

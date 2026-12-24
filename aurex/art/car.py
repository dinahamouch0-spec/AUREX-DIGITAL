"""CORVANE concept (automotive): an original fastback under a showroom light grid.
usage: car.py OUT (rear|side|front|detail) WIDTH SPP"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
out, shot, W, spp = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
H = {'rear': int(W*9/16), 'side': int(W*.42), 'front': int(W*9/16), 'detail': int(W*1.25)}[shot]
s = reset(W, H, spp, threads=int(os.environ.get('T', 0)), look='AgX - High Contrast', world=(.5,.6,.7), ws=.012, exposure=.75)
paint = mat('paint', (.022,.024,.027), .22, .7, coat=1); glass = mat('glass', (.003,.003,.004), .03, 0, coat=1, ior=1.6)
blk = mat('blk', (.006,.006,.006), .5); tyre = mat('tyre', (.008,.008,.008), .7); alloy = mat('alloy', (.16,.16,.17), .22, 1)
red = mat('red', (.1,0,0), .3, emit=(1,.015,.01), es=16); wht = mat('wht', (1,1,1), .3, emit=(.85,.93,1), es=22)
floor = mat('floor', (.016,.017,.019), .14, 0, bump=(.7,.05), rvar=(.4,.07,.24)); wallm = mat('wall', (.03,.032,.035), .6)
def cr(keys, x):   # Catmull-Rom through (x, value) keys
    n=len(keys); i=0
    while i<n-2 and x>keys[i+1][0]: i+=1
    p0,p1,p2,p3=keys[max(i-1,0)],keys[i],keys[i+1],keys[min(i+2,n-1)]; h=p2[0]-p1[0]; t=(x-p1[0])/h
    m1=(p2[1]-p0[1])/max(1e-6,p2[0]-p0[0])*h; m2=(p3[1]-p1[1])/max(1e-6,p3[0]-p1[0])*h
    return (2*t**3-3*t*t+1)*p1[1]+(t**3-2*t*t+t)*m1+(-2*t**3+3*t*t)*p2[1]+(t**3-t*t)*m2
# x: 0 nose -> 4.72 tail. halves in metres
wid=[(0,.62),(.12,.78),(.45,.90),(.95,.965),(1.6,.945),(2.4,.93),(3.2,.965),(3.75,.99),(4.3,.955),(4.6,.90),(4.72,.86)]
deck=[(0,.50),(.12,.60),(.5,.70),(1.0,.775),(1.6,.83),(2.4,.86),(3.2,.90),(3.75,.935),(4.3,.955),(4.6,.965),(4.72,.93)]
sill=[(0,.30),(.12,.22),(.5,.17),(1.6,.155),(3.4,.16),(4.2,.20),(4.6,.30),(4.72,.40)]
wheels=[(.92,.355),(3.76,.365)]
def body():
    nx,nv=236,44; vs=[]
    for i in range(nx+1):
        x=4.72*i/nx; w,d,b=cr(wid,x),cr(deck,x),cr(sill,x); arch=max(math.exp(-((x-a)/.36)**4) for a,_ in wheels)
        for k in range(nv+1):
            t=k/nv
            if t<.66:     # flank: sill -> shoulder
                u=t/.66; z=b+(d-.075-b)*u
                prof=.905+.085*math.sin(math.pi*min(1,u*1.02))**.7*(1-.35*u)+.028*math.exp(-((u-.80)/.10)**2)-.030*math.exp(-((u-.50)/.16)**2)*(1-arch*.8)
                y=w*(prof+.022*arch*math.sin(math.pi*u))
            else:         # shoulder -> centreline
                u=(t-.66)/.34; a=u*math.pi/2
                y0=w*(.905+.085*math.sin(math.pi*.98)**.7*.65+.028*math.exp(-4)); y=y0*math.cos(a)**.42 if u<1 else 0; z=d-.075+.075*math.sin(a)**.8+.02*u*u*(1-abs(x-2.3)/3)
                z+= .022*arch*math.sin(math.pi*min(1,u*1.6))*(1 if u<.62 else 0)
            vs.append((x,y,z))
    k1=nv+1; f=[(i*k1+j,(i+1)*k1+j,(i+1)*k1+j+1,i*k1+j+1) for i in range(nx) for j in range(nv)]
    f+=[tuple(range(k1))[::-1], tuple(nx*k1+j for j in range(k1))] 
    # open caps mirrored through a modifier; the boolean keeps clean wheel openings
    o=obj('body',vs,f,paint,smooth=True); mm=o.modifiers.new('m','MIRROR'); mm.use_axis=(False,True,False); mm.use_clip=True; return o
roof=[(1.28,.80),(1.55,.93),(1.95,1.115),(2.35,1.235),(2.72,1.275),(3.15,1.245),(3.6,1.155),(4.05,1.045),(4.45,.965),(4.60,.94)]
cwid=[(1.28,.50),(1.55,.68),(1.95,.765),(2.35,.785),(2.72,.785),(3.15,.765),(3.6,.71),(4.05,.62),(4.45,.52),(4.60,.44)]
def cabin(name, m, inset, x0, x1, t0, t1):
    nx,nv=120,30; vs=[]
    for i in range(nx+1):
        x=x0+(x1-x0)*i/nx; r=cr(roof,x)-inset; w=cr(cwid,x)-inset; b=cr(deck,x)-.06
        for k in range(nv+1):
            t=t0+(t1-t0)*k/nv; a=t*math.pi/2; vs.append((x, w*math.cos(a)**.62 if t<1 else 0, b+(r-b)*math.sin(a)**.80))
    k1=nv+1; o=obj(name,vs,[(i*k1+j,(i+1)*k1+j,(i+1)*k1+j+1,i*k1+j+1) for i in range(nx) for j in range(nv)],m,smooth=True)
    mm=o.modifiers.new('m','MIRROR'); mm.use_axis=(False,True,False); mm.use_clip=True; return o
B=body(); cabin('glass',glass,0,1.28,4.60,0,1)
cabin('roofskin',paint,-.006,2.12,3.30,.50,1); 
def rail():        # bright-line cant rail that carries the roof arc
    for sy in (-1,1):
        c=bpy.data.curves.new('r','CURVE'); c.dimensions='3D'; c.bevel_depth=.011; sp=c.splines.new('POLY'); P=[]
        for i in range(90):
            x=1.40+3.1*i/89; a=.50*math.pi/2; b=cr(deck,x)-.06; P.append((x, sy*(cr(cwid,x)+.004)*math.cos(a)**.62, b+(cr(roof,x)+.004-b)*math.sin(a)**.80))
        sp.points.add(len(P)-1)
        for p,q in zip(sp.points,P): p.co=(*q,1)
        o=bpy.data.objects.new('r',c); c.materials.append(paint); bpy.context.collection.objects.link(o)
rail()
def cyl(name,x,y,z,r,w,m,seg=96):
    v=[(x+r*math.cos(2*math.pi*j/seg),y+k*w/2,z+r*math.sin(2*math.pi*j/seg)) for k in (-1,1) for j in range(seg)]
    return obj(name,v,[tuple(range(seg))[::-1],tuple(range(seg,2*seg))]+[(j,(j+1)%seg,seg+(j+1)%seg,seg+j) for j in range(seg)],m)
for i,(wx,r) in enumerate(wheels):
    for sy in (-1,1):
        c=cyl('cut',wx,sy*.92,r,r+.035,.62,blk); c.hide_render=True; c.hide_viewport=True
        bo=B.modifiers.new('b','BOOLEAN'); bo.operation='DIFFERENCE'; bo.object=c; bo.solver='EXACT'
        wy=sy*(.835 if i==0 else .85); e=bpy.data.objects.new('e',None); bpy.context.collection.objects.link(e); P=[]
        P.append(lathe('tyre',[(r*.76,-.13),(r*.93,-.135),(r*.985,-.115),(r,-.07),(r,.07),(r*.985,.115),(r*.93,.135),(r*.76,.13)],tyre))
        P.append(lathe('rim',[(r*.70,-.12),(r*.775,.128),(r*.76,.134),(r*.735,.11),(r*.70,-.10)],alloy)); P.append(lathe('hub',[(.0001,.105),(.035,.105),(.05,.085),(.06,.02)],alloy)); P.append(lathe('disc',[(.0001,-.02),(r*.56,-.02),(r*.56,-.04)],mat('d',(.1,.1,.1),.35,1)))
        for q in range(10):
            a=q*2*math.pi/10; ca,sa=math.cos(a),math.sin(a); pts=[]
            for (R,hw,z) in ((.03,.016,.100),(r*.45,.011,.088),(r*.75,.019,.112)):
                for sgn in (-1,1):
                    for zz in (z,z-.035): pts.append((R*ca-sgn*hw*sa,R*sa+sgn*hw*ca,zz))
            P.append(obj('sp',pts,[(0,2,6,4),(4,6,10,8),(0,4,5,1),(4,8,9,5),(2,3,7,6),(6,7,11,10),(1,5,7,3),(5,9,11,7)],alloy,bevel=.003))
        for p in P: p.parent=e
        e.location=(wx,wy,r); e.rotation_euler=(-sy*math.pi/2,.2,0)
box('under',(2.36,0,.27),(4.0,1.35,.24),blk)
def strip(xz, m, half, h, bow, y0=0):       # full-width light blades hugging nose/tail curvature
    x,z=xz; n=40; v=[]
    for i in range(n+1):
        y=y0-half+2*half*i/n; xx=x+bow*(abs(y)/.86)**3
        for dz in (-h/2,h/2):
            for dx in (0,.03*(1 if bow<0 else -1)): v.append((xx+dx,y,z+dz))
    obj('st',v,[(i*4+a,i*4+b,(i+1)*4+b,(i+1)*4+a) for i in range(n) for a,b in ((0,1),(1,3),(3,2),(2,0))],m)
strip((4.735,.805),blk,.84,.085,-.05); strip((4.748,.815),red,.815,.014,-.05)
strip((4.725,.50),blk,.62,.12,-.04)
strip((-.012,.475),blk,.58,.05,.05); 
for sy in (-1,1): strip((-.022,.49),wht,.17,.010,.05,sy*.40)
for sy in (-1,1):
    m=box('mir',(1.93,sy*.98,.955),(.10,.17,.085),paint,bevel=.03,seg=5); box('arm',(1.95,sy*.86,.90),(.04,.14,.02),blk)
box('floor',(2.4,0,-.05),(60,60,.1),floor)
for y in (9,): box('wl',(2.4,y,3),(60,.2,8),wallm)
# showroom ceiling: long parallel luminaires
cool=(.86,.94,1)
for i,y in enumerate((-2.6,-1.3,0,1.3,2.6)): 
    a=area('c',(2.4,y,3.5),(2.4,y,0),(7.5,.10),[85,60,80,60,60][i],cool); 
area('side',(2.4,-7,.75),(2.4,0,.75),(8,.35),60,cool); area('bk',(2.4,8.4,.4),(2.4,9,3.5),(16,.2),200,cool)
area('tail',(9,-2,2.2),(4.6,0,.7),(.3,3),30,cool); area('nose',(-4,-3,2),(0,0,.5),(.3,3),40,cool)
if shot=='rear': camera((8.6,-4.6,1.05),(2.75,-.15,.70),52)
if shot=='side': camera((2.45,-10.5,.95),(2.45,0,.72),66)
if shot=='front': camera((-3.6,-4.6,.95),(1.75,0,.62),50)
if shot=='detail': camera((6.6,-1.9,1.35),(4.4,-.32,.72),70,fstop=4)
render(f'{out}-{shot}.png')

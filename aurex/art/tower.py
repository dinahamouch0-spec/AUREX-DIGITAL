"""Studio image: facades at dusk, after the brand's second lockup.
usage: tower.py OUT WIDTH SPP"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
import random; random.seed(11)
out, W, spp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
s = reset(W, int(W*1.25), spp, threads=int(os.environ.get('T', 0)), look='AgX - Medium High Contrast')
nt = s.world.node_tree; bg = next(n for n in nt.nodes if n.type=='BACKGROUND')
tc = nt.nodes.new('ShaderNodeTexCoord'); no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 2.2; no.inputs['Detail'].default_value = 7
rp = nt.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].position=.36; rp.color_ramp.elements[0].color=(.010,.011,.013,1); rp.color_ramp.elements[1].position=.72; rp.color_ramp.elements[1].color=(.20,.205,.22,1)
nt.links.new(tc.outputs['Generated'], no.inputs['Vector']); nt.links.new(no.outputs[0], rp.inputs[0]); nt.links.new(rp.outputs[0], bg.inputs[0]); bg.inputs[1].default_value=1
g = [mat(f'g{i}', (.02+.01*i,)*3, .05+.03*i, 0, coat=1, ior=1.9) for i in range(4)]; fr = mat('fr', (.03,.03,.032), .35, 1)
lit = [mat('lit', (.1,.08,.05), .4, emit=(1,.62,.25), es=e) for e in (.35,.9,1.8)]
def face(o, u, L, Hh, nu, nz, nrm):
    o=Vector(o); u=Vector(u); n=Vector(nrm); vs=[]; fs=[]; mi=[]; bv=[]; bf=[]
    du=L/nu; dz=Hh/nz
    for i in range(nu):
        for k in range(nz):
            j=[random.gauss(0,.006) for _ in range(4)]; b=len(vs)
            for (a,c),q in zip(((0,0),(1,0),(1,1),(0,1)),j): vs.append(o+u*(i+a)*du+Vector((0,0,(k+c)*dz))+n*q)
            fs.append((b,b+1,b+2,b+3)); r=random.random(); mi.append(4+random.randrange(3) if r<.010 else random.randrange(4))
    ob=obj('f',vs,fs); [ob.data.materials.append(m) for m in g+lit]
    for p,m in zip(ob.data.polygons,mi): p.material_index=m
    def bar(c,a,b,t,d):
        q=len(bv)
        for sa in (0,1):
            for (x,y) in ((-t,0),(t,0),(t,d),(-t,d)):
                P=c+(a*sa)+b*x+n*y; bv.append(P)
        bf.extend([(q,q+1,q+5,q+4),(q+1,q+2,q+6,q+5),(q+2,q+3,q+7,q+6),(q+3,q,q+4,q+7)])
    for i in range(nu+1): bar(o+u*i*du, Vector((0,0,Hh)), u, .05, .22 if i%3==0 else .1)
    for k in range(nz+1): bar(o+Vector((0,0,k*dz)), u*L, Vector((0,0,1)), .07 if k%2 else .16, .09)
    obj('b',bv,bf,fr)
def tower(cx,cy,w,d,h,rot):
    c,sn=math.cos(rot),math.sin(rot); R=lambda x,y:(cx+x*c-y*sn, cy+x*sn+y*c,0); U=lambda x,y:(x*c-y*sn,x*sn+y*c,0)
    nw,nd,nz=int(w/1.5),int(d/1.5),int(h/2)
    face(R(-w/2,-d/2),U(1,0),w,h,nw,nz,U(0,-1)); face(R(w/2,-d/2),U(0,1),d,h,nd,nz,U(1,0)); face(R(-w/2,d/2),U(0,-1),d,h,nd,nz,U(-1,0))
tower(4,34,24,24,112,.72); tower(-27,30,22,22,86,.62); tower(33,46,22,22,74,.9)
area('moon', (-90,-30,60), (0,30,60), (60,40), 60000, (.72,.8,1)); area('street', (0,0,-3), (0,30,20), (40,10), 5000, (1,.72,.42)); 
camera((-2,-14,1.7), (1,30,55), 21)
render(f'{out}.png')

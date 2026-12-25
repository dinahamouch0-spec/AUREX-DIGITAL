import sys; sys.path.insert(0,'.'); from lib import *
kind,scale,samples,out=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
W,H={'wide':(2000,1000),'tall':(1080,1500),'macro':(1700,935)}[kind]
s=reset(int(W*scale),int(H*scale),samples)
iron=mat('iron',(.018,.018,.019),metal=.9,rough=.42,bump=.35,scale=90,rvar=.1)
edge=mat('edge',(.75,.42,.1),metal=1,rough=.2,bump=.05,scale=200)
let=mat('let',(.8,.47,.13),metal=1,rough=.24,bump=.08,scale=160)
R=1.5; T=.17
prof=[(0,-T*.72),(R*.60,-T*.72),(R*.625,-T),(R*.66,-T),(R*.675,-T*.62),(R*.885,-T*.62),(R*.90,-T),(R*.985,-T),(R,-T*.88),(R,T*.88),(R*.985,T),(R*.9,T),(R*.885,T*.62),(0,T*.62)]
root=link(bpy.data.objects.new('root',None))
plate=lathe('plate',prof,iron,220); plate.data.materials.append(edge); plate.parent=root
cut=bolt(R*.43,1,edge); cut.parent=root; cut.hide_render=True
b=plate.modifiers.new('cut','BOOLEAN'); b.object=cut; b.operation='DIFFERENCE'; b.solver='EXACT'; b.material_mode='TRANSFER'
bv=plate.modifiers.new('bv','BEVEL'); bv.width=.009; bv.segments=3; bv.limit_method='ANGLE'; bv.angle_limit=math.radians(30); bv.harden_normals=True
for rr in (.642,.943):
    g=lathe('inlay',[(R*(rr-.004),-T-.004),(R*(rr+.004),-T-.004),(R*(rr+.004),-T+.01),(R*(rr-.004),-T+.01)],edge,220,closed=True); g.parent=root
ring_text('TAREK GYM',R*.782,.25,let,-T*.62-.012,0,9.2,parent=root)
ring_text('WE LIVE TO LIFT',R*.782,.165,letters(.18),-T*.62-.012,180,5.6,flip=True,parent=root)
root.location=(0,0,R); root.rotation_euler=(0,0,math.radians(-17))
wet=mat('wet',(.012,.012,.013),rough=.2,bump=.12,scale=34,rvar=.17); floor(wet)
fg=fog(.012,12); fg.location.y=5.6
amber=(1,.55,.16)
back=area((.55,2.6,R+.25),(-.1,-1,R),1.5,520,amber,2.6,spread=math.radians(70))
area((-4.6,1.0,4.2),(0,0,1.4),.8,560,(1,.72,.42),4,spread=math.radians(90))      # rim left
area((4.8,-.6,3.4),(0,0,1.5),0.5,170,(.86,.92,1),4,spread=math.radians(80))        # cool edge right
area((-2.0,-5,5.2),(0,0,1.5),2.2,150,(1,.92,.82),1.0,spread=math.radians(80))   # face
area((0,-1,7),(0,0,1.5),2.4,50,(1,.85,.65),.6)
if kind=='wide': cam((0,-10.5,.8),(0,0,1.42),58)
elif kind=='macro':
    area((1.6,-3.2,.3),(0,0,.5),.5,90,(1,.8,.5),1.6); cam((-1.9,-3.9,1.25),(-.08,-.1,.48),70,1.6,(-.25,-.25,.36))
else: cam((0,-10.5,.85),(0,0,1.0),74)
shoot(out)

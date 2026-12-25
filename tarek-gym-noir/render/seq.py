import sys; sys.path.insert(0,'.'); from lib import *
size,samples,frames,out=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3],sys.argv[4]; N=57
s=reset(size,size,samples)
iron=mat('iron',(.02,.02,.021),metal=.85,rough=.4,bump=.3,scale=110,rvar=.08)
gold=mat('gold',(.8,.46,.12),metal=1,rough=.2,bump=.05,scale=200)
steel=mat('steel',(.62,.62,.64),metal=1,rough=.2,bump=.08,scale=30,stretch=(12,.6,12),aniso=.6)
LT=letters(.26)
rig=link(bpy.data.objects.new('rig',None))
def add(o): o.parent=rig; return o
add(lathe('sleeve',[(0,-2.3),(.095,-2.3),(.11,-2.28),(.11,.62),(0,.62)],steel,96))
add(lathe('collar',[(.0,.5),(.2,.5),(.21,.52),(.21,.72),(.2,.74),(0,.74)],steel,96))
add(lathe('bar',[(0,.7),(.062,.7),(.062,7),(0,7)],mat('knurl',(.5,.5,.52),metal=1,rough=.32,bump=.6,scale=260),64))
add(lathe('cap',[(0,-2.306),(.06,-2.306),(.06,-2.29),(0,-2.29)],gold,64))
P=[(1.42,.135,'$30','GYM'),(1.24,.12,'$15','HUSSEIN'),(1.06,.11,'$10','ABBAS'),(.9,.1,'$30','PHYSIO')]
stops=[]; y=.36; plates=[]
for R,T,price,word in P:
    g=link(bpy.data.objects.new('p',None)); g.parent=rig; h=.116
    pr=[(h,-T*.8),(h+.012,-T*.98),(R*.27,-T*.98),(R*.285,-T*.62),(R*.87,-T*.62),(R*.885,-T),(R*.982,-T),(R,-T*.86),(R,T*.86),(R*.982,T),(R*.885,T),(h+.012,T),(h,T*.8)]
    o=lathe('plate',pr,iron,200,closed=True,bevel=.006); o.parent=g
    for rr in (.935,): 
        q=lathe('in',[(R*rr-.011,-T-.004),(R*rr+.011,-T-.004),(R*rr+.011,-T+.01),(R*rr-.011,-T+.01)],gold,200,closed=True); q.parent=g
    q=lathe('hub',[(h-.004,-T-.002),(R*.235,-T-.002),(R*.24,-T+.012),(h-.004,-T+.012)],gold,120,closed=True); q.parent=g
    ring_text(price,R*.575,R*.40,LT,-T*.62-.012,0,20,parent=g)
    ring_text(word,R*.60,R*.165,LT,-T*.62-.012,180,11,flip=True,parent=g)
    y-=T+.012; stops.append(y); y-=T; plates.append(g)
area((-4.2,-1.5,3.6),(0,-.3,0),1.1,420,(1,.74,.42),3.4,spread=math.radians(100))
area((4.6,.6,2.2),(0,-.3,0),.6,300,(.85,.92,1),4,spread=math.radians(100))
area((1.2,-6,4.6),(0,-.4,0),2.8,300,(1,.93,.84),1.4,spread=math.radians(90))
area((0,-3.5,-4.2),(0,-.4,0),3,60,(1,.6,.25),1)
area((-1,4.5,1.5),(0,0,0),1.4,260,(1,.6,.2),3)
ease=lambda x:1-(1-x)**3
c=cam((3.4,-6.4,1.5),(0,-.45,0),70)
lo,hi=(frames.split('-')+[frames])[:2]
for f in range(int(lo),int(hi)+1,int(sys.argv[5]) if len(sys.argv)>5 else 1):
    if len(sys.argv)<=5 and os.path.exists(f'{out}{f:03d}.png'): continue
    t=f/(N-1)*4.0
    for i,g in enumerate(plates):
        k=min(1,max(0,(t-i+.0)/.78)); g.location=(0,stops[i]-(1-ease(k))*7.5,0); g.rotation_euler=(0,math.radians((1-ease(k))*-150),0); g.hide_render=k<=0
        for ch in g.children: ch.hide_render=k<=0
    a=math.radians(38-26*t/4); d=7.5-.6*t/4; c.location=(d*math.sin(a),-d*math.cos(a)-.4,1.55-.7*t/4); c.rotation_euler=(Vector((0,-.45,0))-c.location).to_track_quat('-Z','Y').to_euler()
    shoot(f'{out}{f:03d}.png')

import sys; sys.path.insert(0,'.'); from lib import *
kind,scale,samples,out=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
W,H={'bells':(1500,1700),'care':(2000,1500)}[kind]; s=reset(int(W*scale),int(H*scale),samples)
if kind=='bells':
    rub=mat('rub',(.02,.02,.021),rough=.46,bump=.18,scale=150,rvar=.08); gold=mat('gold',(.8,.46,.12),metal=1,rough=.2,bump=.05,scale=200)
    st=mat('st',(.6,.6,.62),metal=1,rough=.24); 
    kn=mat('kn',(.55,.55,.57),metal=1,rough=.3); nt=kn.node_tree; b=nt.nodes['Principled BSDF']; tc=nt.nodes.new('ShaderNodeTexCoord'); sep=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'],sep.inputs[0])
    def M(op,a,b_=None):
        n=nt.nodes.new('ShaderNodeMath'); n.operation=op
        for i,v in enumerate((a,b_)):
            if v is None: continue
            if isinstance(v,(int,float)): n.inputs[i].default_value=v
            else: nt.links.new(v,n.inputs[i])
        return n.outputs[0]
    ang=M('ARCTAN2',sep.outputs[0],sep.outputs[2]); A=M('MULTIPLY',ang,26); Y=M('MULTIPLY',sep.outputs[1],170)
    h=M('ADD',M('ABSOLUTE',M('SINE',M('ADD',A,Y))),M('ABSOLUTE',M('SINE',M('SUBTRACT',A,Y)))); bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=1; bp.inputs['Distance'].default_value=.012; nt.links.new(h,bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    def bell(loc,rot,name):
        g=link(bpy.data.objects.new('g',None)); parts=[lathe('h',[(0,-.62),(.125,-.62),(.15,-.3),(.155,0),(.15,.3),(.125,.62),(0,.62)],kn,96)]
        for d in (-1,1):
            parts.append(lathe('c',[(0,d*.5),(.24,d*.5),(.25,d*.52),(.25,d*.6),(0,d*.6)],st,96,bevel=.008))
            parts.append(lathe('hd',[(0,d*.58),(.5,d*.58),(.585,d*.66),(.6,d*.72),(.6,d*1.16),(.585,d*1.22),(.52,d*1.3),(.45,d*1.3),(.44,d*1.27),(0,d*1.27)],rub,160,bevel=.012))
            parts.append(lathe('r',[(.452,d*1.295),(.476,d*1.295),(.476,d*1.31),(.452,d*1.31)],gold,160,closed=True))
        for p in parts: p.parent=g
        t=text('TAREK',.22,letters(.25),.012,.003); t.rotation_euler=(math.pi/2,0,0); t.location=(0,-1.283,0); t.parent=g
        t=text('GYM',.14,letters(.25),.01,.002); t.rotation_euler=(math.pi/2,0,0); t.location=(0,-1.281,-.19); t.parent=g
        g.location=loc; g.rotation_euler=rot; return g
    bell((-.15,.55,.6),(0,0,math.radians(62)),'a'); bell((.12,-.62,.6),(0,math.radians(-8),math.radians(-24)),'b')
    bell((.1,.05,1.64),(0,math.radians(20),math.radians(8)),'c')
    floor(mat('wet',(.012,.012,.013),rough=.24,bump=.15,scale=40,rvar=.16))
    area((-4,2.2,4.2),(0,0,.8),.9,480,(1,.72,.42),3.4,spread=math.radians(100)); area((4.4,1.2,2.6),(0,0,.8),.5,260,(.85,.92,1),4); area((-1.2,-5.5,4.2),(0,0,.9),2.4,170,(1,.92,.82),.9); area((.6,3.4,.9),(0,0,.9),1.6,200,(1,.55,.16),1)
    cam((1.0,-8.2,1.9),(0,0,1.02),62,4,(0,-1.3,1.4))
else:
    wall=mat('plaster',(.60,.55,.48),rough=.92,bump=.22,scale=9); fl=mat('fl',(.56,.51,.44),rough=.85,bump=.15,scale=14)
    floor(fl); me=bpy.data.meshes.new('w'); me.from_pydata([(-20,2.4,0),(20,2.4,0),(20,2.4,14),(-20,2.4,14)],[],[(0,1,2,3)]); o=link(bpy.data.objects.new('w',me)); me.materials.append(wall)
    foam=mat('foam',(.022,.022,.023),rough=.7,bump=.35,scale=260); amb=mat('amb',(.86,.36,.035),rough=.75,bump=.3,scale=170,sheen=.3); card=mat('card',(.62,.5,.36),rough=.9); ball=mat('ball',(.80,.33,.03),rough=.42,bump=.08,scale=90); pl=mat('pl',(.66,.61,.53),rough=.8,bump=.08,scale=20)
    # foam roller: a grid of raised pads on a hollow core, standing on end
    def pad_roller(loc,rot):
        g=link(bpy.data.objects.new('g',None)); L=1.05
        core=lathe('core',[(.3,-L),(.47,-L),(.475,-L+.01),(.475,L-.01),(.47,L),(.3,L)],foam,160,closed=True,bevel=.01); core.parent=g
        bm=bmesh.new(); n=12; rows=9
        for r in range(rows):
            y0=-L+.05+r*(2*L-.1)/rows; y1=y0+(2*L-.1)/rows-.05
            for k in range(n):
                if (k%3==0): a0,a1=k/n*2*math.pi+.03,(k+1)/n*2*math.pi-.03
                else: a0,a1=k/n*2*math.pi+.03,(k+1)/n*2*math.pi-.03
                st=5; lo=[];hi=[]
                for yy in (y0,y1):
                    for q in range(st+1):
                        a=a0+(a1-a0)*q/st; lo.append(bm.verts.new((.46*math.cos(a),yy,.46*math.sin(a)))); hi.append(bm.verts.new((.525*math.cos(a),yy,.525*math.sin(a))))
                m=st+1
                for q in range(st): bm.faces.new([hi[q],hi[q+1],hi[m+q+1],hi[m+q]]); bm.faces.new([lo[q],lo[q+1],hi[q+1],hi[q]]); bm.faces.new([lo[m+q],lo[m+q+1],hi[m+q+1],hi[m+q]])
                bm.faces.new([lo[0],hi[0],hi[m],lo[m]]); bm.faces.new([lo[st],hi[st],hi[m+st],lo[m+st]])
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('pads'); bm.to_mesh(me); bm.free(); o=link(bpy.data.objects.new('pads',me)); me.materials.append(foam); b=o.modifiers.new('b','BEVEL'); b.width=.014; b.segments=3; b.limit_method='ANGLE'; o.parent=g
        g.location=loc; g.rotation_euler=rot
    pad_roller((.72,.55,1.05),(math.pi/2,0,0))
    def tape(loc,rot,m,r=.4,w=.25):
        g=link(bpy.data.objects.new('g',None)); prof=[(.2,-w)]
        k=22
        for i in range(k): rr=.225+(r-.225)*i/k; prof+= [(rr,-w-.004*(i%2)),(rr+(r-.225)/k*.9,-w-.004*(i%2))]
        prof+=[(r,-w+.01),(r,w-.01),(r-.01,w),(.225,w),(.2,w)]
        a=lathe('t',prof,m,160,closed=True); a.parent=g; c=lathe('cd',[(.19,-w-.006),(.224,-w-.006),(.224,w),(.19,w)],card,120,closed=True); c.parent=g; g.location=loc; g.rotation_euler=rot
    tape((-.55,-.1,.25),(math.pi/2,0,0),amb); tape((-.5,-.06,.752),(math.pi/2,0,.4),foam,.38); tape((-1.42,-.62,.4),(0,0,math.radians(24)),amb)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=48,radius=.22,location=(.12,-.95,.22)); o=bpy.context.object; o.data.materials.append(ball); bpy.ops.object.shade_smooth()
    # plinth
    bpy.ops.mesh.primitive_cube_add(size=1,location=(1.95,.9,.5)); o=bpy.context.object; o.scale=(1.1,1.1,1.0); o.data.materials.append(pl); b=o.modifiers.new('b','BEVEL'); b.width=.012; b.segments=3
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=48,radius=.3,location=(1.8,.7,1.3)); o=bpy.context.object; o.data.materials.append(foam); bpy.ops.object.shade_smooth()
    l=bpy.data.lights.new('sun','SUN'); l.energy=4.4; l.angle=math.radians(1.6); l.color=(1,.88,.72); o=link(bpy.data.objects.new('sun',l)); o.rotation_euler=(math.radians(61),0,math.radians(-62))
    # a diagonal opening throws the light
    m=mat('blk',(0,0,0)); d=Vector((0,0,1)); d.rotate(o.rotation_euler); base=Vector((0,.4,1.0))+d*9
    for off in (-5.62,2.1):   # two dark flags leave one slanted band of sun
        me=bpy.data.meshes.new('flag'); me.from_pydata([(-3.4,-9,0),(3.4,-9,0),(3.4,9,0),(-3.4,9,0)],[],[(0,1,2,3)]); q=link(bpy.data.objects.new('flag',me)); me.materials.append(m); q.rotation_euler=o.rotation_euler; ax=Vector((1,0,0)); ax.rotate(o.rotation_euler); q.location=base+ax*(off+ (3.4 if off>0 else 0)-(0 if off>0 else .0)); q.rotation_euler.rotate_axis('Z',math.radians(24))
    s.world.node_tree.nodes['Background'].inputs[0].default_value=(.62,.70,.85,1); s.world.node_tree.nodes['Background'].inputs[1].default_value=.13
    cam((0.1,-8.4,1.9),(.12,0,.98),58)
shoot(out)

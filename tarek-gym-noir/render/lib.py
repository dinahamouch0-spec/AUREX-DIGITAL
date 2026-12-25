import bpy, bmesh, math, sys, os
from mathutils import Vector
F='fonts/'
def reset(w,h,samples,exposure=0,look='AgX - Medium High Contrast'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=samples; c.use_adaptive_sampling=True; c.adaptive_threshold=.03
    c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=7; c.glossy_bounces=5; c.diffuse_bounces=3; c.volume_bounces=0; c.sample_clamp_indirect=4; c.caustics_reflective=False; c.caustics_refractive=False
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.image_settings.file_format='PNG'; s.render.use_persistent_data=True
    s.view_settings.view_transform='AgX'; s.view_settings.exposure=exposure
    try: s.view_settings.look=look
    except Exception as e: print(e)
    w_=bpy.data.worlds.new('w'); s.world=w_; w_.use_nodes=True; w_.node_tree.nodes['Background'].inputs[0].default_value=(0,0,0,1)
    return s
def link(o): bpy.context.scene.collection.objects.link(o); return o
def mat(name,color,metal=0,rough=.5,bump=0,scale=60,rvar=0,coat=0,aniso=0,stretch=(1,1,1),emit=0,sheen=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*color,1); b.inputs['Metallic'].default_value=metal; b.inputs['Roughness'].default_value=rough
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Anisotropic'].default_value=aniso
    if sheen: b.inputs['Sheen Weight'].default_value=sheen
    if emit: b.inputs['Emission Color'].default_value=(*color,1); b.inputs['Emission Strength'].default_value=emit
    if bump or rvar:
        tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch; nt.links.new(tc.outputs['Object'],mp.inputs[0])
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=6; nt.links.new(mp.outputs[0],n.inputs['Vector'])
        if bump:
            bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.01; nt.links.new(n.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
        if rvar:
            n2=nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=2.2; n2.inputs['Detail'].default_value=8; nt.links.new(tc.outputs['Object'],n2.inputs['Vector'])
            r=nt.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value=.35; r.inputs[2].default_value=.65; r.inputs[3].default_value=max(.03,rough-rvar); r.inputs[4].default_value=rough+rvar; nt.links.new(n2.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs['Roughness'])
    return m
def lathe(name,prof,m,seg=160,axis='Y',closed=False,bevel=0):
    """prof: (radius, along-axis) points; revolved round the axis."""
    bm=bmesh.new(); rings=[]
    for r,y in prof:
        if r<1e-5: rings.append([bm.verts.new((0,y,0))]); continue
        rings.append([bm.verts.new((r*math.cos(2*math.pi*i/seg),y,r*math.sin(2*math.pi*i/seg))) for i in range(seg)])
    pairs=list(zip(rings,rings[1:]))+([(rings[-1],rings[0])] if closed else [])
    for a,b in pairs:
        for i in range(seg):
            j=(i+1)%seg
            v=[a[i%len(a)],a[j%len(a)],b[j%len(b)],b[i%len(b)]]; u=[]
            [u.append(x) for x in v if x not in u]
            if len(u)>2: bm.faces.new(u)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o=link(bpy.data.objects.new(name,me)); o.data.materials.append(m)
    for p in me.polygons: p.use_smooth=True
    if bevel:
        b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=3; b.limit_method='ANGLE'; b.angle_limit=math.radians(28); b.harden_normals=True
    return o
def text(s,size,m,depth=.012,bevel=.003,font='mona800',space=1):
    c=bpy.data.curves.new('t','FONT'); c.body=s; c.size=size; c.extrude=depth; c.bevel_depth=bevel; c.bevel_resolution=2; c.align_x='CENTER'; c.align_y='CENTER'; c.space_character=space
    c.font=bpy.data.fonts.load(F+font+'.ttf',check_existing=True); o=link(bpy.data.objects.new('t',c)); o.data.materials.append(m); return o
def ring_text(s,rad,size,m,y,start,step,flip=False,parent=None):
    """Letters standing on a circle on the face that looks toward -Y. Angles in degrees, clockwise from the top."""
    n=len(s); W=[]
    for ch in s: W.append({'I':.45,' ':.5,'W':1.35,'M':1.2,'T':.85,'L':.8,'E':.85,'F':.8,'V':1,'O':1.15,'G':1.12,'Y':.95,'R':1,'A':1.05,'K':1,'/':.6}.get(ch,1))
    tot=sum(W); a=start-(tot*step/2 if not flip else -tot*step/2)
    for ch,w in zip(s,W):
        a+= (w*step/2)*(1 if not flip else -1)
        if ch!=' ':
            o=text(ch,size,m); t=math.radians(a); o.rotation_euler=(math.pi/2,t+(math.pi if flip else 0),0); o.location=(rad*math.sin(t),y,rad*math.cos(t))
            if parent: o.parent=parent
        a+= (w*step/2)*(1 if not flip else -1)
def area(loc,target,size,power,color=(1,1,1),sizey=None,spread=math.pi,cam=False):
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.color=color; l.shape='RECTANGLE'; l.size=size; l.size_y=sizey or size; l.spread=spread
    o=link(bpy.data.objects.new('a',l)); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=cam; return o
def cam(loc,target,lens=50,f=0,focus=None,shift=(0,0)):
    c=bpy.data.cameras.new('c'); c.lens=lens; c.shift_x,c.shift_y=shift; o=link(bpy.data.objects.new('c',c)); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    if f: c.dof.use_dof=True; c.dof.aperture_fstop=f; c.dof.focus_distance=(Vector(focus or target)-Vector(loc)).length
    bpy.context.scene.camera=o; return o
def floor(m,size=40,z=0):
    me=bpy.data.meshes.new('f'); s=size; me.from_pydata([(-s,-s,z),(s,-s,z),(s,s,z),(-s,s,z)],[],[(0,1,2,3)]); o=link(bpy.data.objects.new('f',me)); me.materials.append(m); return o
def fog(density,size=14,color=(1,1,1),aniso=.45):
    bpy.ops.mesh.primitive_cube_add(size=size,location=(0,0,size/2-.01)); o=bpy.context.object; m=bpy.data.materials.new('fog'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear()
    v=nt.nodes.new('ShaderNodeVolumeScatter'); v.inputs['Density'].default_value=density; v.inputs['Anisotropy'].default_value=aniso; v.inputs['Color'].default_value=(*color,1); u=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(v.outputs[0],u.inputs['Volume']); o.data.materials.append(m); return o
BOLT=[(.72,1.32),(-.36,-.10),(.10,-.02),(-.62,-1.32),(.40,.16),(-.02,.10)]
def bolt(scale,depth,m,y=0,z=0):
    bm=bmesh.new(); a=[bm.verts.new((x*scale,y-depth,z+k*scale)) for x,k in BOLT]; b=[bm.verts.new((x*scale,y+depth,z+k*scale)) for x,k in BOLT]
    bm.faces.new(a); bm.faces.new(b[::-1]); n=len(a)
    for i in range(n): bm.faces.new([a[i],b[i],b[(i+1)%n],a[(i+1)%n]])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('bolt'); bm.to_mesh(me); bm.free(); o=link(bpy.data.objects.new('bolt',me))
    if m: me.materials.append(m)
    return o
def shoot(path): bpy.context.scene.render.filepath=path; bpy.ops.render.render(write_still=True)

def letters(e=.35):
    m=mat('letters',(.86,.50,.14),metal=1,rough=.34,bump=.05,scale=200,emit=e); m.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(.9,.42,.07,1); return m

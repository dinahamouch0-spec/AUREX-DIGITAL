"""Halcère, a fictional perfume: original bottle, its photographs and the relighting shot.
usage: bottle.py (flat|hero|stone|macro|phone|shot) OUT [--frames a:b[:c]] [--scale 100] [--spp 48] [--tint r,g,b]"""
import sys, os, math, argparse, time
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(D, '..', 'scenes'))
from kit import *
import bpy
from mathutils import Vector
ap = argparse.ArgumentParser(); ap.add_argument('what'); ap.add_argument('out'); ap.add_argument('--frames'); ap.add_argument('--scale', type=int, default=100); ap.add_argument('--spp', type=int, default=48); ap.add_argument('--tint', default='.98,.64,.10'); A = ap.parse_args()
cl = lambda x: max(0., min(1., x)); seg = lambda f, a, b: cl((f-a)/(b-a)); ss = lambda x: x*x*(3-2*x); lerp = lambda a, b, k: tuple(x+(y-x)*k for x, y in zip(a, b)) if isinstance(a, tuple) else a+(b-a)*k
SIZE = dict(flat=(960,1200), hero=(2880,1800), stone=(1600,1800), macro=(1440,1500), phone=(1170,1500), shot=(1080,1920))[A.what]
s = reset(*SIZE, A.spp); s.view_settings.look = 'AgX - Medium High Contrast'; s.render.resolution_percentage = A.scale; s.render.fps = 30; s.render.use_persistent_data = True
s.cycles.max_bounces = 14; s.cycles.transmission_bounces = 14; s.cycles.transparent_max_bounces = 12; s.cycles.adaptive_threshold = .04; s.cycles.denoising_prefilter = 'FAST'; s.cycles.sample_clamp_indirect = 5
glass = mat('glass', (1,1,1), 0, trans=1, ior=1.5)
liquid = mat('liquid', (1,1,1), 0, trans=1, ior=1.36); nt = liquid.node_tree; ab = nt.nodes.new('ShaderNodeVolumeAbsorption'); ab.inputs[0].default_value = (*map(float, A.tint.split(',')), 1); ab.inputs[1].default_value = 3.4
nt.links.new(ab.outputs[0], next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL').inputs['Volume'])
bronze = mat('bronze', (.20,.135,.085), .24, 1, bump=(60,.004,(1,1,.05))); brass = mat('brass', (.80,.56,.27), .16, 1); ink = mat('ink', (.95,.88,.74), .4, 0); pi = next(x for x in ink.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); pi.inputs['Emission Color'].default_value = (1,.86,.62,1); pi.inputs['Emission Strength'].default_value = .75
rig = bpy.data.objects.new('rig', None); bpy.context.collection.objects.link(rig)
def rbox(name, w, d, z0, z1, r, m, bevel):
    p = [(cx+r*math.cos(math.radians(a0+i*9)), cy+r*math.sin(math.radians(a0+i*9))) for cx, cy, a0 in ((w/2-r,d/2-r,0),(-w/2+r,d/2-r,90),(-w/2+r,-d/2+r,180),(w/2-r,-d/2+r,270)) for i in range(11)]; n = len(p)
    o = obj(name, [(x,y,z0) for x,y in p]+[(x,y,z1) for x,y in p], [tuple(range(n-1,-1,-1)), tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)], m, smooth=False, bevel=bevel, seg=5)
    for q in o.data.polygons: q.use_smooth = len(q.vertices) == 4
    o.parent = rig; return o
rbox('body', 1.62, .78, 0, 2.15, .10, glass, .045); rbox('juice', 1.34, .50, .26, 1.80, .07, liquid, .05)
lathe('collar', [(0,2.13),(.29,2.13),(.29,2.24),(.27,2.26),(0,2.26)], brass).parent = rig
N = 40; pr = []                                              # fluted cap
for i in range(N*6): a = 2*math.pi*i/(N*6); pr.append((( .405+.014*math.cos(N*a))*math.cos(a), (.405+.014*math.cos(N*a))*math.sin(a)))
n = len(pr); cap = obj('cap', [(x,y,2.26) for x,y in pr]+[(x,y,3.02) for x,y in pr], [tuple(range(n-1,-1,-1)), tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)], bronze, bevel=.012, seg=2); cap.parent = rig
def text(t, size, z, font, space=1.12):
    cu = bpy.data.curves.new(t, 'FONT'); cu.body = t; cu.font = font; cu.size = size; cu.align_x = 'CENTER'; cu.extrude = .003; cu.space_character = space; o = bpy.data.objects.new(t, cu); bpy.context.collection.objects.link(o); o.rotation_euler = (math.pi/2,0,0); o.location = (0,-.3935,z); cu.materials.append(ink); o.parent = rig
F = bpy.data.fonts.load(os.path.join(D, 'Italiana-Regular.ttf')); text('HALCÈRE', .235, 1.16, F); text('AMBRE FUMÉ', .098, .92, F, 1.3); text('EAU DE PARFUM', .062, .46, F, 1.35)
bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
W = s.world.node_tree; bg = next(x for x in W.nodes if x.type == 'BACKGROUND')
def dark(k=1):     # the premium light: a glowing panel behind the glass, long strips on the edges
    b = area('back', (0,2.6,1.15), (0,0,1.1), (1.7,1.9), 13*k, (1,.55,.24)); lt = b.data; lt.use_nodes = True; n = lt.node_tree; e = next(x for x in n.nodes if x.type == 'EMISSION'); g = n.nodes.new('ShaderNodeNewGeometry'); m = n.nodes.new('ShaderNodeMapping'); m.inputs['Location'].default_value = (-.95,-.75,0); m.inputs['Scale'].default_value = (1.9,1.7,0); q = n.nodes.new('ShaderNodeTexGradient'); q.gradient_type = 'QUADRATIC_SPHERE'; n.links.new(g.outputs['Parametric'], m.inputs[0]); n.links.new(m.outputs[0], q.inputs[0]); n.links.new(q.outputs[1], e.inputs['Strength']); l = area('l', (-2.6,.5,1.8), (0,0,1.5), (.30,4.2), 90*k, (1,.90,.78)); r = area('r', (2.7,.3,1.8), (0,0,1.5), (.16,4.2), 60*k, (.86,.92,1)); t = area('t', (.6,-1.6,5.2), (0,0,2.4), (1.6,.35), 46*k, (1,.93,.84)); fr = area('fr', (-1.7,-5.2,2.4), (0,0,1.4), (.5,3.4), 34*k, (1,.94,.86))
    b.visible_camera = False; return b, l, r, t, fr
def blackfloor(): return box('floor', (0,0,-.05), (60,60,.1), mat('floor', (.010,.008,.007), .13, 0, bump=(1.5,.06), rvar=(.8,.06,.26)))
if A.what == 'flat':
    bg.inputs[0].default_value = (1,1,1,1); bg.inputs[1].default_value = 1.15; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'
    box('floor', (0,0,-.05), (60,60,.1), mat('w', (.95,.95,.95), .6)); area('k', (0,-5,6), (0,0,1), (6,6), 160); camera((0,-9.2,1.75), (0,0,1.5), 75)
if A.what == 'hero': blackfloor(); dark(); camera((0,-9.6,1.35), (0,0,1.62), 50)
if A.what == 'phone': blackfloor(); dark(); rig.rotation_euler = (0,0,.42); camera((0,-9.0,1.2), (0,0,1.55), 62)
if A.what == 'macro': dark(1.2); rig.rotation_euler = (0,0,.5); camera((-1.2,-4.2,2.9), (.05,0,2.02), 70, fstop=1.6, focus=(-.1,-.35,2.1))
if A.what == 'stone':
    st = mat('stone', (.60,.50,.40), .75, bump=(7,.35,(1,1,3))); wall = mat('wall', (.66,.56,.46), .9, bump=(2,.12)); box('wall', (0,2.6,4), (20,.2,12), wall); box('fl', (0,0,-.75), (20,12,.1), wall); box('plinth', (0,0,-.35), (3.1,2.3,.7), st, .015); box('pl2', (1.75,.9,.25), (1.5,1.5,1.9), st, .015)
    rig.rotation_euler = (0,0,-.30); sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 5.2; sun.angle = .012; sun.color = (1,.86,.68); o = bpy.data.objects.new('sun', sun); bpy.context.collection.objects.link(o); o.location = (-5,-6,5.6); aim(o, (0,0,.6)); bg.inputs[0].default_value = (.75,.82,1,1); bg.inputs[1].default_value = .28; camera((-.5,-10.5,2.1), (.1,0,1.35), 60)
os.makedirs(A.out, exist_ok=True)
if A.what != 'shot': render(f'{A.out}/{A.what}.png'); sys.exit()
# ---- the shot: one bottle, two worlds
s.render.use_motion_blur = True; s.render.motion_blur_shutter = .45; blackfloor(); wf = box('white', (0,0,.0012), (60,60,.0005), None or mat('wf', (.95,.95,.95), .6)); b, l, r, t, fr = dark(); c = camera((0,-9.2,1.75), (0,0,1.5), 50)
wm = wf.data.materials[0].node_tree; pb = next(x for x in wm.nodes if x.type == 'BSDF_PRINCIPLED'); wo = next(x for x in wm.nodes if x.type == 'OUTPUT_MATERIAL'); tr = wm.nodes.new('ShaderNodeBsdfTransparent'); mx = wm.nodes.new('ShaderNodeMixShader'); wm.links.new(pb.outputs[0], mx.inputs[1]); wm.links.new(tr.outputs[0], mx.inputs[2]); wm.links.new(mx.outputs[0], wo.inputs[0])
bg.inputs[0].default_value = (1,1,1,1); B = [o.data.energy for o in (b, l, r, t, fr)]
F0, F1 = 88, 172; f = F0-1
while f <= F1+1:
    d = ss(seg(f, 100, 121)); bg.inputs[1].default_value = 3.2*(1-d)**2; mx.inputs[0].default_value = d
    for o, e, a, z in zip((l, r, b, t, fr), (B[1], B[2], B[0], B[3], B[4]), (108, 115, 122, 120, 128), (120, 128, 146, 136, 146)): o.data.energy = e*ss(seg(f, a, z)); o.data.keyframe_insert('energy', frame=f)
    l.location = (-2.6, lerp(3.2, .5, ss(seg(f, 106, 136))), 1.8); aim(l, (0,0,1.5)); r.location = (2.7, lerp(3.0, .3, ss(seg(f, 112, 142))), 1.8); aim(r, (0,0,1.5)); fr.location = (lerp(3.8, -1.7, ss(seg(f, 122, 160))), -5.2, 2.4); aim(fr, (0,0,1.4))
    for o in (l, r, fr): o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_euler', frame=f)
    k = ss(seg(f, 90, 168)); rig.rotation_euler = (0,0,2*math.pi*ss(seg(f, 98, 160))); rig.keyframe_insert('rotation_euler', frame=f)
    p = math.sin(math.pi*seg(f, 96, 166)); c.location = (0, lerp(-9.2, -9.6, k)+2.8*p, lerp(1.75, 1.35, k)); aim(c, (0,0,lerp(1.5, 1.62, k)+.34*p)); c.data.lens = lerp(75, 50*1080/1080, k)
    c.keyframe_insert('location', frame=f); c.keyframe_insert('rotation_euler', frame=f); c.data.keyframe_insert('lens', frame=f); bg.inputs[1].keyframe_insert('default_value', frame=f); mx.inputs[0].keyframe_insert('default_value', frame=f); f += .5
fr_ = [int(x) for x in A.frames.split(':')] if A.frames else [F0, F1]
for f in ([fr_[0]] if len(fr_) == 1 else range(*fr_)):
    p = f'{A.out}/{f:04d}.png'
    if os.path.exists(p): continue
    q = time.time(); s.frame_set(f); s.render.filepath = p+'.tmp.png'; bpy.ops.render.render(write_still=True); os.replace(p+'.tmp.png', p); print(f'bottle {f} {time.time()-q:.1f}s', flush=True)

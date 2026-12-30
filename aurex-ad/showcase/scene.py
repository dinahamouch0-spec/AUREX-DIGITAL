"""AUREX DIGITAL website showcase: device plates (Blender Cycles) and screen tracking data.
usage: scene.py SHOT REC OUT [--frames a:b[:step]] [--scale 75] [--spp 10] [--track]
--track writes OUT/SHOT.json: the exact projection of every screen, so the comp can lay in native-resolution pixels."""
import sys, os, math, json, argparse, time
H0 = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H0, '..', 'scenes'))
from kit import *
import bpy
from mathutils import Vector
ap = argparse.ArgumentParser(); [ap.add_argument(a) for a in ('shot', 'rec', 'out')]
ap.add_argument('--frames'); ap.add_argument('--scale', type=int, default=75); ap.add_argument('--spp', type=int, default=10); ap.add_argument('--track', action='store_true')
A = ap.parse_args(); FPS = 30; SHUT = .45; A.rec = os.path.abspath(A.rec)
SHOTS = {'wake': (0, 78), 'store': (78, 150), 'product': (150, 222), 'showroom': (222, 294), 'specs': (294, 348), 'booking': (348, 438), 'tower': (438, 540),
         'before': (0, 88), 'after': (160, 222), 'detail': (222, 276), 'pair': (276, 390)}   # the transformation film
F0, F1 = SHOTS[A.shot]
cl = lambda x: max(0., min(1., x)); seg = lambda f, a, b: cl((f-a)/(b-a)); ss = lambda x: x*x*(3-2*x)
io = lambda x: 4*x**3 if x < .5 else 1-(-2*x+2)**3/2; out = lambda x, p=4: 1-(1-x)**p; inn = lambda x, p=3: x**p
lerp = lambda a, b, k: tuple(x+(y-x)*k for x, y in zip(a, b)) if isinstance(a, tuple) else a+(b-a)*k
bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
s = reset(1080, 1920, A.spp); s.view_settings.look = 'None'; s.view_settings.view_transform = 'Standard'
s.render.fps = FPS; s.render.resolution_percentage = A.scale; s.render.use_motion_blur = True; s.render.motion_blur_shutter = SHUT; s.render.use_persistent_data = True
s.cycles.max_bounces = 4; s.cycles.adaptive_threshold = .08; s.cycles.sample_clamp_direct = 10; s.cycles.sample_clamp_indirect = 3; s.cycles.denoising_prefilter = 'FAST'; s.render.image_settings.color_depth = '16'
alu = mat('alu', (.42,.42,.43), .26, 1); blk = mat('blk', (.004,.004,.004), .10, 0, coat=.6); rail = mat('rail', (.62,.60,.57), .16, 1)
box('floor', (0,8,-.05), (200,120,.1), mat('floor', (.006,.006,.007), .1, 0, bump=(.9,.05), rvar=(.45,.05,.2)))
SCR, KEYS = [], []
def outline(w, h, r): return [(cx+r*math.cos(math.radians(a0+i*7.5)), cz+r*math.sin(math.radians(a0+i*7.5))) for cx, cz, a0 in ((w/2-r,h-r,0),(-w/2+r,h-r,90),(-w/2+r,r,180),(w/2-r,r,270)) for i in range(13)]
def slab(w, h, d, r, m, bevel=.012):
    p = outline(w, h, r); n = len(p); return obj('slab', [(x,0,z) for x,z in p]+[(x,d,z) for x,z in p], [tuple(range(n-1,-1,-1)), tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)], m, bevel=bevel)
def device(kind, src, loc, rot=(0,0,0), stand=True, level=None, crisp=True):
    """kind d|m; src a recording; level(f) optional brightness of the panel."""
    e = bpy.data.objects.new('rig', None); bpy.context.collection.objects.link(e); e.location = loc; e.rotation_euler = rot
    w, h, r, y = (5.6, 3.5, .012, -.0075) if kind == 'd' else (1.36, 1.36*844/390, .2, -.0155)
    if kind == 'd':
        P = [slab(w+.16, h+.16, .11, .13, alu), slab(w+.10, h+.10, .02, .11, blk, .004)]; P[0].location = (0,.012,-.08); P[1].location = (0,-.004,-.05)
        if stand: P += [box('neck', (0,.32,-.05), (1.05,.07,2.2), alu, .02), box('foot', (0,.15,-1.02), (1.75,1.35,.05), alu, .02)]
    else:
        P = [slab(w+.14, h+.14, .15, .27, rail, .03), slab(w+.085, h+.085, .02, .243, blk, .004)]; P[0].location = (0,.012,-.07); P[1].location = (0,-.012,-.0425)
    o = outline(w, h, r); me = bpy.data.meshes.new('scr'); me.from_pydata([(a,0,b) for a,b in o], [], [tuple(range(len(o)-1,-1,-1))]); uv = me.uv_layers.new()
    for i, l in enumerate(me.loops): a, b = o[l.vertex_index]; uv.data[i].uv = (a/w+.5, b/h)
    m = bpy.data.materials.new('scr'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); n = nt.nodes.new; L = nt.links.new
    tx = n('ShaderNodeTexImage'); em = n('ShaderNodeEmission'); gl = n('ShaderNodeBsdfGlossy'); mx = n('ShaderNodeMixShader'); fr = n('ShaderNodeFresnel'); ou = n('ShaderNodeOutputMaterial')
    D = os.path.join(A.rec, src); fs = sorted(f for f in os.listdir(D) if f.startswith('b_')); im = bpy.data.images.load(os.path.join(D, fs[0])); tx.image = im; tx.extension = 'EXTEND'
    if len(fs) > 1: im.source = 'SEQUENCE'; a = int(fs[0][2:6]); u = tx.image_user; u.frame_start = a; u.frame_offset = a-1; u.frame_duration = len(fs); u.use_auto_refresh = True
    gl.inputs['Roughness'].default_value = .06; fr.inputs[0].default_value = 1.3
    L(tx.outputs[0], em.inputs[0]); L(fr.outputs[0], mx.inputs[0]); L(em.outputs[0], mx.inputs[1]); L(gl.outputs[0], mx.inputs[2]); L(mx.outputs[0], ou.inputs[0]); me.materials.append(m)
    sc = bpy.data.objects.new('scr', me); bpy.context.collection.objects.link(sc); sc.location = (0,y,0); P.append(sc)
    for p in P: p.parent = e
    SCR.append(dict(o=sc, w=w, h=h, r=r, src=src, em=em.inputs['Strength'], level=level, crisp=crisp)); return e
def strip(loc, target, size, watt, color=(1,.93,.82)): return area('strip', loc, target, size, watt, color)
c = camera((0,-10,2), (0,0,2), 40)
def look(loc, tar, lens, roll=0):
    q = (Vector(tar)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler('XYZ'); q.rotate_axis('Z', roll); c.location = loc; c.rotation_euler = q; c.data.lens = lens
def bake(fn, extra=()):
    f = F0-1
    while f <= F1+1:
        fn(f)
        for o, p in [(c,'location'),(c,'rotation_euler'),(c.data,'lens'),*extra]: o.keyframe_insert(p, frame=f)
        for q in SCR:
            if q['level']: q['em'].default_value = q['level'](f); q['em'].keyframe_insert('default_value', frame=f)
        f += .5
warm, cool = (1,.80,.55), (.86,.92,1)
if A.shot == 'wake':      # three dark phones; the light finds their edges, then they switch on
    lv = lambda a: (lambda f: ss(seg(f, a, a+9)))
    device('m', 'corvane-hm', (-1.80,.55,.09), (0,0,-.30), level=lv(33)); device('m', 'lowfire-hm', (1.80,.55,.09), (0,0,.30), level=lv(39)); device('m', 'serac-hm', (0,-.35,.09), level=lv(45))
    a = strip((-7,1.8,4), (0,0,1.5), (.3,7), 0, warm); b = strip((7,1.8,4), (0,0,1.5), (.3,7), 0, cool); t = strip((0,2.6,6.5), (0,0,2), (7,.4), 0); w = strip((-9,-9,5), (0,0,1.5), (1.2,7), 0)
    def fn(f):
        k = seg(f, 0, 62); p = inn(seg(f, 56, 78.5), 2.7); g = ss(seg(f, 0, 22))
        look(lerp((-1.5+1.5*ss(k), -11.6+.9*k, 1.7), (0,-2.0,1.66), p), lerp((0,0,2.75), (0,0,1.64), ss(seg(f, 54, 74))), 40)
        a.data.energy = 420*g; b.data.energy = 300*ss(seg(f, 8, 28)); t.data.energy = 210*ss(seg(f, 4, 26)); w.location = (lerp(-10, 9, ss(seg(f, 0, 60))), -9, 5); aim(w, (0,0,1.5)); w.data.energy = 260
    bake(fn, [(a.data,'energy'),(b.data,'energy'),(t.data,'energy'),(w,'location'),(w,'rotation_euler')])
if A.shot in ('store', 'product'):
    device('d', 'serac-d', (0,0,1.05), (0,0,.0)); strip((-2.5,-1.5,9), (0,0,1.5), (6,.6), 420); strip((-5.6,3.2,3), (0,0,2.4), (.35,6), 12, cool); strip((5.6,3.2,3), (0,0,2.4), (.35,6), 14, warm)
    if A.shot == 'store':  # match cut out of the phone: same gown, now on the desktop
        def fn(f): k = out(seg(f, 77, 112), 3.2); d = seg(f, 100, 151); look(lerp((.72,-2.9,2.55), (-2.4+1.5*ss(d), -11.4+1.5*ss(d), 2.5), k), lerp((.72,0,2.75), (0,0,2.45), k), 36, .0)
    else:                  # in close, across the product page
        def fn(f): k = ss(seg(f, 148, 224)); look(lerp((-.5,-5.0,3.35), (2.9,-4.35,1.85), k), lerp((.9,0,2.6), (1.42,0,2.15), k), 36, lerp(-.05, .05, k))
    bake(fn)
if A.shot == 'showroom':
    device('d', 'corvane-d', (0,0,1.05)); strip((2.5,-1.5,9), (0,0,1.5), (6,.6), 420); strip((-5.6,3.2,3), (0,0,2.4), (.35,6), 4, cool); strip((5.6,3.2,3), (0,0,2.4), (.35,6), 4, warm)
    def fn(f): k = seg(f, 221, 295); e = 1-out(seg(f, 219, 238), 3); a = lerp(-.62, .42, ss(k)); d = lerp(10.6, 9.8, k); look((d*math.sin(a)-5*e, -d*math.cos(a), lerp(1.25, 2.7, ss(k))), (-3*e, 0, 2.55), 36, .04*math.sin(a*2))
    bake(fn)
if A.shot == 'specs':
    r = device('m', 'corvane-m', (0,0,1.0), stand=False); strip((-3.6,2.0,3), (0,0,2.4), (.3,6), 40, cool); strip((3.6,2.0,3), (0,0,2.4), (.3,6), 40, warm); strip((0,2.4,7), (0,0,2.4), (5,.4), 120)
    def fn(f):
        k = ss(seg(f, 292, 350)); r.rotation_euler = (lerp(-.34, -.06, k), lerp(-.16, .03, k), lerp(.62, -.24, k)); r.location = (lerp(.15, 0, k), 0, 1.0); look((lerp(.5, -.2, k), lerp(-5.0, -4.15, k), lerp(1.7, 2.5, k)), (0, -.1, lerp(2.3, 2.42, k)), 38)
    bake(fn, [(r,'location'),(r,'rotation_euler')])
if A.shot == 'booking':
    r = device('m', 'lowfire-m', (.55,-3.1,.45), (-.03,0,-.12)); device('d', 'lowfire-d', (-.9,2.2,1.05), (0,0,.22), crisp=False); strip((3.8,-1.6,3), (.5,-3,1.8), (.3,6), 34, warm); strip((-3.2,-1.4,3), (.5,-3,1.8), (.3,6), 26, cool); strip((0,-1,8), (0,0,2), (6,.5), 260)
    c.data.dof.use_dof = True; c.data.dof.aperture_fstop = .22
    def fn(f):
        k = ss(seg(f, 346, 442)); e = 1-out(seg(f, 345, 366), 3); r.location = (.55, -3.1, .45+.04*math.sin(f*.05)); L = (lerp(-1.3, 1.15, k)+3.2*e, lerp(-9.1, -7.6, k), lerp(2.45, 2.42, k)); look(L, (lerp(.15, .5, k)+1.2*e, -3.1, lerp(2.45, 2.42, k)), 38); c.data.dof.focus_distance = (Vector((.55,-3.1,1.9))-Vector(L)).length
    bake(fn, [(r,'location'),(c.data.dof,'focus_distance')])
if A.shot == 'tower':     # all three, then the lights go out and leave an empty screen
    off = lambda a: (lambda f: 1-ss(seg(f, a, a+7)))
    for i, (n, yaw, x, a) in enumerate((('lowfire-hd', -.20,   .22, 476), ('corvane-hd', .20, -.22, 472), ('serac-hd', -.20, .22, 468))): device('d', n, (x, .25*i, .7+3.95*i), (0,0,yaw), stand=False, level=off(a))
    a = strip((-5.4,2.6,6), (0,0,6), (.35,13), 34, warm); b = strip((5.4,2.6,6), (0,0,6), (.35,13), 30, cool); strip((0,2.5,14.5), (0,0,6), (7,.4), 300); w = strip((-12,-12,7), (0,0,6), (1.6,11), 0)
    def fn(f):
        k = out(seg(f, 436, 474), 3); q = ss(seg(f, 470, 534)); look((lerp(3.4, -.5, k)+.5*q, lerp(-8.4, -13.4, k)+1.2*q, lerp(2.2, 6.3, k)), (lerp(.4, 0, k), 0, lerp(2.6, 6.45, k)), 32, lerp(.07, 0, k))
        a.data.energy = lerp(20, 60, q); b.data.energy = lerp(18, 50, q); w.location = (lerp(-14, 13, ss(seg(f, 470, 540))), -12, 7); aim(w, (0,0,6)); w.data.energy = 520*ss(seg(f, 468, 482))
    bake(fn, [(a.data,'energy'),(b.data,'energy'),(w,'location'),(w,'rotation_euler'),(w.data,'energy')])
if A.shot == 'before':    # push into the plain product photo until it fills the frame exactly as bottle.py starts
    device('d', 'before-d', (0,0,1.05)); strip((-2.5,-1.5,9), (0,0,1.5), (6,.6), 420); strip((-5.6,3.2,3), (0,0,2.4), (.35,6), 12, cool); strip((5.6,3.2,3), (0,0,2.4), (.35,6), 12, cool)
    px, pz = (400/1440-.5)*5.6, 1.05+3.5*(1-464.890625/900)
    def fn(f):
        k = seg(f, 0, 62); p = ss(seg(f, 48, 83)); d = math.exp(lerp(math.log(11.3-.5*k), math.log(1.848), p)); q = (d-1.848)/(11.3-.5*k-1.848); look((lerp(px, 0, q), -d-.0075, lerp(pz, 2.75, q)), (lerp(px, 0, q), 0, lerp(pz, 2.75, q)), 36)
    bake(fn)
if A.shot in ('after', 'detail'):
    device('d', 'after-d', (0,0,1.05)); strip((-2.5,-1.5,9), (0,0,1.5), (6,.6), 420); strip((-5.6,3.2,3), (0,0,2.4), (.35,6), 14, warm); strip((5.6,3.2,3), (0,0,2.4), (.35,6), 14, warm)
    def fn(f):
        if A.shot == 'after': k = ss(seg(f, 160, 200)); look((1.0*ss(seg(f, 176, 224)), -math.exp(lerp(math.log(5.608), math.log(11.2), k)), 2.8), (0,0,lerp(2.8, 2.62, k)), 36)
        else: k = ss(seg(f, 219, 279)); m = float(os.environ.get('SIDE', 1)); look(lerp((.35*m,-5.5,3.3), (2.85*m,-4.75,1.95), k), lerp((1.22*m,0,2.98), (1.48*m,0,2.80), k), 36, m*lerp(-.045, .045, k))   # SIDE=-1: the text column sits on the left
    bake(fn)
if A.shot == 'pair':      # the same bottle, twice
    off = lambda a: (lambda f: 1-ss(seg(f, a, a+8))); device('m', 'before-m', (-.92,.1,.09), (0,0,-.16), level=off(336)); device('m', 'after-m', (.92,-.1,.09), (0,0,.16), level=off(341))
    a = strip((-5,1.8,4), (0,0,1.5), (.3,7), 90, cool); b = strip((5,1.8,4), (0,0,1.5), (.3,7), 110, warm); strip((0,2.6,6.5), (0,0,2), (5,.4), 180)
    def fn(f): k = out(seg(f, 274, 312), 3); q = seg(f, 300, 390); look((lerp(2.6, .0, k)-.35*q, lerp(-6.4, -9.2, k)+.6*q, 1.75), (lerp(.6, 0, k), 0, lerp(1.7, 2.46, k)), 40, lerp(.05, 0, k)); b.data.energy = 110+140*ss(seg(f, 340, 360))
    bake(fn, [(b.data,'energy')])
os.makedirs(A.out, exist_ok=True)
if A.track:
    T = {}
    for f in range(F0, F1):
        T[f] = []
        for j in range(5):
            u = f+SHUT*((j+.5)/5-.5); s.frame_set(math.floor(u), subframe=u-math.floor(u)); dg = bpy.context.evaluated_depsgraph_get(); ce = c.evaluated_get(dg); V = ce.matrix_world.inverted()
            T[f].append(dict(lens=ce.data.lens, scr=[[list(map(list, V @ q['o'].evaluated_get(dg).matrix_world)), q['em'].default_value if q['level'] is None else q['level'](u)] for q in SCR]))
    json.dump(dict(meta=[dict(w=q['w'], h=q['h'], r=q['r'], src=q['src'], crisp=q['crisp']) for q in SCR], frames=T), open(f'{A.out}/{A.shot}.json', 'w')); print('tracked', A.shot); sys.exit()
fr = [int(x) for x in A.frames.split(':')] if A.frames else [F0, F1]
for f in ([fr[0]] if len(fr) == 1 else range(*fr)):
    p = f'{A.out}/{f:04d}.png'
    if os.path.exists(p): continue
    t = time.time(); s.frame_set(f); s.render.filepath = p+'.tmp.png'; s.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True); os.replace(p+'.tmp.png', p); print(f'{A.shot} {f} {time.time()-t:.1f}s', flush=True)

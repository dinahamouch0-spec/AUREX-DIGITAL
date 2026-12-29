"""AUREX DIGITAL launch film: path-traced plates (Blender Cycles).

usage: python film.py SHOT OUT_DIR [--frames a:b[:step]] [--scale 100] [--spp 32]
SHOT is one of: gate (0-3s)  type (3-6s)  gallery (6-10s)  edge (10-13s)  mark (12.8-15s)
Frame numbers are absolute film frames at 30 fps, so plates drop straight into the comp.
"""
import sys, os, math, argparse, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import bpy
from mathutils import Vector

ap = argparse.ArgumentParser()
ap.add_argument('shot'); ap.add_argument('out'); ap.add_argument('--frames'); ap.add_argument('--scale', type=int, default=100); ap.add_argument('--spp', type=int, default=16)
A = ap.parse_args()
ASSETS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
FPS = 30
RANGE = {'gate': (0, 92), 'type': (90, 182), 'gallery': (180, 304), 'edge': (300, 390), 'mark': (386, 450)}[A.shot]
S = .05

# ---------- time helpers ----------
def cl(x): return max(0., min(1., x))
def io(x, p=3): x = cl(x); return 4*x**3 if (x < .5 and p == 3) else (1-(-2*x+2)**3/2 if p == 3 else x*x*(3-2*x))
def ss(x): x = cl(x); return x*x*(3-2*x)
def out(x, p=4): return 1-(1-cl(x))**p
def inn(x, p=3): return cl(x)**p
def seg(t, a, b): return (t-a)/(b-a)
def lerp(a, b, k): return tuple(x+(y-x)*k for x, y in zip(a, b)) if isinstance(a, (tuple, list)) else a+(b-a)*k

bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
def bake(fn, step=.5):
    """fn(t) mutates the scene; key everything it returns as (owner, data_path)."""
    f = RANGE[0]-1
    while f <= RANGE[1]+1:
        for owner, path in fn(f/FPS): owner.keyframe_insert(path, frame=f)
        f += step

def cam_pose(c, loc, target, lens, roll=0):
    c.location = loc
    q = (Vector(target)-Vector(loc)).to_track_quat('-Z', 'Y')
    e = q.to_euler('XYZ'); e.rotate_axis('Z', roll); c.rotation_euler = e; c.data.lens = lens
CAMK = lambda c: [(c, 'location'), (c, 'rotation_euler'), (c.data, 'lens')]

def setup(look='AgX - Medium High Contrast', exposure=0., standard=False, blur=.5):
    s = reset(1080, 1920, A.spp, look=look, exposure=exposure)
    if standard: s.view_settings.look = 'None'; s.view_settings.view_transform = 'Standard'
    s.render.fps = FPS; s.render.resolution_percentage = A.scale
    s.render.use_motion_blur = True; s.render.motion_blur_shutter = blur
    s.render.use_persistent_data = True
    s.cycles.max_bounces = 5; s.cycles.adaptive_threshold = .06
    s.cycles.sample_clamp_direct = 12; s.cycles.sample_clamp_indirect = 4
    s.cycles.denoising_prefilter = 'FAST'
    s.render.image_settings.color_depth = '16'
    return s

def gold_mat(): return mat('gold', (.86,.60,.22), .3, 1, bump=(30,.012,(1,1,26)), rvar=(1.2,.285,.33))
def floor_mat(): return mat('floor', (.012,.012,.013), .12, 0, bump=(1.1,.10), rvar=(.45,.05,.26))
WARM = (1,.80,.52)

# ---------- 0-3s: the monogram as a gate ----------
def gate():
    setup()
    gold = gold_mat(); steel = mat('steel', (.05,.048,.045), .3, 1, bump=(3,.05), rvar=(2,.24,.42))
    prism('outer', OUTER, S, 0, 1.1, gold, .025); prism('inner', INNER, S, 0, 1.1, gold, .025)
    N, G = 11, 2.5
    for i in range(1, N): prism(f'f{i}', OUTER, S, i*G, i*G+.7, steel, .02)
    box('floor', (0,15,-.05), (120,120,.1), floor_mat())
    key = area('key', (6,-17,13), (0,0,4), (13,7), 0, (1,.93,.82))
    side = area('side', (-9,-9,7), (0,0,3.5), (1.4,9), 0, (1,.93,.82))
    rim = area('rim', (11,3,5), (0,.5,3), (1,10), 0, (.86,.92,1))
    slots = []
    for i in range(1, N):
        y = i*G-.9
        for sx in (-1, 1): slots.append((i, area('s', (sx*3.7,y,.12), (0,y,3.6), (.25,1), 0, WARM)))
        slots.append((i, area('t', (0,y,7.), (0,y,0), (.5,.35), 0, WARM)))
    for _, l in slots: l.visible_camera = False
    c = camera((0,-20,1.4), (0,0,3), 30)
    def fn(t):
        # A single raking light travels across the brushed face, then the room comes up behind it.
        k = seg(t, 0, 1.5); x = lerp(-15, -7.5, out(k, 3)); side.location = (x, -5.5-3.5*out(k), 7); aim(side, (0,0,3.5))
        side.data.energy = 1500*out(seg(t, -.25, .5), 2)*(1-.45*ss(seg(t, .8, 1.8)))
        rim.data.energy = 1500*ss(seg(t, .05, .9)); key.data.energy = 1300*ss(seg(t, .35, 1.6))
        K = [(o, p) for o, p in ((side,'location'),(side,'rotation_euler'),(side.data,'energy'),(rim.data,'energy'),(key.data,'energy'))]
        for i, l in slots:
            l.data.energy = (32*(1-ss(seg(t, 2.2, 2.7))) if l.name.startswith('t') else 60)*ss(seg(t, .5+i*.11, 1.0+i*.11)); K.append((l.data, 'energy'))
        # Slow push, then the plunge over the inner peak and down the nave.
        p = inn(seg(t, 2.02, 3.1), 2.6); drift = lerp(-20.5, -18.2, ss(seg(t, -.4, 2.6)))
        y = lerp(drift, 23.5, p); z = lerp(1.25, 4.35, ss(seg(t, 1.75, 2.72))); sx = lerp(-.9, 0, ss(seg(t, 0, 2.5)))
        cam_pose(c, (sx, y, z), (lerp(sx*.6, 0, p), y+20, lerp(5.6, 4.1, ss(seg(t, 1.75, 2.75)))), lerp(30, 21, ss(seg(t, 2.1, 2.9))), .22*inn(seg(t, 2.3, 3.1), 2))
        return K+CAMK(c)
    bake(fn)

# ---------- 3-6s: type cast in metal ----------
def type_():
    setup()
    metal = mat('metal', (.80,.79,.77), .22, 1, bump=(40,.006,(1,40,1)), rvar=(1.5,.2,.27))
    gold = gold_mat()
    font = bpy.data.fonts.load(os.path.join(ASSETS, 'aurex-sans-wide.ttf')); W = 8.6; z = 0; rows = {}
    def line(txt, m, width=None, height=None):
        cu = bpy.data.curves.new(txt, 'FONT'); cu.body = txt; cu.font = font; cu.size = 1; cu.space_character = .955
        cu.extrude = .11; cu.bevel_depth = .009; cu.bevel_resolution = 2; cu.resolution_u = 24
        o = bpy.data.objects.new(txt, cu); bpy.context.collection.objects.link(o); cu.materials.append(m)
        bpy.context.view_layer.update(); xs = [v[0] for v in o.bound_box]; ys = [v[1] for v in o.bound_box]
        k = width/(max(xs)-min(xs)); o.scale = (k, k, 1.6); o.rotation_euler = (math.pi/2, 0, 0)
        return o, k, min(xs)*k, min(ys)*k, max(ys)*k
    # stacked from the bottom, all lines set to one measure
    for txt in ('ATTENTION.', 'COMMANDS', 'DESIGN THAT'):
        body = txt.rstrip('.')
        o, k, x0, y0, y1 = line(txt, metal, W)
        o.location = (-W/2-x0, 0, z-y0); rows[txt] = (z+(y1-y0)/2, y1-y0); z += y1-y0+.30
    H = z-.30
    box('floor', (0,4,-1.13), (90,90,.1), floor_mat())
    # Flat faces only mirror what stands behind the camera, so the lighting is a moving wall of soft light.
    wall = area('wall', (0,-15,4), (0,0,2), (9.5,5.6), 0, (1,.975,.94))
    tube = area('tube', (0,-8,9), (0,0,1), (12,.5), 900, (1,.95,.88))
    rimL = area('rl', (-9,1.5,3), (0,.2,2), (.8,8), 900, (1,.78,.45)); rimR = area('rr', (9,1.5,3), (0,.2,2), (.8,8), 700, (.86,.92,1))
    c = camera((0,-10,2), (0,0,2), 40)
    zd, zc, za = rows['DESIGN THAT'][0], rows['COMMANDS'][0], rows['ATTENTION.'][0]
    # centre of the O counter in ATTENTION.
    ox = float(os.environ.get('OX', 2.40))
    def fn(t):
        k = io(seg(t, 3.45, 4.35)); d = seg(t, 2.95, 4.2)
        near = (lerp(-3.7, .4, ss(d)*.9+.1*d), -3.5+.2*d, zd-.5); ntar = (near[0]+1.15, 0, zd-.08)
        far = (lerp(-3.4, 1.0, ss(seg(t, 3.9, 6.1))), lerp(-16.6, -15.7, ss(seg(t, 4.1, 5.9))), H/2-.7); ftar = (0, 0, H/2-.1)
        p = inn(seg(t, 5.42, 6.06), 2.8)
        loc = lerp(near, far, k); tar = lerp(ntar, ftar, k)
        loc = lerp(loc, (ox, 1.6, za), p); tar = lerp(tar, (ox, 3 if p > 0 else 0, za), ss(seg(t, 5.42, 5.95)))
        if p > 0: tar = (tar[0], max(tar[1], loc[1]+3), tar[2])
        cam_pose(c, loc, tar, 32+4*0, lerp(-.10, 0, k))
        wx = lerp(-13, 1.5, out(seg(t, 3.0, 4.75), 2)); wall.location = (wx, -15, 5.3); aim(wall, (wx*.35, 0, 2)); wall.data.energy = lerp(1300, 2150, ss(seg(t, 3.3, 4.7)))*(1-ss(seg(t, 5.7, 6.0))*.5)
        tube.location = (lerp(-4, 3, seg(t, 3, 6)), -8, 9)
        return CAMK(c)+[(wall,'location'),(wall,'rotation_euler'),(wall.data,'energy'),(tube,'location')]
    bake(fn)

# ---------- 6-10s: the portfolio, on real screens ----------
STATIONS = (('serac', 0., 0.42, (.80,.90,.93)), ('corvane', 10.5, -0.40, (.9,.95,1.)), ('lowfire', 21., 0.30, (1.,.36,.14)))
def screen(name, img, w, h):
    """An emissive plane playing a pre-rendered scroll (see screens.py)."""
    o = obj(name, [(-w/2,0,0),(w/2,0,0),(w/2,0,h),(-w/2,0,h)], [(0,1,2,3)])
    uv = o.data.uv_layers.new(); 
    for i, p in enumerate(((0,0),(1,0),(1,1),(0,1))): uv.data[i].uv = p
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    im = bpy.data.images.load(os.path.join(ASSETS, 'screens', img)); im.source = 'SEQUENCE'
    n = nt.nodes.new; uvn = n('ShaderNodeUVMap'); tx = n('ShaderNodeTexImage'); em = n('ShaderNodeEmission'); gl = n('ShaderNodeBsdfGlossy'); mx = n('ShaderNodeMixShader'); fr = n('ShaderNodeFresnel'); ou = n('ShaderNodeOutputMaterial')
    tx.image = im; tx.interpolation = 'Cubic'; tx.extension = 'EXTEND'
    first = int(img[-8:-4]); u = tx.image_user; u.frame_start = first; u.frame_duration = 400; u.frame_offset = first-1; u.use_auto_refresh = True
    gl.inputs['Roughness'].default_value = .06; fr.inputs[0].default_value = 1.3
    L = nt.links.new; L(uvn.outputs[0], tx.inputs[0]); L(tx.outputs[0], em.inputs[0]); L(fr.outputs[0], mx.inputs[0]); L(em.outputs[0], mx.inputs[1]); L(gl.outputs[0], mx.inputs[2]); L(mx.outputs[0], ou.inputs[0])
    o.data.materials.append(m); return o

def rounded(name, w, h, d, r, m, bevel=.012):
    pts = []
    for cx, cz, a0 in ((w/2-r, h-r, 0), (-w/2+r, h-r, 90), (-w/2+r, r, 180), (w/2-r, r, 270)):
        for i in range(13): a = math.radians(a0+i*7.5); pts.append((cx+r*math.cos(a), cz+r*math.sin(a)))
    n = len(pts); v = [(x, 0, z) for x, z in pts]+[(x, d, z) for x, z in pts]
    f = [tuple(range(n-1, -1, -1)), tuple(range(n, 2*n))]+[(i, (i+1)%n, n+(i+1)%n, n+i) for i in range(n)]
    return obj(name, v, f, m, bevel=bevel, seg=3)

def gallery():
    s = setup(standard=True, blur=.45)
    alu = mat('alu', (.42,.42,.43), .26, 1, rvar=(3,.22,.3)); blk = mat('blk', (.004,.004,.004), .12, 0, coat=.5); rail = mat('rail', (.62,.61,.60), .16, 1)
    gold = mat('g', (.80,.55,.18), .22, 1)
    box('floor', (10,8,-.05), (200,120,.1), mat('floor', (.006,.006,.007), .1, 0, bump=(.9,.05), rvar=(.45,.05,.2)))
    items = []
    for slug, x, yaw, tint in STATIONS:
        W, Hh = 5.6, 3.5; base = 1.05
        parts = [rounded('body', W+.16, Hh+.16, .11, .13, alu)]; parts[0].location = (0,.012,-.08)
        g = rounded('glass', W+.10, Hh+.10, .02, .11, blk, .004); g.location = (0,-.004,-.05); parts.append(g)
        first = min(f for f in os.listdir(os.path.join(ASSETS, 'screens')) if f.startswith(f'{slug}-desk_'))[-8:-4]
        d = screen('desk', f'{slug}-desk_{first}.jpg', W, Hh); d.location = (0,-.0075,0); parts.append(d)
        neck = box('neck', (0,.32,-.05), (1.05,.07,2.2), alu, .02); foot = box('foot', (0,.15,-base+.03), (1.75,1.35,.05), alu, .02); parts += [neck, foot]
        e = bpy.data.objects.new('rig', None); bpy.context.collection.objects.link(e); e.location = (x, 0, base); e.rotation_euler = (0,0,yaw)
        for p in parts: p.parent = e
        pw, ph = 1.36, 1.36*844/390
        P = [rounded('pb', pw+.14, ph+.14, .15, .27, rail, .03), rounded('pg', pw+.085, ph+.085, .02, .243, blk, .004)]
        P[0].location = (0,.012,-.07); P[1].location = (0,-.012,-.0425)
        # rounded screen
        pd = screen('phone', f'{slug}-phone_{first}.jpg', pw, ph); pd.location = (0,-.0155,0)
        r = .2; pts = []
        for cx, cz, a0 in ((pw/2-r, ph-r, 0), (-pw/2+r, ph-r, 90), (-pw/2+r, r, 180), (pw/2-r, r, 270)):
            for i in range(13): a = math.radians(a0+i*7.5); pts.append((cx+r*math.cos(a), cz+r*math.sin(a)))
        me = bpy.data.meshes.new('ps'); me.from_pydata([(a, 0, b) for a, b in pts], [], [tuple(range(len(pts)-1, -1, -1))]); uv = me.uv_layers.new()
        for li, lo in enumerate(me.loops): a, b = pts[lo.vertex_index]; uv.data[li].uv = (a/pw+.5, b/ph)
        me.materials.append(pd.data.materials[0]); pd.data = me; P.append(pd)
        pe = bpy.data.objects.new('prig', None); bpy.context.collection.objects.link(pe)
        side = 1 if yaw > 0 else -1; pe.location = (x+side*1.55, -2.5, .11); pe.rotation_euler = (math.radians(-5), 0, -yaw*.62)
        for p in P: p.parent = pe
        items.append(pe)
        area('top', (x-side*2.5, -1.5, 9), (x, 0, 1.5), (6,.6), 420, (1,.97,.93)); area('edge', (x+side*5.25, 3.4, 3), (x, 0, 2.4), (.4,6), 13, (1,.9,.74)); area('edge2', (x-side*5.25, 3.4, 3), (x, 0, 2.4), (.4,6), 10, (.88,.93,1))
    c = camera((0,-14,3), (0,0,3), 32)
    cut = (7.33, 8.66)
    def fn(t):
        K = []
        u = io(seg(t, cut[0]-.22, cut[0]+.22))+io(seg(t, cut[1]-.22, cut[1]+.22)); cx = 10.5*u
        ent = 1-out(seg(t, 5.95, 6.75), 4); ex = inn(seg(t, 9.72, 10.12), 2.6)
        t0 = (6.0, 7.33, 8.66)[min(2, int(round(u)))]; h = seg(t, t0-.2, t0+1.5); sgn = (1, -1, 1)[min(2, int(round(u)))]
        orbit = 0
        for i, st in enumerate((6.0, 7.33, 8.66)):   # continuous blend of three slow arcs
            w = max(0, 1-abs(u-i)); orbit += w*(1, -1, 1)[i]*lerp(-1.6, .9, seg(t, st-.2, st+1.5))
        push = sum(max(0, 1-abs(u-i))*lerp(0, .95, seg(t, st-.2, st+1.5)) for i, st in enumerate((6.0, 7.33, 8.66)))
        swing = math.sin(math.pi*(u % 1)) if 0 < u < 2 else 0
        loc = (cx+orbit+13*ex, -11.9+push-13*ent-1.6*swing, 3.35-.35*math.sin(u*1.4)+2.*ent); tar = (cx+.1*orbit+15*ex, 0, 2.35)
        cam_pose(c, loc, tar, 34, .05*swing*(1 if u < 1 else -1)); K += CAMK(c)
        for pe, st in zip(items, (6.0, 7.33, 8.66)):
            pe.location[2] = .21+.05*math.sin((t-st)*1.6); K.append((pe, 'location'))
        return K
    bake(fn)

# ---------- 10-13s: the edge of the mark, very close ----------
def edge():
    setup()
    gold = gold_mat(); steel = mat('steel', (.05,.048,.045), .3, 1, bump=(3,.05), rvar=(2,.24,.42))
    for i in range(7): prism(f'f{i}', OUTER, S, i*1.5, i*1.5+.5, gold if i == 0 else steel, .02)
    rim = area('rim', (7,-2.5,8), (1.5,0,4), (.7,9), 900, (1,.9,.74)); low = area('low', (-5,-4,.5), (0,0,4), (4,.4), 120, (.86,.92,1))
    for i in range(1, 7): area('s', (0, i*1.5-.5, 1.2), (1.5, i*1.5-.5, 5), (.3,.8), 26, WARM)
    c = camera((0,-6,5), (0,0,5), 40)
    def fn(t):
        k = seg(t, 10, 13); e = 1-out(seg(t, 9.95, 10.8), 4); p = inn(seg(t, 12.5, 13.05), 2.6)
        cam_pose(c, (lerp(-2.6, -1.5, k)-4*e, -7.4+.9*k+4.5*p, lerp(2.6, 3.5, k)+p*1.0), (lerp(.2, .75, k)-4*e, 0, lerp(3.3, 4.2, k)), 34, .06-.05*k)
        rim.location = (lerp(8.5, 5.5, ss(k)), -2.5, lerp(5, 9, ss(k))); aim(rim, (1.5,0,4))
        return CAMK(c)+[(rim,'location'),(rim,'rotation_euler')]
    bake(fn)

# ---------- 13-15s: out through the gate, and it is the logo ----------
def mark():
    setup()
    gold = gold_mat()
    prism('outer', OUTER, S, 0, 1.0, gold, .02); prism('inner', INNER, S, 0, 1.0, gold, .02)
    key = area('key', (0,-22,14), (0,0,3.8), (15,8), 0, (1,.93,.82)); sweep = area('sweep', (-12,-8,5), (0,0,3.8), (1.6,10), 0, (1,.95,.86)); rim = area('rim', (10,4,6), (0,.5,3.8), (1,10), 900, (.9,.94,1))
    c = camera((0,-30,3.8), (0,0,3.8), 40)
    def fn(t):
        k = out(seg(t, 12.8, 13.95), 3.4); d = lerp(-1.6, 78, k)       # distance in front of the face
        # long lens at rest, so the solid settles into the flat official mark
        vis = lerp(5.2, 17.6, k); lens = max(16, abs(d)*36/(vis*1920/1080)) if d > 3 else 16
        z = lerp(4.5, 1.9, k); cam_pose(c, (0, -d, z), (0, -d+10, z), lens, .18*(1-k))
        sweep.location = (lerp(-14, 13, ss(seg(t, 13.0, 14.7))), -7, 6); aim(sweep, (0,0,3.8)); sweep.data.energy = 420*math.sin(math.pi*cl(seg(t, 12.8, 14.9)))
        key.data.energy = lerp(1200, 4200, ss(seg(t, 12.9, 13.9)))
        return CAMK(c)+[(sweep,'location'),(sweep,'rotation_euler'),(sweep.data,'energy'),(key.data,'energy')]
    bake(fn)

{'gate': gate, 'type': type_, 'gallery': gallery, 'edge': edge, 'mark': mark}[A.shot]()
os.makedirs(A.out, exist_ok=True)
fr = [int(x) for x in A.frames.split(':')] if A.frames else [RANGE[0], RANGE[1]]
frames = [fr[0]] if len(fr) == 1 else range(fr[0], fr[1], fr[2] if len(fr) > 2 else 1)
sc = bpy.context.scene; sc.render.image_settings.file_format = 'PNG'
for f in frames:
    p = os.path.join(A.out, f'{A.shot}_{f:04d}.png')
    if os.path.exists(p): continue
    t = time.time(); sc.frame_set(f); sc.render.filepath = p+'.tmp.png'; bpy.ops.render.render(write_still=True); os.replace(p+'.tmp.png', p)
    print(f'{A.shot} {f} {time.time()-t:.1f}s', flush=True)

"""Shared Blender helpers for the AUREX renders. Run with Python + `pip install bpy`."""
import bpy, math
from mathutils import Vector

# Monogram geometry, traced from the official logo (192 x 151.6 units).
OUTER = [(96,0),(192,151.6),(169.4,151.6),(96,35.8),(22.6,151.6),(0,151.6)]
INNER = [(96,81.6),(140.3,151.6),(118.7,151.6),(96,115.8),(73.3,151.6),(51.7,151.6)]

def reset(w, h, spp, threads=0, exposure=0.0, look='AgX - Medium High Contrast', world=(0,0,0), ws=0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = spp
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.02
    s.cycles.use_denoising = True
    s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.cycles.max_bounces = 8
    s.cycles.sample_clamp_indirect = 6
    s.cycles.caustics_reflective = False
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.resolution_percentage = 100
    if threads:
        s.render.threads_mode = 'FIXED'; s.render.threads = threads
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = look
    s.view_settings.exposure = exposure
    wd = bpy.data.worlds.new('w'); s.world = wd
    try: wd.use_nodes = True
    except Exception: pass
    bg = next((n for n in wd.node_tree.nodes if n.type == 'BACKGROUND'), None)
    if bg is None:
        bg = wd.node_tree.nodes.new('ShaderNodeBackground'); o = wd.node_tree.nodes.new('ShaderNodeOutputWorld')
        wd.node_tree.links.new(bg.outputs[0], o.inputs[0])
    bg.inputs[0].default_value = (*world, 1); bg.inputs[1].default_value = ws
    return s

def mat(name, color=(.8,.8,.8), rough=.5, metal=0, coat=0, trans=0, emit=None, es=0, sheen=0, bump=None, rvar=None, aniso=0, ior=1.45):
    """bump=(scale, strength, (sx,sy,sz)); rvar=(scale, lo, hi, (sx,sy,sz)) roughness variation."""
    m = bpy.data.materials.new(name)
    try: m.use_nodes = True
    except Exception: pass
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = .04
    b.inputs['Transmission Weight'].default_value = trans
    b.inputs['Sheen Weight'].default_value = sheen
    b.inputs['Anisotropic'].default_value = aniso
    b.inputs['IOR'].default_value = ior
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = es
    def noise(scale, sc, detail=6):
        tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); n = nt.nodes.new('ShaderNodeTexNoise')
        mp.inputs['Scale'].default_value = sc; n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail
        nt.links.new(tc.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs['Vector']); return n
    if bump:
        n = noise(bump[0], bump[2] if len(bump) > 2 else (1,1,1)); bp = nt.nodes.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = bump[1]; bp.inputs['Distance'].default_value = .02
        nt.links.new(n.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    if rvar:
        n = noise(rvar[0], rvar[3] if len(rvar) > 3 else (1,1,1)); r = nt.nodes.new('ShaderNodeMapRange')
        r.inputs[1].default_value = .35; r.inputs[2].default_value = .65; r.inputs[3].default_value = rvar[1]; r.inputs[4].default_value = rvar[2]
        nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Roughness'])
    return m

def obj(name, verts, faces, m=None, smooth=False, bevel=0, seg=3, sub=0):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if m: me.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.harden_normals = False
    if sub:
        s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    return o

def prism(name, pts, scale, y0, y1, m, bevel=.01, base=151.6, cx=96):
    """Extrude a logo outline along +Y, standing on z=0 and centred on x=0."""
    P = [((x-cx)*scale, (base-y)*scale) for x, y in pts]; n = len(P)
    v = [(x, y0, z) for x, z in P] + [(x, y1, z) for x, z in P]
    f = [tuple(range(n)), tuple(range(2*n-1, n-1, -1))] + [(i, n+i, n+(i+1)%n, (i+1)%n) for i in range(n)]
    return obj(name, v, f, m, bevel=bevel)

def box(name, c, d, m, bevel=0, seg=3):
    x,y,z = c; a,b,h = d[0]/2, d[1]/2, d[2]/2
    v = [(x+i*a, y+j*b, z+k*h) for i in (-1,1) for j in (-1,1) for k in (-1,1)]
    f = [(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    return obj(name, v, f, m, bevel=bevel, seg=seg)

def lathe(name, prof, m, loc=(0,0,0), n=96):
    """Revolve [(r,z)...] around Z."""
    v = [(r*math.cos(2*math.pi*j/n)+loc[0], r*math.sin(2*math.pi*j/n)+loc[1], z+loc[2]) for r, z in prof for j in range(n)]
    k = len(prof)
    f = [(i*n+j, i*n+(j+1)%n, (i+1)*n+(j+1)%n, (i+1)*n+j) for i in range(k-1) for j in range(n)]
    return obj(name, v, f, m, smooth=True)

def aim(o, target):
    o.rotation_euler = (Vector(target)-o.location).to_track_quat('-Z', 'Y').to_euler()

def area(name, loc, target, size, power, color=(1,1,1), spread=180):
    l = bpy.data.lights.new(name, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power; l.color = color
    l.spread = math.radians(spread)
    o = bpy.data.objects.new(name, l); o.location = loc; bpy.context.collection.objects.link(o); aim(o, target)
    return o

def camera(loc, target, lens, shift=(0,0), fstop=None, focus=None):
    c = bpy.data.cameras.new('c'); c.lens = lens; c.shift_x, c.shift_y = shift
    if fstop:
        c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = (Vector(focus or target)-Vector(loc)).length
    o = bpy.data.objects.new('c', c); o.location = loc; bpy.context.collection.objects.link(o); aim(o, target)
    bpy.context.scene.camera = o
    return o

def render(path):
    s = bpy.context.scene; s.render.image_settings.file_format = 'PNG'; s.render.filepath = path
    bpy.ops.render.render(write_still=True)

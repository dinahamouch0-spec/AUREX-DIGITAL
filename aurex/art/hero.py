"""Hero: the monogram as a nave. One image per light so the browser can mix them.
usage: hero.py OUT (wide|tall) WIDTH SPP [pass ...]"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
out, shape, W, spp = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); want = sys.argv[5:]
H = int(W*9/16) if shape == 'wide' else int(W*1.5)
s = reset(W, H, spp, threads=int(os.environ.get('T', 0)))
S = .05  # 151.6 units -> 7.6 m
gold = mat('gold', (.86,.60,.22), .3, 1, bump=(30,.012,(1,1,26)), rvar=(1.2,.285,.33))
steel = mat('steel', (.05,.048,.045), .3, 1, bump=(3,.05), rvar=(2,.24,.42))
floor = mat('floor', (.012,.012,.013), .12, 0, bump=(1.1,.12), rvar=(.45,.05,.3)); 
prism('outer', OUTER, S, 0, 1.1, gold, .025)
prism('inner', INNER, S, 0, 1.1, gold, .025)
N = 11; GAP = 2.5
for i in range(1, N): prism(f'f{i}', OUTER, S, i*GAP, i*GAP+.7, steel, .02)
box('floor', (0,15,-.05), (120,120,.1), floor)
box('back', (0,60,20), (120,.2,60), mat('back', (.01,.01,.01), .9))
warm = (1,.80,.52); L = {}
def add(k, *a, **q): L.setdefault(k, []).append(area(k, *a, **q))
# key: tall softbox, front left, raking across the brushed faces
add('key', (6,-17,13), (0,0,4), (13,7), 1500, (1,.93,.82))
add('key', (-9,-9,7), (0,0,3.5), (2.2,9), 700, (1,.93,.82))
add('key', (3,-2,13), (0,3,0), (10,1.5), 500, (1,.9,.75))
# rim: right-hand edge light, cool against the gold
add('rim', (11,3,5), (0,.5,3), (1,10), 1500, (.86,.92,1))
add('rim', (7.5,-7,.8), (1,0,2.5), (4,.5), 260, (1,.86,.66))
# near / far: slots of light between the frames
for k, r in (('near', (1,2,3)), ('mid', (4,5,6)), ('far', (7,8,9,10))):
    for i in r:
        y = i*GAP-.9
        add(k, (0,y,7.0), (0,y,0), (.5,.35), 130, warm)
        for sx in (-1,1): add(k, (sx*3.7,y,.12), (0,y,3.6), (.25,1), 60, warm)
add('far', (0,N*GAP+3,3), (0,0,2.2), (5,5), 1400, (1,.84,.6))
if shape == 'wide': camera((-3.0,-13.5,1.25), (-3.0,0,1.25), 27, shift=(-.015,.135))
else: camera((-1.6,-14.5,1.3), (-1.6,0,1.3), 30, shift=(.09,-.10))
if 'depth' in want:   # distance matte that drives the parallax shader
    m = bpy.data.materials.new('d')
    try: m.use_nodes = True
    except Exception: pass
    n = m.node_tree; n.nodes.clear(); cd = n.nodes.new('ShaderNodeCameraData'); mr = n.nodes.new('ShaderNodeMapRange'); em = n.nodes.new('ShaderNodeEmission'); o = n.nodes.new('ShaderNodeOutputMaterial')
    mr.inputs[1].default_value = 3; mr.inputs[2].default_value = 42; mr.inputs[3].default_value = 1; mr.inputs[4].default_value = 0
    n.links.new(cd.outputs['View Distance'], mr.inputs[0]); n.links.new(mr.outputs[0], em.inputs[0]); n.links.new(em.outputs[0], o.inputs[0])
    bpy.context.view_layer.material_override = m; s.cycles.samples = 16; s.cycles.use_denoising = False
    s.view_settings.view_transform = 'Raw'; s.view_settings.look = 'None'; render(f'{out}-{shape}-depth.png'); sys.exit()
for k in ('key','rim','near','mid','far','all'):
    if want and k not in want: continue
    for n, ls in L.items():
        for l in ls: l.hide_render = (k != 'all' and n != k)
    render(f'{out}-{shape}-{k}.png')

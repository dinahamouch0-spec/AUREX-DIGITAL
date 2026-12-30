"""Four fictional products for the transformation series: photographs and the relighting shot. Same camera contract as transform/bottle.py.
usage: products.py (ring|cup|house|serum) (flat|hero|phone|still|shot) OUT [--frames a:b[:c]] [--scale 100] [--spp 48]"""
import sys, os, math, random, argparse, time
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(D, '..', 'scenes'))
from kit import *
import bpy
from mathutils import Vector
ap = argparse.ArgumentParser(); [ap.add_argument(a) for a in ('p', 'what', 'out')]; ap.add_argument('--frames'); ap.add_argument('--scale', type=int, default=100); ap.add_argument('--spp', type=int, default=48); A = ap.parse_args()
cl = lambda x: max(0., min(1., x)); seg = lambda f, a, b: cl((f-a)/(b-a)); ss = lambda x: x*x*(3-2*x); lerp = lambda a, b, k: tuple(x+(y-x)*k for x, y in zip(a, b)) if isinstance(a, tuple) else a+(b-a)*k
SIZE = dict(flat=(960,1200), hero=(2880,1800), phone=(1170,1500), still=(1600,1800), shot=(1080,1920))[A.what]; random.seed(4)
s = reset(*SIZE, A.spp); C = s.cycles; s.view_settings.look = 'AgX - Medium High Contrast'; s.render.resolution_percentage = A.scale; s.render.fps = 30; s.render.use_persistent_data = True
C.max_bounces = C.transmission_bounces = 12; C.transparent_max_bounces = 10; C.adaptive_threshold = .04; C.denoising_prefilter = 'FAST'; C.sample_clamp_indirect = 5
bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
rig = bpy.data.objects.new('rig', None); bpy.context.collection.objects.link(rig)
def on(o, *r): o.parent = rig; return o
pbr = lambda m: next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); out_ = lambda m: next(n for n in m.node_tree.nodes if n.type == 'OUTPUT_MATERIAL')
bg = next(x for x in s.world.node_tree.nodes if x.type == 'BACKGROUND')
def text(t, size, z, y, font, m, space=1.1):
    cu = bpy.data.curves.new(t, 'FONT'); cu.body = t; cu.font = bpy.data.fonts.load(os.path.join(D, 'fonts', font)); cu.size = size; cu.align_x = 'CENTER'; cu.extrude = .002; cu.space_character = space; o = bpy.data.objects.new(t, cu); bpy.context.collection.objects.link(o); o.rotation_euler = (math.pi/2,0,0); o.location = (0,y,z); cu.materials.append(m); return on(o)
def torus(R, r, m, z, n=160, k=28, flat=1):
    v = [((R+r*math.cos(b))*math.cos(a), flat*r*math.sin(b), z+(R+r*math.cos(b))*math.sin(a)) for a in (2*math.pi*i/n for i in range(n)) for b in (2*math.pi*j/k for j in range(k))]
    return on(obj('band', v, [(i*k+j, i*k+(j+1)%k, ((i+1)%n)*k+(j+1)%k, ((i+1)%n)*k+j) for i in range(n) for j in range(k)], m, smooth=True))
def gem(c, R, m, up=(0,0,1)):       # round brilliant, 57 facets
    ring = lambda r, z, o, n: [(r*R*math.cos(2*math.pi*(i+o)/n), r*R*math.sin(2*math.pi*(i+o)/n), z*R) for i in range(n)]
    v = ring(.56,.33,0,8)+ring(.80,.185,.5,8)+ring(1,.02,0,16)+ring(1,-.02,0,16)+ring(.36,-.58,.5,8)+[(0,0,-.88*R)]; T,St,G,B,L,K = 0,8,16,32,48,56; f = [tuple(range(8))]
    for i in range(8):
        j = (i+1)%8; f += [(T+i,St+i,T+j), (T+i,St+(i-1)%8,G+2*i,St+i), (St+i,G+2*i,G+2*i+1), (St+i,G+2*i+1,G+(2*i+2)%16), (L+i,B+2*i+1,B+2*i), (L+i,B+(2*i+2)%16,B+2*i+1), (L+(i-1)%8,L+i,B+2*i), (L+(i-1)%8,K,L+i)]
    f += [(G+i,B+i,B+(i+1)%16,G+(i+1)%16) for i in range(16)]; o = obj('gem', v, f, m); o.location = c; o.rotation_euler = Vector(up).to_track_quat('Z','Y').to_euler(); return on(o)
white = mat('white', (.93,.93,.93), .6); Z = {}   # Z: what each product hands to the shot
def mixfade(m):     # lets a surface dissolve away: returns the keyable socket
    nt = m.node_tree; tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(pbr(m).outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out_(m).inputs[0]); mx.inputs[0].default_value = 0; return mx.inputs[0]
def leaves(loc, tar, n=26, w=1.6):   # a branch in front of the sun, for moving shadows
    g = bpy.data.objects.new('g', None); bpy.context.collection.objects.link(g); g.location = loc; m = mat('leaf', (.02,.02,.02), .8)
    for i in range(n):
        a = i/n; L = .75+.5*random.random(); W = .10+.05*random.random(); x = (a-.5)*w*2; sg = (-1)**i; pt = [(0,0),(.3*L,W),(.65*L,W*.8),(L,0),(.65*L,-W*.8),(.3*L,-W)]; th = sg*(1.0+.35*random.random()); o = obj('l', [(x+p*math.cos(th)-q*math.sin(th), 0, p*math.sin(th)+q*math.cos(th)+.25*math.sin(a*4)) for p, q in pt], [tuple(range(6))], m); o.parent = g; o.visible_camera = False; o.visible_glossy = False
    st = box('stem', (0,0,.1), (w*2,.02,.03), m); st.parent = g; st.visible_camera = False; g.rotation_euler = (Vector(tar)-Vector(loc)).to_track_quat('Y','Z').to_euler(); return g
def sun(loc, e, col, ang=.02):
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = e; l.angle = ang; l.color = col; o = bpy.data.objects.new('sun', l); bpy.context.collection.objects.link(o); o.location = loc; aim(o, (0,0,.8)); return o
C0, C1 = ((0,-9.2,1.75), (0,0,1.5)), ((0,-9.6,1.35), (0,0,1.62)); DIP = 2.6; SPIN = 2*math.pi
if A.p == 'ring':
    gold = mat('gold', (.86,.60,.27), .11, 1, bump=(40,.002)); dia = mat('dia', (1,1,1), 0, trans=1, ior=2.2); torus(1.0, .095, gold, 1.115, flat=1.35); gem((0,0,2.72), .50, dia)
    for i in range(6): a = math.pi*(i+.5)/3; p = [(.30,2.12),(.44,2.45),(.505,2.74),(.44,2.80)]; [on(obj('pr', *(lambda q0, q1, t=.030: ([(q0[0]*math.cos(a)+t*math.cos(b)*math.cos(a+math.pi/2), q0[0]*math.sin(a)+t*math.cos(b)*math.sin(a+math.pi/2), q0[1]+t*math.sin(b)) for b in (k*math.pi/4 for k in range(8))]+[(q1[0]*math.cos(a)+t*math.cos(b)*math.cos(a+math.pi/2), q1[0]*math.sin(a)+t*math.cos(b)*math.sin(a+math.pi/2), q1[1]+t*math.sin(b)) for b in (k*math.pi/4 for k in range(8))], [(k,(k+1)%8,8+(k+1)%8,8+k) for k in range(8)]+[tuple(range(7,-1,-1)),tuple(range(8,16))]))(p[j], p[j+1]), gold, smooth=True)) for j in range(3)]
    on(lathe('seat', [(.27,2.10),(.33,2.12),(.33,2.18),(.27,2.20)], gold))
    for sg in (-1,1):
        for k in range(7): a = math.pi/2+sg*(.36+k*.115); gem((1.10*math.cos(a), 0, 1.115+1.10*math.sin(a)), .056, dia, (math.cos(a),0,math.sin(a)))
    def world():
        cy = mat('vel', (.085,.010,.018), .55, sheen=.6); v = [(x,y,z) for x in (-14,14) for y, z in [(-14,0)]+[(3.2+2.2*math.sin(t), 2.2-2.2*math.cos(t)) for t in [i*math.pi/24 for i in range(13)]]+[(5.4,14)]]; n = len(v)//2; Z['set'] = []; obj('cyc', v, [(i,i+1,n+i+1,n+i) for i in range(n-1)], cy, smooth=True); Z['wall'] = cy
        L = [area('k', (-3.2,-2.4,4.6), (0,0,1.6), (.7,3.2), 330, (1,.90,.80)), area('r', (3.0,.6,2.4), (0,0,1.6), (.25,4), 150, (1,.75,.62)), area('t', (0,-.6,6), (0,0,2), (2.4,.5), 200, (1,.95,.9)), area('b', (0,2.6,3.4), (0,8,3.0), (3,1.4), 70, (1,.30,.28))]
        for i in range(12): a = 2*math.pi*i/12; L.append(area('sp', (2.6*math.cos(a), -2.6+2.2*math.sin(a), 4.4+1.4*math.sin(3*a)), (0,0,2.7), (.18,.18), 26, (1,.97,.92)))
        return L+[area('card', (.8,-5.5,5.2), (0,0,2.4), (4.5,2.2), 260, (1,.96,.93)), area('low', (-1.5,-5,.7), (0,0,2.4), (3,.8), 60, (1,.93,.88)), area('sideL', (-3.5,.5,3.2), (0,0,2.7), (1.5,1.5), 90)]
if A.p == 'cup':
    C0, C1 = ((0,-7.4,5.75), (0,0,.42)), ((0,-8.3,4.95), (0,0,.55)); DIP = 2.2; cer = mat('cer', (.86,.83,.77), .22, coat=.5, bump=(9,.03)); on(lathe('saucer', [(0,.03),(.62,.03),(.66,.05),(1.02,.15),(1.13,.21),(1.13,.235),(1.0,.19),(.64,.10),(.5,.085),(0,.085)], cer)); on(lathe('cup', [(0,.10),(.36,.10),(.38,.14),(.52,.26),(.66,.50),(.72,.78),(.735,.95),(.715,.965),(.69,.95),(.675,.78),(.62,.52),(.48,.30),(.3,.2),(0,.19)], cer))
    h = [(.68+.30*math.sin(t), 0, .62-.24*math.cos(t)) for t in [math.pi*i/20 for i in range(21)]]; v = [(x+.045*math.cos(b)*math.sin(math.pi*i/20), .062*math.sin(b), z-.045*math.cos(b)*math.cos(math.pi*i/20)) for i, (x,_,z) in enumerate(h) for b in (2*math.pi*j/12 for j in range(12))]; o = on(obj('handle', v, [(i*12+j, i*12+(j+1)%12, (i+1)*12+(j+1)%12, (i+1)*12+j) for i in range(20) for j in range(12)], cer, smooth=True)); o.rotation_euler = (0,0,-.5)
    import numpy as np; n = 768; y, x = np.mgrid[0:n,0:n]/(n/2)-1; r = np.hypot(x, y); a = np.zeros((n,n)); hh = lambda X, Y: (X*X+Y*Y-1)**3-X*X*Y**3        # rosetta: nested hearts in milk foam
    for q, sc, oy in ((1,.62,-.02),(0,.51,-.05),(1,.42,-.08),(0,.32,-.11),(1,.24,-.14)): a[hh(x/sc*1.02, -(y-oy)/sc*1.05) < 0] = q
    from PIL import Image, ImageFilter; a = np.asarray(Image.fromarray((a*255).astype('uint8')).filter(ImageFilter.GaussianBlur(5)))/255.; rim = np.clip((r-.86)/.14, 0, 1); cr = np.array([.30,.125,.035])[None,None]*(1-.45*rim[...,None])+rim[...,None]*np.array([.12,.05,.01]); rgb = cr*(1-a[...,None])+np.array([.80,.64,.44])*a[...,None]; im = bpy.data.images.new('latte', n, n, float_buffer=True); im.pixels = np.dstack([rgb, np.ones((n,n))]).astype('float32')[::-1].ravel()
    lm = mat('latte', rough=.18, coat=.3); tx = lm.node_tree.nodes.new('ShaderNodeTexImage'); tx.image = im; lm.node_tree.links.new(tx.outputs[0], pbr(lm).inputs['Base Color']); k = 64; me = on(obj('coffee', [(.69*math.cos(2*math.pi*i/k), .69*math.sin(2*math.pi*i/k), .84) for i in range(k)], [tuple(range(k))], lm)).data; uv = me.uv_layers.new()
    for i, l in enumerate(me.loops): p = me.vertices[l.vertex_index].co; uv.data[i].uv = (p.x/1.38+.5, p.y/1.38+.5)
    def world():
        tb = mat('table', (.022,.050,.034), .34, bump=(1.4,.05), rvar=(1.2,.26,.44)); Z['set'] = []; [box('table', (0,0,-.052), (300,300,.1), tb)]; be = mat('bean', (.055,.020,.008), .32, coat=.3)
        for i in range(34):
            a = random.uniform(0, 6.28); d = random.uniform(1.45, 3.4); v, f = [], []
            for p in range(9):
                for q in range(14): u, w = math.pi*p/8, 2*math.pi*q/14; zz = math.sin(u)*math.sin(w); v.append((.125*math.cos(u), .085*math.sin(u)*math.cos(w), .052*zz-(.030*math.exp(-(math.cos(w)/.22)**2)*math.sin(u) if zz > 0 else 0)))
            f = [(p*14+q, p*14+(q+1)%14, (p+1)*14+(q+1)%14, (p+1)*14+q) for p in range(8) for q in range(14)]; o = obj('bean', v, f, be, smooth=True); o.location = (d*math.cos(a), d*math.sin(a)*.9, .05); o.rotation_euler = (random.uniform(-.4,.4), random.uniform(-.3,.3), random.uniform(0,6.28)); Z['set'].append(o)
        Z['gobo'] = leaves((-3.1,.9,4.6), (0,0,.3), 18, 1.5); return [sun((-5.0,1.5,7.3), 5.2, (1,.80,.55), .025), area('f', (3,-5,5), (0,0,.4), (3,3), 60, (.8,.95,.9))]
if A.p == 'serum':
    fr = mat('frost', (.90,.95,.90), .20, trans=1, ior=1.45, bump=(90,.003)); liq = mat('liq', (.97,.86,.58), .03, trans=1, ior=1.38); wh = mat('cap', (.50,.27,.17), .32, coat=.3); rub = mat('rub', (.42,.21,.13), .6); ink = mat('ink', (.10,.13,.10), .5)
    on(lathe('glass', [(0,0),(.60,0),(.645,.02),(.66,.07),(.66,1.72),(.62,1.84),(.50,1.93),(.30,1.98),(.30,2.12),(.25,2.12),(.25,1.95),(.46,1.87),(.56,1.80),(.595,1.70),(.595,.14),(.54,.09),(0,.09)], fr)); on(lathe('liq', [(0,.10),(.53,.10),(.585,.15),(.585,1.46),(0,1.46)], liq)); on(lathe('pip', [(0,.35),(.035,.36),(.05,.6),(.05,2.1),(0,2.1)], mat('pg', (1,1,1), 0, trans=1)))
    on(lathe('cap', [(0,2.06),(.36,2.06),(.37,2.08),(.37,2.50),(.35,2.53),(.20,2.54)], wh)); on(lathe('bulb', [(.20,2.52),(.215,2.62),(.205,2.86),(.17,2.98),(.10,3.04),(0,3.06)], rub)); pap = mat('paper', (.90,.87,.80), .7); n = 40; v = [(.667*math.sin(t), -.667*math.cos(t), z) for z in (.36,1.42) for t in (lerp(-.82,.82,i/n) for i in range(n+1))]; on(obj('label', v, [(i,i+1,n+2+i,n+1+i) for i in range(n)], pap, smooth=True))
    for t_, sz, z, fn, sp in (('ONDRELLE', .135, 1.14, 'InstrumentSans-Regular.ttf', 1.2), ('Rain serum', .15, .92, 'InstrumentSerif-Italic.ttf', 1.), ('30 ml', .075, .48, 'InstrumentSans-Regular.ttf', 1.1)):
        o = text(t_, sz, z, 0, fn, ink, sp); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))        # wrap the lettering round the glass
        q = obj('t', [(.6685*math.sin(w.co.x/.6685), -.6685*math.cos(w.co.x/.6685), z+w.co.y) for w in me.vertices], [tuple(p.vertices) for p in me.polygons], ink); on(q); bpy.data.objects.remove(o)
    def world():
        wm = mat('water', (.62,.60,.53), .03, ior=1.33, coat=.4); nt = wm.node_tree; tc = nt.nodes.new('ShaderNodeTexCoord'); wv = nt.nodes.new('ShaderNodeTexWave'); wv.wave_type = 'RINGS'; wv.rings_direction = 'Z'; wv.inputs['Scale'].default_value = 1.1; wv.inputs['Distortion'].default_value = .6; bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .16; bp.inputs['Distance'].default_value = .05; nt.links.new(tc.outputs['Object'], wv.inputs[0]); nt.links.new(wv.outputs[1], bp.inputs['Height']); nt.links.new(bp.outputs[0], pbr(wm).inputs['Normal']); Z['phase'] = wv.inputs['Phase Offset']
        wl = mat('wall', (.70,.655,.55), .9, bump=(3,.10)); Z['set'] = []; box('water', (0,0,-.05), (40,40,.1), wm); box('wall', (0,3.4,6), (40,.2,14), wl); Z['wall'] = wl; st = mat('stone', (.52,.49,.42), .8, bump=(6,.4)); 
        Z['gobo'] = leaves((-2.6,-3.0,4.3), (0,1.5,1.6), 26, 1.9); return [sun((-5.2,-6.2,6.6), 4.6, (1,.86,.66), .03), area('f', (4,-4,4), (0,0,1.4), (3,3), 50, (.85,.95,1)), area('back', (1.6,2.6,1.6), (0,0,1.1), (1.2,2.2), 45, (1,.93,.75))]
if A.p == 'house':
    C0, C1 = ((-.35,-9.2,.62), (0,0,.72)), ((.35,-9.6,.52), (0,0,.80)); DIP = 1.4; SPIN = .10; rig.rotation_euler = (0,0,.42); con = mat('con', (.62,.60,.56), .75, bump=(14,.10)); ren = mat('ren', (.80,.78,.73), .8, bump=(30,.05)); wood = mat('wood', (.30,.155,.07), .5, bump=(26,.12,(1,1,.05))); gl = mat('gl', (.75,.82,.84), .02, trans=1, ior=1.12); fr = mat('fr', (.02,.02,.022), .4, .6); lit = mat('lit', (.55,.42,.30), .8, emit=(1,.62,.30), es=0); Z['lit'] = pbr(lit).inputs['Emission Strength']; B = lambda *a, **k: on(box('b', *a, bevel=k.get('bevel', .004), seg=1))
    B((0,.15,.03), (2.5,1.7,.06), con); B((.15,.35,.60), (1.9,1.05,.045), con); B((-.02,.05,1.145), (1.72,1.30,.05), con); B((.10,.30,.60), (1.9,1.2,.02), con); B((1.02,.35,.33), (.05,1.0,.52), con); B((-.72,.60,.33), (.05,.55,.52), con)                    # slabs, side walls
    B((.15,.82,.33), (1.75,.04,.52), lit); B((-.02,.62,.87), (1.62,.04,.50), lit); B((-.84,.05,.87), (.04,1.2,.50), ren); B((.80,.05,.87), (.04,1.2,.50), ren); B((.42,.45,.33), (.03,.7,.50), ren); B((-.22,.35,.87), (.03,.55,.50), ren)            # lit back walls
    B((.15,-.12,.33), (1.70,.012,.50), gl); B((-.30,-.52,.87), (1.05,.012,.50), gl); [B((x,-.125,.33), (.014,.02,.50), fr) for x in (-.68,-.26,.16,.58,.99)]; [B((x,-.525,.87), (.012,.02,.50), fr) for x in (-.80,-.45,-.10,.22)]; [B((.25+i*.038,-.55,.87), (.016,.035,.50), wood) for i in range(15)]                                                    # glazing, timber screen
    B((.72,.55,.20), (.34,.30,.12), wood); B((-.15,.45,.17), (.62,.22,.15), ren); B((-.15,.12,.12), (.36,.18,.03), wood); B((-.35,.30,.70), (.46,.40,.09), ren)                                      # furniture
    wat = mat('pool', (.03,.16,.19), .02, trans=0, ior=1.33, bump=(16,.10), emit=(.10,.65,.70), es=0); Z['pool'] = pbr(wat).inputs['Emission Strength']; B((-.15,-.92,.035), (1.35,.42,.03), wat, bevel=0); B((-.15,-.90,.02), (1.75,.80,.035), con); [B((-.95+i*.0,-.35-i*.09,.05-i*.012), (.35,.09,.03), con) for i in range(3)]
    gr = mat('grass', (.055,.085,.030), .95, bump=(160,.9)); box('ground', (0,0,-.052), (60,60,.1), gr); lf = mat('cyp', (.020,.042,.018), .9, bump=(60,.9))
    for x, y, h in ((-1.75,.9,1.9),(-1.48,1.35,2.2),(1.62,1.0,2.05),(1.95,.55,1.6),(-2.15,.45,1.5),(1.45,1.6,2.35)): o = lathe('cyp', [(.02,0),(.02,.08),(.10*h/2,.14),(.135*h/2,h*.32),(.11*h/2,h*.62),(.05*h/2,h*.88),(0,h)], lf, (x,y,0), 40); t = bpy.data.textures.new('n','CLOUDS'); t.noise_scale = .06; m = o.modifiers.new('d','DISPLACE'); m.texture = t; m.strength = .05; o.parent = rig
    hl = mat('hill', (.10,.115,.11), 1); [obj('hill', [(x, y, h*(.5+.5*math.sin(x*.21+p))*(.6+.4*math.sin(x*.47+p*2))) for x in range(-40,41)]+[(x,y,-1) for x in range(-40,41)], [(i,i+1,82+i,81+i) for i in range(80)], hl) for y, h, p in ((26,3.2,.6),(34,5.2,2.3))]
    nt = s.world.node_tree; tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sp.inputs[0])
    def ramp(st):
        r = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(sp.outputs[2], r.inputs[0]); e = r.color_ramp.elements; e[0].position, e[0].color = st[0][0], (*st[0][1],1); e[1].position, e[1].color = st[-1][0], (*st[-1][1],1)
        for p, c_ in st[1:-1]: q = e.new(p); q.color = (*c_,1)
        return r
    day, dusk = ramp([(0,(.62,.65,.68)),(.5,(.55,.60,.66))]), ramp([(0,(.85,.30,.13)),(.07,(.62,.25,.20)),(.18,(.20,.14,.26)),(.5,(.035,.05,.13))]); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; ci = [i for i in mx.inputs if i.type == 'RGBA']; nt.links.new(day.outputs[0], ci[0]); nt.links.new(dusk.outputs[0], ci[1]); nt.links.new(next(o for o in mx.outputs if o.type == 'RGBA'), bg.inputs[0]); Z['sky'] = mx.inputs[0]
    def state(d, f=0):        # 0 = flat noon photo, 1 = blue hour
        Z['sky'].default_value = ss(seg(d,.15,.85)); bg.inputs[1].default_value = lerp(1.15, .95, ss(d)); Z['lit'].default_value = 5.5*ss(seg(d,.55,.95)); Z['pool'].default_value = .55*ss(seg(d,.6,1)); q = seg(d,0,.8); Z['sun'].location = (lerp(1,-9,q), lerp(-7,-3.5,q), lerp(9,.35,q)); aim(Z['sun'], (0,0,.5)); Z['sun'].data.color = lerp((1,.97,.92),(1,.42,.16),ss(q)); Z['sun'].data.energy = 1.2*(1-seg(d,.72,.95))+3.4*math.sin(math.pi*cl(d/.95))
    Z['sun'] = sun((1,-7,9), 1.2, (1,1,1), .03)
c = camera(*C0, 75)
def whiteroom(): bg.inputs[0].default_value = (1,1,1,1); bg.inputs[1].default_value = 1.15
os.makedirs(A.out, exist_ok=True)
if A.what != 'shot':
    if A.p == 'house': state(0 if A.what == 'flat' else 1); rig.rotation_euler.z += SPIN*(A.what != 'flat')
    elif A.what == 'flat': whiteroom(); s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; box('fl', (0,0,-.05), (60,60,.1), white); area('k', (0,-5,6), (0,0,1), (6,6), 160)
    else: world()
    if A.what == 'flat': pass
    elif A.what == 'hero': c.location = C1[0]; aim(c, C1[1]); c.data.lens = 50
    elif A.what == 'phone': c.location = C1[0]; aim(c, C1[1]); c.data.lens = 56; rig.rotation_euler.z += .3*(A.p != 'house')
    else:
        K = dict(ring=((-2.2,-5.2,3.6),(0,0,2.25),70,.5), cup=((-1.6,-3.6,2.9),(0,0,.62),62,.4), serum=((-2.4,-7.6,1.0),(.15,0,1.45),62,.35), house=((-3.4,-5.0,.42),(-.05,-.2,.62),58,0))[A.p]; c.location = K[0]; aim(c, K[1]); c.data.lens = K[2]; rig.rotation_euler.z += K[3]; c.data.dof.use_dof = A.p != 'house'; c.data.dof.aperture_fstop = .9; c.data.dof.focus_distance = (Vector(K[1])-Vector(K[0])).length-.35
    render(f'{A.out}/{A.what}.png'); sys.exit()
# ---- the shot, frames 88..172 on the same clock as bottle.py
s.render.use_motion_blur = True; s.render.motion_blur_shutter = .45; F0, F1 = 88, 172; key = lambda o, p, f: o.keyframe_insert(p, frame=f)
if A.p != 'house':
    L = world(); E = [o.data.energy for o in L]; wf = box('fl', (0,0,.0012), (60,60,.0005), white); wk = mixfade(white); bg.inputs[0].default_value = (1,1,1,1); LOC = [o.location.copy() for o in L]; pale = A.p != 'ring'; BL = [tuple(o.location) for o in Z['set']]; BR = [tuple(o.rotation_euler) for o in Z['set']]
    if 'wall' in Z: Z['wc'] = pbr(Z['wall']).inputs['Base Color']; WC = tuple(Z['wc'].default_value)[:3]
z0 = rig.rotation_euler.z; f = F0-1
while f <= F1+1:
    k = ss(seg(f, 90, 168)); p = math.sin(math.pi*seg(f, 96, 166)); a, b = lerp(C0[0], C1[0], k), lerp(C0[1], C1[1], k); u = (Vector(b)-Vector(a)).normalized(); c.location = Vector(a)+u*DIP*p; aim(c, Vector(b)+Vector((0,0,.10*p))); c.data.lens = lerp(75, 50, k)
    rig.rotation_euler.z = z0+SPIN*ss(seg(f, 98, 160)); key(rig, 'rotation_euler', f)
    if A.p == 'house':
        state(seg(f, 95, 158)); [key(x, 'default_value', f) for x in (Z['sky'], bg.inputs[1], Z['lit'], Z['pool'])]; key(Z['sun'], 'location', f); key(Z['sun'], 'rotation_euler', f); key(Z['sun'].data, 'energy', f); key(Z['sun'].data, 'color', f)
    else:
        d = ss(seg(f, 100, 121)); bg.inputs[1].default_value = 3.2*(1-d)**2+(.10*d if pale else 0); wk.default_value = d; key(bg.inputs[1], 'default_value', f); key(wk, 'default_value', f)
        for i, (o, e) in enumerate(zip(L, E)): o.data.energy = e*ss(seg(f, 104+i*(4 if i < 4 else 1.5)+(8 if i > 3 else 0), 128+i*(4 if i < 4 else 1.5))); key(o.data, 'energy', f)
        if A.p == 'ring': L[0].location = (lerp(4.5, LOC[0].x, ss(seg(f, 106, 150))), LOC[0].y, LOC[0].z); aim(L[0], (0,0,1.6)); key(L[0], 'location', f); key(L[0], 'rotation_euler', f)
        if 'gobo' in Z: Z['gobo'].rotation_euler.y = .10*math.sin(f*.05)+.9*(1-ss(seg(f, 104, 150))); key(Z['gobo'], 'rotation_euler', f)
        if 'phase' in Z: Z['phase'].default_value = -f*.22; key(Z['phase'], 'default_value', f)
        for i, o in enumerate(Z['set']): w = 1-(1-seg(f, 103+i%7, 132+i%9*2))**3; o.location = (BL[i][0]*lerp(3.4,1,w), BL[i][1]*lerp(3.4,1,w), BL[i][2]); o.rotation_euler = (BR[i][0]+9*(1-w), BR[i][1], BR[i][2]+3*(1-w)); key(o, 'location', f); key(o, 'rotation_euler', f)      # beans roll in
        if 'wall' in Z: Z['wc'].default_value = (*lerp((.93,.93,.93), WC, ss(seg(f, 97, 118))), 1); key(Z['wc'], 'default_value', f)
    key(c, 'location', f); key(c, 'rotation_euler', f); key(c.data, 'lens', f); f += .5
R = [int(x) for x in A.frames.split(':')] if A.frames else [F0, F1]
for f in ([R[0]] if len(R) == 1 else range(*R)):
    q = f'{A.out}/{f:04d}.png'
    if os.path.exists(q): continue
    t = time.time(); s.frame_set(f); s.render.filepath = q+'.tmp.png'; bpy.ops.render.render(write_still=True); os.replace(q+'.tmp.png', q); print(f'{A.p} {f} {time.time()-t:.1f}s', flush=True)

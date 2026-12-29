"""Plates + typography + grade + grain -> H.264. usage: comp.py PLATES TYPE AUDIO OUT.mp4 [--scale 1] [--crf 14]"""
import sys, os, glob, argparse, subprocess, numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
ap = argparse.ArgumentParser()
for a in ('plates', 'type', 'audio', 'out'): ap.add_argument(a)
ap.add_argument('--scale', type=float, default=1); ap.add_argument('--crf', default='14'); ap.add_argument('--still')
A = ap.parse_args(); W, H = int(1080*A.scale), int(1920*A.scale)
SHOTS = [('gate', 0, 92), ('type', 90, 182), ('gallery', 180, 303), ('edge', 300, 390), ('mark', 386, 450)]
GOLD = {'gate', 'edge', 'mark'}
yy, xx = np.mgrid[0:H, 0:W]; r = np.hypot((xx/W-.5)*.9, (yy/H-.47)); VIG = (1-.30*np.clip((r-.30)/.45, 0, 1)**2)[..., None].astype('float32')
sm = lambda x: (lambda x: x*x*(3-2*x))(np.clip(x, 0, 1))
def plate(s, f):
    im = Image.open(f'{A.plates}/{s}_{f:04d}.png').convert('RGB')
    if im.size != (W, H): im = im.resize((W, H), Image.LANCZOS)
    c = np.asarray(im).astype('float32')/255
    if s in GOLD:   # AgX lets bright gold drift to cream; pull the highlights back to the brand hue
        l = c.mean(2, keepdims=True); c = c*(1-sm((l-.3)/.6)*(1-np.array([.99,.87,.52], 'float32')))
    c = np.clip((c-.006)/.994, 0, 1)
    if s == 'edge': c = c*(1-.50*sm((f-303)/12))     # the picture steps back for the words
    return c**2.2
def layer(f):
    P = sorted(glob.glob(f'{A.type}/t_{f:04d}_[0-9].png')); col = al = 0
    for p in P:
        im = Image.open(p).convert('RGBa')
        if im.size != (W, H): im = im.resize((W, H), Image.LANCZOS)
        a = np.asarray(im).astype('float32')/255; al = al+a[..., 3:]; col = col+a[..., :3]
    return col/len(P), al/len(P)
def frame(f):
    on = [(s, a, b) for s, a, b in SHOTS if a <= f < b]
    c = plate(on[0][0], f)
    if len(on) > 1: k = (f-on[1][1]+1)/(on[0][2]-on[1][1]+1); c = c*(1-k)+plate(on[1][0], f)*k
    c = np.clip(c*VIG, 0, 1)**(1/2.2)
    t, a = layer(f); c = c*(1-a)+t
    c = c*sm((f+3)/5)                                 # opens from black, already legible on frame one
    g = np.random.default_rng(f).normal(0, 1, (H, W, 1)).astype('float32')
    return (np.clip(c+g*(.0035+.010*np.sqrt(np.clip(c.mean(2, keepdims=True), 0, 1))*(1-c.mean(2, keepdims=True))), 0, 1)*255+.5).astype('uint8')
if A.still:
    for f in map(int, A.still.split(',')): Image.fromarray(frame(f)).save(f'{A.out}_{f:04d}.png')
    sys.exit()
p = subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-i',A.audio,
    '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-profile:v','high','-preset','slow','-crf',A.crf,'-maxrate','24M','-bufsize','30M',
    '-c:a','aac','-b:a','256k','-ar','48000','-t','15','-movflags','+faststart',A.out], stdin=subprocess.PIPE)
with ThreadPoolExecutor(4) as ex:
    for i in range(0, 450, 12):
        for x in ex.map(frame, range(i, min(450, i+12))): p.stdin.write(x.tobytes())
p.stdin.close(); sys.exit(p.wait())

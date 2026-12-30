"""Device plates + native-resolution screens + text + grade -> H.264.
usage: comp.py PLATES TRACK REC MARK_PLATES TYPE AUDIO OUT.mp4 [--scale 1] [--crf 14] [--still f,f]"""
import sys, os, glob, json, argparse, subprocess, numpy as np, cv2
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
cv2.setNumThreads(1); ap = argparse.ArgumentParser(); [ap.add_argument(a) for a in ('plates','track','rec','mark','type','audio','out')]
ap.add_argument('--scale', type=float, default=1); ap.add_argument('--crf', default='14'); ap.add_argument('--still'); ap.add_argument('--kind', default=''); A = ap.parse_args(); W, H = int(1080*A.scale), int(1920*A.scale)
SHOTS = [('before',0,88),('bottle',83,166),('after',160,222),('detail',222,276),('pair',276,390),('mark',384,450)]   # bottle.py runs 8 frames ahead of the film
TR = {os.path.basename(p)[:-5]: json.load(open(p)) for p in glob.glob(A.track+'/*.json')}
yy, xx = np.mgrid[0:H, 0:W]; r = np.hypot((xx/W-.5)*.9, (yy/H-.47)); VIG = (1-.22*np.clip((r-.32)/.45, 0, 1)**2)[..., None].astype('float32'); sm = lambda x: (lambda x: x*x*(3-2*x))(np.clip(x, 0, 1))
def fit(im): return im if im.shape[:2] == (H, W) else cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA if im.shape[1] > W else cv2.INTER_CUBIC)
def homog(M, lens, w, h, sw, sh):
    """source pixels -> output pixels, from the screen's camera-space matrix"""
    M = np.array(M); f = lens/36*H   # Blender cameras look down -Z
    K = np.array([[f,0,-W/2],[0,-f,-H/2],[0,0,-1.]]); G = np.stack([M[:3,0], M[:3,2], M[:3,3]], 1)
    return K @ G @ np.array([[w/sw,0,-w/2],[0,-h/sh,h],[0,0,1.]])
def screens(shot, f, c):
    T = TR[shot]; F = T['frames'][str(f)]
    for i, m in enumerate(T['meta']):
        if not m['crisp']: continue
        d = f'{A.rec}/{m["src"]}'; p = f'{d}/a_{f:04d}.jpg'; p = p if os.path.exists(p) else sorted(glob.glob(d+'/a_*.jpg'))[-1 if '-h' not in m['src'] else 0]
        im = cv2.imread(p)[..., ::-1]; sh, sw = im.shape[:2]; H0 = homog(F[2]['scr'][i][0], F[2]['lens'], m['w'], m['h'], sw, sh)
        q = cv2.perspectiveTransform(np.float32([[[0,0],[sw,0],[sw,sh],[0,sh]]]), H0)[0]; k = max(np.linalg.norm(q[1]-q[0]), np.linalg.norm(q[2]-q[3]))/sw
        if k < .8: g = max(k*1.15, .08); im = cv2.resize(im, None, fx=g, fy=g, interpolation=cv2.INTER_AREA)
        sh, sw = im.shape[:2]; a = np.zeros((sh, sw), 'uint8'); R = max(1, int(m['r']/m['w']*sw)); cv2.rectangle(a, (R,0), (sw-R-1,sh-1), 255, -1); cv2.rectangle(a, (0,R), (sw-1,sh-R-1), 255, -1); [cv2.circle(a, (x,y), R, 255, -1, cv2.LINE_AA) for x in (R,sw-R-1) for y in (R,sh-R-1)]
        al = (a/255).astype('float32')[..., None]; src = np.concatenate([(im.astype('float32')/255)**2.2*al, al], 2); acc = 0
        sub = F if np.abs(cv2.perspectiveTransform(np.float32([[[sw/2,sh/2]]]), homog(F[0]['scr'][i][0], F[0]['lens'], m['w'], m['h'], sw, sh))-cv2.perspectiveTransform(np.float32([[[sw/2,sh/2]]]), homog(F[4]['scr'][i][0], F[4]['lens'], m['w'], m['h'], sw, sh))).max() > .6 else F[2:3]
        for u in sub:
            o = cv2.warpPerspective(src, homog(u['scr'][i][0], u['lens'], m['w'], m['h'], sw, sh), (W, H), flags=cv2.INTER_LINEAR); o[..., :3] *= u['scr'][i][1]; acc = acc+o
        acc = acc/len(sub); lv = F[2]['scr'][i][1]; a = acc[..., 3:]*min(1, lv*1.0)      # a dark screen keeps the glass reflections from the render
        c = c*(1-a)+acc[..., :3]/max(lv, 1e-4)*lv*min(1, lv) if lv > 0 else c
    return c
def plate(s, f):
    p = f'{A.plates}/s/{min(f+8,171):04d}.png' if s == 'bottle' else f'{A.plates}/{f:04d}.png' if s != 'mark' else f'{A.mark}/mark_{min(449, 392+f-384):04d}.png'
    c = fit(np.asarray(Image.open(p).convert('RGB'))).astype('float32')/255
    if s == 'mark': l = c.mean(2, keepdims=True); c = c*(1-sm((l-.3)/.6)*(1-np.array([.99,.87,.52], 'float32')))
    c = np.clip((c-.006)/.994, 0, 1)**2.2
    if s == 'bottle' and A.kind != 'house': c = c/np.maximum(np.percentile(c, 97, axis=(0,1)), .02)*(1-sm((f-90)/14))+c*sm((f-90)/14) if f < 104 else c   # the white room starts as pure page white
    elif s not in ('mark', 'bottle'): c = screens(s, f, c)
    if s == 'pair': c = c*(1-.45*sm((f-340)/10))
    return c
def frame(f):
    on = [(s, a, b) for s, a, b in SHOTS if a <= f < b]; c = plate(on[0][0], f)
    if len(on) > 1: k = (f-on[1][1]+1)/(on[0][2]-on[1][1]+1); c = c*(1-k)+plate(on[1][0], f)*k
    c = np.clip(c*(VIG if A.kind == 'house' or not 62 < f < 112 else 1-(1-VIG)*max(1-sm((f-62)/16), sm((f-96)/16))), 0, 1)**(1/2.2); P = sorted(glob.glob(f'{A.type}/t_{f:04d}_[0-9].png'))
    t = sum(fit(np.asarray(Image.open(p).convert('RGBa'))).astype('float32')/255 for p in P)/len(P); c = c*(1-t[..., 3:])+t[..., :3]; l = np.clip(c.mean(2, keepdims=True), 0, 1)
    g = np.random.default_rng(f).normal(0, 1, (H, W, 1)).astype('float32'); return (np.clip(c+g*(.0035+.009*np.sqrt(l)*(1-l)), 0, 1)*255+.5).astype('uint8')
if A.still: [Image.fromarray(frame(int(f))).save(f'{A.out}_{int(f):04d}.png') for f in A.still.split(',')]; sys.exit()
p = subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-i',A.audio,'-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-profile:v','high','-preset','slow','-crf',A.crf,'-maxrate','24M','-bufsize','30M','-c:a','aac','-b:a','256k','-ar','48000','-t','15','-movflags','+faststart',A.out], stdin=subprocess.PIPE)
with ThreadPoolExecutor(4) as ex:
    for i in range(0, 450, 12):
        for x in ex.map(frame, range(i, min(450, i+12))): p.stdin.write(x.tobytes())
p.stdin.close(); sys.exit(p.wait())

"""Averages sub-frames in linear light, adds fine grain, encodes. usage: film.py FRAMES AUDIO OUT.mp4"""
import sys, glob, subprocess, numpy as np, cv2; from concurrent.futures import ThreadPoolExecutor
D, W, O = sys.argv[1:4]; LUT = ((np.arange(256)/255)**2.2).astype('float32')
def fr(f):
    P = sorted(glob.glob(f'{D}/{f:04d}_*.jpg')); assert P, f; c = np.clip(sum(LUT[cv2.imread(p)[..., ::-1]] for p in P)/len(P), 0, 1)**(1/2.2); l = c.mean(2, keepdims=True); g = np.random.default_rng(f).normal(0, 1, (1920, 1080, 1)).astype('float32'); return (np.clip(c+g*(.003+.008*np.sqrt(l)*(1-l)), 0, 1)*255+.5).astype('uint8').tobytes()
p = subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','30','-i','-','-i',W,'-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-profile:v','high','-preset','slow','-crf','15','-maxrate','24M','-bufsize','30M','-c:a','aac','-b:a','256k','-ar','48000','-t','15','-movflags','+faststart',O], stdin=subprocess.PIPE)
with ThreadPoolExecutor(4) as ex:
    for i in range(0, 450, 12): [p.stdin.write(b) for b in ex.map(fr, range(i, min(450, i+12)))]
p.stdin.close(); sys.exit(p.wait())

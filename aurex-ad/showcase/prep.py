"""Averages recorded sub-frames in linear light (motion blur) and writes light copies for Blender. usage: prep.py REC"""
import sys, glob, os, numpy as np, cv2
from concurrent.futures import ProcessPoolExecutor
def one(a):
    d, f = a; P = sorted(glob.glob(f'{d}/{f}_[0-9].jpg')); acc = sum((cv2.imread(p).astype('float32')/255)**2.2 for p in P)/len(P)
    im = (acc**(1/2.2)*255+.5).astype('uint8'); cv2.imwrite(f'{d}/a_{f}.jpg', im, [1, 96]); cv2.imwrite(f'{d}/b_{f}.jpg', cv2.resize(im, None, fx=.45, fy=.45, interpolation=cv2.INTER_AREA), [1, 95])
if __name__ == '__main__':
    J = sorted({(d, os.path.basename(p)[:4]) for d in glob.glob(sys.argv[1]+'/*') for p in glob.glob(d+'/[0-9]*.jpg')})
    with ProcessPoolExecutor(4) as e: list(e.map(one, J, chunksize=8))
    print(len(J), 'frames')

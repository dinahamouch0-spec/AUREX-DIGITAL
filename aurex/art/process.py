"""Turn raw renders into web assets. usage: process.py RAW_DIR PROJECT_DIR
Missing renders fall back to a flat placeholder so the site always builds."""
import sys, os, numpy as np
from PIL import Image, ImageFilter
raw, out = sys.argv[1], sys.argv[2]
A = f'{out}/src/assets'; H = f'{out}/public/hero'; os.makedirs(A, exist_ok=True); os.makedirs(H, exist_ok=True)
def grade(im):
    """AgX lets bright gold drift to cream. Pull the highlights back to the brand hue."""
    c = np.asarray(im)/255.; l = c.mean(2, keepdims=True); t = np.clip((l-.3)/.6, 0, 1); t = t*t*(3-2*t)
    return Image.fromarray((c*(1-t*(1-np.array([.99,.87,.52])))*255+.5).astype('uint8'))
REST = {'key': 1, 'rim': .75, 'near': .8, 'mid': 1.2, 'far': .5}   # keep in step with hero-light.tsx
for shape in ('wide', 'tall'):
    acc = 0
    for k, w in REST.items():
        p = f'{raw}/h-{shape}-{k}.png'
        if not os.path.exists(p): print('missing', p); continue
        im = grade(Image.open(p).convert('RGB')); im.save(f'{H}/{shape}-{k}.webp', quality=74, method=6)
        acc = acc + (np.asarray(im)/255.)**2.2*w
    k = acc.max(2, keepdims=True); acc = np.where(k > .6, acc*(.6+.4*(1-np.exp((.6-k)/.4)))/np.maximum(k, 1e-6), acc)   # same roll-off as the shader
    Image.fromarray((np.clip(acc, 0, 1)**(1/2.2)*255+.5).astype('uint8')).save(f'{A}/hero-{shape}.jpg', quality=92, subsampling=0)
    Image.open(f'{raw}/h-{shape}-depth.png').convert('RGB').filter(ImageFilter.GaussianBlur(18)).save(f'{H}/{shape}-depth.webp', quality=70, method=6)
N = {'c-rear':('corvane-rear',1760,990),'c-side':('corvane-side',1920,806),'c-front':('corvane-front',1600,900),'c-detail':('corvane-detail',960,1200),
     'f-wide':('serac-wide',1760,990),'f-detail':('serac-detail',960,1200),'f-gown':('serac-gown',1000,1250),'f-bag':('serac-bag',960,1200),
     't-wide':('lowfire-wide',1760,990),'t-tall':('lowfire-tall',1100,1540),'t-plate':('lowfire-plate',960,960),'tower':('tower',1280,1600)}
for k, (n, w, h) in N.items():
    p = f'{raw}/{k}.png'
    if os.path.exists(p):
        im = Image.open(p).convert('RGB')
        if k == 'c-rear':   # the showroom wall ends inside this frame; let it fall into shadow
            f = np.clip((np.arange(im.width)/im.width-.05)/.13, 0, 1)[None, :, None]; im = Image.fromarray((np.asarray(im)*(f*f*(3-2*f))).astype('uint8'))
        im.save(f'{A}/{n}.jpg', quality=90, subsampling=0)
    else: print('missing', p); os.path.exists(f'{A}/{n}.jpg') or Image.new('RGB', (w, h), (60, 60, 60)).save(f'{A}/{n}.jpg')
for s in ('serac', 'corvane', 'lowfire'):
    for d, sz in (('desktop', (1440, 4000)), ('phone', (780, 3400))):
        f = f'{A}/{s}-{d}.jpg'; os.path.exists(f) or Image.new('RGB', sz, (90, 90, 90)).save(f)

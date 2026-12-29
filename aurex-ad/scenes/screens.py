"""Pre-renders what each device shows per film frame: a page capture scrolling, with true motion blur.
usage: python screens.py   ->  assets/screens/{slug}-{desk|phone}_{frame}.jpg"""
import os, numpy as np
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets'); O = f'{D}/screens'; os.makedirs(O, exist_ok=True)
FPS = 30; START = {'serac': 6.0, 'corvane': 7.33, 'lowfire': 8.66}
STOP = {'desk': {'serac': 1340, 'corvane': 1375, 'lowfire': 1300}, 'phone': {'serac': 2010, 'corvane': 2080, 'lowfire': 1490}}
def ease(x): x = min(1, max(0, x)); return 4*x**3 if x < .5 else 1-(-2*x+2)**3/2
for slug, st in START.items():
    for kind, src, h in (('desk', 'desktop', 900), ('phone', 'phone', 1688)):
        im = np.asarray(Image.open(f'{D}/{slug}-{src}.jpg').convert('RGB')).astype('float32'); lin = (im/255)**2.2
        a, b = (st+.46, st+1.12) if kind == 'desk' else (st+.56, st+1.22)
        pos = lambda t: STOP[kind][slug]*ease((t-a)/(b-a))
        still = {}
        for f in range(176, 310):   # every screen needs every frame: a missing one renders magenta in the reflections
            y0, y1 = pos(f/FPS), pos((f+.5)/FPS); name = f'{O}/{slug}-{kind}_{f:04d}.jpg'
            if os.path.exists(name): os.remove(name)
            if y0 == y1:
                if y0 in still: os.link(still[y0], name); continue
                still[y0] = name
            n = max(1, min(24, int(abs(y1-y0)/1.5)+1)); acc = 0
            for i in range(n): y = int(round(y0+(y1-y0)*i/n)); acc = acc+lin[y:y+h]
            Image.fromarray(((acc/n)**(1/2.2)*255+.5).astype('uint8')).save(name, quality=95, subsampling=0)

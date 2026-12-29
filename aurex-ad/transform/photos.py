"""Finishes the rendered photographs for the web pages: trims stray floor reflections to black, writes JPEGs."""
import sys, numpy as np; from PIL import Image
d = sys.argv[1]; a = np.asarray(Image.open(f'{d}/hero.png').convert('RGB')).astype(float); h, w, _ = a.shape; x = abs(np.arange(w)/w-.5); a *= (1-np.clip((x-.17)/.10, 0, 1))[None,:,None]**1.5; Image.fromarray(a.astype('uint8')).save(f'{d}/hero.jpg', quality=96)
[Image.open(f'{d}/{n}.png').convert('RGB').save(f'{d}/{n}.jpg', quality=95) for n in ('stone','phone')]

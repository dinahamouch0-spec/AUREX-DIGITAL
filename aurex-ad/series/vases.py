"""Still photograph of three handmade vases for the "3 signs" film. usage: vases.py OUT.png [scale]"""
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'scenes')); from kit import *; import bpy
s = reset(1200, 1500, 96); s.render.resolution_percentage = int(sys.argv[2]) if len(sys.argv) > 2 else 100
wl = mat('w', (.62,.42,.30), .9, bump=(3,.12)); box('f', (0,0,-.05), (30,30,.1), wl); box('b', (0,3,5), (30,.2,14), wl)
def vase(prof, col, loc, r=.75):
    n = 60; P = [(sum(prof[min(len(prof)-1, max(0, int(t)+k))][0]*w for k, w in zip((-1,0,1,2), W(t%1))), sum(prof[min(len(prof)-1, max(0, int(t)+k))][1]*w for k, w in zip((-1,0,1,2), W(t%1)))) for t in [i*(len(prof)-1.001)/n for i in range(n+1)]]
    P += [(max(.02, a-.05), b) for a, b in reversed(P[8:])]; return lathe('v', P, mat('c', col, r, bump=(22,.22,(1,1,3))), loc)
W = lambda x: (-.5*x+x*x-.5*x**3, 1-2.5*x*x+1.5*x**3, .5*x+2*x*x-1.5*x**3, -.5*x*x+.5*x**3)
vase([(.02,0),(.45,0),(.80,.5),(.86,1.05),(.55,1.65),(.26,1.95),(.24,2.45),(.36,2.62)], (.80,.74,.64), (-.55,.35,0)); vase([(.02,0),(.38,0),(.62,.35),(.66,.75),(.42,1.12),(.40,1.30),(.50,1.42)], (.13,.17,.15), (.72,-.25,0), .45); vase([(.02,0),(.30,0),(.44,.18),(.42,.42),(.30,.58),(.34,.68)], (.62,.22,.11), (-.10,-1.05,0), .6)
l = bpy.data.lights.new('s', 'SUN'); l.energy = 4.6; l.angle = .02; l.color = (1,.88,.70); o = bpy.data.objects.new('s', l); bpy.context.collection.objects.link(o); o.location = (-5,-5,5); aim(o, (0,0,.8)); area('f', (4,-5,4), (0,0,1), (4,4), 90, (.8,.88,1)); camera((.3,-9,2.0), (.05,0,1.22), 62); render(sys.argv[1])

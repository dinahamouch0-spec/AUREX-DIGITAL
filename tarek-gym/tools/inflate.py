# Inflate the two logo halves into height fields: solve Laplace(u) = -1 inside each silhouette, height = sqrt(u).
import numpy as np, base64, json
from PIL import Image
from scipy import ndimage as N, sparse as S
from scipy.sparse.linalg import spsolve
import os; D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','')
out={}
for k,f,x,y,w,h in(('left','figure-dark',263.8,652.9,231.8,335.1),('right','figure-amber',445,607.5,331.1,413.4)):
    im=Image.open(D+f'img/{f}.webp').convert('RGBA'); st=1.9
    gw,gh=int(w/st),int(h/st)
    lum=N.gaussian_filter(np.asarray(im.convert('L').resize((gw,gh),Image.LANCZOS)).astype(float),2)
    m=np.asarray(im.getchannel('A').resize((gw,gh),Image.LANCZOS))>110
    m[[0,-1]]=False;m[:,[0,-1]]=False
    idx=-np.ones(m.shape,int);idx[m]=np.arange(m.sum());n=m.sum()
    r,c=np.where(m);rows=[np.arange(n)];cols=[np.arange(n)];v=[np.full(n,4.)]
    for dy,dx in((0,1),(1,0),(0,-1),(-1,0)):
        j=idx[r+dy,c+dx];o=j>=0;rows.append(np.arange(n)[o]);cols.append(j[o]);v.append(np.full(o.sum(),-1.))
    A=S.csc_matrix((np.concatenate(v),(np.concatenate(rows),np.concatenate(cols))),(n,n))
    u=np.zeros(m.shape);u[m]=spsolve(A,np.ones(n));z=np.sqrt(np.maximum(u,0))*st*1.25
    z=N.gaussian_filter(z,.9)
    # ring of outside vertices, pulled onto the true outline so the mesh closes on a smooth edge
    U=6; al=np.asarray(im.getchannel('A').resize((gw*U,gh*U),Image.LANCZOS)).astype(float)
    al=N.gaussian_filter(al,2.5)>127; sd=N.gaussian_filter((N.distance_transform_edt(al)-N.distance_transform_edt(~al))/U,1.5)
    gy,gx=np.gradient(sd*U); jj,ii=np.mgrid[:gh,:gw]; sy=(jj*U+U//2);sx=(ii*U+U//2)
    ring=N.binary_dilation(m,np.ones((3,3)))&~m; kind=np.where(m,2,np.where(ring,1,0)).astype('u1')
    px,py=sx.astype(float),sy.astype(float)
    for _ in range(4):
        q=[py,px]; v=N.map_coordinates(sd,q,order=1)*U; a=N.map_coordinates(gx,q,order=1); b=N.map_coordinates(gy,q,order=1); g=np.maximum(a*a+b*b,.2)
        px=np.where(ring,px-v*a/g,px); py=np.where(ring,py-v*b/g,py)
    dx=np.clip((px-sx)/U*40,-127,127).astype('i1'); dy=np.clip((py-sy)/U*40,-127,127).astype('i1')
    z[ring]=0; print(k,gw,gh,z.max(),np.abs(dx).max()/40)
    E=lambda b:base64.b64encode(b.tobytes()).decode()
    out[k]=dict(x=x,y=y,w=w,h=h,gw=gw,gh=gh,kind=E(kind),dx=E(dx),dy=E(dy),z=E((z/100*65535).clip(0,65535).astype('<u2')))
open(D+'shapes.js','w').write('// The two halves of the logo as closed height-field meshes. kind: 2 inside, 1 outline; dx/dy: outline offset in cells x40; z: 16-bit, /100. Generated.\nwindow.SHAPES='+json.dumps(out)+';\n')

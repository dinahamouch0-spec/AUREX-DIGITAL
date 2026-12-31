const cl=x=>Math.max(0,Math.min(1,x)),seg=(t,a,b)=>cl((t-a)/(b-a)),out=(x,p=4)=>1-Math.pow(1-x,p),inn=(x,p=3)=>Math.pow(x,p),io=x=>x<.5?4*x**3:1-(-2*x+2)**3/2,mix=(a,b,k)=>a+(b-a)*k;
const SL=.6335; // slope of the monogram
const L={};
function line(id,txt,{x=84,y,w,size,cls='',right}={}){
  const e=document.createElement('div');e.className='l '+cls;e.style.fontSize=(size||100)+'px';
  e.innerHTML=[...txt].map(c=>c==' '?'<i>&nbsp;</i>':`<i>${c}</i>`).join('');document.body.append(e);
  if(w){size=100*w/e.offsetWidth;e.style.fontSize=size+'px'} // set to an exact measure
  e.style.left=(right?1080-x-e.offsetWidth:x)+'px';e.style.top=(y-size/2)+'px';
  return L[id]={e,g:[...e.children],size,w:e.offsetWidth,h:size};
}
/* The house reveal: letters rise a little while a cut on the monogram's slope crosses the line. */
function show(o,a,b,{op=1,rise=.42,from=1}={}){
  const {e,g,w,h}=o;if(a<=0||b>=1||op<=0){e.style.visibility='hidden';return}e.style.visibility='visible';e.style.opacity=op;
  const pad=h*.35,H=h+2*pad,s=H*SL,x1=-s-pad+(w+s+2*pad)*a,x0=-s-pad+(w+s+2*pad)*b;
  e.style.clipPath=a>=1&&b<=0?'none':`polygon(${x0+s}px ${-pad}px,${x1+s}px ${-pad}px,${x1}px ${h+pad}px,${x0}px ${h+pad}px)`;
  g.forEach((c,i)=>{const k=out(cl(a*1.9-i/g.length*.9),3);c.style.transform=`translateY(${(1-k)*rise}em)`});
}
const put=(o,x=0,y=0,s=1,ox='0px',oy='50%')=>{o.e.style.transformOrigin=`${ox} ${oy}`;o.e.style.transform=`translate(${x}px,${y}px) scale(${s})`};
const LET=["M168 59H196L301 255H268L182 94L84 255H50Z","M478 59H506V165C506 207 535 228 580 228H597C642 228 671 207 671 165V59H699V165C699 222 655 255 597 255H580C522 255 478 222 478 165Z","M892 59H1045C1090 59 1117 85 1117 124C1117 163 1090 189 1045 189H1042L1123 255H1083L973 164H1045C1074 164 1089 148 1089 124C1089 100 1074 86 1045 86H892ZM892 145L912 131L952 169H919V255H892Z","M1311 59H1528V86H1311ZM1311 144H1528V169H1311ZM1311 228H1528V255H1311Z","M1697 59H1737L1812 133V181L1738 255H1697L1791 157ZM1936 59H1898L1827 131L1842 152Z"],XLEG="M1827 133L1842 152L1936 255H1895L1827 187Z";
const V=new URLSearchParams(location.search).get('v'),MK=new URLSearchParams(location.search).get('mark');let W,R1,R2,D;const st=document.createElement('div');st.id='S';document.body.append(st);const en=document.createElement('div');en.id='E';
const gap=(p,o,g=.16)=>{const top=parseFloat(p.e.style.top)+p.h*.86+g*100;o.e.style.top=(top-o.h*.14)+'px'};
const block=(p,A,y,col,w=912)=>{A.forEach((x,i)=>{line(p+(i+1),x,{y:i?0:y,w});if(col)L[p+(i+1)].e.style.color=col;if(i)gap(L[p+i],L[p+(i+1)],.18)});const O=A.map((_,i)=>L[p+(i+1)]);if(y<400){const d=282-parseFloat(O[0].e.style.top)-O[0].h*.14;O.forEach(o=>o.e.style.top=(parseFloat(o.e.style.top)+d)+'px')}return O};
const under=(o,B)=>{const b=B.at(-1);o.e.style.top=(parseFloat(b.e.style.top)+b.h*.86+30)+'px'};
const beat=(B,f,a,b,d=5)=>B.forEach((o,i)=>show(o,out(seg(f,a+i*d,a+i*d+16),3),b?io(seg(f,b-9+i*2,b+i*2)):0));
const preload=s=>new Promise(r=>{const i=new Image;i.onload=i.onerror=r;i.src=s;(window.keep??=[]).push(i)});
const ss=x=>x*x*(3-2*x);
/* closing headline: holds, then flies past the camera into the logo */
const fin=(Z,f,a)=>{beat(Z,f,a,0);if(f>=a){const q=inn(seg(f,378,388),2);Z.forEach(o=>{put(o,0,0,1+.02*seg(f,a,380)+q,'456px',`${960-parseFloat(o.e.style.top)}px`);o.e.style.opacity=1-seg(f,381,388)})}};
/* Arabic: words stay whole, set from the right, and the cut runs from right to left */
function aline(id,txt,{x=84,y,w,size=100,color,cls=''}={}){const e=document.createElement('div');e.className='ar '+cls;e.dir='rtl';e.style.fontSize=size+'px';e.innerHTML=txt;document.body.append(e);if(w){size=size*w/e.offsetWidth;e.style.fontSize=size+'px'}if(color)e.style.color=color;e.style.right=x+'px';e.style.top=y+'px';return L[id]={e,size,w:e.offsetWidth,h:e.offsetHeight}}
function ashow(o,a,b=0){const {e,w,h}=o;if(a<=0||b>=1){e.style.visibility='hidden';return}e.style.visibility='visible';const p=30,s=(h+2*p)*SL,W0=w+s+4*p,x1=w+s+2*p-W0*a,x0=w+s+2*p-W0*b;e.style.clipPath=a>=1&&b<=0?'none':`polygon(${x1}px ${-p}px,${x0}px ${-p}px,${x0-s}px ${h+p}px,${x1-s}px ${h+p}px)`;e.style.transform=`translateY(${(1-out(a,3))*.25*o.size}px)`}
const mk=(P,h,s='')=>{const e=document.createElement('div');e.style.cssText='position:absolute;'+s;e.innerHTML=h;P.append(e);return e};
const rgb=(a,b,k)=>{const h=s=>[1,3,5].map(i=>parseInt(s.substr(i,2),16)),x=h(a),y=h(b);return`rgb(${x.map((v,i)=>Math.round(mix(v,y[i],k)))})`};

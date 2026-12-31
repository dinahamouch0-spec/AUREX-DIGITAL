Promise.all([document.fonts.load('600 20px Aurex'),document.fonts.load('400 20px Aurex'),...['It','In','Se','Si','Br','Bo','Gl','Ou'].map(x=>document.fonts.load('20px '+x)),document.fonts.load('700 20px Alx','موقع'),document.fonts.load('400 20px Alx','موقع'),...['cup','cup2','ring','ring2','house'].map(x=>preload('assets/'+x+'.jpg')),...Array.from({length:64},(_,i)=>preload(MK+'/'+(386+i)+'.png'))]).then(async()=>{
  const fn=F[V]();document.body.append(en);
  const NS='http://www.w3.org/2000/svg';W=document.createElementNS(NS,'svg');W.setAttribute('viewBox','50 59 1886 196');W.style.cssText='left:168px;top:1150px;width:744px;height:77.3px';
  W.innerHTML=`<defs>${LET.concat(XLEG).map((_,i)=>`<clipPath id="k${i}"><path/></clipPath>`).join('')}</defs>`+LET.map((d,i)=>`<g clip-path="url(#k${i})"><path d="${d}" fill="#f5f5f5"/></g>`).join('')+`<g clip-path="url(#k5)"><path d="${XLEG}" fill="#D4AF37"/></g>`;document.body.append(W);
  D=line('dig','DIGITAL',{x:0,y:1290,size:37});D.e.style.letterSpacing='.62em';D.e.style.fontWeight=500;D.w=D.e.offsetWidth-37*.62;D.e.style.left=(540-D.w/2)+'px';D.w=D.e.offsetWidth;
  R1=document.createElement('div');R2=document.createElement('div');[R1,R2].forEach(r=>{r.style.cssText='position:absolute;top:1289px;height:2px;background:#D4AF37;width:180px';document.body.append(r)});R1.style.left='168px';R2.style.left='732px';

  line('e1','DM “WEBSITE”.',{x:290,y:1430,w:500});window.ready=true;
  window.draw=t=>{const f=t*30;fn(Math.min(f,389.9));const k=out(seg(f,376,388),2);en.style.visibility=f>376?'visible':'hidden';en.style.opacity=k;st.style.visibility=f>389?'hidden':'visible';en.style.backgroundImage=f>=384?`url(${MK}/${Math.min(449,Math.floor(392+f-384+.001))}.png)`:'none';
  const u=(f-384+392)/30;W.style.visibility=u>13.2?'visible':'hidden';
  [[50,301],[478,699],[892,1123],[1311,1528],[1697,1936],[1827,1936]].forEach(([a,b],i)=>{const k=out(seg(u,13.24+i*.05,13.72+i*.05),4),w=(b-a+196*SL)*k,x=a-196*SL;W.querySelector(`#k${i} path`).setAttribute('d',`M${x+196*SL} 59H${x+196*SL+w}L${x+w} 255H${x}Z`);W.children[i+1].setAttribute('transform',`translate(0 ${(1-k)*46})`)});
  show(D,out(seg(u,13.5,13.95),3),0,{rise:0});const r=io(seg(u,13.5,13.95));R1.style.transform=R2.style.transform=`scaleX(${r})`;R1.style.transformOrigin='100% 0';R2.style.transformOrigin='0 0';
  show(L.e1,out(seg(u,13.62,14.08),3),0);
};draw(0)});

const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,touch=matchMedia('(hover: none)').matches;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;

/* ---- The story: one set of cells, four arrangements ----
   0 portrait, 1 scattered records, 2 database table, 3 ring chart. Scroll position picks the arrangement. */
(()=>{
  const cv=$('#cells'),story=$('#story'),steps=$$('.beat',story),copies=$$('.step-copy',story);if(!cv||!window.CELLS)return;
  const ctx=cv.getContext('2d'),raw=atob(window.CELLS),N=raw.length/3,COLS=100,ROWS=110,INK='#15171b',TAXI='#f5b800';
  const cx=new Uint8Array(N),cy=new Uint8Array(N),tone=new Uint8Array(N),rnd=new Float32Array(N),rnd2=new Float32Array(N);
  let seed=7;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let i=0;i<N;i++){cx[i]=raw.charCodeAt(i*3);cy[i]=raw.charCodeAt(i*3+1);tone[i]=raw.charCodeAt(i*3+2);rnd[i]=rand();rnd2[i]=rand()}
  const mix=(a,b,k)=>a.map((v,i)=>Math.round(v+(b[i]-v)*k)),A=[18,20,24],M=[112,124,140],W=[247,248,250];
  const ramp=Array.from({length:16},(_,t)=>{const k=t/15,c=k<.5?mix(A,M,k*2):mix(M,W,k*2-1);return`rgb(${c})`});
  let vw,vh,S=[],ring,q=0,target=0,intro=calm?1:0,t0=0,raf=0,seen=true,mx=-999,my=-999,push=0;
  const state=()=>({x:new Float32Array(N),y:new Float32Array(N),s:new Float32Array(N),c:new Array(N)});
  function layout(){
    const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);vw=r.width;vh=r.height;cv.width=vw*d;cv.height=vh*d;ctx.setTransform(d,0,0,d,0,0);
    const small=vw<=760,edge=copies[0].offsetLeft,half=vw/2+Math.min(40,Math.max(14,vw*.025));S=[state(),state(),state(),state(),state()];
    const copyEnd=small?copies[0].offsetTop+copies[0].offsetHeight+14:0;const p=small?Math.min(vw/COLS,Math.max(vh*.3,vh-copyEnd)/ROWS):Math.min((vh-74)/ROWS,(vw/2-edge)*1.06/COLS),px=small?(vw-COLS*p)/2:vw-edge-COLS*p,py=vh-ROWS*p;
    const box=small?{x:edge,y:88,w:vw-edge*2,h:vh*.44}:{x:half,y:110,w:vw-edge-half,h:vh-146};
    const FW=14,FH=3,PER=7,FR=22,tp=Math.min(box.w/(PER*(FW+1.6)),box.h/(FR*(FH+1.15))),tx=box.x+(box.w-PER*(FW+1.6)*tp)/2,ty=box.y+(box.h-FR*(FH+1.15)*tp)/2;
    const R=Math.min(box.w,box.h)/2,rin=R*.6,gap=Math.sqrt(Math.PI*(R*R-rin*rin)/N);ring={x:box.x+box.w/2,y:box.y+box.h/2,r:rin};
    const spots=[];for(let a=rin+gap/2;a<R;a+=gap){const n=Math.round(2*Math.PI*a/gap);for(let k=0;k<n;k++)spots.push([k/n,a])}spots.sort((a,b)=>a[0]-b[0]);
    for(let i=0;i<N;i++){
      const f=Math.min(1,(ROWS-cy[i])/14);S[0].x[i]=px+cx[i]*p;S[0].y[i]=py+cy[i]*p;S[0].s[i]=p*.84*(.45+.55*f);S[0].c[i]=ramp[tone[i]];
      S[1].x[i]=small?rnd[i]*vw:half+(vw-half+12)*rnd[i];S[1].y[i]=small?74+rnd2[i]*vh*.44:rnd2[i]*vh*1.06-vh*.03;S[1].s[i]=p*(.4+1.5*Math.pow(rand(),4)+.35*rnd2[i]);S[1].c[i]=ramp[tone[i]];
      S[4].x[i]=S[1].x[i];S[4].y[i]=small?py+rnd2[i]*ROWS*p:S[1].y[i];S[4].s[i]=S[1].s[i];S[4].c[i]=S[1].c[i];
      const fld=Math.min(PER*FR-1,Math.floor(i/(N/(PER*FR)))),row=Math.floor(fld/PER),col=fld%PER,k=i%(FW*FH),len=row?6+((row*5+col*7+row*col*3+(row*row)%5)%9):FW;
      S[2].x[i]=tx+(col*(FW+1.6)+(k%FW)%len)*tp;S[2].y[i]=ty+(row*(FH+1.15)+Math.floor(k/FW))*tp;S[2].s[i]=tp*.86;S[2].c[i]=row?INK:TAXI;
      const sp=spots[Math.floor(i*spots.length/N)],a=sp[0]*2*Math.PI-Math.PI/2,lost=sp[0]<.1547;
      S[3].x[i]=ring.x+Math.cos(a)*sp[1]-gap*.4;S[3].y[i]=ring.y+Math.sin(a)*sp[1]-gap*.4;S[3].s[i]=gap*.8;S[3].c[i]=lost?TAXI:INK;
    }
    read();q=target;ask();
  }
  function read(){target=steps.reduce((s,e)=>s+clamp((innerHeight-e.getBoundingClientRect().top)/(innerHeight*.72)),0);const b=story.getBoundingClientRect();seen=b.bottom>0&&b.top<innerHeight}
  function draw(now){
    raf=0;if(!t0)t0=now;if(intro<1)intro=clamp((now-t0-120)/1700);q+=(target-q)*(calm?1:.14);if(Math.abs(target-q)<.0008)q=target;
    copies.forEach((el,k)=>{const o=clamp(1.6-Math.abs(q-k)*3.4);if(el._o===o)return;el._o=o;el.style.opacity=o;el.style.pointerEvents=o>.5?'auto':'none';el.style.translate=`0 ${((k-q)*(1-o)*70).toFixed(1)}px`});
    let a=Math.min(2,Math.floor(q)),m=q-a,A=S[a],B=S[a+1];if(intro<1&&q<.02){A=S[4];B=S[0];m=intro}
    const loose=A===S[1]||A===S[4]?1-m:B===S[1]?m:0,drift=calm?0:loose*7,sec=now/1000;ctx.clearRect(0,0,vw,vh);let last='';push+=((mx>-900?1:0)-push)*.12;
    for(let i=0;i<N;i++){
      const e=ease(clamp((m-rnd[i]*.34)/.66));let x=A.x[i]+(B.x[i]-A.x[i])*e,y=A.y[i]+(B.y[i]-A.y[i])*e;const s=A.s[i]+(B.s[i]-A.s[i])*e;
      if(drift>.05){x+=Math.sin(sec*.7+rnd[i]*40)*drift;y+=Math.cos(sec*.6+rnd2[i]*40)*drift}
      if(push>.01){const dx=x-mx,dy=y-my,d2=dx*dx+dy*dy;if(d2<8100){const d=Math.sqrt(d2)||1,f=(1-d/90)**2*34*push;x+=dx/d*f;y+=dy/d*f}}
      const c=e<.5?A.c[i]:B.c[i];if(c!==last){ctx.fillStyle=c;last=c}ctx.fillRect(x,y,s,s);
    }
    const lab=clamp((q-2.72)/.28);if(lab>0){ctx.globalAlpha=lab;ctx.fillStyle=INK;ctx.textAlign='center';ctx.textBaseline='alphabetic';if('fontStretch'in ctx)ctx.fontStretch='condensed';ctx.font=`600 ${ring.r*.46}px "Instrument Sans",sans-serif`;ctx.fillText('84.53%',ring.x,ring.y+ring.r*.12);ctx.font=`500 ${Math.max(14,ring.r*.15)}px "Instrument Sans",sans-serif`;ctx.fillText('stayed',ring.x,ring.y+ring.r*.38);ctx.globalAlpha=1}
    if(seen&&(intro<1||q!==target||drift>.05||(push>.01&&mx<-900)))ask();
  }
  const ask=()=>{if(!raf)raf=requestAnimationFrame(draw)};
  addEventListener('scroll',()=>{read();if(seen)ask()},{passive:true});let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(cv.clientWidth!==vw||Math.abs(cv.clientHeight-vh)>1)layout()},120)});
  if(!touch&&!calm){story.addEventListener('pointermove',e=>{const r=cv.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top;ask()},{passive:true});story.addEventListener('pointerleave',()=>{mx=my=-999;ask()})}
  copies.forEach((el,k)=>el.addEventListener('focusin',()=>{if(!el._o)scrollTo(0,k?steps[k-1].offsetTop+story.offsetTop:0)}));
  layout();document.fonts?.ready.then(layout);
})();

/* ---- Navigation ---- */
const nav=$('#nav'),toggle=$('.nav-toggle'),menu=open=>{nav.classList.toggle('open',open);toggle.setAttribute('aria-expanded',open);toggle.textContent=open?'Close':'Menu';document.body.style.overflow=open?'hidden':''};
toggle.addEventListener('click',()=>menu(!nav.classList.contains('open')));$$('#menu a').forEach(a=>a.addEventListener('click',()=>menu(false)));
addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});matchMedia('(min-width:1001px)').addEventListener('change',()=>menu(false));
const solid=()=>nav.classList.toggle('solid',$('#story').getBoundingClientRect().bottom<nav.offsetHeight);addEventListener('scroll',solid,{passive:true});solid();
function mark(links,margin){const map=new Map(links.map(a=>[$(a.getAttribute('href')),a]));const io=new IntersectionObserver(es=>es.forEach(e=>{const a=map.get(e.target);if(e.isIntersecting){links.forEach(l=>l.removeAttribute('aria-current'));a.setAttribute('aria-current','true')}else a.removeAttribute('aria-current')}),{rootMargin:margin});map.forEach((_,el)=>io.observe(el))}
mark($$('#menu a'),'-45% 0px -54% 0px');mark($$('.work-index a'),'-45% 0px -54% 0px');

/* ---- Accuracy grid: 100 complaints ---- */
$('#waffle').innerHTML=Array.from({length:100},(_,i)=>`<i class="${i<87?'a':i<95?'b':'c'}" style="--n:${i}"></i>`).join('');

/* ---- Entrances, website previews, statement ---- */
const once=(els,fn,o)=>{const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);fn(e.target)}}),o);els.forEach(e=>io.observe(e))};
once([$('#waffle')],e=>e.classList.add('in'),{threshold:.3});
if(!calm){
  const late=$$('.big,.job,.study-copy,.sql,.ledger li,tr,.cert,.about img').filter(e=>e.getBoundingClientRect().top>innerHeight);late.forEach(e=>e.classList.add('pre'));
  once(late,e=>{e.classList.add('show');e.classList.remove('pre');setTimeout(()=>e.classList.remove('show'),900)},{rootMargin:'0px 0px -8% 0px'});
  if(touch)once($$('.frame'),e=>setTimeout(()=>e.classList.add('tour'),700),{threshold:.6});
  const fill=$('#fill');fill.innerHTML=fill.textContent.trim().split(/\s+/).map(w=>`<span>${w}</span>`).join(' ');const words=$$('span',fill);
  const ink=()=>{const r=fill.getBoundingClientRect(),k=clamp((innerHeight*.88-r.top)/(innerHeight*.5));words.forEach((w,i)=>w.classList.toggle('off',i/words.length>=k))};addEventListener('scroll',ink,{passive:true});ink();
}

/* ---- Image viewer ---- */
const viewer=$('#viewer'),vimg=$('#viewer-img');
$$('[data-full]').forEach(b=>b.addEventListener('click',()=>{vimg.src=b.dataset.full;vimg.alt=$('img',b).alt;$('#viewer-title').textContent=b.dataset.title;viewer.showModal();$('.viewer-scroll').scrollTop=0;document.body.style.overflow='hidden'}));
$('#viewer-close').addEventListener('click',()=>viewer.close());viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close()});viewer.addEventListener('close',()=>{document.body.style.overflow='';vimg.removeAttribute('src')});

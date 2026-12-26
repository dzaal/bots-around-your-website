/* Bots around your website 0.5.0: canvas, everyone steers around everyone
   https://github.com/dzaal/bots-around-your-website · MIT License · Copyright (c) 2026 Dirk Zaal
   BotsOrbit.draw(element, data) draws it; call it again with new data and the figures come and go. */
(function(){'use strict';
// Texts: English, or your own translation in data.texts: {"Search engines": "Zoekmachines"}
const i18n={language:'en',texts:{},text(s){return this.texts[s]||s;},format(s,v){return this.text(s).replace(/\{(\w+)\}/g,(m,k)=>Object.hasOwn(v,k)?String(v[k]):m);}};
const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const num=n=>Number(n||0).toLocaleString(i18n.language),STATE={},figures=new Map();let shotUrl='',flagPath='flags/';
// Kind: [name, colour, allowed in, direction it comes from in degrees: 0 east, 90 south, 180 west, 270 north]
const KINDS={visitors:['Visitors','#007fff',1,270],ai_search:['AI search engines','#14532d',1,196],search:['Search engines','#15803d',1,178],seo:['SEO & marketing','#4d7c0f',1,142],
  social:['Social previews','#0f766e',1,124],ai_user:['AI assistants','#10b981',1,160],service:['Services & monitors','#65a30d',1,106],ai_training:['AI training','#4ade80',1,88],
  password_guessers:['Password guessers','#172554',0,4],tool:['Attack & scan tools','#1e40af',0,22],headless:['Headless browsers','#2563eb',0,44],imitation:['Browser imitation','#0369a1',0,58],
  library:['HTTP libraries','#0ea5e9',0,-12],empty:['Empty user agent','#60a5fa',0,34],other:['Other bots','#6366f1',0,14]};
// Distances in CSS pixels of the unzoomed picture, times in seconds, speeds in pixels per second
const CONFIG={
  height:360,heightSmall:290,small:440,           // height of the picture; the lower one below this width
  outer:{maxRx:360,side:60,sideShare:.13,top:44}, // room outside the outer perimeter
  inner:.8,                                       // inner perimeter as a share of the outer one
  ring:'#d5dee8',shield:'#8aa4d6',
  figure:{radius:10,scale:.92,minScale:.5,gap:1.12,fill:.62}, // size of a figure; it shrinks to minScale in a crowd
  spread:.26,anywhere:.14,margin:16,              // spread around the direction (radians), share of bad bots from anywhere, start outside the picture
  // The rebound starts at the incoming speed and stops after rebound seconds (easeOutQuad): distance = speed × rebound / 2 = 30–40 px
  bad:{speed:[200,266],rebound:.3,perSecond:4.5,minGap:.09,wait:[0,.35],max:200},
  arc:{length:46,width:7,seconds:.75,color:'#1e3a8a'},
  good:{speed:[75,125],brake:110,dwell:[10,60],fill:8,gap:[.07,1.2],retire:[.12,.5],wait:[0,.5]},
  flock:{separation:130,cohesion:4,spring:.7,damping:2.6,edge:160,maxSpeed:22},
  drift:{size:[3,8],period:[9,19]},
  zoom:{max:6,wheel:.0016,ease:13,click:5}};
// The nearest point of an ellipse around 0,0
function orbNear(a,b,x,y){
  const px=Math.abs(x),py=Math.abs(y);let tx=Math.SQRT1_2,ty=Math.SQRT1_2;
  for(let i=0;i<6;i++){
    const ex=(a*a-b*b)*tx*tx*tx/a,ey=(b*b-a*a)*ty*ty*ty/b,r=Math.hypot(a*tx-ex,b*ty-ey),qx=px-ex,qy=py-ey,q=Math.hypot(qx,qy)||1e-9;
    tx=Math.min(1,Math.max(0,(qx*r/q+ex)/a));ty=Math.min(1,Math.max(0,(qy*r/q+ey)/b));const n=Math.hypot(tx,ty)||1;tx/=n;ty/=n;
  }
  return [x<0?-a*tx:a*tx,y<0?-b*ty:b*ty];
}
function orbGeometry(W){
  const C=CONFIG,o=C.outer,H=W<C.small?C.heightSmall:C.height,rx=Math.max(70,Math.min(o.maxRx,W/2-Math.max(o.side,W*o.sideShare))),ry=Math.min(H/2-o.top,rx*1.2);
  return {W,H,cx:W/2,cy:H/2,rx,ry,ix:rx*C.inner,iy:ry*C.inner};
}
// How many figures fit inside the inner perimeter, and how large they are when n of them are there
function orbRoom(G,n){
  const f=CONFIG.figure,area=(Math.PI*G.ix*G.iy-90*76)*f.fill,cell=2*f.radius*f.gap;
  return {max:Math.max(1,Math.floor(area/(cell*f.minScale)**2)),scale:Math.max(f.minScale,Math.min(f.scale,Math.sqrt(area/Math.max(1,n))/cell))};
}
// The simulation. setTargets() says how many figures every kind may have, step(dt) moves time on; it knows nothing of the screen
// or of where the numbers come from. A figure counts for its kind from SPAWNING until REMOVED
function orbEngine(rnd=Math.random){
  const C=CONFIG,N=20,live=[],pool=[],arcs=[],groups=new Map(),between=r=>r[0]+(r[1]-r[0])*rnd(),bell=()=>rnd()+rnd()+rnd()-1.5;
  let G=null,scale=C.figure.scale,wanted=0,lastBad=-1,clock=0,cols=0,rows=0,heads=new Int32Array(0);
  const radius=()=>C.figure.radius*scale;
  // The size follows the figures that are there, also those still leaving after a drop in the numbers
  const wantScale=()=>{let n=0;for(const e of live)if(!e.bad)n++;return orbRoom(G,Math.max(n,wanted)).scale;};
  // The place of the website: its icon and the name below it
  const onSite=(x,y,m)=>Math.abs(x-G.cx)<34+m&&y>G.cy-29-m&&y<G.cy+31+m;
  const inInner=(x,y,m)=>((x-G.cx)/(G.ix-m))**2+((y-G.cy)/(G.iy-m))**2<=1;
  // Where a ray from the centre leaves the picture, plus the margin
  function edge(a){
    const c=Math.cos(a),s=Math.sin(a),m=C.margin,d=Math.min((G.W/2+m)/Math.max(1e-6,Math.abs(c)),(G.H/2+m)/Math.max(1e-6,Math.abs(s)));
    return [G.cx+c*d,G.cy+s*d];
  }
  // A route is a quadratic curve stored as N+1 points with the distance travelled at each
  function route(e,x0,y0,x1,y1,x2,y2){
    let px=x0,py=y0,len=0;e.seg=1;
    for(let i=0;i<=N;i++){const t=i/N,u=1-t,x=u*u*x0+2*u*t*x1+t*t*x2,y=u*u*y0+2*u*t*y1+t*t*y2;len+=Math.hypot(x-px,y-py);e.path[i*3]=px=x;e.path[i*3+1]=py=y;e.path[i*3+2]=len;}
    e.len=len;
  }
  function follow(e,s){
    const p=e.path;while(e.seg<N&&p[e.seg*3+2]<s)e.seg++;
    const i=e.seg*3,a=p[i-1],f=Math.min(1,Math.max(0,(s-a)/((p[i+2]-a)||1)));e.ax=p[i-3]+(p[i]-p[i-3])*f;e.ay=p[i-2]+(p[i+1]-p[i-2])*f;
  }
  // A free place inside the inner perimeter, near the figures of the same kind on the side they come from
  function place(g){
    const r=radius(),need=2*r*C.figure.gap+3,m=r+3,hx=G.cx+G.ix*.66*Math.cos(g.dir),hy=G.cy+G.iy*.66*Math.sin(g.dir);let best=null,top=-Infinity;
    for(let i=0;i<60;i++){
      if(i>=28&&best&&top>-1e3)break;
      const a=i<20?g.dir+bell()*(.35+i*.07):rnd()*2*Math.PI,f=Math.sqrt(.1+.9*rnd()),x=G.cx+G.ix*f*Math.cos(a),y=G.cy+G.iy*f*Math.sin(a);
      if(!inInner(x,y,m)||onSite(x,y,m))continue;
      let near=need;for(const o of live)if(!o.bad&&o.state!=='DEPARTING'){const d=Math.hypot(o.dx-x,o.dy-y);if(d<near)near=d;}
      const score=-(need-near)*8-Math.hypot(x-hx,y-hy)*.25;if(score>top){top=score;best=[x,y];}
    }
    return best||[G.cx+G.ix*.7*Math.cos(g.dir),G.cy+G.iy*.7*Math.sin(g.dir)];
  }
  // Straight at the website from x,y: how far until the rim of the figure touches the outer perimeter, and where it touches
  function aim(e,x,y){
    const dx=G.cx-x,dy=G.cy-y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,r=radius(),cut=d-1/Math.hypot(ux/G.rx,uy/G.ry);let lo=0,hi=Math.max(0,cut),n;
    for(let i=0;i<22;i++){const m=(lo+hi)/2,qx=x+ux*m-G.cx,qy=y+uy*m-G.cy;n=orbNear(G.rx,G.ry,qx,qy);if(Math.hypot(qx-n[0],qy-n[1])>r)lo=m;else hi=m;}
    n=orbNear(G.rx,G.ry,x+ux*hi-G.cx,y+uy*hi-G.cy);
    e.ax=x;e.ay=y;e.ux=ux;e.uy=uy;e.len=hi;e.hit=Math.atan2(n[1]/G.ry,n[0]/G.rx);
  }
  // The address a new figure stands for: the least used one of its kind
  function record(g){let best=null;for(const q of g.recs)if(!best||q.used<best.used)best=q;if(best)best.used++;return best;}
  function spawn(g){
    const e=pool.pop()||{path:new Float32Array((N+1)*3)};
    e.g=g;e.bad=g.bad;e.rec=record(g);e.state='SPAWNING';e.t=0;e.alpha=1;e.ox=e.oy=e.vx=e.vy=0;e.moved=0;
    const a=g.bad&&rnd()<C.anywhere?rnd()*2*Math.PI:g.dir+bell()*2*C.spread,[x,y]=edge(a);e.from=a;
    if(g.bad){e.v=between(C.bad.speed);e.wait=between(C.bad.wait);aim(e,x,y);}
    else{
      e.v=between(C.good.speed);e.wait=between(C.good.wait);e.dwell=between(C.good.dwell);
      [e.dx,e.dy]=place(g);const bend=(rnd()-.5)*.3;route(e,x,y,(x+e.dx)/2-(e.dy-y)*bend,(y+e.dy)/2+(e.dx-x)*bend,e.dx,e.dy);e.ax=x;e.ay=y;
      e.wx=between(C.drift.size);e.wy=between(C.drift.size);e.fx=2*Math.PI/between(C.drift.period);e.fy=2*Math.PI/between(C.drift.period);e.px=rnd()*6.3;e.py=rnd()*6.3;
    }
    e.x=x;e.y=y;live.push(e);g.n++;return e;
  }
  // Leave on the other side, around the website instead of across it
  function depart(e){
    const x=e.ax=e.x-e.ox,y=e.ay=e.y-e.oy,out=e.from+Math.PI+bell()*.5,[ex,ey]=edge(out),c=Math.cos(out),s=Math.sin(out),side=(x-G.cx)*-s+(y-G.cy)*c>=0?1:-1;
    for(let k=0;k<7;k++){
      const w=side*k*34;route(e,x,y,(x+ex)/2-s*w,(y+ey)/2+c*w,ex,ey);let clear=true;
      for(let i=1;i<=N;i++)if(onSite(e.path[i*3],e.path[i*3+1],radius()*.6)){clear=false;break;}
      if(clear)break;
    }
    e.state='DEPARTING';e.t=0;
  }
  function move(e,dt){
    e.t+=dt;
    if(e.state==='SPAWNING'){if(e.t<e.wait)return;e.t-=e.wait;e.state='APPROACHING';}
    if(e.bad){
      if(e.state==='APPROACHING'){
        const s=Math.min(e.len,e.v*e.t);e.x=e.ax+e.ux*s;e.y=e.ay+e.uy*s;
        // The frame of the impact shows the figure exactly at the perimeter; the rebound starts from there
        if(s>=e.len){e.state='IMPACT';e.t=0;e.hx=e.x;e.hy=e.y;arcs.push({a:e.hit,t:0});}
        return;
      }
      const T=C.bad.rebound,u=Math.min(1,e.t/T),back=e.v*T/2*(1-(1-u)*(1-u));
      e.state=u>=1?'REMOVED':u>=.5?'FADING':'REBOUNDING';e.x=e.hx-e.ux*back;e.y=e.hy-e.uy*back;e.alpha=1-u;return;
    }
    if(e.state==='APPROACHING'){
      const D=Math.min(e.len*.7,C.good.brake),t1=(e.len-D)/e.v,u=(e.t-t1)*e.v/(2*D);
      follow(e,u<=0?e.v*e.t:e.len-D*(1-Math.min(1,u))**2);if(u>=1){e.state='DWELLING';e.t=0;}
    }else if(e.state==='DWELLING'){
      const k=Math.min(1,e.t/3),w=k*k*(3-2*k);e.ax=e.dx+w*e.wx*Math.sin(e.fx*e.t+e.px);e.ay=e.dy+w*e.wy*Math.sin(e.fy*e.t+e.py);
      if(e.t>=e.dwell){depart(e);return;}
    }else if(e.state==='DEPARTING'){
      const D=Math.min(e.len*.5,C.good.brake),T=2*D/e.v,s=e.t<T?D*(e.t/T)**2:D+e.v*(e.t-T);follow(e,s);if(s>=e.len)e.state='REMOVED';
    }
    e.x=e.ax+e.ox;e.y=e.ay+e.oy;
  }
  // Separation, cohesion and the borders of the inner perimeter act on an offset from the route, so they never block a figure
  function flock(dt){
    const F=C.flock,r=radius(),sep=2*r*C.figure.gap+2,nc=Math.ceil(G.W/sep)+2,nr=Math.ceil(G.H/sep)+2;
    if(nc!==cols||nr!==rows){cols=nc;rows=nr;heads=new Int32Array(nc*nr);}heads.fill(-1);
    for(const g of groups.values())g.sx=g.sy=g.sn=0;
    for(let i=0;i<live.length;i++){const e=live[i];e.cell=-1;if(e.bad||e.state==='SPAWNING'||e.state==='REMOVED')continue;
      if(e.state==='DWELLING'){e.g.sx+=e.x;e.g.sy+=e.y;e.g.sn++;}
      const c=Math.floor(e.x/sep)+1,q=Math.floor(e.y/sep)+1;if(c<0||q<0||c>=cols||q>=rows)continue;e.cell=q*cols+c;e.next=heads[e.cell];heads[e.cell]=i;}
    for(let i=0;i<live.length;i++){const e=live[i];if(e.cell<0)continue;
      let fx=-F.spring*e.ox,fy=-F.spring*e.oy;const c=e.cell%cols,q=(e.cell-c)/cols;
      if(e.state==='DWELLING'){
        for(let y=Math.max(0,q-1);y<=Math.min(rows-1,q+1);y++)for(let x=Math.max(0,c-1);x<=Math.min(cols-1,c+1);x++)for(let j=heads[y*cols+x];j>=0;j=live[j].next){
          if(j===i||live[j].state!=='DWELLING')continue;const o=live[j];let dx=e.x-o.x,dy=e.y-o.y,d=Math.hypot(dx,dy);if(d>=sep)continue;
          if(d<.01){dx=i<j?1:-1;dy=0;d=1;}const f=F.separation*(1-d/sep);fx+=dx/d*f;fy+=dy/d*f;}
        const g=e.g;if(g.sn>1){const dx=g.sx/g.sn-e.x,dy=g.sy/g.sn-e.y,d=Math.hypot(dx,dy);if(d>sep){fx+=dx/d*F.cohesion;fy+=dy/d*F.cohesion;}}
        const dx=e.x-G.cx,dy=e.y-G.cy,d=Math.hypot(dx,dy)||1;
        if(!inInner(e.x,e.y,r+2)){fx-=dx/d*F.edge;fy-=dy/d*F.edge;}else if(onSite(e.x,e.y,r+2)){fx+=dx/d*F.edge;fy+=dy/d*F.edge;}
      }
      const k=Math.exp(-F.damping*dt);e.vx=(e.vx+fx*dt)*k;e.vy=(e.vy+fy*dt)*k;const v=Math.hypot(e.vx,e.vy);if(v>F.maxSpeed){e.vx*=F.maxSpeed/v;e.vy*=F.maxSpeed/v;}
      e.ox+=e.vx*dt;e.oy+=e.vy*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;
    }
  }
  // New figures come one by one at random intervals; a kind with too many lets the ones that stayed longest go first
  function populate(dt){
    let weight=0,total=0;for(const g of groups.values())if(g.bad&&g.target){weight+=Math.sqrt(g.target);total+=g.target;}
    const rate=Math.min(C.bad.perSecond,.6+total*.3);
    for(const [key,g] of groups){
      if(g.n<g.target){
        g.next-=dt;if(g.next>0)continue;
        if(g.bad&&clock-lastBad<C.bad.minGap){g.next=C.bad.minGap*(1+rnd());continue;}
        spawn(g);if(g.bad)lastBad=clock;
        const mean=g.bad?weight/(rate*Math.sqrt(g.target)):Math.max(C.good.gap[0],Math.min(C.good.gap[1],C.good.fill/Math.max(1,g.target-g.n)));g.next=mean*(.3+1.4*rnd());
      }else if(!g.bad&&g.n>g.target){
        g.retire-=dt;if(g.retire>0)continue;g.retire=between(C.good.retire)/Math.max(1,(g.n-g.target)/12);let leaving=0,old=null;
        for(const e of live)if(e.g===g){if(e.state==='DEPARTING')leaving++;else if(e.state==='DWELLING'&&(!old||e.t>old.t))old=e;}
        if(old&&g.n-leaving>g.target)depart(old);
      }else if(!g.n&&!g.target)groups.delete(key);
    }
  }
  const drop=i=>{const e=live[i];e.g.n--;if(e.rec)e.rec.used--;e.rec=null;pool.push(e);live[i]=live[live.length-1];live.pop();};
  return {live,arcs,groups,get scale(){return scale;},get G(){return G;},
    // Another size: everything keeps its place in proportion to the perimeters
    setGeometry(g){
      const old=G;G=g;if(!old||old.W===g.W&&old.H===g.H)return;const kx=g.rx/old.rx,ky=g.ry/old.ry,X=x=>g.cx+(x-old.cx)*kx,Y=y=>g.cy+(y-old.cy)*ky;
      for(const e of live){
        e.x=X(e.x);e.y=Y(e.y);
        if(!e.bad){e.ax=X(e.ax);e.ay=Y(e.ay);e.dx=X(e.dx);e.dy=Y(e.dy);e.ox*=kx;e.oy*=ky;for(let i=0;i<=N;i++){e.path[i*3]=X(e.path[i*3]);e.path[i*3+1]=Y(e.path[i*3+1]);}}
        else if(e.state==='SPAWNING')aim(e,e.x,e.y);else if(e.state==='APPROACHING'){aim(e,e.x,e.y);e.t=0;}else{e.hx=X(e.hx);e.hy=Y(e.hy);}
      }
    },
    // list: [{key, bad, dir (degrees), target, ips: [[ip, requests, blocked]]}]. Figures on their way are never cleared
    setTargets(list){
      const seen=new Set();let good=0;
      for(const q of list){
        seen.add(q.key);let g=groups.get(q.key);if(!g)groups.set(q.key,g={key:q.key,n:0,next:rnd()*.8,retire:0,sx:0,sy:0,sn:0,recs:[]});
        const old=new Map(g.recs.map(r=>[r.ip,r]));g.k=q.k;g.bad=q.bad;g.dir=q.dir*Math.PI/180;g.target=q.target;if(!q.bad)good+=q.target;
        g.recs=q.ips.map(([ip,req,off])=>{const r=old.get(ip)||{ip,used:0};r.req=req;r.off=off;old.delete(ip);return r;});
        if(old.size)for(const e of live)if(e.g===g&&e.rec&&old.get(e.rec.ip)===e.rec)e.rec=record(g)||e.rec;
      }
      for(const g of groups.values())if(!seen.has(g.key))g.target=0;
      wanted=good;
    },
    step(dt){
      if(!G||!(dt>0))return;clock+=dt;scale+=(wantScale()-scale)*Math.min(1,dt*1.5);
      populate(dt);for(const e of live)move(e,dt);flock(dt);
      for(let i=live.length-1;i>=0;i--)if(live[i].state==='REMOVED')drop(i);
      for(let i=arcs.length-1;i>=0;i--)if((arcs[i].t+=dt)>=C.arc.seconds)arcs.splice(i,1);
    },
    // Reduced motion: everyone at their place, bad bots against the outer perimeter, nothing moves
    settle(){
      if(!G)return;for(let i=live.length-1;i>=0;i--)drop(i);arcs.length=0;scale=wantScale();
      for(const g of groups.values())while(g.n<g.target){const e=spawn(g);if(e.bad){e.x=e.ax+e.ux*e.len;e.y=e.ay+e.uy*e.len;e.state='IMPACT';e.hx=e.x;e.hy=e.y;}else{e.x=e.ax=e.dx;e.y=e.ay=e.dy;e.state='DWELLING';}}
    },
    // The figure at a point of the picture
    at(x,y){let best=null,d=(radius()+3)**2;for(const e of live){const q=(e.x-x)**2+(e.y-y)**2;if(e.state!=='SPAWNING'&&q<d){d=q;best=e;}}return best;}
  };
}
// The picture: one element that lives as long as the page and moves into the card after every redraw of the overview
function orbStage(){
  const C=CONFIG,Z=C.zoom,E=orbEngine(),el=document.createElement('div'),still=window.matchMedia('(prefers-reduced-motion:reduce)');
  el.className='bo-stage';el.tabIndex=0;el.setAttribute('role','group');
  el.innerHTML='<canvas></canvas><svg class="bo-svg" role="img"><g></g></svg><div class="bo-hint"></div>';
  const cv=el.children[0],svg=el.children[1],world=svg.firstElementChild,hint=el.children[2],ctx=cv.getContext('2d'),view={k:1,x:0,y:0},goal={k:1,x:0,y:0},ptr=new Map(),sprites=new Map();
  let raf=0,last=0,seen=true,measure=false,dpr=1,site=['',0],hover='',drag=null,moved=0,mouse=null,ticks=0,settled='',shownSite='';
  const S={el,engine:E,view,active:false,get busy(){return ptr.size>0;}};
  // A figure as a bitmap, drawn once by drawFigure per colour and size; until a sharper one is ready the previous one is used
  function sprite(e){
    const k=e.g.k,info=KINDS[k],off=!!e.rec?.off,key=k+(off?'!':''),need=E.scale*dpr*view.k,q=[1,1.5,2,3,4,6,8,12].find(v=>v>=need)||12;let s=sprites.get(key);
    if(!s)sprites.set(key,s={img:null,q:0});
    if(s.q!==q){s.q=q;const im=new Image(),px=Math.round(24*q);
      im.onload=()=>{if(s.q!==q)return;const c=document.createElement('canvas');c.width=c.height=px;c.getContext('2d').drawImage(im,0,0,px,px);s.img=c;kick();};
      im.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+px+'" height="'+px+'" viewBox="0 0 24 24">'+drawFigure(12,14,info[1],k==='visitors'?'visitor':info[2]?'good':'bad',1)
        +(off?'<path d="M5 5l14 14M19 5l-14 14" stroke="#c23946" stroke-width="2.4" stroke-linecap="round"/>':'')+'</svg>');}
    return s.img;
  }
  function draw(){
    const G=E.G;if(!G)return;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);
    ctx.setTransform(dpr*view.k,0,0,dpr*view.k,dpr*view.x,dpr*view.y);
    const ring=(rx,ry,col,w)=>{ctx.beginPath();ctx.ellipse(G.cx,G.cy,rx,ry,0,0,2*Math.PI);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();};
    ring(G.ix,G.iy,C.ring,1);ring(G.rx,G.ry,C.shield,1.6);
    // Impact: the part of the perimeter around the point of contact, equally long everywhere on the ellipse
    ctx.lineCap='round';ctx.strokeStyle=C.arc.color;
    for(const a of E.arcs){const p=1-a.t/C.arc.seconds,h=C.arc.length/2/Math.hypot(G.rx*Math.sin(a.a),G.ry*Math.cos(a.a));
      for(const [l,w,o] of [[1,.45,.35],[.72,.75,.5],[.42,1,1]]){ctx.globalAlpha=p*p*o;ctx.lineWidth=C.arc.width*w;ctx.beginPath();ctx.ellipse(G.cx,G.cy,G.rx,G.ry,0,a.a-h*l,a.a+h*l);ctx.stroke();}}
    const z=24*E.scale,oy=z*14/24-1;
    for(const e of E.live){if(e.state==='SPAWNING')continue;const im=sprite(e);if(!im)continue;ctx.globalAlpha=e.alpha*(hover&&hover!==e.g.k?.18:1);ctx.drawImage(im,e.x-z/2,e.y-oy,z,z);}
    ctx.globalAlpha=1;
  }
  function kick(){if(!raf&&el.isConnected&&seen&&!document.hidden){last=0;raf=requestAnimationFrame(frame);}}
  function frame(now){
    raf=0;if(!el.isConnected||!seen||document.hidden)return;
    if(measure){raf=1;fit();raf=0;}if(!E.G)return;
    // A long pause (a hidden tab) does not count: the simulation goes on where it was
    const dt=last?Math.min(.05,(now-last)/1000):1/60,f=1-Math.exp(-dt*Z.ease);last=now;let turning=false;
    if(Math.abs(goal.k-view.k)+Math.abs(goal.x-view.x)/99+Math.abs(goal.y-view.y)/99>.001){for(const q of ['k','x','y'])view[q]+=(goal[q]-view[q])*f;turning=true;}else Object.assign(view,goal);
    const t='translate('+view.x.toFixed(2)+' '+view.y.toFixed(2)+') scale('+view.k.toFixed(4)+')';if(world.getAttribute('transform')!==t)world.setAttribute('transform',t);
    if(!still.matches){settled='';E.step(dt);}else{const sig=JSON.stringify([E.G.W,[...E.groups.values()].map(g=>[g.key,g.target])]);if(sig!==settled){settled=sig;E.settle();}}
    if(mouse&&++ticks%12===0)under();
    draw();if(!still.matches||turning)raf=requestAnimationFrame(frame);
  }
  function fit(){
    measure=false;const W=Math.round(el.clientWidth);if(!W)return;const d=Math.min(2,window.devicePixelRatio||1);
    if(E.G?.W!==W){E.setGeometry(orbGeometry(W));Object.assign(goal,{k:1,x:0,y:0});Object.assign(view,goal);el.style.height=E.G.H+'px';svg.setAttribute('viewBox','0 0 '+W+' '+E.G.H);shownSite='';if(S.apply)S.apply();}
    const w=Math.round(W*d),h=Math.round(E.G.H*d);if(cv.width!==w||cv.height!==h){dpr=d;cv.width=w;cv.height=h;draw();}
    const key=E.G.W+'|'+site.join('|');if(key!==shownSite){shownSite=key;world.innerHTML=orbitSite(E.G,site[0],site[1]);}
    kick();
  }
  // Zoom and pan. The picture never shows anything outside the unzoomed view, so figures always start out of sight
  const clamp=()=>{const G=E.G;goal.x=Math.min(0,Math.max(G.W*(1-goal.k),goal.x));goal.y=Math.min(0,Math.max(G.H*(1-goal.k),goal.y));};
  const zoomAt=(x,y,f)=>{const k=Math.max(1,Math.min(Z.max,goal.k*f)),r=k/goal.k;goal.x=x-(x-goal.x)*r;goal.y=y-(y-goal.y)*r;goal.k=k;clamp();kick();};
  const pan=(x,y)=>{goal.x+=x;goal.y+=y;clamp();Object.assign(view,{x:goal.x,y:goal.y});kick();};
  const reset=()=>{goal.k=1;goal.x=goal.y=0;kick();};
  function label(){hint.textContent=i18n.text(S.active?'Scroll to zoom, drag to move, double-click to reset, Esc to stop':'Click to zoom and move');}
  function activate(on){if(S.active===on)return;S.active=on;el.classList.toggle('on',on);label();if(!on)reset();}
  const point=e=>{const b=cv.getBoundingClientRect(),s=E.G.W/(b.width||1);return [(e.clientX-b.left)*s,(e.clientY-b.top)*s];};
  // The figure below the pointer: its address as a tip, its card in the legend; also when it walks away from a still pointer
  function under(){
    const h=mouse&&!ptr.size?E.at((mouse[0]-view.x)/view.k,(mouse[1]-view.y)/view.k):null;
    if(h)el.dataset.tip=orbitTip(h);else if(el.dataset.tip){delete el.dataset.tip;const t=document.getElementById('bo-tip');if(t)t.hidden=true;}
    orbitLight(h?h.g.k:'',true);
  }
  const gap=()=>{const [a,b]=[...ptr.values()];return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])||1];};
  el.addEventListener('pointerdown',e=>{if(e.button!==0)return;if(!ptr.size)moved=0;ptr.set(e.pointerId,point(e));try{el.setPointerCapture(e.pointerId);}catch(err){}
    if(ptr.size===2){activate(true);moved=99;drag=gap();}});
  el.addEventListener('pointermove',e=>{
    const p=point(e),q=ptr.get(e.pointerId);
    if(!q){if(e.pointerType!=='touch'){mouse=p;under();}return;}
    ptr.set(e.pointerId,p);moved+=Math.hypot(p[0]-q[0],p[1]-q[1]);
    if(ptr.size===2){const n=gap();pan(n[0]-drag[0],n[1]-drag[1]);zoomAt(n[0],n[1],n[2]/drag[2]);Object.assign(view,goal);drag=n;}
    else if(ptr.size===1&&S.active&&moved>Z.click){el.classList.add('drag');delete el.dataset.tip;pan(p[0]-q[0],p[1]-q[1]);}
  });
  const up=e=>{if(!ptr.delete(e.pointerId))return;if(!ptr.size){el.classList.remove('drag');if(e.type==='pointerup'&&moved<=Z.click)activate(true);}};
  for(const t of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(t,up);
  el.addEventListener('pointerleave',()=>{under(mouse=null);});
  el.addEventListener('wheel',e=>{if(!S.active)return;e.preventDefault();const [x,y]=point(e);zoomAt(x,y,Math.exp(-e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?300:1)*Z.wheel));},{passive:false});
  el.addEventListener('dblclick',e=>{e.preventDefault();reset();});
  el.addEventListener('keydown',e=>{
    if(!S.active){if(e.key==='Enter'||e.key===' '){e.preventDefault();activate(true);}return;}
    const G=E.G,m={ArrowLeft:[40,0],ArrowRight:[-40,0],ArrowUp:[0,40],ArrowDown:[0,-40]}[e.key];
    if(m)pan(m[0],m[1]);else if(e.key==='+'||e.key==='=')zoomAt(G.W/2,G.H/2,1.3);else if(e.key==='-')zoomAt(G.W/2,G.H/2,1/1.3);else if(e.key==='0')reset();else return;e.preventDefault();
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.active){e.stopPropagation();activate(false);}},true);
  document.addEventListener('pointerdown',e=>{if(S.active&&!el.contains(e.target))activate(false);},true);
  document.addEventListener('visibilitychange',kick);still.addEventListener?.('change',kick);
  new ResizeObserver(fit).observe(el);
  new IntersectionObserver(es=>{seen=es[es.length-1].isIntersecting;kick();}).observe(el);
  S.light=k=>{hover=k;if(still.matches)kick();};
  // Into the slot of a freshly drawn card. The page layout gives the card its final width only after this, and no resize is
  // reported when that is the width of before: so measure at the next frame, never here
  S.mount=slot=>{const focus=S.focus;S.focus=false;slot.replaceWith(el);label();measure=true;kick();if(focus)el.focus({preventScroll:true});};
  // New numbers: only the targets of the simulation change
  S.set=(dom,total,groups,aria)=>{site=[dom,total];el.setAttribute('aria-label',aria);svg.setAttribute('aria-label',aria);S.apply=()=>E.setTargets(orbitTargets(E.G,groups).list);if(E.G)S.apply();measure=true;kick();};
  return S;
}
// How many figures every kind gets: one per address. More than fit: the largest group (mostly visitors) gives way first.
// A blocked address of an allowed kind does not get in either: it bounces off like a bad bot
function orbitTargets(G,groups){
  const list=[];
  for(const g of groups){const [,,ok,dir]=KINDS[g.k],on=ok?g.ips.filter(q=>!q[2]):[],off=ok?g.ips.filter(q=>q[2]):g.ips;
    if(on.length)list.push({key:g.k,k:g.k,bad:false,dir,ips:on,target:on.length});if(off.length)list.push({key:g.k+'!',k:g.k,bad:true,dir,ips:off,target:off.length});}
  const limit=(qs,max)=>{let n=qs.reduce((a,q)=>a+q.target,0);while(n>max){const big=qs.reduce((a,b)=>b.target>a.target?b:a);if(big.target<2)break;big.target--;n--;}};
  limit(list.filter(q=>!q.bad),orbRoom(G,1).max);limit(list.filter(q=>q.bad),CONFIG.bad.max);
  return {list,drawn:list.reduce((a,q)=>a+q.target,0)};
}
const orbShort=(s,n)=>s.length>n?s.slice(0,n-1)+'…':s;
// The website in the middle: a browser window with the number of connections, and its name
function orbitSite(G,dom,total){
  const {cx,cy}=G,f=v=>v.toFixed(1);
  return '<rect x="'+f(cx-32)+'" y="'+f(cy-27)+'" width="64" height="40" rx="5" fill="#0B2D4F"/><rect x="'+f(cx-28)+'" y="'+f(cy-19)+'" width="56" height="28" rx="2" fill="#dbe7f2"/><circle cx="'+f(cx-27)+'" cy="'+f(cy-23)+'" r="1.3" fill="#fff"/><circle cx="'+f(cx-22.5)+'" cy="'+f(cy-23)+'" r="1.3" fill="#fff"/>'
    +'<text class="bo-c" x="'+f(cx)+'" y="'+f(cy+1)+'" text-anchor="middle">'+num(total)+'</text><text class="bo-d" x="'+f(cx)+'" y="'+f(cy+27)+'" text-anchor="middle">'+escapeHtml(orbShort(dom,Math.max(12,Math.floor(G.ix*1.3/6.4))))+'</text>';
}
// A card per kind below the picture, so the way in stays free on every side
function orbitLegend(groups,W){
  const n=Math.max(1,Math.min(groups.length,Math.floor((W+8)/(W<440?150:178)))),cw=(W-2-(n-1)*8)/n,h=39,wide=cw>165,f=v=>v.toFixed(1),H=Math.ceil(groups.length/n)*(h+6)-4;let g='';
  groups.forEach((q,i)=>{const x=1+(i%n)*(cw+8),y=1+Math.floor(i/n)*(h+6),[name,c,ok]=KINDS[q.k],sub=q.off?i18n.format('{n} blocked',{n:num(q.off)}):i18n.format('{n} requests',{n:num(q.req)});
    g+='<g class="bo-card" data-g="'+q.k+'"><rect x="'+f(x)+'" y="'+f(y)+'" width="'+f(cw)+'" height="'+h+'" rx="6" fill="#fff" stroke="'+c+'" stroke-opacity=".6"/>'+drawFigure(x+15,y+h/2+2,c,q.k==='visitors'?'visitor':ok?'good':'bad',1)
      +'<text class="bo-n'+(wide?'':' sm')+'" x="'+f(x+29)+'" y="'+f(y+h/2-2)+'">'+escapeHtml(orbShort(i18n.text(name),wide?21:18))+'<title>'+escapeHtml(i18n.text(name))+'</title></text><text class="bo-s'+(q.off?' off':'')+'" x="'+f(x+29)+'" y="'+f(y+h/2+10)+'">'+escapeHtml(orbShort(sub,wide?20:14))+'</text>'
      +'<text class="bo-v" x="'+f(x+cw-8)+'" y="'+f(y+h/2+11)+'" text-anchor="end" style="fill:'+c+'">'+num(q.ips.length)+'</text></g>';});
  return '<svg class="bo-legend" viewBox="0 0 '+W+' '+H+'" height="'+H+'">'+g+'</svg>';
}
function orbitLight(k,figure){
  if((STATE.orbLight||'')===k)return;STATE.orbLight=k;STATE.orb?.light(figure?'':k);
  for(const s of document.querySelectorAll('.bo-legend')){s.classList.toggle('hov',!!k);s.querySelectorAll('[data-g]').forEach(x=>x.classList.toggle('on',!!k&&x.dataset.g===k));}
}
function drawFigure(x,y,col,kind,s){
  const f=v=>v.toFixed(1),k=s||1,P=(dx,dy)=>f(x+dx*k)+','+f(y+dy*k),ink='#1e293b';
  if(kind==='visitor')return '<circle cx="'+f(x)+'" cy="'+f(y-4*k)+'" r="'+f(3.3*k)+'" fill="#fff" fill-opacity=".5" stroke="'+col+'" stroke-width="1.8"/><path d="M'+P(-6,7)+' Q'+P(-6,0)+' '+P(0,0)+' Q'+P(6,0)+' '+P(6,7)+' Z" fill="#fff" fill-opacity=".5" stroke="'+col+'" stroke-width="1.8" stroke-linejoin="round"/>';
  const bad=kind==='bad';
  return '<path d="M'+P(0,-7.4)+' V'+f(y-9.6*k)+'" stroke="'+col+'" stroke-width="1.3" stroke-linecap="round"/><circle cx="'+f(x)+'" cy="'+f(y-10.5*k)+'" r="'+f(1.3*k)+'" fill="'+col+'"/>'
    +'<rect x="'+f(x-9.2*k)+'" y="'+f(y-3.6*k)+'" width="'+f(2.4*k)+'" height="'+f(5*k)+'" rx="1" fill="'+col+'"/><rect x="'+f(x+6.8*k)+'" y="'+f(y-3.6*k)+'" width="'+f(2.4*k)+'" height="'+f(5*k)+'" rx="1" fill="'+col+'"/>'
    +'<rect x="'+f(x-7.2*k)+'" y="'+f(y-7.6*k)+'" width="'+f(14.4*k)+'" height="'+f(13*k)+'" rx="'+f(3.2*k)+'" fill="'+col+'"/><rect x="'+f(x-5.1*k)+'" y="'+f(y-5.6*k)+'" width="'+f(10.2*k)+'" height="'+f(8.8*k)+'" rx="'+f(2.2*k)+'" fill="#fff" fill-opacity=".95"/>'
    +'<circle cx="'+f(x-2.2*k)+'" cy="'+f(y-2.1*k)+'" r="'+f(1.2*k)+'" fill="'+ink+'"/><circle cx="'+f(x+2.2*k)+'" cy="'+f(y-2.1*k)+'" r="'+f(1.2*k)+'" fill="'+ink+'"/>'
    +(bad?'<path d="M'+P(-3.7,-4.6)+' l'+f(2.4*k)+','+f(1.2*k)+' M'+P(3.7,-4.6)+' l'+f(-2.4*k)+','+f(1.2*k)+'" stroke="'+ink+'" stroke-width=".9" stroke-linecap="round" fill="none"/><path d="M'+P(-2,1.9)+' Q'+P(0,.6)+' '+P(2,1.9)+'" stroke="'+ink+'" stroke-width=".9" fill="none" stroke-linecap="round"/>'
      :'<path d="M'+P(-2.1,.5)+' Q'+P(0,2.4)+' '+P(2.1,.5)+'" stroke="'+ink+'" stroke-width=".9" fill="none" stroke-linecap="round"/>');
}

function orbitTip(e){const f=figures.get(e.rec?.ip)||{},[name,col]=KINDS[e.g.k];
  return '<div><b>'+escapeHtml(f.name||name)+'</b></div><div><i style="background:'+col+'"></i>'+escapeHtml(i18n.format('{n} requests',{n:num(f.requests||1)}))+'</div>'+(f.blocked?'<div>'+escapeHtml(i18n.text('Blocked'))+'</div>':'');}
function setTip(t,html){if(t.shown!==html){t.shown=html;t.innerHTML=html;}}
// The tip follows the pointer; it also changes when a figure walks below a pointer that stands still
function tips(el){
  let at=null;const show=()=>{const t=document.getElementById('bo-tip'),box=t&&t.parentElement;if(!t)return;const html=at&&el.dataset.tip;if(!html){t.hidden=true;return;}
    setTip(t,html);t.hidden=false;const b=box.getBoundingClientRect(),w=t.offsetWidth,h=t.offsetHeight;let x=at[0]-b.left+14,y=at[1]-b.top-h-10;
    if(x+w>b.width)x=Math.max(0,at[0]-b.left-w-14);if(y<0)y=at[1]-b.top+18;t.style.left=x+'px';t.style.top=y+'px';};
  el.addEventListener('pointermove',e=>{at=e.pointerType==='touch'?null:[e.clientX,e.clientY];show();});el.addEventListener('pointerleave',()=>{at=null;show();});
  new MutationObserver(show).observe(el,{attributes:true,attributeFilter:['data-tip']});
}
const style=document.createElement('style');style.textContent=`
.bo-box{position:relative;color:#0B2D4F;font-family:system-ui,sans-serif}.bo-box .bo-sub{margin:4px 0;color:#52606d;font-size:12.5px}.bo-box .bo-legend{overflow:visible}
.bo-tip{position:absolute;z-index:5;pointer-events:none;background:#0B2D4F;color:#fff;font-size:12px;line-height:1.45;padding:7px 9px;border-radius:7px;box-shadow:0 4px 14px rgba(11,45,79,.25);max-width:260px}
.bo-tip i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:6px}.bo-tip b{font-variant-numeric:tabular-nums}
.bo-stage{position:relative;height:360px;margin:6px 0 8px;overflow:hidden;border-radius:8px;cursor:zoom-in;touch-action:pan-y;user-select:none;-webkit-user-select:none}.bo-stage.on{cursor:grab;touch-action:none;box-shadow:inset 0 0 0 1.5px #007F79}.bo-stage.drag{cursor:grabbing}.bo-stage:focus{outline:0}.bo-stage:focus-visible{outline:2px solid #007F79;outline-offset:1px}
.bo-stage canvas,.bo-stage .bo-svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.bo-hint{position:absolute;right:8px;bottom:6px;max-width:calc(100% - 16px);padding:2px 8px;border-radius:5px;background:rgba(255,255,255,.88);color:#52606d;font-size:11.5px;pointer-events:none}.bo-stage:not(.on) .bo-hint{opacity:0;transition:opacity .15s}.bo-stage:hover .bo-hint,.bo-stage:focus-visible .bo-hint{opacity:1}@media(hover:none){.bo-stage .bo-hint{opacity:1}}
.bo-legend{display:block;width:100%;height:auto}
.bo-box svg text.bo-c{font-size:17px;font-weight:700;fill:#0B2D4F}.bo-box svg text.bo-d{font-size:11.5px;font-weight:700;fill:#0B2D4F;paint-order:stroke;stroke:#fff;stroke-width:3px}
.bo-box svg text.bo-n{font-size:11.5px;font-weight:600;fill:#334155}.bo-box svg text.bo-n.sm{font-size:10.5px}.bo-box svg text.bo-s{font-size:10.5px;fill:#6b7785}.bo-box svg text.bo-s.off{fill:#b32620;font-weight:600}.bo-box svg text.bo-v{font-size:13px;font-weight:700}
.bo-card{transition:opacity .15s}.bo-legend.hov [data-g]:not(.on){opacity:.22}
`;document.head.append(style);
document.addEventListener('mouseover',e=>{const t=e.target;if(!t.closest||t.closest('.bo-stage'))return;orbitLight(t.closest('.bo-legend [data-g]')?.dataset.g||'');},{passive:true});
let last=null,width=0,timer=0;
function paint(){
  const {root,data}=last;let box=root.querySelector('.bo-box');if(!box){box=document.createElement('div');box.className='bo-box';root.append(box);}
  width=box.clientWidth||860;shotUrl=data.screenshot||'';flagPath=data.flags||'flags/';i18n.language=data.language||'en';i18n.texts=data.texts||{};figures.clear();
  const by=new Map();(data.figures||[]).forEach((f,i)=>{if(!KINDS[f.kind])return;const id=String(f.id??f.kind+i);figures.set(id,f);if(!by.has(f.kind))by.set(f.kind,[]);by.get(f.kind).push([id,Number(f.requests)||1,f.blocked?'banned':'']);});
  const groups=Object.keys(KINDS).filter(k=>by.has(k)).map(k=>{const ips=by.get(k);return {k,ips,req:ips.reduce((n,q)=>n+q[1],0),off:ips.filter(q=>q[2]).length};});
  const total=data.total||figures.size,drawn=orbitTargets(orbGeometry(width),groups).drawn;if(STATE.orb)STATE.orb.el.remove();
  box.innerHTML='<p class="bo-sub">'+escapeHtml(data.period||'')+(drawn<total?' · '+escapeHtml(i18n.format('{shown} of {n} drawn',{shown:num(drawn),n:num(total)})):'')+'</p><div class="bo-slot"></div>'
    +(groups.length?orbitLegend(groups,width):'')+'<div class="bo-tip" id="bo-tip" hidden></div>';
  if(!STATE.orb){STATE.orb=orbStage();tips(STATE.orb.el);}
  STATE.orb.set(data.site||'',total,groups,(data.site||'')+': '+groups.map(q=>i18n.text(KINDS[q.k][0])+' '+q.ips.length).join(', '));STATE.orb.mount(box.querySelector('.bo-slot'));
}
window.BotsOrbit={version:'0.5.0',kinds:KINDS,config:CONFIG,get stage(){return STATE.orb;},draw(root,data){
  const first=!last;last={root,data};paint();
  if(first)new ResizeObserver(()=>{clearTimeout(timer);timer=setTimeout(()=>{const w=last.root.querySelector('.bo-box')?.clientWidth;if(w&&w!==width)paint();},120);}).observe(root);
}};
})();

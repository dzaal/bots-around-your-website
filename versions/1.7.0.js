/* Bots around your website 1.7.0: 3D, visitors before the screen, good bots at the server
   https://github.com/dzaal/bots-around-your-website · MIT License · Copyright (c) 2026 Dirk Zaal
   BotsOrbit.draw(element, data) draws it; call it again with new data and the figures come and go. */
(function(){'use strict';
// Texts: English, or your own translation in data.texts: {"Search engines": "Zoekmachines"}
const i18n={language:'en',texts:{},text(s){return this.texts[s]||s;},format(s,v){return this.text(s).replace(/\{(\w+)\}/g,(m,k)=>Object.hasOwn(v,k)?String(v[k]):m);}};
const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const num=n=>Number(n||0).toLocaleString(i18n.language),STATE={},figures=new Map();let shotUrl='',flagPath='flags/';
// Kind: [name, colour, allowed in, direction it comes from in degrees: 0 east, 90 south, 180 west, 270 north]
const KINDS={visitors:['Visitors','#007fff',1,90],ai_search:['AI search engines','#14532d',1,273],search:['Search engines','#15803d',1,260],seo:['SEO & marketing','#4d7c0f',1,234],
  social:['Social previews','#0f766e',1,221],ai_user:['AI assistants','#10b981',1,247],service:['Services & monitors','#65a30d',1,208],ai_training:['AI training','#4ade80',1,196],
  password_guessers:['Password guessers','#172554',0,4],tool:['Attack & scan tools','#1e40af',0,22],headless:['Headless browsers','#2563eb',0,44],imitation:['Browser imitation','#0369a1',0,58],
  library:['HTTP libraries','#0ea5e9',0,-12],empty:['Empty user agent','#60a5fa',0,34],other:['Other bots','#6366f1',0,14]};
// Distances in CSS pixels of the unzoomed picture, times in seconds, speeds in pixels per second
const CONFIG={
  height:360,heightSmall:290,small:440,           // height of the picture; the lower one below this width
  outer:{maxRx:360,side:60,sideShare:.13,top:44}, // room outside the outer perimeter
  inner:.8,                                       // inner perimeter as a share of the outer one
  camera:{disk:30,distance:45},                   // a disk of 30 metres seen from 45 metres off its centre: figures at the front are twice as large as at the back
  ring:'#d3dbe4',shadow:'#0b2d4f',
  floor:{fill:'#eceff3',color:'#000',line:.8,at:.93,arc:200,gap:.2,most:.32,sharp:3,keep:.7,side:212}, // the words on the floor: baseline and largest size as a share of the inner perimeter, arc in degrees; nobody stays on them: further out than keep, within side degrees
  monitor:{w:84,low:17,high:72,thick:5,angle:70},  // the website: size, from low to high above its foot, degrees between the monitor and the ground
  figure:{radius:10,scale:.92,minScale:.5,gap:1.12,fill:.62,lift:.8}, // size of a figure; it shrinks to minScale in a crowd
  spread:.26,anywhere:.14,far:2.2,site:88,        // spread around the direction (radians), share of bad bots from anywhere, start at 2.2 × the outer radius, room of the website
  // The rebound starts at the incoming speed and stops after rebound seconds (easeOutQuad): distance = speed × rebound / 2 = 30–40 px
  bad:{speed:[200,266],rebound:.3,perSecond:4.5,minGap:.09,wait:[0,.35],max:200},
  arc:{length:46,width:7,seconds:.75,color:'#1e3a8a'},
  good:{across:.4,speed:[90,150],dwell:[25,90],fill:8,gap:[.07,1.2],retire:[.12,.5],wait:[0,.5]},
  // Steering: how far a walker looks ahead, how much it winds by itself, how those who stay give way; touch 1 = the rims meet
  crowd:{space:1.9,look:80,sway:.32,wave:5,foresee:.25,turn:7,calm:4,separation:110,aside:34,close:1.12,apart:1.7,spring:.8,edge:60,maxSpeed:24,hurry:75,touch:1.06,shove:260},
  drift:{size:[3,8],period:[9,19]},
  // Visitors belong before the screen, good bots behind it at the server. across (above): the share that lands on the wrong side and goes on foot:
  // speed, lane: how far from the website it goes around, as a share of the inner perimeter, weave: how far it winds, waddle: how far it leans over, steps per second
  walk:{speed:[30,48],lane:[.7,.9],weave:.6,waddle:.17,steps:1.7,gap:6},
  creep:{speed:[6,13],lead:7,front:26,back:24}, // who is inside goes slowly to its side of the hardware, and stays when others or the hardware are in the way: speed, how far its aim may be ahead; front, back: room before and behind the foot of the monitor
  // The server behind the monitor: size on the ground and its place (x to the right, y to the viewer), degrees it is turned, its height as a share of that of the monitor
  rack:{w:44,d:38,x:-44,y:-51,turn:24,share:.75,units:3,gap:1.4,round:6,bevel:1.5,dark:[4,24,45],light:[38,92,140],leds:['#19f03c','#23b4ff','#ffc414','#ff2433'],alarm:[.7,.5]},
  // The sounds are recordings (RECORDINGS): three of each, six for visitors (three male, three female), picked at random. A bad bot against the outer perimeter: loudness at the front of the
  // unzoomed picture, how fast it fades with the distance, the most, how many at once, how much the pitch differs
  // close: zoomed in this many times, crashes outside the picture start to fade, and are gone; from the first on a figure also answers when it is pointed at (loudness per recording)
  sound:{close:[2.2,4],answer:{good:.1,visitor:.12,bad:.1},level:.072,fade:.7,most:.1,voices:10,vary:.06,disk:.0042},
  // The voices of good bots (every kind at its own pitch) and of visitors on arrival. Very soft from afar, louder when zoomed in. voices: at once,
  // gap: between two, chat: seconds between two who are already there
  talk:{level:.012,fade:1.05,most:.1,voices:5,gap:.09,chat:[.5,2.4],good:.42,visitor:1,pitch:{ai_training:.84,service:.9,ai_search:.95,search:1,seo:1.06,social:1.13,ai_user:1.21}},
  turn:{stop:1.2,max:7,key:.35,low:.12,high:1.45,tilt:.006},// low, high: how far it tilts, radians; tilt: per pixel; a release lets the scene turn on and slow down to nothing (easeOutQuad) in stop seconds
  zoom:{max:6,near:.1,low:.1,wheel:.0016,ease:9,click:5} /* the camera goes forward to what is below the pointer: max times lower, and never closer than near of its first distance */};
// The perimeters are circles on the ground, seen in perspective. Ground: 0,0 is the website, y points to the viewer of the first
// picture, 1 unit = 1 pixel at the centre. Such a circle is an ellipse on the screen whose centre lies below that of the disk
function orbGeometry(W){
  const C=CONFIG,o=C.outer,H=W<C.small?C.heightSmall:C.height,rx=Math.max(70,Math.min(o.maxRx,W/2-Math.max(o.side,W*o.sideShare))),ry=Math.min(H/2-o.top,rx*1.2);
  const q=C.camera.disk/2/C.camera.distance,k=ry*(1-q*q)/q,sky=H/2-ry/q,R=rx*Math.sqrt(1-q*q),D=R/q,ri=R*C.inner;
  const ring=share=>{const p=q*share,n=1-p*p;return {y:sky+k/n,rx:R*share/Math.sqrt(n),ry:k*p/n};},i=ring(C.inner);
  const far=1/(1-(q*C.inner)**2);
  return {W,H,cx:W/2,cy:sky+k,rx,ry,oy:H/2,ix:i.rx,iy:i.ry,icy:i.y,ring,R,D,ri,site:Math.min(C.site,ri*.42),far:R*C.far,sky,k,front:(H-sky)/k,crowd:far*far*(1+(q*C.inner)**2/4)};
}
// How the scene is seen: turned by angle a around the website and tilted by t around the horizontal axis through it (0 = the first
// picture, a quarter turn = straight from above). The disk stays in the middle and, seen from above, becomes small enough for the picture
// cam: how far the camera went from its first place, to the right, down and forward, and up: straight up from the ground. It keeps looking in the same direction
function orbEye(G,a=0,t=0,cam=null){
  const up=cam?.up||0,e={px:cam?cam.x:0,pv:cam?cam.y-up*Math.cos(t):0,f:cam?cam.f-up*Math.sin(t):0,c:Math.cos(a),s:Math.sin(a),ct:Math.cos(t),st:Math.sin(t),fit:1,x:0,y:0},k=e.k=G.k*(1-Math.max(0,Math.sin(t))),at=y=>{const z=G.D/(G.D-y*e.ct);return G.sky+(k+y*e.st)*z;},top=at(-G.R),end=at(G.R);
  e.fit=Math.min(1,(G.H-28)/(end-top));e.y=G.oy-e.fit*(top+end)/2;e.x=G.cx*(1-e.fit);
  // Height of the camera above the ground, now and at its first place
  e.high0=e.ct*k+e.st*G.D;e.high=e.high0-e.ct*e.pv-e.st*e.f;return e;
}
// How the ground (flat: 0 = from the side, 1 = from above) and what stands on it (up) look at this height of the screen
function orbSlope(G,e,y){const v=((y-e.y)/e.fit-G.sky)/G.D;return {flat:Math.max(.05,Math.min(1,e.st+v*e.ct)),up:Math.max(0,Math.min(1,e.ct-v*e.st))};}
// The ray through a point of the screen: [right, down] per step forward, and the steps until it meets the ground (0: never)
function orbRay(G,e,x,y){const u=((x-e.x)/e.fit-G.cx)/G.D,v=((y-e.y)/e.fit-G.sky)/G.D,q=e.ct*v+e.st;return [u,v,q>.02?e.high/q:0];}
// A point of the ground on the screen, h above it: [x, y, size, is it before the camera?]
function orbProject(G,x,y,e,h=0){
  const Y=x*e.s+y*e.c,d=G.D-Y*e.ct-h*e.st-e.f,z=G.D/Math.max(G.D*.03,d);return [e.x+e.fit*(G.cx+(x*e.c-y*e.s-e.px)*z),e.y+e.fit*(G.sky+(e.k-h*e.ct+Y*e.st-e.pv)*z),z*e.fit,d>G.D*.03];
}
// Where the server stands. On a narrow picture it takes less room on the ground (size), and keeps its height
function orbRackAt(G){const C=CONFIG.rack,size=Math.max(.62,Math.min(1,G.ri/190));return {size,x:C.x,y:C.y*size,w:C.w*size/2,d:C.d*size/2,t:C.turn*Math.PI/180};}
// The hardware on the ground, the screen and the server: [distance of a point to the closest of the two (inside: below 0), the direction away from it]
// The corner between them counts as hardware too, so nobody gets stuck in it. only: 0 the screen, 1 the server
function orbHard(G,x,y,only=-1){
  let best=null;if(!G.hard){const M=CONFIG.monitor,F=CONFIG.creep,s0=orbRackAt(G);G.hard=[{x:0,y:(F.front-F.back)/2,w:M.w/2,d:(F.front+F.back)/2,t:0},s0,{x:s0.x/2,y:s0.y/2,w:Math.hypot(s0.x,s0.y)/2,d:20*s0.size,t:Math.atan2(s0.y,s0.x)}].map(b=>({...b,c:Math.cos(b.t),s:Math.sin(b.t)}));}
  for(let i=0;i<3;i++){if(only>=0&&i!==only)continue;
    const b=G.hard[i],c=b.c,s=b.s,X=x-b.x,Y=y-b.y,u=X*c+Y*s,v=Y*c-X*s,p=Math.abs(u)-b.w,q=Math.abs(v)-b.d,a=Math.max(0,p),e=Math.max(0,q),l=Math.hypot(a,e),dist=l||Math.max(p,q);if(best&&best[0]<=dist)continue;
    const nu=(l?a/l:p>q?1:0)*(u<0?-1:1),nv=(l?e/l:p>q?0:1)*(v<0?-1:1);best=[dist,nu*c-nv*s,nu*s+nv*c];}
  return best;
}
// The room on the ground between the website and the inner perimeter, without the words on the floor; r: kept free at the edges
function orbOpen(G,r=0,from=G.site){
  const F=CONFIG.floor,h=F.side/360,all=Math.max(from,G.ri-r),text=Math.max(from,G.ri*F.keep-r);return Math.PI*((1-h)*all*all+h*text*text-from*from);
}
// The words on the floor are kept free from here on, as a share of the inner perimeter. On a phone there is no room for that
const orbKeep=G=>G.ri<130?.94:CONFIG.floor.keep;
// The half before the screen (front) or behind it: how many figures fit there, how large they are with n of them, and how far apart they can stand
function orbHalf(G,front,n){
  const f=CONFIG.figure,F=CONFIG.creep,M=CONFIG.monitor,b=orbRackAt(G),r=f.radius*f.minScale,cell=2*f.radius*f.gap,R=(front?G.ri*orbKeep(G):G.ri)-r;
  const area=Math.max(cell*cell,Math.PI/2*R*R-(M.w+2*r)*((front?F.front:F.back)+r)-(front?0:4*(b.w+r)*(b.d+r)*.7));n=Math.max(1,n);
  const scale=Math.max(f.minScale,Math.min(f.scale,Math.sqrt(area*f.fill/n)/cell));
  return {max:Math.max(1,Math.floor(area*f.fill/(cell*f.minScale)**2)),scale,space:Math.max(1.08,Math.min(CONFIG.crowd.space,Math.sqrt(area*.66/n)/(2*f.radius*scale)))};
}
// Where a point of the picture is heard, on the screen at x, y and drawn at size z: pan from left (-1) to right (1), near: 1 for
// the front of the unzoomed picture, 2 at half that distance. The ear is in front of the middle of what is shown; zooming in moves it closer
function orbHear(G,x,y,z){
  const X=x-G.cx,Y=y-G.oy,d=Math.hypot(G.D,X,Y)/z;return {pan:Math.max(-1,Math.min(1,X/G.cx*1.25)),near:(G.D-G.R)/d};
}
// How many figures fit inside the inner perimeter, and how large they are when n of them are there
function orbRoom(G,n){
  const f=CONFIG.figure,area=(Math.PI*G.ix*G.iy-90*76)*f.fill/G.crowd*orbOpen(G)/(Math.PI*(G.ri**2-G.site**2)),cell=2*f.radius*f.gap;
  return {max:Math.max(1,Math.floor(area/(cell*f.minScale)**2)),scale:Math.max(f.minScale,Math.min(f.scale,Math.sqrt(area/Math.max(1,n))/cell))};
}
// The simulation, on the ground: it knows nothing of the screen, of the angle it is seen from or of where the numbers come from.
// setTargets() says how many figures every kind may have, step(dt) moves time on. A figure counts for its kind from SPAWNING until REMOVED
function orbEngine(rnd=Math.random){
  const C=CONFIG,live=[],pool=[],arcs=[],groups=new Map(),between=r=>r[0]+(r[1]-r[0])*rnd(),bell=()=>rnd()+rnd()+rnd()-1.5;
  let G=null,scale=C.figure.scale,space=[1,1],wanted=[0,0],lastBad=-1,clock=0,cols=0,heads=new Int32Array(0);
  const radius=()=>C.figure.radius*scale;
  // The size follows the figures that are there, also those still leaving after a drop in the numbers; space: the distance they keep
  // Both halves have figures of the same size
  function crowded(){
    let n=[0,0];for(const e of live)if(!e.bad)n[e.g.front]++;n=n.map((q,i)=>Math.max(q,wanted[i]));
    const q=n.map((v,i)=>orbHalf(G,i,v)),want=Math.min(orbRoom(G,Math.max(1,n[0]+n[1])).scale,q[0].scale,q[1].scale);space=q.map((v,i)=>Math.max(1.08,Math.min(C.crowd.space,v.space*v.scale/want)));return want;
  }
  // How far from the website a figure may stay in this direction: not on the words on the floor, which run along the front (y > 0)
  const words=Math.cos(C.floor.side*Math.PI/360),edge=(x,y,r)=>y>words*Math.hypot(x,y)?G.ri*orbKeep(G)-r:G.ri-r-2;
  // On its own side: visitors before the screen (y > 0), good bots behind it
  const inside=(x,y,r,front)=>(front?y>r:y<-r)&&Math.hypot(x,y)<=edge(x,y,r)&&orbHard(G,x,y)[0]>=r+2;
  // The closest point to look at from here: visitors the screen, good bots the server
  function sight(e,x,y){
    if(!e.g.front){const h=orbHard(G,x,y,1);return [h[0],-h[1],-h[2]];}
    const w=C.monitor.w/2-6,dx=Math.max(-w,Math.min(w,x))-x,dy=C.creep.front-y,d=Math.hypot(dx,dy)||1;return [d,dx/d,dy/d];
  }
  const claim=(x,y,need,self)=>{let near=need;for(const o of live)if(o!==self&&!o.bad&&o.state!=='DEPARTING'){const d=Math.hypot(o.gx-x,o.gy-y);if(d<near)near=d;}return near;};
  // A free place on the own side, close to the screen or the server; for who walks (x0, y0) also close to where it is
  function place(g,self,x0=0,y0=0){
    const r=radius(),need=2*r*space[g.front]+2,s=g.front?1:-1,hx=g.front?0:C.rack.x*.6,hy=g.front?C.creep.front+r*2:orbRackAt(G).y-r*2;let best=null,top=-Infinity;
    for(let i=0;i<120;i++){
      if(i>=40&&best&&top>-1e3)break;
      const a=s*Math.PI/2+(rnd()-.5)*Math.PI,f=G.ri*Math.sqrt(rnd()),x=f*Math.cos(a),y=f*Math.sin(a);if(!inside(x,y,r,g.front))continue;
      const score=-(need-claim(x,y,need,self))*8-Math.hypot(x-hx,y-hy)*.25-(x0||y0?Math.hypot(x-x0,y-y0)*.5:0);if(score>top){top=score;best=[x,y];}
    }
    return best||[0,s*G.ri*.6];
  }
  // Where somebody comes down who lands on the wrong side: at the edge, away from the others
  function landing(a){
    const need=radius()*5;let best=null,top=-1;
    for(let i=0;i<14;i++){const b=a+bell()*.3,f=G.ri*(.74+.18*rnd())-radius(),x=f*Math.cos(b),y=f*Math.sin(b);let near=need;for(const o of live)if(!o.bad&&o.state!=='SPAWNING')near=Math.min(near,Math.hypot(o.x-x,o.y-y));if(near>top){top=near;best=[x,y];}}
    return best;
  }
  // The rest of the way around the website, in the direction it chose; 0: past it
  const rest=(e,turn=e.turn)=>{const q=((Math.atan2(e.gy,e.gx)-Math.atan2(e.y,e.x))*turn%(2*Math.PI)+2*Math.PI)%(2*Math.PI);return q>5.2?0:q;};
  function wander(e){
    const s=rest(e,1),z=rest(e,-1);e.tries=0;e.turn=Math.abs(s-z)<.8?(rnd()<.5?1:-1):s<z?1:-1;e.last=false;e.state='WANDERING';e.t=0;e.long=rest(e)*G.ri*.8/e.pace*1.8+8;
  }
  // The next point to walk to: along its lane, and near the end straight to its place
  function route(e){
    // Taken or out of reach by now: another place
    if(!e.last&&rest(e)<.6||e.t>e.long){if(e.last){e.long=e.t+4;e.tries++;}e.last=true;[e.gx,e.gy]=place(e.g,e,e.x,e.y);}if(e.last)return [e.gx,e.gy];
    const a=Math.atan2(e.y,e.x)+e.turn*.35,f=G.ri*e.lane-radius();return [f*Math.cos(a),f*Math.sin(a)];
  }
  // A bad bot comes straight at the website: it flies until its rim touches the outer perimeter
  function aim(e,a,d){e.from=a;e.ux=-Math.cos(a);e.uy=-Math.sin(a);e.ax=e.x=-e.ux*d;e.ay=e.y=-e.uy*d;e.len=Math.max(0,d-G.R-radius());}
  // The address a new figure stands for: the least used one of its kind
  function record(g){let best=null;for(const q of g.recs)if(!best||q.used<best.used)best=q;if(best)best.used++;return best;}
  const angle=g=>g.bad&&rnd()<C.anywhere?rnd()*2*Math.PI:g.dir+bell()*2*C.spread;
  // Everyone starts and ends at the same distance, where nothing is visible yet: so it fits every angle the scene is seen from
  function spawn(g){
    const e=pool.pop()||{},across=!g.bad&&rnd()<C.good.across,a=angle(g)*(across?-1:1);
    e.g=g;e.bad=g.bad;e.rec=record(g);e.state='SPAWNING';e.t=0;e.alpha=1;e.vx=e.vy=0;e.tries=0;e.said=false;e.side=rnd()<.5?1:-1;e.roll=e.gait=0;aim(e,a,G.far);
    if(g.bad){e.v=between(C.bad.speed);e.wait=between(C.bad.wait);}
    else{
      e.v=between(C.good.speed);e.wait=between(C.good.wait);e.dwell=between(C.good.dwell);[e.gx,e.gy]=place(g,e);[e.dx,e.dy]=across?landing(a):[e.gx,e.gy];e.across=across;e.pace=between(C.walk.speed);e.lane=between(C.walk.lane);e.long=Math.hypot(e.dx-e.x,e.dy-e.y)/e.v*1.6+3;
      e.wx=between(C.drift.size);e.wy=between(C.drift.size);e.fx=2*Math.PI/between(C.drift.period);e.fy=2*Math.PI/between(C.drift.period);e.px=rnd()*6.3;e.py=rnd()*6.3;
      e.creep=between(C.creep.speed);e.sway=1;
    }
    live.push(e);g.n++;return e;
  }
  // Who is inside goes on, slowly, to what it came to see. Its aim waits when the figure cannot follow: others are in the way
  function creep(e,dt){
    const F=C.creep,h=sight(e,e.dx,e.dy),room=radius()+C.walk.gap,dx=e.dx-e.x,dy=e.dy-e.y,d=Math.hypot(dx,dy),there=h[0]<=room+1,stuck=d>F.lead;
    if(stuck){const k=(d-F.lead)/d*Math.min(1,dt*4);e.dx-=dx*k;e.dy-=dy*k;}else if(!there){const v=Math.min(e.creep*Math.min(1,e.t/2),(h[0]-room)*1.5)*dt;e.dx+=h[1]*v;e.dy+=h[2]*v;}
    e.gx=e.dx;e.gy=e.dy;e.sway+=((there||stuck?.15:1)-e.sway)*Math.min(1,dt);
  }
  // Leave on the side where it stands: never through the hardware
  function depart(e){e.out=Math.atan2(e.y,e.x)+bell()*.4;e.side=rnd()<.5?1:-1;e.state='DEPARTING';e.t=0;}
  // Is the way of a new figure free? A bad bot flies straight, so it waits for a gap; the others only need room to start
  function free(e){
    const m=radius()*2.5+4;
    for(const o of live){if(o===e||o.state==='SPAWNING'||o.state==='DWELLING'||o.state==='REMOVED')continue;
      if(!e.bad){if(Math.hypot(o.x-e.x,o.y-e.y)<m)return false;continue;}
      if(o.bad&&o.state!=='APPROACHING'){if(Math.hypot(o.hx-e.x-e.ux*e.len,o.hy-e.y-e.uy*e.len)<m+30)return false;continue;}
      for(const t of o.bad?[0]:[0,.5,1,1.5]){const x=o.x+o.vx*t-e.x,y=o.y+o.vy*t-e.y,f=x*e.ux+y*e.uy;if(f>-m&&f<e.len+m&&Math.abs(x*e.uy-y*e.ux)<m+(o.bad?14:4))return false;}}
    return true;
  }
  function move(e,dt){
    e.t+=dt;
    if(e.state==='SPAWNING'){
      if(e.t<e.wait)return;
      if(!free(e)){e.wait=e.t+.1;if(e.bad&&++e.tries%3===0)aim(e,angle(e.g),G.far);return;}
      e.t=0;e.state='APPROACHING';
    }
    if(e.bad){
      if(e.state==='APPROACHING'){
        const s=Math.min(e.len,e.v*e.t);e.x=e.ax+e.ux*s;e.y=e.ay+e.uy*s;e.vx=e.ux*e.v;e.vy=e.uy*e.v;
        // The frame of the impact shows the figure exactly at the perimeter; the rebound starts from there
        if(s>=e.len){e.state='IMPACT';e.t=0;e.hx=e.x;e.hy=e.y;e.vx=e.vy=0;arcs.push({a:e.from,t:0,g:e.g,rec:e.rec,hold:false});}
        return;
      }
      const T=C.bad.rebound,u=Math.min(1,e.t/T),back=e.v*T/2*(1-(1-u)*(1-u));
      e.state=u>=1?'REMOVED':u>=.5?'FADING':'REBOUNDING';e.x=e.hx-e.ux*back;e.y=e.hy-e.uy*back;e.alpha=1-u;return;
    }
    if(e.state==='DWELLING'){if(e.t>=e.dwell)depart(e);else creep(e,dt);return;}
    if(e.state==='DEPARTING'){if(Math.hypot(e.x,e.y)>=G.far)e.state='REMOVED';return;}
    // At its place; when that stays out of reach in a crowd, the place where it is will do
    // Who landed on the wrong side walks around the website from there
    if(e.state==='WANDERING')[e.dx,e.dy]=route(e);
    const near=Math.hypot(e.dx-e.x,e.dy-e.y),home=(e.state==='APPROACHING'||e.last)&&(inside(e.x,e.y,radius()-2,e.g.front)||e.tries>2&&e.y*(e.g.front?1:-1)>radius()*.5&&Math.hypot(e.x,e.y)<G.ri);
    if(e.state==='APPROACHING'&&e.across){if(near<9||e.t>e.long&&Math.hypot(e.x,e.y)<G.ri)wander(e);return;}
    if(home&&(near<5||e.t>e.long&&e.state==='APPROACHING'||e.last&&(near<radius()*2.5||e.tries>2)&&e.t>e.long-2)){e.gx=e.dx=e.x;e.gy=e.dy=e.y;e.state='DWELLING';e.t=0;}
  }
  // Visitors and good bots steer themselves. Who walks looks ahead and winds around the others and around the website; who stays
  // floats around its place, keeps its distance and steps aside for a passer-by. Last, whoever would still touch is moved apart
  function crowd(dt){
    const F=C.crowd,r=radius(),m=2*r,seps=space.map(q=>m*Math.max(F.close,Math.min(F.apart,q*.9))+2),most=Math.max(...seps,m*2.1),half=G.far+most*3,n=Math.ceil(2*half/most)+1;
    if(n!==cols){cols=n;heads=new Int32Array(n*n);}heads.fill(-1);const at=v=>Math.max(2,Math.min(n-3,Math.floor((v+half)/most)));
    for(let i=0;i<live.length;i++){const e=live[i];if(e.state==='SPAWNING'||e.state==='REMOVED'){e.cell=-1;continue;}
      e.cell=at(e.y)*n+at(e.x);e.next=heads[e.cell];heads[e.cell]=i;}
    for(let i=0;i<live.length;i++){const e=live[i];if(e.cell<0||e.bad)continue;
      const walk=e.state!=='DWELLING',out=e.state==='DEPARTING',foot=e.state==='WANDERING',w0=walk?2:1,look=F.look,rush=walk?Math.max(.35,1-Math.max(0,e.t-(foot?e.long:4))*.12):1,reach=walk?(look+m)**2:most*most;let fx=0,fy=0,ux=0,uy=0,v=0,pushed=false;
      if(walk){
        ux=(out?G.far*1.2*Math.cos(e.out):e.dx)-e.x;uy=(out?G.far*1.2*Math.sin(e.out):e.dy)-e.y;const d=Math.hypot(ux,uy)||1;ux/=d;uy/=d;
        v=foot?Math.min(e.pace,e.last?d*1.7+7:e.pace):e.v*(out?Math.min(1,.25+e.t*.8):Math.min(1,(d*1.7+(e.across?e.pace:7))/e.v));
        if(foot?!e.last||d>25:d>50){const w=(foot?C.walk.weave:F.sway)*Math.sin(e.fx*F.wave*e.t+e.px),k=Math.cos(w),z=Math.sin(w);[ux,uy]=[ux*k-uy*z,ux*z+uy*k];}
        // On foot it comes closer to the screen and the server, and goes along them
        if(foot){const h=orbHard(G,e.x,e.y),w=h[1]*ux+h[2]*uy;if(h[0]<r+14&&w<0){const z=-h[2]*ux+h[1]*uy,q=(Math.abs(z)<.15?e.turn:Math.sign(z))*Math.sqrt(1-Math.min(1,w*w)*.3);ux=-h[2]*q+h[1]*.25;uy=h[1]*q+h[2]*.25;}}
        // The website is one more figure to walk around
        const f=-e.x*ux-e.y*uy,l=uy*e.x-ux*e.y,b=G.site+r+4;
        if(!foot&&f>-10&&f<look+b&&Math.abs(l)<b&&d>f){const w=2.4*(1-Math.abs(l)/b*.5)*(1-Math.max(0,f-b)/look),z=(Math.abs(l)<3?e.side:l>0?-1:1)*w;fx-=uy*z;fy+=ux*z;}
      }else{const k=Math.min(1,e.t/3),w=k*k*(3-2*k)*e.sway;fx=(e.dx+w*e.wx*Math.sin(e.fx*e.t+e.px)-e.x)*F.spring;fy=(e.dy+w*e.wy*Math.sin(e.fy*e.t+e.py)-e.y)*F.spring;}
      for(let row=-w0;row<=w0;row++)for(let col=-w0;col<=w0;col++)for(let j=heads[e.cell+row*n+col]??-1;j>=0;j=live[j].next){
        if(j===i)continue;const o=live[j];let dx=o.x-e.x,dy=o.y-e.y,d=dx*dx+dy*dy;if(d>reach)continue;d=Math.sqrt(d);if(d<.01){dx=i<j?1:-1;dy=0;d=1;}
        if(walk){
          // Where the other one is in a moment, seen from here
          const px=dx+(o.vx-e.vx)*F.foresee,py=dy+(o.vy-e.vy)*F.foresee,f=dx*ux+dy*uy,l=(ux*dy-uy*dx)*.6+(ux*py-uy*px)*.4,room=m*1.3+4;
          if(f>-m*.4&&f<look&&Math.abs(l)<room){const w=2.2*(1-Math.abs(l)/room*.6)*(1-Math.max(0,f-m)/look)*rush,z=(Math.abs(l)<1.5?e.side:l>0?-1:1)*w;fx-=uy*z;fy+=ux*z;}
          if(d<m*1.35){const w=(1.35-d/m)*5*rush;fx-=dx/d*w;fy-=dy/d*w;}
        }else if(!o.bad){
          const sep=seps[e.g.front];if(d<sep){const w=F.separation*(1-d/sep);fx-=dx/d*w;fy-=dy/d*w;}
          if(o.state!=='DWELLING'&&d<m*2.1){const a=Math.hypot(o.vx,o.vy)||1,near=-(dx*o.vx+dy*o.vy)/a,l=(o.vy*dx-o.vx*dy)/a;
            if(near>-m*.3){const z=(Math.abs(l)<1?(i<j?1:-1):l>0?-1:1)*F.aside*(2.1-d/m)*Math.min(2.5,1+Math.max(0,o.t-3)*.25);fx+=z*o.vy/a;fy-=z*o.vx/a;pushed=true;}}
        }
      }
      let tx,ty;
      if(walk){tx=ux+fx;ty=uy+fy;const w=v/Math.max(1e-6,Math.hypot(tx,ty));tx*=w;ty*=w;}
      else{
        const d=Math.hypot(e.x,e.y)||1,h=orbHard(G,e.x,e.y);if(d>edge(e.x,e.y,r)){fx-=e.x/d*F.edge;fy-=e.y/d*F.edge;}if(e.g.front?e.y<r:e.y>-r)fy+=e.g.front?F.edge:-F.edge;if(h[0]<r){fx+=h[1]*F.edge;fy+=h[2]*F.edge;}
        const a=Math.hypot(fx,fy),top=pushed?F.hurry:F.maxSpeed,z=a>top?top/a:1;tx=fx*z;ty=fy*z;
      }
      const k=1-Math.exp(-dt*(walk?F.turn:F.calm));e.nx=e.vx+(tx-e.vx)*k;e.ny=e.vy+(ty-e.vy)*k;
    }
    for(const e of live)if(e.cell>=0&&!e.bad){e.vx=e.nx;e.vy=e.ny;e.x+=e.vx*dt;e.y+=e.vy*dt;
      // On foot it waddles: it leans from one side to the other, less the slower it goes
      const w=e.state==='WANDERING'?1:e.state==='DWELLING'?Math.min(.5,Math.hypot(e.vx,e.vy)/22):0;e.gait+=(w-e.gait)*Math.min(1,dt*4);e.roll=C.walk.waddle*e.gait*Math.sin(clock*C.walk.steps*2*Math.PI+e.px);}
    const t=m*F.touch;
    for(let turn=0;turn<5;turn++)for(let i=0;i<live.length;i++){const e=live[i];if(e.cell<0||e.bad)continue;
      for(let row=-1;row<=1;row++)for(let col=-1;col<=1;col++)for(let j=heads[e.cell+row*n+col]??-1;j>=0;j=live[j].next){
        const o=live[j];if(j===i||!o.bad&&j<i)continue;let dx=o.x-e.x,dy=o.y-e.y,d=dx*dx+dy*dy;if(d>=t*t)continue;d=Math.sqrt(d);if(d<.01){dx=1;dy=0;d=1;}
        const p=Math.min(t-d,F.shove*dt)/d*(o.bad?1:.5);e.x-=dx*p;e.y-=dy*p;if(!o.bad){o.x+=dx*p;o.y+=dy*p;}
      }
      if(Math.abs(e.x)>98||Math.abs(e.y)>98)continue;const h=orbHard(G,e.x,e.y);if(h[0]<r){const p=Math.min(r-h[0],F.shove*dt);e.x+=h[1]*p;e.y+=h[2]*p;}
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
      const k=G?g.R/G.R:1,same=G&&G.W===g.W&&G.H===g.H;G=g;if(same)return;
      for(const e of live){e.x*=k;e.y*=k;if(!e.bad){e.dx*=k;e.dy*=k;e.gx*=k;e.gy*=k;}else if(e.state==='SPAWNING'||e.state==='APPROACHING'){aim(e,e.from,Math.hypot(e.x,e.y));if(e.state==='APPROACHING')e.t=0;}else{e.hx*=k;e.hy*=k;}}
    },
    // list: [{key, bad, dir (degrees), target, ips: [[ip, requests, blocked]]}]. Figures on their way are never cleared
    setTargets(list){
      const seen=new Set(),good=[0,0];
      for(const q of list){
        seen.add(q.key);let g=groups.get(q.key);if(!g)groups.set(q.key,g={key:q.key,n:0,next:rnd()*.8,retire:0,recs:[]});
        const old=new Map(g.recs.map(r=>[r.ip,r]));g.k=q.k;g.bad=q.bad;g.front=q.k==='visitors'?1:0;g.dir=q.dir*Math.PI/180;g.target=q.target;if(!q.bad)good[g.front]+=q.target;
        g.recs=q.ips.map(([ip,req,off])=>{const r=old.get(ip)||{ip,used:0};r.req=req;r.off=off;old.delete(ip);return r;});
        if(old.size)for(const e of live)if(e.g===g&&e.rec&&old.get(e.rec.ip)===e.rec)e.rec=record(g)||e.rec;
      }
      for(const g of groups.values())if(!seen.has(g.key))g.target=0;
      wanted=good;
    },
    step(dt){
      if(!G||!(dt>0))return;clock+=dt;scale+=(crowded()-scale)*Math.min(1,dt*1.5);
      populate(dt);for(const e of live)move(e,dt);crowd(dt);
      for(let i=live.length-1;i>=0;i--)if(live[i].state==='REMOVED')drop(i);
      for(let i=arcs.length-1;i>=0;i--){const c=arcs[i];if(c.hold)c.t=Math.min(c.t,C.arc.seconds*.3);else if((c.t+=dt)>=C.arc.seconds)arcs.splice(i,1);}
    },
    // Reduced motion: everyone at their place, bad bots against the outer perimeter, nothing moves
    settle(){
      if(!G)return;for(let i=live.length-1;i>=0;i--)drop(i);arcs.length=0;scale=crowded();
      for(const g of groups.values())while(g.n<g.target){const e=spawn(g);if(e.bad){e.x=e.ax+e.ux*e.len;e.y=e.ay+e.uy*e.len;e.state='IMPACT';e.hx=e.x;e.hy=e.y;}else{e.x=e.dx=e.gx;e.y=e.dy=e.gy;e.state='DWELLING';}}
    },
    // How much of a figure is visible: it appears and disappears in the distance
    shown:e=>e.state==='SPAWNING'?0:e.alpha*Math.max(0,Math.min(1,(G.far-Math.hypot(e.x,e.y))/(G.R*.3))),
    // The figure at a point of the picture as it is seen now: the one in front
    at(x,y,eye){let best=null,top=0;for(const e of live){if(e.state==='SPAWNING')continue;const [px,py,z,ok]=orbProject(G,e.x,e.y,eye),r=radius()*z;if(ok&&z>top&&Math.hypot(px-x,py-r*C.figure.lift*orbSlope(G,eye,py).up-y)<r+3){top=z;best=e;}}return best;},
    // The mark of a bad bot on the outer perimeter at a point of the picture: it stands for the bot that hit it there
    mark(x,y,eye){
      let best=null,near=Infinity;const h=C.arc.length/2/G.R;
      for(const c of arcs){let p=null;for(let i=-6;i<=6;i++){const a=c.a+h*i/6,q=orbProject(G,G.R*Math.cos(a),G.R*Math.sin(a),eye);if(!q[3]){p=null;continue;}
        if(p){const dx=q[0]-p[0],dy=q[1]-p[1],u=Math.max(0,Math.min(1,((x-p[0])*dx+(y-p[1])*dy)/(dx*dx+dy*dy||1))),d=Math.hypot(p[0]+u*dx-x,p[1]+u*dy-y);if(d<near&&d<Math.max(8,C.arc.width*q[2]*.8+3)){near=d;best=c;}}p=q;}}
      return best;}
  };
}
// The sounds, inside the page (no sound files): crash() of a bad bot, talk() the tiny voice of a figure, disk() the ticking server. On, unless somebody switched it off; a browser
// lets a page make sound only after the first click or key, anywhere on the page: live says whether it does. pan: -1 left, 1 right; near: 1 at the front of the unzoomed picture, less further away
function orbSound(){
  const C=CONFIG.sound,Ctx=window.AudioContext||window.webkitAudioContext;let a=null,out=null,echo=null,voices=0,talking=0,spoke=0,ticked=0,answered=0,tapes=null,hiss=null,on=!!Ctx,told=()=>{};
  try{if(localStorage.getItem('bots_orbit_sound')==='0')on=false;}catch(e){}
  function open(){
    if(!a){
      a=new Ctx();a.onstatechange=()=>told();const press=a.createDynamicsCompressor();press.threshold.value=-14;press.ratio.value=6;press.connect(a.destination);out=a.createGain();out.connect(press);
      // The room: fading noise that gets duller, as from walls
      const n=Math.round(a.sampleRate*.7),b=a.createBuffer(2,n,a.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);let y=0;for(let i=0;i<n;i++){y+=(Math.random()*2-1-y)*(.05+.3*(1-i/n)**3);d[i]=y*(1-i/n)**3;}}
      echo=a.createConvolver();echo.buffer=b;const wet=a.createGain();wet.gain.value=.12;echo.connect(wet);wet.connect(out);
      // The recordings: 8-bit mu-law as text
      tapes=Object.fromEntries(Object.entries(RECORDINGS).map(([k,[rate,...q]])=>[k,q.map(t=>{const d=atob(t),b=a.createBuffer(1,d.length,rate),x=b.getChannelData(0);for(let i=0;i<d.length;i++){const v=d.charCodeAt(i)/127.5-1;x[i]=Math.sign(v)*(256**Math.abs(v)-1)/255;}return b;})]));
      hiss=a.createBuffer(1,2048,a.sampleRate);{const d=hiss.getChannelData(0);for(let i=0;i<2048;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/160);}
    }
    if(a.state==='suspended')a.resume().catch(()=>{});
  }
  // A place in the room: [where the sound goes in, its last part]. Far away is less loud and also duller
  function spot(pan,level,cut){
    const bus=a.createGain(),dull=a.createBiquadFilter(),side=a.createStereoPanner?a.createStereoPanner():null;bus.gain.value=level;dull.type='lowpass';dull.frequency.value=cut;bus.connect(dull);
    let end=dull;if(side){side.pan.value=Math.max(-1,Math.min(1,pan));dull.connect(side);end=side;}end.connect(out);end.connect(echo);return [bus,end];
  }
  // One of them, never the same twice in a row
  const before={};
  function play(what,rate,pan,level,cut,done){
    const q=tapes[what],i=before[what]=before[what]===undefined?Math.floor(Math.random()*q.length):(before[what]+1+Math.floor(Math.random()*(q.length-1)))%q.length,[bus,end]=spot(pan,level,cut),o=a.createBufferSource();
    o.buffer=q[i];o.playbackRate.value=rate;o.connect(bus);o.onended=()=>{done();setTimeout(()=>end.disconnect(),700);};o.start();return o;
  }
  // The loudspeaker itself decides in its own click
  for(const t of ['pointerdown','click','keydown'])document.addEventListener(t,e=>{if(on&&a?.state!=='running'&&!e.target.closest?.('.bo-sound'))open();},true);
  return {able:!!Ctx,get on(){return on;},get live(){return on&&a?.state==='running';},tell(f){told=f;},
    set(v){on=v&&!!Ctx;try{localStorage.setItem('bots_orbit_sound',on?'1':'0');}catch(e){}if(on)open();else if(a)a.suspend().catch(()=>{});},
    // share: how much of it is left
    crash(pan,near,share=1){
      const level=share*Math.min(C.most,C.level*near**C.fade);if(!on||!a||a.state!=='running'||voices>=C.voices||level<.004)return;
      voices++;return play('bad',1+C.vary*(Math.random()*2-1),pan,level,Math.min(9000,1800+2600*near),()=>voices--);
    },
    // The answer of a figure that is pointed at from close by
    answer(kind,pan){
      if(!on||!a||a.state!=='running'||a.currentTime-answered<.12)return;answered=a.currentTime;const what=kind==='visitors'?'visitor':CONFIG.talk.pitch[kind]?'good':'bad';
      return play(what,(CONFIG.talk.pitch[kind]||1)*(.94+.12*Math.random()),pan,C.answer[what],12000,()=>{});
    },
    // kind: a key of KINDS
    talk(kind,pan,near){
      const V=CONFIG.talk,person=kind==='visitors',rate=person?1:V.pitch[kind],level=(person?V.visitor:V.good)*Math.min(V.most,V.level*near**V.fade);
      if(!rate||!on||!a||a.state!=='running'||talking>=V.voices||level<.001||a.currentTime-spoke<V.gap)return;spoke=a.currentTime;
      talking++;return play(person?'visitor':'good',rate*(.97+.06*Math.random()),pan,level,Math.min(12000,3000+3000*near),()=>talking--);
    },
    // The server at work: a few soft ticks of a disk, heard only from close by
    disk(pan,near){
      const level=Math.min(.05,C.disk*near**1.5);if(!on||!a||a.state!=='running'||level<.006||a.currentTime-ticked<.14)return;ticked=a.currentTime;
      const [bus,end]=spot(pan,level,6000);let t=a.currentTime+.005,o=null;
      for(let i=0,n=2+Math.floor(Math.random()*4);i<n;i++){const b=a.createBiquadFilter(),g=a.createGain();o=a.createBufferSource();o.buffer=hiss;b.type='bandpass';b.frequency.value=1300+1500*Math.random();b.Q.value=2.5;g.gain.value=.5+.5*Math.random();o.connect(b);b.connect(g);g.connect(bus);o.start(t);t+=.022+.05*Math.random();}
      o.onended=()=>setTimeout(()=>end.disconnect(),700);return o;
    }};
}
const RECORDINGS={good:[16000,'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z9rf4eLTaz0wKiUiICRVz9rf4eHTaT0wKyUiICRTz9nf4eHTcD4wKyYiICNLztne4OHVkD8xLCYjISJBy9je4OHYp0IzLCcjISE3x9bd3+HbuEY1LSkkIiEvv9Tc3+HexE05LyolIyEopdHa3uDgz189MSwnIyEkSMzX3d/g16hDNC0pJCIiM8LU297g3cNNOS8rJiMhKJXP2d3f39FzQDItKCQiIzvH1dze4Nq7STgvKyYkIiqq0Nnd39/PZj8yLSglIyQ9x9Xb3uDaukk4LysmJCIqps/Y3d7f0G9AMy4pJSMkOsXU293f279MOTAsJyUiKYfO19ze39KSQjQuKiYkIzXB0trd3tvEUDsxLSglIyhZzNbb3d7VpUQ2LysmJSMyvNHZ3N7cyFU9Mi0pJiQnTcrV293e1q1GNzArJyUkMLjQ2Nzd3MlYPjIuKSYkJ0vJ1drc3tatRzcwLCclJDG50Njb3dvHVj4yLikmJChTytXa3N3UpEU2MCsnJiU1v9HZ293awVA8Mi0pJiUri83W2tzcz3dCNS8rJyYnQMbT2dvd1rRJOTEtKCYlMbbQ19vc2sZVPjMuKSclKmPL1drb3NCMQzYwKygmJz/F0tnb3Na0STkxLSgnJjK3z9fa29nEUz4zLyooJix4zNXa29vOc0I2MCsoJyhExtLZ2tvUrkg5MS0pJyc1u9DX2tvYwFE9My8qKCctl8zV2drazGlCNjAsKScpR8bS2Nrb06xIOTIuKSgnNbrP1tna2MJTPjQwKyknLWzK1NjZ2s6MRTgxLSooKT3B0NfZ2ta6Tj00LyspKC+ey9TY2dnLcUQ3Mi0qKSlAwtDW2NnVuU49NDAsKigvj8rT19jZzY9GOTMuKykpOrzO1djZ1sJWQTYxLSopLE7F0NbY2dKxTD00MCwqKTGZytLX2NjNlUc6NDAsKio2tMzT19jXx2VEODMvLCorPb3N1NbY1sJZQjczLiwqLETAztTW2NS9VEE3My4sKi1Jws7U1tfTulJBNzMuLCstTMPO1NbX07lSQTczLywrLkzCztTW19O6U0E3My8tKy5Jwc3T1dbTvFVCODQwLSwtRb/N09XW1L9ZQzk0MC0sLUC8zNLV1tTDYEU6NTEuLS08t8rR1NXVxmxHOzYyLi0sObDJ0NTV1cmKSTw2Mi8tLDalyNDU1dXLnks+NzMvLi00j8bP09TVzahNPzc0MC4tMmbEztPU1c+vT0E4NDAuLTFYws3S1NXQtFJCOTUxLy4xUcHM0tPU0LdUQzk1MS8uME3AzNHT1NC5VUM6NjEvLjBLv8vR09TQuVZEOjYyLy4xS7/L0dPU0LhVQzo2MjAvMU2/y9HT08+2VEM6NjIwLzJRwMvR0tPOs1JCOjYyMC8zWcHM0dLTza5QQjk2MjAvNGbDzNHS08unTkE5NTIwMDaNxM3R0tLJnEw/OTUxMDA5o8bN0dLSxoZKPjg1MTEwPK7HztHS0cNqSD04NDExMUC0yM7R0tC/X0c9ODQyMTJGucjP0dHPullGPDg0MjEzS7zJz9HRzbZVRTw4NDIxNFG+yc/Q0cyyU0Q7ODQyMjVXv8rP0NHLr1JEOzg0MjI2W7/Kz9DQy65SRDw4NDMyNlq/yc7Q0MuvU0U8OTUzMzZWvcjOz9DLslVGPTk1MzM1T7vHzc/PzLdaRz46NjQzNUi2xszPz828Y0pAOzc0NDRBrMTLzs7OwoZNQjw5NTQ0O4/Ayc3OzsenUkU9OjY1NDdUusbMzc7Lt11JQDs4NTU1Q63Dys3NzcKQT0Q9OjY1NTpmvcfMzc3JsllJQDw4NjY2Rq/DyczNzMGOUEQ+Ozc2Njphu8bLzMzJtV1LQT06NzY2QqbAyMvMzMShU0c/PDk3NjlQtcPJy8zKvHFORD47ODc3PXC8xcrLy8iyXEtCPjo4NzhDpb/HysvLxKNVSEA9Ojg4OU2ywsjKy8q+hlFGQD05ODg8XbjDycrKyLdlTkQ/PDk4OECQvMXJysrFrFpLQj47OTk5R6m/xsnKycGcVEhBPjs5OTtSs8HHycnIu3NQRkA9Ojk5P2y5w8jJycaxX01EPzw6OjpFor3FyMnJwaFWSUI/PDo6PFGxwMbJyce6dFFGQT47OjpAcbnCx8jIxK5cTERAPTs7O0movsXIyMe+lFRIQj88Ozs/XLXBxsjIxbNjTkVBPjs7PEafvMPHyMe/nVZKQ0A9Ozs+WLPAxsfHxbRmT0ZBPzw8PEabu8PHx8e/nlZKQ0A9PDw/VrG/xcfHxLVpUEdCPz09PUWUucLGxsa/olhMREE+PT0/U669xMbGxLdyUkhDQD49PkR4t8DFxsXBqV1ORkJAPj4/Taa7wsXFxLuSVktEQj8+PkJbsb3DxcXCs2tSSURBPz8/Rn22v8PExMCqX1BHREE/P0BLnbjAw8TDvaBbTkdEQT9AQVCmucDDw8O6l1lNR0RBQEBCVKm6wMPDwriRWE1HREJAQUNVqbm/wsLBuJJZTkhFQkFBQ1OmuL/CwsG5mVtQSUZDQUJDT5+2vcHBwbujYFJKR0RCQkJLirO7wMHBva1qVU1IRkNDQ0dhrbi+wMC/tY5bUEpHRENDRFGdtLu/wL+7p2VVTUlGRERESGWsuL2/v760kVxSS0hGRERFT5Syub6+vruscFhQSkhFRUVHV6O0ur6+vbijZVZOSkhFRUVJYqm1u729vbabYVVOSkhGRkZLbKu2u729vLOUYFVOS0hGRkdNday2ury8u7KQX1VOS0hHR0dOeay1ury7urGQYFVOS0lHR0hPeKy1ubu7urGRYFZPTEpISEhPcqq0ubq6ubGVYldQTUpISElObKizuLq6ubKYZFhRTUtJSUlOZ6ayt7m5ubOcZ1lSTkxKSUpNYqOwtrm5uLOgaltTT0xKSkpNXp+vtbi4uLSjblxUT01LSktNW5uutLe4uLSlc15VUE5MS0tNWZass7e3t7WoemBXUU9MS0xNV4+qsra3t7WphGFYUk9NTExNVoaosbW2trWri2NZU1BOTE1OVHmmr7S2trSskWZbVFFPTU1OVHCkrrO1tbStlmhcVVJPTk5OU2mhrLK0tLSummxeV1NQTk5PUmScq7G0tLOvn3FgWFRRT09QUl+Wqa+zs7Owo3ljWlVSUE9QUluMpq2xsrKwpohmXVZUUVBRUlh2oauwsrGxqpRrYFlVU1FRUlZnm6iusLGwrJ11Y1tXVFJSUlRejKSrr7CwrqWKaV9ZVlRTU1RZb5ynrK+vrqqac2RdWFZUU1RWYIqiqa2urqykjWxiW1hWVVVWWWmWpKmtra2qnn9pYVtZV1VWV1xymqSprKyrp5p4aGBcWVdWV1hfeZukqaurqqaXdmhhXFpYV1hZYHqbo6iqqamll3dpYl5bWVlZWmB2mKGmqKiopZl8a2RfXVtaWltfb5OfpKenp6Wchm9nYV9dW1tcXmiKm6Glpqaln5B1a2VhX11cXV5jd5WeoqSkpKGYgnBpY2FfXl5fYWuJmJ6io6OinZB4bmdjYWBfX2Bkco+anqGhoaCZiXVtZ2RiYWBhYmh6kpmdn6CfnZWDc21oZWRjYmNla4CSmJydnZ2akYB0bmpnZmVlZmhvg5GWmZqampeOfnVwbGppaGhpa3KDj5OWl5eWk4p+dnJvbmxsbG1udYOMkJKTkpKFfoF/gH+Af4B/gH+Af4B/gH+AgH+Af4B/gIB/gH+Af4B/gH+Af4B/gH+Af3+Af4B/gH9/gH+Af4B/gH+Af4B/gH+Af4CAf4B/gH+AgH+Af4B/gH+Af4B/gH+Af4B/f4B/gH+Af3+Af4B/gH+Af4B/gH+Af4B/gIB/gH+Af4CAf4B/gH+Af4B/gH+Af4B/gIB/gA==','l7fJ1NnWyJ9CLiIYEQ0KCQoSMd/u9Pn8/v///PG/GxAMCQcFAwMEBhBC5/L1+Pv8/f378MIeEg4LCAYEAwQGEEDm8fT4+vz9/vvushwSDgsIBgQDBAcTpOnx9fj7/P39+elBGRENCggFBAQFCRrR7PL1+fv8/fz23ikWEAwKBwUEBAYNKuHv8/b6+/z9++++HhMPCwkGBQQFCBW96vH0+Pr7/fz24S0XEQ0KCAUEBAYNK+Hv8/b5+/z9+u2UHBMPDAkGBQQFChvS7PH1+Pr7/fvy0SIVEA0KBwUFBQgUs+nw8/f6+/z89d0pFxEOCwgGBQUHEUbm7/P2+fv8/PbiLxgSDgsIBgUFBxA55O/y9vn6/Pz34zIZEg8MCQYFBQcQOOTu8vb5+vz89uIwGBMPDAkGBQYIEULl7vL2+fr7+/XdKxgSDwwJBgYGCRSe5+/y9vn6+/vy0yQXEg8LCAYGBgoZy+nv8/f5+vv57rcfFhEOCwgGBgcNJNvs8PT3+fv79+U5GxQRDQoHBgYIEkfk7fH1+Pn7+vLTJRgTDwwJBwYHCx3R6u7y9vn6+/joRxwVEg4LCAcHCRJA4+zw9fj5+/rx0CUYExAMCQcHBw0h1+ru8/f4+vv24jMbFREOCggHBwoYv+ft8fX4+fv46lseFxMPCwgHBwkTSuPs8PT3+fr57r0hGBQQDAkHBwkRNuDr7/T3+fr578gjGBQQDQkIBwkQMt/r7/P3+Pr578gjGRQQDQkIBwkRNuDr7/T3+Pr47bsiGBQQDAkICAoTTuPr7/T3+fr36VQfGBQQDAkICAsZwubs8PX3+fr14DIcFxMPCwkICQ4k2Ont8vb4+fnwyyUaFRENCggIChRS4+rv9Pb4+fblPB4YFA8MCQgJDiLW6Ozx9ff5+O/HJBoWEQ0KCQgLF63k6u/09vj59N0vHRcTDwsJCQoRNN7p7fL29/n25kYfGRUQDAoJCQ4l1+fs8fX3+ffrrSIaFhINCgkJDR7O5uvw9Pb49+7FJRsXEw4LCgoNG8Tk6u/z9vj378woHBgTDwwKCg0avePp7vP19/fvzikdGRQQDAsLDRq64ujt8vX29u7MKR4ZFRANCwsOHL7i5+3y9Pb27McpHxoVEQ4MDA8fxeHn7PHz9fTquyggGxYSDg0NESPL4ebs8PL08uaaKCAcFxIPDg8UK9Hg5evv8fPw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MSomJCQtstHa3d3auTwvKCUkJTbD09vd3dWNNy0oJSQnRcrW3N3dz080KyclJCpyztfc3dvGQzEqJyUlLrLQ2dzd2bo9MCkmJSU0v9La3NzXqTouKSYlJjvF09rc3NR8OC0oJiUoQ8jU29zc0Vw2LSgmJilMytXb29vOUzUtKCYmKlTL1dvb28xPNSwoJyYqWsvV29vbzE41LSknJitay9Xa29vMTzUtKScmKlbK1Nrb2s1SNi0pJycqT8nU2trazlk3LionJylIx9PZ2trQZzgvKignKUHF0tna2tKROjArKCcoPMLR2Nra1Kg8MSsoJyg3vc/X2trWsz8yLCkoKDS2ztba2te7QjMsKSgoMa3N1tna2MFFNC0pKCgvnczV2dnYxUk1LSooKC53ytTZ2djITDYuKigoLWHJ09nZ2cpQNi4qKSgtWsnT2dnZylE3LiopKC1aydPZ2dnKUDYuKikpLV/J09nZ2MhNNi4qKSkvdsrU2dnYxUk1LSopKTGhy9XZ2dfARDMsKSkpNLPN1tnZ1bU/MiwpKSo6vc/X2dnSnTswKykpLEbF0djZ2c1ZNy4qKSkvbMrT2dnXw0Y0LCkpKjW0zdbZ2dSuPTErKSksQ8PR2NnYzVs3LiopKTCHytTZ2da/QzMsKSkrOrzP19nZ0ZI6LyopKS5WyNLY2dfFSTQsKSkqNrbN1tjY0qY8MCspKi1NxtHY2NfHTTUtKikqNbHM1djY060+MSspKi1JxdHX2NfJUTYtKikrNKzM1NjY07I/MSwpKi1Fw9DX2NfLVzcuKiorM6HK09jY1LhCMywqKi1Av87W19fNazovKyorMWrI0tfX1cFINS0rKiw5tszU19fRpz4yLCorL0rDz9bX1slZOS8sKywzj8jS1tbUvkc1LisrLTq1y9PW1tGsQDMtKywvRL/N1dbWzHQ8MS0rLDFWxM/V1tXGVTkwLCwtNI3H0NXV08BLNy8sLC44qsnR1dXSuEY2LywsLjy0ytLV1dCvQzUvLS0vQLnL09XVzqVBNC8tLTBEvMzT1dTNmD80Ly0tMUm/zNPU1MuDPjMvLS4yTsDM09TUyWw9My4tLjJTwc3T1NPHYj0zLi0uM1vCzdPU08VbPDIuLS81Z8PO09TSw1U7Mi4uLzaIxc7T1NLAUDoxLi4vOKDGz9PT0btLOTEuLjA7rcfQ09PPtEc3MC4uMEC2ydHT082nQzYwLi4ySLzL0tPTyYI/NC8uLzRawc3T09LDWDwyLi4vOJzFz9PT0LlLODEuLjBAtcnR09PMo0I1Ly0uM1K/zNLT0sRcPDIuLS85ocXP09PPtUk3MC0uMUa6ytLT08h2PzMuLS83isTO09PQuUw4MC0uMUW5ytHT08h8PzMuLS83ksTO09PPtko4MC0uMkm7ytLT0sVlPjMuLS86p8bP09PNrEY2Ly0uNFi/zNLT0b9VOzEuLjBCtMjR09PJkEE0Ly0vOJXDztPTzrNKODAuLjNQvcvS09HBXD0yLi4wQLDH0NPTypxDNS8uLzeAws3S08+2TjkxLi4zTLrJ0dLRw2U/NC8uMD2qxc/S0sunRzcxLi82YL7L0dLPvFU8My8vMkSzxs/R0ceURDYwLzA5h8DM0dHNtlA7My8wM0m2x8/R0MWEQzYxMDE6ksDL0NHNtVE8MzAwNEm1xs7Q0MWPRTcyMDI6eL7Kz9DNuVY+NTExNESuxM3P0MejSTozMTI3WbrHzs/Ov2dCNzIxMz6av8rOz8uzUz41MjI1R7DDzM7OxqFKOzQyMzhYuMbNzs3AcUQ5MzI0PYe9yM3Oy7daQTczMzVDp8DKzc7IrFA+NjMzN0yxw8vNzcSbSjs1MzQ6XLfFzM3MvnJGOjUzNT6Gu8fMzcq3XUI4NDQ2RKS+yczNx61TPzc0NDhNr8HKzMzDnEw9NjQ0O162xMvMy7xyRzs1NDVAkbvHy83Is1tCOTU0N0mpv8nMzMOjUD43NDU7W7PDyszKvHlIOzY0NkKVusbLzMevWkI5NTU5UK3AycvLv5dNPTc1Nj95t8XKzMezYUQ6NTU5Tqm/yMvLv5tOPjc1NkB6tsTKzMaxYEQ6NjU6U6u/yMvKvJJMPjc1N0WUucXKy8OqWUI6NjY9Xq/ByMvHtndJPTc2OUygu8bJyb6hU0E5NjdCcbPCyMrEsGVHPDc2PFWovcbJx7mVT0A5NzlHj7bDyMnAqV1FPDg4P16svsbJxbWETT86ODtMmbjDx8i9pFlFPDk5QmWtv8XIw7J5TEA6OTxPm7fCxsa8o1pFPTo6Q2WsvcTHw7KBTkE7OjxNlbXAxca9pmBIPzs6QVymusLFw7aVVEQ9OzxIda69w8XArnNOQj07PlCWtL/DxLymY0pBPTxBWKC3wMPDuJ9cSUA9PURgpbjAw8G1mFhIQD0+RmanucDDwLOTV0hBPj5Iaai4v8LAspJXSEE+P0hnpre+wcCzlVpKQj8/R2Kjtr3BwLWbXkxEQEBFW52zvL/At6JmT0ZBQENUkq65vsC6qXZUSENBQk10qLa8v72wkltMRUJCSF+esbq9vrahaVJIREJFUoeqtru+uqyKWkxGQ0NKYp6wuby8tKBqU0pFREZSgae0ury5rI9eT0hFREpemK22uru1pHRXTEdFRk9uobG3urqwmWZTS0dGSVeIp7O4urepjF9RSkdHTGCWqrS4ubOjeFpPSkdIUGudrbW4uK+bbFdOSUhKVnuir7W3taqTZVVNSklNXYylsLW3s6WHYFNNSkpQZZWosbW2r594XVJNSktVb5uqsbW0q5huWlFNS05afZ+ssbSxppBoWFFNTFFhi6OtsbOuoIZjVlBNTVVpk6WtsbKqm3hfVVBOT1pzmKeusa+llG9dVVBPUmCAnamusKygjGlbVFFQVmeLoKmur6mbgWVaVFFSW2+SoqmtraSVdmJZVFJUYHiXpKmtqqCPcGBZVVNYZoKapKmrp5uJbF9ZVVVbbImcpKmqo5eBaV5ZVldfcY6dpKinn5N6aF9aWFljdpCdo6alnI93Z2BbWlxnepGcoaShmIt1aGFeXGBrfZCan6GelYl1amRgX2Nufo+YnJ6bkod3bWdkY2ZwfoyUmJqYkIZ5cGpoZmlyfYmRlJaVjoZ7c25samxzfIWMkJKRjIV+d3NwbnqBfoB/gH+Af4B/gH+Af4B/gH9/gH+Af4B/f4B/gH+Af4B/gH+Af4B/gH+AgH+Af4B/gIB/gH+Af4B/gH+Af4B/gH+Af3+Af4B/gH9/gH+Af4B/gH+Af4B/gH+Af4CAf4B/gH+AgH+Af4B/gH+Af4B/gH+Af4B/gIB/gH+Af3+Af4B/gH+Af4B/gH+Af4B/gH+A','lrfIz83Csm89LCEXEQ4NDxu96PP4/P7/+uvIKRQLBwQCAwQHEbHu+Pz+///67ccpFgwIBQMDBQcPOur2+/3+/vvw0i8ZDgkGBAQFBw0q5fX6/P7+/PLXMxsPCgcFBAUHDCfk9Pr8/v788tYzGw8KBwUEBQcNLOb1+vz+/vvw0C4ZDgoHBQUGCBA+6vb6/P79+eu9JxYNCQcFBQYJFcTu9/v9/v3240wgEwwJBgUGBwwg3/P5+/39+/DSLxoPCwgGBQcJEVfr9vr8/f335VwiFA0JBwUGCAwh3/L4+/z9+u7LLBkPCwgGBgcKFcTu9vr8/fv03DkdEgwJBwYHCRA+6fX5+/z89uRPIhQNCgcGBwkOKuTz+Pv8/PjonSUWDgsIBgcJDSPg8vj6/Pz46rEmFw8LCAcICQ0h3vL3+vv8+OmwJhcPCwkHCAkNI+Dy9/r7/PfnlSUWDwsJBwgKDyrj8/f6+/v240siFQ4LCQgJChE96PT4+vv689s4HhMOCwgICQsWwO31+Pr7+e7KLBoRDQoICQoNINzw9vn6+/blWiQWDwwJCAkLEkPo8/f5+/nw0zEdEg4LCQkKDR3Y7/b4+vr25VYkFhANCgkKCxNr6vT3+fr47ccsGxEOCwkKCw8q4vH2+Pr58tg1HxQPDAoKCw4e2e/1+Pn69OBCIhUQDQoKCw0az+709/n69eNPJBcQDQoKCw0Yye309/n69eRTJBcQDQsKCw0Zy+309/n59eJJIxYQDQsKCw4c1O709/n589w8IRUQDQsLDA8j3vD19/n48NExHhQQDQsLDBI45vH1+Pn36bMpGhIPDAsMDRjG7PP2+Pjz3T8iFhEOCwsNECng8PT3+PfswiwcExANCwwOGMHr8vX3+PLcPSIWEQ8MDA0SMOPw9Pb49eelKRoTEA0MDhAf1e3y9ff27csxHxUSDw0ODxi56fH09vbw2DsjGBMQDg4PFUTk7/L19vHeSicaFRIPDxAUMd/t8fP18uJoKx0WExAQERQr2+vv8vPx46AuHxgVEhESFSnX6e7w8vDjqjAhGhcUExQWKdTn7O/w7+KwMyQcGhYVFhckxuLp7O7u5sc8KyEeGhgYGB1C2OTo6+zq24M1KSIgHBoaGyOW2uLm6evn1Fc1KyUiHhwcHCRn1uDk5+nm13g5LyglIR0dHSE5y9vh5ejo38BDNi0oJCAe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OjYyKycjIjS/1dvf4NvCU0I4NTApJiImRcrX3eDg1a5LPjYzLSglIi2p0dre4N3KY0U6NTEqJyMlPsfW3N/f1rNNPzYzLSglIy6t0dnd39zIX0U5NDApJyQnSsrX3N/e0qRLPTUyKyglJTa/1Nre39i8UkI3My0pJiQup9DY3N/byGJGOTQvKickKVPL19ve3dCZSjw1MSsoJSY+xdTa3d7Vsk9ANjMsKSYlNLvS2dze2L9WQzg0LiknJS6lz9fb3trHZEc6NTAqKCUqWcvW293czpVLPTUxKykmKELG1Nnc3dOuT0A3My0pJyc3vdLY3N3XvFVEODQuKigmMKvP19vd2cViRzo1MCspJixgy9Xa3NvNkUs9NjIsKicpRcXT2dvc0q1QQTczLSooKDm90dfb3Na7VkQ5NS8rKScyrc7W2tzYxGJIOzUxKyooLm3L1dnb2cqFSz02MiwqKCtNx9PY29rPok5ANzMtKykqQsPS19ra0a5RQjg0LispKTy/0dfa2tO1VEM5NC8rKik5u9DW2drUuFZEOTUvKyoqObrQ1tna07dVRDk1LysqKju90NbZ2tKzVEM5NC8rKitAwdHW2dnQqlBBODQuKyotTMbS19nYy5FNPjcyLSsqMIrL1NjZ1sJgSDs2MCwrKzm5z9bY2dGwUkI4NC4sKy5Qx9PX2dfHbUo9NjEtKys3tc/V2NnRr1FCODQuLCsvW8nT19nVwl5IOzYwLCwsP8DR1tjXy5BMPjcyLSwrNrLO1djY0KxQQTg0LiwrMpPL1NfY07dTRDk1Ly0sL1vJ09fY1L1XRTo1MC0sLk7G0tfY1cFbRjs2MS0sLkjF0tbY1cNeRzs2MS0tLkbD0dbY1cNfRzw2MS4tLkXD0dbX1cNfRzw3Mi4tLkbD0dbX1cNeRzs3Mi4tL0jD0dbX1MJcRjs3Mi4tL0rE0dbX1MBaRjs3Mi8uMEzF0dbX079YRjs3Mi8uME/F0dXX071XRTs3Mi8uMVLF0dXW0rxWRTs3Mi8uMVXG0dXW0rtVRTs3Mi8vMlbG0dXW0rpVRTs3MjAvMljG0dXW0bpVRTs3MjAvMljG0dXW0blVRTs4MzAvM1nF0NTV0blVRTs4MzAwM1rF0NTV0bhURTs4MzEwM1vF0NTV0LhURTs4MzEwNF/F0NTV0LZTRDs4MzEwNWbG0NTVz7NSQzs4MzExNnzH0NTUzq9QQjo3MzIxOJzI0dTUzKZNQTo3MzIxO6zK0dTTyZRLPzk2MjIyQLfM0tTSxGlIPTk1MjIzS7/O09TRvFdFOzg0MjI2bMXP09TNrE5BOTczMzI9sMrR1NPGcUg9ODUzMzRPwM7T1M+2UkI6NzQzMzuoydHU08eCSD04NTMzNVLBztPUzrNQQTk2MzM0QLPK0dTSwmFFOjc0MzQ5kMbP09PJmUo9NzUzNDZWwc7T1M2vTj84NTM0NUm8zNLU0LhUQTg2MzQ1Q7bL0dPRvlpDOTYzNDU/sMnQ09HCZUU6NjQ0NTykx8/T0saASDs3NDQ1OoLEztLSyZ9LPTg1NDU4WsHN0dLMrlA/ODY0NTdMu8vQ0s64V0M5NzQ1NkOxyM/S0MFoRzs4NTU2PZbEzdHRx5xMPjk2NTY5Vb7L0NHMtFVDOjg1NjdEsMfO0c/Bb0k9OTc2NzxrwMvP0MqsUkI7ODY3OEeyx83QzsBtST46ODc4PGK+ys7PyrFWRDw6Nzg5QqbEzM/OxJhOQTw5Nzg6TLXGzM/NvmtLPzw5ODk8WbvIzc7Lt15IPzw5OTk+a77Izc7JsVlHPzw5OTpAgb/Izc3IrldHPzw6OjpAiL/IzM3HrVhIPz06OjtAer3HzMzHsFpJQD07Ojs/Z7vGy8zItF9LQT48Ozs+WbjFyszJuWpNQz89Ozw9T7LDycvKvolRRUA+Ozw9SKfAyMvKwqJWSEE/PDw9Q4q8xsrKxq9dS0I/PTw9QFy2w8jKyLlvUEVAPjw9Pk2swMfKyb+aVUhBPz09PkaWvMXJycSsXUxDQD49PkFgtsPIyce3blBFQT89Pj9PrMDGyci+mVZIQkA9Pj9Hl7vEyMjDq15MREE+Pj9DY7bCx8jFtm9RRkI/Pj9BUq2/xcjHvZZWSUNAPj9ASZu7w8fHwaleTURBPz9ARWq2wcbHxLRsUUZCQD9AQlWuvsTHxruSVklDQT9AQUyfu8PGxsCmXk1FQkBAQUZxtcDFxsOybVJHQ0FAQUNXrb3DxsW6lFhKREJAQUJMnLnBxcW/qGJPRkNBQUJGZrK+w8XDtX1WSURCQUJEUaW6wcTEvaJfT0ZEQUJDSG+zvsPEwbN4VkpFQ0FDRVKjucDDw7ykYlBIRUJCREhkr7zBw8G2jlpNR0VDQ0VNkLS9wcK/rnBWS0dEQ0RGU6G3vsHCvKZmU0pHRURFSFqouL7BwbmfYlJKR0VFRklfqri+wMC3nGFSS0hFRUZKYKm4vsC/t5xiU0tJRkZHSl2nt72/v7igZVVNSkdGR0pYobS7vr65pmxYT0tIR0hJU5Oxub2+u61+XVJMSkhISU5uq7e7vbyzl2NWTktJSElMW6Czuby8uKZwW1FNS0lJSlF9rLa6vLqwkmNWT01KSUpNXJ+xuLu7t6Z0XVNOTEpKTFFyqbS5u7qxmWdZUU5MSktNWJWutrm6t6qFYlZQTktLTFBjorG3ubm0onJeVFBOTExNVHeosre5uK+XaVtTUE1MTU9Zkqy0t7i2qoplWVJQTU1OUWKerrS3t7OjeWFXUk9NTk9Ub6Swtbe2r5tvX1ZST05PUFmJqLG1trSrkWlcVVJPTlBSYJersrW2sqWDZlpUUU9PUFVqn6yytbSvnnZiWFRRUFBSWXykrrK0s6uVb2BXVFFQUVNekKevsrOxpotqXVdUUVFSVmaZqa+ysq6ggGdcV1RSUlNZcZ6qr7Gxq5l3ZFtXVFJTVV2Boauvsa+nk3JjW1dUU1RWYY2jq6+wrqSNb2JbV1VUVVhlkqSrrq+soIluYVtYVlVWWmmUo6qtrqqehm1iXFlXV1hba5WjqaysqZ2FbmNdWlhYWVxrk6GnqquonIdwZF9bWVlaXWmPn6apqqeeinNnYF1bWltdZoico6eop5+Pd2pjX11bXF1jepegpaemoZR/b2ZiX11dXmJvjpuhpKWimYh2bGZjYF9gYWh+lJygoqGckX9ya2dkYmJjZnCIlZuen52WiXpybGlnZWZnaneLlJiam5iRhXpzbmxqaWprb3uLkZWWlpSMgnp1cW9ubW5vc32JjpGSk4d9gX+Af4B/gH+Af4B/gH+AgH+Af4B/gH+AgH+Af4B/gH+Af4B/gH+Af3+Af4B/gH+Af3+Af4B/gH+Af4B/gH+Af4CAf4B/gH+Af4CAf4B/gH+Af4B/gH+Af4B/f4B/gH+Af4B/f4B/gH+Af4B/gH+Af4B/gIB/gH+Af4B/gIB/gH+Af4B/gH+Af4B/gH9/gH+A'],visitor:[8000,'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IiIjJCUnKi4yOD5ESUpJRkNBQURKWI2vvMXL0NTX2tze39/f3t3b2NbT0M7LycfEwr+8uLWxrKWafWFSSEA6NTEuKyopKSorLzZEj77L0dPRyrxqPjEqJyUkIyQlJicpLDA1O0NLUVRRTEdEQkNHT2Kds77Fy8/T1tja29vb29nX1dLQzcrHxcPBv7y6t7SxraihlnpiVEtEPjk2MzIxMDEyMzdAUJ26xcnKx7+pVD40LispKCgpKSorLS8zNzxBR0xOTUtJR0dJTlhyorK7wsfMz9LV1tjY2djX1dTRz8zKx8XCwL67uLWyrqqlnpN6ZFhOR0E8ODUzMTAwMTI0OkVkscHIy8rGu51OPDQvLCsqKyssLS4xNDg9Q0pRVldUUExKSUtQWXCerri/xMjMztHT1NTU1NLQzszJxsTBv726uLazsK2qp6OdlYRsXlVNR0M/PDo5ODg4OTxBS2Gkt7/Cwr2zlVNDOjUyMTAwMDExMzQ3Oj5CR01RU1NRT05OUFVdcJiosrm+w8bJzM7P0NHQ0M7Ny8jGw8G/vLq3tbKvrKiloZyViXRmXFRNSENAPTs5OTg5Oj1CTGWmt7/Cwr61nVpHPjg1NDMzMzQ1Njg6PkJHTlRZXFtYVFJRUlVaZoWeqrK4vMDDxsjKy8vLysnHxcPAvru5t7SysK2rqKWin5uXkIRzZ19XUk1JRkRCQUFBQkNHTVh4o7C2uLexpHZWSUI+PDo6OTo6Ozw9QEJGSk9TV1lZWFdWVlhbYm6KnKatsre7vsHDxMbGxsbFw8LAvbu5t7WysK6rqKWin5yYk42DdmxjXVdSTkpIRkRDQ0NERkpRXommsbW3ta+jellNRkJAPz4+Pj9AQUNFSExRVltfYGBeW1pZWl1hanqRnaSqr7O2ubu9vr+/v768u7m2tLKwrqyqp6WjoJ6bmZaSjoh/dm5nYl1ZVlNRT05OTk5PUFRbZoScpaqrqKKUcF5UTktIR0dGR0dHSEpMTlFUWFteYGBgX15eX2JmbHeJlJuhpqqtsLO0tre3t7e2tbOxr66sqqimpKKfnZuYlZOQjIiCe3VvamZiXltYVlVTU1JSU1RXW2RzkJ2jpqWimoptYFlUUVBPTk5OT1BRUlVXW15iZWdnZ2ZlZGRkZmludX+KkZebn6Klp6mrrKysq6qpp6akoqCfnZuamJaUkpCOjIqHhIF9eXVyb2xqaGZkYmFhYGBgYWJjZ2x0go2SlZSRi35yamRhX11cXFxcXF1dXmBiZGZoamtsbGxsbGxtbnBydXl9goaJjI+Rk5SWlpeXlpaVlJKSiH2Bf4B/gH+Af4B/gH+AgH+Af4B/gH+Af3+Af4B/gH+Af4B/gH+Af3+Af4B/gH+Af4B/f4B/gH+Af4B/gH+Af4CAf4B/gH+AgA==','gJOot8PN1t3j6Ozw8fHw8PDw8fHw7uzq5uPg3NfSzsnCu6+ATTosIhwYFhUWGBseICIru+Xu7uNfGA0MEBceIyMgHyEfFxAKBwYIDRUdJSgkISEjJis1TLnU4urv8vT19fX19fX19fX19fX08/Dt6eTg29TNxLuwoF5BLyEYEg4NDQ4QEhMVG1bq9/n03BsJBQcMExwiJCcsKh0RCQQCAwgQHCszLikoJyUkJStI0+fx9/n5+Pb08/Ly8/T29/j49vPt5d3X0s/Pz8zIw7ZVMCAWEA0NEBQZHBwbIbHq9PTrlBMIBwsRGB0cGhsgIBcNBgMCBQsVISkpJicsNDczMj/D4u/2+vv6+fj39vb29vb39/j39fHr49nRzcvIwbabTjYmGhIMCgkKDRASExg+6/n8998XBQIEChMdIyIjKCgcDwYCAAIIEyZBSDYtKy0vLzFAxOLw9/v7+/j29PT09PX19vb39vTv6NzLs5yitL7AvKc/JRgQDAoLDxMYHCFH5PT38toaCAQGDBUeIyAdHRwWDgcDAgMJEyQ5QDMpJiguN0u31ufy+Pz9/Pr49vX19vb39/f39vPu5trHsa66wLqXQi0gFg8LCQgJDA8TGDLn+Pz45x4GAQIHEBwmJiQmJRsPBwIAAgcTKG62YjgvLS4wOJHW6vT6/Pz7+PXz8/P09PX19vb08erfzaFRWZ+xroRELyEXEQwLCw4SFx0y3vP49ucqCwQECBAaIyQhHx4YDwgEAgMIEiRCcEs3MTM6Qle/2ur0+v39/Pr39fX19fb29vb19PHr4c+oTkpUbGlHMCEWDwoICAkLDhIbwfL8/PXMDgIAAwoVIyopKSojFQoDAAAEDSFvx79RNzQ2OT9mzeXy+v3+/Pn18vHy8/T09PX19PHq3cBCNjxWqK1hNiUaEw8MDA0PEhgp2vP59+oyDAQDBw4YISUkIyEZDwgDAgMIEyhbtqFHOTk+SI/K3+32+/39/Pn29PPz9PT19fX08u7m1q8/NjpFUEg0IxcQCwkICQoNER7X9v388kgKAQAEDBgmLSwsLCASCAIAAQcUMsXPwlU7Oj9EVb7c7Pb8/v379/Pw8PHy8vPz9PPx7OHJRjEwOk97WDckGRIODAwNDxMaRun3+vTZFwYDBQoTHiUmJSUgFQsFAgIGDyFVw8GMQz9HVp3F2+v1+/3+/Pn28/Ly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MDQ4PD88MyggHBoaHiQuOUZSWmN2kJOHdHehusvV3OHj4+Lg3t3b2tnY19fY2NnY1tLNxLimg2RdWlhXVE1FPTYxLSsqKywuMTZJutHY2tO9PyojIiMnLC8yNDc5OjgxKSMfHh8iKC84QUlQWGaBkZSUm6u8ydPZ3uDh4N/e3Nva2djX1tfX19fV0s3GvbGfe2RcWFVSTEQ8NTAsKikpKistMDlxydfc2tCfMyYiIiUqLzI1OT1CQz4zKiQgHyAlKzQ+SVJbaoqYmI98fqC3xtDX293d3dza2NfW1NPS0tLT09PSzsrDuayadWRdWllXVE5GPzk1MjAwMTI0Nz1avM3T08uuQC8pKCktMTM1ODo9Pz03LyklJCQnLDI6QklRWmqIlpmXl6Kxv8nR1tnb29rZ2NfV1NPS0dDR0dHQzsvGwLerm3pmXllXVE9IQTs2MjAvLzAxMzU9XsDP1dXNsEAvKSgqLjI1ODs/RElHPjQsKCUlKC00PEVNVmN9lpybkoWLorXCy9HV19fX1tTT0tDOzczLy8zNzcvJxL62rJ6Ga2JdW1pYVE5HQj05Nzc3ODk7P0qav8rNyr5yPzQvLzE0Nzk7PUBDRUM8NTAsKistMjc+RUxTXW2KlpmXlZuotsDIztHT1NTT0tHQz83MysrKysrKycbDvrevpJV4aGBcWldTTUdBPDk3NjY3ODo8Qlq0xs3OyLRQOjIwMTQ3Ojw/Q0hNT0k/NzEuLC4xNjxDS1JbaYWVmpeNg4ygsLzEyc3Pz8/OzszLycjGxcTExcXFxMK/urOroZR8a2RgX15cWFNNR0NAPz8/QEFDRlKTtsHFwreEST04Nzk7PT9BQ0VJTEtGPzk1MzI0NzxBR0xSWmR0iZGRjo6Xo7C5wMXJy8vLy8rJyMfFxMPCwsLCwsG/vLizrKSai3VqZWJgXlpUTklEQUA/P0BBQkRIWaS6wsXBs2tIPjo6PD9BQ0VITFFVVExEPTg2Njc7P0VLUFZeaXqLj4p/eYGVpbG5vsLExcXFxcTDwb++vLu7vLy8vLq4tLCrpJyRgXJraGdnZmNdWFJOS0lISElKS01RXZSut7q3q3pTSENCQ0VHSElLTVFUVFBKRUA+PT5AQ0dLUFRZYGhyfIB9fICNmqautbm9v8DAwMC/vry7urm4uLi4uLe2s7CtqKOclIl7cm5sa2lmYVtVUU1LSkpLS0xOT1Rjma22uLSod1VLR0ZISkxNT1FUWV1dWVJLRkNCQ0VITFBUWF1ja3N6e3ZzcneIl6Kqr7O1t7i4uLe2tbOysbCwsLCwsK+tq6ikoJuVjoV7dXNycnFva2ZhXVlXVlVVVldYWVthc5akqaqklWxbVFFRUlNUVVZYWl1fXltXUk5MS0xOUFNWWVxgZGlucnNzc3R4g4+Yn6Soq62ur6+vrq2sq6qpqampqaiopqWjoJ2ZlZCKhH15d3V1c3FuamZiX11bW1tbXF1eX2Foe5Wfo6OcjG1hW1lZWlxdXl9hY2dpaWVhXFhWVVZXWlxfYWRnam5ydHV0c3J0eH+JkJWZnJ6foKGhoJ+enZybm5qbm5qamZiWlJKPjImFgX17eXl4eHh3dnRycG5sbGtra2xtbm5vcXV8hImLioV9dXJvb253gn6Af4B/gH+Af4B/gH9/gH+Af4B/gH+AgH+Af4B/gH+Af4B/gH+AgH+Af4B/gH+Af3+Af4B/gH+Af4B/gH+Af3+Af4B/gH+A','gJOot8LM1Nvh5+vv8vLy8fDv7u7t7Ovq5+Xh3djSy8S3jEw+Ni8pIx4aFxUVFRYXFxsqw+Tu8e7gRBkNCQkLDhEUFRcZHSEiHhcRDAoKDRIcL43J1Nre4eXo6uvt7/Hz9ff5+fn59/Xy7+vo5eLf3NvZ19PNwHY8KyAZEw8MCwsMDhAUGz7f8Pb38uAsEAcEBAcLDhIUFhkdICEcFg8LCAgLER07ydvi5ufp6+3v8fLz9PX2+Pn5+fj39PDs6OTg29fRy8K3p2xKOCofFxIPDQ0NDxEUHEDd7vT18NwpEAgEBAYJCw4RFBgcIB8aFA4LCQoNFSNX0+Ho7O7w8vP09PX19vf4+fr6+fj18u7q5eDa1Mu/q2FKPzQpHxcRDAkICAkKDRQx4fP5+vbnMQ8FAgEDBgkMEBUbIywuJRoRCwgICxMjn9vn7O/x8/X29/f29fT09fb3+Pf29PDs5uHa0cKWRDcyMC4qIxwVEA0MCwwNER625/P39ezGGwsFAwQFBwoNEBQaICUkHhcQDQwNEx5A0uPr7/L19/j5+vn49/b19vb29vXz8Ozn4dnQwHM9MCgkIBsWEg4KCAgICQ0au+v3+vnx0BoJAwECAwYJDBAVHSk0NSkcEg0LDBEdRNfn7vL19/n6+vr49vTy8fLz9PTz8e7p49vQvVk4LSciHxwZFRIPDQwMDREfv+nz9vTpnBcKBQMEBQcJCw4TGiQvMioeFhEPERcnptvo7vP2+fv8/Pz6+PXz8fHx8vLx7url39fMtEoyJh4YFBANCwkJCQkLEi7g8/n69uUvDgUCAQIEBwoOEhgjM0dELx8VEA8RGjDN5e7z9vn6/Pz8+vj08e3s7O3u7+7r5+HYzLRLMycfGRQQDg0MDQ4PEx6d5PH29ezLHAsFAwMEBwoNEBMZISw0MygeFxQUGSeq3erx9fj6+/z9/Pv49fHu7Ovs7Ovq5+Lb0b5dNykeFhAMCQgHCAkLESLT7/j6+O7AFgcCAAEDBQkNEhgiNFulVjAfFhISGCi74e70+Pr7/P38+/j07+rm5OXn6Onn5N/Wx5c9LCEZEw4LCgkKDBAYM9ru9fbz5UATCAMCAgQHCg4TGSEuP0tALiEaFxkhOs/l7/X4+/z9/fz7+PXw6+fk5OTl5ePf2c+7TzIkGhINCQYFBQcKESnd8vn7+O21FQcCAAACBQkNExsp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KissLzZEi73K0NHNxa5NNy4oJSQkJSYnKiwwNDtDTlxqbGJYUExMUFyPrrzFy9DU19na29vb2tjV0s7KxsG9ure0srCtqqWflHdgUkhAOTQwLSwrKywvNUN/vMrQ0c/Itlo8MSsoJiYnKCksLjI3PUZTZoKHcV9TTUtMUmObsb3Fys7S1NbX19fW1dLPzMfDvrq2s7Kwr62rp6Odk3tlV01FPzo2NDIyMjM3PUuCtcLIyca+q1hANjAtLCssLS4wMjU5PkRNVmBkYlxWUlFSWWmZrbi/xcnN0NLT1NTU0tHOy8jEwLy5tbOwrquppaGbk4JsXlNLRD46NzQzMzM0OD9Ni7bCx8nGv65gRDkzMC4uLi8xMzU4PEJJUl9sc25jWlRRUlVfe6GvuL/Ex8rMzs/Pz87MysfDwLu3tLGurKqpp6ShnZiQgG1hV1BJREA+PDs7Oz1BSFiTsLq/v7yznFlHPjk2NDQ0NTY4Oj1AREpRWF9jY2BcWFdYXGeFnquzub7CxcfJysvLysnHxcK+u7e0sa6sqaekoZ6alY2BcmZdVU9JRUE/PT09PT9DTF2ZsLq+vruynV5LQTw6ODg4OTs8PkFFSVBXYGhta2ZgW1lZW2JwkaGrsre7vsDCxMTFxMPBv7y5tbGuq6impKKgnpyZlZCKf3NpYVtVUExJR0ZGRkdJTVZmk6ews7OvpoxfUEhEQUBAQEBBQ0RHSk1SV11iZWZkYl9eX2Fnc4uao6qvs7a5u72+vr69vLq4tbOwraqnpaKgnpuZlpKOiYF4cGljXVhUUE1LSkpKS0xQV2SIoauvsK2nmG5aUEtIRkZGRkdJSkxPUldcYmdrbGtnZGJhYmVqdIeUnaOoq66xs7S1tbW0s7Guq6imo6CenJqZl5WTkI2KhoF7dnBrZ2JfW1lXVlZWVldZXWRwiZifoqGdlYBpX1hUUlFQUVFSU1RWWFteYWVoamtraWhnaGlrcHaBi5OYnJ+ipaeoqaqqqainpaOgnpyamJaUkpCOjIqHhYJ+e3h1cm9saWZkYmBfX19fX2FjaG97ipKWl5WQhndtZ2NhX19fYGFhY2RmZ2psdoJ+gH+Af4B/gH+Af4CAf4B/gH+Af4B/gH9/gH+Af4B/gH+Af4B/f4B/gH+Af4B/gH9/gH+Af4B/gH+Af4B/gIB/gH+Af4B/gA==','gZSotsHL09rf4+Xk4dnLrEQyKSEZExAPEh1A1eLj2JkpHRobHyc5udvp8fX29O7l05c3KyclIyAcFxQTFiBBztvZxDkjHBwgKDeZz+Dr8fX18+3j0Ys3LCYjHxoVEhARGCzC3eDYqCodGRsgK0LB2ujw9ff28urbsjcpJCIeGhURDxAWJ7rc4du7Lh4ZGh4oO7jZ5/D1+Pfz7N6/OikjIB0YFBAODxUmut3j3cEvHhkZHic7utro8fb49/Ts3rs1JiAdGhURDg0PGDPS4+TanycaFxkfK0jJ4Oz0+Pn38ujVTyohHRsXEg4MDRIiuODm4s01HhgYHCQ1rdfn8ff5+fXu37MvIh0aFxIODAwQHFjd5+XXSiIZFxoiMGvS5fD2+fr38OPCMiEcGRYSDgsLDxxy3+nn2UshGBYaITBs0uXw9/r69/DitSwfGhcUEAwKCxEixeXr59Q4HhcXGyQ0rdjo8vj7+vbu21AlHBgVEQ0KCQwWOtzq6+O/KBkWGB4pQ8nh7vb6+/nz5sYuHhgVEg4KCQoRJ9Pp7enVNRwVFhskNrfb6/T5+/r269M1HhcUEQ4KCAkPIc3p7+vcQR0WFRoiMqfY6fP5/Pv37dc3HRYTEA0JCAkPJNTr8OzcPRwVFRkiNLLa6vT6/Pv27NEuGhQRDgsIBwkSMd/v8evVLxkUFRsmPcTg7vb7/Pr057gjFhIPDAkHBwwawury8ea3IRUTFx8tY9Tn8vn8/Pnv2TIZEg8MCQcGCRM85fL07dctFxMUGiY/yeLv9/z9+vTkUx0SDgwJBwYIEC3g8fXw4DwaExMYIjfA3+32+/379uinHhINCwgGBQcPKuHy9vLjRRoSEhchNb3e7fb7/fz255YcEQwJBwUFBxE35vT38uE6GBISGCI4xuLv+Pz9+/TkQRgOCggGBAUJFr3t9vfw2SoVERMZJUbR5/P5/f368dgoEwwIBgQEBg0m4PP49uq8HhMRFB0tsN3t9vv9/PbplBoOCQYEAwQJGMnv+Pjx3S4WERIYI0PS6PP6/f358NMjEAkGAwIDBxJe6/f59eZSGxIRFR4zxuTx+f39+/PeLBIKBQMCAgYQQOr3+vbqth4TERQcLbzi8Pj8/fv04TETCQUCAQIFEUnr9/r2670fExEUGyu74vH5/P37898uEggEAQABBhS+7/n69uinHhMRFBwuxeXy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Oj5EUIq4ydPZ3N3a1cqyUDoxKyckIiIlLUCvytLTzsKgTD87PD9FUo23yNLY29vZ08mxUTsyLCglIyMmLkCsydHSzcGhTkA8PUBGUoi1xtDW2trY0siyVT40LionJSQnLj+kxs/RzMGlUUI+PkFHUnqyw87U2NnX0si1XEE2MCwoJiYoLj2Qw83PzMKrV0U/P0JHUW2swMvS1tjW0sm4a0U5Mi4qKCcoLjpkvcrOy8OwYUhBQENHUGSlu8jP1NbV0sq8kUo8NTAsKigpLjhTtsfMy8S1d01EQkNHTl2atsPM0tTU0cu/pFNBODMvLCoqLTVIqMLKysa6mlRHQ0RHTViErr7Iz9LT0czCr2FGPDYyLiwrLTNBebvGyca9qWBLRkVHTFVqo7jEy9DR0M3Ft45PQTo1MS4tLjI8VK/Bx8bAsoJSSUZIS1Jfkq+9x8zP0M3HvaddSD85NTEvLzE4Ro65w8bCuKJfTklIS1BZb6K1wcjMzs3JwbOKUkU+OTUyMTE1PlWqvcPDva+GVkxKS09VYYuqucLIy8zKxbuoZk1EPjk2MzM0OkZrsb7Cv7elaVNNTE5SWWmYrrrDyMrKx8C1nV1MRD46NzU1Nz5MjLS9v7yym2JTTk5QVV5xna+6wsbIx8S9sJNbTEVAPDk3NzpBUZWzu725rpRgU1BQU1hhdp2uucDExsXBuq2OXE5HQz88Ojo9RFOSsLm6tqySYlVSUlVaYnabrLa9wsPCv7iskmBSS0ZCPz08P0VSfqu1t7SrlmdZVFRWW2JxlKeyur7AwL24rZlpV09KRkNAP0BFT2ehsLSzrJxyXldWWFthbImfrLS6vb68t6+hfV9VT0tHRENDRUxZiaevsa2ji2dcWVlcYGh2k6OttLi7ureyqJZuXlZRTUpHRkZKUmKTp62tp5t7ZV1bXF9kbH6Voqyytre2s62jj21fWVRRTUtKSk5WZpKjqaijlnhmYF5fYmdvf5OfqK6ys7OvqaCPcWRdWVVST05OUVhliJ2kpKCVfWpjYWJlaXB7jZqjqa2vr6ynn5J5amNeW1hVU1NUWWJ1k52gnZaHcmllZWdqb3eEkZqhpqmqqKWflod0amViX1xaWFhbYGp/kpmalo5+cWtpamxvdHuGkJidoaOkop6Yj4J1bmpnZWJgX2BiZ3B/jJKTj4h9dXFvcHJ0eHyDiY+TlpiXlpOOiIF6d3RzcXBubm13gn6Af4B/gH+Af4B/gIB/gH+Af4B/gH+Af3+Af4B/gH+Af4B/gH+AgH+Af4B/gH+Af4CAf4B/gH+Af4B/gH+Af3+Af4B/gH+A','gZeru8fT3OLl5uTg2tHColJGPCwcEQsLEirZ6urVJQ8JChAeY93q7uzl2c/W4+zx8e7n2aguIR0bGBMPDxQp0+fmyB4NCQsTJKXb5+vq5dzY3+nw8vHs49WiMCIeGxcRDQ0TK9rq6MIZCwcKEye94Oru7Obc2OHr8vPx6+HNSyogHRgSDQsNGq7n7eExEAcHDBk/2Oju7uri2tzm7/Pz8OnasDAhHBgTDgsMFDXg7eiuFQgGCRMt0Obt7+zl3dzk7vP08uveujQkHRgSDQsLEizc7OrHGAkFCBIr0Obu7+3n393k7fL08uzgvjAhGxcSDAkLFD3k7uhtEgcFCRQ01+nv8O3k29zm7/T18enZcCsfGRQPCgkNG8Tq7uAoDAUGDB2w4u3x7+ri3eLq8fTz7uTKNyIbFxELCAkSO+bw66ARBgQJFTvb6/Hx7ube3ebu8/Tx6dVGJBsWEQwICRAu4/DtxhQGBAcTM9nr8fLu597c5e7z9PHo11ImGxUPCgcJETvm8eywEQUECBQ83ezy8u7l29zm7/T18efROSEZEw4JCAsXuevx5jMNBAQKG7fl7/Lx6+Pd4Onw9PPu4r8sHRYQCwgIDSXf8fDWFwYDBhEw2uzy8+/o3trk7fP08efRPSIZEgwIBwsb0e/y5CUKAwQMItDp8fPx6uDa4Ovy9PLr2k0jGRMNCAYJFsfu8+gtCgMECx/M6fH08uzi2t7p8fTz7NtRJBkSDAcGChnQ7/PnJwkDBAwj1Ovy9PHr4Nfe6vL18unUPCEYEQoGBgsg3vLz3hsHAgUQMd7u8/Tw6N7b4uzy8/HnzS8cFA0IBQcRTOz175kOAwIIGb/o8fTz7ePY2ubw9PPs3FEjGBEKBgULIeHz9N8ZBgIFEDfh7/T08Ojc2OHs8vTw5L0oGRIMBwUIFtLy9uklCAIDDSnb7fT18urf1t3q8fTx58suGxMMBwQHFc7y9usrCAIDDCXZ7fT18ure1Nzp8fTx6MwtGhIMBgQHFtPz9+omBwEDDSvd7vT18urd0tzq8vTw5cEqGhIKBQQIHOH19uQaBQEEED3k8fX18efY0t/r8vPv4Z4iFg4IBAUMM+z49MsOAgEHGsvr8/b07uLS1OPv8/Lq1DQcEgsFBAcX2fT36iIGAQMONOLx9fbx6NnQ2+rx8+/hlSIWDgcEBA1R8PnznQsBAQkh2O719vPs3tDW5e/z8ejJKBcPCQQECijr+fbXDwIBBxrO7PT29e/i0M7g7vPy6tAsGRAJBAMIIun5990SAgAGF8fr9Pb17+PRzN7s8/Lr0y8ZEAkEAwkk6/n32xACAAYZz+z09/Xu4czK3+3z8unMKhgPCAMDCzrx+vXBCwEBCSHb7/X39Ozcxczi7/Px5bwkFQwGAwQQyvX68TEHAAIMMePx9vby6dfD0eXw8+/iXR4SCwUDBhXc9/rsIAUAAxBR5/L29vHn08HV6PHz7t1BHRIKBQMHGuP4+egaBAAEE6To8/b18OXQwdfp8fLs2TkcEgoFAwgc5fj45RcEAQUUr+jy9vXw5NDC1+nx8uzZORwSCgUECB3l+PjkGAQBBRSs6PL29fDk0MHX6PHy7No9HRMLBQQIHOP3+OYaBQEFE4Hn8vX18OXSwdXn8PLs3EUfFAwGBAcY3/b46R8GAQQRR+Tx9fXx59TC0uXv8e3fXSEVDQcEBxXV9PjtKggCBA8z4e/09fLp2MLM4u3x7uK0JRcOBwQGEcHy+fFGCgIDDCfb7vT18+vcxMfe6/Dv5sgsGRAJBQUNQe749MkPAwIJHtDr8/Xz7eDJwNjo7/Do0zUcEgoFBQso6ff23RUFAgcXuOfx9fTv5NDA0+Xu8OvbSyAUDAcFCBre9ffpIgcCBRE/4u/09PHo18DL4Ovv7OG2JxgOCAUHE8jy+O9CCwMEDSfZ7fP18uvdxMDZ6O7u5s0xGxEJBQYOPe349NARBAMJHMnp8vXz7uLLudHk7e7p2EQgFAsGBQoi5Pb25BwHAwcUU+Tw9PTw5tS8yd7q7uvfsCcYDggFCBbS8/ftNgsDBQ4q2uzz9PLr3MO81ubt7OXOMxwRCQYGD0ft9/POEgUEChzH6PH08+7izLPL4Ovt6NpUIxUMBwULIuT29uUfCAQHFEXi7/P08OjWtr3Z5+zr4b8sGg8IBQgVzfL37kkNBAUOJtXq8vTy7N7CrM7i6+zm0z8gEwsGBg4z6vb02RcHBAkZqeTv8/Pv5dCsv9rn7OndrSgYDggGCRra8/brLwsFBhAu2evy9PHq272nzuLq6+TPOR8TCwcHEEfs9vLRFAcFCxy65e/z8+7kzaC82ufr6NypKRgOCAYKHdzz9uktDAUHES/Z6/Hz8erbu6PM4Onq49A9IRQLBwgQPuv18tUXCAYLGqbi7vLy7uXQpbXW5Oro3bkuGxAKBwoZ0fH17EQPBgcQJ9Do8PLx697DmsTc5+nl1VUmGA4JCA0m4vPz4iMLBgkVOdrq8PLv6Ni4p83g6OjhzT4iFQ0ICRE/6fTx1RoKBwwaZd/s8fHu5NKvstLi6OfewzUfFAwJChWp7PTuxRYJCA4fteLs8PDs4s2ouNXj6ObbujEeEwwJCxi/7PPssxQJCQ8hvOLs8PDr4cyqu9bj5+XbuTIfFA0KDBi+7PLrtxUKCQ8gtuHr7+/r4M2vvNXi5+XbvTUhFQ4KDBaJ6fHsyRkLCQ8dc93p7u/r4tC1utLg5uXdxj0kGBALDBM24vDu2SIOCg0ZO9bm7e7s5Na+ts3d5OXgz1QqHBMNDBAi0+zv5DwTCwwUKMTh6u3s59zItsbY4uXi17U1IxgRDQ4XSOPu69AgDwsPHEPW5evs6uLUv7zP3eTk3s5WLR8VDw0RIMfo7uVpGA0NEySs3Ofr6+fdzbvE1eDk4trDQikdFRAPFCjT6ezfOhUNDhYqv97n6url2sq9yNfg4+HXvT0oHRUQEBUs1enq3TUVDg8XLMDd5uro49nJv8nY4OPg1rw+KR4WEREWKc/n6t4+GA8QFym22+Xo6OPay8DI1t/i4NjCRiwhGRMRFSO+4+nhmx0REBUjYtXi5+fk3M/CxdLd4eDayl4yJRwWEhQdRtvn5c0oFRATHTjJ3eXn5d/UxsLO2d/h3dKzPishGRQTGCnH4ubcTxwSEhgni9Xh5eXi2s3Dx9Pc4N/YyGI0Jx4YFBUdPNXk5NEwGBIUHTK/2eLl497VycPL1t3f3dS+STAlHRgVFyJi2uTgwicXExYhPcjb4uTi3NLGw83X3d7a0LRCLyUdGBYZJq3c5N2wJBYUGCRGy9vi4+Ha0MTEztfd3dnOrUAvJR0YFxsptdzj26QkFxUZJkrL2+Hi4NnPxMPN19zc2M2sQTAmHhkYGymw2+LbqiUYFholRsjZ4OHf2c/EwszV29zYzbJGMiggGxgbJ4TX4Ny8KhoXGiQ9wdbe4N/a0MXBydPZ29jPulE2KyIcGRskRtHf3co0HhgZITOv0dzf39vSx8DFz9fa2NLDcz0vJh8bGyA0w9ve01AkGhkeLFfJ2N7f3NXLwcLL09jY1MmuSTUqIh0bHip01N3ZvS8eGRwlOrjS297d2NDFv8XO1djWz79qPjAnIBwdIzjE2tzQTCUcGyAtV8fW3N3b1MrAv8jR1tbSyLBOOC0lHx0fKlvQ29jBNCEcHSU3q87Y3NzY0MW9wcrS1dTPwppFNSsjHx4jM7bV29OcLB8cICpEvNHZ29rVzMG8wszS1NLLu2hAMikiHx8nP8XY2cxLKB8eIzBXxNPZ29jSyL67w8zR08/Hs1g9MSgiHyErUczY18Q9JR8gJjaGx9TZ2tfQxbu7xMzQ0c3DrFI8MCciICMvg8/Y1Ls3JSAhKTujydTY2dXNw7m6w8vPz8vApk87MCciISUzp9DX0rE0JSEjKz6rytTY19TMwbi6w8rOzsm+o087MCgjIic3rtDW0Ko0JiIkLUGtydPX1tLKwLe4wcnMzMi9olA8MSkkIyg4r8/Vzqk1JyMmLkGqyNLW1tLKv7W2v8fLy8e9pFM+MiolJCk4qc3Uzq44KSUnLkCixdDU1dHKv7W0vcXJysa9qVpCNSwnJik2k8rSzrY+KyYnLj2Fwc3T1NHKwLWyucLHyMa+rmZHOS8pJykzWsTQz75KMCgoLTlaucrQ0tHLwrextb7Ex8XAs41PPjMsKCkwRrjMz8VwNispLDVKqsTN0dDMxLqxsbnAxMXBuKRcRTkwKyouO5HFzsqzRDArKzI/arrIzs/Nx76zrrS8wcPCvLCJUUA2LywsM0m0yczCfjsvLC83SqK/yc3NysO5r661vcHCv7eoaUw+NS8tLzlavMnJu1Y4Ly4yPFOswcnMy8e/ta2vtrzAwLy0oWNLPjYxLzI9Z7zHxrVRODEwNT9YrMDHysnEvbOsrrW7vr66sp9kTUE4MzE0PmK5xcS1VzszMjZAVae8xcjHw7yyq6yzuby8ubKibVJFPDYzNT1Ur8HDuXFCNzQ2Pk6UtsHFxsK8tKyqsLa6u7mzqIlbS0E6NjY6SJC5wb2nTz03NzxHYKm6wcPCvbauqauxtrm4ta2eblZJQTs4OUBSpLq+to9KPDk6QE1zrLq/wb+5sqqoq7G1t7ayqZdpVUpCPTs8Q1ekuLuzhEs/Oz1DUHWqt72+vLewqaaqr7O1tK+nl2xZTkZBPj9EVJmzuLKWUkM+P0RPZ6Kyubu6ta+opaessLKyr6icemBUTEVCQURObKizs6VjS0JBREtai6mzt7i1sKmkpKisr7CuqqGRbV1UTEdERUpWh6mxrZlcS0VESFFilKixtLSxq6Whoqerra2rpp2LbF9WT0tISE1ZhKatqpZfTkhIS1Rjj6StsLCtqKKfoKSoqqqoo5uNcWNbVE9MTE9YcJ2op5trVU1LTlRgfJumq6yrpqGcnJ+jpqemopyRfGtiW1ZSUFFWY4mfpKCKYlVQUFRcaoucpKiopaCbmZqdoaOjoZyWindrZF5ZVlVXXGqLnJ+ZgGNZVVVZYW+KmaCjop+bl5WWmp2enpyYkYd4bmhjX1xbXGFrhZaalYNpX1tbXmVwhJKZnJyalpKQkZSXmJiWk46HfHRva2dkY2NmbXuLkZCHdWtmZWdscnyGjZCSiH2Bf4B/gH+Af4B/gH+AgH+Af4B/gH+Af4CAf4B/gH+Af4B/gH+Af3+Af4B/gH+Af4B/f4B/gH+Af4B/gH+Af4CAf4B/gH+AgA==','gZSotsDJ0Nbb4OPl5OHb0LtMMCMZEg4LCw4WKsDe5eXg1sR/R0A/QEhtwdbj6/Dy8u7n2ZYoGRALBwUGCRIo0Ofu7+vi0qI7MCwsLzum1OTu8/X18uvdlyQVDAcEAwQJEzLb7PHx7OPSkzcsKCcrN6/Z6PH19/by6tdBHRAJBQMCBAoZoeXw8/Hr4MpPMikmJyxBx+Dt8/f39fDkxSkVDAYDAQIGDyjY7fLz7+fZtjwtJyYoMpzY6PH2+Pfz69g9Gw4HAwEBBAsbxOny9PHr38lNMSglJi1Jz+Tv9fj39O7ffh8QCAQBAQMIFo3m8fTy7ePQbjUqJSUrQMri7vT3+PXv4rAhEQkEAQECCBVg5fH08+3k0po3KyYlKj/K4+719/j17uGeIBAIAwEBAwkYsOfy9PLt49GHNiomJStHz+Xw9fj39O3dShwOBwIAAQMLHtDr8/Tx69/LWDMpJSYuY9fo8vb49/Lp0i8VCwUBAAEFEDHg7/T07+favkMvJyUoN8Hg7fT39/Xv4aAfDwcDAAADChvJ6vP08uzh0I03KiYmLV3W6PL2+Pby6M8rFAoEAQABBxNG5PH08+7m2LpCLiclKj/M5O/19/fz69g5GAwFAQABBQ8v3+/09PDo3MVOMSglKDjE4e709/f07NxFGg0GAgABBQ4q3O709PDp3chXMyklKDfB4O309/f07NxGGg0FAgABBQ8s3e/08/Do3claNCkmKDjE4e709/bz69k7GAwFAQABBhE44vD08+/n28VQMigmKkHN5O/19/bx6NEtFAoEAQACCBer5/H08u3k1rxELycmLVzW6PH29/Xv47giEAcCAAEEDCLV7PPz8Orgz6E6LCcoNr3f7fP29vPr2ToYDAUBAAIHE0nk8PPy7ubZw04yKScsTtPn8PX29O/juyIQBwMAAQQNJNft8/Pw6d/PoTosJyg4w+Ht9Pb18ejTMBUKBAEAAwkZvujx8/Hs49a7RS8nJzCi2+ry9fbz7NtEGg0FAgACBxNH5PDz8u3l2cRSMiknLVbV6PH19vPt4JIeDwYCAQEGETTg7/Py7ufcymk1KSYrRtHm8PT29O7hryAQBwMBAQUQL97u8vLu59zLezcqJitEz+Xv9PXz7uGzIRAHAwECBhAw3u7y8u7n3Mt8NysnK0bQ5e/09fPt4KIgEAcDAQIHEjrh7/Lx7OXZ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2NLEp15XX3SKhmFGNiwoKzqpys3BXjkxMjhDX7TI09jY08iybFhdbYSHa088MCoqNGDDzMahQDQyNj9RpMHO1dfUy7uTXFtnfIh4WkM1LSswRbbJybdPOTQ1PElxt8jR1dTPwqpnW2Fxg4JoTjwyLC45ecLJwZJBNjU6Q1Wkv8zS1NHIuJJfXmh4gnZcRjgwLjNGssbGtVQ8Nzg/SmuyxM7S0s3BrHFfYm57f21UQTYwMDlevMbAokg7ODxEUpS4x87Rz8i6n2dgZnJ8emVOPzUxM0GZv8S6ckQ7Oz9IW6O8yM7PzMOzkmVianV8dV9LPTUzN0mqwMGzXUI8PUNNZam9yM3Nyb+thmVlbXd7cl1KPTY0OlCvv76sV0I+P0VQbau9x8vLxrypf2Znb3d6cVxKPjc3PVavvruoVkQ/QUhTcaq8xcnJxLmnfmhpcHh6cV5MQDk4P1etvLqmWEZBQ0lUb6i5w8fHwring2pqcXd6dGFPQzw6QFSoubioXklERUpUaaK2wMXFwbiojG1rcXd6d2dURz88QFCctbesa05GRktTY5iwvMLDwLmrlHNtcXZ6em5cTUM/QEt3r7avj1VKSEtSXYKntr7Bv7qvnX9wcXZ6fHZmVUlCQUdborKxomRQS0xQWGmZrbi9vrqypZB2cnV5fHxyYFJIREVPdKmxq5BbUE1PVV94oK+4u7q1rJyGdXR4e318b19RSUZJV46qraV8WlFQU1lkhKGutri2saaXgnd3en1/fXBfU0xJTVySqKqhd1xUU1ZcZoWfrLK0s62jlIN5eXt+gH9zY1dPTVBdi6Onn35gWFdZXmd9mqeusK+qoZSFe3p8foGBeWpdVFFSXHido5+MaF1aXF9mdJCfqKurp6CViX58fX6Bgn9zZlxWVVpqj52elHdmYF9hZm6BlZ+lpqSfl42DfX1+gIGCfXJnX1tcY3WRmJaKdGlmZmhtdYSRmJycmpWNhoF+fn+AgYB+d3BqaWl2gn6Af4B/gH+Af4B/gH9/gH+Af4B/gH+Af3+Af4B/gH+Af4B/gH+Af3+Af4B/gH+Af4CAf4B/gH+Af4B/gH+Af4CAf4B/gH+A'],bad:[8000,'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SEZDQkA+PTs6ODc1NDMxMC8uLCsqKSgoJyYmJiYmJycnKCkpKiorLC0uLzAyMzQ2Nzk7PT9CRUpRW3CaqrO6v8PGyczOz9HS09TV1dbW1tbW1tbV1dXU1NTU1NTU09PT0tLR0M/OzczLycfFw8C8t7KqoJFzY1tVUU5MSkhGRUNCQD89PDs5ODc1NDMyMTAvLi0sLCsrKysrLCwsLS0uLi8vMDAxMjM0NTY3ODk6Oz0+QURHTFJcbpSlrrW6vsHEx8nKzM3Oz9DQ0dHR0tLR0dHR0dHR0dHR0dHR0NDPz87NzMvKycfGxMG/u7izraeekXpqYlxYVVJQT01LSklHRkVDQkE/Pj07Ojk4NzY1NDMyMjExMTExMjIyMjMzMzM0NDQ1NTY3Nzg4OTo6Ozw+P0FER0tQVmBxkqGrsba6vcDCxMXHyMnKy8vMzMzMzMzMzc3Nzc3Nzc3NzczMy8rKycjHxsXDwsC+u7i1sKymn5aJdmtkYFxZV1VTUlBPTkxLSklHRkVDQkFAPz08Ozo5OTg4Nzc3Nzc3Nzg4ODg4ODk5OTo6Ozs8PD09Pj8/QEFDRUdKTVFWXWd7lKCorbK1uLu9v8DBw8TExcbGxsbHx8fHx8fHx8fHx8fHx8bGxcTEw8LBwL+9vLq4trOwrKeinJSKe3BqZWFfXFpZV1ZUU1JRUE5NTEtJSEdGRURCQUBAPz4+PT09PT09PT09Pj4+Pj4/Pz9AQEFBQkJDQ0RFRUZHSUtNT1JWWmFpd4yYoKaqrrG0tri5u7y9vr6/v8DAwMDAwMDAwMDAwMDAwMDAv7++vr28u7q5uLe1tLKvrammop2YkYh9dG5qZ2RiYF9dXFtZWFdWVVRTUlBPTk1MS0pJSEdGRkVFRERERERERERERUVFRUVFRkZGR0dISElJSUpKS0xNTlBSVFZZXWFnb3yMlZyhpKirra+xsrO0tba3t7i4uLi5ubm5ubm5ubm5ubm5uLi3t7a1tbSzsrGvrqyqqKWinpuWkYyFfHZybmxpaGZlY2JhYF9eXVxbWllYV1ZVVFNSUVBPT05OTU1NTExMTE1NTU1NTU1NTU1OTk5PT09QUFBRUVFSU1RVV1haXF9iZmtxeYWNk5icn6Kkpqipqqusra6ur6+vr7CwsLCwsLCwsLCwsLCvr66uraysq6qpqKalo6GfnJmWk4+LhoF8eHVycG5tbGtqaWhnZmVlZGNiYWBfX15dXFtaWVlYV1dXVlZWVlZWVlZWVlZWVlZXV1dXWFhYWFlZWVpaWltcXV5fYGJkZmhrbnJ3fYSKjpGUl5mbnJ6foKGioqOjo6SkpKSkpKSkpKSkpKSkpKSjo6KhoaCfnp2cm5qYl5WTkY6MiYaCf3x6eHZ1dHNycXBwb25ubW1sa2tqamloaGdmZmVlZGNjYmJiYmJiYmJiYmJiYmJiYmJjY2NjZGRkZGVlZWZmZmdnaGlqa2xtb3BydHZ4e36Bg4aIiouNjo+QkJGSkpKTk5OTk5OTk5OSkpKSkpKRkZCRh36Bf4B/gH+Af4B/gH+Af3+Af4B/gH+Af4CAf4B/gH+Af4B/gH+Af4CAf4B/gH+Af4B/f4B/gH+Af4B/gH+Af4B/f4B/gH+AgA==','icbc3MS83+zs0CEo2OviIAgDBAgRGiNI2u309/by4qwyrujw5jQOBwsSFAwGCBzo+vz26Nfc5ubh29jQXCMRDA0MCAQFEuH6/fru4ODn6eXY2eLfRxMJBwkJCAUGF+b6/fv07uzp3cnL4e7stw8EAgQHCQkMFVTv+fv8+fTw7N5YJB4nxOHZKw0DAQIFCxql5vX7/vz37NnJ1NvUTiAXGCIkGxEKBwgOGSqD3O33/P379OFFKiksKyYkKEBbLBUKBAQHEia94ez1+vz79unEQlm/x7tHMTleQR8QCAUEBgsVIz/K4e31+vz7+PPo29TQx1gtHhgZIDMxHREJBAMFCQ8XJFHZ7fj9///89+3g1cu+US8mJC2Z0s5FGw0GAwMEBQcJDRY65/b6/Pv38/Du7uzm2sWnwdvm5+LOMBgSEA8NCgcGBQcMGCxbwM7U197n7fLz8vDt6ujq7vDu6uPUXiwlJSQhGxQPDAsLDhMWFRQSEBATHTjM4Ojr7vD09/r7+vjz693Ir6Kxp1A3KiMhJzdPPCUXDggEAwQGBwkLDhMdQ+Dw9vn5+PXy8PDx8fDt6OHZ0dHa4+fm4NOeKhoSDw0MDAoIBwYGBwkPGi6Yy9bc3t/h5uzw8vLy8O7r6ejq7e7t6ePZvzknISAgHxsXEw8NCwsNERQWFxcXFhYZIjzK3+js7/Dx8fP19/f39PDq3sNCMjE1Ozs0KyQfGxgXGRwdGhURDgwKCAgKDRMdMbXW4unt8fP2+fr7+/n38+7l1bBGPDs6ODIrJSAcGRcYGh0dGhYSDwwKCAgKDRMbKU7I2uPp7fH09/n6+fj28u3k18GRVlJSTUM6MiwnJCMlKi8uJx8ZFBANCgkJCgwQFRwnOq7Q3eTp7fH09/j5+Pf18u7n3c61ZE5JRkE6My0oJCEeHBweICEfGxcTEA4LCgkJCw4TGiU4rtDd5Ont8PP2+Pr6+fj29O/p4NK+nV9WUUtDOzQuKiYkIyQoLjAtJh8ZFREOCwkICAkLDRAUGiErPq/P2+Lo7PD09vj4+Pf29fLv6uPb0ci/t66gcVNGPTcyLywqKiwxODw6MSkiHRgUEA0LCgoKCwwOERMWGyAoNmHF1+Lq8PP29/f39/b18u/r6OTh39za19PNxLigX0xDP0BJcrjHzc3Iu4RCMSYdFxIPDAsKCgoKCgoLCwwNDhATFhwkNrbX4+ru8PLz8/Tz8vHv7uzr6+rp6Obk4t7a1tHLxb67v8fP1djZ2dbTzcOpRjEmHxsYFhUUExIREA8ODQ0NDQ0ODxEUGB4nM0mow8/X3N/h4uPj5OXn6err7O3t7Ozr6ejm5OLf3dzb3N7g4eLh4N7b2NTNv4U/MSklIiAeHRwaGBcVExIQDw4ODQ0NDg8SFBgbHiElKjA4QUxagKq8ydLZ3uPm6Orr7Ozs7Ozr6uno5+fm5+fo6Ojn5ePh39zY08u8gUU4Mi4sKikoJiUjIR8dGxkXFhQTEhIREhIUFhcZGx0eICIlKCstMDM2PUuRvMvU2t/i5efo6erq6urq6uno6Ojo6Onp6eno5+Xj4d7b1s7Cp1I/NzMxLy4sKyooJiQiHx0bGhgXFRQTExITExQWFxkaGxwdHiAiJCYoKiwuMjlGcbjI0djc4OLk5ufo6Onp6ejo5+fm5ubn5+fn5+bl5OLg3tzZ1M7FtHlMQDo2NDIxMC8tKyooJiQiIB4dGxoZGBcXFxcYGRobHBwdHR4eHyEiIyQkJSYoKy82QVquwszT2Nzf4ePk5ubn5+jo6Ojn5+fo6Ojp6enp6Ofm5OPh39zZ1M7FuJpYSEE9Ojg3NTQzMTAuLCspJyUjIiAfHh0cGxwcHB0eHh4eHh4eHh4eHh4eHh0dHh4fISMmKjA3QlelvMfO09ba3N7g4eLj5OTl5ebn5+jp6erq6uno6Ofm5OPh39zY1M7HvrGbZ1VNSUVDQT8+PDs5NzU0MjAuLSspKCYlJCQkJSUlJiYlJCMjIiEgHx4dHBsaGhkZGRkZGhwdHyEkKCwxOEJUmbXByc/T1tnb3d/g4ePk5efo6enq6urq6uno6Ofm5OPh3tvX087Jw7y0qpx/ZltVUU1KSEZDQT8+PDo5NzU0MjEwLy8vLzAxMTEwLy4sKiknJiUjIiAfHRwbGhoZGRoaGxwdHiAiJCcqLjM5Qk90rLvEys/S1dja3N7g4uPl5ufo6Onp6ejo6Ofm5eTj4d/c2dbSzsrFwLqzrKKUd2ZdV1NPTElHRUNBQD48Ozk4NjU1NTU1NjY3Nzc2NDMxLy4sKykoJiUjIiAfHh0dHBwcHR0eHyAhIyUnKSwwNDlASluUr7vCyMzP0tXX2dvd3+Hi4+Tl5eXm5eXl5eTj4+Hg393a2NXSzsvHwr65s62lm4pxZV1YVFFOS0lHRkRCQT8+PDs6OTk5OTk6Ozs7Ozo4NzUzMjAvLSwqKScmJCMiISAfHx8fHx8gISIjJCUnKSsuMTQ4PkVPYZatuL/EyMzP0dTW2Nrc3d/g4eHi4uLi4uLh4eDg397c29nW1NHPzMjFwr66trGrpZ2SgW9mX1pXVFFPTUtKSEZFREJBQEBAQEBBQkNDRENCQT89PDo4NjQzMS8tKyooJyUkIyIiISEhISIiIyMkJSYoKSstLzE0ODxBR1BgjaayusDEyMzP0dTW2Nrb3N3e3t/f39/f397e3dzb2tnX1dPRz8zKx8TCv7y4tbGtqKOclIh3bGVgXFlWVFJQT01MSklJSEhJSktMTk9QUFBPTUtIRkNBPz07ODY0MjAuLCopKCcmJiUlJSUlJSUmJycoKSorLS4wMjU3Oz5DSVFdeJ6stbvBxcnMz9HT1dfY2dra29vb29vb29va2djX1tXT0c/Ny8nHxcLAvbu4tbGuqqahnJWLfHFqZWFeW1lXVVNSUVBPT09PUFJUVVdZWllYV1RST01KR0VDQD47OTc1MzEvLi0sKyoqKSkpKSkqKiorLCwtLjAxMjQ2ODs+QUVKUVpqkKOttbq/w8bJzM7Q0tPU1dXW1tfX19fX1tbV1dTT0dDOzcvJx8XDwb68ube0sa6rp6SfmpSNgnZvamZiYF5cWlhXVVRUU1NUVVZXWVtdXl5eXVtZVlRRT0xKSEVDQD48Ojg2NDMyMTAvLy4uLi4uLi8vLzAxMjIzNTY3OTs9P0JFSU5UW2eCmqWts7i8wMPGyMrMzc7P0NDR0dLS0tLS0dHQz87NzMvJyMbEwsC+vLq4trOxrquopaKempWPiH92cGxpZmRiYF5dW1pZWVlZWltdX2FjZGZmZWRiYF1aWFVTUE5MSUdEQkA+PDs5ODc2NTU0NDMzMzM0NDQ1NTY3Nzg5Ozw9P0FDRUhLT1RZYWyFmKKqr7S4u77Bw8XGx8jJysvLy8zMzMzMy8vKycjHxsXDwsC+vbu5t7Wzsa+tq6imo6CdmZaRjIZ/eHNwbWpoZmRjYmFgX19gYWJjZWhqbG1ubm1raWZkYV9cWVdUUk9NSkhGREJBPz49PDs7Ojo6OTk5OTo6Ojs7PD0+PkBBQkNFR0lLTlFUWF5lb4OUnqWqr7O2uLu9vsDBwsPDxMTFxcXFxcXExMPCwcC/vry7ubi2tbOxsK6sqqimo6GenJmWk4+LhoF7d3Rxb21raWhnZmVlZWVmZ2lqbG5wcnJzcnFvbWpoZWNhXlxZV1RSUE5MSkhHRkRDQ0JBQUFAQEBAQEFBQUJCQ0RFRUZISUpMTk9SVFdaXmJocX6Ol56jp6uusbO1t7i5uru8vL29vb29vb29vLy7urm4t7W0srGvrqyrqaelpKKgnpuZl5SSj4yJhYF9end1c3Fwbm1sa2pqampqa2xtb3Byc3R1dXRzcnBubGpoZmRiYF1bWVdVU1JQT05NTEtKSklJSUlJSUlJSUlKSktMTE1OT1BSU1VWWFpdX2JmanB3goyTmJ2hpKepq62ur7CxsrKzs7S0tLS0tLOzsrGwr66trKupqKalo6Kgn52bmpiWlJKQjoyKh4WCf317eXd2dXNycnFwcG9vb29wcXJzdHV2d3d3d3Z1dHNycG9ta2poZmRiYV9dXFpZWFdWVVVUVFNTU1NTU1NTU1RUVVVWVldYWVpbXF5fYWNlZ2lsb3N4foWLj5OWmZyeoKGio6Slpqanp6ioqKiop6empqWko6KhoJ+enJuamZeWlJOSkI+NjIqJh4aEgoF/fnx7enl4eHd2dnV1dXR0dHR1dXZ2d3h4eXl5eXl4eHd2dnV0c3Jxb25ta2ppaGdmZWRjYmJiYWFhYWBgYGFhYWFiYmJjY2RlZWZnaGlqa2xtb3Byc3V3eXx/goWHiYuNjpCRkpKTlJSUlZWVlZWUlJSTkpKRkYd+gX+Af4B/gH+Af4B/gH9/gH+Af4B/gH+AgH+Af4B/gH+Af4B/gH+Af3+Af4B/gH+Af4B/f4B/gH+Af4B/gH+Af4CAf4B/gIA=','icXc3tHG4fH06EofOOjz6TEOCgwUFwsDAQQV4fTy6uLr9fr6760pSdzu7tkmEQsMEhEJAwEDDr7y+ffy6uz2+fnw3kEsyeXq3zUPBQMEBAUGBwwYUej1+vz8+fTv5+Hg5ezu5GUaDgoLDQsFAQABCCTm9fn59/Pw8fPy7urh0Zk/VbKjVisWCwYEAwMFCxhL4O/19/f29PHv7ezo3r4tHhwpotXRQhoLBQICBAgNFi/M5vH4+/r5+PTw7Orl3sc+KiMpRb+7Ph8QBwMBAQIDBgsWNuL0+/39/Pr28u/v7uzk2cyoQjM8baZLLSAWDggFAwMEBAYIDRYq0u33+/z8+/j07uro5+Te2M7IwbrDz9LKSCgcEg0KCQkKCQkICAkMEiGr3ejv8vT09PT19vXz7+rk3tve5Ojo5d/QXCsfGhgVEQ4KCAYFBQYIDBASFBYZHSAmOcTh7PL19vf4+Pj4+Pn5+PXx6+LSZTMrLC8xMCslIBwYFRQUFBQSDwwKCAcGBwgMERgiM3PL3OXs8fb5+vr5+Pbz7+rm4+Lg3tnRxa5bSEhguMnLwGs1JBkSDQsKCQkICAcGBgcICQwRGzDD3ebs8PP09fT09fX29vb18/Dt6eTg29rd4ePj4NvUyaI4Jh0ZFxUUEg8MCggHBgYGBwkNERYbICczRpy/0Nzk6+/y8/T08/Py8O/u7u/v7uzo5N7VxFw5MS8vLi0pJSAcGBUSEA4NDA0ODxAQEBAREhQWGBwjM63U4ejt8PLz9PT09PT09PX19PPx7url39XAUTYvLSwsKigkIBwYFRIQDg0NDQ4PEA8PDw8QERESFRkhMHvO3eXq7e/w8fLy8/P09PX08/Lv7Onl39XGmEU5NTMzMS8sKCQgHRoXFRMREBAQERISEhISEhMUFRYXGR0jL1LG2OHn6+3v8fLy8vLy8vLz8/Pz8vDu6+jk3tXFlkM2MS8uLCooJSIeGxkWFBIREA8QEBESEhISERISEhITFBUYHSUyU8HT3OLm6evt7u/v8PDw8PHx8fHx8O7s6ujl4dvUyLJdRT46ODc1MzAtKicjIR4bGRcVFBQUFBUVFRQTEhIREREQEBAREhQXHCIsPZrG1Nzh5ejr7O7v8PLz9PX29vb19PPx8O3q5uHb08rAtKWMZ1lRSkVAOzc0MS4sKSclJCMjIyQkJCIgHhsZFxYUExEPDg4NDg4PERIUFxoeIykyQHG8zNXb4OTn6+3w8vP09PT09PPz8vDu6+jl4d7a19TQzcnEv7esmGdVTEZBPjs6Oz5CSlNcW1JGPTUvKSUhHRkWExEPDg0NDQ0NDQ4ODxARExQWGRwgJSs1R6fH1N3j5+rt7u/w8fHx8fHw7+3s6ujm5ePh393b2dfU0MzIw721rJ13YFhWW2uarLa6vLq2rJRcST00LCYhHRoXFRMSERAQEA8PDw8PEBAREhMUFhgaHSEmLz6SxNPb4eXn6uvt7u/v7+/v7u3s6+no5+bk4+Lg3tza2NXSzsrGwbu0qp6MeXqPoa21ury9vLmzqZFdSz82LyklIR0bGRcWFRQUExMSEhISExMTFBUWFxkbHSAkKjJBjMDO19zh5Obo6evs7O3t7ezr6+ro5+bl5OPi4N/d29nX1NHOy8fCvbewp5mGc3KBlqSts7e5uLayqpxxV0k/ODEsJyMgHhwaGRgXFhYVFRUVFRUVFhYXGBkaHB0gIiYqMTtOpsHM1Nnd4OLk5ufo6enp6eno6Ofm5eTj4uHg397c29nX1dPRzsvIxMC8t7GqoZiQj5afqK6ztri4t7WyrKOOY1JGPjcxLCglIiAeHRwbGhkYGBgXFxcXFxcYGBkZGhsdHiAiJSkuND9SoLvGztPX2tze4OLj4+Tk5OTk4+Pi4uHh4ODf3t3c29rZ19XU0tDNy8jFwr+7t7Owrq6wsrW4ury9vby7uri1sKqddFhKQTo1MS0qKCYkIyEgHx4dHRwbGxsaGhoaGhobGxwcHR4gIiQnKi81PEheorbByM3R1NfZ2tzc3d3e3t7e3t7e3t7d3d3c3Nva2djX1tXT0dDOzMrHxcK/vbu6ubq7vL29vr6+vr28u7m3s6+mlmpWS0M9OTUyMC0rKignJiQjIiIhIB8fHx4eHh4eHh4eHyAhIiMlJyouMjc9RVNzp7a/xcrN0NLU1dbX2NjZ2dna2tra2tra2dnZ2NfX1tXT0tHPzszKyMbEwb+9u7q5ubq6u7u8vLu7urq4t7Wzr6qhj2lYTkdBPTo3NDIwLi0rKikoJyYlJSQjIyIiIiIiIiIiIyMkJSYoKiwvMzc8Qktahqe0vMLGys3P0NLT09TV1dXW1tbW1tbW1tXV1NTT09LR0M7NzMrIx8XDwL68ube2tbS0tLW1tra2tra1tbSysa+rp5+ScmBVTUhDQD06ODY0MjEvLi0sKyoqKSgoJycnJiYmJicnJygpKSssLjAzNjo+REtWaZiqtLq/w8bJy8zNzs/Q0NDR0dHR0dHR0dHR0NDPz87NzMvKycjGxcPCwL68ube1s7KxsbGxsbKysrKysrGxsK+tq6iknpR9aF1VT0pHREE/PDs5NzY1NDMyMTAvLi4tLSwsLCwsLCwsLC0tLi8wMjQ2OTw/Q0lPWGeMoayzuLy/wcPFxsfIycnKysvLy8vMzMzMzMvLy8rKycjHxsXEw8LAv727ubi2tLOxsLCwsLCwsLCwr6+urq2sq6mnpKCZkHxrYVpVUU1KSEVDQkA+PTw7OTg3NzY1NDQzMzIyMjIyMTIyMjMzNDU3ODo8P0FFSE1SWmR5laKpr7O2ubu9vr/AwcLCw8TExcXFxcXFxcXFxcTEw8LCwcC/vry7uri2tbOxsK+uraysrKysrKurq6qpqainpqSin5uWjoBxaGFcWFRRT0xKSUdFRENCQD8+Pj08Ozs6Ojk5ODg4ODg4OTk5Ojs8Pj9BREZJTFBUWmJtg5WepaqtsLO1tre5ubq7vLy9vb6+vr6+vr6+vr69vby7urq5t7a1tLKxr62sqqmnpqalpaWkpKSkpKOjoqKhoJ+dnJmWkYp/dGxmYl5aWFVTUU9OTEtKSUhHRkVEQ0NCQUFBQEBAQEBAQEBAQUJCREVGSEpMT1JVWV5kbXmLlZyhpairra6vsbKys7S0tbW2tra2tra2tra2tbW0s7OysbCvrq2rqqinpaOioZ+enp2dnJycnJycm5uampmYmJaVkpCMh393cWxoZWJfXVtZWFZVVFJRUE9OTk1MTEtKSkpJSUlJSUlJSUlKSktMTU5QUVNVWFpdYWVqcXqGjpSYnJ+ho6Smp6ioqaqqq6usrKysrKysrKyrq6uqqqmop6alpKOioZ+enJuamJeWlpWVlJSUlJSTk5OSkpGQkI+NjImHg356dnJvbWpoZmVjYmBfXl1cW1paWVhXV1ZWVVVVVFRUVFRUVFRVVVZWV1hZW1xeYGJkZmlsb3R4foWJjZCSlJaXmJmam5ycnZ2enp6fn5+fn56enp6dnZybm5qZmJeWlZSTkpCPjo2Mi4uKioqKiYmJiYiIiIeHhoWFhIKBf317eXh2dHNycG9ubWxsa2ppaWhoZ2dmZmZlZWVlZWVlZWVlZWZmZmdoaGlqa2xubXeCfoB/gH+Af4B/gH+Af3+Af4B/gH+Af4B/f4B/gH+Af4B/gH+Af3+Af4B/gH+Af4B/gIB/gH+Af4B/gH+Af3+Af4B/gH+Af4A=']};
// The server behind the monitor: rounded boxes on top of each other, drawn side by side in the perspective of the scene. Green: power. Blue (network)
// and yellow (disk) flicker by themselves, and fast as soon as somebody arrives
function orbRack(){
  const C=CONFIG.rack,lamps=[],busy=Array(C.units).fill(0),mix=(v,a=1)=>{const q=C.dark.map((d,i)=>Math.round(d+(C.light[i]-d)*Math.max(0,Math.min(1,v))));return 'rgba('+q+','+a+')';};
  for(let u=0;u<C.units;u++)for(let i=0;i<3;i++)lamps.push({u,i,on:!i,v:i?0:1,t:Math.random()});
  // The red one of every server: burns when a bad bot hits the outer circle (alarm: seconds on, seconds to fade away)
  let red=0;for(let u=0;u<C.units;u++)lamps.push({u,i:3,on:false,v:0,t:0});
  return {lamps,
    place(G){const p=orbRackAt(G);return [p.x,p.y];},
    height(){const M=CONFIG.monitor;return M.high*Math.sin(M.angle*Math.PI/180)*C.share;},
    alarm(){red=C.alarm[0]+C.alarm[1];},
    hit(n=1){for(let i=0;i<n;i++)busy[Math.floor(Math.random()*busy.length)]=.45+.45*Math.random();},
    step(dt){
      red=Math.max(0,red-dt);
      for(const l of lamps){if(l.i===3){l.on=red>0;l.v=Math.min(1,red/C.alarm[1]);continue;}const b=busy[l.u]>0;if(l.i===0){l.v+=((b?1:.72)-l.v)*Math.min(1,dt*8);continue;}
        if(b&&l.t>.12)l.t=.05*Math.random();if((l.t-=dt)<=0){l.on=!l.on;l.t=l.on?.03+.06*Math.random():b?.03+.07*Math.random():.4+2.6*Math.random()**2;}
        l.v=l.on?1:l.v*Math.exp(-dt*20);}
      for(let u=0;u<busy.length;u++)busy[u]=Math.max(0,busy[u]-dt);
    },
    draw(ctx,G,eye){
      const {size:q,x:X,y:Y,w,d,t}=orbRackAt(G),c=Math.cos(t),s=Math.sin(t),H=(this.height()-(C.units-1)*C.gap)/C.units;
      // a: along the front to the right, b: to the front, h: up
      const P=(a,b,h)=>orbProject(G,X+a*c-b*s,Y+a*s+b*c,eye,h),seen=(o,p,r)=>(p[0]-o[0])*(r[1]-p[1])-(p[1]-o[1])*(r[0]-p[0])<0;
      const path=(...l)=>{ctx.beginPath();for(const p of l)ctx.lineTo(p[0],p[1]);ctx.closePath();};
      // The outline on the ground, inset: from the front right corner around, with the direction every point looks at
      const n=5,ring=i=>{const o=[],r=C.round*q;for(let k=0;k<4;k++){const u=k===0||k===1?1:-1,v=k===0||k===3?1:-1;for(let m=0;m<=n;m++){const f=Math.PI/2*(1-k-m/n);o.push([u*(w-r)+(r-i)*Math.cos(f),v*(d-r)+(r-i)*Math.sin(f),f]);}}return o;};
      const out=ring(0),inn=ring(C.bevel),deep=ring(2.6);for(const [a,b] of out)for(const h of [0,this.height()])if(!P(a,b,h)[3])return;
      ctx.save();ctx.lineJoin='round';ctx.globalAlpha=.13;ctx.fillStyle=CONFIG.shadow;path(...ring(-4).map(p=>P(p[0],p[1],0)));ctx.fill();ctx.globalAlpha=1;
      const band=(A,h0,B,h1,shade)=>{const lo=A.map(p=>P(p[0],p[1],h0)),hi=B.map(p=>P(p[0],p[1],h1));for(let k=0;k<A.length;k++){const m=(k+1)%A.length;if(!seen(lo[k],lo[m],hi[m]))continue;
        const f=k%(n+1)===n?A[k][2]:(A[k][2]+A[m][2])/2,x=Math.cos(f)*c-Math.sin(f)*s,y=Math.cos(f)*s+Math.sin(f)*c;ctx.fillStyle=ctx.strokeStyle=mix(shade(.5+.5*(y*.8-x*.6)));ctx.lineWidth=.6;path(lo[k],lo[m],hi[m],hi[k]);ctx.fill();ctx.stroke();}};
      for(let u=0;u<C.units;u++){
        const z0=u*(H+C.gap),z1=z0+H,e=C.bevel;if(u)band(deep,z0-C.gap,deep,z0,()=>0);
        band(inn,z0,out,z0+e,v=>.02+.12*v);band(out,z0+e,out,z1-e,v=>.08+.3*v);band(out,z1-e,inn,z1,v=>.42+.4*v);
        const top=inn.map(p=>P(p[0],p[1],z1));if(seen(top[n],top[n+1],top[2*n+2])){const a=P(0,-d,z1),b=P(0,d,z1),g=ctx.createLinearGradient(a[0],a[1],b[0],b[1]||a[1]+1);g.addColorStop(0,mix(.42));g.addColorStop(1,mix(.66));ctx.fillStyle=g;path(...top);ctx.fill();}
        // The front, and at the back the network ports
        for(const side of [1,-1]){
          const F=(f,h)=>P(side*(2*f-1)*w,side*(d+.1),z0+H*h);if(!seen(F(0,0),F(1,0),F(1,1)))continue;
          const slot=(f0,f1,h,thick,col)=>{const a=F(f0,h),b=F(f1,h);ctx.lineCap='round';ctx.strokeStyle=col;ctx.lineWidth=thick*a[2];ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();};
          if(side>0)for(const h of [.62,.36]){slot(.6,.88,h-.035,1.9,mix(.5,.6));slot(.6,.88,h,1.7,'#010811');}
          else for(let k=0;k<4;k++){const f=.14+k*.13;ctx.fillStyle='#010811';path(F(f,.3),F(f+.09,.3),F(f+.09,.66),F(f,.66));ctx.fill();ctx.strokeStyle=mix(.5,.6);ctx.lineWidth=.4*F(f,.3)[2];ctx.stroke();}
          for(const l of lamps){if(l.u!==u||side<0&&!l.i)continue;const f=side>0?.13+l.i*.12:l.i===3?.7:.7+l.i*.09,p=F(f,.5),z=p[2],col=C.leds[l.i],R=1.65*q;
            if(l.v>.05){const R2=6.5*z*q*(.7+.3*l.v),g=ctx.createRadialGradient(p[0],p[1],0,p[0],p[1],R2);g.addColorStop(0,col);g.addColorStop(.3,col+'88');g.addColorStop(1,col+'00');ctx.globalAlpha=.75*l.v;ctx.fillStyle=g;ctx.beginPath();ctx.arc(p[0],p[1],R2,0,7);ctx.fill();}
            const dot=k=>{path(...Array.from({length:14},(_,i)=>F(f+R*k*Math.cos(i*Math.PI/7)/(2*w),.5+R*k*Math.sin(i*Math.PI/7)/H)));ctx.fill();};
            ctx.globalAlpha=1;ctx.fillStyle='#010811';dot(1.12);ctx.globalAlpha=l.i===3?.12+.88*l.v:.25+.75*l.v;ctx.fillStyle=col;dot(1);ctx.globalAlpha=.6*l.v;ctx.fillStyle='#fff';dot(.45);ctx.globalAlpha=1;}
        }
      }
      ctx.restore();
    }};
}
// The picture: one element that lives as long as the page and moves into the card after every redraw of the overview
function orbStage(){
  const C=CONFIG,Z=C.zoom,E=orbEngine(),el=document.createElement('div'),still=window.matchMedia('(prefers-reduced-motion:reduce)');
  el.className='bo-stage';el.tabIndex=0;el.setAttribute('role','group');
  el.innerHTML='<svg class="bo-floor" aria-hidden="true"></svg><canvas></canvas><svg class="bo-svg" role="img"><g></g></svg><svg class="bo-face" aria-hidden="true"></svg><canvas class="bo-near"></canvas><div class="bo-hint"></div><button type="button" class="bo-sound"></button>';
  const [ground,cv,svg,face,cv2,hint,horn]=el.children,world=svg.firstElementChild,back=cv.getContext('2d'),fore=cv2.getContext('2d'),view={k:1,x:0,y:0,f:0,up:0},goal={x:0,y:0,f:0,up:0},look=(cam=view)=>orbEye(E.G,angle,tilt,cam),ptr=new Map(),sprites=new Map();
  const rack=orbRack(),server={};
  let raf=0,last=0,seen=true,measure=false,dpr=1,site=['',0],hover='',drag=null,moved=0,mouse=null,ticks=0,settled='',shownSite='';const order=[];
  let angle=0,tilt=0,spin=null,trail=[],sides=['',''],stood='',side=-1;
  // Painted on the floor: two words in huge outlined letters along the inside of the inner perimeter, as large as fits
  function letters(){
    const G=E.G,F=C.floor,R=G.ri,r=R*F.at,a=F.arc*Math.PI/360,x=r*Math.sin(a),y=r*Math.cos(a),t=i18n.text('Your website').toLocaleUpperCase(i18n.language||'en');
    ground.setAttribute('viewBox',[-R,-R,2*R,2*R].join(' '));ground.style.width=ground.style.height=2*R*F.sharp+'px';
    ground.innerHTML='<path id="bo-arc" fill="none" d="M'+-x+' '+y+'A'+r+' '+r+' 0 '+(F.arc>180?1:0)+' 0 '+x+' '+y+'"/><text text-anchor="middle" style="fill:'+F.fill+';stroke:'+F.color+';stroke-width:'+F.line+'px;font-size:100px;letter-spacing:'+F.gap+'em"><textPath href="#bo-arc" startOffset="50%">'+escapeHtml(t)+'</textPath></text>';
    const w=ground.lastChild,m=document.createElementNS('http://www.w3.org/2000/svg','text');m.setAttribute('style',w.getAttribute('style'));m.textContent=t;ground.append(m);
    const long=m.getComputedTextLength();m.remove();w.style.fontSize=Math.min(R*F.most,100*2*a*r*.97/(long||1))+'px';
  }
  // Is the back of the monitor seen?
  function behind(eye){const M=C.monitor,t=M.angle*Math.PI/180,[a,b,c]=[[-1,M.low],[1,M.low],[0,M.high]].map(([u,w])=>orbProject(E.G,u,-w*Math.cos(t),eye,w*Math.sin(t)));return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>0?1:0;}
  // The monitor: its body (the outline of a slab) in the picture, its front or back as an element in true perspective, sharp when zoomed
  function stand(eye){
    const G=E.G,M=C.monitor,key=[angle.toFixed(4),tilt.toFixed(4),view.x.toFixed(2),view.y.toFixed(2),view.f.toFixed(2),view.up.toFixed(2)].join();if(key===stood)return;const fresh=!stood;stood=key;
    const {c,s}=eye,t=M.angle*Math.PI/180,ct=Math.cos(t),st=Math.sin(t),f=v=>v.toFixed(2);
    // A point of the plane (u to the right, w up along it, d behind it) on the screen
    const at=(u,w,d)=>orbProject(G,u,-w*ct-d*st,eye,w*st-d*ct),foot=orbProject(G,0,0,eye),turned=behind(eye);
    // The outline around the eight corners
    const e=1.2,p=[],slope=orbSlope(G,eye,foot[1]);for(const d of [0,M.thick])for(const u of [e-M.w/2,M.w/2-e])for(const w of [M.low+e,M.high-e])p.push(at(u,w,d));const seen=p.every(a=>a[3]);svg.style.visibility=face.style.visibility=seen?'':'hidden';p.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    const half=l=>{const o=[];for(const a of l){while(o.length>1){const [m,n]=o.slice(-2);if((n[0]-m[0])*(a[1]-m[1])-(n[1]-m[1])*(a[0]-m[0])<=0)o.pop();else break;}o.push(a);}o.pop();return o;},hull=[...half(p),...half([...p].reverse())];
    world.innerHTML='<ellipse cx="'+f(foot[0])+'" cy="'+f(foot[1])+'" rx="'+f((6+M.w*.45*Math.abs(c))*foot[2])+'" ry="'+f((6+M.w*.45*Math.abs(s))*slope.flat*foot[2])+'" fill="'+C.shadow+'" opacity=".1"/><path d="M'+hull.map(a=>f(a[0])+' '+f(a[1])).join('L')+'Z" fill="#06203a" stroke="#06203a" stroke-width="2" stroke-linejoin="round"/>';
    // The side that is seen: the plane at its depth, as a 3D matrix of this element. Drawn four times as large, so it stays sharp
    const N=4,FW=240,FH=M.high+5,m=turned?-1:1,d=turned?M.thick:0;
    if(fresh||side!==turned){side=turned;face.setAttribute('viewBox',-FW/2+' '+-FH+' '+FW+' '+FH);face.style.width=FW*N+'px';face.style.height=FH*N+'px';face.innerHTML=sides[turned];}
    // A flat element in perspective. X, Y (to the viewer) and h (up) are linear in [p, q, 1], the pixels of the element
    const plane=(o,x,y,h)=>{
      const near=[0,1,2].map(i=>x[i]*s+y[i]*c),den=[0,1,2].map(i=>(i===2?1-eye.f/G.D:0)-(near[i]*eye.ct+h[i]*eye.st)/G.D);
      const X=[0,1,2].map(i=>eye.x*den[i]+eye.fit*(G.cx*den[i]+x[i]*c-y[i]*s-(i===2?eye.px:0))),V=[0,1,2].map(i=>eye.y*den[i]+eye.fit*(G.sky*den[i]+(i===2?eye.k-eye.pv:0)-h[i]*eye.ct+near[i]*eye.st));
      o.style.transform='matrix3d('+[X[0],V[0],0,den[0],X[1],V[1],0,den[1],0,0,1,0,X[2],V[2],0,den[2]].map(v=>+v.toFixed(9)).join()+')';
    };
    if(fresh)letters();plane(ground,[1/C.floor.sharp,0,-G.ri],[0,1/C.floor.sharp,-G.ri],[0,0,0]);
    // The monitor: u = m(p/N − FW/2), w = FH − q/N
    const u=[m/N,0,-m*FW/2],w=[0,-1/N,FH],Y=w.map((v,i)=>-v*ct-(i===2?d*st:0)),h=w.map((v,i)=>v*st-(i===2?d*ct:0));
    plane(face,u,Y,h);
  }
  // Everything since the last frame, heard from where the scene is seen: further away is less loud, zooming in brings it closer
  let chat=0,told=null;
  // 0: not close, 1: so close that only what is in the picture is heard
  const close=()=>Math.max(0,Math.min(1,(view.k-C.sound.close[0])/(C.sound.close[1]-C.sound.close[0])));
  function noises(dt){
    const G=E.G,eye=look(),hear=(gx,gy)=>{const [x,y,z]=orbProject(G,gx,gy,eye);return orbHear(G,x,y,z);},talk=(e,at)=>sound.talk(e.g.k,at.pan,at.near);
    for(const c of E.arcs){if(c.heard)continue;c.heard=true;rack.hit(2);rack.alarm();if(!sound.live)continue;const gx=G.R*Math.cos(c.a),gy=G.R*Math.sin(c.a),at=hear(gx,gy),[x,y,,ok]=orbProject(G,gx,gy,eye),shown=ok&&x>=0&&x<=G.W&&y>=0&&y<=G.H;sound.crash(at.pan,at.near,shown?1:1-close());}
    // On arrival: a voice, and the server gets to work
    for(const e of E.live){if(e.said||e.bad||e.state!=='DWELLING')continue;e.said=true;rack.hit();if(!sound.live)continue;talk(e,hear(e.x,e.y));const at=hear(...rack.place(G));sound.disk(at.pan,at.near);}
    // Now and then a good bot that is there says something: of a few the closest, so those you zoom in on
    if(!sound.live||(chat-=dt)>0)return;chat=C.talk.chat[0]+(C.talk.chat[1]-C.talk.chat[0])*Math.random();let best=null,at=null;
    for(let i=0;i<8&&E.live.length;i++){const e=E.live[Math.floor(Math.random()*E.live.length)];if(e.bad||e.g.k==='visitors'||e.state!=='DWELLING')continue;const h=hear(e.x,e.y);if(!at||h.near>at.near){best=e;at=h;}}
    if(best)talk(best,at);
  }
  const sound=orbSound();horn.hidden=!sound.able||still.matches;
  function speaker(){
    const on=sound.live,t=i18n.text(on?'Sound off':'Sound on');horn.title=t;horn.setAttribute('aria-label',t);horn.classList.toggle('on',on);
    horn.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/>'+(on?'<path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>':'<path d="M17 9.5l5 5M22 9.5l-5 5"/>')+'</svg>'+(on?'':'<span>'+escapeHtml(t)+'</span>');
  }
  sound.tell(speaker);
  horn.addEventListener('click',e=>{e.stopPropagation();if(e.detail)horn.blur();sound.set(!sound.live);speaker();if(sound.on)setTimeout(()=>sound.crash(0,1.2),120);});
  for(const t of ['pointerdown','pointerup','dblclick','keydown'])horn.addEventListener(t,e=>{if(e.key!=='Escape')e.stopPropagation();});
  let big=1;
  const S={el,engine:E,view,sound,look,rack,get angle(){return angle;},get tilt(){return tilt;},active:false,paused:false,get busy(){return ptr.size>0||!!lift;}};
  // A figure as a bitmap, drawn once by drawFigure per colour and size; until a sharper one is ready the previous one is used
  function sprite(e){
    const k=e.g.k,info=KINDS[k],off=!!e.rec?.off,cc=k==='visitors'?orbitLand(e.rec):'',key=k+cc+(off?'!':''),need=E.scale*Math.max(E.G.front,big)*dpr,q=[1,1.5,2,3,4,6,8,12].find(v=>v>=need)||12;let s=sprites.get(key);
    if(!s)sprites.set(key,s={img:null,q:0});
    if(s.q!==q){s.q=q;const im=new Image(),px=Math.round(24*q);
      im.onload=()=>{if(s.q!==q)return;const c=document.createElement('canvas');c.width=c.height=px;c.getContext('2d').drawImage(im,0,0,px,px);s.img=c;kick();
        // No outfit for this country: its flag on the chest
        if(cc&&!ORB_OUTFIT[cc]){const g=new Image();g.onload=()=>{if(s.q!==q)return;const o=c.getContext('2d');o.drawImage(g,8.6*q,16*q,6.8*q,4.2*q);kick();};g.src=orbitFlag(cc);}};
      im.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+px+'" height="'+px+'" viewBox="0 0 24 24">'+drawFigure(12,14,info[1],k==='visitors'?'visitor':info[2]?'good':'bad',1,k==='visitors'?cc:k)
        +(off?'<path d="M5 5l14 14M19 5l-14 14" stroke="#c23946" stroke-width="2.4" stroke-linecap="round"/>':'')+'</svg>');}
    return s.img;
  }
  function draw(){
    const G=E.G;if(!G)return;for(const c of [back,fore]){c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);c.setTransform(dpr,0,0,dpr,0,0);}
    // The two perimeters, only their outlines, painted on the ground: thinner at the back. What lies behind the camera is left out
    const eye=look(),ctx=back,spot=(a,share)=>orbProject(G,G.R*share*Math.cos(a),G.R*share*Math.sin(a),eye);
    const line=(share,w,col)=>{const h=w/2/G.rx/eye.fit,n=144;let p=spot(0,share+h),q=spot(0,share-h);ctx.beginPath();
      for(let i=1;i<=n;i++){const a=i*2*Math.PI/n,o=spot(a,share+h),l=spot(a,share-h);if(p[3]&&q[3]&&o[3]&&l[3]){ctx.moveTo(p[0],p[1]);ctx.lineTo(o[0],o[1]);ctx.lineTo(l[0],l[1]);ctx.lineTo(q[0],q[1]);ctx.closePath();}p=o;q=l;}
      ctx.fillStyle=col;ctx.fill();};
    line(C.inner,1.3,C.ring);line(1,1.6,C.ring);
    // Impact: the part of the perimeter around the point of contact, equally long everywhere on the ellipse
    ctx.lineCap='round';ctx.strokeStyle=C.arc.color;
    for(const a of E.arcs){const p=1-a.t/C.arc.seconds,h=C.arc.length/2/G.R,m=spot(a.a,1);if(!m[3])continue;
      for(const [l,w,o] of [[1,.45,.35],[.72,.75,.5],[.42,1,1]]){ctx.globalAlpha=p*p*o;ctx.lineWidth=C.arc.width*w*m[2];ctx.beginPath();
        for(let i=-6;i<=6;i++){const q=spot(a.a+h*l*i/6,1);if(q[3])ctx.lineTo(q[0],q[1]);}ctx.stroke();}}
    // From back to front, each with a shadow on the floor; who is closer than the website comes in the canvas before it
    order.length=0;big=1;for(const e of E.live){const o=E.shown(e);if(o<=0)continue;const q=orbProject(G,e.x,e.y,eye),z=24*E.scale*q[2];if(!q[3]||q[0]<-z||q[0]>G.W+z||q[1]<-z||q[1]>G.H+z*2)continue;e.sx=q[0];e.sy=q[1];e.z=z;e.o=o;if(q[2]>big)big=q[2];order.push(e);}
    server.z=24*E.scale*orbProject(G,...rack.place(G),eye)[2];order.push(server);order.sort((a,b)=>a.z-b.z);const foot=24*E.scale*orbProject(G,0,0,eye)[2];
    for(const e of order){if(e===server){rack.draw(behind(eye)?fore:back,G,eye);continue;}const im=sprite(e);if(!im)continue;const z=e.z,o=e.o*(hover&&hover!==e.g.k?.18:1),c=z>foot?fore:back,s=orbSlope(G,eye,e.sy);
      c.fillStyle=C.shadow;c.globalAlpha=o*.13;c.beginPath();c.ellipse(e.sx,e.sy,z*.34,z*.34*s.flat,0,0,2*Math.PI);c.fill();
      c.globalAlpha=o;if(Math.abs(e.roll)>.005){c.save();c.translate(e.sx,e.sy);c.rotate(e.roll);c.drawImage(im,-z/2,-z*(.5+.43*s.up),z,z);c.restore();}else c.drawImage(im,e.sx-z/2,e.sy-z*(.5+.43*s.up),z,z);}
    back.globalAlpha=fore.globalAlpha=1;stand(eye);
  }
  function kick(){if(!raf&&el.isConnected&&seen&&!document.hidden){last=0;raf=requestAnimationFrame(frame);}}
  function frame(now){
    raf=0;if(!el.isConnected||!seen||document.hidden)return;
    if(measure){raf=1;fit();raf=0;}if(!E.G)return;
    // A long pause (a hidden tab) does not count: the simulation goes on where it was
    const dt=last?Math.min(.05,(now-last)/1000):1/60,f=1-Math.exp(-dt*Z.ease);last=now;let turning=false;
    if(Math.abs(goal.f-view.f)+Math.abs(goal.x-view.x)+Math.abs(goal.y-view.y)+Math.abs(goal.up-view.up)>.05){for(const q of ['f','x','y','up'])view[q]+=(goal[q]-view[q])*f;turning=true;}else Object.assign(view,goal);
    if(spin){spin.t+=dt;const u=Math.min(1,spin.t/spin.T);angle=spin.a+spin.d*(1-(1-u)*(1-u));if(spin.dp)tilt=spin.p+spin.dp*(1-(1-u)*(1-u));turning=true;if(u>=1){spin=null;angle%=2*Math.PI;}}
    if(turning){clamp(goal);clamp(view);}{const e=look();view.k=e.high0/e.high;}
    if(!still.matches){settled='';if(!S.paused){E.step(dt);noises(dt);rack.step(dt);}}else{const sig=JSON.stringify([E.G.W,[...E.groups.values()].map(g=>[g.key,g.target])]);if(sig!==settled){settled=sig;E.settle();}}
    if(mouse&&++ticks%12===0)under();
    draw();if(!still.matches||turning)raf=requestAnimationFrame(frame);
  }
  function fit(){
    measure=false;const W=Math.round(el.clientWidth);if(!W)return;const d=Math.min(2,window.devicePixelRatio||1);
    if(E.G?.W!==W){E.setGeometry(orbGeometry(W));tilt=tilted(tilt);Object.assign(goal,{x:0,y:0,f:0,up:0});Object.assign(view,goal,{k:1});el.style.height=E.G.H+'px';svg.setAttribute('viewBox','0 0 '+W+' '+E.G.H);shownSite='';if(S.apply)S.apply();}
    const w=Math.round(W*d),h=Math.round(E.G.H*d);if(cv.width!==w||cv.height!==h){dpr=d;cv.width=cv2.width=w;cv.height=cv2.height=h;draw();}
    const shot=shots.get(site[0])||'',key=E.G.W+'|'+site.join('|')+'|'+shot;if(key!==shownSite){shownSite=key;sides=orbitSite(E.G,site[0],site[1],shot);stood='';}
    kick();
  }
  // Zoom: the camera goes forward to what is below the pointer and keeps looking in the same direction, so what is close grows faster
  // than what is far and passes by. It stays above the ground and between its first place and the scene
  const home=(cam,s)=>{cam.x*=s;cam.y*=s;cam.f*=s;cam.up*=s;};
  function clamp(cam){
    const G=E.G,e=look(cam),down=e.high0-e.high+cam.up,most=e.high0*(1-1/Z.max);if(down>most)home(cam,most/down);else if(down<0){cam.y-=down*e.ct;cam.f-=down*e.st;}
    cam.f=Math.max(0,Math.min(G.D*1.2,cam.f));cam.x=Math.max(-G.R,Math.min(G.R,cam.x));
    // Up to the first height, down to just above the figures, and never so far that the disk leaves the picture; not zoomed in: no other height
    if(cam.f<1){cam.up=0;return;}
    const n=look(cam),base=n.high-cam.up,edge=(share,end)=>{const v=((G.H*share-n.y)/n.fit-G.sky)/G.D,q=n.ct*v+n.st,m=n.ct-v*n.st;if(q<.02||m<.02)return null;
      const t=n.high/q,Y=n.ct*(G.D-n.f-t)+n.st*(v*t+n.pv-n.k);return n.high+(Y-end)*q/m;};
    const low=Math.max(n.high0*Z.low,Math.min(base,edge(.4,G.ri)??0)),top=Math.min(n.high0,Math.max(base,edge(.6,-G.ri)??n.high0));cam.up=Math.max(low-base,Math.min(top-base,cam.up));
  }
  function zoomAt(x,y,f){
    const G=E.G,e=look(goal);
    if(f>=1){
      let [u,v,t]=orbRay(G,e,x,y);if(!t)[u,v,t]=orbRay(G,e,G.cx,G.oy);
      // On the website itself: go to its screen, not to the ground behind it
      const M=C.monitor,p=orbProject(G,0,0,e),far=G.D/p[2]*e.fit;if(p[3]&&Math.abs(x-p[0])<M.w/2*p[2]&&y<p[1]&&y>p[1]-M.high*p[2]&&far<t)t=far;
      // The height becomes part of the place, so the way forward starts where the camera is
      const d=Math.max(0,t-Math.max(t/f,G.D*Z.near));goal.x=e.px+u*d;goal.y=e.pv+v*d;goal.f=e.f+d;goal.up=0;
    }else{const to=G.D-(G.D-goal.f)/f;home(goal,to<G.D*.02?0:Math.min(1,to/goal.f));}
    clamp(goal);kick();
  }
  // The right button: straight up and down, as fast as what is below the pointer moves along with it
  let lift=null;
  function raise(px,far){const e=look(goal);goal.up+=px*far/E.G.D/Math.max(.3,e.ct);clamp(goal);kick();}
  // Two fingers: the ground goes along with them
  function pan(x,y,dx,dy){const G=E.G,e=look(goal),a=orbRay(G,e,x-dx,y-dy),b=orbRay(G,e,x,y);if(!a[2]||!b[2]||goal.f<1)return;for(const [q,i] of [['x',0],['y',1]])goal[q]+=a[i]*a[2]-b[i]*b[2];goal.f+=a[2]-b[2];clamp(goal);}
  const reset=()=>{home(goal,0);kick();};
  // Turn the scene around the website; after a release it goes on at the speed of the pointer and slows down to nothing
  const rate=()=>1/(E.G.rx*view.k),turnBy=(d,T,dp=0)=>{spin={a:angle,d,T,t:0,p:tilt,dp};kick();};
  // Up and down: around the horizontal axis, without going on after a release
  const tilted=t=>Math.max(C.turn.low-Math.atan2(E.G.k,E.G.D),Math.min(C.turn.high,t));
  function twist(dx,dy){const now=performance.now();spin=null;angle-=dx*rate();tilt=tilted(tilt+dy*C.turn.tilt/view.k);clamp(goal);clamp(view);trail.push([now,dx]);while(trail.length&&now-trail[0][0]>100)trail.shift();kick();}
  function letGo(){
    const now=performance.now(),q=trail.filter(p=>now-p[0]<100);trail=[];if(still.matches||q.length<2)return;
    const v=Math.max(-C.turn.max,Math.min(C.turn.max,-q.slice(1).reduce((a,p)=>a+p[1],0)*rate()*1000/Math.max(16,q[q.length-1][0]-q[0][0])));if(Math.abs(v)>.05)turnBy(v*C.turn.stop/2,C.turn.stop);
  }
  // The newest picture there is of the website, on the monitor; asked once per website, the number alone when there is none
  const shots=new Map();
  function picture(dom){
    if(!dom||shots.has(dom)||!shotUrl)return;shots.set(dom,'');const im=new Image(),url=shotUrl;
    im.onload=()=>{if(im.naturalWidth<50)return;shots.set(dom,url);if(site[0]===dom){measure=true;kick();}};im.src=url;
  }
  function label(){hint.textContent=i18n.text(S.active?(window.matchMedia('(hover:hover)').matches?'Scroll to zoom, drag to turn, right button for height, double-click to reset, Esc to stop':'Scroll to zoom, drag to turn, double-click to reset, Esc to stop'):'Drag to turn, click to zoom')
    +(still.matches||!window.matchMedia('(hover:hover)').matches?'':' · '+i18n.text(S.paused?'Paused, press space to go on':'Space to pause'));}
  // Space: everything stands still, so a figure in flight can be pointed at. Turning and zooming go on
  function pause(on){if(still.matches)return;S.paused=on;el.classList.toggle('paused',on);label();if(mouse)under();kick();}
  document.addEventListener('keydown',e=>{
    if(e.key!==' '||e.ctrlKey||e.metaKey||e.altKey||!el.isConnected||still.matches||!(mouse||S.active||S.paused||e.target===el))return;const t=e.target;
    if(t.isContentEditable||t.matches?.('input,textarea,select')||t.matches?.('button,a,summary,[role=button]')&&t.matches(':focus-visible'))return;
    e.preventDefault();e.stopPropagation();if(!e.repeat)pause(!S.paused);
  },true);
  function activate(on){if(S.active===on)return;S.active=on;el.classList.toggle('on',on);label();if(!on)reset();}
  const point=e=>{const b=cv.getBoundingClientRect(),s=E.G.W/(b.width||1);return [(e.clientX-b.left)*s,(e.clientY-b.top)*s];};
  // The figure below the pointer: its address as a tip, its card in the legend; also when it walks away from a still pointer
  function under(){
    // Or the mark a bad bot left on the outer perimeter: it stays as long as it is pointed at
    const over=mouse&&!ptr.size&&E.G,h=over?E.at(mouse[0],mouse[1],look())||E.mark(mouse[0],mouse[1],look()):null;for(const c of E.arcs)c.hold=c===h;
    if(h){el.dataset.tip=orbitTip(h);}else if(el.dataset.tip){delete el.dataset.tip;const t=document.getElementById('bo-tip');if(t)t.hidden=true;}
    if(h!==told){told=h;if(h&&view.k>=C.sound.close[0])sound.answer(h.g.k,mouse[0]/E.G.W*2-1);}
    orbitLight(h?h.g.k:'',true);
  }
  const gap=()=>{const [a,b]=[...ptr.values()];return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])||1];};
  el.addEventListener('contextmenu',e=>{if(S.active)e.preventDefault();});
  el.addEventListener('pointerdown',e=>{
    if(e.button===2&&S.active&&!ptr.size){const p=point(e),t=orbRay(E.G,look(),p[0],p[1])[2]||orbRay(E.G,look(),E.G.cx,E.G.oy)[2];lift={id:e.pointerId,y:p[1],far:Math.min(t,E.G.D)};el.classList.add('lift');try{el.setPointerCapture(e.pointerId);}catch(err){}return;}
    if(e.button!==0||lift)return;if(!ptr.size){moved=0;spin=null;trail=[];}ptr.set(e.pointerId,point(e));try{el.setPointerCapture(e.pointerId);}catch(err){}
    if(ptr.size===2){activate(true);moved=99;drag=gap();}});
  el.addEventListener('pointermove',e=>{
    const p=point(e),q=ptr.get(e.pointerId);if(lift?.id===e.pointerId){raise(p[1]-lift.y,lift.far);lift.y=p[1];return;}
    if(!q){if(e.pointerType!=='touch'){mouse=p;under();}return;}
    ptr.set(e.pointerId,p);moved+=Math.hypot(p[0]-q[0],p[1]-q[1]);
    if(ptr.size===2){const n=gap();pan(n[0],n[1],n[0]-drag[0],n[1]-drag[1]);zoomAt(n[0],n[1],n[2]/drag[2]);Object.assign(view,goal);drag=n;}
    else if(ptr.size===1&&moved>Z.click){if(!el.classList.contains('drag')){el.classList.add('drag');under();}twist(p[0]-q[0],p[1]-q[1]);}
  });
  const up=e=>{if(lift?.id===e.pointerId){lift=null;el.classList.remove('lift');return;}if(!ptr.delete(e.pointerId))return;if(!ptr.size){el.classList.remove('drag');if(e.type==='pointerup'&&moved<=Z.click)activate(true);else letGo();}};
  for(const t of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(t,up);
  el.addEventListener('pointerleave',()=>{under(mouse=null);});
  // While zooming with the wheel or the touchpad the pointer is an arrow that lies on the floor: away from you, or towards you
  const arrow=(top,low)=>{const p=q=>'M'+q.map(a=>a.join(' ')).join('L')+'Z',down=top.map(([x,y])=>[x,y+4]);
    return 'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="52" viewBox="0 0 48 52"><defs><linearGradient id="g" x1="0" y1="'+(low?1:0)+'" x2="0" y2="'+(low?0:1)+'"><stop stop-color="#0b4a94"/><stop offset="1" stop-color="#5cb0ff"/></linearGradient></defs><g stroke-linejoin="round"><path d="'+p(down)+p(top)+'" fill="#06264d" stroke="#fff" stroke-width="4"/><path d="'+p(down)+'" fill="#06264d" stroke="#06264d"/>'
      +top.map((a,i)=>{const b=top[(i+1)%top.length];return '<path d="'+p([a,b,[b[0],b[1]+4],[a[0],a[1]+4]])+'" fill="#06264d"/>';}).join('')+'<path d="'+p(top)+'" fill="url(#g)" stroke="#06264d"/></g></svg>')+'") 24 24,';};
  const into=arrow([[24,5],[37,20],[28.5,20],[33,42],[15,42],[19.5,20],[11,20]],false)+'zoom-in',back3=arrow([[24,45],[4,25],[17,25],[20.5,6],[27.5,6],[31,25],[44,25]],true)+'zoom-out';let zooming=0;
  function pointer(closer){el.style.cursor=closer?into:back3;clearTimeout(zooming);zooming=setTimeout(()=>{el.style.cursor='';},450);}
  el.addEventListener('wheel',e=>{if(!S.active)return;e.preventDefault();if(e.deltaY)pointer(e.deltaY<0);const [x,y]=point(e);zoomAt(x,y,Math.exp(-e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?300:1)*Z.wheel));},{passive:false});
  const front=()=>{const a=angle%(2*Math.PI);angle=a;turnBy(-(Math.abs(a)>Math.PI?a-Math.sign(a)*2*Math.PI:a),still.matches?.01:.6,-tilt);};
  el.addEventListener('dblclick',e=>{e.preventDefault();reset();front();});
  el.addEventListener('keydown',e=>{
    if(!S.active){if(e.key==='Enter'){e.preventDefault();activate(true);}return;}
    const G=E.G,m={ArrowUp:-1,ArrowDown:1}[e.key],t={ArrowLeft:1,ArrowRight:-1}[e.key];
    if(t)turnBy(t*C.turn.key,still.matches?.01:.5);else if(m)turnBy(0,still.matches?.01:.3,tilted(tilt+m*.15)-tilt);else if(e.key==='+'||e.key==='=')zoomAt(G.W/2,G.H/2,1.3);else if(e.key==='-')zoomAt(G.W/2,G.H/2,1/1.3);else if(e.key==='PageUp'||e.key==='PageDown')raise(e.key==='PageUp'?30:-30,G.D-goal.f);else if(e.key==='0'){reset();front();}else return;e.preventDefault();
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.active){e.stopPropagation();activate(false);}},true);
  document.addEventListener('pointerdown',e=>{if(S.active&&!el.contains(e.target))activate(false);},true);
  document.addEventListener('visibilitychange',kick);still.addEventListener?.('change',()=>{horn.hidden=!sound.able||still.matches;kick();});
  new ResizeObserver(fit).observe(el);
  new IntersectionObserver(es=>{seen=es[es.length-1].isIntersecting;kick();}).observe(el);
  S.light=k=>{hover=k;if(still.matches)kick();};
  // Into the slot of a freshly drawn card. The page layout gives the card its final width only after this, and no resize is
  // reported when that is the width of before: so measure at the next frame, never here
  S.mount=slot=>{const focus=S.focus;S.focus=false;slot.replaceWith(el);label();speaker();measure=true;kick();if(focus)el.focus({preventScroll:true});};
  // New numbers: only the targets of the simulation change
  S.set=(dom,total,groups,aria)=>{site=[dom,total];picture(dom);el.setAttribute('aria-label',aria);svg.setAttribute('aria-label',aria);S.apply=()=>E.setTargets(orbitTargets(E.G,groups).list);if(E.G)S.apply();measure=true;kick();};
  return S;
}
// How many figures every kind gets: one per address. More than fit: the largest group (mostly visitors) gives way first.
// A blocked address of an allowed kind does not get in either: it bounces off like a bad bot
function orbitTargets(G,groups){
  const list=[];
  for(const g of groups){const [,,ok,dir]=KINDS[g.k],on=ok?g.ips.filter(q=>!q[2]):[],off=ok?g.ips.filter(q=>q[2]):g.ips;
    if(on.length)list.push({key:g.k,k:g.k,bad:false,dir,ips:on,target:on.length});if(off.length)list.push({key:g.k+'!',k:g.k,bad:true,dir,ips:off,target:off.length});}
  const limit=(qs,max)=>{let n=qs.reduce((a,q)=>a+q.target,0);while(n>max){const big=qs.reduce((a,b)=>b.target>a.target?b:a);if(big.target<2)break;big.target--;n--;}};
  for(const front of [true,false])limit(list.filter(q=>!q.bad&&(q.k==='visitors')===front),orbHalf(G,front,1).max);limit(list.filter(q=>!q.bad),orbRoom(G,1).max);limit(list.filter(q=>q.bad),CONFIG.bad.max);
  return {list,drawn:list.reduce((a,q)=>a+q.target,0)};
}
const orbShort=(s,n)=>s.length>n?s.slice(0,n-1)+'…':s;
// The website: a monitor on the centre of the disk that leans back a little, with the name below it. Both sides are drawn flat, in
// the plane of the monitor (0,0 = the foot, y down); the stage puts them in perspective
function orbitSite(G,dom,total,shot=''){
  const name='<text class="bo-d" x="0" y="-3" text-anchor="middle">'+escapeHtml(orbShort(dom,Math.max(12,Math.floor(G.ix*1.3/6.4))))+'</text>',{w,low,high}=CONFIG.monitor,h=high-low;
  return ['<rect x="'+-w/2+'" y="'+-high+'" width="'+w+'" height="'+h+'" rx="4" fill="#0B2D4F"/><rect x="'+(4-w/2)+'" y="'+(8-high)+'" width="'+(w-8)+'" height="'+(h-12)+'" rx="2" fill="#dbe7f2"/><circle cx="'+(5-w/2)+'" cy="'+(4-high)+'" r="1.3" fill="#fff"/><circle cx="'+(9.5-w/2)+'" cy="'+(4-high)+'" r="1.3" fill="#fff"/>'
    // With a picture of the website: the number in a bar at the bottom of the screen
    +(shot?'<image href="'+escapeHtml(shot)+'" x="'+(4-w/2)+'" y="'+(8-high)+'" width="'+(w-8)+'" height="'+(h-12)+'" preserveAspectRatio="xMidYMin slice"/><rect x="'+(4-w/2)+'" y="'+(-low-17)+'" width="'+(w-8)+'" height="13" fill="#0B2D4F" opacity=".5"/>':'')
    +'<text class="bo-c" x="0" y="'+(shot?-low-6.6:8-high+(h-12)/2+5.5)+'" text-anchor="middle"'+(shot?' style="fill:#fff;font-size:11px;paint-order:stroke;stroke:#0B2D4F;stroke-width:1.6px;stroke-linejoin:round"':'')+'>'+num(total)+'</text>'+name,
    '<rect x="'+-w/2+'" y="'+-high+'" width="'+w+'" height="'+h+'" rx="4" fill="#0B2D4F"/><rect x="-13" y="'+(9-high)+'" width="26" height="'+(h-18)+'" rx="3" fill="#1b4468"/>'+[0,1,2].map(i=>'<path d="M-7 '+(14.5-high+i*5)+'H7" stroke="#0B2D4F" stroke-width="1.6" stroke-linecap="round"/>').join('')+name];
}
// A card per kind below the picture, so the way in stays free on every side
function orbitLegend(groups,W){
  const n=Math.max(1,Math.min(groups.length,Math.floor((W+8)/(W<440?150:178)))),cw=(W-2-(n-1)*8)/n,h=39,wide=cw>165,f=v=>v.toFixed(1),H=Math.ceil(groups.length/n)*(h+6)-4;let g='';
  groups.forEach((q,i)=>{const x=1+(i%n)*(cw+8),y=1+Math.floor(i/n)*(h+6),[name,c,ok]=KINDS[q.k],sub=q.off?i18n.format('{n} blocked',{n:num(q.off)}):i18n.format('{n} requests',{n:num(q.req)});
    g+='<g class="bo-card" data-g="'+q.k+'"><rect x="'+f(x)+'" y="'+f(y)+'" width="'+f(cw)+'" height="'+h+'" rx="6" fill="#fff" stroke="'+c+'" stroke-opacity=".6"/>'+drawFigure(x+15,y+h/2+2,c,q.k==='visitors'?'visitor':ok?'good':'bad',1,q.k)
      +'<text class="bo-n'+(wide?'':' sm')+'" x="'+f(x+29)+'" y="'+f(y+h/2-2)+'">'+escapeHtml(orbShort(i18n.text(name),wide?21:18))+'<title>'+escapeHtml(i18n.text(name))+'</title></text><text class="bo-s'+(q.off?' off':'')+'" x="'+f(x+29)+'" y="'+f(y+h/2+10)+'">'+escapeHtml(orbShort(sub,wide?20:14))+'</text>'
      +'<text class="bo-v" x="'+f(x+cw-8)+'" y="'+f(y+h/2+11)+'" text-anchor="end" style="fill:'+c+'">'+num(q.ips.length)+'</text></g>';});
  return '<svg class="bo-legend" viewBox="0 0 '+W+' '+H+'" height="'+H+'">'+g+'</svg>';
}
function orbitLight(k,figure){
  if((STATE.orbLight||'')===k)return;STATE.orbLight=k;STATE.orb?.light(figure?'':k);
  for(const s of document.querySelectorAll('.bo-legend')){s.classList.toggle('hov',!!k);s.querySelectorAll('[data-g]').forEach(x=>x.classList.toggle('on',!!k&&x.dataset.g===k));}
}
// What a visitor wears: something well known from the country it comes from, mostly in the blue of all visitors. Clothes and hats only, never a
// face or a body. A country that is not here gets its flag on the chest. S: a shape or a line, D: a dot; points relative to the middle
// of the figure, the head is at 0,-4. Gives what is [behind the figure, on its clothes, on its head]
const ORB_OUTFIT={NL:['crown','#ff7a00','scarf','#ff7a00'],DE:['alpine','#dc2626','braces','#1e4f91'],AT:['alpine','#16a34a','braces','#dc2626'],CH:['bobble','#dc2626','sweater','#dc2626'],FR:['beret','#1e3a8a','stripes','#1e3a8a'],BE:['bowler','#facc15','tie','#dc2626'],
  GB:['bearskin','#0b2550','tunic','#dc2626'],IE:['flatcap','#16a34a','scarf','#16a34a'],IT:['boater','#dc2626','stripes','#dc2626'],ES:['flat','#dc2626','sash','#dc2626'],PT:['flatcap','#1e3a8a','scarf','#16a34a'],PL:['square','#dc2626','sash','#dc2626'],
  SE:['bobble','#facc15','sweater','#facc15'],NO:['bobble','#dc2626','sweater','#dc2626'],DK:['bobble','#dc2626','scarf','#dc2626'],FI:['bobble','#60a5fa','sweater','#60a5fa'],IS:['bobble','#1e3a8a','sweater','#1e3a8a'],RU:['ushanka','#dc2626','coat','#1e4f91'],UA:['wreath','#facc15','stitch','#dc2626'],
  US:['cowboy','#dc2626','scarf','#dc2626'],CA:['mountie','#7c4a1e','tunic','#dc2626'],MX:['sombrero','#16a34a','poncho','#dc2626'],CO:['sombrero','#1e293b','poncho','#facc15'],PE:['chullo','#dc2626','poncho','#dc2626'],BO:['chullo','#16a34a','poncho','#16a34a'],AR:['flat','#1e3a8a','stripes','#7dc4ff'],BR:['','','ball','#facc15'],
  JP:['band','#dc2626','kimono','#dc2626'],KR:['gat','#0b2550','kimono','#f472b6'],CN:['','','knots','#dc2626'],VN:['leaf','#c08a3e','knots','#dc2626'],ID:['peci','#0b2550','sweater','#b45309'],MY:['peci','#0b2550','sash','#facc15'],IN:['','','garland','#f97316'],TH:['wreath','#facc15','garland','#facc15'],PH:['leaf','#facc15','stitch','#1e4f91'],
  SA:['ghutra','#dc2626','knots','#94a3b8'],AE:['ghutra','','knots','#94a3b8'],QA:['ghutra','','knots','#94a3b8'],KW:['ghutra','','knots','#94a3b8'],AU:['slouch','#7c4a1e','braces','#7c4a1e'],NZ:['','','ball','#1e293b'],ZA:['','','ball','#16a34a']};
function orbitOutfit(cc,col,S,D){
  const [hat,a,wear,b]=ORB_OUTFIT[cc]||[],pale='#cfe5ff',no='none',row=(y,w,c,t=1.1)=>S([['M',-w,y],['L',w,y]],no,c,t,false),brim=(w,y=-6,d=1)=>S([['M',-w,y-d*.6],['Q',0,y+d,w,y-d*.6],['Q',0,y+d*2.4,-w,y-d*.6]],pale);
  const head={
    crown:()=>S([['M',-3.6,-6],['L',-4.6,-10.8],['L',-2.1,-8.8],['L',0,-12],['L',2.1,-8.8],['L',4.6,-10.8],['L',3.6,-6]],a),
    alpine:()=>S([['M',3,-7],['Q',4,-10.5,6.6,-12.4]],no,a,1.5,false)+S([['M',-3.9,-6],['L',-2.8,-10.4],['Q',0,-11.6,2.9,-9.8],['L',3.9,-6]],pale)+brim(5.8)+row(-7.1,3.3,a),
    bobble:()=>S([['M',-3.9,-5.4],['Q',-4.2,-10.2,0,-10.2],['Q',4.2,-10.2,3.9,-5.4]],pale)+row(-5.7,3.7,a,1.9)+D(0,-11.3,1.6,a,col),
    beret:()=>S([['M',.4,-9.8],['L',.8,-11.2]],no,a,1.2,false)+S([['M',-5.6,-6.8],['Q',-5.4,-10.2,.4,-9.8],['Q',5.8,-9.6,4.6,-6.6],['Q',0,-5.6,-5.6,-6.8]],col,a),
    bowler:()=>S([['M',-3.6,-6.2],['Q',-3.8,-11.2,0,-11.2],['Q',3.8,-11.2,3.6,-6.2]],col,'#0b4a94')+S([['M',-5.6,-6.8],['Q',0,-4.9,5.6,-6.8]],no,'#0b4a94',1.5,false)+row(-7.3,3.1,a,.9),
    bearskin:()=>S([['M',-4,-5.2],['Q',-5,-13.2,0,-13.2],['Q',5,-13.2,4,-5.2],['Q',0,-6.6,-4,-5.2]],a,a),
    flatcap:()=>S([['M',-4.2,-6],['Q',-4.6,-9.6,0,-9.4],['Q',5,-9.2,6.4,-5.9],['Q',2,-6.6,-4.2,-6]],pale)+S([['M',1.6,-6.5],['Q',4,-6.7,6.4,-5.9]],no,a,1.5,false),
    boater:()=>S([['M',-3.5,-6.2],['L',-3.5,-9.8],['L',3.5,-9.8],['L',3.5,-6.2]],pale)+row(-7.4,3.1,a,1.5)+row(-6,6,col,1.4),
    flat:()=>S([['M',-3.3,-6.2],['L',-3,-9.4],['L',3,-9.4],['L',3.3,-6.2]],pale)+row(-7.2,2.9,a,1.2)+row(-6,7.4,col,1.6),
    square:()=>S([['M',-3.6,-5.8],['L',-5.2,-10.4],['L',5.2,-10.4],['L',3.6,-5.8]],a)+row(-6.2,3.4,'#fff',1.1)+S([['M',2.6,-10],['L',4.4,-13.2]],no,col,1.3,false),
    ushanka:()=>S([['M',-3.4,-6.4],['Q',-6,-6.6,-5.6,-2],['Q',-4,-1.4,-3.4,-3.4]],pale)+S([['M',3.4,-6.4],['Q',6,-6.6,5.6,-2],['Q',4,-1.4,3.4,-3.4]],pale)+S([['M',-4.6,-5.8],['Q',-5,-10.8,0,-10.8],['Q',5,-10.8,4.6,-5.8]],pale)+S([['M',-4.4,-7.2],['Q',0,-8.6,4.4,-7.2]],no,col,1,false)+D(0,-9.3,.9,a),
    wreath:()=>[-3.7,-2,0,2,3.7].map((x,i)=>D(x,-6.4-(4-Math.abs(x))*.45,1.35,i%2?'#dc2626':a,col)).join(''),
    cowboy:()=>S([['M',-3.4,-6],['L',-3,-10.6],['Q',-1.6,-11.8,0,-10.4],['Q',1.6,-11.8,3,-10.6],['L',3.4,-6]],pale)+row(-7,3,a,1.2)+S([['M',-8,-8.2],['Q',-5,-6,0,-6.2],['Q',5,-6,8,-8.2],['Q',6,-4.4,0,-4.7],['Q',-6,-4.4,-8,-8.2]],pale),
    mountie:()=>S([['M',-3,-6.2],['L',-2.2,-10.2],['L',0,-12],['L',2.2,-10.2],['L',3,-6.2]],pale)+row(-7,2.7,a,1.3)+row(-6,7,col,1.6),
    slouch:()=>S([['M',-3.4,-6.2],['L',-3,-9.8],['Q',0,-10.8,3,-9.8],['L',3.4,-6.2]],pale)+row(-7.2,3,a,1.3)+S([['M',-6.8,-5.2],['Q',-2,-6.4,3,-6],['Q',5.6,-6.4,5.6,-9.8]],no,col,1.6,false),
    sombrero:()=>S([['M',-3,-6.4],['Q',-2.6,-12.6,0,-12.6],['Q',2.6,-12.6,3,-6.4]],pale)+row(-8,2.5,a,1.4)+S([['M',-9.6,-8.4],['Q',-7,-5.8,0,-6.2],['Q',7,-5.8,9.6,-8.4],['Q',8.4,-4,0,-4.4],['Q',-8.4,-4,-9.6,-8.4]],pale)+[-5.5,-2,2,5.5].map(x=>D(x,-5.5,.6,a)).join(''),
    chullo:()=>S([['M',-3.9,-6],['L',-4.9,-1.8],['L',-2.6,-4.4]],a)+S([['M',3.9,-6],['L',4.9,-1.8],['L',2.6,-4.4]],a)+S([['M',-4.1,-5.4],['Q',-3.4,-9.4,0,-12],['Q',3.4,-9.4,4.1,-5.4]],pale)+S([['M',-3.4,-6.4],['L',-1.7,-8],['L',0,-6.4],['L',1.7,-8],['L',3.4,-6.4]],no,a,1.1,false)+D(0,-12.2,1,a),
    band:()=>S([['M',3.4,-6.2],['L',6.4,-7.8],['M',3.4,-6],['L',6.4,-5]],no,col,1.2,false)+S([['M',-3.7,-5],['L',-3.7,-7],['Q',0,-8.2,3.7,-7],['L',3.7,-5],['Q',0,-6.2,-3.7,-5]],'#fff',col,.8)+D(0,-6.5,.9,a),
    gat:()=>S([['M',-2.4,-6.4],['L',-2,-11.4],['L',2,-11.4],['L',2.4,-6.4]],a,a)+row(-6.2,7,a,1.5),
    leaf:()=>S([['M',-7.4,-5],['L',0,-11.6],['L',7.4,-5],['Q',0,-3.6,-7.4,-5]],pale)+S([['M',-4.6,-7.2],['Q',0,-6,4.6,-7.2],['M',-2.4,-9.3],['Q',0,-8.6,2.4,-9.3]],no,a,.9,false),
    peci:()=>S([['M',-3.7,-5.6],['L',-3.3,-9.6],['L',3.3,-9.6],['L',3.7,-5.6],['Q',0,-6.6,-3.7,-5.6]],a,a),
    ghutra:()=>S([['M',-3.9,-5],['Q',-3.6,-8.6,0,-8.6],['Q',3.6,-8.6,3.9,-5],['Q',0,-7.2,-3.9,-5]],'#fff')+(a?D(-1.8,-7.4,.5,a)+D(.1,-7.9,.5,a)+D(1.9,-7.4,.5,a):'')+S([['M',-3.7,-6],['Q',0,-7.9,3.7,-6]],no,'#0b2550',1.4,false)
  }[hat]?.()||'';
  const body={
    scarf:()=>S([['M',-3,.3],['Q',0,2.2,3,.3],['M',1.6,1.2],['L',2.2,4.6]],no,b,1.9,false),
    stripes:()=>row(2.3,3.9,b)+row(4.2,4.7,b)+row(6.1,5,b),
    sweater:()=>S([['M',-4.4,4],['L',-2.9,2.4],['L',-1.5,4],['L',0,2.4],['L',1.5,4],['L',2.9,2.4],['L',4.4,4]],no,b,1.1,false)+row(5.8,4.9,b,.9),
    braces:()=>S([['M',-2.4,1],['L',-2.4,6.2],['M',2.4,1],['L',2.4,6.2],['M',-2.4,3.6],['L',2.4,3.6]],no,b,1.2,false),
    tie:()=>S([['M',0,.8],['L',-1,1.8],['L',-.9,5],['L',0,6],['L',.9,5],['L',1,1.8]],b,b,.4),
    tunic:()=>S([['M',-4.9,6.1],['Q',-4.9,1,0,1],['Q',4.9,1,4.9,6.1]],b,b,.3)+[2.2,4].map(y=>D(0,y,.6,'#facc15')).join('')+row(5.6,4.7,'#fff',1),
    sash:()=>S([['M',-3.2,1.6],['L',3.8,5.8]],no,b,1.9,false),
    coat:()=>S([['M',-2.6,.8],['L',0,3],['L',2.6,.8],['M',0,3],['L',0,6.2]],no,b,1.3,false)+D(1.6,4,.6,b)+D(1.6,5.8,.6,b),
    stitch:()=>S([['M',0,.8],['L',0,4.4],['M',-1.2,1.6],['L',1.2,2.8],['M',1.2,1.6],['L',-1.2,2.8],['M',-1.2,3.6],['L',1.2,4.8],['M',1.2,3.6],['L',-1.2,4.8]],no,b,.8,false),
    poncho:()=>S([['M',-4.7,2.4],['L',0,6.2],['L',4.7,2.4]],no,b,1.6,false)+S([['M',-3,1.4],['L',0,3.8],['L',3,1.4]],no,'#facc15',1.1,false),
    ball:()=>S([['M',-2.2,.7],['Q',0,2.8,2.2,.7]],no,b,1.5,false)+S([['M',-4.6,3],['L',-3.2,3.6],['M',4.6,3],['L',3.2,3.6]],no,b,1.5,false)+D(7,6.6,2.1,'#fff',col)+D(7,6.6,.8,col),
    kimono:()=>S([['M',-2.4,.7],['L',1,3.8],['M',2.4,.7],['L',-.6,3.4]],no,b,1.2,false)+row(4.9,4.7,b,1.6),
    knots:()=>S([['M',-1.8,.6],['Q',0,1.8,1.8,.6],['M',0,1.4],['L',0,6.2]],no,b,1,false)+[2.6,4.6].map(y=>row(y,1.4,b,.9)).join(''),
    garland:()=>[[-2.8,1.3],[-2.4,3],[-1.3,4.4],[0,5],[1.3,4.4],[2.4,3],[2.8,1.3]].map(q=>D(...q,.85,b)).join('')
  }[wear]?.()||'';
  // Yellow wooden shoes from the front, and a paper lantern in the hand
  const shoe=m=>S([['M',.5*m,7.6],['Q',.3*m,9.9,3*m,9.9],['Q',5.9*m,9.9,5.6*m,7.6],['Q',3*m,5.9,.5*m,7.6]],'#ffdd00','#8a6100',.6)+S([['M',1.5*m,7.5],['Q',3*m,6.6,4.6*m,7.5]],'none','#8a6100',.9,false);
  const hold={NL:()=>shoe(-1)+shoe(1),CN:()=>S([['M',5,2.6],['L',9,.2],['L',9,1.8]],no,col,1,false)+S([['M',7.4,2.2],['Q',5.4,4.4,7.4,6.6],['L',10.6,6.6],['Q',12.2,4.4,10.6,2.2]],b,'#facc15',.7)+S([['M',9,6.8],['L',9,8.8]],no,'#facc15',1,false)}[cc]?.()||'';
  // The headcloth falls behind the shoulders
  return [hat==='ghutra'?S([['M',-4.2,-6],['Q',0,-10,4.2,-6],['L',6.4,1.8],['L',-6.4,1.8]],'#fff'):'',body,head+hold];
}
function drawFigure(x,y,col,kind,s,who=''){
  const f=v=>v.toFixed(1),k=s||1,P=(dx,dy)=>f(x+dx*k)+','+f(y+dy*k),ink='#1e293b';
  if(kind==='visitor'){
    const [behind,clothes,hat]=orbitOutfit(who,col,(q,fill,line=col,w=1.1,shut=true)=>'<path d="'+q.map(([l,...n])=>{let o=l;for(let i=0;i<n.length;i+=2)o+=' '+P(n[i],n[i+1]);return o;}).join(' ')+(shut?'Z':'')+'" fill="'+fill+'" stroke="'+line+'" stroke-width="'+f(w*k)+'" stroke-linecap="round" stroke-linejoin="round"/>',
      (dx,dy,r,fill,line='none')=>'<circle cx="'+f(x+dx*k)+'" cy="'+f(y+dy*k)+'" r="'+f(r*k)+'" fill="'+fill+'" stroke="'+line+'" stroke-width="'+f(.7*k)+'"/>');
    return behind+'<path d="M'+P(-6,7)+' Q'+P(-6,0)+' '+P(0,0)+' Q'+P(6,0)+' '+P(6,7)+' Z" fill="#fff" fill-opacity="'+(/^[A-Z]{2}$/.test(who)?.95:.5)+'" stroke="'+col+'" stroke-width="1.8" stroke-linejoin="round"/>'+clothes+'<circle cx="'+f(x)+'" cy="'+f(y-4*k)+'" r="'+f(3.3*k)+'" fill="#fff" fill-opacity="'+(/^[A-Z]{2}$/.test(who)?.95:.5)+'" stroke="'+col+'" stroke-width="1.8"/>'+[-1.15,1.15].map(e=>'<circle cx="'+f(x+e*k)+'" cy="'+f(y-3.7*k)+'" r="'+(.62*k).toFixed(2)+'" fill="'+ink+'"/>').join('')+hat;
  }
  const bad=kind==='bad',own=kind==='good'?who:'',dot=(dx,dy,r,c,more='')=>'<circle cx="'+f(x+dx*k)+'" cy="'+f(y+dy*k)+'" r="'+f(r*k)+'" fill="'+c+'"'+more+'/>',box=(dx,dy,w,h,r,c)=>'<rect x="'+f(x+dx*k)+'" y="'+f(y+dy*k)+'" width="'+f(w*k)+'" height="'+f(h*k)+'" rx="'+f(r*k)+'" fill="'+c+'"/>';
  // A line and a filled shape; points relative to the middle of the figure: [letter, dx, dy, ...]
  const d=q=>q.map(([l,...n])=>{let o=l;for(let i=0;i<n.length;i+=2)o+=' '+P(n[i],n[i+1]);return o;}).join(' '),line=(q,w=.9,c=ink)=>'<path d="'+d(q)+'" stroke="'+c+'" stroke-width="'+f(w*k)+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',shape=(q,c)=>'<path d="'+d(q)+'Z" fill="'+c+'"/>';
  const stalk=line([['M',0,-7.4],['L',0,-9.6]],1.3,col),eye=(dx,r=1.2)=>dot(dx,-2.1,r,ink),eyes=eye(-2.2)+eye(2.2),smile=line([['M',-2.1,.5],['Q',0,2.4,2.1,.5]]),grin=shape([['M',-2.5,.2],['Q',0,.7,2.5,.2],['Q',2,2.7,0,2.7],['Q',-2,2.7,-2.5,.2]],ink);
  // [on the head, face, before everything]
  const [top,face,over]={
    // Search engines: looks through a magnifying glass
    search:()=>[stalk+dot(0,-10.5,1.3,col),eye(-2.6)+line([['M',-2.9,1.1],['Q',-1.2,2.5,.6,1.5]]),line([['M',4.9,.8],['L',8.6,5]],2.1,ink)+dot(2.6,-1.8,3.5,'#e0f2fe',' stroke="'+ink+'" stroke-width="'+f(1.1*k)+'"')+dot(2.6,-1.6,1.7,ink)+dot(3.2,-2.3,.55,'#fff')],
    // AI search engines: a spark on the head, eyes that look up at it
    ai_search:()=>[line([['M',0,-7.4],['L',0,-8.4]],1.3,col)+shape([['M',0,-13.6],['Q',.6,-10.8,3.4,-10.2],['Q',.6,-9.6,0,-6.8],['Q',-.6,-9.6,-3.4,-10.2],['Q',-.6,-10.8,0,-13.6]],'#f59e0b'),[-2.2,2.2].map(a=>dot(a,-2.2,1.7,ink)+dot(a+.3,-2.9,.65,'#fff')).join('')+line([['M',-1.4,1.1],['Q',0,2.2,1.4,1.1]]),''],
    // AI assistants: a headset, talking
    ai_user:()=>[line([['M',-8,-3],['Q',-8,-10.6,0,-10.6],['Q',8,-10.6,8,-3]],1.5,ink),eyes+grin,box(-10.2,-4.4,3.4,6.4,1.5,ink)+box(6.8,-4.4,3.4,6.4,1.5,ink)+line([['M',-8.6,2],['Q',-8.4,6.4,-3.4,6.4]],1.1)+dot(-2.6,6.4,1.4,ink)],
    // AI training: a student with a cap and glasses
    ai_training:()=>['',eye(-2.3,.9)+eye(2.3,.9)+[-2.3,2.3].map(a=>dot(a,-2.1,1.95,'none',' stroke="'+ink+'" stroke-width="'+f(.75*k)+'"')).join('')+line([['M',-.4,-2.1],['L',.4,-2.1]],.75)+line([['M',-1.6,1.4],['Q',0,2.5,1.6,1.4]]),shape([['M',-4.6,-8.6],['L',4.6,-8.6],['L',4.6,-6.2],['Q',0,-5,-4.6,-6.2]],ink)+shape([['M',0,-12.8],['L',9.4,-9.4],['L',0,-6.4],['L',-9.4,-9.4]],ink)+line([['M',0,-9.6],['L',7,-8.6],['L',7,-5]],.8,'#f59e0b')+dot(7,-4.4,1.1,'#f59e0b')],
    // SEO & marketing: a rising chart on the head, and a wink
    seo:()=>[box(-5.4,-10,2.8,3,.5,col)+box(-1.4,-11.8,2.8,5,.5,col)+box(2.6,-13.6,2.8,7,.5,col),eye(-2.2,1.3)+line([['M',1,-1.8],['Q',2.3,-3.3,3.6,-1.8]],1)+line([['M',-2.2,.7],['Q',.6,2.9,2.7,-.1]],1),''],
    // Social previews: in love
    social:()=>[stalk+heart(0,-10.9,1.5),heart(-2.3,-2.1,.95)+heart(2.3,-2.1,.95)+grin,''],
    // Services & monitors: sends a signal, with a heartbeat for a mouth
    service:()=>[stalk+dot(0,-10.1,1.2,col)+[1,-1].map(m=>line([['M',2.4*m,-11.9],['Q',3.5*m,-10.1,2.4*m,-8.3]],1.1,col)+line([['M',4.5*m,-13.2],['Q',6.4*m,-10.1,4.5*m,-7.9]],1.1,col)).join(''),box(-3.2,-3.4,1.9,2.4,.6,ink)+box(1.3,-3.4,1.9,2.4,.6,ink)+line([['M',-3.9,1.4],['L',-1.7,1.4],['L',-.8,-.1],['L',.5,2.6],['L',1.4,1.4],['L',3.9,1.4]],.85),'']
  }[own]?.()||[stalk+dot(0,-10.5,1.3,col),eyes+(bad?line([['M',-3.7,-4.6],['L',-1.3,-3.4],['M',3.7,-4.6],['L',1.3,-3.4]])+line([['M',-2,1.9],['Q',0,.6,2,1.9]]):smile),''];
  function heart(dx,dy,q){return shape([['M',dx,dy+1.7*q],['C',dx-2.9*q,dy-.4*q,dx-1.5*q,dy-2.4*q,dx,dy-.8*q],['C',dx+1.5*q,dy-2.4*q,dx+2.9*q,dy-.4*q,dx,dy+1.7*q]],'#e11d48');}
  return top+box(-9.2,-3.6,2.4,5,1,col)+box(6.8,-3.6,2.4,5,1,col)+box(-7.2,-7.6,14.4,13,3.2,col)+'<rect x="'+f(x-5.1*k)+'" y="'+f(y-5.6*k)+'" width="'+f(10.2*k)+'" height="'+f(8.8*k)+'" rx="'+f(2.2*k)+'" fill="#fff" fill-opacity=".95"/>'+face+over;
}

// Name, flag and country, kind, requests
// The country of a visitor, for its clothes, and where its flag is
function orbitLand(r){const c=figures.get(r?.ip)?.country;return /^[A-Za-z]{2}$/.test(c||'')?c.toUpperCase():'';}
const orbitFlag=cc=>flagPath+cc.toLowerCase()+'.svg';
function orbitTip(e){const f=figures.get(e.rec?.ip)||{},[name,col]=KINDS[e.g.k],cc=/^[A-Za-z]{2}$/.test(f.country||'')?f.country:'';
  return '<div><b>'+escapeHtml(f.name||name)+'</b></div>'+(cc?'<div class="bo-geo"><img src="'+escapeHtml(flagPath+cc.toLowerCase())+'.svg" width="20" height="15" alt=""> '+escapeHtml(cc.toUpperCase())+'</div>':'')
    +'<div><i style="background:'+col+'"></i>'+escapeHtml(i18n.format('{n} requests',{n:num(f.requests||1)}))+'</div>'+(f.blocked?'<div>'+escapeHtml(i18n.text('Blocked'))+'</div>':'');}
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
.bo-stage{position:relative;height:360px;margin:6px 0 8px;overflow:hidden;border-radius:8px;cursor:grab;touch-action:pan-y;user-select:none;-webkit-user-select:none}.bo-stage.on{cursor:grab;touch-action:none;box-shadow:inset 0 0 0 1.5px #007F79}.bo-stage.drag{cursor:grabbing}.bo-stage.lift{cursor:ns-resize}.bo-stage:focus{outline:0}.bo-stage:focus-visible{outline:2px solid #007F79;outline-offset:1px}
.bo-geo{display:flex;align-items:center;gap:6px}.bo-floor text{font-family:'Arial Black','Helvetica Neue',Impact,Arial,sans-serif;font-weight:900}
.bo-box .bo-stage svg.bo-floor,.bo-box .bo-stage svg.bo-face{position:absolute;left:0;top:0;max-width:none;transform-origin:0 0;overflow:visible;pointer-events:none}
.bo-sound{position:absolute;left:8px;bottom:6px;display:flex;align-items:center;justify-content:center;gap:6px;min-width:36px;height:36px;padding:0 8px;font-family:inherit;font-size:12px;font-weight:600;border:1px solid #cfd8e1;border-radius:8px;background:rgba(255,255,255,.92);color:#52606d;cursor:pointer}.bo-sound[hidden]{display:none}.bo-sound:hover,.bo-sound.on{color:#007F79;border-color:#007F79}.bo-sound:focus-visible{outline:2px solid #007F79;outline-offset:1px}
.bo-stage canvas,.bo-stage .bo-svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.bo-hint{position:absolute;right:8px;bottom:6px;max-width:calc(100% - 16px);padding:2px 8px;border-radius:5px;background:rgba(255,255,255,.88);color:#52606d;font-size:11.5px;pointer-events:none}.bo-stage:not(.on) .bo-hint{opacity:0;transition:opacity .15s}.bo-stage:hover .bo-hint,.bo-stage:focus-visible .bo-hint,.bo-stage.paused .bo-hint{opacity:1}.bo-stage.paused .bo-hint{background:#0b2d4f;color:#fff}@media(hover:none){.bo-stage .bo-hint{opacity:1}}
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
window.BotsOrbit={version:'1.6.0',kinds:KINDS,config:CONFIG,get stage(){return STATE.orb;},draw(root,data){
  const first=!last;last={root,data};paint();
  if(first)new ResizeObserver(()=>{clearTimeout(timer);timer=setTimeout(()=>{const w=last.root.querySelector('.bo-box')?.clientWidth;if(w&&w!==width)paint();},120);}).observe(root);
}};
})();

/* Bots around your website 0.4.0: 2D, real robot faces, zoom, labels you can drag
   https://github.com/dzaal/bots-around-your-website · MIT License · Copyright (c) 2026 Dirk Zaal
   BotsOrbit.draw(element, data) draws it; call it again with new data and the figures come and go. */
(function(){'use strict';
const NS='http://www.w3.org/2000/svg';let svgSeq=0,screenshot='';
const mk=(tag,attrs,text)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs||{}))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;return n;};
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined&&text!==null)n.textContent=String(text);if(cls)n.className=cls;return n;};
const fx=v=>Number(v).toFixed(1),number=n=>Number(n).toLocaleString('en'),tr=s=>s,clock=t=>new Date(t*1000).toLocaleTimeString('en',{hour:'2-digit',minute:'2-digit'});
const latestShot=()=>null,shotUrl=()=>screenshot;
const cfg={flags:'flags/'};
const trf=(s,v)=>s.replace(/\{(\w+)\}/g,(m,k)=>v[k]??m);
const mapCountryName=code=>{try{return new Intl.DisplayNames(['en'],{type:'region'}).of(code)||code;}catch(e){return code;}};
const overviewMixIcon=kind=>{const s=mk('svg',{viewBox:'0 0 24 24',width:34,height:34});appendBotCharacter(s,12,14,{good:'#047857',human:'#1d4ed8',bad:'#6d28d9'}[kind],'#fff',{good:'search',human:'visitors',bad:'tool'}[kind],kind==='bad');return s;};

const BOT_GROUPS={
    // [label, color, eyeColor, sizeOffset]
    // Purple family — bad bots, darkest to lightest
    password_guessers:['Password guessers','#4c1d95','#ffffff',1],
    headless:['Headless browsers','#5b21b6','#ffffff',-1],
    ai_training:['AI training','#6d28d9','#ffffff',0],
    tool:['Attack & scan tools','#7c3aed','#ffffff',1],
    imitation:['Browser imitation','#8b5cf6','#ffffff',0],
    library:['HTTP libraries','#a78bfa','#2e1065',-2],
    // Green family — good bots, darkest to lightest
    ai_search:['AI search engines','#065f46','#ffffff',1],
    search:['Search engines','#047857','#ffffff',1],
    seo:['SEO & marketing','#0d9488','#ffffff',0],
    social:['Social previews','#0891b2','#ffffff',-1],
    ai_user:['AI assistants','#10b981','#ffffff',0],
    service:['Services & monitors','#34d399','#1e293b',-1],
    // Blue family — visitors and neutral
    visitors:['Visitors','#1d4ed8','#ffffff',2],
    empty:['Empty user agent','#3b82f6','#ffffff',-2],
    other:['Other bots','#60a5fa','#1e293b',0],
    // Addresses the customer API gives without a kind of bot
    unknown:['Kind unknown','#94a3b8','#1e293b',0],
};
const BOT_GROUP_ALIASES={
    login:'password_guessers',xmlrpc:'password_guessers',plesk_login:'password_guessers',brute_force:'password_guessers',bruteforce:'password_guessers','brute-force':'password_guessers',password_guessing:'password_guessers',password_guesser:'password_guessers',
    browser:'visitors',human:'visitors',visitor:'visitors',
    ai:'ai_search',badua:'tool',scan:'tool',rate:'tool',swarm:'tool',fakebot:'imitation',crawler:'seo',noua:'empty',
};
const BOT_ACTIONS={banned:['Banned','#c23946','danger'],challenged:['Challenged','#d18a15','warning'],logged:['Logged','#257de0','info'],watch:['Watched','#6a4ce2','info'],skipped:['Skipped','#64748b','neutral'],unknown:['Recorded','#52623b','neutral']};
function botGroupKey(k){const s=String(k||'other').toLowerCase();return BOT_GROUPS[s]?s:(BOT_GROUP_ALIASES[s]||'other');}
function botTrafficType(key){
    const kind=botGroupKey(key);
    if(kind==='visitors'||kind==='unknown')return 'human';
    return ['ai_search','search','ai_training','ai_user','seo','social','service'].includes(kind)?'good':'bad';
}
function botGroupInfo(k){return BOT_GROUPS[botGroupKey(k)]||BOT_GROUPS.other;}
function flagImg(code){
    const cc=String(code||'').trim().toLowerCase();if(!/^[a-z]{2}$/.test(cc)||!cfg.flags)return null;
    const img=el('img',null,'bo-flag');img.src=cfg.flags+cc+'.svg';img.alt='';img.setAttribute('aria-hidden','true');img.loading='lazy';img.decoding='async';return img;
}
function countryFlag(code){
    const cc=String(code||'').trim().toUpperCase();
    return /^[A-Z]{2}$/.test(cc)?String.fromCodePoint(...[...cc].map(c=>127397+c.charCodeAt(0))):'';
}
function siteShot(u){
    let bestUp=null,bestBefore=null;
    for(const i of (u&&u.incidents)||[])for(const s of i.shots||[]){
        if(s&&s.kind==='up'&&s.id){const k=[s.taken||s.at||0,s.simulated?0:1];if(!bestUp||k[0]>bestUp.k[0]||(k[0]===bestUp.k[0]&&k[1]>bestUp.k[1]))bestUp={s,k};}
        if(s&&s.before&&s.before.id){const k=s.before.taken||0;if(!bestBefore||k>bestBefore.k)bestBefore={s:{id:s.before.id,taken:s.before.taken,kind:'up'},k};}
    }
    // The picture RootPatrol took when monitoring started, when it is newer than the last recovery picture
    const st=u&&u.start_shot&&typeof u.start_shot==='object'&&u.start_shot.id?{id:u.start_shot.id,taken:u.start_shot.taken||0,kind:'up'}:null;
    if(st&&(!bestUp||st.taken>bestUp.k[0]))return st;
    if(bestUp)return bestUp.s;
    if(bestBefore)return bestBefore.s;
    const any=latestShot(u||{});
    return any&&any.s&&any.s.id?any.s:null;
}
function collectBotCircleGroups(b){
    const map=new Map();
    const add=(rawKey,reqs,bots,label)=>{
        const count=Math.max(0,Number(reqs)||0);if(!count)return;
        const key=botGroupKey(rawKey),info=botGroupInfo(key),prev=map.get(key);
        if(prev){prev.requests+=count;prev.bots+=Math.max(0,Number(bots)||0);}
        else map.set(key,{key,label:label||tr(info[0]),color:info[1],eye:info[2],requests:count,bots:Math.max(0,Number(bots)||0)});
    };
    if(Array.isArray(b.groups))for(const g of b.groups){if(g&&typeof g==='object')add(g.group||g.kind||g.key,g.requests??g.count,g.bots,g.label);}
    else if(b.groups&&typeof b.groups==='object')for(const [k,v] of Object.entries(b.groups))add(k,typeof v==='object'&&v?v.requests??v.count:v,typeof v==='object'&&v?v.bots:0);
    if(!map.size&&Array.isArray(b.kinds))for(const k of b.kinds){if(k&&typeof k==='object')add(k.kind,k.requests,k.bots);}
    if(!map.has('password_guessers')&&Number(b.password_guessers)>0)add('password_guessers',b.password_guessers);
    if(!map.has('visitors')&&Number(b.visitors)>0)add('visitors',b.visitors);
    const list=[...map.values()];
    const order=['password_guessers','ai_search','visitors','tool','ai_training','ai_user','search','seo','social','service','imitation','headless','library','empty','other'];
    list.sort((a,c)=>order.indexOf(a.key)-order.indexOf(c.key)||c.requests-a.requests);
    return list;
}
// Keep API-provided subcategories separate from the broader orbit category.
function botSubcategoryDetails(b,incidents,key,blocked){
    const labels=new Set(),known={login:'Password guessing',brute_force:'Brute force',bruteforce:'Brute force',xmlrpc:'XML-RPC abuse',scan:'Vulnerability scanning',badua:'Attack tools',fakebot:'Fake search engine',rate:'Rate limit',swarm:'Distributed bot traffic'};
    const add=value=>{if(typeof value==='string'&&value.trim())labels.add(tr(known[value]||value.trim().slice(0,100)));};
    const entries=Array.isArray(b.groups)?b.groups.slice():Object.entries(b.groups||{}).map(([group,v])=>({group,...(v&&typeof v==='object'?v:{})}));
    const blockedRows=b.blocked?.by_group||b.blocked_summary?.by_group;
    if(blocked&&Array.isArray(blockedRows))entries.push(...blockedRows);
    for(const g of entries){
        if(botGroupKey(g.group||g.kind||g.key)!==key)continue;
        const detail=g.subcategories||g.subtypes||g.rules;
        if(Array.isArray(detail))for(const d of detail)add(typeof d==='string'?d:d?.label||d?.name||d?.rule||d?.key||d?.kind);
        else if(detail&&typeof detail==='object')for(const [k,d] of Object.entries(detail))add(d&&typeof d==='object'?(d.label||d.name||k):k);
    }
    for(const event of incidents){
        if(blocked&&!isConfirmedBlockedEvent(event))continue;
        if(botGroupKey(event.group||event.kind||event.rule)!==key)continue;
        add(event.subcategory||event.subtype);add(event.rule);
    }
    return [...labels].slice(0,12).join(', ');
}
function distributeOrbitLabels(items,cy,minGap,minY,maxY){
    if(!items.length)return;
    items.sort((a,b)=>a.y-b.y);
    if(items.length===1){items[0].y=Math.max(minY,Math.min(maxY,items[0].y));return;}
    const evenStep=(maxY-minY)/(items.length-1);
    if(evenStep>=minGap){for(let i=0;i<items.length;i++)items[i].y=minY+i*evenStep;return;}
    for(let i=1;i<items.length;i++)if(items[i].y-items[i-1].y<minGap)items[i].y=items[i-1].y+minGap;
    const over=items[items.length-1].y-maxY;
    if(over>0){items[items.length-1].y=maxY;for(let i=items.length-2;i>=0;i--)items[i].y=Math.min(items[i].y,items[i+1].y-minGap);}
    if(items[0].y<minY){items[0].y=minY;for(let i=1;i<items.length;i++)items[i].y=Math.max(items[i].y,items[i-1].y+minGap);}
}
function botJitter(seed){
    let h=0;for(let i=0;i<String(seed).length;i++)h=(h*31+String(seed).charCodeAt(i))%2147483647;
    return ((h*48271)%2147483647)/2147483647*2-1;
}
function botCharacterKind(botKey,hostile){
    const key=botGroupKey(botKey);
    return key==='password_guessers'?'hood':(hostile||['tool','imitation','headless','empty','other'].includes(key)?'bad':'generic');
}
function appendBotCharacter(parent,x,y,color,eyeColor,botKey,hostile){
    const kind=botCharacterKind(botKey,hostile);
    if(botKey==='visitors'&&!hostile){
        // A visitor is filled with half transparent white
        parent.append(mk('circle',{cx:fx(x),cy:fx(y-4),r:3.3,fill:'#ffffff','fill-opacity':.5,stroke:color,'stroke-width':1.8,class:'bo-visitor-fill'}));
        parent.append(mk('path',{d:'M'+fx(x-6)+','+fx(y+7)+' Q'+fx(x-6)+','+fx(y)+' '+fx(x)+','+fx(y)+' Q'+fx(x+6)+','+fx(y)+' '+fx(x+6)+','+fx(y+7)+' Z',fill:'#ffffff','fill-opacity':.5,stroke:color,'stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round',class:'bo-visitor-fill'}));
    }else{
        // A robot: rounded square head with antenna and ears, a white face screen with round eyes; good robots smile,
        // bad ones (and every blocked one) frown under angry brows
        const bad=kind!=='generic',ink='#1e293b',f=v=>fx(v);
        parent.append(mk('path',{d:'M'+f(x)+','+f(y-7.4)+' V'+f(y-9.6),fill:'none',stroke:color,'stroke-width':1.3,'stroke-linecap':'round',class:'bo-antenna'}));
        parent.append(mk('circle',{cx:f(x),cy:f(y-10.5),r:1.3,fill:color,stroke:'none',class:'bo-antenna-tip'}));
        parent.append(mk('rect',{x:f(x-9.2),y:f(y-3.6),width:2.4,height:5,rx:1,fill:color,stroke:'none',class:'bo-ear'}),mk('rect',{x:f(x+6.8),y:f(y-3.6),width:2.4,height:5,rx:1,fill:color,stroke:'none',class:'bo-ear'}));
        parent.append(mk('rect',{x:f(x-7.2),y:f(y-7.6),width:14.4,height:13,rx:3.2,fill:color,stroke:'none',class:'bo-head-box bo-character-fill'+(bad?' bo-bad-body':'')}));
        parent.append(mk('rect',{x:f(x-5.1),y:f(y-5.6),width:10.2,height:8.8,rx:2.2,fill:'#ffffff','fill-opacity':.95,stroke:'none',class:'bo-face'}));
        parent.append(mk('circle',{cx:f(x-2.2),cy:f(y-2.1),r:1.2,fill:ink,stroke:'none'}),mk('circle',{cx:f(x+2.2),cy:f(y-2.1),r:1.2,fill:ink,stroke:'none'}));
        if(bad){
            parent.append(mk('path',{d:'M'+f(x-3.7)+','+f(y-4.6)+' l2.4,1.2 M'+f(x+3.7)+','+f(y-4.6)+' l-2.4,1.2',fill:'none',stroke:ink,'stroke-width':.9,'stroke-linecap':'round',class:'bo-angry-eyes'}));
            parent.append(mk('path',{d:'M'+f(x-2)+','+f(y+1.9)+' Q'+f(x)+','+f(y+.6)+' '+f(x+2)+','+f(y+1.9),fill:'none',stroke:ink,'stroke-width':.9,'stroke-linecap':'round'}));
        }else parent.append(mk('path',{d:'M'+f(x-2.1)+','+f(y+.5)+' Q'+f(x)+','+f(y+2.4)+' '+f(x+2.1)+','+f(y+.5),fill:'none',stroke:ink,'stroke-width':.9,'stroke-linecap':'round'}));
    }
}
// While the pointer is over the animation it slowly zooms in (at most 300 %), the view sliding with the pointer;
// leaving zooms back out. The state lives on root, so a refresh every 5 minutes keeps the zoom.
function botZoom(root,svg){
    const W=1100,H=540,MAX=3,z=root._BotZoom||(root._BotZoom={s:1,px:.5,py:.5,tx:.5,ty:.5,over:false});
    const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;if(reduced)return;
    const at=ev=>{const r=svg.getBoundingClientRect();if(!r.width||!r.height)return;z.tx=Math.max(0,Math.min(1,(ev.clientX-r.left)/r.width));z.ty=Math.max(0,Math.min(1,(ev.clientY-r.top)/r.height));};
    svg.addEventListener('click',ev=>{z.over=!z.over;at(ev);});
    svg.addEventListener('pointermove',at);
    let last=0;
    const step=now=>{
        if(!svg.isConnected)return;requestAnimationFrame(step);
        const dt=last?Math.min(.05,(now-last)/1000):0;last=now;if(!dt)return;
        // In: very slowly, about 40 seconds towards the maximum, easing; out: back within a few seconds
        z.s=z.over?Math.min(MAX,z.s+(MAX-z.s)*dt*.045+dt*.006):Math.max(1,z.s+(1-z.s)*dt*1.4-dt*.02);
        z.px+=(z.tx-z.px)*Math.min(1,dt*3);z.py+=(z.ty-z.py)*Math.min(1,dt*3);
        const w=W/z.s,h=H/z.s,x=z.px*(W-w),y=z.py*(H-h);
        svg.setAttribute('viewBox',fx(x)+' '+fx(y)+' '+fx(w)+' '+fx(h));z.view={x,y,w,h,k:1/z.s};
        // Robots grow half as much as the circles: on screen 1+(s-1)/2 times, so each is scaled back around its own spot
        z.bot=(1+(z.s-1)*.5)/z.s;
        for(const g of svg.querySelectorAll('.bo-zoomfix')){const bx=g.dataset.x,by=g.dataset.y;g.setAttribute('transform',z.bot<.999?'translate('+bx+' '+by+') scale('+z.bot.toFixed(4)+') translate('+(-bx)+' '+(-by)+')':'');}
        svg.classList.toggle('is-zoomed',z.s>1.01);
    };
    requestAnimationFrame(step);
}
// Spread refresh transitions over half of the five-minute refresh interval.
const BOT_FLOW_SECONDS=150,BOT_RETIRE_SECONDS=2.6,BOT_RETIRE_DISTANCE=420;
function botAnimationPosition(state,geometry,reduced){
    if(state.phase==='RETIRING'){
        // Fly away from the centre: slow at first, then faster (easeInQuad), fading out on the way
        const progress=Math.min(1,state.elapsed/BOT_RETIRE_SECONDS),distance=BOT_RETIRE_DISTANCE*progress*progress;
        return {x:state.retireX+state.retireDx*distance,y:state.retireY+state.retireDy*distance};
    }
    const target=orbitPoint(geometry.cx,geometry.cy,geometry.innerR,state.initialAngle);
    if(!reduced&&state.nextPhase==='APPROACHING'&&['SPAWNING','APPROACHING'].includes(state.phase)){
        const progress=state.phase==='SPAWNING'?0:Math.min(1,state.elapsed/state.arrivalSeconds);
        return {x:state.spawnX+(target.x-state.spawnX)*progress,y:state.spawnY+(target.y-state.spawnY)*progress};
    }
    return orbitPoint(geometry.cx,geometry.cy,state.radius,state.angle);
}
function createBotAnimationEngine(root){
    const states=new Map(),events=new Map();
    let svg=null,bindings=new Map(),labels=[],geometry=null,last=0,raf=0,hidden=document.hidden;
    const nowTime=()=>typeof performance!=='undefined'&&performance.now?performance.now():Date.now();
    const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const engine={
        states,events,paused:false,
        bind(nextSvg,nextBindings,nextGeometry,retireSpread){
            // Carry disappearing nodes into the replacement SVG for their exit, instead of deleting them on refresh.
            let missingIndex=0;
            for(const [id,state] of states){
                if(nextBindings.has(id)||!bindings.has(id))continue;
                const previous=bindings.get(id);
                if(reduced){states.delete(id);continue;}
                if(state.phase!=='RETIRING'){
                    const point=botAnimationPosition(state,geometry,false),dx=point.x-geometry.cx,dy=point.y-geometry.cy,length=Math.hypot(dx,dy)||1;
                    state.phase='RETIRING';state.elapsed=0;state.retireX=point.x;state.retireY=point.y;state.retireDx=dx/length;state.retireDy=dy/length;
                    const _rSpread=retireSpread!==undefined?retireSpread:BOT_FLOW_SECONDS;
                    const _pairGap=Math.min(BOT_RETIRE_SECONDS,_rSpread/5);
                    state.retireDelay=Math.floor(missingIndex/2)*_pairGap;
                    missingIndex++;
                    previous.node.style.pointerEvents='none';previous.node.setAttribute('tabindex','-1');previous.node.setAttribute('aria-hidden','true');
                }
                nextSvg.append(previous.node);nextBindings.set(id,previous);
            }
            svg=nextSvg;bindings=nextBindings;geometry=nextGeometry;engine.bound=true;
            if(!raf&&!reduced&&typeof requestAnimationFrame==='function')raf=requestAnimationFrame(frame);
            apply();
        },
        setLabels(nextLabels){labels=nextLabels;apply();},
        addEvent(event){
            if(!events.has(event.key))events.set(event.key,{event,started:nowTime(),expires:nowTime()+2800});
        },
        activeEvents(){return [...events.values()].filter(e=>e.expires>nowTime()).map(e=>e.event);},
        destroy(){if(raf&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(raf);raf=0;document.removeEventListener('visibilitychange',onVisibility);states.clear();events.clear();}
    };
    const onVisibility=()=>{hidden=document.hidden;last=0;if(!hidden&&!raf&&!reduced&&typeof requestAnimationFrame==='function')raf=requestAnimationFrame(frame);};
    document.addEventListener('visibilitychange',onVisibility);
    function frame(now){
        if(!root.isConnected){engine.destroy();return;}
        raf=typeof requestAnimationFrame==='function'?requestAnimationFrame(frame):0;
        if(hidden||engine.paused||!geometry){last=now;return;}
        const dt=Math.min(.05,last?Math.max(0,(now-last)/1000):0);last=now;
        if(dt)update(dt,now);
        apply();
    }
    function update(dt,now){
        const g=geometry,walkers=[];
        for(const [id,s] of states){
            const b=bindings.get(id);if(!b){states.delete(id);continue;}
            if(s.phase==='RETIRING'){
                s.elapsed+=dt;s.impact=0;
                const fadeElapsed=Math.max(0,s.elapsed-(s.retireDelay||0));
                s.opacity=Math.max(0,1-fadeElapsed/BOT_RETIRE_SECONDS);
                if(fadeElapsed>=BOT_RETIRE_SECONDS){b.node.remove();b.impact?.remove();states.delete(id);bindings.delete(id);}
                continue;
            }
            if(s.phase==='SPAWNING'){
                s.elapsed+=dt;
                if(s.elapsed>=s.spawnDelay){s.phase=s.nextPhase;s.elapsed=0;s.opacity=1;if(s.phase==='HOSTILE_LOOP')s.radius=s.spawnRadius;}
            }else if(s.phase==='APPROACHING'){
                s.elapsed+=dt;s.radius=s.spawnRadius-(s.spawnRadius-g.innerR)*Math.min(1,s.elapsed/s.arrivalSeconds);
                if(s.elapsed>=s.arrivalSeconds){
                    // Arrive at the assigned place inside this category's arc, without teleporting.
                    s.angle=s.initialAngle;
                    s.radius=g.innerR;s.phase='WALKING';s.elapsed=0;s.pauseUntil=0;
                }
            }else if(s.phase==='TURNING'){
                if(now>=s.turnUntil)s.phase='WALKING';
            }else if(s.phase==='HOSTILE_LOOP'){
                s.elapsed+=dt;
                const hit=g.outerR+s.size*.58,contact=s.approachSeconds,release=contact+.1;
                if(s.elapsed<contact){
                    s.radius=s.spawnRadius-(s.spawnRadius-hit)*(s.elapsed/contact);
                    s.impact=0;
                }else if(s.elapsed<release){
                    s.radius=hit;s.impact=1-(s.elapsed-contact)/.1;
                }else{
                    // Rebound: easeOutCubic, half distance → half speed, quick fade
                    const approachSpeed=(s.spawnRadius-hit)/s.approachSeconds;
                    const reboundDuration=Math.max(.6,Math.min(5,600/Math.max(1,approachSpeed)));
                    const progress=Math.min(1,(s.elapsed-release)/reboundDuration);
                    const eoc=1-(1-progress)*(1-progress)*(1-progress);
                    s.radius=hit+(s.spawnRadius-hit)*eoc;
                    s.opacity=Math.max(0,1-progress*2);s.impact=Math.max(0,1-progress*5);
                    if(progress===1){
                        s.phase='SPAWNING';s.nextPhase='HOSTILE_LOOP';s.elapsed=0;s.opacity=0;
                        s.spawnDelay=.4+Math.random()*4.6;
                        s.approachSeconds=.8+Math.random()*2.2;s.returnSeconds=.9+Math.random()*1.7;
                    }
                }
            }else if(s.phase==='WALKING'){
                if(s.pauseUntil&&now<s.pauseUntil)continue;
                const edge=Math.min(s.angle-s.minAngle,s.maxAngle-s.angle);
                const edgeDistance=Math.max(.02,Math.min(.18,edge));
                const desired=s.direction*s.speed;
                s.velocity+=(desired-s.velocity)*Math.min(1,dt*3.4);
                if(edgeDistance<.16){s.velocity*=Math.max(0,edgeDistance/.16);if(edgeDistance<.035&&now>=s.turnUntil){s.direction*=-1;s.phase='TURNING';s.turnUntil=now+650;s.velocity=0;}}
                s.angle+=s.velocity*dt;
                if(s.angle<s.minAngle){s.angle=s.minAngle;s.direction=1;s.phase='TURNING';s.turnUntil=now+650;}
                if(s.angle>s.maxAngle){s.angle=s.maxAngle;s.direction=-1;s.phase='TURNING';s.turnUntil=now+650;}
                // Spring expanded arc limits back toward the base sector
                if(s.baseMinAngle!==undefined&&s.minAngle<s.baseMinAngle)s.minAngle=Math.min(s.baseMinAngle,s.minAngle+(s.baseMinAngle-s.minAngle)*dt*.5);
                if(s.baseMaxAngle!==undefined&&s.maxAngle>s.baseMaxAngle)s.maxAngle=Math.max(s.baseMaxAngle,s.maxAngle-(s.maxAngle-s.baseMaxAngle)*dt*.5);
                walkers.push(s);
            }
        }
        // A human visitor that reaches an occupied landing spot leaves softly instead
        // of clipping through the robot already standing there.
        for(const visitor of walkers.filter(s=>s.category==='visitors')){
            for(const other of walkers){
                if(other===visitor||other.category==='visitors')continue;
                const distance=Math.hypot(g.innerR*(Math.cos(visitor.angle)-Math.cos(other.angle)),g.innerR*(Math.sin(visitor.angle)-Math.sin(other.angle)));
                if(distance<(visitor.size+other.size)/2+7){
                    const p=botAnimationPosition(visitor,g,false),dx=p.x-g.cx,dy=p.y-g.cy,len=Math.hypot(dx,dy)||1;
                    visitor.phase='RETIRING';visitor.elapsed=0;visitor.retireDelay=0;visitor.retireX=p.x;visitor.retireY=p.y;visitor.retireDx=dx/len;visitor.retireDy=dy/len;visitor.velocity=0;break;
                }
            }
        }
        // When an arriving bot's target spot is occupied → the occupant flies away to make room
        for(const [id,s] of states){
            if(s.phase!=='APPROACHING'||s.elapsed/s.arrivalSeconds<0.5)continue;
            const lx=g.cx+g.innerR*Math.cos(s.initialAngle),ly=g.cy+g.innerR*Math.sin(s.initialAngle);
            for(const walker of walkers){
                if(walker===s||walker.phase==='RETIRING')continue;
                const wx=g.cx+g.innerR*Math.cos(walker.angle),wy=g.cy+g.innerR*Math.sin(walker.angle);
                if(Math.hypot(lx-wx,ly-wy)<(s.size+walker.size)/2+5){
                    const dx=wx-g.cx,dy=wy-g.cy,len=Math.hypot(dx,dy)||1;
                    walker.phase='RETIRING';walker.elapsed=0;walker.retireDelay=0;
                    walker.retireX=wx;walker.retireY=wy;walker.retireDx=dx/len;walker.retireDy=dy/len;walker.velocity=0;break;
                }
            }
        }
        // Predictive separation within each category. Category arcs never overlap.
        for(let i=0;i<walkers.length;i++)for(let j=i+1;j<walkers.length;j++){
            if(walkers[i].category!==walkers[j].category)continue;
            const a=walkers[i],b=walkers[j],predA=a.angle+a.velocity*dt,predB=b.angle+b.velocity*dt;
            const separation=Math.abs(predA-predB)*g.innerR,minimum=(a.width+b.width)/2+10;
            if(separation<minimum&&Math.sign(a.velocity)!==Math.sign(b.velocity)||separation<minimum&&Math.abs(predA-predB)<Math.abs(a.angle-b.angle)){
                const nowMs=nowTime();
                if(nowMs-a.lastTurn>700){a.direction*=-1;a.velocity*=.25;a.lastTurn=nowMs;a.phase='TURNING';a.turnUntil=nowMs+650;}
                if(nowMs-b.lastTurn>700){b.direction*=-1;b.velocity*=.25;b.lastTurn=nowMs;b.phase='TURNING';b.turnUntil=nowMs+650;}
            }
        }
        // Physical overlap repulsion across all walking bots
        for(let i=0;i<walkers.length;i++)for(let j=i+1;j<walkers.length;j++){
            const a=walkers[i],b=walkers[j];
            const ax=g.cx+g.innerR*Math.cos(a.angle),ay=g.cy+g.innerR*Math.sin(a.angle);
            const bx=g.cx+g.innerR*Math.cos(b.angle),by=g.cy+g.innerR*Math.sin(b.angle);
            const dist=Math.hypot(ax-bx,ay-by),minDist=(a.size+b.size)/2+3;
            if(dist>0&&dist<minDist){
                const push=(minDist-dist)/(2*g.innerR),dir=a.angle<=b.angle?1:-1;
                a.angle-=dir*push;b.angle+=dir*push;
                const _exp=0.22;
                if(a.angle<a.minAngle){if(a.baseMinAngle!==undefined)a.minAngle=Math.max(a.baseMinAngle-_exp,a.angle);a.angle=a.minAngle;}else a.angle=Math.min(a.maxAngle,a.angle);
                if(a.angle>a.maxAngle){if(a.baseMaxAngle!==undefined)a.maxAngle=Math.min(a.baseMaxAngle+_exp,a.angle);a.angle=a.maxAngle;}
                if(b.angle<b.minAngle){if(b.baseMinAngle!==undefined)b.minAngle=Math.max(b.baseMinAngle-_exp,b.angle);b.angle=b.minAngle;}else b.angle=Math.min(b.maxAngle,b.angle);
                if(b.angle>b.maxAngle){if(b.baseMaxAngle!==undefined)b.maxAngle=Math.min(b.baseMaxAngle+_exp,b.angle);b.angle=b.maxAngle;}
            }
        }
        for(const e of events.values())if(e.expires<=now)events.delete(e.event.key);
    }
    function apply(){
        if(!svg)return;
        for(const [id,s] of states){
            const b=bindings.get(id);if(!b)continue;
            if(reduced){s.radius=s.nextPhase==='HOSTILE_LOOP'?geometry.outerR+s.size*.58:geometry.innerR;s.opacity=1;}
            const p=botAnimationPosition(s,geometry,reduced);
            const zb=root._BotZoom&&root._BotZoom.bot<.999?root._BotZoom.bot:1;
            b.node.setAttribute('transform','translate('+fx(p.x)+' '+fx(p.y)+')'+(zb<1?' scale('+zb.toFixed(4)+')':''));
            b.node.style.opacity=s.opacity===undefined?1:String(s.opacity);
            b.node.style.visibility=!reduced&&s.phase==='SPAWNING'?'hidden':'visible';
            b.node.dataset.animationState=s.phase;
            if(b.impact)b.impact.style.opacity=String(reduced?0:s.impact||0);
            const wig=b.node.querySelector('.bo-wiggle');
            if(wig){const bob=reduced?0:Math.sin((nowTime()/220)+(s.phase==='WALKING'?s.angle:0))*0.9,scale=Math.max(6,Math.min(22,s.size||12))/12;wig.setAttribute('transform','translate(0 '+fx(bob)+') scale('+fx(scale)+')');}
        }
        // Find the closest currently visible character in this exact category each frame. While zoomed in, a label keeps
        // its place and size on screen (at the edge of the view) and only shows while one of its robots is in view.
        const zv=root._BotZoom&&root._BotZoom.view&&root._BotZoom.view.k<.995?root._BotZoom.view:null;
        const vx=zv?zv.x:0,vy=zv?zv.y:0,vk=zv?zv.k:1,vw=1100*vk,vh=540*vk;
        for(const label of labels){
            let target=null,best=Infinity;
            const P=label.place,lx=vx+label.x*vk,ly=vy+label.y*vk;
            if(label.card&&P)label.card.setAttribute('transform',zv?'translate('+fx(vx)+' '+fx(vy)+') scale('+vk.toFixed(4)+') translate('+fx(P.dx)+' '+fx(P.dy)+')':'translate('+fx(P.dx)+' '+fx(P.dy)+')');
            for(const [id,state] of states){
                if(state.category!==label.key||!id.startsWith(label.ring+':')||state.opacity===0||state.phase==='RETIRING'||state.phase==='SPAWNING')continue;
                const p=botAnimationPosition(state,geometry,reduced);
                if(p.x<vx||p.x>vx+vw||p.y<vy||p.y>vy+vh)continue;
                const distance=Math.hypot(p.x-lx,p.y-ly);
                if(distance<best){best=distance;target={id,p,size:state.size};}
            }
            label.line.style.visibility=target?'visible':'hidden';
            if(label.card){const show=!zv||!!target;label.card.style.visibility=show?'visible':'hidden';label.card.style.pointerEvents=show?'':'none';}
            if(label.marker){label.marker.setAttribute('markerWidth',fx(7*vk));label.marker.setAttribute('markerHeight',fx(7*vk));}
            if(!target)continue;
            // The line leaves the label from the middle of the side nearest to its robot: left, right, top or bottom
            const b0=label.box||{x:label.x-(label.right?0:168),y:label.y-30,w:168,h:60},box={x:vx+b0.x*vk,y:vy+b0.y*vk,w:b0.w*vk,h:b0.h*vk},off=12*vk;
            const sides=[[box.x,box.y+box.h/2,-1,0],[box.x+box.w,box.y+box.h/2,1,0],[box.x+box.w/2,box.y,0,-1],[box.x+box.w/2,box.y+box.h,0,1]];
            let side=sides[0],sideBest=Infinity;
            for(const sd of sides){const d=Math.hypot(target.p.x-(sd[0]+sd[2]*off),target.p.y-(sd[1]+sd[3]*off));if(d<sideBest){sideBest=d;side=sd;}}
            const ex=side[0]+side[2]*off,ey=side[1]+side[3]*off;
            const dx=target.p.x-ex,dy=target.p.y-ey,length=Math.hypot(dx,dy)||1;
            const zb=root._BotZoom&&root._BotZoom.bot<.999?root._BotZoom.bot:1,reach=target.size*.65*zb+3*vk;
            const tx=target.p.x-dx/length*reach,ty=target.p.y-dy/length*reach;
            label.line.setAttribute('points',fx(side[0])+','+fx(side[1])+' '+fx(ex)+','+fx(ey)+' '+fx(tx)+','+fx(ty));
            label.line.dataset.target=target.id;
        }
    }
    return engine;
}
// Visitors land on random places of the top 40% of the inner circle: chosen once per page opening, kept on refresh
const VISITOR_ARC=Math.PI*2*.4;
function visitorSpot(root,q,start){
    const spots=root._VisitorSpots||(root._VisitorSpots=[]);
    while(spots.length<=q)spots.push(.03+.94*Math.random());
    return start+spots[q]*VISITOR_ARC;
}
function syncBotAnimation(root,svg,pendingHeads,cx,cy,innerR,outerR){
    const engine=root._BotAnimation||(root._BotAnimation=createBotAnimationEngine(root));
    const bindings=new Map(),now=typeof performance!=='undefined'&&performance.now?performance.now():Date.now();
    for(const h of pendingHeads){
        const id=h.characterId||h.ringName+':'+h.g.key+':'+h.q, node=h.node;
        const impact=h.ringName==='outer'?mk('path',{d:orbitArcPath(cx,cy,outerR,h.angle-.09,h.angle+.09),class:'bo-shield-impact',opacity:0}):null;
        if(impact)svg.append(impact);
        bindings.set(id,{node,impact,baseX:h.sx,baseY:h.sy});
        let s=engine.states.get(id);
        if(!s||s.phase==='RETIRING'){
            const angle=h.angle,width=h.ringName==='inner'?14:16;
            const inner=h.ringName==='inner',hostile=!h.g.standby&&h.ringName==='outer';
            const _spawnDist=hostile?(370+Math.random()*80):0;
            // Every robot comes from the side where it lands, straight towards the centre (perpendicular to the circle)
            const _in=innerR+360+Math.random()*80;
            // Spread spawn angle across 70 % of the category arc so bots enter from the same side but different spots
            const _arcSpread=(Number.isFinite(h.walkMaxAngle)&&Number.isFinite(h.walkMinAngle))?Math.max(.4,h.walkMaxAngle-h.walkMinAngle)*.7:.6;
            const _spawnAngle=hostile?Math.atan2(h.sin,h.cos):angle+(Math.random()-.5)*_arcSpread;
            const _sx=hostile?(cx+_spawnDist*h.cos):cx+_in*Math.cos(_spawnAngle);
            const _sy=hostile?(cy+_spawnDist*h.sin):cy+_in*Math.sin(_spawnAngle);
            const _baseMin=Number.isFinite(h.walkMinAngle)?h.walkMinAngle:angle-Math.PI*.6,_baseMax=Number.isFinite(h.walkMaxAngle)?h.walkMaxAngle:angle+Math.PI*.6;
            s={id,category:h.botKey,angle,initialAngle:angle,spawnX:_sx,spawnY:_sy,minAngle:_baseMin,maxAngle:_baseMax,baseMinAngle:_baseMin,baseMaxAngle:_baseMax,
                radius:hostile?_spawnDist:inner?530:outerR+7,spawnRadius:hostile?_spawnDist:inner?530:outerR+7,
                innerR,outerR,direction:botJitter(id)>0?1:-1,speed:(.055+Math.abs(botJitter(id+'speed'))*.07),
                velocity:0,width:Math.max(6,Math.min(22,h.size||12)),height:Math.max(6,Math.min(22,h.size||12)),size:h.size||12,rotation:0,opacity:inner||hostile?0:1,
                phase:inner||hostile?'SPAWNING':'STATIC',nextPhase:inner?'APPROACHING':hostile?'HOSTILE_LOOP':'STATIC',
                spawnDelay:engine.bound?Math.random()*1.6:hostile?Math.random()*3:.35+Math.random()*3.4,elapsed:0,arrivalSeconds:.85+Math.random()*2.7,approachSeconds:.8+Math.random()*2.2,returnSeconds:.9+Math.random()*1.7,pauseUntil:0,turnUntil:0,lastTurn:0};
            if(Number.isFinite(h.flowDelay))s.spawnDelay=h.flowDelay;
            engine.states.set(id,s);
        }else{s.size=h.size||s.size||12;s.width=s.height=s.size;s.baseMinAngle=h.walkMinAngle;s.baseMaxAngle=h.walkMaxAngle;s.minAngle=h.walkMinAngle;s.maxAngle=h.walkMaxAngle;s.initialAngle=h.angle;s.angle=Math.max(s.minAngle,Math.min(s.maxAngle,s.angle));}
    }
    for(const [id,s] of engine.states)if(!bindings.has(id))s.missingAt??=now;
    const _ps=root._BotPeriodSwitch;root._BotPeriodSwitch=false;engine.bind(svg,bindings,{cx,cy,innerR,outerR},_ps?3:undefined);
    return engine;
}
function drawBotHead(svg,x,y,color,eyeColor,ring,standby,fly,wiggleDelay,detail,onPick,onHover,blocked,botKey,motion,size){
    const legitimate=ring==='inner',cls='bo-head'+(standby?' is-standby':'')+(fly?' is-incoming':'')+(legitimate?' is-legitimate':'')+(botKey==='visitors'&&ring==='inner'?' is-visitor':'');
    const attrs={class:cls,'data-group':botKey,'data-traffic':ring==='outer'?'bad':botTrafficType(botKey),'data-ring':ring,style:'opacity:0;visibility:hidden;',tabindex:0,role:'button','aria-label':detail};
    if(motion)attrs.style+='--bo-drift-x:'+fx(motion.dx)+'px;--bo-drift-y:'+fx(motion.dy)+'px;';
    attrs['data-character-id']=ring+':'+botKey+':'+String(svg.querySelectorAll('.bo-head').length);
    const g=mk('g',attrs);
    g.append(mk('title',{},detail));
    const wig=mk('g',{class:'bo-wiggle',style:'animation-delay:'+Math.round(wiggleDelay)+'ms'});
    appendBotCharacter(wig,0,0,color,eyeColor,botKey,ring==='outer');
    const scale=Math.max(6,Math.min(22,Number(size)||12))/12;
    wig.setAttribute('transform','scale('+fx(scale)+')');
    g.setAttribute('transform','translate('+fx(x)+' '+fx(y)+')');
    g.append(wig);
    if(onPick){g.addEventListener('click',onPick);g.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();onPick();}});}
    if(onHover){g.addEventListener('mouseenter',ev=>onHover(detail,ev));g.addEventListener('mouseleave',()=>onHover(null));g.addEventListener('focus',ev=>onHover(detail,ev));g.addEventListener('blur',()=>onHover(null));}
    svg.append(g);
    return g;
}
function blockedEventKey(event,index){
    return String(event.id||event.event_id||event.uuid||(
        String(event.at||event.timestamp||'')+'|'+String(event.kind||event.group||event.bot_kind||'')+'|'+String(event.ip||event.name||'')+'|'+String(event.requests||event.count||index)
    ));
}
function isConfirmedBlockedEvent(event){
    if(!event||typeof event!=='object')return false;
    const action=String(event.action||event.status||event.result||'').toLowerCase();
    return event.blocked===true||event.enforced===true||['banned','blocked','denied','rejected','challenged'].includes(action);
}
function collectBlockedEvents(b,incidents){
    const candidates=[];
    for(const node of [b&&b.blocked,b&&b.blocked_summary,b&&b]){
        if(!node||typeof node!=='object')continue;
        for(const key of ['events','recent_events','incidents']){
            if(Array.isArray(node[key]))candidates.push(...node[key]);
        }
    }
    candidates.push(...incidents);
    const seen=new Set(),events=[];
    for(let i=0;i<candidates.length;i++){
        const event=candidates[i];if(!isConfirmedBlockedEvent(event))continue;
        const key=blockedEventKey(event,i);if(seen.has(key))continue;
        seen.add(key);events.push({...event,key,group:botGroupKey(event.group||event.kind||event.bot_kind||event.rule||'other')});
    }
    return events.sort((a,b)=>Number(a.at||a.timestamp||0)-Number(b.at||b.timestamp||0));
}
function orbitPoint(cx,cy,r,angle){return {x:cx+r*Math.cos(angle),y:cy+r*Math.sin(angle)};}
function orbitArcPath(cx,cy,r,start,end){
    const a=orbitPoint(cx,cy,r,start),b=orbitPoint(cx,cy,r,end),large=Math.abs(end-start)>Math.PI?1:0;
    return 'M'+fx(a.x)+','+fx(a.y)+' A'+fx(r)+','+fx(r)+' 0 '+large+' 1 '+fx(b.x)+','+fx(b.y);
}
function drawBlockedEvent(svg,event,cx,cy,outerR,index){
    const angle=-Math.PI/2+(botJitter(event.key)*.78)+index*.37;
    const collisionR=outerR+7,startR=530,returnR=collisionR+(startR-collisionR)*.65*.5/2;
    const hit=orbitPoint(cx,cy,collisionR,angle),start=orbitPoint(cx,cy,startR,angle);
    const tangent=botJitter(event.key+'-tangent')*28;
    const ret=orbitPoint(cx,cy,returnR,angle);
    const color='#7c3aed',eye='#ffffff',delay=index*130;
    const rotation=30+Math.round(Math.abs(botJitter(event.key+'-rotation'))*90);
    const eventG=mk('g',{class:'bo-event','data-event-key':event.key,style:'--bo-event-start-x:'+fx(start.x-hit.x)+'px;--bo-event-start-y:'+fx(start.y-hit.y)+'px;--bo-event-return-x:'+fx(ret.x-hit.x+tangent*(-Math.sin(angle)))+'px;--bo-event-return-y:'+fx(ret.y-hit.y+tangent*Math.cos(angle))+'px;--bo-event-angle:'+fx(angle*180/Math.PI)+'deg;--bo-event-rotation:'+rotation+'deg;animation-delay:'+delay+'ms'});
    eventG.append(mk('title',{},tr('Blocked')+' · '+(event.kind||event.group||tr('Bot'))));
    const character=mk('g',{class:'bo-event-character'}),zoomfix=mk('g',{class:'bo-zoomfix','data-x':fx(hit.x),'data-y':fx(hit.y)});
    appendBotCharacter(zoomfix,hit.x,hit.y,color,eye,event.group,true);
    character.append(zoomfix);eventG.append(character);
    svg.append(eventG);
    const impact=mk('g',{class:'bo-impact','data-event-key':event.key,style:'--bo-impact-color:'+color+';animation-delay:'+(delay+1000)+'ms'});
    impact.append(mk('path',{d:orbitArcPath(cx,cy,outerR,angle-.11,angle+.11),class:'bo-impact-arc'}));
    for(const offset of [-.12,0,.12]){
        const p1=orbitPoint(cx,cy,outerR+9,angle+offset),p2=orbitPoint(cx,cy,outerR+24,angle+offset);
        impact.append(mk('line',{x1:fx(p1.x),y1:fx(p1.y),x2:fx(p2.x),y2:fx(p2.y),class:'bo-impact-line'}));
    }
    impact.append(mk('circle',{cx:fx(hit.x),cy:fx(hit.y),r:8,class:'bo-impact-wave'}));
    svg.append(impact);
}
function drawBotOrbitDiagram(root,orbitCard,data,b,u,incidents){
    const siteGroups=collectBotCircleGroups(b),blk=normalizeBlockedSummary(b,incidents);
    const blockedEvents=collectBlockedEvents(b,incidents);
    const seenEvents=root._BlockedEventKeys instanceof Set?root._BlockedEventKeys:null;
    const newBlockedEvents=[];
    if(seenEvents){
        for(const event of blockedEvents)if(!seenEvents.has(event.key))newBlockedEvents.push(event);
    }else if(root._botsOrbitSimulation)newBlockedEvents.push(...blockedEvents);
    const nextEventKeys=new Set(seenEvents||[]);
    for(const event of blockedEvents)nextEventKeys.add(event.key);
    root._BlockedEventKeys=nextEventKeys;
    const named=Array.isArray(b.named)?b.named.filter(n=>n&&typeof n==='object'&&Number(n.requests)>0):Array.isArray(b.bots)?b.bots.filter(n=>n&&typeof n==='object'&&Number(n.requests)>0):[];
    const topIps=(Array.isArray(b.top_ips)?b.top_ips:[]).filter(ip=>ip&&typeof ip==='object'&&ip.ip);
    for(const incident of incidents)if(incident&&incident.ip&&!topIps.some(ip=>ip.ip===incident.ip))topIps.push(incident);
    // One robot is one address. Its kind comes from the last check, else from its latest incident; without either it is
    // shown under Kind unknown. Its requests: the last check, else the sum of its incidents.
    const ipKind=new Map(),ipRequests=new Map();
    for(const ip of topIps){if(ip.kind&&!ip.action)ipKind.set(ip.ip,ip.kind);if(!ip.action)ipRequests.set(ip.ip,Math.max(0,Number(ip.requests)||0));}
    for(const x of incidents){if(!x||!x.ip)continue;if(x.kind&&!ipKind.has(x.ip))ipKind.set(x.ip,x.kind);}
    for(const x of incidents){if(!x||!x.ip||ipRequests.has(x.ip)&&topIps.some(t=>t.ip===x.ip&&!t.action))continue;ipRequests.set(x.ip,(ipRequests.get(x.ip)||0)+Math.max(1,Number(x.requests)||1));}
    const addrGroup=i=>i.ip&&ipKind.has(i.ip)?botGroupKey(ipKind.get(i.ip)):i.action&&(i.group||i.kind||i.rule)?botGroupKey(i.group||i.kind||i.rule):'unknown';
    const unknownIps=[...new Set(topIps.filter(i=>i.ip&&!isConfirmedBlockedEvent(i)&&addrGroup(i)==='unknown').map(i=>i.ip))];
    if(unknownIps.length&&!siteGroups.some(g=>g.key==='unknown')){const info=botGroupInfo('unknown');siteGroups.push({key:'unknown',label:tr(info[0]),color:info[1],eye:info[2],requests:unknownIps.reduce((s,ip)=>s+(ipRequests.get(ip)||1),0),bots:unknownIps.length});}
    const standby=!siteGroups.length&&!blk.groups.length&&!blockedEvents.length;
    const innerGroups=siteGroups.slice().sort((a,b)=>(a.key==='visitors'?-1:0)-(b.key==='visitors'?-1:0));
    const eventGroups=new Map();
    for(const event of blockedEvents){
        const key=botGroupKey(event.group),info=botGroupInfo(key),prev=eventGroups.get(key);
        if(prev)prev.count+=Math.max(1,Number(event.requests||event.count||event.bots||1));
        else eventGroups.set(key,{key,label:tr(info[0]),color:info[1],eye:info[2],count:Math.max(1,Number(event.requests||event.count||event.bots||1)),standby:false});
    }
    const outerGroups=(blk.groups.length?blk.groups:[...eventGroups.values()]).map(g=>({key:g.key,label:g.key==='visitors'?tr('Blocked browser traffic'):g.label,color:g.color,eye:botGroupInfo(g.key)[2],count:g.count,standby:false}));
    const innerTotal=innerGroups.reduce((s,g)=>s+g.requests,0)||1;
    const outerTotal=outerGroups.reduce((s,g)=>s+g.count,0)||1;
    const shot=siteShot(u),cx=550,cy=270,cardW=176,cardH=110,innerR=126,outerR=204,labelR=244,seq=++svgSeq;
    const svg=mk('svg',{viewBox:'0 0 1100 540',class:'bo-orbit-svg',role:'img','aria-label':tr('Bots around this website')});
    const x0=cx-cardW/2,y0=cy-cardH/2;
    const defs=mk('defs'),clip=mk('clipPath',{id:'bo-clip-'+seq}),grad=mk('linearGradient',{id:'bo-shade-'+seq,x1:0,x2:0,y1:0,y2:1});
    clip.append(mk('rect',{x:x0,y:y0,width:cardW,height:cardH,rx:8}));
    grad.append(mk('stop',{offset:0,'stop-color':'rgba(15,23,42,0)'}),mk('stop',{offset:.56,'stop-color':'rgba(15,23,42,0)'}),mk('stop',{offset:1,'stop-color':'rgba(15,23,42,0.86)'}));
    defs.append(clip,grad);svg.append(defs);
    svg.append(mk('circle',{cx,cy,r:innerR,fill:'none',class:'bo-ring-outline'}));
    svg.append(mk('circle',{cx,cy,r:outerR,fill:'none',class:'bo-ring-outline bo-shield'}));
    if(shot&&shot.id){
        svg.append(mk('image',{x:x0,y:y0,width:cardW,height:cardH,href:shotUrl(shot.id,'full'),preserveAspectRatio:'xMidYMin slice','clip-path':'url(#bo-clip-'+seq+')'}));
        svg.append(mk('rect',{x:x0,y:y0,width:cardW,height:cardH,rx:8,fill:'url(#bo-shade-'+seq+')'}));
        svg.append(mk('rect',{x:x0,y:y0,width:cardW,height:cardH,rx:8,class:'bo-site-border'}));
        svg.append(mk('text',{x:cx,y:y0+cardH-22,'text-anchor':'middle',class:'bo-site-title'},data.website||''));
        svg.append(mk('text',{x:cx,y:y0+cardH-8,'text-anchor':'middle',class:'bo-site-sub'},shot.taken?clock(shot.taken):''));
    }else{
        svg.append(mk('rect',{x:cx-40,y:cy-34,width:80,height:48,rx:6,class:'bo-site-frame'}));
        svg.append(mk('line',{x1:cx-40,x2:cx+40,y1:cy-22,y2:cy-22,class:'bo-site-bar'}));
        svg.append(mk('text',{x:cx,y:cy+32,'text-anchor':'middle',class:'bo-empty-title'},data.website||''));
        svg.append(mk('text',{x:cx,y:cy+49,'text-anchor':'middle',class:'bo-empty-sub'},tr('No cached screenshot')));
    }
    const readout=el('p',standby?tr('Waiting for grouped bot counts from the customer API.'):tr('Click or hover any robot head to inspect its group.'),'bo-readout');
    const balloon=el('div',null,'bo-hover-balloon');balloon.hidden=true;balloon.setAttribute('role','status');
    const showBalloon=(detail,ev,cc)=>{
        if(!detail){balloon.hidden=true;return;}
        balloon.textContent='';const originTag=tr('Origin')+': ';
        String(detail).split('\n').forEach((line,i)=>{if(i)balloon.append(document.createElement('br'));const flag=cc&&line.startsWith(originTag)?flagImg(cc):null;if(flag){balloon.append(originTag,flag,' '+line.slice(originTag.length));}else balloon.append(line);});
        balloon.hidden=false;
        if(ev&&Number.isFinite(ev.clientX)&&Number.isFinite(ev.clientY)){
            const r=orbitCard.getBoundingClientRect();balloon.style.left=Math.max(8,Math.min(r.width-220,ev.clientX-r.left+12))+'px';balloon.style.top=Math.max(8,ev.clientY-r.top-42)+'px';
        }
    };
    const prevHeads=root._BotHeadCounts instanceof Map?root._BotHeadCounts:new Map();
    const nextHeads=new Map();
    const namedByGroup=new Map();
    for(const n of named){const gk=botGroupKey(n.kind||n.group||n.key);const arr=namedByGroup.get(gk)||[];arr.push(n);namedByGroup.set(gk,arr);}
    const leftLabels=[],rightLabels=[],blockedLabels=[],pendingHeads=[];
    // The API names only some addresses (mostly bots). Groups with requests but no named address, such as visitors, share
    // the remaining unique addresses of the last check by their requests: those robots are estimates without an address.
    const namedAddrs=new Set(topIps.filter(i=>i.ip&&!isConfirmedBlockedEvent(i)).map(i=>i.ip)).size;
    const addrPool=Math.max(0,Math.max(0,Number(b.unique_addresses)||0)-namedAddrs);
    const hasAddr=g=>topIps.some(i=>i&&i.ip&&!isConfirmedBlockedEvent(i)&&addrGroup(i)===g.key);
    const noAddrReq=innerGroups.filter(g=>!hasAddr(g)).reduce((t,g)=>t+Math.max(0,Number(g.requests)||0),0);
    const estAddrs=g=>{const r=Math.max(0,Number(g.requests)||0);if(!r)return 0;return addrPool&&noAddrReq?Math.max(1,Math.round(addrPool*r/noAddrReq)):Math.max(1,Math.round(r/4));};
    const collectRing=(items,ringName,baseR,totalVal,startOffset,isBlocked)=>{
        if(!items.length)return;
        // Inner ring: the top 40% of the circle belongs to visitors; the other kinds share the remaining 60%
        const visIdx=ringName==='inner'&&!standby?items.findIndex(g=>g.key==='visitors'):-1;
        const visStart=-Math.PI/2-VISITOR_ARC/2,visEnd=-Math.PI/2+VISITOR_ARC/2,others=items.length-(visIdx>=0?1:0);
        const stepAngle=visIdx>=0?(Math.PI*2-VISITOR_ARC)/Math.max(1,others):(Math.PI*2)/items.length;
        const maxClusterArc=isBlocked?stepAngle*baseR:Math.min(stepAngle*0.72*baseR,baseR*1.12);
        // The other kinds share the rest of the inner ring by their number of robots
        const spans=new Map();
        if(visIdx>=0){
            const headsOf=g=>{const n=new Set(topIps.filter(i=>i&&i.ip&&!isConfirmedBlockedEvent(i)&&addrGroup(i)===g.key).map(i=>i.ip)).size;return Math.max(1,Math.min(60,n||estAddrs(g)));};
            const weights=items.map((g,i)=>i===visIdx?0:headsOf(g)),totW=weights.reduce((a,c)=>a+c,0)||1;let cum=0;
            items.forEach((g,i)=>{if(i===visIdx)return;const span=(Math.PI*2-VISITOR_ARC)*weights[i]/totW;spans.set(g.key,[visEnd+cum+span/2,span]);cum+=span;});
        }
        const countBudget=isBlocked?Math.min(200,totalVal):standby?items.length*6:Math.max(items.length*2,Math.min(72,Math.round(Math.max(16,Math.min(72,totalVal/4)))));
        items.forEach((g,idx)=>{
            const val=isBlocked?g.count:g.requests;
            const relatedIps=(isBlocked?incidents.filter(i=>isConfirmedBlockedEvent(i)):topIps).filter(i=>i&&i.ip&&(isBlocked||!isConfirmedBlockedEvent(i))&&(isBlocked?botGroupKey(i.group||i.kind||i.rule):addrGroup(i))===g.key);
            const groupIps=[...new Map(relatedIps.map(i=>[i.ip,i])).values()].sort((a,b)=>a.ip.localeCompare(b.ip));
            const capacity=isBlocked?Math.min(200,val||2):Math.max(2,Math.floor(maxClusterArc/32));
            const est=!isBlocked&&!standby&&!groupIps.length?estAddrs(g):0;
            const headCount=isBlocked?Math.min(200,val||2):standby?Math.min(6,capacity):Math.min(60,groupIps.length||est);
            const snapKey=ringName+':'+g.key,hadCount=prevHeads.has(snapKey)?prevHeads.get(snapKey):0;
            nextHeads.set(snapKey,headCount);
            const isVis=idx===visIdx;
            const span=spans.get(g.key),gStep=span?span[1]:stepAngle,gCluster=span?gStep*.86*baseR:maxClusterArc;
            const centerAng=isVis?-Math.PI/2:span?span[0]:startOffset+idx*stepAngle;
            const fullSpread=isBlocked&&headCount>10;
            const usedArc=fullSpread?stepAngle*baseR:headCount>1?Math.min(gCluster,(headCount-1)*32):0;
            const stepPx=headCount>1&&!fullSpread?usedArc/(headCount-1):0;
            const clusterSpan=usedArc/baseR;
            const groupNamed=(namedByGroup.get(g.key)||[]).sort((x,y)=>Number(y.requests)-Number(x.requests));
            let sumCos=0,sumSin=0,maxR=baseR;
            for(let q=0;q<headCount;q++){
                const t=headCount===1?0:((q/(headCount-1))-0.5);
                const jitter=botJitter(ringName+':'+g.key+':'+q);
                const ang=isVis?visitorSpot(root,q,visStart):fullSpread?(centerAng-stepAngle/2+(q/headCount)*stepAngle+jitter*0.04):centerAng+t*clusterSpan+jitter*0.018;
                const r=baseR+jitter*6+(stepPx>0&&stepPx<12?((q%2)?1.6:-1.6):0);
                if(r>maxR)maxR=r;
                const cos=Math.cos(ang),sin=Math.sin(ang);
                sumCos+=cos;sumSin+=sin;
                const sx=cx+r*cos,sy=cy+r*sin;
                const drift=ringName==='inner'?{dx:-sin*(6+Math.abs(jitter)*3),dy:cos*(6+Math.abs(jitter)*3)}:null;
                const sample=groupNamed.length?groupNamed[q%groupNamed.length]:null;
                const pct=standby?'':(' ('+Math.max(1,Math.round(val*100/totalVal))+'%)');
                const ringTag=isBlocked?tr('Blocked bots'):tr('Reaching website');
                const ip=groupIps[q]||null;
                const origin=ip?((ip.country||(ip.country_code?mapCountryName(String(ip.country_code).toUpperCase()):'')||tr('Unknown country'))+(ip.city?' · '+ip.city:'')):'';
                const classification=sample&&sample.name?sample.name:g.label;
                const subcategories=botSubcategoryDetails(b,incidents,g.key,isBlocked);
                const detail=standby?(g.label+' · '+ringTag+' · '+tr('Awaiting API details')):(g.label+' · '+ringTag+' · '+number(val)+' '+(isBlocked?tr('bots'):tr('requests'))+pct+'\n'+tr('Classification')+': '+classification+(sample?' ('+number(sample.requests)+' '+tr('requests')+')':'')+(subcategories?'\n'+tr('Subcategories')+': '+subcategories:'')+(origin?'\n'+tr('Origin')+': '+origin:''));
                const estDetail=est&&!isBlocked?(g.label+' · '+ringTag+'\n'+trf('About {n} addresses, {r} requests',{n:number(est),r:number(val)})+'\n'+tr('The API does not give these addresses.')):null;
                const ipDetail=ip&&!isBlocked?(g.label+' · '+ringTag+'\n'+tr('Address')+': '+ip.ip+'\n'+tr('Origin')+': '+origin+'\n'+tr('Requests')+': '+number(ipRequests.get(ip.ip)||ip.requests||0)+(ip.org?'\n'+tr('Network')+': '+ip.org:'')):null;
                const isNew=!root._ResizeRender&&q>=hadCount;
                const flyDist=230+(q%5)*20;
                const sectorHalf=gStep*.46,walkMin=isVis?visStart:centerAng-sectorHalf,walkMax=isVis?visEnd:centerAng+sectorHalf;
                pendingHeads.push({sx,sy,cos,sin,flyDist,isNew,g,ringName,detail:ipDetail||estDetail||detail,flag:ip&&!isBlocked?ip.country_code:null,q,idx,isBlocked,botKey:g.key,motion:drift,angle:ang,characterId:ip?ringName+':'+g.key+':ip:'+ip.ip:null,maxSize:isVis?Math.max(7,Math.min(18,VISITOR_ARC*baseR/Math.max(1,headCount)*1.6)):groupIps.length?Math.max(7,Math.min(18,gCluster/(headCount+1)*.8)):18,walkMinAngle:walkMin,walkMaxAngle:walkMax});
            }
            const mCos=headCount?sumCos/headCount:Math.cos(centerAng),mSin=headCount?sumSin/headCount:Math.sin(centerAng),mAng=Math.atan2(mSin,mCos);
            const c2=Math.cos(mAng),s2=Math.sin(mAng),isRight=c2>=0;
            const ax=cx+(maxR+10)*c2,ay=cy+(maxR+10)*s2;
            // The requests on a label belong to its robots: the requests of those addresses, else the group's requests of the last check
            const addrReq=groupIps.reduce((sum,i)=>sum+(ipRequests.get(i.ip)||Math.max(0,Number(i.requests)||0)),0);
            const target={g,isBlocked,val,addrs:groupIps.length||est,est:!groupIps.length&&est>0,reqs:groupIps.length?addrReq:val,totalVal,ax,ay,lx:ax+(isRight?28:-28),y:ay+(s2*24),isRight};
            // The label counts all of its type (addresses, or blocked bots); a type with nothing to count gets no label
            if((isBlocked?Number(val)||0:target.addrs)>0)(isBlocked?blockedLabels:isRight?rightLabels:leftLabels).push(target);
        });
    };
    collectRing(innerGroups,'inner',innerR,innerTotal,-Math.PI/2,false);
    collectRing(outerGroups,'outer',outerR+7,outerTotal,-Math.PI/2+(outerGroups.length===1?Math.PI*0.72:0.38),true);
    const incomingHeads=pendingHeads.filter(h=>h.isNew);
    // All bots of the same category enter at the same time; categories wave in one after another
    const GROUP_ENTRY_INTERVAL=1.8;
    const categoryOrder=[];
    for(const h of incomingHeads){if(!categoryOrder.includes(h.botKey))categoryOrder.push(h.botKey);}
    const categoryWithinIdx={};
    let inIdx=0;
    const maxInnerHeads=Math.max(1,Math.floor((Math.PI*2*innerR)/22));
    const densityScale=Math.min(1,Math.sqrt(maxInnerHeads/Math.max(1,pendingHeads.filter(h=>h.ringName==='inner').length)));
    for(const h of pendingHeads){
        if(h.isNew){
            const catIdx=Math.max(0,categoryOrder.indexOf(h.botKey));
            const withinIdx=categoryWithinIdx[h.botKey]=(categoryWithinIdx[h.botKey]||0);
            categoryWithinIdx[h.botKey]++;
            h.flowDelay=catIdx*GROUP_ENTRY_INTERVAL+withinIdx*0.15;
            inIdx++;
        }
        const fly=h.isNew&&!h.isBlocked?{dx:h.cos*h.flyDist,dy:h.sin*h.flyDist,delay:h.flowDelay*1000}:null;
        const wigDelay=1050+((h.q*370+h.idx*610)%3400);
        h.size=Math.max(7,Math.min(28,Math.round((Math.min(h.maxSize||18,h.ringName==='inner'?Math.max(8,Math.min(22,18*densityScale)):18)+(botGroupInfo(h.botKey)[3]||0))*1.2)));
        h.node=drawBotHead(svg,h.sx,h.sy,h.g.color,h.g.eye,h.ringName,h.g.standby,fly,wigDelay,h.detail,()=>{readout.textContent=h.detail;},(d,ev)=>showBalloon(d,ev,h.flag),false,h.botKey,h.motion,h.size);
        // A wider, invisible hover area: small visitor figures are easy to hit
        if(h.node&&!h.isBlocked){const wig=h.node.querySelector('.bo-wiggle');(wig||h.node).prepend(mk('circle',{cx:0,cy:0,r:wig?16:18,class:'bo-hit'}));}
    }
    const engine=root._BotAnimation||(root._BotAnimation=createBotAnimationEngine(root));
    for(const event of newBlockedEvents)engine.addEvent(event);
    const activeEvents=(typeof requestAnimationFrame==='function'?engine.activeEvents():newBlockedEvents).slice(0,8);
    activeEvents.forEach((event,index)=>drawBlockedEvent(svg,event,cx,cy,outerR,index));
    const overflow=Math.max(0,engine.activeEvents().length-8);
    root._BlockedEventOverflow=overflow;
    if(overflow)readout.textContent=tr('Blocked events')+': '+number(newBlockedEvents.length)+' · '+number(overflow)+' '+tr('queued');
    syncBotAnimation(root,svg,pendingHeads,cx,cy,innerR,outerR);
    root._BotHeadCounts=nextHeads;
    distributeOrbitLabels(rightLabels,cy,66,38,520);
    distributeOrbitLabels(leftLabels,cy,66,38,400);
    for(const lbl of blockedLabels)lbl.isRight=false;
    distributeOrbitLabels(blockedLabels,cy,66,390,520);
    const labelGroup=mk('g',{class:'bo-orbit-labels'}),labelBindings=[];
    const storageKey='bo-labels:1100x540:'+String(data.website||'');
    if(!(root._BotLabelPositions instanceof Map)){
        root._BotLabelPositions=new Map();
        try{const saved=JSON.parse(window.localStorage.getItem(storageKey)||'[]');if(Array.isArray(saved))for(const [key,value] of saved.slice(0,100))if(typeof key==='string'&&value&&Number.isFinite(value.x)&&Number.isFinite(value.y))root._BotLabelPositions.set(key,value);}catch(e){}
    }
    const labelPositions=root._BotLabelPositions;
    const savePositions=()=>{try{window.localStorage.setItem(storageKey,JSON.stringify([...labelPositions]));}catch(e){}};
    const arrowId='bo-label-arrow-'+seq,arrow=mk('marker',{id:arrowId,viewBox:'0 0 8 8',refX:7,refY:4,markerWidth:7,markerHeight:7,orient:'auto',markerUnits:'userSpaceOnUse'});
    arrow.append(mk('path',{d:'M0 0 L8 4 L0 8 Z',fill:'context-stroke'}));defs.append(arrow);
    for(const lbl of [...rightLabels,...leftLabels,...blockedLabels]){
        const subcategories=botSubcategoryDetails(b,incidents,lbl.g.key,lbl.isBlocked);
        const detail=lbl.g.label+' · '+(lbl.isBlocked?number(lbl.val):(lbl.est?'~':'')+number(lbl.addrs||0)+' '+tr('addresses')+(lbl.est?' ('+tr('estimated')+')':'')+' · '+number(lbl.reqs)+' '+tr('requests'))+(subcategories?'\n'+tr('Subcategories')+': '+subcategories:'');
        const labelCard=mk('g',{class:'bo-label',tabindex:0,role:'group','aria-roledescription':tr('Movable label'),'aria-label':detail});
        labelCard.append(mk('title',{},detail));
        labelCard.addEventListener('mouseenter',ev=>showBalloon(detail,ev));labelCard.addEventListener('mouseleave',()=>showBalloon(null));
        labelCard.addEventListener('focus',ev=>showBalloon(detail,ev));labelCard.addEventListener('blur',()=>showBalloon(null));
        const titleLines=[];let titleLine='';
        for(const word of String(lbl.g.label).split(/\s+/)){if(titleLine&&(titleLine+' '+word).length>15){titleLines.push(titleLine);titleLine=word;}else titleLine+=(titleLine?' ':'')+word;}if(titleLine)titleLines.push(titleLine);
        const cardW=168,cardH=48+titleLines.length*18,cardX=lbl.isRight?924:8,edgeX=lbl.isRight?cardX:cardX+cardW,ly=Math.max(cardH/2+4,Math.min(536-cardH/2,lbl.y));
        const positionKey=(lbl.isBlocked?'outer:':'inner:')+lbl.g.key;
        let position={x:cardX,y:ly};
        const elbowX=lbl.isRight?edgeX-18:edgeX+18;
        const categoryColor=lbl.g.color||botGroupInfo(lbl.g.key)[1];
        const leader=mk('polyline',{points:fx(edgeX)+','+fx(ly)+' '+fx(lbl.ax)+','+fx(lbl.ay),class:'bo-leader',stroke:categoryColor,'marker-end':'url(#'+arrowId+')'});
        labelGroup.append(leader);
        const binding={line:leader,card:labelCard,marker:arrow,place:{dx:0,dy:0},key:lbl.g.key,ring:lbl.isBlocked?'outer':'inner',x:edgeX,y:ly,right:lbl.isRight,box:{x:cardX,y:ly-cardH/2,w:cardW,h:cardH}};
        labelBindings.push(binding);
        const moveTo=(x,y,persist=true)=>{
            position={x:Math.max(4,Math.min(1096-cardW,x)),y:Math.max(cardH/2+4,Math.min(536-cardH/2,y))};
            binding.place={dx:position.x-cardX,dy:position.y-ly};labelCard.setAttribute('transform','translate('+fx(position.x-cardX)+' '+fx(position.y-ly)+')');
            binding.right=position.x+cardW/2>=cx;binding.x=position.x+(binding.right?0:cardW);binding.y=position.y;binding.box={x:position.x,y:position.y-cardH/2,w:cardW,h:cardH};
            if(persist){labelPositions.set(positionKey,{...position});savePositions();}
            engine.setLabels(labelBindings);
        };
        const pointerPosition=ev=>{const p=svg.createSVGPoint();p.x=ev.clientX;p.y=ev.clientY;return p.matrixTransform(svg.getScreenCTM().inverse());};
        let drag=null;
        labelCard.addEventListener('pointerdown',ev=>{if(ev.button!==0)return;const p=pointerPosition(ev);drag={id:ev.pointerId,start:p,origin:{...position}};labelCard.setPointerCapture(ev.pointerId);labelCard.classList.add('is-dragging');showBalloon(null);ev.preventDefault();});
        labelCard.addEventListener('pointermove',ev=>{if(!drag||drag.id!==ev.pointerId)return;const p=pointerPosition(ev),zk=root._BotZoom&&root._BotZoom.view?root._BotZoom.view.k:1;moveTo(drag.origin.x+(p.x-drag.start.x)/zk,drag.origin.y+(p.y-drag.start.y)/zk);ev.preventDefault();});
        const endDrag=()=>{drag=null;labelCard.classList.remove('is-dragging');};
        labelCard.addEventListener('pointerup',endDrag);labelCard.addEventListener('pointercancel',endDrag);labelCard.addEventListener('lostpointercapture',endDrag);
        labelCard.addEventListener('keydown',ev=>{const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[ev.key];if(!delta)return;ev.preventDefault();const step=ev.shiftKey?12:3;moveTo(position.x+delta[0]*step,position.y+delta[1]*step);});
        labelCard.append(mk('rect',{x:cardX,y:ly-cardH/2,width:cardW,height:cardH,rx:8,fill:lbl.isBlocked?'#111827':'#ffffff',stroke:categoryColor,'stroke-width':1.5,class:'bo-label-card'}));
        const icon=mk('g',{transform:'translate('+fx(cardX+26)+' '+fx(ly-4)+') scale(2.47)'});
        appendBotCharacter(icon,0,0,categoryColor,lbl.g.eye,lbl.g.key,!!lbl.isBlocked);labelCard.append(icon);
        const tx=cardX+52,anchor='start';
        const pct=lbl.g.standby?'':Math.max(1,Math.round(lbl.val*100/lbl.totalVal))+'%';
        const ringTag=lbl.isBlocked?tr('Blocked'):tr('On site');
        const titleY=ly-cardH/2+22;
        titleLines.forEach((text,index)=>labelCard.append(mk('text',{x:fx(tx),y:fx(titleY+index*18),'text-anchor':anchor,style:lbl.isBlocked?'fill:#ffffff':'',class:'bo-orbit-label'+(lbl.g.standby?' is-standby':'')},text)));
        labelCard.append(mk('text',{x:fx(tx),y:fx(titleY+titleLines.length*18+2),'text-anchor':anchor,style:lbl.isBlocked?'fill:#e2d5ff':'',class:'bo-orbit-sub'},ringTag+(lbl.g.standby?'':lbl.isBlocked?' · '+pct:' · '+number(lbl.reqs)+' '+tr('requests'))));
        labelCard.append(mk('text',{x:fx(cardX+cardW-10),y:fx(ly-cardH/2+16),'text-anchor':'end',style:'fill:'+(lbl.isBlocked?'#e2d5ff':categoryColor)+';font-size:14px;font-weight:700;font-variant-numeric:tabular-nums'},lbl.isBlocked?number(lbl.val):(lbl.est?'~':'')+number(lbl.addrs||0)));
        const saved=labelPositions.get(positionKey);if(saved)moveTo(saved.x,saved.y,false);
        labelGroup.append(labelCard);
    }
    svg.append(labelGroup);
    engine.setLabels(labelBindings);
    const guide=el('div',null,'bo-character-guide');
    // What each kind of visitor does
    const GUIDE=[
        ['good','Good bots',['Search engine crawling (Google, Bing)','AI search engines and assistants fetching content','Website and uptime monitoring','Link previews on social media','SEO and marketing tools'],'Enter and stay in their own inner arc'],
        ['human','Humans',['Visitors in a normal browser','Customers, readers and you yourself'],'Enter and stay in their own inner arc'],
        ['bad','Bad bots',['Password guessing on login pages','Vulnerability scanning and attack tools','Scraping while pretending to be a browser','Comment, form and SEO spam','Overloading the website (DDoS)'],'Bounce back at the outer shield']];
    for(const [kind,title,does] of GUIDE){
        const item=el('div',null,'bo-character-key is-'+kind);
        const hdr=el('div',null,'bo-character-hdr');
        hdr.append(overviewMixIcon(kind),el('strong',tr(title)+':'));
        const list=el('ul',null,'bo-character-does');
        for(const d of does)list.append(el('li',tr(d)));
        item.append(hdr,list);guide.append(item);
    }
    orbitCard.append(guide);
    const ringLegend=el('div',null,'bo-ring-legend');
    ringLegend.append(el('span',tr('Inner circle: bots reaching the website'),'bo-ring-pill'),el('span',tr('Outer circle: blocked bots'),'bo-ring-pill is-outer'));
    botZoom(root,svg);
    orbitCard.append(svg,balloon,ringLegend,el('p',tr('Drag labels to reposition them. Use arrow keys when a label is focused.'),'bo-label-help'),readout);
    if(standby){
        const note=el('div',null,'bo-wp-coverage-note');
        note.append(el('strong',tr('Waiting for bot group breakdown')),el('p',tr('The inner circle shows visitors and AI search engines reaching your website; the outer circle shows blocked bots such as password guessers. Exact counts appear automatically after the next bot scan cycle.')));
        orbitCard.append(note);
    }
}
function normalizeBlockedSummary(b,incidents){
    const raw=(b.blocked&&typeof b.blocked==='object')?b.blocked:(b.blocked_summary&&typeof b.blocked_summary==='object'?b.blocked_summary:null);
    const groups=[];
    if(raw){
        const list=Array.isArray(raw.by_group)?raw.by_group:(Array.isArray(raw.groups)?raw.groups:null);
        if(list)for(const item of list){if(item&&typeof item==='object'&&Number(item.count??item.bots??item.requests)>0){const k=botGroupKey(item.group||item.kind||item.rule||item.key);const info=botGroupInfo(k);groups.push({key:k,label:item.label||tr(info[0]),color:info[1],count:Number(item.count??item.bots??item.requests)||0});}}
        else if(raw.by_group&&typeof raw.by_group==='object')for(const [k,v] of Object.entries(raw.by_group)){const n=Number(v)||0;if(n>0){const info=botGroupInfo(k);groups.push({key:botGroupKey(k),label:tr(info[0]),color:info[1],count:n});}}
    }
    const merged=new Map();
    for(const g of groups){const prev=merged.get(g.key);if(prev)prev.count+=g.count;else merged.set(g.key,{...g});}
    const sorted=[...merged.values()].sort((a,c)=>c.count-a.count);
    const groupSum=sorted.reduce((s,g)=>s+g.count,0);
    const bannedFromIncidents=incidents.filter(i=>i.action==='banned').reduce((s,i)=>s+Math.max(1,Number(i.bots||1)),0);
    const total=raw&&Number.isFinite(Number(raw.total))?Number(raw.total):(groupSum>0?groupSum:(b.available&&bannedFromIncidents>0?bannedFromIncidents:null));
    const scope=raw&&raw.scope==='server'?'server':(raw&&raw.scope==='site'?'site':null);
    return {total,scope,groups:sorted,fromApi:!!raw};
}

// From the list of figures to what the drawing code works with
function summary(data){
  const groups={},blocked={},named=[],top_ips=[],incidents=[],now=Math.floor(Date.now()/1000);
  (data.figures||[]).forEach((f,i)=>{const id=f.id||f.kind+' '+i,req=Number(f.requests)||1;
    if(f.blocked){(blocked[f.kind]??={group:f.kind,count:0}).count++;incidents.push({id,ip:id,kind:f.kind,action:'banned',at:now-i,requests:req,country_code:f.country});return;}
    const g=groups[f.kind]??={group:f.kind,requests:0,bots:0};g.requests+=req;g.bots++;top_ips.push({ip:id,kind:f.kind,requests:req,country_code:f.country});if(f.name)named.push({kind:f.kind,name:f.name,requests:req});});
  return [{available:true,groups:Object.values(groups),blocked:{by_group:Object.values(blocked)},named,top_ips,unique_addresses:top_ips.length},incidents];
}
const style=document.createElement('style');style.textContent=".bots-orbit{font-family:system-ui,sans-serif;font-size:13px;color:#26321b}\n.bots-orbit .bo-orbit-svg{display:block;width:100%;height:auto;margin:4px auto;overflow:visible;cursor:zoom-in}.bots-orbit .bo-orbit-svg.is-zoomed{cursor:zoom-out}\n.bots-orbit .bo-ring-outline{fill:none;stroke:#cbd5e1;stroke-width:1.15}\n.bots-orbit .bo-site-frame{fill:none;stroke:#94a3b8;stroke-width:1.5}\n.bots-orbit .bo-site-bar{stroke:#cbd5e1;stroke-width:1.5}\n.bots-orbit .bo-site-border{fill:none;stroke:#172846;stroke-width:1.5}\n.bots-orbit .bo-empty-title{font-size:13px;font-weight:700;fill:#172846}\n.bots-orbit .bo-empty-sub{font-size:11px;fill:#64748b}\n.bots-orbit .bo-site-title{font-size:12.5px;font-weight:700;fill:#fff}\n.bots-orbit .bo-site-sub{font-size:10.5px;fill:#cbd5e1}\n.bots-orbit .bo-head{cursor:pointer;transition:opacity .12s ease}\n.bots-orbit .bo-head:hover,.bots-orbit .bo-head:focus-visible{opacity:.82;outline:none}\n.bots-orbit .bo-head.is-standby{opacity:.52}\n.bots-orbit .bo-head.is-legitimate .bo-wiggle{transform-box:fill-box;transform-origin:center;animation:none}\n.bots-orbit .bo-event{transform-box:fill-box;transform-origin:center;animation:boBotCollision 2.7s cubic-bezier(.18,.84,.24,1) both}\n.bots-orbit .bo-event-character{transform-box:fill-box;transform-origin:center;animation:boBotReboundSpin 2.7s cubic-bezier(.18,.84,.24,1) both}\n.bots-orbit .bo-impact{opacity:0;transform-box:fill-box;transform-origin:center;animation:boBotImpact .6s ease-out both}\n.bots-orbit .bo-impact-arc,.bots-orbit .bo-impact-line{fill:none;stroke:var(--bo-impact-color,#dc2626);stroke-linecap:round;vector-effect:non-scaling-stroke}\n.bots-orbit .bo-impact-arc{stroke-width:3}\n.bots-orbit .bo-impact-line{stroke-width:1.5}\n.bots-orbit .bo-impact-wave{fill:none;stroke:var(--bo-impact-color,#dc2626);stroke-width:1.4;opacity:.7;vector-effect:non-scaling-stroke}\n.bots-orbit .bots-orbit-card.is-animation-paused .bo-event,.bots-orbit .bots-orbit-card.is-animation-paused .bo-event-character,.bots-orbit .bots-orbit-card.is-animation-paused .bo-impact,.bots-orbit .bots-orbit-card.is-animation-paused .bo-wiggle{animation-play-state:paused}\n.bots-orbit .bo-orbit-labels{opacity:0;pointer-events:none;animation:boBotLabelsIn .26s ease-out .72s both}\n.bots-orbit .bots-orbit-card{position:relative}\n.bots-orbit .bo-hover-balloon{position:absolute;z-index:5;max-width:250px;padding:8px 10px;border:1px solid #94a3b8;border-radius:7px;background:#172846;color:#fff;box-shadow:0 8px 18px rgba(15,23,42,.22);font-size:11.5px;line-height:1.35;white-space:pre-line;pointer-events:none}\n.bots-orbit .bo-hover-balloon[hidden]{display:none}\n.bots-orbit .bo-ring-legend{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 6px}\n.bots-orbit .bo-ring-pill{display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;background:#f1f5f9;border:1px solid #cbd5e1;font-size:11.5px;font-weight:600;color:#172846}\n.bots-orbit .bo-ring-pill.is-outer{background:#fff6f5;border-color:#f3d0cc;color:#991b1b}\n@keyframes boBotLegitimateMotion{0%{transform:translate(0,0) rotate(-3deg);opacity:.78}50%{transform:translate(var(--bo-drift-x,0px),var(--bo-drift-y,0px)) rotate(3deg);opacity:1}100%{transform:translate(0,0) rotate(-3deg);opacity:.78}}\n@keyframes boBotCollision{0%{transform:translate(var(--bo-event-start-x,0px),var(--bo-event-start-y,0px)) scale(.78);opacity:0}8%{opacity:1}42%{transform:translate(0,0) scale(1);opacity:1}48%{transform:translate(0,0) scale(.65,1.18);opacity:1}54%{transform:translate(0,0) scale(1.18,.65);opacity:1}62%{transform:translate(0,0) scale(1);opacity:1}100%{transform:translate(var(--bo-event-return-x,0px),var(--bo-event-return-y,0px)) scale(.72);opacity:0}}\n@keyframes boBotReboundSpin{0%,38%{transform:rotate(0deg)}100%{transform:rotate(var(--bo-event-rotation,76deg))}}\n@keyframes boBotImpact{0%{opacity:0;transform:scale(.55)}18%{opacity:1;transform:scale(1)}65%{opacity:.85;transform:scale(1.18)}100%{opacity:0;transform:scale(1.42)}}\n@keyframes boBotLabelsIn{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}\n@keyframes boBotBlink{0%,42%,48%,100%{opacity:1}45%{opacity:.42}}\n@media (prefers-reduced-motion:reduce){.bots-orbit .bo-head.is-legitimate,.bots-orbit .bo-event,.bots-orbit .bo-event-character,.bots-orbit .bo-impact,.bots-orbit .bo-orbit-labels{animation:none!important;opacity:1}.bots-orbit .bo-impact{display:none}}\n.bots-orbit .bo-leader{fill:none;stroke-width:1.1;opacity:.75}\n.bots-orbit .bo-orbit-label{font-size:12px;font-weight:700;fill:#172846}\n.bots-orbit .bo-orbit-label.is-standby{fill:#475569}\n.bots-orbit .bo-orbit-sub{font-size:11px;fill:#64748b;font-variant-numeric:tabular-nums}\n.bots-orbit .bo-readout{margin:6px 0 0;padding:8px 10px;border-radius:6px;background:#f8fafc;border:1px solid #e2e8f0;font-size:12.5px;color:#172846}\n@media (prefers-reduced-motion:reduce){.bots-orbit .bo-head.is-incoming,.bots-orbit .bo-wiggle{animation:none}}\n.bots-orbit .bo-shield{stroke:#7c3aed;stroke-width:3}\n.bots-orbit .bo-shield-impact{fill:none;stroke:#b79aff;stroke-width:8;stroke-linecap:round;pointer-events:none;filter:drop-shadow(0 0 5px #7c3aed)}\n.bots-orbit .bo-character-guide{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:16px 0 10px}\n.bots-orbit .bo-character-key{display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:4px;color:#3f7a2f;padding:12px;border-radius:12px;background:#f6faf4;border:1px solid #e2eedc}.bots-orbit .bo-character-key.is-human{background:#f4f7ff;border-color:#dfe6fb}.bots-orbit .bo-character-key.is-bad{background:#f8f5ff;border-color:#e9e1fb}\n.bots-orbit .bo-character-key svg{width:70px;height:64px;margin:0 0 2px}\n.bots-orbit .bo-character-hdr{display:flex;align-items:center;gap:10px;margin-bottom:6px}\n.bots-orbit .bo-character-hdr svg{width:44px;height:40px;margin:0;flex:none}\n.bots-orbit .bo-character-key strong{font-size:18px;font-weight:800;line-height:1.2}\n.bots-orbit .bo-character-key span{font-size:12px;line-height:1.4;color:#526174}\n.bots-orbit .bo-character-does{margin:2px 0 0;padding:0;list-style:none;font-size:12.5px;line-height:1.45;font-weight:600;color:inherit}.bots-orbit .bo-character-does li{margin:0}.bots-orbit .bo-character-does li{padding-left:.9em;text-indent:-.9em}.bots-orbit .bo-character-does li::before{content:'– '}\n.bots-orbit .bo-character-key.is-human{color:#2959ef}@media(max-width:600px){.bots-orbit .bo-character-guide{grid-template-columns:1fr}}\n.bots-orbit .bo-character-key.is-bad{color:#7c3aed}\n@media(max-width:480px){.bots-orbit .bo-character-guide{gap:8px}.bots-orbit .bo-character-key strong{font-size:13px}.bots-orbit .bo-character-key span{font-size:11px}.bots-orbit .bo-character-does{font-size:11px}}\n.bots-orbit .bo-orbit-svg{overflow:hidden}\n.bots-orbit .bo-orbit-labels{pointer-events:auto}\n.bots-orbit .bo-label:focus-visible{outline:none}\n.bots-orbit .bo-label:focus-visible .bo-label-card{stroke-width:3}\n.bots-orbit .bo-label{cursor:grab;touch-action:none;user-select:none;opacity:.6;transition:opacity .15s}\n.bots-orbit .bo-label:hover,.bots-orbit .bo-label:focus-visible,.bots-orbit .bo-label.is-dragging{opacity:1}\n.bots-orbit .bo-label.is-dragging{cursor:grabbing}\n.bots-orbit .bo-orbit-label{font-size:12px}\n.bots-orbit .bo-orbit-sub{font-size:10px}\n.bots-orbit .bo-label-help{font-size:12px;line-height:1.5;color:#526174;margin:6px 0}\n.bots-orbit .bo-shield{stroke:#d5dbe3;stroke-width:2}\n.bots-orbit .bo-event{animation:boBotSoftCollision 1.535s linear both}\n.bots-orbit .bo-event-character{animation:none}\n@keyframes boBotSoftCollision{0%{transform:translate(var(--bo-event-start-x),var(--bo-event-start-y));opacity:0}4%{opacity:1}65.15%{transform:translate(0,0);opacity:1}67.42%{transform:translate(0,0);opacity:1;animation-timing-function:cubic-bezier(0,.55,.45,1)}100%{transform:translate(var(--bo-event-return-x),var(--bo-event-return-y));opacity:0}}\n@media(prefers-reduced-motion:reduce){.bots-orbit .bo-event{animation:none}}\n.bots-orbit .bo-hit{fill:transparent;pointer-events:all}\n.bots-orbit .bo-orbit-svg.is-zoomed{overflow:hidden}\n.bots-orbit .bo-leader{vector-effect:non-scaling-stroke}";document.head.append(style);
window.BotsOrbit={version:'0.4.0',draw(root,data){
  const [b,incidents]=summary(data);screenshot=data.screenshot||'';root.classList.add('bots-orbit');root.querySelector('.bots-orbit-card')?.remove();
  const card=el('section',null,'bots-orbit-card');root.append(card);root._botsOrbitSimulation=true;
  drawBotOrbitDiagram(root,card,{website:data.site},b,screenshot?{incidents:[{shots:[{id:'1',kind:'up',taken:data.taken||0}]}]}:{},incidents);
}};
})();

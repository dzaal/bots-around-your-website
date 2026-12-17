/* Bots around your website 0.3.0: 2D, a live engine: figures arrive, walk and leave
   https://github.com/dzaal/bots-around-your-website · MIT License · Copyright (c) 2026 Dirk Zaal
   BotsOrbit.draw(element, data) draws it; call it again with new data and the figures come and go. */
(function(){'use strict';
const NS='http://www.w3.org/2000/svg';let svgSeq=0,screenshot='';
const mk=(tag,attrs,text)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs||{}))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;return n;};
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined&&text!==null)n.textContent=String(text);if(cls)n.className=cls;return n;};
const fx=v=>Number(v).toFixed(1),number=n=>Number(n).toLocaleString('en'),tr=s=>s,clock=t=>new Date(t*1000).toLocaleTimeString('en',{hour:'2-digit',minute:'2-digit'});
const latestShot=()=>null,shotUrl=()=>screenshot;

const BOT_GROUPS={
    password_guessers:['Password guessers','#7c3aed','#ffffff'],
    ai_search:['AI search engines','#ea580c','#ffffff'],
    visitors:['Visitors','#cbd5e1','#334155'],
    search:['Search engines','#007F79','#ffffff'],
    ai_training:['AI training','#d97706','#ffffff'],
    ai_user:['AI assistants','#fb923c','#334155'],
    tool:['Attack & scan tools','#dc2626','#ffffff'],
    seo:['SEO & marketing','#eab308','#334155'],
    social:['Social previews','#db2777','#ffffff'],
    service:['Services & monitors','#16a34a','#ffffff'],
    imitation:['Browser imitation','#b91c1c','#ffffff'],
    headless:['Headless browsers','#92400e','#ffffff'],
    library:['HTTP libraries','#78350f','#ffffff'],
    empty:['Empty user agent','#94a3b8','#1e293b'],
    other:['Other bots','#64748b','#ffffff'],
};
const BOT_GROUP_ALIASES={
    login:'password_guessers',xmlrpc:'password_guessers',plesk_login:'password_guessers',brute_force:'password_guessers',password_guesser:'password_guessers',
    browser:'visitors',human:'visitors',visitor:'visitors',
    ai:'ai_search',badua:'tool',scan:'tool',rate:'tool',swarm:'tool',fakebot:'imitation',crawler:'seo',noua:'empty',
};
const BOT_ACTIONS={banned:['Banned','#c23946','danger'],challenged:['Challenged','#d18a15','warning'],logged:['Logged','#257de0','info'],watch:['Watched','#6a4ce2','info'],skipped:['Skipped','#64748b','neutral'],unknown:['Recorded','#52623b','neutral']};
function botGroupKey(k){const s=String(k||'other').toLowerCase();return BOT_GROUPS[s]?s:(BOT_GROUP_ALIASES[s]||'other');}
function botGroupInfo(k){return BOT_GROUPS[botGroupKey(k)]||BOT_GROUPS.other;}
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
function distributeOrbitLabels(items,cy,minGap,minY,maxY){
    if(!items.length)return;
    items.sort((a,b)=>a.y-b.y);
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
    if(botKey==='visitors'){
        parent.append(mk('circle',{cx:fx(x),cy:fx(y),r:6,fill:color,stroke:'none',class:'bo-smiley-face bo-character-fill'}));
        parent.append(mk('circle',{cx:fx(x-2.3),cy:fx(y-1),r:1.2,fill:eyeColor,stroke:'none'}),mk('circle',{cx:fx(x+2.3),cy:fx(y-1),r:1.2,fill:eyeColor,stroke:'none'}),mk('path',{d:'M'+fx(x-3)+','+fx(y+2)+' Q'+fx(x)+','+fx(y+4.4)+' '+fx(x+3)+','+fx(y+2),fill:'none',stroke:eyeColor,'stroke-width':1,'stroke-linecap':'round',class:'bo-smiley-mouth'}));
    }else if(kind==='hood'){
        parent.append(mk('path',{d:'M'+fx(x-7)+','+fx(y+6)+' Q'+fx(x-8)+','+fx(y-5)+' '+fx(x)+','+fx(y-8)+' Q'+fx(x+8)+','+fx(y-5)+' '+fx(x+7)+','+fx(y+6)+' Z',fill:color,stroke:'none',class:'bo-hood bo-character-fill'}));
        parent.append(mk('circle',{cx:fx(x),cy:fx(y-1),r:4.2,fill:'#2e1065',stroke:'none'}));
        parent.append(mk('circle',{cx:fx(x-1.6),cy:fx(y-1.5),r:.8,fill:eyeColor,stroke:'none'}),mk('circle',{cx:fx(x+1.6),cy:fx(y-1.5),r:.8,fill:eyeColor,stroke:'none'}));
        parent.append(mk('path',{d:'M'+fx(x+4)+','+fx(y+1)+' h5 m-2,-2 v4',fill:'none',stroke:'#f8d477','stroke-width':1.2,'stroke-linecap':'round',class:'bo-key'}));
    }else if(kind==='bad'){
        parent.append(mk('path',{d:'M'+fx(x-6)+','+fx(y-5)+' l-3,-4 5,2 4,-3 4,3 5,-2-3,4',fill:color,stroke:'none',class:'bo-horns'}));
        parent.append(mk('rect',{x:fx(x-7),y:fx(y-5),width:14,height:12,rx:2.5,fill:color,stroke:'none',class:'bo-bad-body bo-character-fill'}));
        parent.append(mk('path',{d:'M'+fx(x-4)+','+fx(y-1)+' l3,1 M'+fx(x+4)+','+fx(y-1)+' l-3,1',fill:'none',stroke:eyeColor,'stroke-width':1.3,'stroke-linecap':'round',class:'bo-angry-eyes'}));
        parent.append(mk('path',{d:'M'+fx(x-3)+','+fx(y+3)+' h6',fill:'none',stroke:eyeColor,'stroke-width':1,'stroke-linecap':'round'}));
    }else{
        parent.append(mk('rect',{x:fx(x-6),y:fx(y-6),width:12,height:12,rx:2.2,fill:color,stroke:'none',class:'bo-head-box bo-character-fill'}));
        parent.append(mk('circle',{cx:fx(x-2.3),cy:fx(y-1),r:1.35,fill:eyeColor,stroke:'none'}),mk('circle',{cx:fx(x+2.3),cy:fx(y-1),r:1.35,fill:eyeColor,stroke:'none'}));
    }
}
function createBotAnimationEngine(root){
    const states=new Map(),events=new Map();
    let svg=null,bindings=new Map(),geometry=null,last=0,raf=0,hidden=document.hidden;
    const nowTime=()=>typeof performance!=='undefined'&&performance.now?performance.now():Date.now();
    const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const engine={
        states,events,paused:false,
        bind(nextSvg,nextBindings,nextGeometry){
            svg=nextSvg;bindings=nextBindings;geometry=nextGeometry;
            if(!raf&&!reduced&&typeof requestAnimationFrame==='function')raf=requestAnimationFrame(frame);
            apply();
        },
        addEvent(event){
            if(!events.has(event.key))events.set(event.key,{event,started:nowTime(),expires:nowTime()+2800});
        },
        activeEvents(){return [...events.values()].filter(e=>e.expires>nowTime()).map(e=>e.event);},
        destroy(){if(raf&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(raf);raf=0;states.clear();events.clear();}
    };
    const onVisibility=()=>{hidden=document.hidden;last=0;if(!hidden&&!raf&&!reduced&&typeof requestAnimationFrame==='function')raf=requestAnimationFrame(frame);};
    document.addEventListener('visibilitychange',onVisibility);
    function frame(now){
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
            if(s.phase==='SPAWNING'){
                s.elapsed+=dt;
                if(s.elapsed>=s.spawnDelay){s.phase=s.nextPhase;s.elapsed=0;}
            }else if(s.phase==='APPROACHING'){
                s.elapsed+=dt;s.radius=s.spawnRadius-(s.spawnRadius-g.innerR)*Math.min(1,s.elapsed/s.arrivalSeconds);
                if(s.elapsed>=s.arrivalSeconds){
                    const minimum=(s.width+8)+10,others=[...states.values()].filter(other=>other!==s&&other.phase==='WALKING');
                    let target=s.angle,bestScore=-1;
                    const scanStep=Math.max(.08,minimum/g.innerR);
                    for(let angle=s.minAngle+.04;angle<=s.maxAngle-.04;angle+=scanStep/2){
                        const score=others.reduce((min,other)=>Math.min(min,Math.abs(other.angle-angle)*g.innerR),Infinity);
                        if(score>bestScore){bestScore=score;target=angle;}
                    }
                    s.angle=target;
                    s.radius=g.innerR;s.phase='WALKING';s.elapsed=0;s.pauseUntil=0;
                }
            }else if(s.phase==='TURNING'){
                if(now>=s.turnUntil)s.phase='WALKING';
            }else if(s.phase==='HOSTILE_LOOP'){
                s.elapsed+=dt;
                const cycle=2.45,t=s.elapsed%cycle,hit=g.outerR+7;
                if(t<.78)s.radius=s.spawnRadius-(s.spawnRadius-hit)*(t/.78);
                else if(t<.94)s.radius=hit;
                else s.radius=hit+(s.spawnRadius-hit)*Math.min(1,(t-.94)/1.51);
                s.opacity=t>1.92?Math.max(0,1-(t-1.92)/.53):1;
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
                walkers.push(s);
            }
        }
        // Predictive separation: all traffic categories share the same inner-ring space.
        for(let i=0;i<walkers.length;i++)for(let j=i+1;j<walkers.length;j++){
            const a=walkers[i],b=walkers[j],predA=a.angle+a.velocity*dt,predB=b.angle+b.velocity*dt;
            const separation=Math.abs(predA-predB)*g.innerR,minimum=(a.width+b.width)/2+10;
            if(separation<minimum&&Math.sign(a.velocity)!==Math.sign(b.velocity)||separation<minimum&&Math.abs(predA-predB)<Math.abs(a.angle-b.angle)){
                const nowMs=nowTime();
                if(nowMs-a.lastTurn>700){a.direction*=-1;a.velocity*=.25;a.lastTurn=nowMs;a.phase='TURNING';a.turnUntil=nowMs+650;}
                if(nowMs-b.lastTurn>700){b.direction*=-1;b.velocity*=.25;b.lastTurn=nowMs;b.phase='TURNING';b.turnUntil=nowMs+650;}
            }
        }
        for(const e of events.values())if(e.expires<=now)events.delete(e.event.key);
    }
    function apply(){
        if(!svg)return;
        for(const [id,s] of states){
            const b=bindings.get(id);if(!b)continue;
            const p=orbitPoint(geometry.cx,geometry.cy,s.radius,s.angle);
            b.node.setAttribute('transform','translate('+fx(p.x)+' '+fx(p.y)+')');
            b.node.style.opacity=s.opacity===undefined?1:String(s.opacity);
            b.node.dataset.animationState=s.phase;
            const wig=b.node.querySelector('.bo-wiggle');
            if(wig){const bob=Math.sin((nowTime()/220)+(s.phase==='WALKING'?s.angle:0))*0.9,scale=Math.max(4,Math.min(22,s.size||12))/12;wig.setAttribute('transform','translate(0 '+fx(bob)+') scale('+fx(scale)+')');}
        }
    }
    return engine;
}
function syncBotAnimation(root,svg,pendingHeads,cx,cy,innerR,outerR){
    const engine=root._BotAnimation||(root._BotAnimation=createBotAnimationEngine(root));
    const bindings=new Map(),now=typeof performance!=='undefined'&&performance.now?performance.now():Date.now();
    for(const h of pendingHeads){
        const id=h.ringName+':'+h.g.key+':'+h.q, node=h.node;
        bindings.set(id,{node,baseX:h.sx,baseY:h.sy});
        let s=engine.states.get(id);
        if(!s){
            const angle=Math.atan2(h.sy-cy,h.sx-cx),width=h.ringName==='inner'?14:16;
            const inner=h.ringName==='inner',hostile=!h.g.standby&&h.ringName==='outer';
            s={id,category:h.botKey,angle,initialAngle:angle,minAngle:angle-Math.PI*.6,maxAngle:angle+Math.PI*.6,
                radius:inner?outerR+42:(hostile?outerR+42:outerR+7),spawnRadius:inner||hostile?outerR+42:outerR+7,
                innerR,outerR,direction:botJitter(id)>0?1:-1,speed:(.055+Math.abs(botJitter(id+'speed'))*.07),
                velocity:0,width:Math.max(4,Math.min(22,h.size||12)),height:Math.max(4,Math.min(22,h.size||12)),size:h.size||12,rotation:0,opacity:1,
                phase:inner||hostile?'SPAWNING':'STATIC',nextPhase:inner?'APPROACHING':hostile?'HOSTILE_LOOP':'STATIC',
                spawnDelay:1+Math.abs(botJitter(id+'spawn'))*.18,elapsed:0,arrivalSeconds:.7+Math.abs(botJitter(id+'arrival'))*.5,pauseUntil:0,turnUntil:0,lastTurn:0};
            engine.states.set(id,s);
        }else{s.size=h.size||s.size||12;s.width=s.height=s.size;}
    }
    for(const [id,s] of engine.states)if(!bindings.has(id))s.missingAt??=now;
    engine.bind(svg,bindings,{cx,cy,innerR,outerR});
    return engine;
}
function drawBotHead(svg,x,y,color,eyeColor,ring,standby,fly,wiggleDelay,detail,onPick,onHover,blocked,botKey,motion,size){
    const legitimate=ring==='inner',cls='bo-head'+(standby?' is-standby':'')+(fly?' is-incoming':'')+(legitimate?' is-legitimate':'')+(botKey==='visitors'?' is-visitor':'');
    const attrs={class:cls,'data-ring':ring,tabindex:0,role:'button','aria-label':detail};
    if(motion)attrs.style='--bo-drift-x:'+fx(motion.dx)+'px;--bo-drift-y:'+fx(motion.dy)+'px;';
    attrs['data-character-id']=ring+':'+botKey+':'+String(svg.querySelectorAll('.bo-head').length);
    const g=mk('g',attrs);
    g.append(mk('title',{},detail));
    const wig=mk('g',{class:'bo-wiggle',style:'animation-delay:'+Math.round(wiggleDelay)+'ms'});
    appendBotCharacter(wig,0,0,color,eyeColor,botKey,ring==='outer');
    const scale=Math.max(4,Math.min(22,Number(size)||12))/12;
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
        seen.add(key);events.push({...event,key,group:botGroupKey(event.group||event.kind||event.bot_kind||event.rule||'tool')});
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
    const collisionR=outerR+7,startR=collisionR+172+(index%3)*24,returnR=startR+42+(index%2)*18;
    const hit=orbitPoint(cx,cy,collisionR,angle),start=orbitPoint(cx,cy,startR,angle);
    const tangent=botJitter(event.key+'-tangent')*28;
    const ret=orbitPoint(cx,cy,returnR,angle);
    const color=botGroupInfo(event.group)[1],eye=botGroupInfo(event.group)[2],delay=index*130;
    const rotation=30+Math.round(Math.abs(botJitter(event.key+'-rotation'))*90);
    const eventG=mk('g',{class:'bo-event','data-event-key':event.key,style:'--bo-event-start-x:'+fx(start.x-hit.x)+'px;--bo-event-start-y:'+fx(start.y-hit.y)+'px;--bo-event-return-x:'+fx(ret.x-hit.x+tangent*(-Math.sin(angle)))+'px;--bo-event-return-y:'+fx(ret.y-hit.y+tangent*Math.cos(angle))+'px;--bo-event-angle:'+fx(angle*180/Math.PI)+'deg;--bo-event-rotation:'+rotation+'deg;animation-delay:'+delay+'ms'});
    eventG.append(mk('title',{},tr('Blocked')+' · '+(event.kind||event.group||tr('Bot'))));
    const character=mk('g',{class:'bo-event-character'});
    appendBotCharacter(character,hit.x,hit.y,color,eye,event.group,true);
    eventG.append(character);
    svg.append(eventG);
    const impact=mk('g',{class:'bo-impact','data-event-key':event.key,style:'--bo-impact-color:'+color+';animation-delay:'+(delay+390)+'ms'});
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
    const standby=!siteGroups.length&&!blk.groups.length;
    const innerGroups=standby?[
        {key:'ai_search',label:tr('AI search engines'),color:BOT_GROUPS.ai_search[1],eye:BOT_GROUPS.ai_search[2],requests:1,bots:0,standby:true},
        {key:'visitors',label:tr('Visitors'),color:BOT_GROUPS.visitors[1],eye:BOT_GROUPS.visitors[2],requests:1,bots:0,standby:true},
    ]:siteGroups;
    const outerGroups=standby?[
        {key:'password_guessers',label:tr('Password guessers'),color:BOT_GROUPS.password_guessers[1],eye:BOT_GROUPS.password_guessers[2],count:1,standby:true},
    ]:blk.groups.map(g=>({key:g.key,label:g.label,color:g.color,eye:botGroupInfo(g.key)[2],count:g.count,standby:false}));
    const innerTotal=innerGroups.reduce((s,g)=>s+g.requests,0)||1;
    const outerTotal=outerGroups.reduce((s,g)=>s+g.count,0)||1;
    const shot=siteShot(u),cx=380,cy=300,cardW=176,cardH=110,innerR=126,outerR=204,labelR=244,seq=++svgSeq;
    const svg=mk('svg',{viewBox:'0 0 760 600',class:'bo-orbit-svg',role:'img','aria-label':tr('Bots around this website')});
    const x0=cx-cardW/2,y0=cy-cardH/2;
    const defs=mk('defs'),clip=mk('clipPath',{id:'bo-clip-'+seq}),grad=mk('linearGradient',{id:'bo-shade-'+seq,x1:0,x2:0,y1:0,y2:1});
    clip.append(mk('rect',{x:x0,y:y0,width:cardW,height:cardH,rx:8}));
    grad.append(mk('stop',{offset:0,'stop-color':'rgba(15,23,42,0)'}),mk('stop',{offset:.56,'stop-color':'rgba(15,23,42,0)'}),mk('stop',{offset:1,'stop-color':'rgba(15,23,42,0.86)'}));
    defs.append(clip,grad);svg.append(defs);
    svg.append(mk('circle',{cx,cy,r:innerR,fill:'none',class:'bo-ring-outline'}));
    svg.append(mk('circle',{cx,cy,r:outerR,fill:'none',class:'bo-ring-outline'}));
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
    const showBalloon=(detail,ev)=>{
        if(!detail){balloon.hidden=true;return;}
        balloon.textContent=detail;balloon.hidden=false;
        if(ev&&Number.isFinite(ev.clientX)&&Number.isFinite(ev.clientY)){
            const r=orbitCard.getBoundingClientRect();balloon.style.left=Math.max(8,Math.min(r.width-220,ev.clientX-r.left+12))+'px';balloon.style.top=Math.max(8,ev.clientY-r.top-42)+'px';
        }
    };
    const prevHeads=root._BotHeadCounts instanceof Map?root._BotHeadCounts:new Map();
    const nextHeads=new Map();
    const namedByGroup=new Map();
    for(const n of named){const gk=botGroupKey(n.kind);const arr=namedByGroup.get(gk)||[];arr.push(n);namedByGroup.set(gk,arr);}
    const leftLabels=[],rightLabels=[],pendingHeads=[];
    const collectRing=(items,ringName,baseR,totalVal,startOffset,isBlocked)=>{
        if(!items.length)return;
        const countBudget=standby?items.length*6:Math.max(items.length*2,Math.min(72,Math.round(Math.max(16,Math.min(72,totalVal/4)))));
        const stepAngle=(Math.PI*2)/items.length;
        const maxClusterArc=Math.min(stepAngle*0.72*baseR,baseR*1.12);
        items.forEach((g,idx)=>{
            const val=isBlocked?g.count:g.requests;
            const headCount=standby?6:Math.max(2,Math.min(30,Math.round((val/totalVal)*countBudget)));
            const snapKey=ringName+':'+g.key,hadCount=prevHeads.has(snapKey)?prevHeads.get(snapKey):0;
            nextHeads.set(snapKey,headCount);
            const centerAng=startOffset+idx*stepAngle;
            const usedArc=headCount>1?Math.min(maxClusterArc,(headCount-1)*13.5):0;
            const stepPx=headCount>1?usedArc/(headCount-1):0;
            const clusterSpan=usedArc/baseR;
            const groupNamed=(namedByGroup.get(g.key)||[]).sort((x,y)=>Number(y.requests)-Number(x.requests));
            let sumCos=0,sumSin=0,maxR=baseR;
            for(let q=0;q<headCount;q++){
                const t=headCount===1?0:((q/(headCount-1))-0.5);
                const jitter=botJitter(ringName+':'+g.key+':'+q);
                const ang=centerAng+t*clusterSpan+jitter*0.018;
                const r=baseR+jitter*6+(stepPx>0&&stepPx<12?((q%2)?1.6:-1.6):0);
                if(r>maxR)maxR=r;
                const cos=Math.cos(ang),sin=Math.sin(ang);
                sumCos+=cos;sumSin+=sin;
                const sx=cx+r*cos,sy=cy+r*sin;
                const drift=ringName==='inner'?{dx:-sin*(6+Math.abs(jitter)*3),dy:cos*(6+Math.abs(jitter)*3)}:null;
                const sample=groupNamed.length?groupNamed[q%groupNamed.length]:null;
                const pct=standby?'':(' ('+Math.max(1,Math.round(val*100/totalVal))+'%)');
                const ringTag=isBlocked?tr('Blocked bots'):tr('Reaching website');
                const ip=topIps.length?topIps[q%topIps.length]:null;
                const origin=ip?((countryFlag(ip.country_code)||'')+' '+(ip.country||ip.country_code||tr('Unknown country'))+(ip.city?' · '+ip.city:'')):'';
                const classification=sample&&sample.name?sample.name:g.label;
                const detail=standby?(g.label+' · '+ringTag+' · '+tr('Awaiting API details')):(g.label+' · '+ringTag+' · '+number(val)+' '+(isBlocked?tr('bots'):tr('requests'))+pct+'\n'+tr('Classification')+': '+classification+(sample?' ('+number(sample.requests)+' '+tr('requests')+')':'')+'\n'+tr('Origin')+': '+(origin||tr('Not available'))+'\n'+tr('IP address')+': '+(ip?.ip||tr('Not available')));
                const isNew=!root._ResizeRender&&q>=hadCount;
                const flyDist=230+(q%5)*20;
                pendingHeads.push({sx,sy,cos,sin,flyDist,isNew,g,ringName,detail,q,idx,isBlocked,botKey:g.key,motion:drift});
            }
            const mCos=sumCos/headCount,mSin=sumSin/headCount,mAng=Math.atan2(mSin,mCos);
            const c2=Math.cos(mAng),s2=Math.sin(mAng),isRight=c2>=0;
            const ax=cx+(maxR+10)*c2,ay=cy+(maxR+10)*s2;
            const target={g,isBlocked,val,totalVal,ax,ay,lx:ax+(isRight?28:-28),y:ay+(s2*24),isRight};
            (isRight?rightLabels:leftLabels).push(target);
        });
    };
    collectRing(innerGroups,'inner',innerR,innerTotal,-Math.PI/2,false);
    collectRing(outerGroups,'outer',outerR+7,outerTotal,-Math.PI/2+(outerGroups.length===1?Math.PI*0.72:0.38),true);
    const incomingHeads=pendingHeads.filter(h=>h.isNew);
    const staggerStep=incomingHeads.length>1?Math.min(18,620/(incomingHeads.length-1)):0;
    let inIdx=0;
    const maxInnerHeads=Math.max(1,Math.floor((Math.PI*2*innerR)/22));
    const densityScale=Math.min(1,Math.sqrt(maxInnerHeads/Math.max(1,pendingHeads.filter(h=>h.ringName==='inner').length)));
    for(const h of pendingHeads){
        const fly=h.isNew&&!h.isBlocked&&h.ringName!=='inner'?{dx:h.cos*h.flyDist,dy:h.sin*h.flyDist,delay:(inIdx++)*staggerStep}:null;
        const wigDelay=1050+((h.q*370+h.idx*610)%3400);
        h.size=h.ringName==='inner'?Math.max(8,Math.min(22,18*densityScale)):18;
        h.node=drawBotHead(svg,h.sx,h.sy,h.g.color,h.g.eye,h.ringName,h.g.standby,fly,wigDelay,h.detail,()=>{readout.textContent=h.detail;},showBalloon,false,h.botKey,h.motion,h.size);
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
    distributeOrbitLabels(rightLabels,cy,28,28,572);
    distributeOrbitLabels(leftLabels,cy,28,28,572);
    const labelGroup=mk('g',{class:'bo-orbit-labels'});
    for(const lbl of [...rightLabels,...leftLabels]){
        const lx=Math.max(118,Math.min(642,lbl.lx)),ly=lbl.y;
        const elbowX=lbl.isRight?Math.max(lbl.ax+8,lx-12):Math.min(lbl.ax-8,lx+12);
        labelGroup.append(mk('polyline',{points:fx(lbl.ax)+','+fx(lbl.ay)+' '+fx(elbowX)+','+fx(ly)+' '+fx(lx)+','+fx(ly),class:'bo-leader',stroke:lbl.g.color}));
        const swX=lbl.isRight?lx+4:lx-14;
        labelGroup.append(mk('rect',{x:fx(swX),y:fx(ly-5),width:10,height:10,rx:1.8,fill:lbl.g.color,stroke:'none'}));
        labelGroup.append(mk('circle',{cx:fx(swX+3),cy:fx(ly-1),r:1.1,fill:lbl.g.eye,stroke:'none'}),mk('circle',{cx:fx(swX+7),cy:fx(ly-1),r:1.1,fill:lbl.g.eye,stroke:'none'}));
        const tx=lbl.isRight?lx+18:lx-18,anchor=lbl.isRight?'start':'end';
        const pct=lbl.g.standby?'':Math.max(1,Math.round(lbl.val*100/lbl.totalVal))+'%';
        const ringTag=lbl.isBlocked?tr('Blocked'):tr('On site');
        labelGroup.append(mk('text',{x:fx(tx),y:fx(ly-1),'text-anchor':anchor,class:'bo-orbit-label'+(lbl.g.standby?' is-standby':'')},lbl.g.label));
        labelGroup.append(mk('text',{x:fx(tx),y:fx(ly+11),'text-anchor':anchor,class:'bo-orbit-sub'},lbl.g.standby?(ringTag+' · '+tr('Awaiting API details')):(ringTag+' · '+number(lbl.val)+' · '+pct)));
    }
    svg.append(labelGroup);
    const ringLegend=el('div',null,'bo-ring-legend');
    ringLegend.append(el('span',tr('Inner circle: bots reaching the website'),'bo-ring-pill'),el('span',tr('Outer circle: blocked bots'),'bo-ring-pill is-outer'));
    orbitCard.append(svg,balloon,ringLegend,readout);
    if(standby){
        const note=el('div',null,'bo-wp-coverage-note');
        note.append(el('strong',tr('Waiting for bot group breakdown in the customer API')),el('p',tr('The inner circle shows visitors and AI search engines reaching your website; the outer circle shows blocked bots such as password guessers. Exact counts appear automatically once extended in the customer API.')));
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
const style=document.createElement('style');style.textContent=".bots-orbit{font-family:system-ui,sans-serif;font-size:13px;color:#26321b}\n.bots-orbit .bo-orbit-svg{display:block;width:100%;max-width:760px;height:auto;margin:4px auto;overflow:visible}\n.bots-orbit .bo-ring-outline{fill:none;stroke:#cbd5e1;stroke-width:1.15}\n.bots-orbit .bo-site-frame{fill:none;stroke:#94a3b8;stroke-width:1.5}\n.bots-orbit .bo-site-bar{stroke:#cbd5e1;stroke-width:1.5}\n.bots-orbit .bo-site-border{fill:none;stroke:#172846;stroke-width:1.5}\n.bots-orbit .bo-empty-title{font-size:13px;font-weight:700;fill:#172846}\n.bots-orbit .bo-empty-sub{font-size:11px;fill:#64748b}\n.bots-orbit .bo-site-title{font-size:12.5px;font-weight:700;fill:#fff}\n.bots-orbit .bo-site-sub{font-size:10.5px;fill:#cbd5e1}\n.bots-orbit .bo-head{cursor:pointer;transition:opacity .12s ease}\n.bots-orbit .bo-head:hover,.bots-orbit .bo-head:focus-visible{opacity:.82;outline:none}\n.bots-orbit .bo-head.is-standby{opacity:.52}\n.bots-orbit .bo-head.is-legitimate .bo-wiggle{transform-box:fill-box;transform-origin:center;animation:none}\n.bots-orbit .bo-event{transform-box:fill-box;transform-origin:center;animation:boBotCollision 2.7s cubic-bezier(.18,.84,.24,1) both}\n.bots-orbit .bo-event-character{transform-box:fill-box;transform-origin:center;animation:boBotReboundSpin 2.7s cubic-bezier(.18,.84,.24,1) both}\n.bots-orbit .bo-impact{opacity:0;transform-box:fill-box;transform-origin:center;animation:boBotImpact .6s ease-out both}\n.bots-orbit .bo-impact-arc,.bots-orbit .bo-impact-line{fill:none;stroke:var(--bo-impact-color,#dc2626);stroke-linecap:round;vector-effect:non-scaling-stroke}\n.bots-orbit .bo-impact-arc{stroke-width:3}\n.bots-orbit .bo-impact-line{stroke-width:1.5}\n.bots-orbit .bo-impact-wave{fill:none;stroke:var(--bo-impact-color,#dc2626);stroke-width:1.4;opacity:.7;vector-effect:non-scaling-stroke}\n.bots-orbit .bots-orbit-card.is-animation-paused .bo-event,.bots-orbit .bots-orbit-card.is-animation-paused .bo-event-character,.bots-orbit .bots-orbit-card.is-animation-paused .bo-impact,.bots-orbit .bots-orbit-card.is-animation-paused .bo-wiggle{animation-play-state:paused}\n.bots-orbit .bo-orbit-labels{opacity:0;pointer-events:none;animation:boBotLabelsIn .26s ease-out .72s both}\n.bots-orbit .bots-orbit-card{position:relative}\n.bots-orbit .bo-hover-balloon{position:absolute;z-index:5;max-width:250px;padding:8px 10px;border:1px solid #94a3b8;border-radius:7px;background:#172846;color:#fff;box-shadow:0 8px 18px rgba(15,23,42,.22);font-size:11.5px;line-height:1.35;white-space:pre-line;pointer-events:none}\n.bots-orbit .bo-hover-balloon[hidden]{display:none}\n.bots-orbit .bo-ring-legend{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 6px}\n.bots-orbit .bo-ring-pill{display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;background:#f1f5f9;border:1px solid #cbd5e1;font-size:11.5px;font-weight:600;color:#172846}\n.bots-orbit .bo-ring-pill.is-outer{background:#fff6f5;border-color:#f3d0cc;color:#991b1b}\n@keyframes boBotLegitimateMotion{0%{transform:translate(0,0) rotate(-3deg);opacity:.78}50%{transform:translate(var(--bo-drift-x,0px),var(--bo-drift-y,0px)) rotate(3deg);opacity:1}100%{transform:translate(0,0) rotate(-3deg);opacity:.78}}\n@keyframes boBotCollision{0%{transform:translate(var(--bo-event-start-x,0px),var(--bo-event-start-y,0px)) scale(.78);opacity:0}8%{opacity:1}42%{transform:translate(0,0) scale(1);opacity:1}48%{transform:translate(0,0) scale(.65,1.18);opacity:1}54%{transform:translate(0,0) scale(1.18,.65);opacity:1}62%{transform:translate(0,0) scale(1);opacity:1}100%{transform:translate(var(--bo-event-return-x,0px),var(--bo-event-return-y,0px)) scale(.72);opacity:0}}\n@keyframes boBotReboundSpin{0%,38%{transform:rotate(0deg)}100%{transform:rotate(var(--bo-event-rotation,76deg))}}\n@keyframes boBotImpact{0%{opacity:0;transform:scale(.55)}18%{opacity:1;transform:scale(1)}65%{opacity:.85;transform:scale(1.18)}100%{opacity:0;transform:scale(1.42)}}\n@keyframes boBotLabelsIn{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}\n@keyframes boBotBlink{0%,42%,48%,100%{opacity:1}45%{opacity:.42}}\n@media (prefers-reduced-motion:reduce){.bots-orbit .bo-head.is-legitimate,.bots-orbit .bo-event,.bots-orbit .bo-event-character,.bots-orbit .bo-impact,.bots-orbit .bo-orbit-labels{animation:none!important;opacity:1}.bots-orbit .bo-impact{display:none}}\n.bots-orbit .bo-leader{fill:none;stroke-width:1.1;opacity:.75}\n.bots-orbit .bo-orbit-label{font-size:12px;font-weight:700;fill:#172846}\n.bots-orbit .bo-orbit-label.is-standby{fill:#475569}\n.bots-orbit .bo-orbit-sub{font-size:11px;fill:#64748b;font-variant-numeric:tabular-nums}\n.bots-orbit .bo-readout{margin:6px 0 0;padding:8px 10px;border-radius:6px;background:#f8fafc;border:1px solid #e2e8f0;font-size:12.5px;color:#172846}\n@media (prefers-reduced-motion:reduce){.bots-orbit .bo-wm-arc-flow,.bots-orbit .bo-wm-live-pill i,.bots-orbit .bo-head.is-incoming,.bots-orbit .bo-wiggle{animation:none}}";document.head.append(style);
window.BotsOrbit={version:'0.3.0',draw(root,data){
  const [b,incidents]=summary(data);screenshot=data.screenshot||'';root.classList.add('bots-orbit');root.querySelector('.bots-orbit-card')?.remove();
  const card=el('section',null,'bots-orbit-card');root.append(card);root._botsOrbitSimulation=true;
  drawBotOrbitDiagram(root,card,{website:data.site},b,screenshot?{incidents:[{shots:[{id:'1',kind:'up',taken:data.taken||0}]}]}:{},incidents);
}};
})();

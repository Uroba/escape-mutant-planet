(() => {
'use strict';
const TAU = Math.PI * 2, W = 3712, H = 2688, CELL = 64, COLS = W / CELL, ROWS = H / CELL;
const balance=typeof module!=='undefined'?require('./balance.js'):globalThis.PlanetBalance;
const {DAY_LENGTH,ESSENCE,FIRST_ALPHA_WAIT,ALPHA_INTERVAL,ESSENCE_LIFE,ALPHA_RETRY_WAIT,WAVE_TIME,FINAL_KILLS,FINAL_WAIT,
  BOSS_RADIUS,EDGE_WARNING,EDGE_ACTIVE,alphaKills,retryKills,bossPhases,guns,species,zones,levels,buffs,mutations,
  waves,alpha,boss:bossTune,loot,player,evolution,structure}=balance;
const STAGES=zones.length;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
function rng(seed) {
  let n = seed >>> 0;
  return () => {
    n = (n + 0x6D2B79F5) >>> 0;
    let t = Math.imul(n ^ (n >>> 15), n | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const extent=(map,a)=>{
  const i=((a+TAU)%TAU)/TAU*map.edge.length;
  const start=Math.floor(i),f=i-start, blend=f*f*(3-2*f);
  return map.edge[start]*(1-blend)+map.edge[(start+1)%map.edge.length]*blend;
};
function inside(map,x,y,pad=0) {
  const dx=x-W/2,dy=y-H/2;
  const u=dx/(W/2-68),v=dy/(H/2-68);
  return u*u+v*v < (extent(map,Math.atan2(v,u))-pad/(H/2-68))**2;
}
function edgePoint(map,a,inset=0){
  const r=extent(map,a);
  return {x:W/2+Math.cos(a)*(W/2-68)*r*(1-inset),y:H/2+Math.sin(a)*(H/2-68)*r*(1-inset)};
}
function mapFor(seed, index) {
  const random = rng(seed ^ Math.imul(index + 1, 0x95bd4271)), zone = zones[index];
  const start = {x:W/2,y:H/2}, exits = [];
  const shape={edge:Array.from({length:18},()=>.77+random()*.23)};
  const side=random()*TAU;
  if(index<STAGES-1) for(let i=0;i<2;i++){
    exits.push({...edgePoint(shape,(side+i*(2.25+random()*.55))%TAU,.13),to:index+1,open:false});
  }
  const solids = [], decor = [], terrain = [];
  for (let i=0;i<560 && solids.length<zone.count+20;i++) {
    const o = {x:100+random()*(W-200), y:100+random()*(H-200), r:22+random()*29, v:random(), structure:random()<.29};
    if (!inside(shape,o.x,o.y,o.r+36) || dist(o,start)<200 || exits.some(e=>dist(e,o)<125) || solids.some(s=>dist(s,o)<s.r+o.r+108)) continue;
    if(o.structure){
      o.hp=o.max=structure.baseHealth+o.r*structure.radiusHealth+index*structure.sectorHealth;
      o.reactive=o.v>.73;
    }
    solids.push(o);
  }
  for (let i=0;i<2640;i++) {
    const o = {x:random()*W,y:random()*H,v:random(),a:random()*TAU,s:random()};
    if(inside(shape,o.x,o.y,4))decor.push(o);
  }
  if (zone.terrain) for (let i=0;i<13;i++) {
    const o = {x:120+random()*(W-240),y:120+random()*(H-240),r:48+random()*49,v:random()};
    if (inside(shape,o.x,o.y,o.r+20) && dist(o,start)>150 && !exits.some(e=>dist(e,o)<o.r+90)) terrain.push(o);
  }
  const nav = (index===STAGES-1?[17,32,BOSS_RADIUS]:[17,32]).map(radius=>{
    const open = new Uint8Array(COLS*ROWS);
    for (let i=0;i<open.length;i++) {
      const p = node(i);
      open[i] = +inside(shape,p.x,p.y,radius) * +!solids.some(o=>dist(p,o)<o.r+radius);
    }
    return {radius, open, field:new Int16Array(open.length)};
  });
  const edgeSites=Array.from({length:50},(_,i)=>{
    const a=(i/50)*TAU+side;
    const {x,y}=edgePoint(shape,a,.009), tip=edgePoint(shape,a,zone.edge.reach);
    return {x,y,tip,...zone.edge};
  });
  return {index, zone, start, exits, solids, decor, terrain, nav, edgeSites, rubble:[], ...shape};
}
const node = i => ({x:(i%COLS+.5)*CELL,y:(Math.floor(i/COLS)+.5)*CELL});
const cell = p => clamp(Math.floor(p.x/CELL),0,COLS-1)+clamp(Math.floor(p.y/CELL),0,ROWS-1)*COLS;
function neighbors(i) {
  const x=i%COLS;
  return [x>0?i-1:-1,x<COLS-1?i+1:-1,i>=COLS?i-COLS:-1,i<COLS*(ROWS-1)?i+COLS:-1];
}
function fillNav(map, target) {
  for (const {open,field} of map.nav) {
    field.fill(-1);
    let root=cell(target);
    if (!open[root]) {
      let best=Infinity;
      for (let i=0;i<open.length;i++) if (open[i]) {
        const d=dist(node(i),target);
        if (d<best) {best=d;root=i;}
      }
    }
    const queue=[root]; field[root]=0;
    for (let j=0;j<queue.length;j++) for(const next of neighbors(queue[j])) {
      if (next<0 || !open[next] || field[next]>=0) continue;
      field[next]=field[queue[j]]+1; queue.push(next);
    }
  }
}
function segment(ax,ay,bx,by,o,r=o.r) {
  const dx=bx-ax, dy=by-ay, ox=ax-o.x, oy=ay-o.y;
  const a=dx*dx+dy*dy, b=ox*dx+oy*dy, c=ox*ox+oy*oy-r*r;
  if (c<=0) return 0;
  const d=b*b-a*c;
  if (!a || d<0 || b>=0) return Infinity;
  const t=(-b-Math.sqrt(d))/a;
  return t<=1 ? t : Infinity;
}
function clear(map,x,y,r=0) {
  return inside(map,x,y,r) &&
    !map.solids.some(o=>(x-o.x)**2+(y-o.y)**2<(o.r+r)**2);
}
function blocked(map,a,b,r=0) {
  return map.solids.some(o=>segment(a.x,a.y,b.x,b.y,o,o.r+r)<1);
}
function move(map,e,dx,dy,r=e.r) {
  const x=clamp(e.x+dx,r+1,W-r-1), y=clamp(e.y+dy,r+1,H-r-1);
  if (clear(map,x,e.y,r)) e.x=x;
  if (clear(map,e.x,y,r)) e.y=y;
}
const darkness = t => (1-Math.cos(t/DAY_LENGTH*TAU))/2;
const waveFor = elapsed => Math.floor(elapsed/WAVE_TIME)+1;
function create(seed,difficulty) {
  const state = {
    seed,difficulty,tune:levels[difficulty],random:rng(seed),time:0,kills:0,stage:0,since:0,
    mode:'playing',final:null,finalDead:false,result:null,refreshNav:0,
    p:{x:0,y:0,r:13,hp:player.health,max:player.health,extra:0,gun:0,ammo:guns[0][1],reload:0,cool:0,face:0,hurt:0,buffs:buffs.map(()=>0),moving:0,kick:0},
    events:[],message:'Уничтожьте двух альф и соберите их эссенции',msgTime:6
  };
  enter(state,0);
  return state;
}
function enter(s,index) {
  s.stage=index;s.since=s.time;s.map=mapFor(s.seed,index);
  Object.assign(s.p,s.map.start);
  Object.assign(s.p,{bind:0,drag:0,shove:0,vx:0,vy:0,lastMove:-Infinity});
  s.moveAngle=0;s.edgeHazard=null;s.edgePressure=0;s.edgeWait=1.55;
  s.edgeRandom=rng(s.seed^Math.imul(index+1,0x4a81bf53));s.ambushAfter=s.time+waves.ambushFirst;
  s.enemies=[];s.shots=[];s.bolts=[];s.items=[];s.hazards=[];s.births=[];s.fields=[];s.portals=[];
  s.spawner=index?waves.sectorDelay:waves.openingDelay;s.refreshNav=0;s.exitNotice=false;
  s.wave=1;s.essence=0;s.alphaSpawned=0;s.swarmKills=0;s.mini=s.time+FIRST_ALPHA_WAIT;
  s.alphaRetries=[];
  s.finalSummon=null;
  s.kitAfter=s.time+loot.kit.first;s.heartAfter=Math.max(s.heartAfter||0,s.time+loot.heart.first);
  s.lootAfter=s.time;s.lastGunDrop=null;s.untouched=0;
  if(index){
    if(s.map.zone.entryBuff!=null)drop(s,'buff',s.map.zone.entryBuff,s.p.x-64,s.p.y-30,loot.entryLife);
    say(s,s.map.zone.name+' · найдите двух альф',4.5);
  }
}
function say(s,message,duration=3) {s.message=message;s.msgTime=duration;}
function emit(s,type, data={}) {if(s.events.length<240)s.events.push({type,...data});}
function equip(s,i) {Object.assign(s.p,{gun:i,ammo:guns[i][1],reload:0,cool:.12});}
function gunDrop(s, newest=false, avoid=null) {
  const valid=guns.map((g,i)=>({g,i})).filter(({g,i})=>i!==s.p.gun && g[10]<=s.stage && (newest?g[10]===s.stage:i>0));
  const fallback=valid.length?valid:guns.map((g,i)=>({g,i})).filter(({g,i})=>g[10]<=s.stage&&i!==s.p.gun);
  const varied=fallback.filter(({i})=>i!==avoid);
  const pool=varied.length?varied:fallback;
  return pool[Math.floor(s.random()*pool.length)].i;
}
function drop(s,kind,id,x,y,life=loot.defaultLife) {
  if(s.items.length>=loot.capacity) {
    if(kind!=='essence')return false;
    const spare=s.items.findIndex(o=>o.kind!=='essence');
    if(spare>=0)s.items.splice(spare,1);
  }
  if(!clear(s.map,x,y,20)) {
    const origin={x,y};
    for(let i=0;i<24;i++) {
      const a=i*2.39996, r=22+Math.floor(i/4)*15;
      x=origin.x+Math.cos(a)*r; y=origin.y+Math.sin(a)*r;
      if(clear(s.map,x,y,20)) break;
    }
    if(!clear(s.map,x,y,20)) return false;
  }
  s.items.push({kind,id,x,y,life}); return true;
}
function pickup(s,dt) {
  const p=s.p;
  for (const i of s.items) {
    i.life-=dt;
    if(i.life<=0){
      if(i.kind==='essence'){
        s.alphaRetries.push({index:i.id,ready:s.time+ALPHA_RETRY_WAIT,start:s.swarmKills});
        say(s,'Эссенция рассеялась · вызовите альфу заново',3.5);
      }
      continue;
    }
    const magnetic=i.kind==='buff'&&p.buffs[5]>0;
    const d=dist(i,p), pull=i.kind==='essence'?loot.essencePull:magnetic?loot.magnetPull:i.kind==='buff'?loot.buffPull:0;
    const {x,y}=i;
    if(d<pull && d>24 && !blocked(s.map,i,p,3))move(s.map,i,(p.x-i.x)/d*loot.pullSpeed*dt,(p.y-i.y)/d*loot.pullSpeed*dt,7);
    i.magnetized=magnetic&&(i.x!==x||i.y!==y);
    if(dist(i,p)>(i.kind==='gun'?25:31) || i.kind==='kit'&&p.hp===p.max ||
      i.kind==='heart'&&p.hp===p.max&&p.extra>=loot.extraHeartCap)continue;
    i.life=0;
    if(i.kind==='gun'){equip(s,i.id);say(s,guns[i.id][0]+' · '+guns[i.id][12],2.8);}
    if(i.kind==='kit'){p.hp=Math.min(p.max,p.hp+loot.recovery);say(s,'Аптечка · +1 сердце',1.65);}
    if(i.kind==='heart'){
      if(p.hp<p.max){p.hp=Math.min(p.max,p.hp+loot.recovery);say(s,'Золотое сердце · здоровье',2);}
      else{p.extra=Math.min(loot.extraHeartCap,p.extra+loot.recovery);say(s,'Золотое сердце · запас жизни',2);}
    }
    if(i.kind==='buff'){p.buffs[i.id]=buffs[i.id][3];say(s,buffs[i.id][1],1.55);}
    if(i.kind==='essence'){s.essence++;say(s,'Эссенция альфы · '+s.essence+' / '+ESSENCE,2.7);}
    emit(s,'pickup',{...i,x:p.x,y:p.y,color:i.kind==='buff'?buffs[i.id][2]:i.kind==='gun'?guns[i.id][9]:i.kind==='kit'?'#ffa5ac':'#ffdf95'});
  }
  s.items=s.items.filter(i=>i.life>0);
}
function shoot(s) {
  const p=s.p, g=guns[p.gun];
  p.cool=g[2]*(p.buffs[2]>0?player.fireRate:1);
  p.ammo--; p.kick=1;
  const damage=g[4]*(p.buffs[1]>0?player.damageBoost:1)*(p.buffs[8]>0?player.trophyDamage:1);
  for(let i=0;i<g[5] && s.shots.length<180;i++){
    const spread=g[5]>1 ? ((i/(g[5]-1)-.5)+(s.random()-.5)*.14) : s.random()-.5;
    const a=p.face+spread*g[6], muzzle=19;
    const exit={x:p.x+Math.cos(a)*muzzle,y:p.y+Math.sin(a)*muzzle};
    const muzzleClear=clear(s.map,exit.x,exit.y,1)&&!blocked(s.map,p,exit,1);
    s.shots.push({x:muzzleClear?exit.x:p.x,y:muzzleClear?exit.y:p.y,
      vx:Math.cos(a)*g[7],vy:Math.sin(a)*g[7],life:g[11]==='disc'?.62:g[8]/g[7],damage,color:g[9],kind:p.gun,
      effect:g[11],born:s.time,turn:s.time+.48,pierce:g[11]==='rail'?5:g[11]==='shock'||g[11]==='disc'?30:1,hit:new Set()});
  }
  emit(s,'shot',{id:p.gun,x:p.x,y:p.y,a:p.face,color:g[9]});
  if(!p.ammo) {
    p.reload=g[3]*(p.buffs[3]>0?player.quickReload:1);
    p.reloadMax=p.reload;
  }
}
function damage(s,amount,source='monster') {
  const p=s.p;
  if(p.hurt>0)return;
  if(p.buffs[4]>0 || p.buffs[7]>0){
    const id=p.buffs[4]>0?4:7;p.buffs[id]=0;p.hurt=player.shieldGrace;
    emit(s,'shield',{x:p.x,y:p.y,color:buffs[id][2],r:62});
    if(id===7)for(const e of s.enemies)if(dist(p,e)<124)e.stun=Math.max(e.stun||0,.9);
    return;
  }
  const incoming=Math.max(1,Math.round(amount*s.tune.damage));
  p.hp=Math.max(0,p.hp-Math.max(0,incoming-p.extra));
  p.extra=Math.max(0,p.extra-incoming);
  p.hurt=player.damageGrace;
  for(const e of s.enemies){
    const d=dist(p,e);
    if(d>=91||d<.5||e.boss||e.mini)continue;
    move(s.map,e,(e.x-p.x)/d*32,(e.y-p.y)/d*32);
    e.stun=Math.max(e.stun,.41);
  }
  emit(s,'hurt',{x:p.x,y:p.y,source,amount:incoming});
  if(!p.hp) finish(s,false);
}
function finish(s,win) {
  if(s.mode!=='playing')return;
  s.mode=win?'win':'dead'; s.result={win,time:s.time,kills:s.kills,sector:s.stage+1};
  emit(s,win?'win':'dead',{x:s.p.x,y:s.p.y});
}
function hit(s,e,amount,b) {
  if(e.hp<=0)return;
  const plate=b.effect==='rail'?1:e.type===3?.78:e.mutation===1?.73:1;
  e.hp-=amount*plate*(e.boss&&e.wind>0?.81:1);e.flash=.12;
  if(e.mini)e.regenAfter=s.time+alpha.regenDelay;
  emit(s,'hit',{x:e.x,y:e.y,color:b.color,heavy:amount>=90});
  if(e.hp>0)return;
  s.kills++;s.untouched++;
  emit(s,'kill',{x:e.x,y:e.y,color:e.color,heavy:!!(e.boss||e.mini),typeId:e.type});
  if(e.boss){s.finalDead=true;return;}
  if(e.mini){
    const index=e.alphaIndex??0;
    if(!drop(s,'essence',index,e.x,e.y,ESSENCE_LIFE)&&!drop(s,'essence',index,s.p.x,s.p.y,ESSENCE_LIFE)){
      s.items.push({kind:'essence',id:index,x:s.p.x,y:s.p.y,life:ESSENCE_LIFE});
    }
    if(!e.retry){
      drop(s,'buff',4,e.x+40,e.y);
      drop(s,'gun',gunDrop(s,true),e.x-48,e.y);
    }
    say(s,'Эссенция рассеется через '+ESSENCE_LIFE+' с',4);
    return;
  }
  s.swarmKills++;
  if(e.mutation===6&&s.hazards.length<24){
    s.hazards.push({x:e.x,y:e.y,r:62,wind:.76,life:.40,damage:3});
  }
  const roll=s.random()/s.tune.loot;
  if(roll>loot.heart.min && roll<loot.heart.max && s.time>=s.heartAfter && !s.items.some(i=>i.kind==='heart')){
    if(drop(s,'heart',0,e.x,e.y,loot.heart.life))s.heartAfter=s.time+loot.heart.interval;
  } else if(s.time>=s.kitAfter && s.p.hp<=s.p.max-loot.kit.missingHealth && (roll<loot.kit.chance || s.untouched>=loot.kit.guarantee)){
    if(drop(s,'kit',0,e.x,e.y,loot.kit.life)){s.kitAfter=s.time+loot.kit.interval;s.untouched=0;}
  } else if(roll<loot.gun.chance && s.time>=s.lootAfter){
    const id=gunDrop(s,false,s.lastGunDrop);
    if(drop(s,'gun',id,e.x,e.y,loot.gun.life)){s.lootAfter=s.time+loot.gun.interval;s.lastGunDrop=id;}
  } else if(roll<loot.buff.chance || e.mutation&&roll<loot.buff.mutatedChance){
    const rollBuff=s.random();
    const id=s.p.hp<=loot.buff.shieldHealth && s.p.buffs[4]<=0 && rollBuff<loot.buff.shieldChance?4:Math.floor(rollBuff*buffs.length);
    if(s.items.filter(i=>i.kind==='buff').length<loot.buff.cap)drop(s,'buff',id,e.x,e.y,loot.buff.life);
  }
}
const explosive=new Set(['plasma','spore','gravity']);
function refreshCells(s,o){
  for(const {radius,open} of s.map.nav){
    const padding=o.r+radius;
    for(let y=Math.max(0,Math.floor((o.y-padding)/CELL));y<=Math.min(ROWS-1,Math.floor((o.y+padding)/CELL));y++){
      for(let x=Math.max(0,Math.floor((o.x-padding)/CELL));x<=Math.min(COLS-1,Math.floor((o.x+padding)/CELL));x++){
        const i=x+y*COLS, p=node(i);
        open[i]=+clear(s.map,p.x,p.y,radius);
      }
    }
  }
  s.refreshNav=0;
}
function damageStructure(s,o,amount){
  o.hp-=amount;
  if(o.hp>0)return;
  const m=s.map;
  m.solids.splice(m.solids.indexOf(o),1);
  refreshCells(s,o);
  if(!o.barrier)m.rubble.push(o);
  const color=o.barrier?o.color:o.reactive?'#ffbd82':m.zone.line;
  const radius=o.reactive?147:o.r+19;
  emit(s,'collapse',{x:o.x,y:o.y,r:radius,color,heavy:o.reactive});
  if(!o.reactive)return;
  const blast={effect:'collapse',color};
  for(const e of s.enemies){
    const d=dist(o,e);
    if(d<radius+e.r)hit(s,e,250*(1-.58*clamp(d/radius,0,1)),blast);
  }
  if(dist(o,s.p)<radius+s.p.r)damage(s,Math.max(2,5*(1-dist(o,s.p)/radius)),'collapse');
  for(const other of [...m.solids]){
    if(other.structure&&other.hp>0&&dist(o,other)<radius+other.r)damageStructure(s,other,115);
  }
}
function blast(s,b,r,ratio=1,skip=null) {
  emit(s,'blast',{x:b.x,y:b.y,color:b.color,r,heavy:r>79,style:b.effect});
  for(const e of s.enemies){
    const d=dist(e,b);
    if(e!==skip&&d<r+e.r&&!blocked(s.map,b,e))hit(s,e,b.damage*ratio*(1-.54*clamp((d-e.r)/r,0,1)),b);
  }
  for(const o of [...s.map.solids]){
    const d=dist(o,b);
    if(o.structure&&o.hp>0&&d<r+o.r)damageStructure(s,o,b.damage*ratio*(1-.64*clamp((d-o.r)/r,0,1)));
  }
}
function weaponEffect(s,b,e) {
  if(b.effect==='cryo')e.chill=Math.max(e.chill||0,e.boss?.55:1.65);
  if(b.effect==='shock'&&!e.boss)e.stun=Math.max(e.stun||0,e.mini?.23:.49);
  if(b.effect==='seed'){
    if(e.hp<=0)blast(s,{...b,effect:'seed'},71,.65);
    else if(!e.seed)e.seed={time:.54,damage:b.damage,color:b.color};
  }
  if(b.effect==='chain'){
    const used=new Set([e]);let from=e;
    for(let i=0;i<3;i++){
      let next=null, range=139;
      for(const q of s.enemies){
        if(q.hp<=0||used.has(q))continue;
        const d=dist(from,q);
        if(d<range&&!blocked(s.map,from,q)){next=q;range=d;}
      }
      if(!next)break;
      emit(s,'arc',{x:from.x,y:from.y,x2:next.x,y2:next.y,color:b.color});
      hit(s,next,b.damage*(.78-i*.12),b);used.add(next);from=next;
    }
  }
  if(b.effect==='cluster'){
    blast(s,b,76,.38,e);
    for(let i=0;i<10 && s.shots.length<255;i++){
      const a=(i/10)*TAU+s.random()*.22;
      s.shots.push({x:b.x,y:b.y,vx:Math.cos(a)*600,vy:Math.sin(a)*600,life:.29,damage:b.damage*.58,
        color:b.color,kind:b.kind,effect:'shard',born:s.time,pierce:1,hit:new Set([e])});
    }
  }
}
function bullets(s,dt) {
  const n=s.shots.length;
  for(let i=0;i<n;i++){
    const b=s.shots[i];
    if(b.effect==='disc' && s.time>=b.turn){
      if(!b.returning){b.returning=true;b.life=.84;b.hit.clear();}
      const d=dist(b,s.p);
      if(d<19){b.life=0;continue;}
      b.vx=(s.p.x-b.x)/d*830;b.vy=(s.p.y-b.y)/d*830;
    }
    const x=b.x,y=b.y,tx=x+b.vx*dt,ty=y+b.vy*dt;
    let wall=Infinity, obstacle;
    for(const o of s.map.solids){
      const t=segment(x,y,tx,ty,o);
      if(t<wall){wall=t;obstacle=o;}
    }
    const collisions=[];
    let enemyImpact=false;
    const radius=b.effect==='shock'?10+45*clamp((s.time-b.born)/.7,0,1):explosive.has(b.effect)?5:1.5;
    for(const e of s.enemies){
      if(e.hp<=0||b.hit.has(e))continue;
      const t=segment(x,y,tx,ty,e,e.r+radius);
      if(t<wall&&t<=1)collisions.push({t,e});
    }
    collisions.sort((a,b)=>a.t-b.t);
    for(const {t,e} of collisions){
      if(e.hp<=0)continue;
      b.x=x+(tx-x)*t;b.y=y+(ty-y)*t;
      if(explosive.has(b.effect)){b.life=0;enemyImpact=true;break;}
      hit(s,e,b.damage,b);weaponEffect(s,b,e);b.hit.add(e);
      if(--b.pierce<=0){b.life=0;break;}
    }
    if(b.life>0){
      const t=Math.min(1,wall);
      b.x=x+(tx-x)*t;b.y=y+(ty-y)*t;
      b.life=wall<=1||!inside(s.map,b.x,b.y)?0:b.life-dt;
      if(wall<=1&&!explosive.has(b.effect)){
        if(obstacle.structure&&obstacle.hp>0)damageStructure(s,obstacle,b.damage);
        emit(s,obstacle.structure?'structure-hit':'hit',{x:b.x,y:b.y,color:b.color});
      }
    }
    if(b.effect==='disc'&&!b.returning&&b.life<=0&&inside(s.map,b.x,b.y)){
      b.x=x;b.y=y;b.turn=s.time;b.life=.79;
    }
    if(b.life<=0&&explosive.has(b.effect)){
      if(wall<=1&&!enemyImpact){
        const inset=Math.min(wall,1.25/Math.hypot(tx-x,ty-y));
        b.x=x+(tx-x)*(wall-inset);b.y=y+(ty-y)*(wall-inset);
      }
      const r=b.effect==='plasma'?116:b.effect==='gravity'?130:82;
      blast(s,b,r,b.effect==='plasma'?1:.55);
      if(b.effect!=='plasma'&&s.fields.length<24)s.fields.push({...b,r,time:b.effect==='gravity'?1.65:3.4,tick:0});
    }
  }
  s.shots=s.shots.filter(b=>b.life>0);
  for(const f of s.fields){
    f.time-=dt;f.tick-=dt;
    if(f.tick>0)continue;
    f.tick=.18;
    for(const e of s.enemies){
      const d=dist(f,e);
      if(d>f.r||blocked(s.map,f,e))continue;
      if(f.effect==='gravity'&&!e.boss&&!e.mini&&d>13)move(s.map,e,(f.x-e.x)/d*26,(f.y-e.y)/d*26);
      if(f.effect==='spore'&&!e.boss)e.chill=Math.max(e.chill,.35);
      hit(s,e,f.effect==='spore'?13:12,f);
    }
  }
  s.fields=s.fields.filter(f=>f.time>0);
  s.enemies=s.enemies.filter(e=>e.hp>0);
}
function instantiate(s,b) {
  const {kind,type,x,y,tactics,remote,alphaIndex,retry,escort}=b, data=species[type];
  const boss=kind==='boss', mini=kind==='mini';
  const power=1+s.stage*waves.sectorHealth+Math.min(waves.timeHealth,(s.time-s.since)/waves.healthRamp);
  const hp=(boss?bossTune.health:mini?alpha.baseHealth+data[3]*alpha.speciesHealth:data[3])*s.tune.hp*(boss?1:power);
  const e={x,y,r:boss?BOSS_RADIUS:mini?Math.min(33,data[2]+10):data[2],hp,max:hp,
    speed:data[4]*(1+s.stage*waves.sectorSpeed)*(boss?bossTune.speed:s.tune.pursuit*(mini?alpha.speed:1)),color:boss?'#faac94':data[1],
    type,mutation:0,mini,boss,face:0,k:1+s.random()*5,cool:.5+s.random()*1.8,
    wind:0,dash:0,rest:0,flash:0,dir:0,attack:'',step:0,phase:0,alert:0,guide:0,
    stun:0,chill:0,age:0,evolve:boss?Infinity:Math.max(evolution.minAge,(evolution.baseAge+s.random()*evolution.ageVariation-s.stage*evolution.sectorAge)/s.tune.evo),
    flank:s.random()<.5?-1:1,ambush:false,tactics,remote,escort};
  if(mini){
    e.supportStyle=(s.stage+alphaIndex)%3;
    e.alphaIndex=alphaIndex;e.retry=retry;
    e.supportAfter=s.time+alpha.supportDelay;
    e.callAfter=s.time+alpha.escortDelay;
    e.regenAfter=s.time;
  }
  if(boss)s.final=e;
  s.enemies.push(e);
}
function spawn(s,kind='normal',side=null,tactics=null,view=null,retry=null) {
  const p=s.p;
  const pool=species.map((d,i)=>i).filter(i=>i<=1+s.stage*2+Math.floor((s.time-s.since)/waves.speciesInterval));
  const alphaIndex=retry?.index??s.alphaSpawned;
  const type=kind==='boss'?bossTune.species:kind==='mini'?s.map.zone.alphaTypes[alphaIndex]:pool[Math.floor(s.random()*pool.length)];
  for(let i=0;i<43;i++) {
    const a=i<16&&side!==null?side+(s.random()-.5)*(tactics?.5:1.35):s.random()*TAU;
    const r=view?520+s.random()*910:tactics?270+s.random()*180:kind==='mini'?250+s.random()*190:
      (kind==='normal'?310:244)+s.random()*(kind==='normal'?445:385);
    const x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;
    if(view&&Math.abs(x-view.x)<view.halfWidth+65&&Math.abs(y-view.y)<view.halfHeight+65)continue;
    if(!clear(s.map,x,y,kind==='boss'?BOSS_RADIUS:41)||kind!=='normal'&&i<25&&blocked(s.map,p,{x,y},4)||s.births.some(b=>dist(b,{x,y})<54)||
      s.enemies.some(e=>dist(e,{x,y})<e.r+30))continue;
    s.births.push({x,y,type,kind,tactics,remote:!!view,alphaIndex,retry:!!retry,
      time:kind==='boss'?1.85:kind==='mini'?1.25:tactics?1.38:.89});
    return true;
  }
  return false;
}
function projectile(s,e,a,speed,damage,r=7,wait=0) {
  if(s.bolts.length>=150)return;
  s.bolts.push({x:e.x,y:e.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:3.35,r,damage,
    color:e.boss?bossPhases[e.phase].color:null,wait});
}
function steer(s,e,target) {
  if (!blocked(s.map,e,target,e.r+3)) return angle(e,target);
  const {field}=s.map.nav[e.boss&&s.map.nav.length>2?2:+(e.r>23)];
  const current=cell(e);
  let value=Infinity, goal=null;
  for(const n of [current,...neighbors(current)]) {
    if(n<0 || field[n]<0 || field[n]>=value)continue;
    const p=node(n);
    if(blocked(s.map,e,p,e.r))continue;
    value=field[n];goal=p;
  }
  if(goal && dist(e,goal)>7) return angle(e,goal);
  const direct=angle(e,target);
  for(const offset of [e.k%2<1?1:-1,e.k%2<1?-1:1,2.1,-2.1]) {
    const a=direct+offset, p={x:e.x+Math.cos(a)*46,y:e.y+Math.sin(a)*46};
    if(clear(s.map,p.x,p.y,e.r) && !blocked(s.map,e,p,e.r))return a;
  }
  return direct;
}
function fireAttack(s,e) {
  emit(s,'attack',{x:e.x,y:e.y,heavy:e.boss||e.mini});
  if(e.attack==='dash') {e.dash=e.boss?bossTune.dashTime:e.type===7?.62:.37;return;}
  if(e.attack==='spit') {
    const count=e.boss?5+e.phase*2:e.mini?5:1;
    for(let i=0;i<count;i++) projectile(s,e,e.dir+(i-(count-1)/2)*.16,e.boss?bossTune.spitSpeed+e.phase*bossTune.spitPhaseSpeed:245,e.boss?bossTune.spitDamage:3);
  }
  if(e.attack==='ring'||e.attack==='pulse') {
    const count=e.mini?(e.type===9?10:7):e.attack==='pulse'?14:12;
    for(let i=0;i<count;i++){
      const a=e.dir+i*TAU/count;
      projectile(s,e,a,e.boss?bossTune.ringSpeed+bossTune.ringPhaseSpeed*e.phase:238,e.boss?bossTune.ringDamage:3,8);
      if(e.attack==='pulse')projectile(s,e,a+Math.PI/count,bossTune.pulseSpeed,bossTune.pulseDamage,8,.34);
    }
  }
  if(e.attack==='rise'||e.attack==='rift') {
    const {p}=s, rift=e.attack==='rift', length=rift?2:1;
    for(let i=-length;i<=length;i++) if(s.hazards.length<24){
      const lead=rift?.34:.18;
      const x=p.x+p.vx*lead-Math.sin(e.dir)*i*124,y=p.y+p.vy*lead+Math.cos(e.dir)*i*124;
      if(clear(s.map,x,y,8))s.hazards.push({x,y,r:rift?65:55,wind:(rift?.56:.67)+Math.abs(i)*.13,life:.44,
        damage:rift?bossTune.riftDamage:bossTune.riseDamage,color:bossPhases[e.phase].color});
    }
  }
  if(e.attack==='barrier'){
    const {p}=s, front=s.time-p.lastMove<1?s.moveAngle:p.face;
    const x=p.x+Math.cos(front)*179,y=p.y+Math.sin(front)*179;
    const count=e.phase===2?3:2;
    for(let i=0;i<count&&s.hazards.length<24;i++){
      const shift=(i-(count-1)/2)*73;
      const ox=x-Math.sin(front)*shift,oy=y+Math.cos(front)*shift;
      if(clear(s.map,ox,oy,30))s.hazards.push({x:ox,y:oy,kind:'barrier',r:29,wind:.68,life:.25,color:bossPhases[e.phase].color});
    }
  }
  e.rest=e.boss?.82-e.phase*.09:.33;
}
function trapAtEdge(s,dt){
  const {p,map}=s, active=s.edgeHazard;
  if(active){
    const {site}=active;
    active.time-=dt;
    if(active.time<=0){s.edgeHazard=null;return;}
    if(active.time>active.open-.085||active.time<.115||active.hit||
      segment(site.x,site.y,site.tip.x,site.tip.y,p,site.r+p.r)>1)return;
    active.hit=true;
    if(site.kind==='vines')p.bind=1.23;
    else if(site.kind==='gust'){
      const a=angle(site,site.tip);
      p.shove=.52;p.shoveX=Math.cos(a)*430;p.shoveY=Math.sin(a)*430;
    }else if(site.kind==='mire')p.drag=2.5;
    else{
      damage(s,site.kind==='arc'?3:2,'terrain');
      if(site.kind==='shards')p.drag=1.35;
    }
    say(s,site.notice,1.6);
    return;
  }
  if(inside(map,p.x,p.y,182)){s.edgePressure=Math.max(0,s.edgePressure-dt*1.4);return;}
  if((s.edgePressure+=dt)<s.edgeWait)return;
  const target={x:p.x+p.vx*.68,y:p.y+p.vy*.68};
  const nearest=map.edgeSites.map(site=>{
    const dx=site.tip.x-site.x,dy=site.tip.y-site.y;
    const t=clamp(((target.x-site.x)*dx+(target.y-site.y)*dy)/(dx*dx+dy*dy),0,1);
    return {site,d:Math.hypot(target.x-site.x-dx*t,target.y-site.y-dy*t)};
  }).sort((a,b)=>a.d-b.d);
  const site=nearest[s.edgeRandom()<.84?0:1].site;
  s.edgeHazard={site,time:EDGE_WARNING+EDGE_ACTIVE,open:EDGE_ACTIVE,warning:EDGE_WARNING,hit:false};
  s.edgePressure=0;s.edgeWait=1.22+s.edgeRandom()*.83;
  emit(s,'edge-warning',{x:site.tip.x,y:site.tip.y,color:site.color,r:site.r});
}
function callEscort(s,e){
  e.callAfter=s.time+s.tune.escortInterval;
  const {p,map}=s, quota=s.tune.escortCap;
  const already=s.enemies.filter(mob=>mob.escort&&mob.hp>0).length+s.births.filter(b=>b.escort).length;
  const count=Math.min(s.tune.escortGroup,quota-already);
  if(count<=0)return;
  const bearing=s.random()*TAU;
  let spawned=0;
  for(let i=0;i<18&&spawned<count;i++){
    const a=bearing+i*2.4, radius=77+s.random()*49;
    const x=e.x+Math.cos(a)*radius,y=e.y+Math.sin(a)*radius;
    const point={x,y};
    if(dist(p,point)<94||!clear(map,x,y,28)||s.births.some(b=>dist(b,point)<43)||
      s.enemies.some(mob=>mob.hp>0&&dist(mob,point)<mob.r+19))continue;
    const kinds=s.stage<2?alpha.escortTypesEarly:alpha.escortTypes;
    const type=kinds[Math.floor(s.random()*kinds.length)];
    s.births.push({x,y,type,kind:'normal',escort:true,remote:true,time:1.15});
    spawned++;
  }
  if(spawned)emit(s,'alpha-signal',{x:e.x,y:e.y,color:'#e6a9d4',r:128});
  else e.callAfter=s.time+alpha.escortRetry;
}
function supportAlpha(s,e,dt){
  if(s.time>=(e.regenAfter??0)&&e.hp<e.max){
    e.hp=Math.min(e.max,e.hp+e.max*alpha.regenRate*dt);
    e.regenerating=true;
  }else e.regenerating=false;
  if(s.time>=(e.callAfter??Infinity)&&e.stun<=0)callEscort(s,e);
  if(s.time<(e.supportAfter??Infinity)||e.stun>0||dist(e,s.p)>alpha.playerRange)return;
  const allies=s.enemies.filter(o=>!o.mini&&!o.boss&&o.hp>0&&dist(o,e)<alpha.allyRange);
  e.supportAfter=s.time+(allies.length?alpha.supportInterval:alpha.supportRetry);
  if(!allies.length)return;
  const color=['#8dddc2','#d7a9ff','#ffd18b'][e.supportStyle];
  emit(s,'alpha-signal',{x:e.x,y:e.y,color,r:185});
  if(e.supportStyle!==1){
    for(const o of allies.slice(0,alpha.supportGroup)){
      o.hasteUntil=s.time+(e.supportStyle===0?alpha.boostTime:alpha.healBoostTime);
      if(e.supportStyle===2)o.hp=Math.min(o.max,o.hp+o.max*alpha.healFraction);
    }
    return;
  }
  const {p}=s;
  const rear=p.face+Math.PI;
  for(const [i,o] of allies.slice(0,s.tune.portalGroup).entries()){
    for(const offset of [i?-.45:.45,i?.77:-.77,i?-1.1:1.1]){
      const x=p.x+Math.cos(rear+offset)*158,y=p.y+Math.sin(rear+offset)*158;
      const point={x,y};
      if(!clear(s.map,x,y,o.r+8)||s.portals.some(h=>dist(h,point)<55))continue;
      s.portals.push({x,y,r:24,time:.96,source:e,mob:o,color});
      break;
    }
  }
}
function resolvePortals(s,dt){
  s.portals=s.portals.filter(h=>{
    if(h.source.hp<=0||h.mob.hp<=0)return false;
    h.time-=dt;
    if(h.time>0)return true;
    if(dist(s.p,h)>65&&clear(s.map,h.x,h.y,h.mob.r+5)&&
      !s.enemies.some(e=>e!==h.mob&&e.hp>0&&dist(e,h)<e.r+h.mob.r+3)){
      Object.assign(h.mob,{x:h.x,y:h.y,guide:0,alert:4,hasteUntil:s.time+2.5});
      emit(s,'alpha-signal',{x:h.x,y:h.y,color:h.color,r:46});
    }
    return false;
  });
}
function enemies(s,dt) {
  const {p,map}=s, night=darkness(s.time), zone=map.zone;
  const brush=zone.terrain==='brush' && map.terrain.some(o=>dist(o,p)<o.r);
  const aura=s.enemies.filter(e=>e.type===9 && e.hp>0);
  for(const e of s.enemies) {
    if(e.hp<=0)continue;
    const d=dist(e,p), targetAngle=angle(e,p);
    e.age+=dt;e.chill=Math.max(0,e.chill-dt);e.stun=Math.max(0,e.stun-dt);
    if(e.seed){
      e.seed.time-=dt;
      if(e.seed.time<=0){const seed=e.seed;e.seed=null;blast(s,{x:e.x,y:e.y,color:seed.color,damage:seed.damage*1.55,effect:'seed'},88);}
    }
    if(e.hp<=0)continue;
    if(!e.mutation&&e.age>=e.evolve){
      e.mutation=1+Math.floor(s.random()*mutations.length);
      e.max*=evolution.healthScale;e.hp=Math.min(e.max,e.hp+e.max*evolution.recovery);
      e.stun=Math.max(e.stun,.46);e.glowUntil=s.time+.82;
      if(e.mutation===2)e.speed*=evolution.haste;
      emit(s,'mutation',{x:e.x,y:e.y,color:mutations[e.mutation-1][1],r:e.r+33,id:e.mutation});
    }
    if(e.mini)supportAlpha(s,e,dt);
    else if(e.mutation===5&&e.flash<=0)e.hp=Math.min(e.max,e.hp+e.max*dt*evolution.regenRate);
    if(e.stun>0)continue;
    e.flash-=dt;e.cool-=dt;e.rest-=dt;e.guide-=dt;
    if(e.boss){
      const phase=e.hp<=e.max*bossTune.thirdPhase?2:e.hp<=e.max*bossTune.secondPhase?1:0;
      if(phase>e.phase){
        e.phase=phase;e.cycle=-1;e.wind=0;e.dash=0;e.rest=.7;e.cool=.8;
        const {color}=bossPhases[phase];
        emit(s,'boss-phase',{x:e.x,y:e.y,color,r:125,heavy:true});
        say(s,phase===2?'Уклоняйтесь от обеих волн снарядов':'Уходите с отмеченных участков',3);
      }
    }
    const blind=e.type===5, hunter=e.type===6||e.mutation===4;
    const sense=(blind?600:hunter?320+night*370:650-night*285)*s.tune.sense*(brush&&!blind?.60:1);
    const sight=d<Math.max(210,sense) && (blind || d<210 || !blocked(map,e,p) || e.type===8);
    e.alert=sight||e.boss||e.mini||e.tactics&&e.age<8||e.remote&&e.age<15||d<440&&p.kick>.3 ? 3.8 : Math.max(0,e.alert-dt);
    if(e.wind>0){
      if(e.boss&&e.wind>.20&&(e.attack==='dash'||e.attack==='spit')){
        e.dir=angle(e,{x:p.x+p.vx*.25,y:p.y+p.vy*.25});e.face=e.dir;
      }
      e.wind-=dt;
      if(e.wind<=0)fireAttack(s,e);
    } else if(e.dash>0){
      e.dash-=dt;
      const boost=e.hasteUntil>s.time?1.20:1;
      const speed=e.boss?bossTune.dashSpeed+bossTune.dashPhaseSpeed*e.phase:(e.type===7?385:e.type===6?355:310)*(1+(s.tune.pursuit-1)*.6)*boost;
      move(map,e,Math.cos(e.dir)*speed*dt,Math.sin(e.dir)*speed*dt);
      e.step+=dt*17;
      if(e.dash<=0)e.rest=e.boss?.88:.56;
    } else if(e.rest<=0) {
      const dash=e.type===1||e.type===7||e.mutation===4||e.mini&&[2,3,5,6,8].includes(e.type);
      const spit=e.type===4||e.mutation===3;
      const pulse=e.mini&&[3,5,9].includes(e.type);
      if(e.alert>0 && e.cool<=0 && (e.boss?d<590&&(d<238||!blocked(map,e,p)):(dash&&d<253||spit&&d<440&&!blocked(map,e,p)||pulse&&d<320))){
        const phase=bossPhases[e.phase];
        e.attack=e.boss?phase.cycle[(e.cycle=(e.cycle??-1)+1)%phase.cycle.length]
          :pulse&&(!dash||d>=225||e.step%2<1)?'ring':spit&&(!dash||d>=220)?'spit':'dash';
        e.dir=targetAngle;e.face=e.dir;e.wind=e.boss?phase.wind+s.tune.bossWindBonus:e.type===7?.72:.51;
        e.cool=e.boss?phase.cool:e.mini?3.05:3.65+e.k*.25;
      } else {
        let target=p;
        if(e.alert<=0){
          const a=s.time*.32+e.k*7;
          target={x:p.x+Math.cos(a)*460,y:p.y+Math.sin(a)*460};
        } else if(e.tactics&&e.age<8&&d>80){
          const lateral=e.tactics*112, front=s.moveAngle??p.face;
          const flank={x:p.x+p.vx*.63-Math.sin(front)*lateral,y:p.y+p.vy*.63+Math.cos(front)*lateral};
          if(clear(map,flank.x,flank.y,e.r))target=flank;
        } else if((e.type===6||e.type===8||e.mutation===4) && d<540) {
          const bearing=Math.atan2(e.y-p.y,e.x-p.x);
          const rear=p.face+Math.PI;
          const offset=Math.atan2(Math.sin(rear-bearing),Math.cos(rear-bearing));
          if(Math.abs(offset)>.58 && d>60 && !e.ambush){
            const a=bearing+clamp(offset,-1.08,1.08);
            const flank={x:p.x+Math.cos(a)*142,y:p.y+Math.sin(a)*142};
            if(clear(map,flank.x,flank.y,e.r))target=flank;else e.ambush=true;
          }else e.ambush=true;
          if(d>410)e.ambush=false;
        }
        const back=spit && !e.boss && e.alert>0 && d<188;
        if(!back && e.guide<=0){e.heading=steer(s,e,target);e.guide=.12;}
        let a=back?targetAngle+Math.PI:e.heading??targetAngle;
        e.face=back?targetAngle:a;
        let vx=Math.cos(a),vy=Math.sin(a);
        if(!e.boss) for(const o of s.enemies){
          if(o===e || Math.abs(o.x-e.x)>77 || Math.abs(o.y-e.y)>77)continue;
          const gap=dist(o,e), wanted=o.r+e.r+8;
          if(gap>.01 && gap<wanted){const f=.85*(1-gap/wanted)/gap;vx+=(e.x-o.x)*f;vy+=(e.y-o.y)*f;}
        }
        const boosted=e.hasteUntil>s.time||aura.some(o=>o!==e && dist(o,e)<145);
        const speed=e.speed*(e.boss?1+bossTune.walkPhaseSpeed*e.phase:e.tactics&&e.age<8?1.18:boosted?1.23:1)*(e.alert>0?1:.62)*(back?.75:1)*(e.chill>0?(e.boss?.84:.53):1)*(p.buffs[6]>0&&d<120?.66:1);
        move(map,e,vx*speed*dt,vy*speed*dt);
        e.step+=dt*(speed/12);
      }
    }
    if(dist(e,p)<e.r+p.r-2 && !blocked(map,e,p)) damage(s,e.boss?(bossTune.contactDamage+(e.dash>0?e.phase:0)):e.mini||e.dash>0?4:e.type===3||e.type===8||e.mutation===2?3:2);
    if(s.mode!=='playing')break;
  }
  for(const b of s.bolts){
    if(b.wait>0){b.wait-=dt;continue;}
    const x=b.x+b.vx*dt,y=b.y+b.vy*dt;
    const player=segment(b.x,b.y,x,y,p,p.r+b.r-2);
    let wall=Infinity;
    for(const o of map.solids)wall=Math.min(wall,segment(b.x,b.y,x,y,o,o.r+b.r*.45));
    if(player<wall){damage(s,b.damage);b.life=0;}
    b.x=x;b.y=y;b.life=wall<=1?0:b.life-dt;
  }
  s.bolts=s.bolts.filter(b=>b.life>0);
  for(const h of s.hazards){
    if(h.wind>0){
      h.wind-=dt;
      if(h.wind<=0){
        if(h.kind==='barrier'){
          if(dist(h,p)>h.r+p.r+4&&clear(map,h.x,h.y,h.r)&&
            !s.enemies.some(e=>e.hp>0&&dist(h,e)<h.r+e.r+2)){
            const o={x:h.x,y:h.y,r:h.r,structure:true,barrier:true,color:h.color,hp:bossTune.barrierHealth,max:bossTune.barrierHealth,until:s.time+bossTune.barrierLife};
            map.solids.push(o);refreshCells(s,o);
            emit(s,'mutation',{x:o.x,y:o.y,color:o.color,r:58});
          }
          continue;
        }
        emit(s,'blast',{x:h.x,y:h.y,color:h.color??'#ff8279',r:h.r});
        if(dist(h,p)<h.r+p.r-3)damage(s,h.damage);
      }
    } else h.life-=dt;
  }
  s.hazards=s.hazards.filter(h=>h.life>0);
  resolvePortals(s,dt);
}
function update(s,input,dt) {
  if(s.mode!=='playing')return;
  s.time+=dt; s.msgTime-=dt;
  const p=s.p;
  p.hurt=Math.max(0,p.hurt-dt);p.kick=Math.max(0,p.kick-dt*8);
  p.bind=Math.max(0,p.bind-dt);p.drag=Math.max(0,p.drag-dt);
  p.buffs=p.buffs.map(t=>Math.max(0,t-dt));p.cool-=dt;
  if(p.reload>0){p.reload-=dt;if(p.reload<=0){p.reload=0;p.ammo=guns[p.gun][1];emit(s,'reload');}}
  const terrain=s.map.terrain.find(o=>dist(o,p)<o.r);
  const mire=terrain&&s.map.zone.terrain==='mire';
  const motion=Math.hypot(input.x,input.y);
  const pulse=terrain && s.map.zone.terrain==='pulse' && Math.sin(s.time*2.2+terrain.v*6)>0;
  const speed=player.speed*(p.buffs[0]>0?player.sprint:1)*(mire?player.mire:pulse?player.pulse:1)*(p.drag>0?player.drag:1);
  p.moving+=(Math.min(motion,1)-p.moving)*Math.min(1,dt*14);
  const x=p.x,y=p.y;
  if(motion&&p.bind<=0){
    s.moveAngle=Math.atan2(input.y,input.x);p.lastMove=s.time;
    move(s.map,p,input.x/Math.max(1,motion)*speed*dt,input.y/Math.max(1,motion)*speed*dt);
  }
  if(p.shove>0){
    p.shove-=dt;move(s.map,p,p.shoveX*dt,p.shoveY*dt);
  }
  p.vx=(p.x-x)/dt;p.vy=(p.y-y)/dt;
  p.face=angle(p,{x:input.aimX,y:input.aimY});
  trapAtEdge(s,dt);
  if(s.mode!=='playing')return;
  if(input.fire&&p.cool<=0&&p.reload<=0)shoot(s);
  s.refreshNav-=dt;
  for(let i=s.map.solids.length-1;i>=0;i--){
    const o=s.map.solids[i];
    if(o.barrier&&o.until<=s.time){
      s.map.solids.splice(i,1);refreshCells(s,o);
      emit(s,'collapse',{x:o.x,y:o.y,color:o.color,r:49});
    }
  }
  if(s.refreshNav<=0){fillNav(s.map,p);s.refreshNav=.39;}
  s.spawner-=dt;
  const elapsed=s.time-s.since;
  s.wave=waveFor(elapsed);
  const surging=elapsed%WAVE_TIME<waves.surge, gate=s.essence>=ESSENCE;
  if(s.spawner<=0){
    const extra=s.tune.reinforcements;
    const large=s.enemies.some(e=>e.mini||e.boss);
    const trim=s.tune.waveTrim;
    const waveCap=Math.min((s.stage===STAGES-1?waves.finalSectorCap:waves.cap)+extra-trim,
      waves.baseCap+s.stage*waves.capPerSector+s.wave*waves.capPerWave+extra-trim);
    const cap=s.final?s.tune.supportCap:large?Math.min(waveCap,waves.alphaCap+s.stage*waves.alphaCapPerSector+extra-trim):waveCap;
    const waveBonus=s.tune.alternateSurge?Number(s.wave%2===1):1;
    const group=s.final?waves.bossGroup:surging?
      waves.surgeGroup+Math.floor(s.stage/waves.sectorsPerExtra)-(large?waves.largeGroupPenalty:0)+waveBonus:waves.quietGroup;
    const limit=surging?cap:Math.min(waves.quietCap+extra-trim,cap);
    if(s.enemies.length+s.births.length<limit){
      const side=s.random()*TAU;
      const ambush=(s.stage>=1||s.wave>=3)&&s.time>=s.ambushAfter&&surging&&!s.final;
      for(let i=0;i<group && s.enemies.length+s.births.length<limit;i++){
        const flank=i%2?1:-1;
        const bearing=s.time-p.lastMove<1?s.moveAngle:p.face;
        if(ambush&&i<3)spawn(s,'normal',bearing+flank*(i===2?1.89:.72),flank);
        else {
          const direction=side+(i%3===2?Math.PI:0);
          if(i%3!==1||!input.view||!spawn(s,'normal',direction,null,input.view))spawn(s,'normal',direction);
        }
      }
      if(ambush)s.ambushAfter=s.time+waves.ambushInterval+s.random()*waves.ambushJitter;
    }
    const tempo=s.final?s.tune.supportTempo:s.tune.tempo;
    s.spawner=(s.final?waves.bossInterval:surging?s.tune.waveInterval-s.stage*waves.sectorAcceleration:
      waves.quietInterval+trim*waves.trimDelay)/tempo;
  }
  if(!gate&&!s.enemies.some(e=>e.mini)&&!s.births.some(b=>b.kind==='mini')){
    const retry=s.alphaRetries[0];
    if(retry&&s.swarmKills-retry.start>=retryKills(s.stage)&&s.time>=retry.ready&&spawn(s,'mini',null,null,null,retry)){
      s.alphaRetries.shift();say(s,'Альфа вернулась · эссенцию можно забрать',4);
    }else if(!retry&&s.alphaSpawned<ESSENCE&&s.swarmKills>=alphaKills(s.stage,s.alphaSpawned)&&
      s.time>=s.mini&&spawn(s,'mini')){
      s.alphaSpawned++;s.mini=s.time+ALPHA_INTERVAL;say(s,'Альфа вошла в сектор · следуйте за её сигналом',4);
    }
  }
  if(gate&&s.stage===STAGES-1&&!s.final){
    s.finalSummon??={kills:s.swarmKills+FINAL_KILLS,time:s.time+FINAL_WAIT};
    if(s.swarmKills>=s.finalSummon.kills&&s.time>=s.finalSummon.time&&
      !s.births.some(b=>b.kind==='boss')&&spawn(s,'boss')){
      say(s,'Хозяин планеты · последняя цель',6);
    }
  }
  for(const b of s.births){b.time-=dt;if(b.time<=0)instantiate(s,b);}
  s.births=s.births.filter(b=>b.time>0);
  bullets(s,dt);enemies(s,dt);
  if(s.mode!=='playing')return;
  pickup(s,dt);
  if(gate&&s.stage<STAGES-1){
    if(!s.exitNotice){
      s.exitNotice=true;
      for(const e of s.map.exits)e.open=true;
      say(s,'Переход открыт · следуйте за маяком',5);
    }
    const exit=s.map.exits.find(e=>dist(e,p)<32);
    if(exit){enter(s,exit.to);emit(s,'warp',{x:p.x,y:p.y});}
  }
  if(s.finalDead)finish(s,true);
}
const api={W,H,CELL,COLS,ROWS,TAU,DAY_LENGTH,ESSENCE,ESSENCE_LIFE,STAGES,FINAL_KILLS,FINAL_WAIT,alphaKills,retryKills,clamp,dist,angle,rng,guns,species,zones,levels,buffs,mutations,inside,edgePoint,
  mapFor,fillNav,node,cell,clear,segment,darkness,create,update,enter,drop,damage,spawn,bossPhases};
if(typeof module!=='undefined')module.exports=api;
else globalThis.Planet=api;
})();


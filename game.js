(() => {
'use strict';
const P=globalThis.Planet, $=id=>document.getElementById(id), storage='mutant-planet.v1';
const recordKey='mutant-planet.expedition.v3', oldRecordKey='mutant-planet.expedition.v2';
const recordLimit=5;
let stored={};
try{stored=JSON.parse(localStorage.getItem(storage)||'{}')||{};}catch{}
const records=P.levels.map(()=>[]);
try{
  const current=localStorage.getItem(recordKey);
  const parsed=JSON.parse(current??localStorage.getItem(oldRecordKey)??'[]');
  for(let i=0;i<records.length;i++){
    const entries=current===null?[parsed?.[i]]:parsed?.[i];
    if(Array.isArray(entries))records[i]=entries.filter(r=>Number.isFinite(r?.time)).slice(0,recordLimit);
  }
}catch{}
let difficulty=Number.isInteger(stored.difficulty)?P.clamp(stored.difficulty,0,2):0;
const volume=$('volume'), quiet=$('quiet');
volume.value=Number.isFinite(stored.volume)?P.clamp(stored.volume,0,100):55;
quiet.checked=typeof stored.quiet==='boolean'?stored.quiet:matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelector('input[name=difficulty][value="'+difficulty+'"]').checked=true;
function save(){
  try{localStorage.setItem(storage,JSON.stringify({difficulty,volume:+volume.value,quiet:quiet.checked}));localStorage.setItem(recordKey,JSON.stringify(records));}catch{}
}
const touchPlatform=/Android|iPad/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
const touch=matchMedia('(pointer: coarse)').matches ||
  navigator.maxTouchPoints>0&&(touchPlatform||matchMedia('(hover: none)').matches);
document.body.classList.toggle('touch',touch);
const sound=globalThis.PlanetSound.make(volume), art=globalThis.PlanetArt.make($('world'));
const keys=new Set(), pointer={x:innerWidth*.62,y:innerHeight*.50,fire:false,end:0};
const sticks=['move','aim'].map(name=>({control:$('touch-'+name),id:null,x:0,y:0}));
const touchAim={x:1,y:0};
pointer.touch=touch;
const fmt=t=>{const n=Math.floor(t+1e-6);return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');};
let mode='home', run=null, last=0, acc=0, ui=0, finishTimer=0, pausedAt=0, pendingRecord=null;
const step=1/120, cache=new Map();
function text(id,value){
  if(cache.get(id)===value)return;
  cache.set(id,value);$(id).textContent=value;
}
function scores(){
  $('scores').replaceChildren(...P.levels.map(({name},i)=>{
    const group=document.createElement('section'), heading=document.createElement('h3');
    heading.textContent=name;group.append(heading);
    for(const record of records[i]){
      const row=document.createElement('div'), player=document.createElement('span'), score=document.createElement('span');
      player.textContent=record.name||'Без имени';
      score.textContent=record.win?'Победа · '+fmt(record.time):
        (record.sector?'Сектор '+record.sector+' · ':'')+(record.kills??0)+' целей';
      row.append(player,score);group.append(row);
    }
    if(!records[i].length){
      const empty=document.createElement('div');empty.textContent='—';group.append(empty);
    }
    return group;
  }));
}
function focusResults(){
  (pendingRecord?$('player-name'):$('retry')).focus({preventScroll:true});
}
function screen(next){
  if(next==='paused')pausedAt=last;
  mode=next;acc=0;ui=0;releaseControls();
  const paused=mode==='paused';
  document.body.classList.toggle('play',mode==='playing');
  $('overlay').hidden=mode==='playing'||mode==='win'&&finishTimer>0;
  $('hud').hidden=mode!=='playing';
  $('touch-layout').hidden=!touch||mode!=='playing';
  $('home').hidden=mode!=='home';
  $('modal').hidden=mode==='home';
  $('record-form').hidden=!pendingRecord;
  $('record-status').hidden=mode!=='dead'&&mode!=='win';
  $('overlay').classList.toggle('home-scene',mode==='home');
  $('overlay').classList.toggle('pause-scene',paused);
  $('resume').hidden=!paused;
  $('retry').hidden=paused;
  $('back').hidden=paused;
  if(paused){
    text('heading','Пауза');
    text('result',touch?run.map.zone.name+' · Продолжите забег, когда будете готовы.':'Esc или кнопка ниже возвращают в забег.');
    $('resume').focus({preventScroll:true});
  }
  sound.tick(run,mode);
  if(mode==='home')scores();
  if(mode==='dead')focusResults();
}
function start(){
  difficulty=+document.querySelector('input[name=difficulty]:checked').value;
  save();sound.unlock();
  const seed=crypto.getRandomValues(new Uint32Array(1))[0];
  run=P.create(seed,difficulty);finishTimer=0;pendingRecord=null;
  Object.assign(touchAim,{x:1,y:0});
  screen('playing');paintHud();
}
function conclude(time){
  const r=run.result;
  pendingRecord={...r,difficulty};
  $('record-form').reset();
  text('record-status','');
  text('heading',r.win?'Вы спасены':'Сигнал потерян');
  text('result','Сектор '+r.sector+' / '+P.STAGES+' · '+fmt(r.time)+' · Побеждено мутантов: '+r.kills);
  pointer.end=time;finishTimer=r.win?1.6:0;
  screen(run.mode);
}
$('record-form').onsubmit=event=>{
  event.preventDefault();
  if(!pendingRecord)return;
  const {difficulty:level,...result}=pendingRecord;
  const name=$('player-name').value.trim().slice(0,24)||'Без имени';
  const record={...result,name}, table=records[level];
  table.push(record);
  table.sort((a,b)=>Number(Boolean(b.win))-Number(Boolean(a.win)) ||
    (a.win ? a.time-b.time : (b.sector??0)-(a.sector??0)||(b.kills??0)-(a.kills??0)));
  table.splice(recordLimit);
  save();
  pendingRecord=null;
  $('record-form').hidden=true;
  text('record-status',table.includes(record)?'Результат в таблице рекордов.':'Результат за пределами первой пятёрки.');
  focusResults();
};
function mission(s){
  if(s.final?.hp>0)return 'Уничтожьте Хозяина планеты';
  if(s.finalSummon){
    const left=Math.max(0,s.finalSummon.kills-s.swarmKills);
    return left?'Призыв Хозяина · ещё целей: '+left:'Приближается Хозяин';
  }
  if(s.essence>=P.ESSENCE)return 'Проход открыт';
  const trophy=s.items.find(item=>item.kind==='essence'&&Number.isFinite(item.life));
  if(trophy)return 'Эссенции '+s.essence+' / '+P.ESSENCE+' · трофей '+Math.ceil(trophy.life)+' с';
  const returning=s.alphaRetries[0];
  if(returning){
    const remaining=Math.max(0,P.retryKills(s.stage)-(s.swarmKills-returning.start));
    return remaining?'Повторный вызов · ещё '+remaining:'Альфа возвращается';
  }
  if(s.alphaSpawned>s.essence)return 'Эссенции '+s.essence+' / '+P.ESSENCE+' · найдите альфу или её трофей';
  const target=P.alphaKills(s.stage,s.alphaSpawned);
  if(s.swarmKills>=target&&s.time<s.mini)return 'Сигнал альфы через '+Math.ceil(s.mini-s.time)+' с';
  return 'Вызов альфы · '+Math.min(s.swarmKills,target)+' / '+target;
}
function paintHud(){
  const s=run,p=s.p,g=P.guns[p.gun];
  text('time',fmt(s.time));
  text('day','СЕКТОР '+(s.stage+1)+' / '+P.STAGES+' · ВОЛНА '+s.wave);
  text('zone',s.map.zone.name+' · '+(P.darkness(s.time)>.55?'ночь':'день'));
  text('mission',mission(s));
  const health=p.hp+'/'+p.max+'/'+p.extra;
  if(cache.get('hearts')!==health){
    cache.set('hearts',health);
    $('hearts').setAttribute('aria-label','Здоровье '+p.hp+' из '+p.max+' половинок сердца, запас '+p.extra);
    const outline='M12 21 3.2 12.6C-2 7.6 3.9 1.2 8.2 4.3L12 7l3.8-2.7C20.1 1.2 26 7.6 20.8 12.6Z';
    $('hearts').innerHTML=Array.from({length:(p.max+p.extra+1)>>1},(_,i)=>{
      const extra=i>=p.max/2, color=extra?'#ffd666':'#ff849b';
      const n=P.clamp((extra?p.max+p.extra:p.hp)-i*2,0,2);
      return '<svg class="heart'+(extra?' extra-heart':'')+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+outline+'" fill="'+(n===2?color:'#432c43')+'"/>'+
        (n===1?'<path d="'+outline+'" fill="'+color+'" class="half-heart"/>':'')+'</svg>';
    }).join('');
  }
  p.buffs.forEach((value,i)=>{
    const key='buff-'+i, seconds=Math.ceil(value);
    if(cache.get(key)===seconds)return;
    cache.set(key,seconds);
    const badge=$(key);
    badge.hidden=seconds===0;
    if(!seconds)return;
    badge.lastElementChild.textContent=seconds+'с';
    badge.setAttribute('aria-label',P.buffs[i][1]+', осталось '+seconds+' сек.');
  });
  if(cache.get('gunIcon')!==p.gun){
    cache.set('gunIcon',p.gun);$('gun-icon').innerHTML=globalThis.PlanetArt.iconSvg(p.gun);
    $('gun-icon').style.color=g[9];$('weapon').style.color=g[9];text('gun-detail',g[12]);
  }
  text('weapon',g[0]);text('ammo',p.reload>0?'Перезарядка':p.ammo+' / '+g[1]);
  $('mag').style.transform='scaleX('+(p.reload>0?1-p.reload/p.reloadMax:p.ammo/g[1])+')';
  $('mag').style.background=p.reload>0?'#f7ecd8':g[9];
  const large=s.final&&!s.finalDead?s.final:s.enemies.find(e=>e.mini&&e.alert>0);
  $('boss').hidden=!large;
  if(large){
    text('boss-name',large.boss?'Хозяин планеты · '+P.bossPhases[large.phase].name:'Альфа · '+P.species[large.type][0]);
    $('boss-hp').style.transform='scaleX('+P.clamp(large.hp/large.max,0,1)+')';
    $('boss-hp').style.background=large.boss?P.bossPhases[large.phase].color:'#ff835e';
  }
  text('toast',s.msgTime>0?s.message:'');
}
$('start').onclick=start;$('retry').onclick=start;
function resume(){
  if(mode!=='paused')return;
  sound.unlock();screen('playing');
}
$('resume').onclick=resume;
$('touch-pause').onclick=()=>{if(mode==='playing')screen('paused');};
$('back').onclick=()=>{run=null;screen('home');};
document.querySelectorAll('input[name=difficulty]').forEach(r=>r.onchange=()=>{if(r.checked){difficulty=+r.value;save();}});
volume.oninput=()=>{sound.setVolume();save();};quiet.onchange=save;
for(const [i,[,name,color]] of P.buffs.entries()){
  const badge=document.createElement('span');
  badge.id='buff-'+i;badge.className='buff-status';badge.hidden=true;
  badge.setAttribute('role','img');
  badge.style.color=color;badge.title=name;
  badge.innerHTML=globalThis.PlanetArt.buffSvg(i)+'<strong></strong>';
  $('effects').append(badge);
}
function tiltStick(stick,x,y){
  const rim=stick.control.firstElementChild, rect=rim.getBoundingClientRect();
  const radius=rect.width*.30;
  const dx=(x-rect.left-rect.width/2)/radius,dy=(y-rect.top-rect.height/2)/radius;
  const scale=Math.max(1,Math.hypot(dx,dy));
  stick.x=dx/scale;stick.y=dy/scale;
  rim.firstElementChild.style.transform='translate('+stick.x*radius+'px,'+stick.y*radius+'px)';
}
function resetStick(stick){
  const id=stick.id;
  stick.id=null;stick.x=0;stick.y=0;
  stick.control.classList.remove('held');
  stick.control.firstElementChild.firstElementChild.style.transform='';
  if(id!==null&&stick.control.hasPointerCapture(id))stick.control.releasePointerCapture(id);
}
for(const stick of sticks){
  const element=stick.control;
  element.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'||mode!=='playing'||stick.id!==null)return;
    stick.id=e.pointerId;
    pointer.mouseAim=false;
    element.setPointerCapture(e.pointerId);
    element.classList.add('held');
    tiltStick(stick,e.clientX,e.clientY);
    sound.unlock();e.preventDefault();
  });
  element.addEventListener('pointermove',e=>{
    if(stick.id===e.pointerId)tiltStick(stick,e.clientX,e.clientY);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    element.addEventListener(type,e=>{if(stick.id===e.pointerId)resetStick(stick);});
  }
}
addEventListener('pointermove',e=>{
  if(e.pointerType==='touch')return;
  pointer.x=e.clientX;pointer.y=e.clientY;
  if(!sticks.some(stick=>stick.id!==null))pointer.mouseAim=true;
});
$('world').addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'||e.button!==0||mode!=='playing')return;
  pointer.x=e.clientX;pointer.y=e.clientY;pointer.fire=true;sound.unlock();e.preventDefault();
});
addEventListener('pointerup',e=>{if(e.pointerType!=='touch'&&e.button===0)pointer.fire=false;});
addEventListener('pointercancel',e=>{if(e.pointerType!=='touch')pointer.fire=false;});
$('world').oncontextmenu=e=>e.preventDefault();
const fullscreenButton=$('fullscreen');
const fullscreenAvailable=document.fullscreenEnabled&&typeof document.documentElement.requestFullscreen==='function';
let wasFullscreen=false, exitingFullscreen=false;
fullscreenButton.hidden=!fullscreenAvailable;
async function toggleFullscreen(){
  if(!fullscreenAvailable)return;
  const notice=$('screen-message');
  notice.hidden=true;
  try{
    if(document.fullscreenElement){exitingFullscreen=true;await document.exitFullscreen();}
    else await document.documentElement.requestFullscreen();
  }catch{
    exitingFullscreen=false;
    notice.textContent='Браузер не смог переключить полноэкранный режим.';
    notice.hidden=false;
  }
}
fullscreenButton.onclick=toggleFullscreen;
document.addEventListener('fullscreenchange',()=>{
  const fullscreen=!!document.fullscreenElement;
  if(wasFullscreen&&!fullscreen&&!exitingFullscreen&&mode==='playing')screen('paused');
  wasFullscreen=fullscreen;exitingFullscreen=false;
  text('fullscreen-label',fullscreen?'Выйти из полного экрана':'На весь экран');
  fullscreenButton.setAttribute('aria-pressed',String(fullscreen));
});
const movement=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'];
addEventListener('keydown',e=>{
  if(!e.repeat&&e.code==='Escape'&&(mode==='playing'||mode==='paused')){
    e.preventDefault();
    if(mode==='playing')screen('paused');else resume();
    return;
  }
  if(mode==='playing'&&movement.includes(e.code)){keys.add(e.code);e.preventDefault();}
});
addEventListener('keyup',e=>keys.delete(e.code));
function releaseControls(){
  keys.clear();pointer.fire=false;
  for(const stick of sticks)if(stick.id!==null)resetStick(stick);
}
addEventListener('blur',releaseControls);
addEventListener('resize',releaseControls);
document.addEventListener('visibilitychange',()=>{releaseControls();last=0;acc=0;sound.tick(run,mode);});
function frame(ms){
  const time=ms/1000, dt=P.clamp(last?time-last:0,0,.083);last=time;
  if(mode==='playing'&&!document.hidden){
    acc+=dt*run.tune.pace;ui-=dt;
    const down=(a,b)=>Number(keys.has(a)||keys.has(b));
    const [moveStick,aimStick]=sticks;
    const aiming=aimStick.id!==null;
    pointer.touchFiring=aiming;
    if(aiming&&Math.hypot(aimStick.x,aimStick.y)>.14)Object.assign(touchAim,{x:aimStick.x,y:aimStick.y});
    const aim=touch&&(aiming||!pointer.mouseAim&&!pointer.fire)?art.aimDirection(run.p,touchAim):art.aim(pointer.x,pointer.y);
    const moving=moveStick.id!==null&&Math.hypot(moveStick.x,moveStick.y)>.12;
    const input={aimX:aim.x,aimY:aim.y,fire:pointer.fire||aiming,view:art.view(),
      x:moving?moveStick.x:down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),
      y:moving?moveStick.y:down('KeyS','ArrowDown')-down('KeyW','ArrowUp')};
    while(acc>=step && run.mode==='playing'){P.update(run,input,step);acc-=step;}
    for(const e of run.events){art.event(e,quiet.checked);sound.event(e);}
    run.events.length=0;
    if(run.mode!=='playing')conclude(time);
    else if(ui<=0){paintHud();ui=.072;}
  } else if(mode==='win'&&finishTimer>0){
    finishTimer-=dt;
    if(finishTimer<=0){$('overlay').hidden=false;focusResults();}
  }
  if(mode!=='home'&&!document.hidden)art.render(run,mode==='paused'?pausedAt:time,mode==='paused'?0:dt,pointer,mode,quiet.checked);
  sound.tick(run,mode,dt);
  requestAnimationFrame(frame);
}
screen('home');
requestAnimationFrame(frame);
})();

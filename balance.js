(() => {
'use strict';
const DAY_LENGTH = 210, ESSENCE = 2;
const alphaKills = (stage,index) => index===0 ? 34+stage*5 : 81+stage*11;
const FIRST_ALPHA_WAIT=33, ALPHA_INTERVAL=31;
const ESSENCE_LIFE=24, ALPHA_RETRY_WAIT=9;
const retryKills = stage => 66+stage*10;
const WAVE_TIME=20;
const FINAL_KILLS = 28, FINAL_WAIT = 12;
const BOSS_RADIUS = 52;
const bossPhases = [
  {name:'Пробуждение',color:'#ffbf94',cycle:['dash','spit','barrier'],wind:.74,cool:2.78},
  {name:'Разлом',color:'#edb3ff',cycle:['rise','barrier','ring','dash'],wind:.66,cool:2.42},
  {name:'Пульсар',color:'#ffd777',cycle:['pulse','dash','rift','barrier','spit'],wind:.57,cool:2.09}
];
const EDGE_WARNING=1.04, EDGE_ACTIVE=.80;
// name, magazine, cycle, reload, damage, projectiles, spread, speed, range, color, unlock, effect
const guns = [
  ['Автомат «Вектор»',30,.112,1.06,24,1,.10,980,740,'#ffd095',0,'auto','Универсальный автоматический огонь'],
  ['Лепесток',9,.32,.94,13,6,.56,845,420,'#ff929f',0,'fan','Широкий веер из шести зарядов'],
  ['Грозовой узел',11,.27,1.04,56,1,.018,1020,650,'#8dd5ff',0,'chain','Молния перескакивает между мутантами'],
  ['Ноль-К',12,.19,1,36,1,.055,890,650,'#99f2ec',0,'cryo','Замедляет даже крупных мутантов'],
  ['Гелиос',6,.55,1.22,130,1,.045,645,680,'#ffaf64',1,'plasma','Взрывает плазму при ударе'],
  ['Игла',7,.49,1.15,150,1,.012,1490,1050,'#bab6ff',1,'rail','Пробивает несколько целей и их броню'],
  ['Орбита',5,.45,1.15,84,1,.035,720,420,'#ff8fdd',2,'disc','Возвращается и повторно поражает цели'],
  ['Мицелий',7,.43,1.09,38,1,.035,700,580,'#d0f489',2,'spore','Оставляет живое облако с уроном по площади'],
  ['Тяготение',4,.70,1.3,96,1,.02,590,570,'#efb1fc',3,'gravity','Стягивает обычных мутантов к месту удара'],
  ['Резонатор',8,.38,1.07,76,1,.025,550,470,'#9dabff',3,'shock','Растущая волна оглушает и проходит сквозь толпу'],
  ['Солнечный рой',6,.50,1.12,88,1,.06,760,620,'#f7e56d',4,'cluster','Поражает ближайших врагов вспышкой и разбрасывает десять осколков'],
  ['Симбионт',14,.18,1.16,46,1,.045,940,670,'#65e5ab',4,'seed','Прикрепляет к цели заряд, взрывающийся с задержкой']
];
// name, body tint, radius, health, speed, unlock, experience
const species = [
  ['Бродяга','#ec9077',15,42,84,0,6], ['Прыгун','#d7a6fc',17,60,91,23,9],
  ['Бегун','#f5b65f',11,25,139,51,7], ['Панцирник','#b3be81',24,126,54,111,15],
  ['Плевун','#81d7a4',17,58,76,173,12], ['Слепой охотник','#87ced0',16,72,112,235,14],
  ['Ночной охотник','#a0a6f4',15,73,110,320,15], ['Таранщик','#f78ba1',25,132,73,406,19],
  ['Обходчик','#e0db85',16,84,121,490,17], ['Усилитель','#cf87cd',22,115,71,601,21]
];
const zones = [
  {name:'Место крушения', bg:'#344648', floor:'#5a6058', line:'#7d7966', light:'#f4a38e', dark:'#31414f', count:33, prop:'wild', alphaTypes:[1,3], entryBuff:null,
    rim:['#22323a','#4b575a','#69736a'],
    edge:{kind:'spikes',color:'#e6b28f',notice:'Шипы на осыпи',reach:.073,r:30}
  },
  {name:'Инопланетный лес', bg:'#263d3b', floor:'#405a49', line:'#537f65', light:'#a0e6a8', dark:'#243847', count:47, prop:'tree', terrain:'brush', alphaTypes:[2,4], entryBuff:4,
    rim:['#253b38','#3d6253','#5d7f61'],
    edge:{kind:'vines',color:'#b6dd99',notice:'Корни удерживают скафандр',reach:.103,r:41}
  },
  {name:'Цветущие равнины', bg:'#504454', floor:'#70576d', line:'#8f7482', light:'#ffd0bf', dark:'#3a3955', count:18, prop:'stone', terrain:'bloom', alphaTypes:[3,6], entryBuff:6,
    rim:['#42354b','#715769','#927780'],
    edge:{kind:'gust',color:'#f5d2b1',notice:'Порыв ветра',reach:.142,r:53}
  },
  {name:'Кристаллические каньоны', bg:'#353a53', floor:'#555168', line:'#7b7293', light:'#c3b7fe', dark:'#252c54', count:47, prop:'crystal', alphaTypes:[5,7], entryBuff:4,
    rim:['#312e4c','#555073','#867aa1'],
    edge:{kind:'shards',color:'#d2bbff',notice:'Кристаллический разряд',reach:.086,r:36}
  },
  {name:'Биолюминесцентные болота', bg:'#1d3a40', floor:'#3a5f5b', line:'#52897d', light:'#91f8e3', dark:'#21384c', count:26, prop:'fungus', terrain:'mire', alphaTypes:[4,8], entryBuff:6,
    rim:['#193845','#315c5d','#427e76'],
    edge:{kind:'mire',color:'#9de2c6',notice:'Вязкая споровая пыль',reach:.114,r:46}
  },
  {name:'Инопланетные руины', bg:'#3b3a44', floor:'#61545a', line:'#8e7779', light:'#f7bf9d', dark:'#2b293c', count:40, prop:'ruin', terrain:'pulse', alphaTypes:[7,9], entryBuff:4,
    rim:['#382f41','#5d515e','#867677'],
    edge:{kind:'arc',color:'#edbd92',notice:'Разряд руин',reach:.102,r:37}
  }
];
const levels = [
  {name:'Базовый', pace:1, tempo:.79, pursuit:1.10, reinforcements:0,
    waveTrim:3, waveInterval:2.28, alternateSurge:false,
    escortCap:7, escortGroup:2, escortInterval:6.8, portalGroup:1,
    bossWindBonus:.12, supportCap:19, supportTempo:.79,
    evo:.84, hp:.84, damage:.78, loot:1.32, sense:.9},
  {name:'Продвинутый', pace:1.12, tempo:1.075, pursuit:1.17, reinforcements:4,
    waveTrim:1, waveInterval:2.16, alternateSurge:false,
    escortCap:9, escortGroup:2, escortInterval:6.8-.65, portalGroup:1,
    bossWindBonus:0, supportCap:23, supportTempo:1,
    evo:1, hp:1, damage:1, loot:1, sense:1},
  {name:'Опытный', pace:1.24, tempo:1.27, pursuit:1.21, reinforcements:7,
    waveTrim:0, waveInterval:2.14, alternateSurge:true,
    escortCap:11, escortGroup:3, escortInterval:6.8-2*.65, portalGroup:2,
    bossWindBonus:0, supportCap:25, supportTempo:1.15,
    evo:1.12, hp:1.08, damage:1.22, loot:.96, sense:1.12}
];
const buffs = [
  // icon, full name, color, duration, map label
  ['»','Спринт','#86e5f7',14,"Спринт"], ['✦','Перегрузка','#ffc983',13,"Урон"], ['≋','Ускоритель огня','#ff9e81',13,"Темп"],
  ['↻','Мгновенная подача','#b6ed8d',14,"Подача"], ['⬡','Щит до первого удара','#d9b8ff',54,"Щит"],
  ['◎','Магнит трофеев','#a4ebc1',15,"Магнит"], ['❄','Криополе','#95eaff',11,"Крио"],
  ['◆','Фазовая броня до первого удара','#eec6a6',30,"Броня"], ['✴','Трофейный импульс','#f9dd84',12,"Импульс"]
];
const mutations = [
  ['Панцирь','#a4e3ff'], ['Ускорение','#ffe290'], ['Кислота','#a0f6a0'],
  ['Засада','#dcabff'], ['Регенерация','#86ffcf'], ['Споровый взрыв','#f2c3ff']
];
const waves = {
  surge:16.5, openingDelay:.8, sectorDelay:3, cap:73, finalSectorCap:69,
  baseCap:34, capPerSector:7, capPerWave:4, alphaCap:15, alphaCapPerSector:3, quietCap:26,
  bossGroup:2, surgeGroup:5, sectorsPerExtra:3, largeGroupPenalty:2, quietGroup:4,
  bossInterval:3.1, sectorAcceleration:.075, quietInterval:2.85, trimDelay:.075,
  ambushFirst:22, ambushInterval:19, ambushJitter:9, speciesInterval:43,
  sectorHealth:.12, timeHealth:.30, healthRamp:630, sectorSpeed:.028
};
const alpha = {
  baseHealth:350, speciesHealth:2.1, speed:.91, regenDelay:2.4, regenRate:.012,
  escortDelay:4.4, escortRetry:1.5, supportDelay:7.5, supportInterval:12.2,
  supportRetry:2, playerRange:610, allyRange:245, supportGroup:8,
  boostTime:4.3, healBoostTime:2.6, healFraction:.12, escortTypesEarly:[0,1,2], escortTypes:[0,2,4,5,8]
};
const boss = {
  species:7, health:5250, speed:1.92, secondPhase:.66, thirdPhase:.30,
  dashSpeed:424, dashPhaseSpeed:33, walkPhaseSpeed:.09, dashTime:.78,
  contactDamage:5, spitSpeed:365, spitPhaseSpeed:32, spitDamage:4,
  ringSpeed:298, ringPhaseSpeed:34, ringDamage:3, pulseSpeed:315, pulseDamage:4,
  riseDamage:4, riftDamage:5, barrierHealth:175, barrierLife:6.5
};
const loot = {
  capacity:96, defaultLife:65, recovery:2, extraHeartCap:6, entryLife:28,
  essencePull:77, buffPull:50, magnetPull:225, pullSpeed:240,
  heart:{min:.083,max:.109,first:30,interval:55,life:45},
  kit:{chance:.035,first:38,interval:28,life:40,missingHealth:3,guarantee:68},
  gun:{chance:.075,interval:8,life:48},
  buff:{chance:.267,mutatedChance:.38,life:21,cap:38,shieldHealth:9,shieldChance:.22}
};
const player = {
  health:20, speed:232, sprint:1.37, mire:.79, pulse:1.16, drag:.61,
  fireRate:.69, damageBoost:1.48, trophyDamage:1.17, quickReload:.55,
  shieldGrace:.47, damageGrace:.86
};
const evolution = {minAge:6, baseAge:13, ageVariation:16, sectorAge:.85,
  healthScale:1.14, recovery:.20, haste:1.31, regenRate:.065};
const structure = {baseHealth:145, radiusHealth:3, sectorHealth:18};
const balance={DAY_LENGTH,ESSENCE,FIRST_ALPHA_WAIT,ALPHA_INTERVAL,ESSENCE_LIFE,ALPHA_RETRY_WAIT,WAVE_TIME,FINAL_KILLS,FINAL_WAIT,
  BOSS_RADIUS,EDGE_WARNING,EDGE_ACTIVE,alphaKills,retryKills,bossPhases,guns,species,zones,levels,buffs,mutations,
  waves,alpha,boss,loot,player,evolution,structure};
if(typeof module!=='undefined')module.exports=balance;
else globalThis.PlanetBalance=balance;
})();

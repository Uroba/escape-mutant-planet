(() => {
'use strict';
const P=globalThis.Planet, {TAU,W,H,clamp,dist}=P;
const oval=(c,x,y,w,h,fill)=>{
  c.beginPath();c.ellipse(x,y,Math.max(.01,w),Math.max(.01,h),0,0,TAU);c.fillStyle=fill;c.fill();
};
function path(c,points,color) {
  c.beginPath();
  const last=points[points.length-1], first=points[0];
  c.moveTo((last[0]+first[0])/2,(last[1]+first[1])/2);
  for(let i=0;i<points.length;i++){
    const p=points[i],n=points[(i+1)%points.length];
    c.quadraticCurveTo(p[0],p[1],(p[0]+n[0])/2,(p[1]+n[1])/2);
  }
  c.closePath();c.fillStyle=color;c.fill();
}
function lit(c,x,y,r,high,low){
  const g=c.createRadialGradient(x-r*.30,y-r*.36,0,x,y,r);
  g.addColorStop(0,high);g.addColorStop(1,low);
  return g;
}
function pill(c,x,y,w,h,r,fill){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
}
function line(c,points,color,width=1) {
  c.beginPath();c.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.stroke();
}
function ring(c,x,y,r,color,width=1,scale=.78) {
  c.beginPath();c.ellipse(x,y,Math.max(.01,r),Math.max(.01,r*scale),0,0,TAU);
  c.lineWidth=width;c.strokeStyle=color;c.stroke();
}
function bloom(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color+'7e');g.addColorStop(.33,color+'2c');g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}


const glyphs=[
  'M2 7h17a2 2 0 0 1 0 4h-5l-3 6H7l2-6H4a2 2 0 0 1-2-2zM20 8h2v2h-2z',
  'M12 21c-5-4-8-8-8-14 0-2 2-3 4-2l4 6 4-6c2-1 4 0 4 2 0 6-3 10-8 14zM11 3h2l-1 7z',
  'M13 2a1 1 0 0 1 1 2l-2 5h6c1 0 2 1 1 2l-7 10c-1 1-2 0-2-1l2-6H6a1.5 1.5 0 0 1-1-2z',
  'M10 3a2 2 0 0 1 4 0v5l4-2a2 2 0 0 1 2 3l-4 3 4 3a2 2 0 0 1-2 3l-4-2v5a2 2 0 0 1-4 0v-5l-4 2a2 2 0 0 1-2-3l4-3-4-3a2 2 0 0 1 2-3l4 2z',
  'M12 3c6 0 9 4 9 9s-4 9-9 9-9-3-9-9 4-9 9-9zm0 5a4 4 0 1 0 0 8 4 4 0 1 0 0-8z',
  'M2 13 20 4c2-1 3 1 2 2L12 20c-1 2-3 1-3-1l1-5-6 2c-2 0-3-2-2-3z',
  'M4 4c5 0 11 2 16 9 1 2 0 4-2 5-2 1-4 0-5-2l-3-5-4-1C2 9 2 5 4 4zM6 14a2 2 0 1 0 0 4 2 2 0 1 0 0-4z',
  'M12 3c6 0 10 4 10 8 0 2-2 3-4 3H6c-2 0-4-1-4-3 0-4 4-8 10-8zm-3 13h6l1 3c0 2-2 2-4 2s-4 0-4-2z',
  'M3 9c3-6 13-8 17-2 5 8-3 16-10 14-4-1-6-5-4-8 3-4 9-1 6 2-1 1 1 2 2 1 3-4-2-8-6-6-3 1-4 0-5-1z',
  'M7 4a2 2 0 0 1 1 3c-3 3-3 7 0 10a2 2 0 0 1-3 2c-4-4-4-10 0-14zM12 5a2 2 0 0 1 3 0c4 4 4 10 0 14a2 2 0 0 1-3-2c3-3 3-7 0-10zM20 8a4 4 0 0 1 0 8z',
  'M4 7a2 2 0 1 1 0 4 2 2 0 1 1 0-4zm9-5a3 3 0 1 1 0 6 3 3 0 1 1 0-6zm7 8a2 2 0 1 1 0 4 2 2 0 1 1 0-4zm-9 1a5 5 0 1 1 0 10 5 5 0 1 1 0-10z',
  'M19 3c2 0 3 2 2 4-1 7-5 13-12 14-3 0-5-2-5-5 0-7 7-12 15-13zM8 17c2-2 5-5 9-8-4 1-8 3-10 7z'
];
function iconSvg(id){
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+glyphs[id]+'"/></svg>';
}
const buffGlyphs=[
  'M3 6l6 6-6 6m9-12 6 6-6 6',
  'M13 2 5 13h6l-1 9 9-12h-7z',
  'M7 5h13M4 12h13M2 19h13',
  'M20 10a8 8 0 1 0-2 8m2-14v6h-6',
  'M12 2l8 4v6c0 5-4 8-8 10-4-2-8-5-8-10V6z',
  'M6 4v10a6 6 0 0 0 12 0V4M6 8h3m6 0h3',
  'M12 2v20M3 7l18 10M3 17 21 7M9 5l3 3 3-3m-6 14 3-3 3 3',
  'M12 3l8 9-8 9-8-9zm0 4v10',
  'M12 2v5m0 10v5M2 12h5m10 0h5M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3'
];
const buffIcons=buffGlyphs.map(d=>new Path2D(d));
function buffSvg(id){
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="'+buffGlyphs[id]+'"/></svg>';
}

function texture(c,map,random) {
  const scale=5, sw=Math.ceil(W/scale), sh=Math.ceil(H/scale);
  const small=document.createElement('canvas');small.width=sw;small.height=sh;
  const out=small.getContext('2d'), im=out.createImageData(sw,sh);
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  const base=rgb(map.zone.bg), highlight=rgb(map.zone.floor);
  function layer(step){
    const cols=Math.ceil(sw/step)+2, rows=Math.ceil(sh/step)+2;
    const grid=Float32Array.from({length:cols*rows},random);
    return (x,y)=>{
      const ix=Math.floor(x/step),iy=Math.floor(y/step),offset=iy*cols+ix;
      const a=x/step-ix,b=y/step-iy,u=a*a*(3-2*a),v=b*b*(3-2*b);
      const t=grid[offset]*(1-u)+grid[offset+1]*u,
        q=grid[offset+cols]*(1-u)+grid[offset+cols+1]*u;
      return t*(1-v)+q*v;
    };
  }
  const land=layer(63), mottles=layer(26), detail=layer(7);
  for(let y=0,i=0;y<sh;y++)for(let x=0;x<sw;x++,i+=4){
    const n=land(x,y)*.66+mottles(x,y)*.24+detail(x,y)*.10;
    const mix=clamp((n-.22)*1.47,0,.97), speck=(random()-.5)*5;
    for(let ch=0;ch<3;ch++)im.data[i+ch]=base[ch]+(highlight[ch]-base[ch])*mix+speck;
    im.data[i+3]=255;
  }
  out.putImageData(im,0,0); c.drawImage(small,0,0,W,H);
}
function frond(c,x,y,h,a,width,color,vein) {
  const dx=Math.cos(a)*h,dy=Math.sin(a)*h;
  const wx=-Math.sin(a)*width,wy=Math.cos(a)*width;
  c.beginPath();c.moveTo(x,y);
  c.quadraticCurveTo(x+dx*.37+wx,y+dy*.37+wy,x+dx,y+dy);
  c.quadraticCurveTo(x+dx*.58-wx*.73,y+dy*.58-wy*.73,x,y);
  c.fillStyle=color;c.fill();
  line(c,[[x,y],[x+dx*.49+wx*.07,y+dy*.49+wy*.07],[x+dx*.87,y+dy*.87]],vein,Math.max(.6,width*.13));
}
function scrub(c,x,y,r,z,style) {
  oval(c,x+3,y+2,r*.95,r*.31,'#151e2752');
  const palette=z.prop==='wild' ? ['#ad7b84','#c99391','#487570','#f1b2a3'] :
    z.prop==='stone'?['#a86f92','#ca8ca4','#6b7d77','#f6b7b6']:
    z.prop==='tree'?['#427c6b','#589b79','#4b695f','#a4d5a1']:
    z.prop==='crystal'?['#766e9a','#9b84ab','#686b91','#b2a5d5']:
    z.prop==='fungus'?['#388e89','#69b4a2','#637da2','#adf0df']:
    ['#877777','#a78582','#6e7374','#d9a693'];
  for(let i=0;i<5;i++){
    const a=-Math.PI+.26+i*.55+(style-.5)*.38;
    frond(c,x+(i-2)*r*.13,y,r*(.61+.18*((i+Math.floor(style*13))%3)),a,r*(.15+i%2*.058),palette[i%3],palette[3]+'85');
  }
  if(style>.61){
    line(c,[[x,y],[x+2,y-r*.91]],palette[2],1);
    oval(c,x+2,y-r*.94,r*.18,r*.11,palette[3]);
    oval(c,x+2,y-r*.94,r*.062,r*.049,'#fff1d1b5');
  }
}
function naturalRock(c,r,v,z){
  const l=-r*(.72+v*.20), h=r*(.87+v*.39);
  const outline=[[l,r*.23],[-r*.82,-h*.56],[-r*.24,-h],[r*.58,-h*.87],[r*.88,-h*.39],[r*.93,r*.24],[r*.31,r*.52],[-r*.48,r*.47]];
  path(c,outline,z.prop==='wild'?'#3e4b53':'#594d63','#29333c',1.7);
  const grad=c.createLinearGradient(-r,-h,r,r*.1);
  grad.addColorStop(0,z.prop==='wild'?'#949d91':'#b49da9');
  grad.addColorStop(1,z.prop==='wild'?'#666d6a':'#776780');
  path(c,[[l,r*.23],[-r*.82,-h*.56],[-r*.24,-h],[r*.58,-h*.87],[r*.88,-h*.39],[r*.14,-r*.03],[-r*.37,r*.09]],grad);
  path(c,[[r*.14,-r*.03],[r*.88,-h*.39],[r*.93,r*.24],[r*.31,r*.52],[-r*.07,r*.28]],z.prop==='wild'?'#505b63':'#65596f');
  line(c,[[-r*.66,-h*.56],[-r*.23,-h*.76],[-r*.02,-h*.72],[r*.43,-h*.74]],'#e4d9c473',1.6);
  line(c,[[-r*.17,-h*.79],[-r*.13,-h*.40],[r*.11,-h*.22],[r*.14,-r*.03]],'#393e4a95',1.4);
  line(c,[[r*.58,-h*.39],[r*.53,-h*.23],[r*.67,-h*.17]],'#d3c7c16e',1.1);
  scrub(c,-r*.61,r*.37,r*.48,z,v);
  if(v>.39)scrub(c,r*.61,r*.36,r*.40,z,1-v);
}
function perimeter(c,map,random){
  const z=map.zone;
  const palette=[
    ['#22323a','#4b575a','#69736a'],['#253b38','#3d6253','#5d7f61'],
    ['#42354b','#715769','#927780'],['#312e4c','#555073','#867aa1'],
    ['#193845','#315c5d','#427e76'],['#382f41','#5d515e','#867677']
  ][map.index];
  for(let i=0;i<162;i++){
    const a=(i+(random()-.5)*1.65)*TAU/162;
    const dense=.5+.5*Math.sin(a*13+map.index*1.4+Math.sin(a*7));
    const depth=-.020+(random()-.5)*.066;
    const p=P.edgePoint(map,a,depth), v=random(), r=13+random()*29+dense*14;
    const tangent=P.angle(p,P.edgePoint(map,a+.015,depth));
    c.save();c.translate(p.x,p.y);
    oval(c,r*.09,3,r*1.96,r*.95,lit(c,0,0,r*1.7,palette[0],palette[0]+'20'));
    if(map.index===1){
      oval(c,0,0,r*1.35,r*.70,lit(c,0,0,r*1.5,palette[1],palette[0]));
      scrub(c,-r*.51,-r*.04,r*.9,z,1-v);scrub(c,r*.42,-r*.2,r*1.32,z,v);
      if(v>.58){
        const h=r*(.80+v*.53);
        edgeRibbon(c,-r*.48,-r*.3,r*.94,-h*.22,r*.24,'#494d57');
        scrub(c,0,-h*.81,r*.91,z,v);
        oval(c,0,-h*.48,r*.62,r*.48,lit(c,-r*.1,-h*.62,r*.75,'#78a878','#385f58'));
      }
    }else if(map.index===2){
      for(let k=-1;k<=1;k++){
        const x=k*r*.55,y=Math.sin(v*8+k)*r*.20;
        oval(c,x,y,r*.88,r*.45,lit(c,x,y-r*.14,r,palette[2],palette[0]));
        if(k!==0||v>.5)scrub(c,x,y-r*.14,r*(.50+.33*v),z,v);
      }
    }else if(map.index===3){
      oval(c,0,0,r*1.35,r*.77,lit(c,0,-r*.15,r*1.25,palette[1],palette[0]));
      crystal(c,-r*.44,3,r*.48,palette[2],palette[1],-.42);
      if(v>.23)crystal(c,r*.28,-r*.13,r*(.58+.55*v),palette[2],palette[1],v>.45?1:-1);
      if(v>.64)crystal(c,r*.74,r*.19,r*.39,'#ab8bb6',palette[1],.72);
    }else if(map.index===4){
      oval(c,0,0,r*1.8,r*.81,lit(c,0,-4,r*1.8,palette[2],palette[0]));
      oval(c,-r*.51,r*.02,r*.62,r*.39,'#284857ac');
      scrub(c,r*.35,-r*.03,r*.93,z,v);
      if(v>.48){
        const h=r*.49;
        line(c,[[0,0],[1,-h]],'#8da9a4',3);
        oval(c,1,-h,r*.31,r*.13,lit(c,0,-h,r*.38,'#a9d5d0','#4f8496'));
      }
    }else{
      if(map.index===5&&v>.34){
        c.rotate(tangent+(v-.5)*.77);
        for(const [x,y,n] of [[-r*.56,3,.67],[r*.40,-r*.11,.86],[r*.27,r*.49,.43]]){
          pill(c,x-r*n,y-r*n*.49,2*r*n,r*n*.98,r*n*.19,lit(c,x,y-r*n*.4,r*n*1.24,palette[2],palette[0]));
          if(n>.7&&v>.57)line(c,[[x-r*.48,y-r*.20],[x+r*.32,y-r*.23]],z.light+'69',2);
        }
      }else{
        for(let k=-1;k<=1;k++){
          const x=k*r*.57,y=Math.sin(v*7+k)*r*.25,n=r*(k===0?.94:.48);
          oval(c,x,y+3,n*1.2,n*.61,palette[0]);
          path(c,[[x-n,y],[x-n*.6,y-n*.57],[x+n*.31,y-n*.77],[x+n*.83,y-n*.22],[x+n*.42,y+n*.29],[x-n*.52,y+n*.34]],
            lit(c,x-n*.16,y-n*.21,n*1.1,palette[2],palette[1]));
        }
      }
      if(v>.6)scrub(c,r*.32,1,r*.63,z,v);
    }
    c.restore();
  }
}

function ground(map) {
  const tile=document.createElement('canvas');tile.width=W;tile.height=H;
  const c=tile.getContext('2d'), z=map.zone;
  const random=P.rng(map.index*17891+89);
  c.fillStyle='#131e2b';c.fillRect(0,0,W,H);
  const shape=new Path2D();
  for(let i=0;i<=216;i++){
    const p=P.edgePoint(map,i/216*TAU);
    if(!i)shape.moveTo(p.x,p.y);else shape.lineTo(p.x,p.y);
  }
  shape.closePath();c.save();c.clip(shape);
  texture(c,map,random);
  for(let i=0;i<128;i++){
    const a=random()*TAU,p=P.edgePoint(map,a,.02+random()*.016);
    const r=36+random()*39;
    oval(c,p.x,p.y,r,r*.58,'#202e3d64');
    if(i%3) scrub(c,p.x,p.y,9+random()*19,z,random());
  }
  for(let i=0;i<91;i++){
    const x=230+random()*(W-460),y=200+random()*(H-400);
    if(!P.inside(map,x,y,160))continue;
    const r=56+random()*140;
    bloom(c,x,y,r,z.light);
    for(let j=0;j<12;j++){
      const a=j*2.4,d=r*(.1+.55*random()), sx=x+Math.cos(a)*d,sy=y+Math.sin(a)*d;
      scrub(c,sx,sy,5+random()*14,z,random());
      if(j%3===0){
        const h=10+random()*11;
        line(c,[[sx,sy],[sx+3,sy-h]],z.line,1.9);
        oval(c,sx+3,sy-h,4.6,3.2,z.light);
        oval(c,sx+1.8,sy-h-.8,1.6,1.2,'#fff3d5ab');
      }
    }
  }
  for(let i=0;i<10500;i++){
    const x=random()*W,y=random()*H;
    c.fillStyle=i%2?'#fff1d714':'#0d18202a';c.fillRect(x,y,1+random()*2,1+random()*1.5);
  }
  for(const d of map.decor) {
    c.save();c.translate(d.x,d.y);c.rotate(d.a);
    const t=2+d.s*7;
    if(d.v>.61 && (d.v>.75 || map.index===0 || map.index===2)){
      c.rotate(-d.a);
      scrub(c,0,0,5+d.s*11,z,d.v);
      if(d.v>.90) scrub(c,d.s*15,d.s*5,5+d.s*5,z,1-d.v);
    } else if(d.v<.28){
      line(c,[[-t,2],[-3,-1],[t,-1]],z.line,.85);
      if(d.v<.09) line(c,[[2,1],[t+5,1]],z.line,.65);
    } else if(d.v<.52){
      path(c,[[-t,0],[-t*.39,-t*.49],[t*.55,-t*.57],[t*.96,0],[0,t*.31]],z.floor);
      c.globalAlpha=.42;line(c,[[-t*.39,-t*.49],[t*.55,-t*.57]],z.light,.65);
    } else if(d.v<.69){
      if(map.index===5){
        line(c,[[-t,0],[0,0],[t,3]],z.line,1.7);
        if(d.s>.74) line(c,[[0,0],[0,-t]],z.line,1.4);
      } else {
        line(c,[[-5,1],[0,-3],[3,-10]],z.line,1.25);
        line(c,[[0,-3],[6,-5]],z.line,1.1);
        oval(c,3,-10,1.3,1.8,z.light);
      }
    }
    c.restore();
  }
  for(const o of map.terrain){
    c.save();c.translate(o.x,o.y);
    const r=o.r, kind=z.terrain;
    oval(c,0,0,r,r*.88,kind==='mire'?'#152b3c':z.floor);
    ring(c,0,0,r,z.line,2,.86);
    if(kind==='mire') for(let i=0;i<5;i++) ring(c,i*13-r*.4,Math.sin(i)*13,8+i*2,'#73fbd446',1,.47);
    if(kind==='pulse'){
      ring(c,0,0,r*.83,'#ecb95b85',2,.86);
      path(c,[[0,-r*.52],[r*.57,0],[0,r*.52],[-r*.57,0]],'#e9a95c23',z.line,1.6);
    }
    for(let i=0;i<14;i++){
      const a=i*2.39996, d=Math.sqrt(i/14)*r*.9, x=Math.cos(a)*d,y=Math.sin(a)*d;
      if(kind==='mire')oval(c,x,y,1.7,1.5,'#6fffe2');
      if(kind==='brush'||kind==='bloom'){
        line(c,[[x,y+4],[x-2,y-4],[x+3,y-11]],z.light,1.2);
        oval(c,x+3,y-11,kind==='bloom'?4:2,2.6,z.light);
      }
    }
    c.restore();
  }
  c.restore();
  perimeter(c,map,random);
  return tile;
}
function crystal(c,x,y,r,tint,back,lean=1) {
  path(c,[[x-r*.44,y],[x-r*.6,y-r*.68],[x+lean*r*.25,y-r*1.64],[x+r*.57,y-r*.81],[x+r*.32,y+r*.13]],back,'#242649',1.6);
  path(c,[[x-r*.44,y],[x-r*.6,y-r*.68],[x+lean*r*.25,y-r*1.64],[x+r*.07,y-r*.62],[x+r*.12,y+r*.04]],tint);
  line(c,[[x-r*.6,y-r*.68],[x+r*.07,y-r*.62],[x+r*.57,y-r*.81]],'#ece9ff76',1);
}
function prop(c,o,z) {
  const {x,y,r,v}=o;
  c.save();c.translate(x,y);
  oval(c,7,r*.25,r*1.21,r*.76,'#10182475');
  if(z.prop==='wild'&&v>.73){
    for(let i=0;i<5;i++) scrub(c,(i-2)*r*.32,Math.sin(i)*r*.31,r*(.56+i%2*.29),z,(v+i*.36)%1);
    scrub(c,0,3,r*1.25,z,.78);
  } else if(z.prop==='scrap'){
    c.rotate((v-.5)*1.6);
    path(c,[[-r,r*.27],[-r,-r*.65],[-r*.35,-r*1.22],[r*.82,-r*.96],[r,r*.42],[r*.31,r*.78]],'#26293a','#1b2233',2);
    path(c,[[-r,-r*.65],[-r*.34,-r*1.29],[r*.77,-r*.99],[r*.91,-r*.04],[r*.22,r*.25],[-r*.77,-r*.12]],'#8e8390','#24293c',2);
    path(c,[[-r*.88,-r*.60],[-r*.58,-r*.85],[r*.35,-r*.72],[r*.41,-r*.54]],v>.5?'#e39c70':'#76b2af');
    line(c,[[r*.22,r*.25],[r*.3,r*.72]],'#ada1a172',2);
    line(c,[[-r*.68,-r*.30],[-r*.09,-r*.20],[r*.37,-r*.28]],'#443247',2);
    for(let i=0;i<3;i++)oval(c,-r*.24+i*r*.22,-r*.43,2,2,'#eccb9d');
  } else if(z.prop==='tree'){
    path(c,[[-r*.39,r*.47],[-r*.25,-r*.71],[r*.14,-r*.96],[r*.32,r*.29],[r*.12,r*.63]],'#594757','#282f3a',2);
    line(c,[[-r*.13,r*.38],[0,-r*.69]],'#bd8d92',2);
    for(let i=0;i<6;i++){
      const a=i*TAU/6+v*2, dx=Math.cos(a)*r*.52,dy=Math.sin(a)*r*.48-r*.91;
      path(c,[[0,-r*.68],[dx-r*.48,dy-r*.34],[dx,dy-r*.65],[dx+r*.44,dy-r*.28],[dx+r*.42,dy+r*.23]],i%2?'#3b8c75':'#285d60','#1a454d',1.4);
      line(c,[[0,-r*.68],[dx,dy-r*.53]],'#86de9a',1.25);
    }
    oval(c,0,-r*.92,5,4,'#c1f4ac');
  } else if(z.prop==='crystal'){
    crystal(c,-r*.48,r*.1,r*.67,'#8586df','#504c90',-.8);
    crystal(c,r*.46,r*.22,r*.64,'#aa81df','#594689',1);
    crystal(c,0,0,r*1.12,'#acb4ff','#6263ae',v>.5?1:-1);
    oval(c,r*.07,-r*.97,2.5,4,'#e2ddff');
  } else if(z.prop==='fungus'){
    for(let i=0;i<4;i++){
      const dx=(i-1.5)*r*.48,dy=(i%2)*r*.35, h=r*(i===1?1.30:.77), w=r*(i===1?.54:.35);
      line(c,[[dx,dy+r*.17],[dx+2,dy-h]],'#b0b5a2',Math.max(2,r*.14));
      oval(c,dx+1,dy-h,w,w*.54,i%2?'#44b09a':'#7b9cda');
      oval(c,dx-w*.25,dy-h-w*.27,w*.61,w*.22,i%2?'#adffe0':'#c4bcfb');
      oval(c,dx+w*.47,dy-h,2,2,'#ddffe5');
    }
  } else if(z.prop==='ruin'){
    const a=r*.73,h=r*(.85+v*.62);
    path(c,[[-a,0],[-a,-h],[0,-h-r*.50],[a,-h],[a,0],[0,r*.38]],'#65566a','#292738',2);
    path(c,[[0,-h+r*.46],[a,-h],[a,0],[0,r*.38]],'#3d4357');
    path(c,[[-a,-h],[0,-h-r*.50],[a,-h],[0,-h+r*.46]],'#9c8998','#3b3a4e',1.6);
    line(c,[[-r*.31,-h*.39],[0,-h*.10],[r*.32,-h*.40]],'#ffbf77',2);
    line(c,[[0,-h*.10],[0,-h*.43]],'#ffbf77',2);
  } else {
    naturalRock(c,r,v,z);
  }
  c.restore();
}
function structure(c,r,v,z){
  const style=(Math.floor(v*10)+['wild','tree','stone','crystal','fungus','ruin'].indexOf(z.prop))%5;
  const dark=z.dark, l=z.light;
  oval(c,4,4,r*1.23,r*.66,'#1019237e');
  if(style===0||style===3){
    for(const x of [-r*.48,r*.48]){
      pill(c,x-r*.22,-r*1.18,r*.46,r*1.52,r*.18,lit(c,x,-r*.85,r,z.line,dark));
      pill(c,x-r*.078,-r*.95,r*.15,r*.6,5,l+'bd');
    }
    pill(c,-r*.75,-r*1.21,r*1.5,r*.46,r*.21,lit(c,0,-r*1.1,r,z.floor,z.line));
    oval(c,0,-r*.97,r*.19,r*.117,l);
    oval(c,0,0,r*.45,r*.28,l+'38');
  }else if(style===1){
    oval(c,0,-r*.18,r*.94,r*.69,lit(c,0,-r*.44,r,z.line,dark));
    oval(c,-r*.15,-r*.47,r*.64,r*.57,lit(c,0,-r*.78,r,l+'ae',z.floor));
    for(let i=0;i<4;i++)pill(c,-r*.44+i*r*.24,-r*.30,r*.115,r*.21,4,dark);
  }else if(style===2){
    for(let i=0;i<3;i++){
      const x=(i-1)*r*.45, h=r*(i===1?1.7:1.03);
      pill(c,x-r*.19,-h,r*.38,h+r*.22,8,lit(c,x,-h,r,z.line,dark));
      oval(c,x,-h+r*.20,r*.13,r*.16,l);
    }
  }else{
    oval(c,0,-r*.12,r,r*.70,lit(c,0,-r*.38,r,z.line,dark));
    oval(c,0,-r*.54,r*.52,r*.38,lit(c,0,-r*.65,r,l,z.floor));
    oval(c,-r*.16,-r*.65,r*.15,r*.11,'#f7f4dfbb');
    for(const x of [-r*.63,r*.63])pill(c,x-r*.095,-r*.40,r*.19,r*.65,5,l+'c0');
  }
  scrub(c,-r*.8,r*.41,r*.39,z,v);scrub(c,r*.77,r*.25,r*.42,z,1-v);
}
function cacheProps(map) {
  const slots=new Map();
  for(const o of map.solids){
    const key=Math.round(o.r/3)+'/'+Math.round(o.v*9)+'/'+o.structure;
    if(!slots.has(key)){
      const img=document.createElement('canvas');img.width=180;img.height=191;
      const cc=img.getContext('2d'),r=Math.round(o.r/3)*3,v=Math.round(o.v*9)/9;
      if(o.structure){cc.translate(90,127);structure(cc,r,v,map.zone);}
      else prop(cc,{x:90,y:127,r,v},map.zone);
      slots.set(key,img);
    }
    o.sprite=slots.get(key);
  }
}
function drawProp(c,o,t){
  if(o.barrier){
    const {x,y,r,color}=o;
    oval(c,x,y,r*1.14,r*.71,'#24263cbf');
    for(let i=-2;i<=2;i++){
      const dx=i*9, h=37-Math.abs(i)*7;
      pill(c,x+dx-6,y-h,12,h+8,6,lit(c,x+dx,y-h,r,color,'#33334e'));
    }
    if(o.hp<o.max*.65)line(c,[[x-17,y-14],[x-9,y-20],[x+1,y-10],[x+14,y-17]],'#39314a',2.5);
    return;
  }
  c.drawImage(o.sprite,o.x-90,o.y-127);
  if(!o.structure)return;
  const {x,y,r}=o;
  if(o.reactive){
    bloom(c,x,y-r*.37,r*.42,'#ffc983');
    oval(c,x,y-r*.37,r*.115,r*.105,'#ffc983');
  }
  const damage=1-o.hp/o.max;
  if(damage<.22)return;
  c.save();c.translate(x,y-r*.36);
  c.scale(r/32,r/32);
  const crack=[[-20,-3],[-9,-14],[-4,-5],[3,-8],[8,3],[15,6],[19,14]];
  line(c,crack,'#322633',2.8);
  if(damage>.49)line(c,[[-4,-5],[-8,6],[-2,14],[-7,22]],'#322633',2.4);
  if(damage>.73){
    line(c,[[8,3],[13,-8],[20,-11]],'#322633',2.5);
    if(o.reactive)bloom(c,5,1,24,'#ffbd62');
    if(o.reactive)oval(c,7+Math.sin(t*14)*5,-14-Math.abs(Math.sin(t*7))*8,2.3,1.6,'#ffdb99');
  }
  c.restore();
}
function ship(c,x,y,scale=1,quiet=false,time=0,lift=0) {
  c.save();c.translate(x,y-lift);c.scale(scale,scale);c.rotate(-.30);
  oval(c,0,34+lift/scale,119,34,'#0b182382');
  path(c,[[-117,25],[-113,-1],[-61,-54],[15,-63],[85,-35],[128,-8],[133,10],[83,31],[20,45],[-47,48]],'#353747','#151b2b',3);
  path(c,[[-117,5],[-69,-45],[-33,-62],[34,-63],[83,-43],[129,-14],[82,9],[22,21],[-49,23]],'#a9a3a1','#212638',3);
  path(c,[[-106,-2],[-67,-39],[-29,-52],[11,-52],[-22,-34],[-43,7]],'#e0b29b');
  path(c,[[7,-50],[39,-51],[80,-28],[42,-18],[-7,-23]],'#223443','#172332',2);
  path(c,[[15,-45],[38,-46],[67,-30],[40,-25],[2,-27]],'#75b2ad');
  line(c,[[8,-42],[25,-33],[47,-35]],'#c1f4d9',2);
  path(c,[[-78,19],[-48,35],[-89,59],[-150,47],[-130,34]],'#6e6778','#222538',2.5);
  path(c,[[-75,18],[-123,34],[-139,38],[-104,39],[-55,25]],'#d08e74');
  path(c,[[26,17],[97,-6],[127,4],[98,23],[42,40]],'#695a6b','#25273a',2);
  line(c,[[-40,12],[3,12],[26,7],[51,-1]],'#e7c8af',2);
  for(let i=0;i<5;i++) {
    path(c,[[-39+10*i,25],[-33+10*i,25],[-38+10*i,33],[-44+10*i,33]],'#252d3c');
  }
  if(!quiet){
    bloom(c,-59,-18,47,'#ff9364');
    for(let i=0;i<13;i++) {
      const t=(i*.15+time*.42)%1;
      c.globalAlpha=(1-t)*.66;oval(c,-59+Math.sin(i*7)*t*35,-23-t*88,1.5+t*8,1+t*6,i%2?'#ffb06c':'#ac555b');
    }
  }
  c.restore();
}
function weaponSprites(){
  const alloy='#37455f', dark='#172338', steel='#8b9eb2', bright='#fff6e1';
  const make=(gun,paint,muzzle)=>{
    const canvas=document.createElement('canvas');
    canvas.width=116;canvas.height=64;
    const c=canvas.getContext('2d');
    c.scale(2,2);c.translate(13,16);
    const color=gun[9];
    const shell=lit(c,3,-3,35,steel,dark);
    const energy=lit(c,12,-1,24,bright,color);
    pill(c,-7,-4,19,9,4,alloy);
    pill(c,-6,3,7,6,2,dark);
    paint(c,color,shell,energy);
    return {canvas,muzzle};
  };
  const models={
    auto:[34,(c,color,shell)=>{
      pill(c,-10,-4,17,8,3,dark);
      pill(c,-3,-6,26,12,4,shell);pill(c,19,-2,14,4,1.7,steel);
      path(c,[[4,3],[11,3],[10,11],[6,12],[2,10]],dark);
      pill(c,7,-4,14,2,1,color);
      for(let x=11;x<21;x+=4)pill(c,x,1,2,2,1,dark);
      pill(c,29,-3,6,6,2,alloy);
    }],
    fan:[29,(c,color,shell,energy)=>{
      oval(c,10,0,13,7,shell);
      for(const side of [-1,1]){
        path(c,[[7,side*2],[20,side*10],[31,side*7],[27,side*2]],color);
        oval(c,25,side*5,5,2,energy);
      }
      oval(c,20,0,10,2.6,bright);
    }],
    chain:[32,(c,color,shell)=>{
      pill(c,0,-5,31,10,4,shell);
      for(const x of [12,20,29]){
        pill(c,x-1.8,-8,3.6,16,1.8,color);
        oval(c,x,-6.7,2.4,1.8,bright);
      }
      line(c,[[10,1],[16,-2],[21,2],[29,-2]],bright,1.25);
    }],
    cryo:[31,(c,color,shell,energy)=>{
      pill(c,0,-5,29,10,4,shell);
      for(const side of [-1,1]){
        path(c,[[8,side*3],[16,side*10],[22,side*7],[28,side*9],[32,side*3]],color);
        line(c,[[12,side*3],[25,side*4]],bright,1.4);
      }
      oval(c,26,0,5,3,energy);
    }],
    plasma:[32,(c,color,shell,energy)=>{
      oval(c,16,0,16,10,shell);
      oval(c,13,0,8,6,color);oval(c,13,-.7,5,4,energy);
      pill(c,24,-7,10,14,4,alloy);
      pill(c,30,-4,5,8,2.4,color);
      pill(c,3,-9,14,2.3,1.1,steel);
    }],
    rail:[40,(c,color,shell)=>{
      pill(c,0,-4,18,8,3,shell);
      for(const y of [-5,2])pill(c,12,y,29,3,1.3,steel);
      pill(c,13,-1,27,2,1,color);
      for(const x of [12,21,35])pill(c,x,-6,3,12,1.3,alloy);
      pill(c,38,-1,4,2,1,bright);
    }],
    disc:[32,(c,color,shell)=>{
      pill(c,0,-4,22,8,4,shell);
      oval(c,20,0,14,9,color);
      oval(c,20,0,10,5.6,dark);
      oval(c,20,-.4,6,3,bright);
      oval(c,9,0,3.7,2.6,color);
    }],
    spore:[29,(c,color,shell,energy)=>{
      pill(c,2,-4,28,8,3,shell);
      for(const [x,y,r] of [[9,-4,5],[14,4,5],[20,-3,6],[27,1,4]]){
        oval(c,x,y,r,r*.88,lit(c,x,y,r,bright,color));
        oval(c,x-1,y+.9,r*.3,r*.23,alloy);
      }
      oval(c,30,0,3,2,energy);
    }],
    gravity:[34,(c,color,shell)=>{
      pill(c,-1,-5,24,10,4,shell);
      for(const side of [-1,1]){
        path(c,[[13,side*3],[22,side*12],[35,side*8],[33,side*3],[24,side*5]],color);
        oval(c,30,side*5,3,2,bright);
      }
      oval(c,24,0,6.5,5.3,dark);oval(c,24,0,3,2.5,color);
    }],
    shock:[34,(c,color,shell)=>{
      pill(c,2,-5,19,10,4,shell);
      for(const [x,r] of [[18,4],[24,6],[31,9]]){
        oval(c,x,0,3.8,r,steel);oval(c,x+1.2,0,2.7,r*.81,color);
        oval(c,x+2.2,0,1.5,r*.45,dark);
      }
    }],
    cluster:[33,(c,color,shell)=>{
      pill(c,-1,-4,21,8,3,shell);
      for(const y of [-5.4,0,5.4]){
        pill(c,15,y-2.3,18,4.6,2,alloy);
        pill(c,21,y-1.1,10,2.2,1,color);
        oval(c,33,y,3,2.1,bright);
      }
      pill(c,18,-8,4,16,2,steel);
    }],
    seed:[31,(c,color,shell,energy)=>{
      oval(c,12,0,13,6,shell);
      for(const side of [-1,1]){
        path(c,[[1,side*1],[13,side*9],[30,side*5],[34,side*1],[16,side*4]],color);
      }
      oval(c,22,0,9,4,energy);oval(c,27,0,3,2,bright);
    }]
  };
  return P.guns.map(gun=>{
    const [muzzle,paint]=models[gun[11]];
    return make(gun,paint,muzzle);
  });
}
let heldWeapons;

function hero(c,p,time) {
  const a=p.face,vx=Math.cos(a),vy=Math.sin(a),sx=-vy,sy=vx*.78;
  const step=Math.sin(time*18)*p.moving;
  const b=Math.abs(step)*1.8;
  const gun=P.guns[p.gun];
  heldWeapons??=weaponSprites();
  c.save();c.translate(p.x,p.y);c.scale(1.13,1.13);
  oval(c,3,4,23,11,'#10182188');
  if(p.hurt>0&&Math.floor(p.hurt*24)%2)c.globalAlpha=.62;
  for(const side of [-1,1]){
    const dx=sx*side*7+vx*step*side*6,dy=5+sy*side*6+vy*step*side*6;
    oval(c,dx,dy,6,5,'#243946');
    oval(c,dx+vx*2,dy-2+vy*2,5.4,3.7,'#536a80');
  }
  oval(c,-vx*8,-9-vy*5-b,13,11,lit(c,-vx*9,-12-b,13,'#9daec5','#25374b'));
  for(const side of [-1,1])oval(c,sx*side*10,-9+sy*side*8-b,6,6,lit(c,sx*side*10,-12-b,9,'#fbe1b6','#817877'));
  oval(c,0,-12-b,11.6,10,lit(c,-3,-16-b,15,'#f7dfbd','#987e70'));
  oval(c,0,-17-b,12,11.3,lit(c,-5,-23-b,17,'#ffefd3','#ac9a87'));
  c.save();c.translate(vx*5,-17+vy*5-b);c.rotate(a);
  oval(c,1,0,8.6,6.4,lit(c,4,-3,12,'#75cfcd','#202b48'));
  oval(c,3,-3,4.8,1.4,'#b7fbdfaf');c.restore();
  c.save();c.translate(vx*12+sx*7,-10+vy*9+sy*6-b);c.rotate(a);
  const recoil=p.kick*4, weapon=heldWeapons[p.gun];
  c.drawImage(weapon.canvas,-13-recoil,-16,58,32);
  if(p.kick>.62){
    const n=(p.kick-.62)/.38;
    const muzzle=weapon.muzzle-recoil;
    oval(c,muzzle+3,0,5*n+2,2.8*n+1,gun[9]+'bb');
  }
  oval(c,-3,4.7,5,3.5,'#dcc2a2');c.restore();
  c.globalAlpha=1;
  const ids=p.buffs.map((rem,i)=>rem>0?i:-1).filter(i=>i>=0);
  if(ids.length){
    for(let i=0;i<Math.min(4,ids.length);i++){
      const a=time*(1+i%2*.57)+i*2.4, color=P.buffs[ids[i]][2];
      oval(c,Math.cos(a)*29,Math.sin(a)*21,2.9,2.3,color);
    }
    if(p.buffs[4]>0||p.buffs[7]>0)oval(c,0,-7,28,24,(p.buffs[4]>0?'#b08dfc':'#ffbd90')+'36');
    if(p.buffs[6]>0)oval(c,0,0,115,82,'#9ceeff18');
  }
  c.restore();
}
function planetKeeper(c,e,t){
  const {r,phase}=e, {color}=P.bossPhases[phase];
  const pulse=.5+.5*Math.sin(t*(3+phase*1.8)), shell=e.flash>0?'#fff1cc':'#a994d5';
  c.save();c.translate(e.x,e.y);
  oval(c,0,r*.16,r*1.72,r*.80,'#162035b0');
  bloom(c,0,-r*.39,r*1.73,color);
  c.translate(0,-r*(.37+pulse*.07));c.rotate(e.face);
  for(let i=0;i<8;i++){
    const k=(i-3.5)/3.5, length=r*(1.18+(1-Math.abs(k))*.62+(e.wind>0?.23:0));
    const sway=Math.sin(t*(3.5+phase)+i*.85)*r*.20;
    c.beginPath();c.moveTo(r*.17,k*r*.29);
    c.bezierCurveTo(r*.75,k*r*.92+sway,length*.68,k*r*.94-sway,length,k*r*.86+sway);
    c.bezierCurveTo(length*.74,k*r*1.03-sway,r*.67,k*r*1.03+sway,r*.14,k*r*.44);
    c.closePath();c.fillStyle=lit(c,r*.48,k*r*.5,r*1.33,i%2?color:shell,'#382846');c.fill();
    oval(c,length*.70,k*r*.78-sway*.26,r*.057,r*.049,color+'b8');
  }
  path(c,[[-r*1.4,0],[-r*.78,-r*.84],[-r*.22,-r*.6],[r*.44,-r*.4],[r*.59,0],[r*.44,r*.4],[-r*.23,r*.62],[-r*.79,r*.84]],
    lit(c,-r*.38,-r*.17,r*1.08,shell,'#302446'));
  oval(c,-r*.58,0,r*.57,r*.24,lit(c,-r*.57,-r*.09,r*.68,color,'#57466d'));
  for(const k of [-1,1]){
    oval(c,r*.19,k*r*.27,r*.22,r*.16,'#2b2340');
    oval(c,r*.25,k*r*.27,r*.13,r*.096,color);
    oval(c,r*.28,k*r*.27,r*.046,r*.085,'#36213e');
  }
  c.restore();
}
function creature(c,e,t) {
  if(e.boss){planetKeeper(c,e,t);return;}
  const {x,y,r,type}=e;
  const stride=Math.sin(e.step*2), v=e.flash>0?'#fff2d4':e.chill>0?'#adddff':e.color;
  const shadow='#172639', soft='#35445c';
  c.save();c.translate(x,y);
  oval(c,r*.15,r*.17,r*1.21,r*.66,'#10233588');
  if(e.mini)oval(c,0,0,r*1.50,r*.94,'#c8a9f255');
  if(e.regenerating)for(let i=0;i<4;i++){
    const a=t*2.8+i*TAU/4;
    oval(c,Math.cos(a)*r*.99,Math.sin(a)*r*.78-5,3.1,2.4,'#a4efca');
  }
  if(e.type===9&&e.alert>0)oval(c,0,0,124+Math.sin(t*2)*15,91,'#d9abf312');
  c.translate(0,-r*.30-Math.abs(stride)*2-(e.dash>0&&type===1?9:0));c.rotate(e.face);
  const fill=lit(c,-r*.29,-r*.36,r*1.12,v,soft);
  if(type===0){
    // Round-bodied scavenger with thick walking arms.
    for(const k of [-1,1]){
      oval(c,-r*.46+stride*r*.23*k,k*r*.49,r*.48,r*.28,soft);
      oval(c,r*.16+stride*r*.21*k,k*r*.71,r*.48,r*.32,lit(c,r*.2,k*r*.6,r,v,soft));
    }
    oval(c,-r*.12,0,r*.82,r*.68,fill);
    oval(c,r*.49,-r*.06,r*.57,r*.47,lit(c,r*.43,-r*.23,r*.86,v,shadow));
    oval(c,r*.72,-r*.06,r*.26,r*.30,'#402944');
    for(const k of [-1,1])oval(c,r*.76,k*r*.14,r*.11,r*.05,'#ffd8a8');
  }else if(type===5||type===8){
    // A boneless ribbon follows the head instead of using legs.
    const hunter=type===5;
    for(let i=7;i>=0;i--){
      const w=1-i*.102, px=r*(.34-i*.26), py=r*Math.sin(e.step*.75-i*.65)*i*.075;
      oval(c,px,py,r*.45*w,r*(hunter?.55:.38)*w,lit(c,px,py-r*.22,r*.84,v,soft));
    }
    oval(c,r*.55,0,r*.60,r*(hunter?.54:.40),fill);
    oval(c,r*.86,0,r*.23,r*.28,shadow);
    for(let i=-1;i<=1;i++)oval(c,r*.94,i*r*.17,r*.075,r*.045,hunter?'#a6fff2':'#fff0a1');
  }else if(type===6){
    // Soft wings frame a short head and a long tail.
    for(const k of [-1,1]){
      c.save();c.scale(1,k);
      c.beginPath();c.moveTo(r*.41,0);
      c.bezierCurveTo(r*.42,r*(1.22+stride*.14),-r*.48,r*1.55,-r*.97,r*.75);
      c.bezierCurveTo(-r*.55,r*.61,-r*.76,r*.19,-r*1.2,0);
      c.closePath();c.fillStyle=lit(c,0,r*.69,r*1.2,v,'#302c55');c.fill();
      oval(c,-r*.34,r*.55,r*.31,r*.085,'#dbc6ff70');c.restore();
    }
    oval(c,-r*.22,0,r*.89,r*.28,fill);
    oval(c,r*.47,0,r*.40,r*.36,fill);
    for(const k of [-1,1])oval(c,r*.63,k*r*.14,r*.14,r*.059,'#faeaff');
  }else if(type===1){
    for(const k of [-1,1]){
      path(c,[[-r*.64,k*r*.2],[-r*.25,k*r*1.12],[r*.29,k*r*.75],[r*.55,k*r*.24]],fill);
      oval(c,-r*.67+stride*r*.22*k,k*r*.72,r*.40,r*.22,soft);
      oval(c,r*.58,k*r*.44,r*.37,r*.15,v);
    }
    oval(c,0,0,r*.85,r*.46,fill);
    oval(c,r*.55,0,r*.42,r*.29,v);
    for(const k of [-1,1])oval(c,r*.68,k*r*.16,r*.12,r*.069,type===6?'#e6dbff':'#f9e6e5');
  }else if(type===2){
    const n=3;
    for(let i=0;i<n;i++)for(const k of [-1,1]){
      const dx=(i-(n-1)/2)*r*.45,dy=k*r*(.72+.22*Math.sin(e.step+i));
      line(c,[[dx,0],[dx-r*.13,dy*.69],[dx+stride*r*.29,dy]],shadow,r*.23);
      oval(c,dx-r*.12,dy*.66,r*.21,r*.12,v);
    }
    oval(c,-r*.17,0,r*.83,r*.46,fill);
    oval(c,r*.52,0,r*.48,r*.36,fill);
    for(const k of [-1,1])oval(c,r*.75,k*r*.24,r*.12,r*.093,'#fff0a1');
  }else if(type===4){
    for(const k of [-1,1])oval(c,-r*.30,k*r*.45,r*.54,r*.34,lit(c,-r*.37,k*r*.5,r*.64,'#d4f0b9',v));
    oval(c,-r*.36,0,r*.64,r*.69,fill);
    oval(c,r*.32,0,r*.57,r*.42,lit(c,r*.17,-r*.2,r*.72,v,'#426665'));
    oval(c,r*.68,0,r*.37,r*.30,lit(c,r*.68,0,r*.38,'#e8ffc6','#507b71'));
    oval(c,r*.78,0,r*.14,r*.18,'#345a51');
  }else if(type===9){
    for(let i=0;i<6;i++){
      const a=i*TAU/6+stride*.16;
      c.save();c.rotate(a);
      oval(c,r*.63,0,r*.58,r*.26,lit(c,r*.92,-r*.09,r*.57,'#ffcfed',soft));
      oval(c,r*.94,0,r*.21,r*.10,'#ffdfeb70');c.restore();
    }
    oval(c,0,0,r*.66,r*.62,fill);
    oval(c,0,-r*.10,r*.35,r*.33,lit(c,-r*.14,-r*.27,r*.42,'#fff0d9',v));
  }else{
    for(const k of [-1,1]){
      oval(c,r*.39,k*r*.70,r*.50,r*.27,soft);
      oval(c,-r*.42+stride*r*.16*k,k*r*.60,r*.48,r*.35,soft);
      if(type===7)path(c,[[r*.24,k*r*.40],[r*.74,k*r*1.06],[r*1.37,k*r*.66],[r*.65,k*r*.30]],v);
    }
    oval(c,-r*.19,0,r*.99,r*.69,fill);
    for(let i=0;i<3;i++){
      const x=-r*.72+i*r*.42;
      c.save();c.translate(x,0);c.rotate(-.12);
      oval(c,0,0,r*.24,r*(.54-i*.04),lit(c,-r*.12,-r*.24,r*.65,v,soft));c.restore();
    }
    oval(c,r*.63,0,r*.44,r*.45,fill);
    for(const k of [-1,1])oval(c,r*.77,k*r*.17,r*.13,r*.083,'#ffe2a7');
  }
  if(e.mutation){
    const tint=P.mutations[e.mutation-1][1];
    for(let i=0;i<3;i++){
      const px=(i-1)*r*.29,py=Math.sin(i*2)*r*.34-r*.37;
      oval(c,px,py,r*.12,r*.15,tint);
    }
    if(e.mutation===1){
      for(let i=0;i<3;i++)oval(c,-r*.65+i*r*.30,0,r*.24,r*(.51-i*.036),tint+'a8');
    }else if(e.mutation===2){
      for(const side of [-1,1])path(c,[[-r*.18,side*r*.33],[-r*1.34,side*r*.86],[-r*.72,side*r*.28]],tint+'c9');
    }else if(e.mutation===3){
      for(const side of [-1,1])oval(c,-r*.34,r*.45*side,r*.33,r*.23,tint);
    }else if(e.mutation===4){
      for(const side of [-1,1])path(c,[[r*.33,side*r*.22],[-r*.62,side*r*.97],[r*.94,side*r*.64]],tint+'74');
    }else if(e.mutation===5){
      for(let i=0;i<4;i++){
        const a=t*2.3+i*TAU/4;
        oval(c,Math.cos(a)*r*.83,Math.sin(a)*r*.63,r*.12,r*.10,tint);
      }
    }else oval(c,-r*.43,0,r*.46,r*.36,lit(c,-r*.58,-r*.18,r*.52,tint,e.color));
  }
  if(e.seed)oval(c,r*.26,-r*.34,4.8,4.8,e.seed.color);
  c.restore();
}
function exit(c,e,time) {
  const color=e.open?'#95fee0':'#dca783';
  c.save();c.translate(e.x,e.y);
  oval(c,0,0,55,30,'#162637b8');
  for(const x of [-30,30]){
    pill(c,x-11,-41,22,49,9,lit(c,x,-36,33,'#8595a1','#2b3d51'));
    pill(c,x-3,-28,6,19,3,color);
  }
  oval(c,0,0,25,12,e.open?color+'70':color+'36');
  if(e.open){
    const t=time*1.5%1;
    oval(c,0,0,27+t*28,12+t*17,color+Math.round((1-t)*75).toString(16).padStart(2,'0'));
    oval(c,0,-17,8,11,color);
  }
  c.textAlign='center';c.font='700 10px system-ui';c.fillStyle=color;
  c.fillText(e.open?P.zones[e.to].name.toUpperCase():'НУЖНЫ ДВЕ ЭССЕНЦИИ',0,39);
  c.restore();
}
function heart(c,r,fill){
  c.beginPath();c.moveTo(0,r*.84);
  c.bezierCurveTo(-r*.34,r*.58,-r*1.29,-r*.04,-r*.94,-r*.62);
  c.bezierCurveTo(-r*.72,-r*1.03,-r*.22,-r*1.07,0,-r*.60);
  c.bezierCurveTo(r*.22,-r*1.07,r*.72,-r*1.03,r*.94,-r*.62);
  c.bezierCurveTo(r*1.29,-r*.04,r*.34,r*.58,0,r*.84);
  c.fillStyle=fill;c.fill();
}
function healthItem(c,o,t){
  const gold=o.kind==='heart';
  const phase=t*3+o.x, y=o.y-14+Math.sin(phase)*2;
  const tone=gold?'#ffc75e':'#ff7d94';
  oval(c,o.x,o.y,23,9,'#202138a6');
  bloom(c,o.x,y,38,tone);
  c.save();c.translate(o.x,y);c.rotate(Math.sin(phase)*.08-.12);
  if(!gold){
    oval(c,0,1,23,19,lit(c,0,1,29,'#ffe6ce','#80576a'));
    oval(c,0,-2,18,13.7,lit(c,0,-2,18,'#8f536c','#44293f'));
    for(const k of [-1,1]){
      pill(c,k*18-2,-4,4,9,2,'#ffb295');
      oval(c,k*14,-10,2.2,1.2,'#fff0d8');
    }
  }
  const r=gold?16:11;
  heart(c,r,lit(c,0,0,r*1.4,gold?'#fff4b2':'#ffe0da',gold?'#c8752e':'#d74371'));
  oval(c,-r*.48,-r*.56,r*.20,r*.08,'#fffbe9b5');
  if(gold)for(let i=0;i<4;i++){
    const a=phase*.36+i*TAU/4;
    oval(c,Math.cos(a)*23,Math.sin(a)*14,1.8,1.2,'#ffe9a6');
  }
  c.restore();
}
function item(c,o,t){
  if(o.kind==='kit'||o.kind==='heart'){healthItem(c,o,t);return;}
  if(o.kind==='gun'){
    heldWeapons??=weaponSprites();
    const color=P.guns[o.id][9], phase=t*2.8+o.x;
    const y=o.y-21+Math.sin(phase)*3;
    oval(c,o.x,o.y,25,9,'#121d2d99');
    bloom(c,o.x,y,43,color);
    c.save();c.translate(o.x,y);
    oval(c,0,0,31,29,lit(c,0,0,33,color+'7a','#1b30476e'));
    oval(c,-11,-17,11,4,'#fff8e960');
    c.save();c.rotate(-.24+Math.sin(phase)*.18);
    c.drawImage(heldWeapons[o.id].canvas,-29,-17,63,35);
    c.restore();
    for(let i=0;i<5;i++){
      const a=i*TAU/5+phase*.66;
      oval(c,Math.cos(a)*29,Math.sin(a)*24,1.1+.9*Math.abs(Math.sin(a)),1.25,color);
    }
    c.restore();return;
  }
  const essence=o.kind==='essence';
  const color=essence?'#ffdf95':P.buffs[o.id][2];
  const y=o.y-12+Math.sin(t*4+o.x)*2.5;
  oval(c,o.x,o.y,17,8,'#1123329c');
  oval(c,o.x,y,17,16,lit(c,o.x,y,20,'#314560','#172338'));
  oval(c,o.x,y+8,13,4,color+'42');
  c.save();c.translate(o.x,y);
  c.fillStyle=color;
  if(essence){
    oval(c,0,0,7,9,lit(c,-3,-4,9,'#fff5cf',color));
    oval(c,-3,-5,2.6,3.6,'#fffce4');
  }else{
    c.translate(-9,-9);c.scale(.75,.75);
    c.lineCap='round';c.lineJoin='round';c.lineWidth=2.4;c.strokeStyle=color;c.stroke(buffIcons[o.id]);
  }
  c.restore();
}
function lootLabels(c,items,scale,minX,maxX,avoid){
  c.font='750 '+Math.round(13*scale)+'px system-ui';
  c.textAlign='center';
  c.textBaseline='alphabetic';
  const used=[];
  for(const i of items){
    const [name,color,offset]=i.kind==='buff'?[P.buffs[i.id][1],P.buffs[i.id][2],35]:
      i.kind==='gun'?[P.guns[i.id][0],P.guns[i.id][9],55]:
      i.kind==='kit'?['Аптечка','#ffd0ca',40]:
      i.kind==='heart'?['Золотое сердце','#ffdf95',40]:
      [Number.isFinite(i.life)?'Эссенция · '+Math.ceil(i.life)+' с':'Эссенция альфы',i.life<7?'#ffb197':'#ffdf95',35];
    const compact=avoid!==null;
    const h=(compact?15:17)*scale, w=c.measureText(name).width+(compact?10:14)*scale;
    const x=clamp(i.x-w/2,minX,maxX-w);
    const base=i.y-offset-14*scale;
    let y=base;
    for(const row of compact?[0,-1,1,-2,2,-3,3]:[0,-1,-2,-3,-4]){
      y=base+row*(h+2*scale);
      const overlapsLabel=used.some(b=>Math.abs(b.y-y)<h+2*scale&&x<b.x+b.w+3&&b.x<x+w+3);
      const overlapsEnemy=avoid?.some(e=>x<e.x+e.r*1.5&&x+w>e.x-e.r*1.5&&y<e.y+e.r*.6&&y+h>e.y-e.r*1.6);
      if(!overlapsLabel&&!overlapsEnemy)break;
    }
    used.push({x,y,w});
    pill(c,x,y,w,h,7*scale,compact?'#142334c9':'#142334ec');
    c.fillStyle=color;c.fillText(name,x+w/2,y+(compact?11:12)*scale);
  }
}
function telegraph(c,e,t) {
  const hue=e.boss?P.bossPhases[e.phase].color:'#ffb98d', pulse=.65+Math.sin(t*21)*.3;
  c.save();c.globalAlpha=pulse;c.translate(e.x,e.y);
  if(e.attack==='dash'||e.attack==='spit'){
    c.rotate(e.dir);c.setLineDash([9,6]);
    line(c,[[e.r,0],[e.attack==='dash'?(e.boss?375:224):230,0]],hue,2.4);
    if(e.boss&&e.attack==='dash')pill(c,e.r,-e.r*.70,375-e.r,e.r*1.4,13,hue+'31');
    if(e.boss&&e.attack==='spit')for(const side of [-1,1])line(c,[[e.r,0],[207,side*(65+e.phase*14)]],hue+'ba',2);
    c.setLineDash([]);
  }
  ring(c,0,0,e.r+10,hue,2.7);
  if(e.attack==='pulse')ring(c,0,0,e.r+30+9*pulse,hue,3);
  c.restore();
}
function edgeRibbon(c,x,y,length,bend,width,color){
  c.beginPath();c.moveTo(x,y);
  c.quadraticCurveTo(x+length*.57,y+bend,x+length,y);
  c.lineWidth=width;c.lineCap='round';c.strokeStyle=color;c.stroke();
}
function drawEdgeHazard(c,h){
  const {site,open,time,warning}=h, hue=site.color, length=dist(site,site.tip);
  const ready=time>open, progress=ready?1-(time-open)/warning:1-time/open;
  c.save();c.translate(site.x,site.y);c.rotate(P.angle(site,site.tip));
  if(ready){
    for(let i=0;i<12;i++){
      const f=(i/12+progress*.66)%1, y=Math.sin(i*2.56)*site.r*.69;
      c.globalAlpha=(.38+.48*progress)*Math.sin(Math.PI*f);
      oval(c,f*length,y,2.4+i%3,1.35,hue);
    }
    c.globalAlpha=.67;
    ring(c,length*.83,0,9+12*progress,hue+'c4',2,1);
    if(site.kind==='vines')edgeRibbon(c,0,0,length*.74,Math.sin(progress*9)*12,3,'#91b57aaa');
    c.restore();return;
  }
  const rise=clamp(progress/.18,0,1)*clamp((1-progress)/.34,0,1);
  for(let i=0;i<10;i++){
    const row=(i%5-2)/2, base=(i*.263)%1, y=row*site.r*.77;
    c.globalAlpha=rise*(.50+(i%3)*.18);
    if(site.kind==='spikes'){
      const x=length*(.13+.84*base), h=(13+(i%4)*4)*rise;
      oval(c,x,y,11,6,'#443b3bb8');
      path(c,[[x-8,y+3],[x-6,y-3],[x+8,y-h],[x+6,y-1],[x+4,y+4]],
        lit(c,x+3,y-h,23,hue,'#695762'));
    }else if(site.kind==='vines'){
      if(i%2)continue;
      const bend=y*.94+Math.sin(progress*10+i)*10, reach=length*(.66+.058*i)*rise;
      edgeRibbon(c,0,y*.54,reach,bend,5.8,'#49695b');
      edgeRibbon(c,4,y*.54-1,reach*.91,bend*.85,2.8,hue+'bb');
      frond(c,reach*.72,y*.55+bend*.3,14,.1+row*1.4,4,'#7aab72',hue+'9e');
    }else if(site.kind==='gust'){
      const x=(base*.52+progress*.72)*length;
      edgeRibbon(c,x-10,y,18+(i%3)*10,Math.sin((base+progress)*8)*9,1.5+i%3,hue+'d2');
      oval(c,x,y+9,2.6,1.2,hue);
    }else if(site.kind==='shards'){
      const x=length*base, r=(7+i%3*3)*rise;
      crystal(c,x,y,r,'#b09fce','#605a83',row);
      oval(c,x+5,y-r*1.45,1.8,1.6,hue);
    }else if(site.kind==='mire'){
      const x=length*(.18+base*.79);
      oval(c,x+progress*12,y-progress*22,8+i%4*2,4+i%3,hue+'42');
      ring(c,x+progress*9,y-progress*25,2+i%4,hue+'93',1.2,.7);
      oval(c,x+progress*18,y-progress*38,1.4,1.3,hue);
    }else{
      const x=length*base;
      line(c,[[x-11,y+6],[x-4,y-4],[x+5,y+3],[x+16,y-5]],'#a97f756f',4);
      line(c,[[x-4,y-4],[x+5,y+3],[x+16,y-5]],hue+'de',1.4);
      oval(c,x+16,y-5-progress*9,1.6,1.4,hue);
    }
  }
  c.restore();
}
function make(canvas) {
  const c=canvas.getContext('2d',{alpha:false});
  let width=1,height=1,dpr=1, camera=null, map=null, tile=null, zoom=1;
  const flatten=.78;
  let shake=0;
  const particles=[], waves=[], slime=[], arcs=[];
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=width*dpr;canvas.height=height*dpr;
    const touch=document.body.classList.contains('touch');
    zoom=clamp(Math.min(width/1060,height/665)*(touch?1.16:1),touch?.65:.72,touch?1.23:1.44);
  }
  resize();addEventListener('resize',resize);
  function event(e,quiet){
    const heavy=e.heavy;
    if(e.type==='arc'){if(arcs.length<35)arcs.push({...e,time:.14});return;}
    const decorated=['shot','hit','kill','blast','pickup','warp','win','mutation','shield','collapse','structure-hit','boss-phase','alpha-signal'];
    if(!decorated.includes(e.type))return;
    const x=e.x+(e.type==='shot'?Math.cos(e.a)*25:0),y=e.y+(e.type==='shot'?Math.sin(e.a)*23-10:0);
    const count=e.type==='collapse'?36:e.type==='shot'?5:e.type==='kill'?19:e.type==='hit'||e.type==='structure-hit'?3:24;
    const tint=e.type==='kill'?(e.typeId===4||e.typeId===9?'#cc9fe8':'#9fe49a'):e.color??'#a1f1dc';
    for(let i=0;i<count&&particles.length<460;i++){
      const a=e.type==='shot'?e.a+(Math.random()-.5)*.7:Math.random()*TAU;
      const debris=e.type==='collapse'&&i%3===0;
      const speed=20+Math.random()*(heavy?230:147),life=.13+Math.random()*(e.type==='kill'||debris?.58:.37);
      particles.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life,max:life,r:1+Math.random()*(debris?8:heavy?4:2.7),color:tint,debris});
    }
    if(e.type==='kill'){
      for(let i=0;i<5;i++){
        if(slime.length>=190)slime.shift();
        const a=Math.random()*TAU,r=6+Math.random()*(heavy?38:22);
        slime.push({x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,r:4+Math.random()*9,time:4+Math.random()*3,color:tint});
      }
    }
    if(['blast','warp','win','pickup','mutation','shield','collapse','boss-phase','alpha-signal'].includes(e.type)||heavy&&e.type==='kill'){
      if(waves.length>=45)waves.shift();
      waves.push({x,y,r:e.r??(e.type==='pickup'?76:62),time:.46,color:tint,style:e.type});
    }
    if(!quiet&&(e.type==='blast'||e.type==='shield'||e.type==='collapse'&&heavy))shake=Math.min(7,shake+2.5);
  }
  function aim(x,y){
    if(!camera)return {x:0,y:0};
    return {x:camera.x+(x-width/2)/zoom,y:camera.y+(y-height/2)/(zoom*flatten)};
  }
  function aimDirection(origin,direction){
    return {x:origin.x+direction.x*400,y:origin.y+direction.y*400/flatten};
  }
  function view(){
    return camera?{x:camera.x,y:camera.y,halfWidth:width/(2*zoom),halfHeight:height/(2*zoom*flatten)}:null;
  }
  function terrainPass(m,t,view){
    c.drawImage(t,0,0);

    return m.solids.filter(o=>Math.abs(o.x-view.x)<width/(2*zoom)+115 && Math.abs(o.y-view.y)<height/(2*zoom*flatten)+150);
  }
  function render(s,time,dt,pointer,mode,quiet){
    c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#101820';c.fillRect(0,0,width,height);
    if(!s)return;
    const active=mode==='playing';
    if(map!==s.map){
      map=s.map;tile=ground(map);cacheProps(map);camera={x:s.p.x,y:s.p.y};
      particles.length=0;waves.length=0;slime.length=0;arcs.length=0;
    }
    const normalized=Math.min(1,dt*10);
    if(active||mode==='win'){
      camera.x+=(s.p.x-camera.x)*normalized;
      camera.y+=(s.p.y-camera.y)*normalized;
      shake=Math.max(0,shake-dt*38);
    }
    const offset=quiet?0:shake*Math.sin(time*94);
    const night=P.darkness(s.time);
    c.save();c.translate(width/2+offset,height/2+offset*.41);c.scale(zoom,zoom*flatten);c.translate(-camera.x,-camera.y);
    const decor=terrainPass(s.map,tile,camera);
    for(const o of s.map.rubble){
      if(Math.abs(o.x-camera.x)>width/(2*zoom)+70||Math.abs(o.y-camera.y)>height/(2*zoom*flatten)+70)continue;
      oval(c,o.x,o.y,o.r*.96,o.r*.56,'#2c273c6f');
      for(let i=0;i<8;i++){
        const a=i*2.4+o.v, d=o.r*(.16+i*.096);
        const x=o.x+Math.cos(a)*d, y=o.y+Math.sin(a)*d*.69;
        oval(c,x,y,4+i%4,2+i%3,i%3?s.map.zone.line:s.map.zone.dark);
      }
    }
    if(!s.stage) {
      const x=s.map.start.x-78,y=s.map.start.y-142;
      const scorch=c.createRadialGradient(x,y,12,x,y,126);
      scorch.addColorStop(0,'#443337a8');scorch.addColorStop(1,'#44333700');
      oval(c,x-10,y,126,64,scorch);ship(c,x,y,.57,true,time);
      for(let i=0;i<3;i++){
        const a=i*2.41;
        prop(c,{x:x+Math.cos(a)*65,y:y+Math.sin(a)*39,r:5+i*2,v:.3+i*.2},{prop:'scrap'});
      }
    }
    if(night>.02){
      const r=540-night*205, p=s.p;
      const dark=c.createRadialGradient(p.x,p.y,53,p.x,p.y,r);
      dark.addColorStop(0,'#13264100');dark.addColorStop(.63,'#151b390b');
      dark.addColorStop(1,'rgba(11,22,49,'+(night*.59)+')');
      c.fillStyle=dark;c.fillRect(camera.x-width/zoom,camera.y-height/(zoom*flatten),width*2/zoom,height*2/(zoom*flatten));
    }
    if(s.map.zone.terrain==='pulse') for(const o of s.map.terrain){
      const power=Math.max(0,Math.sin(s.time*2.2+o.v*6));
      c.globalAlpha=power*.55;ring(c,o.x,o.y,o.r*.92,'#ffc080',2,.86);c.globalAlpha=1;
    }
    for(const e of s.map.exits)exit(c,e,time);
    if(s.edgeHazard)drawEdgeHazard(c,s.edgeHazard);
    for(let i=slime.length-1;i>=0;i--){
      const o=slime[i];if(active)o.time-=dt;
      if(o.time<=0){slime.splice(i,1);continue;}
      c.globalAlpha=.31*Math.min(1,o.time);
      oval(c,o.x,o.y,o.r,o.r*.62,o.color);
    }
    c.globalAlpha=1;
    for(const f of s.fields){
      const n=Math.min(1,f.time);
      c.globalAlpha=n*.8;
      oval(c,f.x,f.y,f.r,f.r*.80,lit(c,f.x,f.y,f.r,f.color+'50',f.color+'07'));
      for(let j=0;j<9;j++){
        const a=j*2.4+time*(f.effect==='gravity'?2.1:.7),r=f.r*(.16+.074*j);
        oval(c,f.x+Math.cos(a)*r,f.y+Math.sin(a)*r,2+j%3,1.7+j%2,f.color+'9c');
      }
    }
    c.globalAlpha=1;
    for(const b of s.births){
      const type=b.kind==='boss'?'#ff9981':b.escort?'#e6a9d4':b.tactics?'#ffcc92':'#ee9fba';
      const r=b.kind==='boss'?76-b.time/1.85*32:40-b.time/(b.tactics?1.38:b.escort?1.15:1.25)*23;
      ring(c,b.x,b.y,Math.max(12,r),type,2);
      ring(c,b.x,b.y,Math.max(9,r*.67),type+'85',1.5);
      line(c,[[b.x-7,b.y],[b.x+7,b.y]],type,1.3);
    }
    for(const h of s.portals){
      bloom(c,h.x,h.y,50,h.color);
      ring(c,h.x,h.y,h.r,h.color,2.8);
      ring(c,h.x,h.y,h.r*(1.02-h.time*.65),h.color+'ac',2);
    }
    for(const h of s.hazards) if(h.wind>0){
      const hue=h.color??'#ff9c83';
      oval(c,h.x,h.y,h.r,h.r*.78,hue+'46');
      ring(c,h.x,h.y,h.r,hue,2.3);ring(c,h.x,h.y,h.r*clamp(1-h.wind*.65,.12,.98),hue+'a8',1.3);
      if(h.kind==='barrier')for(let i=-1;i<=1;i++)pill(c,h.x+i*12-4,h.y-8,8,16,4,hue+'b9');
    }
    for(const e of s.enemies) if(e.wind>0)telegraph(c,e,time);
    const loot=s.items.filter(i=>Math.abs(i.x-camera.x)<width/(2*zoom)+35&&Math.abs(i.y-camera.y)<height/(2*zoom*flatten)+35);
    for(const i of loot)item(c,i,time);
    const actors=[...decor.map(o=>({y:o.y,draw:()=>drawProp(c,o,time)})),
      ...s.enemies.filter(e=>Math.abs(e.x-camera.x)<width/(zoom*2)+e.r*2.2 && Math.abs(e.y-camera.y)<height/(zoom*flatten*2)+e.r*2.2+52).map(e=>({y:e.y,draw:()=>{
        const shade=e.boss||e.mini||e.wind>0?0:night*.76*clamp((dist(e,s.p)-175)/345,0,1);
        c.globalAlpha=1-shade;
        if(e.hasteUntil>s.time)oval(c,e.x,e.y,e.r+9,(e.r+9)*.66,'#b8e7dc54');
        creature(c,e,time);
        c.globalAlpha=1;
      }})),{y:s.p.y,draw:()=>hero(c,s.p,s.time)}];
    actors.sort((a,b)=>a.y-b.y);
    for(const o of actors)o.draw();
    for(const b of s.shots){
      const age=s.time-b.born, length=b.effect==='rail'?.043:.022;
      if(b.effect==='shock'){
        const r=10+45*clamp(age/.7,0,1);
        oval(c,b.x,b.y-7,r,r*.75,b.color+'47');oval(c,b.x,b.y-7,r*.41,r*.30,b.color+'96');
      } else if(b.effect==='disc'){
        oval(c,b.x,b.y-8,10+Math.abs(Math.sin(age*23))*6,5,b.color);oval(c,b.x,b.y-8,4,2,'#ffe3f6');
      }else{
        line(c,[[b.x-b.vx*length,b.y-b.vy*length-7],[b.x,b.y-7]],b.color,b.effect==='rail'?5:3);
        if(['plasma','gravity','spore','seed'].includes(b.effect))oval(c,b.x,b.y-7,7,5,b.color);
      }
    }
    for(let i=arcs.length-1;i>=0;i--){
      const a=arcs[i];if(active)a.time-=dt;
      if(a.time<=0){arcs.splice(i,1);continue;}
      c.globalAlpha=Math.min(1,a.time*9);
      const nodes=[[a.x,a.y-10]],dx=a.x2-a.x,dy=a.y2-a.y;
      for(let j=1;j<5;j++)nodes.push([a.x+dx*j/5+Math.sin(j*5)*11,a.y+dy*j/5+Math.cos(j*4)*10-10]);
      nodes.push([a.x2,a.y2-10]);line(c,nodes,a.color,5);line(c,nodes,'#eafdff',1.6);
    }
    c.globalAlpha=1;
    for(const b of s.bolts){
      if(b.wait>0)continue;
      const hue=b.color??'#ffac86';
      line(c,[[b.x-b.vx*.055,b.y-b.vy*.055],[b.x,b.y]],hue+'95',b.r*1.3);
      oval(c,b.x,b.y,b.r,b.r,hue);oval(c,b.x,b.y,b.r*.46,b.r*.46,'#fff0c8');
    }
    for(let i=particles.length-1;i>=0;i--){
      const p=particles[i];
      if(active||mode==='win'){
        p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;
        if(p.debris)p.vy+=dt*285;
      }
      if(p.life<=0){particles.splice(i,1);continue;}
      c.globalAlpha=Math.min(quiet?.55:1,p.life/p.max);
      oval(c,p.x,p.y,p.r,p.r*.7,p.color);
    }
    c.globalAlpha=1;
    for(let i=waves.length-1;i>=0;i--){
      const p=waves[i];
      if(active||mode==='win')p.time-=dt;
      if(p.time<=0){waves.splice(i,1);continue;}
      const r=p.r*(1-p.time/.51);
      c.globalAlpha=p.time/.46*(quiet?.50:.82);
      oval(c,p.x,p.y,r,r*.75,p.color+'74');
      oval(c,p.x,p.y,Math.max(2,r*.37),Math.max(2,r*.26),p.color+'9e');
    }
    c.globalAlpha=1;
    const edge=width/(2*zoom)-9;
    const compact=pointer.touch&&(width>height||width>=600);
    const labelScale=compact?.92:pointer.touch?1.05:.88;
    lootLabels(c,loot,clamp(labelScale/zoom,1,2),camera.x-edge,camera.x+edge,
      compact?s.enemies.filter(e=>e.mini||e.boss):null);
    if(active&&pointer.touchFiring){
      const {x,y,face}=s.p;
      for(let i=0;i<3;i++){
        const reach=55+i*13;
        oval(c,x+Math.cos(face)*reach,y-7+Math.sin(face)*reach,3-i*.55,2.45-i*.48,'#fff3d3a8');
      }
    }
    if(mode==='win'){
      const a=Math.min(1,(time-pointer.end)/1.45);
      bloom(c,s.p.x+65,s.p.y+55,100,'#acfdfa');
      ship(c,s.p.x+65,s.p.y+56,.9,true,time,(1-a)*215);
    }
    c.restore();
    const shade=c.createRadialGradient(width*.51,height*.49,Math.min(width,height)*.26,
      width*.51,height*.49,Math.max(width,height)*.71);
    shade.addColorStop(0,'#0e213200');shade.addColorStop(1,'#16233c50');
    c.fillStyle=shade;c.fillRect(0,0,width,height);
    if(active&&(!pointer.touch||pointer.mouseAim)&&!pointer.touchFiring){
      c.save();c.translate(pointer.x,pointer.y);
      oval(c,0,0,2.3,2.3,'#fff0d0');
      for(let i=0;i<4;i++){
        c.rotate(TAU/4);line(c,[[11,0],[16,0]],'#f3f6e0',1.3);
      }
      c.restore();
    }
    if(active){
      const mission=s.items.find(i=>i.kind==='essence')||s.enemies.find(e=>e.mini||e.boss)||
        s.births.find(b=>b.kind!=='normal')||s.map.exits.filter(e=>e.open).sort((a,b)=>dist(a,s.p)-dist(b,s.p))[0];
      if(mission){
        const mx=(mission.x-camera.x)*zoom,my=(mission.y-camera.y)*zoom*flatten;
        const t=Math.min((width*.5-40)/Math.max(1,Math.abs(mx)),(height*.5-73)/Math.max(1,Math.abs(my)));
        if(t<1){
          const x=width/2+mx*t,y=height/2+my*t;
          c.save();c.translate(x,y);c.rotate(Math.atan2(my,mx));
          path(c,[[-17,-12],[13,0],[-17,12],[-10,0]],'#ffdda6');
          c.restore();c.textAlign='center';c.font='700 12px system-ui';c.fillStyle='#ffe4b5';
          c.fillText(mission.kind==='essence'?'Эссенция':mission.to?'Переход':mission.boss||mission.kind==='boss'?'Хозяин':'Альфа',x,y+25);
        }
      }
    }
  }
  return {render,event,aim,aimDirection,view};
}
globalThis.PlanetArt={make,iconSvg,buffSvg};
})();

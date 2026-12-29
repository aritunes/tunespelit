import * as T from 'three';
import {image} from './textures.js';

// L1. Everything in this pass shares the gallery coordinate frame.
// No geometry switches for movable equipment or paths.
export function atrium({root,objects,intact,future,box,cylinder,rod,put,contact,rand,steel,brass,black,oak,wood,slab,ivory,warm,glass,leaves,cloth,tex}){
  const lining=tex('concrete',0xe8dbc4,.055,.56);
  const trail=tex('gravel',0x635340,.06,.94);
  const trim=tex('metal',0x807566,.61,.27);
  const lichen=tex('moss',0x9ca74e,.025,.79);
  const silt=tex('forest',0x6a593b,.07,.87);
  const fresh=new T.MeshStandardMaterial({map:image('leaf_c',true),side:T.DoubleSide,alphaTest:.49,roughness:.89,color:0xbbcb8d});
  const rusty=new T.MeshStandardMaterial({map:image('leaf_c',true),side:T.DoubleSide,alphaTest:.49,roughness:.91,color:0xd9a96f});
  const atlas={fern:[0,.25,.125,.5],ivy:[.25,.25,.125,.5],moss:[.375,.25,.125,.5],reed:[.75,.25,.25,.25],shrub:[.5,.75,.25,.25],litter:[.75,.125,.125,.125]};
  function sprig(type,x,y,h,w,l,a,lean,m=fresh,parent=future){
    const [u,v,du,dv]=atlas[type],g=new T.PlaneGeometry(w,l,2,3);
    const uv=g.attributes.uv,p=g.attributes.position;
    for(let i=0;i<uv.count;i++){
      const t=uv.getY(i);
      p.setY(i,t*l);p.setZ(i,l*(t*t*.29-.04*t)-Math.abs(p.getX(i))*.18);
      uv.setXY(i,u+du*uv.getX(i),v+dv*(1-t));
    }
    g.computeVertexNormals();
    const o=put(g,m,x,y,h,parent);
    o.rotation.order='YXZ';o.rotation.set(lean,a,0);
  }
  function hanging(x,y,z,length){
    const n=3+Math.floor(rand()*5);
    for(let j=0;j<n;j++){
      const a=rand()*6.28,l=length*(.38+.69*rand()),w=.13+rand()*.32;
      const u=x+rand()*.52-.26,v=y+rand()*.32-.16;
      rod([u,v,z],[u+.06,v,z-l*.86],.004,lichen,future,4);
      for(let k=0;k<3;k++)sprig(j%4?'ivy':'moss',u+k*.025,v,z-k*l*.3,w,l*.54,a+k*1.7,Math.PI+.24*rand(),j%5?fresh:rusty);
    }
  }
  function bed(x,y,length,depth,height,count){
    contact(x,y,length*1.36,depth*2,.011,future);
    for(let j=0;j<count;j++){
      const a=rand()*6.28,r=Math.sqrt(rand()),u=x+Math.sin(a)*r*length*.46,v=y+Math.cos(a)*r*depth*.46;
      const h=height*(.18+rand()*.84)*(1.2-r*.5);
      const rock=put(new T.DodecahedronGeometry(.12+rand()*.32,0),j%4?lichen:silt,u,v,.021,future);
      rock.scale.set(1.37,.043+rand()*.135,.88);rock.rotation.y=a;
      if(j%2===0)for(let k=0;k<5;k++)sprig(k===2?'reed':'fern',u,v,.04,h*(.26+rand()*.47),h,1.26*k+a,.13+rand()*.75);
      if(j%3===0)sprig('shrub',u,v,.035,h*1.3,h*.95,a,.03);
      if(j%5===0)sprig('litter',u,v,.018,.85,.39,a,Math.PI*.49,rusty);
    }
  }
  // Soils gather at cracked skylight joints and in the planter runout.
  for(const [x,y,z,h] of [[24,3.8,7.4,3.54],[26.5,2,7.95,3.2],[32.9,1,7.94,2.4],[37,2,7.44,4],[37,4,7.35,2.2],[39.9,4.9,7.91,3.8],[29,2.13,7.84,1.8],[21.5,5.2,4.24,2.1],[21.6,8.65,4.23,1.5],[21.6,10.36,4.2,2.31],[42.65,7,5.42,2],[55,3.98,4.52,1.6],[57.5,8,4.5,1.1],[58.41,6.8,4.4,1.4]])hanging(x,y,z,h);
  for(const p of [[25,1.42,4,1,.95,24],[39,1.23,5.1,1.1,1.53,39],[35.2,2.1,1.4,1.6,.47,15],[22.74,4.61,4.9,1.74,1.13,29],[39.8,8.08,4.49,1.8,1.05,31],[32,8.76,3.71,.56,.27,20],[29.24,7.44,.63,2.42,.51,22],[27,3.6,2.1,1.3,.48,17],[53.59,8.74,.65,2.47,.36,20],[57.2,3,2.12,2.15,.88,31],[58.3,8.24,.7,2.48,1.22,23],[46.74,1.5,3.7,1.03,.86,23]])bed(...p);
  for(let i=0;i<150;i++){
    const x=20+rand()*22,y=.4+rand()*12;
    if(Math.hypot(x-28,y-7)<2.1)continue;
    const g=put(new T.TetrahedronGeometry(.044+rand()*.16),i%4?trail:glass,x,y,.016,future);
    g.scale.set(1,.08,.51);g.rotation.y=rand()*6;
  }
  for(const [x,y] of [[24,2],[26.5,2],[37,4],[37,6],[39.5,6],[32.55,2]]){
    const w=2.5;
    for(let i=0;i<6;i++)box(x+(i-2.5)*.352,y,8.23,.38,.55,.09,lichen,future).rotation.y=rand();
    rod([x,y,7.9],[x+.42,y+1.12,6.48],.027,steel,future);
    for(let k=0;k<4;k++){
      const h=rand()*.69+.13;
      const shape=new T.Shape();
      shape.moveTo(0,0);shape.lineTo(.43,0);shape.lineTo(.18,-h);shape.closePath();
      put(new T.ShapeGeometry(shape),glass,x-w*.45+k*.49,y,8.045,future).rotation.x=.93;
    }
  }
  // Cast aggregate apron. Use actual cylindrical UVs for the brass inlay.
  cylinder(31.3,6.55,.554,2.369,.77,lining,objects,112);
  cylinder(31.3,6.55,.937,2.383,.022,trim,objects,112);
  const c=document.createElement('canvas');c.width=2048;c.height=340;
  const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);
  g.fillStyle='#332f29';g.font='600 64px Segoe UI';
  g.fillText('L1     WELCOME  ATRIUM',45,121);
  g.fillRect(46,156,132,5);g.font='500 33px Segoe UI';g.fillText('HOPE    /    ROBOTICS    +    RESEARCH',48,229);
  g.fillStyle='#d2c8b3';g.fillRect(1092,18,914,304);
  g.fillStyle='#2e2925';g.font='600 54px Segoe UI';
  for(const [i,t] of ['RECEPTION','VISITOR CENTRE','MICRO HYDRO'].entries()){
    g.fillText(t,1130,91+93*i);g.fillText(i===0?'←':'→',1860,87+i*93);
    if(i<2)g.fillRect(1126,108+i*93,823,2);
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mat=new T.MeshStandardMaterial({map,roughness:.61,transparent:true,side:T.DoubleSide,depthWrite:false});
  const apr=new T.PlaneGeometry(3.54,.59,48,1),p=apr.attributes.position;
  for(let i=0;i<p.count;i++){
    const a=p.getX(i)/2.37-.49;
    p.setXYZ(i,2.379*Math.sin(a),p.getY(i),-2.379*Math.cos(a));
  }
  apr.computeVertexNormals();put(apr,mat,31.3,6.55,.553);
  // Low voltage field flood with heat fins, smoked glass shield and pivoting yoke.
  for(let i=0;i<8;i++)box(28.872+i*.047,8.284,.418,.019,.082,.258,black);
  for(const a of [-1,1]){
    rod([29.04+a*.189,8.27,.046],[29.04+a*.239,8.48,.438],.019,black);
    rod([29.04+a*.189,8.27,.046],[29.04+a*.189,8.67,.046],.02,steel);
    rod([29.04+a*.236,8.44,.427],[29.04+a*.265,8.44,.427],.045,brass);
    rod([29.04+a*.182,8.44,.584],[29.04+a*.182,8.44,.693],.014,black);
  }
  rod([28.858,8.44,.693],[29.222,8.44,.693],.015,brass);
  for(let i=0;i<4;i++)for(let j=0;j<2;j++)box(28.884+i*.103,8.58,.364+j*.127,.094,.012,.114,glass);
  box(29.04,8.582,.426,.42,.009,.012,black);
  for(let i=0;i<3;i++)box(28.937+i*.103,8.582,.426,.009,.009,.267,black);
  for(let i=0;i<3;i++){
    const a=i/3*6.28;
    rod([32.4,7.66,1.097],[32.4+Math.cos(a)*.168,7.66+Math.sin(a)*.168,1.071],.015,trim);
  }
  // The railing follows the mezzanine. Fine tubes frame its glass.
  for(let k=0;k<6;k++){
    const y=1+k*2.35;
    rod([20.83,y,5.5],[20.83,y,7.862],.011,steel);
    cylinder(20.83,y,5.51,.313,.08,brass);
    cylinder(20.83,y,5.47,.28,.018,warm,intact);
    box(21.3,y,4.065,.024,2.26,.036,warm,intact);
  }
  // Secondary furniture by the window. Keep the two metre path open.
  for(const x of [27.7,34.34]){
    const u=x-1.08,y=2.36;
    cylinder(u,y,.037,.222,.064,black);
    rod([u,y,.045],[u,y,1.03],.035,steel);
    box(u,y,1.091,.63,.388,.058,brass,objects,.025).rotation.x=.839;
    box(u,y+.026,1.115,.612,.374,.045,black,objects,.018).rotation.x=.839;
    for(let i=0;i<5;i++){
      const k=.061-i*.036;
      box(u+.082,y+.05-k*.67,1.151+k*.74,.287-i*.025,.006,.007,ivory).rotation.x=.839;
    }
    contact(u,y,.72,.72);
  }
  // Frame the breach with a broken reveal, kept clear of the player's path.
  for(const [x,y,w,angle] of [[24.33,4.1,2.35,.67],[38.1,7,2.6,-.36],[36.2,3.93,2.11,-.26]]){
    box(x,y,.086,w,.08,.084,steel,future).rotation.y=angle;
    for(let j=0;j<4;j++)box(x+rand()-.5,y+rand()-.5,.041,.33,.15,.025,glass,future).rotation.y=rand()*6;
  }
  // Wool tiles follow the desk radius. Lifted corners leave bare wet concrete on the return.
  const weave=tex('cloth',0x6a6f72,.02,.94);
  const fray=tex('cloth',0x62584b,.02,.88);
  for(let i=0;i<12;i++)for(let j=0;j<12;j++){
    const u=31.3+(i-5.5)*.8,v=6.55+(j-5.5)*.8;
    const r=Math.hypot(u-31.3,v-6.55);
    if(r>4.72||r<1.6)continue;
    box(u,v,.004,.798,.798,.009,weave,intact).rotation.y=(i+j)%2*Math.PI/2;
    if(r>4.4||rand()<.61||v>8.46&&u>28.5&&u<32.3)continue;
    const curl=rand()*.176,g=new T.PlaneGeometry(.794,.794,5,5),p=g.attributes.position;
    for(let k=0;k<p.count;k++){
      const d=Math.max(0,p.getX(k)+p.getY(k)-.36);
      p.setZ(k,.003*rand()+curl*d*d*5);
      p.setX(k,p.getX(k)-curl*d*.44-.018*rand());
    }
    g.computeVertexNormals();
    const m=put(g,fray,u,v,.01,future);m.rotation.order='YXZ';
    m.rotation.set(-Math.PI/2,Math.floor(rand()*4)*Math.PI/2+.065*rand(),0);
  }
  for(const p of [[24.8,8.35,3.54,1.12,1,29],[26.88,6.11,1.25,1.62,.75,19],[28.58,4.78,1.85,1.2,.73,15],[33.68,7.44,1.36,2.1,.81,19],[36.46,4.36,2.43,2.9,1.28,24]])bed(...p);
  for(const p of [[24,6.09,7.34,4],[28.06,4.08,7.95,4.58],[30.4,6.34,7.38,3.2],[34.6,4.15,7.91,3.71],[37,9.15,7.37,3.74],[41.4,4.1,7.99,4.61]])hanging(...p);
  // A glazed stoneware vase with a stem arrangement that dries in place.
  const ceramic=tex('concrete',0xecdfba,.21,.23);
  put(new T.LatheGeometry([[.001,0],[.098,.004],[.116,.053],[.103,.18],[.055,.265],[.056,.29],[.044,.29],[.04,.23]].map(p=>new T.Vector2(...p)),24),ceramic,30.42,7.83,1.067);
  for(let j=0;j<24;j++){
    const a=2.4*j,r=.14+rand()*.26,u=30.42+r*Math.sin(a),v=7.83+r*Math.cos(a),z=2.01-r+rand()*.21;
    rod([30.42,7.83,1.31],[u,v,z],.005,leaves,intact,5);
    rod([30.42,7.83,1.31],[30.42+(u-30.42)*.74,7.83+(v-7.83)*.74,1.42+rand()*.27],.003,wood,future,4);
    sprig('fern',30.42,7.83,1.31,.1,.4+rand()*.2,a,.46,fresh,intact);
    for(let i=0;i<3;i++)put(new T.IcosahedronGeometry(.021+rand()*.019),j%3?ivory:brass,u+.03*Math.sin(i*2.1),v+.03*Math.cos(i*2.1),z+.025*i,intact);
  }
  // Loop the floodlight cord back under the work surface without entering the aisle.
  const points=[[28.88,8.38,.37],[28.79,8.25,.04],[28.57,8.4,.021],[28.68,8.67,.022],[29.24,8.81,.022],[29.57,8.59,.05],[29.66,8.45,.09],[29.78,8.49,.62],[29.86,8.49,.97],[29.93,8.45,1.08],[30.11,8.12,1.084]];
  const cable=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,z,-y)));
  put(new T.TubeGeometry(cable,48,.011,7,false),black,0,0,0);
  // Stencilled campus lettering on the timber screen.
  const logo=document.createElement('canvas');logo.width=1400;logo.height=740;
  const ctx=logo.getContext('2d');ctx.fillStyle=ctx.strokeStyle='#fff4dc';ctx.lineWidth=17;
  for(let i=0;i<3;i++){
    const y=142+i*53;ctx.beginPath();ctx.moveTo(22,y);ctx.bezierCurveTo(199,y+119,232,y-209,420,y-58);ctx.stroke();
  }
  ctx.font='500 281px Segoe UI';ctx.fillText('HOPE',478,265);
  ctx.font='500 116px Segoe UI';['ROBOTICS','RESEARCH','CAMPUS'].forEach((t,i)=>ctx.fillText(t,504,413+i*138));
  const lm=new T.CanvasTexture(logo);lm.wrapS=T.RepeatWrapping;lm.offset.x=1;lm.repeat.x=-1;lm.colorSpace=T.SRGBColorSpace;lm.anisotropy=8;
  const letters=new T.MeshStandardMaterial({map:lm,alphaTest:.32,roughness:.5,metalness:.18});
  put(new T.PlaneGeometry(5.42,2.86),letters,42.71,7,5.08).rotation.y=-Math.PI/2;
  return (old)=>{lining.color.set(old?0xbab5a4:0xeee1cc);mat.opacity=old?.61:1};
}
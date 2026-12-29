import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {wakeExhibit} from './exhibit.js';
import {shared} from './materials.js';

// Botanical atlas. The four silhouettes need separate venation and edges at
// flashlight range. Local UVs also encode the distance from the rooted end.
function blades(rand){
  const c=document.createElement('canvas');c.width=1024;c.height=1024;
  const g=c.getContext('2d');
  function lance(x,y,dx,dy,w,base,tip,n){
    const len=Math.hypot(dx,dy);
    g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx));
    const gradient=g.createLinearGradient(0,-w,0,w);
    gradient.addColorStop(0,tip);gradient.addColorStop(.46,base);gradient.addColorStop(.51,tip);gradient.addColorStop(1,base);
    g.fillStyle=gradient;
    const edge=t=>w*Math.pow(Math.sin(Math.PI*t),.78)*(1.13-t*.38);
    g.beginPath();g.moveTo(0,0);
    for(const sign of [1,-1])for(let i=0;i<=n;i++){
      const t=sign===1?i/n:1-i/n;
      g.lineTo(t*len,sign*edge(t)*(.96+rand()*.07-(i%2)*.05));
    }
    g.closePath();g.fill();g.clip();
    for(let i=0;i<n;i++){
      const t=i/n;
      g.lineWidth=.6+rand()*1.5;g.strokeStyle='rgba(236,245,156,.21)';
      for(const s of [-1,1]){
        g.beginPath();g.moveTo(t*len,0);g.lineTo((t+.12)*len,s*edge(t));g.stroke();
      }
    }
    g.strokeStyle='rgba(240,224,145,.65)';g.lineWidth=Math.max(.6,w*.027);
    g.beginPath();g.moveTo(0,0);g.lineTo(len*.94,0);g.stroke();
    for(let i=0;i<n*3;i++){
      g.fillStyle=i%3?'#3e2e1845':'#eaffcf4a';g.fillRect(len*rand(),w*(rand()*2-1),.6+rand()*2,1.3+rand()*5);
    }
    g.restore();
  }
  g.lineWidth=7;g.strokeStyle='#c1be63';
  g.beginPath();g.moveTo(128,1014);g.lineTo(128,72);g.stroke();
  for(let i=0;i<32;i++)for(const s of [-1,1]){
    const t=i/32,w=(.22+.78*Math.sin(Math.PI*(.28+t*.72)))*(.83+.17*rand());
    lance(128,941-t*850+s*6,s*118*w,-33-43*t,18*w+4,'#598140','#c2d876',13);
  }
  lance(128,136,0,-126,11,'#619637','#c3d577',15);
  lance(384,1010,0,-997,119,'#466b2b','#a1b744',60);
  lance(640,1010,0,-996,118,'#406140','#a9c354',48);
  lance(896,1009,0,-993,107,'#9b461f','#fbbe51',37);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  t.minFilter=T.LinearMipMapLinearFilter;return t;
}

export function makeRuin(room,W,S){
  let seed=326012;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const between=(a,b)=>a+(b-a)*random();
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  const group=(parent,name,x=0,y=0,z=0)=>{
    const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
  };
  const damage=group(room,'Breach');
  const hinge=group(room,'Truss',21.19,4.14,-7.42);
  const clock={value:0};
  const green=new T.MeshStandardMaterial({map:blades(random),vertexColors:true,color:0xbbd8c8,
    alphaTest:.39,roughness:.48,metalness:0,side:T.DoubleSide,
    emissive:0x263615,emissiveIntensity:.26});
  green.emissiveMap=green.map;green.name='Bracken';
  green.onBeforeCompile=shader=>{
    shader.uniforms.uGust=clock;
    shader.vertexShader='uniform float uGust;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float bend=uv.y*uv.y;
      float gust=sin(position.x*.69+position.z*.46-uGust*1.52)+.32*sin(uGust*3.1-position.z);
      float noise=sin(dot(position,vec3(3.2,1.77,2.1))+uGust*3.7);
      transformed+=bend*vec3(-.037*gust,.012*noise,.019*gust+.008*noise);
    `);
  };
  const mat=(name,map,color,roughness,metalness=0,scale=.65)=>{
    const m=new T.MeshStandardMaterial({map:S[map].map,normalMap:S[map].normal,color,roughness,metalness,vertexColors:true,side:T.DoubleSide});
    m.normalScale.set(scale,scale);m.name='Storm_'+name;return m;
  };
  const stone=mat('concrete','concrete',0xb2aba1,.8);
  const chips=mat('rock','rock',0xc3bdb3,.82);
  const iron=mat('rust','rust',0xcf9674,.6,.41);
  const oak=mat('oak','oak',0xb4a282,.64);
  const metal=mat('metal','metal',0x939fa1,.32,.61);
  const moss=mat('moss','moss',0x9caa74,.81);
  const bark=mat('bark','bark',0x9d8168,.81);
  const shade=new T.MeshStandardMaterial({color:0x13181a,vertexColors:true,roughness:.89,side:T.DoubleSide});shade.name='Cavity';
  const glass=new T.MeshStandardMaterial({color:0x86b9c3,vertexColors:true,side:T.DoubleSide,roughness:.11,metalness:.52,
    transparent:true,opacity:.37,depthWrite:false,envMapIntensity:1.55,emissive:0x122933,emissiveIntensity:.47});
  glass.name='SafetyGlass';
  const edge=new T.MeshStandardMaterial({color:0xb6d5de,vertexColors:true,roughness:.2,metalness:.41,emissive:0x295664,emissiveIntensity:.25});edge.name='Edge';
  const bins=new Map(),leafBatches=new Map();
  function batch(p,m,ge,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    if(ge.index)ge=ge.toNonIndexed();
    ge.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z));
    const pos=ge.attributes.position,n=ge.attributes.normal;
    const colours=new Float32Array(pos.count*3),uv=new Float32Array(pos.count*2),base=between(.66,1);
    const scale=m===iron||m===metal?1.43:m===stone?.43:m===moss?1.25:.84;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
      uv[2*i]=(nx>nz?z:x)*scale;uv[2*i+1]=(ny>Math.max(nx,nz)?z:y)*scale;
      const ao=base*(.72+.28*Math.min(1,Math.max(0,y*3))) * (.92+.08*n.getY(i));
      colours.set([ao,ao,ao],i*3);
    }
    ge.setAttribute('color',new T.BufferAttribute(colours,3));ge.setAttribute('uv',new T.BufferAttribute(uv,2));
    if(!bins.has(p))bins.set(p,new Map());
    const set=bins.get(p);if(!set.has(m))set.set(m,[]);set.get(m).push(ge);
  }
  const box=(p,m,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>batch(p,m,new T.BoxGeometry(w,h,d),x,y,z,rx,ry,rz);
  function stem(p,m,pts,r,n=10){
    const path=new T.CatmullRomCurve3(pts);
    batch(p,m,new T.TubeGeometry(path,n,r,6,false));
  }
  function leaf(p,type,base,dir,width,bow,spin=0){
    if(!leafBatches.has(p))leafBatches.set(p,{v:[],uv:[],rgb:[],idx:[]});
    const {v,uv,rgb,idx}=leafBatches.get(p);
    const k=v.length/3,steps=type===0?11:type===1?7:4;
    const axis=dir.clone().normalize(),side=V(axis.z,0,-axis.x).normalize().applyAxisAngle(axis,spin);
    const colour=between(.42,.93),sun=between(.67,1.14);
    for(let j=0;j<=steps;j++){
      const t=j/steps,m=Math.sin(t*Math.PI),c=base.clone().addScaledVector(dir,t);
      c.y+=bow*m;c.addScaledVector(side,width*.13*Math.sin(t*5+base.x));
      for(let i=-1;i<=1;i++){
        const point=c.clone().addScaledVector(side,width*i*.5);
        point.y+=width*(Math.abs(i)*.07+.085*i*t);
        v.push(point.x,point.y,point.z);uv.push((type+.5+i*.495)/4,t);
        const b=colour*(.34+.66*t**.48);
        rgb.push(b*sun,b,b*between(1.,1.24));
        if(j<steps&&i<1){const a=k+j*3+i+1;idx.push(a,a+3,a+1,a+1,a+3,a+4);}
      }
    }
  }
  function rosette(x,y,z,r,amount=13){
    const a=V(x,y,z);
    for(let i=0;i<amount;i++){
      const phase=2.4*i+x,reach=r*between(.49,1.12),arch=between(.19,.62)*r;
      const dir=V(Math.cos(phase)*reach,between(.04,.31)*r,Math.sin(phase)*reach);
      if(i<3){dir.multiplyScalar(.45);dir.y=between(.41,.78)*r;}
      leaf(damage,i<amount*.91?0:1,a,dir,r*between(.129,.257),arch,between(-.85,.85));
    }
    for(let i=0;i<23;i++){
      const t=between(0,6.28),q=between(.17,.48)*r;
      leaf(damage,1,a,V(q*Math.cos(t),between(.28,.65)*r,q*Math.sin(t)),.035*r,r*.12,t);
    }
    if(r>.57 && Math.sin(x*3+z)>.01){
      for(let i=0;i<3;i++){
        const top=a.clone().add(V(between(-.23,.23),between(.61,.91)*r,between(-.22,.22)));
        stem(damage,bark,[a,a.clone().lerp(top,.58).add(V(.06,0,0)),top],.004,5);
        for(let j=0;j<12;j++){
          const base=top.clone();base.y-=j*.011;
          leaf(damage,3,base,V(Math.cos(j*2.39)*.044,.056,Math.sin(j*2.39)*.044),.037,.008,j*.65);
        }
      }
    }
  }
  function runner(p,base,len,spread,side=1){
    const pts=[];
    const phase=between(0,6.28),r=between(.07,.14),count=Math.ceil(len/.11);
    for(let i=0;i<=count;i++){
      const t=i/count;
      const a=base.clone().add(V(spread*t+.072*Math.sin(10*t+phase),-len*t,side*(.06*Math.sin(8*t)+.18*t)));
      pts.push(a);
      for(const s of [-1,1]){
        const w=r*between(.8,1.6)*(1.-.4*t);
        leaf(p,2,a,V(w*s*between(.58,1.2),-w*between(.63,1.34),side*w*between(.33,.9)),w*.91,.025,between(-1.3,1.4));
      }
    }
    stem(p,bark,pts,.009,Math.max(6,count));
  }
  // Protected pockets around the concrete plinths, punctuated with old seed heads.
  for(const anchor of [
    [18.12,.06,-9.6,.93],[18.88,.045,-8.93,.62],[19.71,.42,-8.09,.73],[20.75,.44,-8.26,1.06],
    [20.44,.05,-7.14,.73],[19.98,.05,-7.45,.49],[21.65,.43,-8.23,.51],
    [21.64,.06,-4.95,.86],[20.18,.075,-4.23,.7],[22.33,.06,-3.78,.44],
    [17.36,.06,-10.04,.63],[15.51,.05,-10.13,.53],[14.93,.08,-10.29,.74],
    [12.69,.06,-9.57,.58],[11.68,.04,-9.17,.82],[10.61,.045,-9.16,.65],
    [13.13,.02,-4.16,.85],[14.07,.04,-3.96,.52],[11.26,.04,-3.56,.75],
    [2.26,.05,-7.91,.73],[1.21,.06,-6.15,.66],[1.36,.04,-9.37,.91],[1.32,.05,-10.8,.93],
    [3.2,.06,-10.7,.67],[8.65,.04,-9.15,.91],[9.89,.06,-5.33,.57],
    [6.8,.035,-5.56,.94],[5.83,.04,-5.82,.54],[5.05,.05,-8.47,.83],
    [16.62,1.105,-10.97,.28],[17.31,1.1,-11.24,.39]
  ])rosette(...anchor);
  for(let k=0;k<8;k++)runner(damage,V(16.83+k*.15,1.14,-10.71-.074*k),between(.29,1.03),.26);
  for(let k=0;k<9;k++)runner(damage,V(14.03+k*.22,4.92,-13.47),between(.86,3.54),.24);
  for(let k=0;k<9;k++)runner(damage,V(.47,4.58,-7.49-.33*k),between(.8,3.53),.53);
  for(let k=0;k<6;k++)runner(hinge,V(-.09,.07,.19+k*.52),between(.34,1.32),-.13);
  // A root flare on the plinth breaks down into fibrous runners around
  // the perimeter. Wide root ends follow the seams near the old tile bed.
  for(const [x,y,z,r] of [[20.58,.44,-8.36,.97],[18.1,.09,-10.44,.79],[11.15,.07,-9.84,.85],[1.13,.06,-8.7,.92]]){
    for(let j=0;j<9;j++){
      const a=between(0,6.28),dx=Math.sin(a),dz=Math.cos(a),q=between(.93,1.61)*r;
      const pt=(d,h,skew=0)=>V(x+d*dx+skew*dz,h,z+d*dz-skew*dx);
      const points=[pt(.02,y+.43),pt(.22,y+.18,.02),pt(.58,y+.08,.06),pt(q,y+.046,-.074),pt(q+.19,.054),pt(q+.6,.025,.14)];
      stem(damage,bark,points,.033*r,18);
      stem(damage,moss,points.slice(0,3),.053*r,9);
    }
  }
  // A wind-pruned sapling grows towards the hole in the roof.
  const trunk=[V(20.58,.42,-8.36),V(20.36,1.05,-8.57),V(20.61,1.78,-8.81),V(20.42,2.52,-9.17),V(20.74,3.8,-9.43)];
  stem(damage,bark,trunk,.081,21);
  for(let i=0;i<24;i++){
    const origin=trunk[1+i%3],height=between(.67,1.74),a=i*2.39;
    const tip=origin.clone().add(V(1.33*Math.sin(a),height,1.24*Math.cos(a)-.59));
    const fork=origin.clone().lerp(tip,.53).add(V(.04,-.16,.19));
    stem(damage,bark,[origin,fork,tip],.016,6);
    for(let j=0;j<4;j++){
      const end=tip.clone().add(V(between(-.51,.51),between(-.2,.51),between(-.46,.46)));
      stem(damage,bark,[fork,tip,end],.006,5);
      for(let k=0;k<12;k++){
        const from=tip.clone().lerp(end,k/12);
        leaf(damage,random()<.066?3:2,from,V(.161*Math.sin(k*2.4),between(-.14,.11),.18*Math.cos(k*2.4)),between(.068,.135),.035,k*.68);
      }
    }
  }

  // Cut away stepped edges on broken slabs. Separate top, underside and
  // exposed aggregate change the silhouette even in the floor reflection.
  function spall(p,x,y,z,r,h,mat,spin=0){
    const ge=new T.DodecahedronGeometry(1,0),pos=ge.attributes.position;
    for(let i=0;i<pos.count;i++){
      const a=pos.getX(i),b=pos.getY(i),c=pos.getZ(i);
      const bite=1+.22*Math.sin(13*a+9*b+x*3+z)*Math.cos(6*c);
      pos.setXYZ(i,a*r*bite,b*h*(.8+.16*c)+a*h*.13,c*r*.76*bite);
    }
    ge.computeVertexNormals();batch(p,mat,ge,x,y,z,0,spin,0);
  }
  for(const [x,z,r] of [[19.96,-7.55,.97],[18.26,-9.75,.71],[20.7,-4.76,.7],[10.67,-9.26,1.17],[14.79,-10.02,.58],[2.31,-8.86,1.21],[6.02,-5.24,.92],[1.23,-6.14,.6],[5.16,-8.88,.75],[13.69,-4.29,.94]]){
    for(let k=0;k<34;k++){
      const a=between(0,6.28),q=r*between(.08,1.33),size=r*between(.032,.21)*(1.33-q*.44);
      spall(damage,x+q*Math.cos(a),.018+size*.22,z+q*Math.sin(a),size,size*between(.21,.57),[chips,stone,stone,moss,iron][k%5],a);
    }
    for(let i=0;i<4;i++)box(damage,stone,x+.25*i,.072,z-.13*i,.47,.088,.32,between(-.14,.25),.11+i*.32,between(-.21,.16));
  }
  // Crushed concrete noses and corroded reinforcing cage at the west wall.
  for(let i=0;i<16;i++){
    const z=-7.55-.184*i,y=2.68+Math.sin(.36*i)*.31;
    const h=between(.08,.38);
    spall(damage,.113,y+.37,z,h,.22+random()*.23,stone,i);
    spall(damage,.1,y-.39,z,h,.18,stone,i);
    box(damage,shade,.05,y,z,.105,.76,.21,between(-.17,.17));
    if(i%2===0)stem(damage,iron,[V(.142,y-.68,z),V(.204,y-.24,z+.02),V(.13,y+.48,z)],.017,6);
  }
  for(const h of [2.67,2.93,3.12]){
    stem(damage,iron,[V(.12,h,-7.38),V(.25,h+.11,-8.25),V(.18,h-.09,-9.7),V(.15,h-.15,-10.38)],.019);
  }
  for(const h of [.59,1.78,3.11,4.21])for(let i=0;i<3;i++){
    const z=-8.26-i*.32;
    box(damage,metal,.18+i*.06,h,z,.36+i*.12,.058,.164,.03);
    box(damage,iron,.39+i*.11,h,z,.023,.102,.056);
  }
  // Ducts clipped to the pier and service pipes with flanges and split collars.
  for(let i=0;i<3;i++){
    const x=.29+i*.11,z=-8.26-i*.32;
    stem(damage,i===1?metal:iron,[V(x,.06,z),V(x,2.18,z),V(x,3.78,z),V(x,4.05,z+.19),V(x,4.13,z+.52),V(x,4.13,-2.14)],.058+i*.013,32);
    for(const y of [.35,1.1,2.24,2.45,3.77])batch(damage,metal,new T.CylinderGeometry(.104,.104,.063,12),x,y,z);
  }
  // Cracks follow branching paths and taper into the concrete rather than repeating per tile.
  function split(x,y,z,angle,len,rad,depth){
    const pts=[V(x,y,z)];
    for(let i=1;i<=8;i++){
      angle+=between(-.54,.54);y+=len*Math.cos(angle)/8;z+=len*Math.sin(angle)/8;
      pts.push(V(x,y,z));
      if(depth&&i===5)split(x,y,z,angle+.96,len*.53,rad*.66,depth-1);
    }
    stem(damage,shade,pts,rad,9);
  }
  for(let k=0;k<12;k++)split(.026,2.71,-7.81-.19*k,k%2?2.77:-.36,between(1.,2.34),.006,2);
  // Exposed timber backing, a broken grille and a burst seam at reception.
  for(let k=0;k<19;k++){
    const z=-13.72+random()*.085,x=17.91+.079*k;
    box(damage,k%4===0?iron:oak,x,1.63,z,.073,between(2.4,4.31),.105,.015,0,between(-.066,.066));
  }
  for(let k=0;k<9;k++)box(damage,oak,17.89+random()*.63,.068+random()*.15,-9.51-random()*.67,between(.47,1.48),.053,.091,0,between(-.91,.73),between(-.17,.15));
  for(let i=0;i<3;i++){
    stem(damage,iron,[V(18.86,.02,-7.8+i*.104),V(18.76,.21,-7.36+i*.104),V(18.42,.34,-7.01+i*.104),V(18.11,.047,-6.92+i*.104)],.012,10);
  }
  // Plinth cladding has sheared away from its oxidised mounting strips.
  for(let i=0;i<23;i++){
    const a=2.24+i*.127,x=20.6+1.30*Math.cos(a),z=-8.6+1.30*Math.sin(a);
    if(i===2||i===9||i===10||i===19)continue;
    const broken=i===4||i===15;
    box(damage,i%6===0?iron:metal,x,.245,z,.036,broken?.145:.254,.139,0,-a,broken?.28:0);
    if(i%3===0)box(damage,iron,x-.02,.33,z,.067,.028,.021,0,-a);
  }
  // Diffuse ground cover between the larger ferns and broken stone.
  for(const [x,z,r] of [[17.74,-9.93,.77],[19.79,-7.39,.64],[6.05,-5.51,.91],[1.27,-8.84,1.03],[12.25,-9.14,.63],[21.69,-5.1,.84],[13.62,-4.43,.68]]){
    for(let i=0;i<46;i++){
      const anchor=V(x+between(-1,1)*r,.031,z+between(-.46,.46)*r);
      for(let j=0;j<4;j++){
        const a=random()*6.28;
        leaf(damage,i%13===0?3:2,anchor,V(.14*Math.sin(a),between(.04,.31),.155*Math.cos(a)),between(.044,.094),.076,a);
      }
    }
  }
  // The left end of a ripped window lintel remains bolted to a torn gusset.
  stem(damage,iron,[V(21.86,7.88,-8.43),V(21.67,6.58,-8.1),V(21.19,4.14,-7.42)],.069);
  stem(damage,metal,[V(21.71,7.87,-7.42),V(21.28,5.14,-7.64),V(21.19,4.14,-7.42)],.027);
  box(damage,iron,21.19,4.17,-7.42,.32,.34,.31);
  batch(damage,metal,new T.CylinderGeometry(.087,.087,.438,12),21.19,4.14,-7.42,0,0,Math.PI/2);
  for(const h of [-.088,.088])box(hinge,iron,0,h,1.62,.137,.031,3.24);
  box(hinge,metal,0,0,1.62,.042,.163,3.24);
  for(let i=0;i<9;i++){
    const z=.14+i*.36;
    box(hinge,shade,-.044,0,z,.037,.139,.032);
    batch(hinge,iron,new T.CylinderGeometry(.023,.023,.056,8),-.056,0,z,0,0,Math.PI/2);
  }
  stem(hinge,shade,[V(0,0,.03),V(-.11,-.39,.86),V(0,-.12,2.06),V(-.16,-.48,2.79),V(-.13,-.78,2.94)],.019);
  function shard(p,x,y,z,len,h,rx){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,0,-h, len*.27,0,0,len],3));g.computeVertexNormals();
    batch(p,glass,g,x,y,z,rx);
    const v=V(x,y,z),tip=V(0,-h,len*.27).applyAxisAngle(V(1,0,0),rx).add(v);
    stem(p,edge,[v,tip],.004,1);
  }
  for(let i=0;i<10;i++)shard(hinge,.013,-.09,.12+i*.306,.306,between(.09,.55),.012);
  for(let i=0;i<17;i++)shard(damage,24.78,5.44,-10.21+i*.43,.46,between(.14,.83),-.05);
  for(let i=0;i<11;i++)shard(damage,24.78,.454,-3.18-i*.65,.65,between(.13,.56),Math.PI);
  const fragments=[];
  for(let j=0;j<10;j++){
    const bit=group(room,'Shard'+j);
    shard(bit,0,0,0,.077+j*.018,.14+(j%3)*.095,0);
    fragments.push(bit);
  }
  const spray=group(room,'Spray');
  for(let i=0;i<61;i++){
    const a=between(0,6.28),r=between(.18,.61);
    batch(spray,edge,new T.OctahedronGeometry(.012,0).scale(.76,between(1.1,3.7),.76),
      r*Math.cos(a),between(.03,.46),r*Math.sin(a),0,0,-.64*Math.cos(a));
  }
  for(const [p,arr] of leafBatches){
    const geo=new T.BufferGeometry();
    geo.setIndex(arr.idx);
    geo.setAttribute('position',new T.Float32BufferAttribute(arr.v,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(arr.uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(arr.rgb,3));
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,green);mesh.name='Foliage'+p.name;
    mesh.receiveShadow=true;mesh.castShadow=true;p.add(mesh);
  }
  for(const [p,map] of bins)for(const [m,items] of map){
    const mesh=new T.Mesh(mergeGeometries(items),m);
    mesh.name=p.name+'_'+m.name;mesh.receiveShadow=mesh.castShadow=m!==glass&&m!==edge;
    p.add(mesh);
  }
  bins.clear();leafBatches.clear();
  const unit=wakeExhibit(room,W.dyn.sentry);
  let impacted=false;
  function animate(t){
    // A damped hinge followed by free-falling glass. Use the same positions and
    // gravity in Godot so the landing ripples line up with the falling debris.
    const u=Math.max(0,t-1.42),q=Math.min(1,u/.68);
    hinge.rotation.x=.104+.019*Math.sin(t*2.8)+.857*(1-Math.cos(q*1.571))-
      (q===1?.179*Math.sin(9.2*(u-.68))*Math.exp(-2.61*(u-.68)):0);
    fragments.forEach((f,j)=>{
      const release=.31+.034*j,along=.94+.2*j;
      const angle=.104+.019*Math.sin((release+1.42)*2.8)+.857*(1-Math.cos(release/.68*1.571));
      const h=4.14-.13-Math.sin(angle)*along,dt=Math.max(0,u-release),end=Math.sqrt(2*h/9.81);
      f.visible=u>=release;
      const a=Math.min(dt,end),b=Math.max(0,dt-end);
      const bounce=Math.max(0,b*(1.15-4.905*b));
      f.position.set(21.18-a*(.35+.077*j)-.13*Math.min(b,1),.038+h-4.905*a*a+bounce,-7.42+Math.cos(angle)*along+.23*a);
      f.rotation.set(0,j*.83+a*3.1,Math.min(1,dt/end)*Math.PI*1.5,'YXZ');
      if(dt>=end)f.rotation.z+=bounce*4;
    });
    const age=t-2.67;
    spray.visible=age>0&&age<.52;
    const s=Math.max(.001,age/.52);
    spray.position.set(20.6,.044,-5.61);
    spray.scale.set(.5+s,Math.max(.001,4*s*(1-s)),.5+s);
    clock.value=t;
  }
  return {
    reset(enabled){impacted=false;unit.reset(enabled);animate(0)},
    tick(dt,player,beam,power){
      animate(clock.value+dt);
      unit.update(dt,player,beam,power);
      if(clock.value>=2.67&&!impacted){
        impacted=true;
        shared.uWake.value[4].set(20.6,-5.61,shared.uTime.value,1.62);
      }
    }
  };
}

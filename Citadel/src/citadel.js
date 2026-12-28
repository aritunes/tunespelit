import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Solids } from './player.js';
import { plan,local,roadPoint,road } from './atlas.js';

export function makeCitadel(S,root){
  const objects=new T.Group(),future=new T.Group(),intact=new T.Group();
  root.add(objects,future,intact);
  const hits=[];
  const solid=(a,b,c,d,lo,hi)=>hits.push({on:true,b:[14-d,14-b,30.5-c,30.5-a,lo,hi]});
  const tex=(key,color=0xffffff,metalness=.1,roughness=.55)=>new T.MeshStandardMaterial({
    map:S[key].map,normalMap:S[key].normal,normalScale:new T.Vector2(.65,.65),color,metalness,roughness
  });
  const enamel=(color,metalness=.18,roughness=.42)=>new T.MeshStandardMaterial({color,metalness,roughness});
  const glow=color=>new T.MeshBasicMaterial({color});
  const oak=tex('oak',0xe8bd8c),wood=tex('oak',0x886141),slab=tex('concrete',0xc6bdae),steel=tex('metal',0x454947,.7,.31),brass=tex('metal',0xd0904d,.62,.34),rock=tex('rock',0x9c9b8a),tile=tex('floor',0xbdafa2,.2,.29),dirt=tex('forest',0x847867),cloth=tex('cloth',0x60534a),black=enamel(0x171f20),ivory=enamel(0xe4ddca),warm=glow(0xffd69a),blue=glow(0x84e8ef),leaves=tex('moss',0x6a8045);
  const glass=new T.MeshStandardMaterial({color:0xbadbe5,roughness:.16,metalness:.25,opacity:.105,transparent:true,depthWrite:false,side:T.DoubleSide});
  let seed=414143;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function put(g,m,u,v,z,parent=objects){
    const o=new T.Mesh(g,m);o.position.set(u,z,-v);o.castShadow=!m.transparent;o.receiveShadow=true;parent.add(o);return o;
  }
  function box(u,v,z,w,d,h,m,parent=objects,r=0){
    const geo=r?new RoundedBoxGeometry(w,h,d,2,Math.min(w,h,d,r*2)/2):new T.BoxGeometry(w,h,d);
    if(!r&&m.map){
      const a=geo.attributes.uv;
      for(let i=0;i<a.count;i++){const f=Math.floor(i/8);a.setXY(i,a.getX(i)*(f===0?d:w)*.6,a.getY(i)*(f===1?d:h)*.6)}
    }
    return put(geo,m,u,v,z,parent);
  }
  const cylinder=(u,v,z,r,h,m,parent=objects,n=24)=>put(new T.CylinderGeometry(r,r,h,n),m,u,v,z,parent);
  const rod=(a,b,r,m,parent=objects,n=8)=>{
    const A=new T.Vector3(a[0],a[2],-a[1]),B=new T.Vector3(b[0],b[2],-b[1]),D=B.clone().sub(A),C=A.lerp(B,.5);
    const o=put(new T.CylinderGeometry(r,r,D.length(),n),m,C.x,-C.z,C.y,parent);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),D.normalize());return o;
  };
  function sign(u,v,z,w,top,bottom,angle=0,parent=objects){
    const c=document.createElement('canvas');c.width=1024;c.height=340;
    const g=c.getContext('2d');g.fillStyle='#192322';g.fillRect(0,0,1024,340);
    g.fillStyle='#f3c58a';g.fillRect(58,48,54,9);g.font='600 43px Segoe UI';g.fillText(top,145,72,820);
    g.fillStyle='#f7f2e7';g.font='600 102px Segoe UI';g.fillText(bottom,54,235,910);
    const t=new T.CanvasTexture(c);t.wrapS=T.RepeatWrapping;t.repeat.x=-1;t.offset.x=1;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
    put(new T.PlaneGeometry(w,w*.332),new T.MeshBasicMaterial({map:t}),u,v,z,parent).rotation.y=angle;
  }
  // Contact patches keep freestanding objects grounded under the diffuse skylight.
  const pen=document.createElement('canvas');pen.width=pen.height=96;
  const g=pen.getContext('2d'),grad=g.createRadialGradient(48,48,4,48,48,48);
  grad.addColorStop(0,'rgba(9,8,7,.6)');grad.addColorStop(.52,'rgba(14,11,8,.35)');grad.addColorStop(1,'rgba(14,11,8,0)');g.fillStyle=grad;g.fillRect(0,0,96,96);
  const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(pen),transparent:true,depthWrite:false});
  function contact(x,y,w,d,h=.012,parent=objects){put(new T.PlaneGeometry(w,d),shade,x,y,h,parent).rotation.x=-Math.PI/2}
  const wall=(a,b,c,d,z,h,m)=>{box((a+c)/2,(b+d)/2,z+h/2,c-a,d-b,h,m);solid(a,b,c,d,z,z+h)};
  function horizontal(y,a,b,doors,h,m){
    let start=a;
    for(const [x,w] of [...doors,[b,0]]){
      if(x-w/2>start)wall(start,y-.09,x-w/2,y+.09,0,h,m);
      if(w>0){
        box(x,y,(h+2.55)/2,w,.2,h-2.55,m);
        for(const dx of [-w/2,w/2])box(x+dx,y,1.3,.09,.38,2.6,steel);
        box(x,y,2.55,w,.38,.09,steel);
        box(x,y,2.49,w-.08,.12,.028,warm,intact);
      }
      start=x+w/2;
    }
  }
  // L1 at +60 m. One continuous surface under the circulation spine.
  solid(1,0,59,38,-.3,0);solid(-2,-10,43,0,-.3,0);solid(59,9.5,68.9,14,-.3,0);
  box(30,19,-.17,58,38,.3,slab);
  for(let i=0;i<29;i++)for(let j=0;j<19;j++)box(2+i*2,1+j*2,-.019,1.993,1.993,.038,tile);
  for(let i=0;i<15;i++)box(-.5+i*3,-5,-.135,2.994,10,.27,slab);
  box(63.95,11.75,-.12,9.9,4.5,.24,slab);
  for(const v of [9.6,13.9]){
    solid(59,v-.07,68.9,v+.07,0,1.05);
    for(let i=0;i<8;i++)box(59.3+i*1.35,v,.57,.055,.055,1.14,steel);
    box(64,v,1.1,10,.09,.08,oak);
  }
  solid(68.8,9.5,69,14,0,1.2);box(68.9,11.75,.54,.2,4.5,1.08,steel);
  horizontal(14,1,59,[[5,1.6],[28,1.6],[47,1.6]],4.8,slab);
  horizontal(21,1,59,[[12,1.6],[28,1.6],[40,1.6]],4.8,wood);
  wall(.91,0,1.09,38,0,4.8,slab);wall(58.91,14,59.09,38,0,4.8,slab);wall(1,37.9,59,38,0,4.8,slab);
  for(const u of [18,43])wall(u-.1,0,u+.1,14,0,8.25,wood);
  for(const u of [20,39])wall(u-.09,21,u+.09,38,0,4.8,slab);
  for(const [u,w] of [[5,1.6],[21,3]]){
    const left=u===5?1:18,right=u===5?18:43,h=u===5?4.65:8;
    for(const [a,b] of [[left,u-w/2],[u+w/2,right]]){
      solid(a,-.08,b,.08,0,h);box((a+b)/2,0,h/2,b-a,.04,h,glass);
      box((a+b)/2,0,.2,b-a,.27,.39,slab);
      const n=Math.ceil((b-a)/2.74);
      for(let i=0;i<=n;i++)box(a+i*(b-a)/n,0,h/2,.095,.15,h,steel);
    }
    for(const z of [2.78,4.55,...(h>5?[6.9]:[])])box((left+right)/2,0,z,right-left,.15,.1,steel);
  }
  wall(43,-.1,59,.1,0,4.85,rock);
  for(const [a,b] of [[0,11.05],[12.95,14]]){solid(58.9,a,59.1,b,0,4.6);box(59,(a+b)/2,2.3,.02,b-a,4.6,glass)}
  for(let i=0;i<=7;i++)box(59,i*2,2.35,.14,.12,4.7,steel);
  for(const z of [2.9,4.55])box(59,7,z,.14,14,.1,steel);
  for(const [a,b,c,d] of [[1,0,18,14],[43,0,59,14],[1,14,59,38]]){
    box((a+c)/2,(b+d)/2,4.84,c-a,d-b,.24,slab);
    for(let x=a+1;x<c;x+=2.6)for(let y=b+1.6;y<d;y+=3.8){
      box(x,y,4.69,.13,2.93,.11,steel);box(x,y,4.624,.068,2.78,.023,warm,intact);
    }
  }
  for(let i=0;i<=10;i++)box(18+2.5*i,7,8,.15,14,.25,steel);
  for(let i=0;i<=7;i++)box(30.5,2*i,8,25,.1,.16,steel);
  box(30.5,7,8.14,25,14,.03,glass);
  box(30.5,14,6.35,25,.25,3.55,wood);
  for(let i=0;i<98;i++)box(18.35+i*.25,13.84,6.35,.049,.12,3.52,oak);
  // Public-facing gallery above the cafe.
  box(19.8,7,4.3,3.6,14,.28,slab);
  for(let i=0;i<=14;i++)box(21.54,i,4.96,.053,.054,1.11,steel);
  box(21.54,7,5.51,.09,14,.08,oak);box(21.54,7,4.96,.03,14,1.03,glass);
  for(let i=0;i<50;i++)box(42.85,.14+i*.28,4,.13,.06,8,oak);
  for(const [x,name] of [[5,'RECEPTION'],[28,'WELCOME ATRIUM'],[47,'MICRO HYDRO']]){
    sign(x,14.12,3,2.45,'L1    /    VISITORS',name,Math.PI);
    sign(x,13.87,3,2.35,'L1   /   GALLERIES','MAIN SPINE');
  }
  for(const [x,name] of [[12,'AI HERITAGE'],[28,'FUTURE OF PLAY'],[40,'DEMO ARCHIVE']])sign(x,20.87,3.12,2.48,'L1    /    EXHIBITS',name);
  sign(5,-.13,3.29,3,'HOPE    /    L1','RECEPTION');
  sign(21,-.13,3.29,3,'HOPE    /    L1','ATRIUM');
  sign(42.71,7,4.92,5.2,'ROBOTICS    /    RESEARCH','H O P E',-Math.PI/2);
  // Furniture with turned parts and eased edges.
  function desk(x,y,r){
    for(const [k,h,z,m] of [[.93,.13,.065,steel],[.97,.82,.54,slab],[1,.09,1,oak],[.98,.034,.14,warm]]){
      cylinder(x,y,z,r*k,h,m,m===warm?intact:objects,64);
    }
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      box(x+r*.971*Math.sin(a),y+r*.971*Math.cos(a),.57,.026,.015,.76,brass).rotation.y=-a;
    }
    contact(x,y,r*3.1,r*3.1);
    solid(x-r*.87,y-r*.87,x+r*.87,y+r*.87,0,1.02);
  }
  desk(6,5.6,1.55);desk(31.3,6.55,2.38);
  sign(31.3,8.89,.59,2.23,'L1     /     WELCOME','RECEPTION   →',Math.PI);
  function monitor(x,y){
    box(x,y,1.08,.42,.3,.04,steel,objects,.019);
    box(x,y,1.27,.09,.07,.37,steel);
    box(x,y,1.5,.81,.079,.49,black,objects,.037);
    sign(x,y-.043,1.51,.73,'CITADEL   /   01','HOPE');
    box(x,y-.047,1.298,.07,.006,.009,blue,intact);
    for(let i=0;i<4;i++)box(x,y-.25-i*.032,1.067,.45,.025,.02,steel);
  }
  // Polished tabletop: a milled task lamp, book stack and wired telephone.
  function lampArm(x,y){
    cylinder(x,y,1.07,.15,.046,steel);
    rod([x,y,1.08],[x+.23,y,1.73],.017,brass);
    rod([x+.23,y,1.73],[x-.16,y,1.83],.019,brass);
    put(new T.CylinderGeometry(.065,.15,.15,28),steel,x-.16,y,1.78);
    cylinder(x-.16,y,1.701,.132,.007,warm,intact);
  }
  lampArm(5.15,5.4);lampArm(32.4,7.66);
  for(let i=0;i<5;i++)box(6.75,5,1.071+i*.042,.32,.28,.039,i%2?ivory:wood,objects,.012).rotation.y=.046*i;
  for(let i=0;i<4;i++){box(8+i*2.15,13.1,.48,2,.75,.94,wood);box(8+i*2.15,13.1,.98,2.14,.86,.075,slab)}
  for(const x of [9,11,13,15])for(let i=0;i<9;i++){
    box(x+i*.092,13.2,1.18,.08,.23,.325+rand()*.1,i%3?steel:oak);
  }
  for(const x of [1.32,17.69])for(let i=0;i<58;i++)box(x,.24+i*.238,2.36,.083,.045,4.71,oak);
  sign(17.62,8.15,2.2,3.8,'L1    /    RECEPTION','H O P E',-Math.PI/2);
  // Fluted portal and service signage frame the terrace cases.
  for(const x of [43.25,45.55,49,51,53,55,57])box(x,13.79,2.3,.16,.18,4.6,steel);
  for(let i=0;i<67;i++)if(Math.abs(43.2+i*.236-47)>1)box(43.2+i*.236,13.82,2.33,.047,.09,4.66,oak).visible=true;
  monitor(6,4.65);monitor(30.42,5.25);monitor(32.21,5.25);
  for(let i=0;i<6;i++)box(31.4,6.8,1.075+i*.042,.38,.3,.04,i%2?oak:ivory).rotation.y=i*.083;
  function bench(x,y){
    box(x,y,.23,2.16,.65,.41,wood,objects,.041);box(x,y,.48,2.26,.78,.13,cloth,objects,.052);
    solid(x-1.11,y-.38,x+1.11,y+.38,0,.55);contact(x,y,3.45,1.52);
  }
  for(const x of [10,16,24,34,41,52])bench(x,19.5);
  for(const x of [22.9,38.8])bench(x,4.45);
  // Curved trunks, tapered sprays and leaves, grown from the same seed in both years.
  const bark=tex('bark',0x907966);
  function tree(x,y,z,H,parent=objects){
    const trunk=bark;
    const tip=[x+.18,y+.1,z+H*.69];
    rod([x,y,z],tip,.025*H,trunk,parent);
    for(let j=0;j<13;j++){
      const a=j*2.39,b=H*(.15+.16*rand()),start=[x+.12,y,z+H*(.34+j*.024)];
      const end=[x+Math.cos(a)*b,y+Math.sin(a)*b,z+H*(.65+j*.023)];
      rod(start,end,.008*H,trunk,parent,5);
      for(let k=0;k<8;k++){
        const f=.4+rand()*.65;
        const leaf=put(new T.IcosahedronGeometry(.048*H,0),leaves,x+(end[0]-x)*f,y+(end[1]-y)*f,end[2]-H*(1-f)*.32+rand()*.12,parent);
        leaf.scale.set(1.6,.26,.81);leaf.rotation.set(rand(),rand()*6,rand());
      }
    }
  }
  for(const [x,y,H] of [[19.9,2,3],[40,2.1,5.6],[40.6,11.8,4.7],[15,11,3.5],[3,10,3.1],[51,17,3.5]]){
    cylinder(x,y,.33,.79,.66,slab);cylinder(x,y,.66,.72,.03,dirt);
    tree(x,y,.7,H);contact(x,y,2.8,2.8);solid(x-.64,y-.64,x+.64,y+.64,0,.73);
  }
  // A working road with a separate height field. Coordinates retain the sea datum in atlas.js.
  for(let i=1;i<road.length;i++){
    const [x,y,z]=road[i-1],[a,b,c]=road[i],l=Math.hypot(a-x,b-y),dx=(a-x)/l,dy=(b-y)/l;
    const n=Math.ceil(l/2);
    for(let j=0;j<n;j++){
      const f=(j+.5)/n,u=x+f*(a-x),v=y+f*(b-y),h=z+f*(c-z);
      const part=box(u,v,h-.14,6.1,l/n+.16,.25,slab);
      part.rotation.order='YXZ';part.rotation.y=-Math.atan2(dx,dy);part.rotation.x=Math.atan2(c-z,l);
      if(!(j%3)){
        for(const side of [-1,1]){
          const xx=u+side*2.69*dy,yy=v-side*2.69*dx;
          cylinder(xx,yy,h+.4,.061,.8,steel);
          cylinder(xx,yy,h+.73,.066,.083,ivory);
        }
      }
    }
  }
  box(-36,59,9.33,10,10,.34,slab);solid(-41,54,-31,64,9.1,9.5);
  // Capsule shell and re-entry bands.
  const hull=put(new T.SphereGeometry(2.4,32,20),ivory,-37,60,11.4);
  hull.scale.set(1.18,1,.97);
  for(const z of [10.1,10.36,12.28]){
    const band=put(new T.TorusGeometry(2.42,.09,8,48),steel,-37,60,z);
    band.rotation.x=Math.PI/2;band.scale.x=1.16;
  }
  box(-37,57.94,11.3,1.6,.4,1.88,steel,objects,.18);
  box(-37,57.66,11.7,1.36,.2,.66,black,objects,.095);
  sign(-37,57.71,10.95,1.35,'RETURN    /    POD','ORIGIN');
  for(const i of [-1,1])for(const j of [-1,1])rod([-37+i*1.25,60+j*1.25,11.3],[-37+i*2.5,60+j*2.5,9.53],.12,steel);
  // Granite abutment and a single natural creek behind the intake.
  for(let i=0;i<105;i++){
    const y=rand()*54-18,x=73+rand()*5;
    const m=put(new T.DodecahedronGeometry(2+rand()*3,1),rock,x,y,rand()*4-1);
    m.rotation.set(rand(),rand(),rand());m.scale.y=1.65;
  }
  for(let i=0;i<38;i++){
    const x=61+rand()*5,y=rand()*12-8;
    const m=put(new T.DodecahedronGeometry(1.6+rand()*2.2,1),rock,x,y,rand()*2);
    m.rotation.set(rand(),rand(),rand());
  }
  for(let i=0;i<15;i++)tree(69+rand()*4,rand()*22,2.6,5+rand()*6);
  box(65,13,-.65,13,24,.92,stoneMaterial());
  function stoneMaterial(){return tex('gravel',0x827965)}
  const stream=tex('floor',0x426466,.32,.18);
  for(let i=0;i<30;i++){
    const v=-4+i*.94,z=(v-4)*.142+1.9;
    box(66+Math.max(0,v-4)*.26,v,z-.2,3.32,1.1,.32,stream).rotation.x=.142;
    for(const j of [-1,1])put(new T.DodecahedronGeometry(.38+rand()*.38),rock,66+j*1.88+Math.max(0,v-4)*.26,v,z-.1).rotation.y=rand()*6;
  }
  for(let i=0;i<58;i++){
    const a=rand()*Math.PI*1.8;
    const u=-44+Math.cos(a)*8,v=rand()*83-10;
    if(roadPoint(u,v).d>4.8)tree(u,v,roadPoint(u,v).z-2,6+rand()*6);
  }
  const landscape=new T.PlaneGeometry(147,114,100,85);landscape.rotateX(-Math.PI/2);
  const values=landscape.attributes.position;
  for(let i=0;i<values.count;i++){
    const x=values.getX(i)+3,v=-values.getZ(i)+42,q=roadPoint(x,v);
    let z=q.z-.24+Math.min(1,Math.max(0,(q.d-3)/3))*(rand()*.8-.3);
    if(x>=-3&&v<40&&x<60)z=Math.min(z,-.35);
    if(v<-10)z-=(Math.abs(v)-10)*2;
    values.setY(i,z);
  }
  landscape.computeVertexNormals();put(landscape,dirt,3,42,0);
  // Independent room lighting and a local lamp that cannot power the rest of the site.
  const lights=[];
  for(const y of [2.4,5.5,8.8])bench(45,y);
  for(let i=0;i<5;i++){
    const x=44.6+2.55*i;
    box(x,.88,2.35,.17,.22,4.7,steel);
    box(x,.68,.33,.14,.12,.19,warm,intact);
  }
  sign(48,.17,2.25,3.1,'CREEK    /    INTAKE','MICRO HYDRO',Math.PI);
  for(let i=0;i<15;i++){
    const x=45+rand()*12;
    const m=put(new T.DodecahedronGeometry(.45+rand()*.44,1),rock,x,.05,.6+rand()*3);
    m.scale.set(1.7,1.45,.75);
  }
  for(const [x,y,z] of [[6,5,3.7],[11,8,3.4],[30.5,6.5,5],[28,17,3.7],[47,16,3.65],[13,17,3.6],[10,26,3.5],[28,27,3.5],[44,25,3.5]]){
    const l=new T.PointLight(0xffdb9c,0,11,1.7);l.position.set(x,z,-y);root.add(l);lights.push(l);
  }
  const lamp=new T.PointLight(0xffbf6a,0,6);lamp.position.set(29,1.3,-8.51);root.add(lamp);
  for(const x of [28.85,29.24])rod([x,8.44,.05],[x,8.44,.54],.024,steel);
  box(29.04,8.44,.43,.48,.21,.33,steel,objects,.035);
  const bulb=enamel(0xf6e2bb);box(29.04,8.32,.43,.412,.035,.267,bulb);
  box(29.04,8.56,.43,.412,.035,.267,bulb);
  // Exposed edges collect sediment. The protected path still has weathering.
  const stains=new T.Group();root.add(stains);
  for(let i=0;i<230;i++){
    const x=27+rand()*21,y=15+rand()*2.7;
    const m=put(new T.DodecahedronGeometry(.023+rand()*.12),i%3?dirt:leaves,x,y,.021,stains);
    m.scale.y=.25;m.rotation.y=rand()*6;
  }
  for(let i=0;i<180;i++){
    const x=rand()*42+1.4,y=rand()*12+.6;
    const m=put(new T.OctahedronGeometry(.034+rand()*.065),i%4?wood:leaves,x,y,.026,future);
    m.scale.set(1.55,.14,1);m.rotation.y=rand()*6;
  }
  function merge(group){
    const bins=new Map();
    for(const m of [...group.children]){
      if(!m.isMesh)continue;
      m.updateMatrix();
      const mesh=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
      mesh.applyMatrix4(m.matrix);
      if(!bins.has(m.material))bins.set(m.material,[]);
      bins.get(m.material).push(mesh);group.remove(m);m.geometry.dispose();
    }
    for(const [m,list] of bins){
      const mesh=put(mergeGeometries(list),m,0,0,0,group);
      if(m===shade||m===glass)mesh.castShadow=false;
      list.forEach(g=>g.dispose());
    }
  }
  for(const [u,v] of [[10,6],[13,6],[31.3,9.3],[36,6],[36,1.1],[54.4,3.5]])solid(u-.28,v-.28,u+.28,v+.28,0,1.04);
  solid(53.75,4,56.35,10,0,1.13);
  solid(-34.3,58.7,-33.7,59.3,9.5,10.52);
  const collision=new Solids(hits);
  const floor=collision.floor.bind(collision);
  collision.floor=(x,y,z,step,r)=>{
    let f=floor(x,y,z,step,r);
    const [u,v]=local({x,y,z}),q=roadPoint(u,v);
    if(q.d<3.12&&q.z<=z+step)f=Math.max(f,q.z);
    return f;
  };
  return {collision,box,put,rod,sign,contact,solid,oak,wood,steel,ivory,brass,black,blue,warm,glass,objects,future,intact,merge,
    finish(){[objects,intact,future,stains].forEach(merge)},
    tick(s,t,GP){
      const old=s.era===2280;
      future.visible=old;intact.visible=!old;stains.visible=old&&!s.hydro.protected;
      lights.forEach((l,i)=>{const d=l.position.distanceTo(new T.Vector3(30.5-GP.y,GP.z,GP.x-14));l.intensity=(old?.35:34)*Math.max(0,Math.min(1,(14-d)/4))});
      tile.roughness=old?.18:.36;tile.color.set(old?0x646b64:0x9b9589);
      oak.color.set(old?0x817460:0xe8bd8c);slab.color.set(old?0x908d80:0xc6bdae);
      lamp.intensity=s.atriumLit?6:0;bulb.emissive.set(s.atriumLit?0xffba57:0);bulb.emissiveIntensity=s.atriumLit?3:0;
    }
  };
}
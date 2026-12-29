import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Solids } from './player.js';
import { plan,local,roadPoint,road } from './atlas.js';

import { creek } from './creek.js';
import { atrium } from './atrium.js';
import { patina } from './patina.js';
import { image } from './textures.js';
export function makeCitadel(S,root,shared){
  const objects=new T.Group(),future=new T.Group(),intact=new T.Group();
  root.add(objects,future,intact);
  const hits=[];
  const solid=(a,b,c,d,lo,hi)=>hits.push({on:true,b:[14-d,14-b,30.5-c,30.5-a,lo,hi]});
  const tex=(key,color=0xffffff,metalness=.1,roughness=.55)=>new T.MeshStandardMaterial({
    map:S[key].map,bumpMap:S[key].map,bumpScale:.0018,color,metalness,roughness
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
  const signs=[];
  function sign(u,v,z,w,top,bottom,angle=0,parent=objects){
    const c=document.createElement('canvas');c.width=1024;c.height=340;
    const g=c.getContext('2d');g.fillStyle='#192322';g.fillRect(0,0,1024,340);
    g.fillStyle='#f3c58a';g.fillRect(58,48,54,9);g.font='600 43px Segoe UI';g.fillText(top,145,72,820);
    g.fillStyle='#f7f2e7';g.font='600 102px Segoe UI';g.fillText(bottom,54,235,910);
    const t=new T.CanvasTexture(c);t.wrapS=T.RepeatWrapping;t.repeat.x=-1;t.offset.x=1;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
    const lit=new T.MeshBasicMaterial({map:t});
    const passive=new T.MeshStandardMaterial({map:t,roughness:.72});
    signs.push({lit,passive});
    put(new T.PlaneGeometry(w,w*.332),lit,u,v,z,parent).rotation.y=angle;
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
  for(let i=0;i<10;i++)for(let j=0;j<7;j++){
    const gap=(i===2&&j===1)||(i===3&&j===1)||(i===7&&j===2)||(i===8&&j===2)||(i===7&&j===3);
    box(19.25+i*2.5,1+j*2,8.138,2.485,1.987,.024,glass,gap?intact:objects);
  }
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

  for(const x of [18.38,24,30.5,37,42.55]){
    box(x,7,7.63,.37,14,.62,slab);
    cylinder(x,.345,3.8,.261,7.6,slab,objects,32);
    solid(x-.24,.11,x+.24,.59,0,7.6);
    for(let i=1;i<=5;i++)cylinder(x,.345,i*1.36,.264,.014,steel);
  }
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
  for(const x of [9,16,24,34,44,52])bench(x,19.5);
  for(const x of [22.9,38.8])bench(x,4.45);
  // Curved trunks, tapered sprays and leaves, grown from the same seed in both years.
  const twigs=new T.MeshStandardMaterial({map:image('leaf_c',true),alphaTest:.47,side:T.DoubleSide,roughness:.82,color:0xbbcf92});
  function spray(x,y,z,r,parent,i){
    const g=new T.PlaneGeometry(r*1.14,r);
    const uv=g.attributes.uv;
    for(let k=0;k<4;k++)uv.setXY(k,(i%2+uv.getX(k))*.25,.75+uv.getY(k)*.25);
    const leaf=put(g,twigs,x,y,z,parent);
    leaf.rotation.order='YXZ';leaf.rotation.set(-.33-rand()*.95,rand()*6.28,rand()*.65-.325);
  }
  const floorWet={value:0};
  tile.onBeforeCompile=shader=>{
    const {uRes,uMirrorOn,uMirror}=shared;
    Object.assign(shader.uniforms,{uRes,uMirrorOn,uMirror,floorWet});
    shader.fragmentShader='uniform float floorWet,uMirrorOn; uniform vec2 uRes; uniform sampler2D uMirror;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(uMirrorOn>.5){
        vec2 st=gl_FragCoord.xy/uRes;st.y=1.-st.y;
        float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
        vec3 reflected=vec3(0.);
        float blur=mix(2.4,1.3,floorWet);
        for(int i=0;i<5;i++){
          float o=float(i)-2.;
          reflected+=textureLod(uMirror,st+vec2(sin(o*4.)*.003,o*.006)*blur,blur).rgb*.2;
        }
        outgoingLight=mix(outgoingLight,reflected,(.045+grazing*.15)*(1.+floorWet*.92));
      }
      #include <opaque_fragment>`);
  };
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
        spray(x+(end[0]-x)*f,y+(end[1]-y)*f,end[2]-H*(1-f)*.32+rand()*.12,H*.22,parent,k);
      }
    }
  }
  for(const [x,y,H] of [[19.9,2,3],[40,2.1,5.6],[40.6,11.8,4.7],[15,11,3.5],[3,10,3.1],[51,17,3.5]]){
    cylinder(x,y,.33,.79,.66,slab);cylinder(x,y,.66,.72,.03,dirt);
    tree(x,y,.7,H);contact(x,y,2.8,2.8);solid(x-.64,y-.64,x+.64,y+.64,0,.73);
  }
  // Ribbed oak fascia, recessed brass trim and freestanding exhibits.
  for(const [x,y,r] of [[6,5.6,1.55],[31.3,6.55,2.38]]){
    const count=Math.floor(r*56);
    for(let i=0;i<count;i++){
      const a=i*2*Math.PI/count;
      box(x+r*.978*Math.sin(a),y+r*.978*Math.cos(a),.566,.098,.043,.727,i%11?oak:brass).rotation.y=-a;
    }
    cylinder(x,y,.946,r*.995,.024,brass,objects,96);
    cylinder(x,y,1.055,r*.996,.023,wood,objects,96);
  }
  function cafe(u,v){
    cylinder(u,v,.7,.54,.055,oak,objects,32);
    cylinder(u,v,.36,.045,.69,steel);
    cylinder(u,v,.04,.32,.073,steel);
    contact(u,v,2,2);
    solid(u-.46,v-.46,u+.46,v+.46,0,.76);
    for(const a of [-1,1]){
      const x=u+.855*a;
      box(x,v,.445,.495,.49,.114,cloth,objects,.05);
      box(x+.222*a,v,.718,.066,.49,.51,wood,objects,.029).rotation.z=-a*.14;
      for(const b of [-1,1])for(const c of [-1,1])rod([x+b*.21,v+c*.21,.02],[x+b*.17,v+c*.17,.44],.019,black);
      cylinder(u+.256*a,v,.796,.067,.13,ivory);
      cylinder(u+.256*a,v,.864,.06,.004,wood);
      contact(x,v,1.25,1.25);
    }
  }
  cafe(21.86,8.52);cafe(22.1,11.38);cafe(39.8,8.23);
  for(let i=0;i<4;i++){
    const v=4.2+i*2.2;
    box(18.47,v,1.22,.69,2.16,2.41,wood);
    for(let j=0;j<4;j++){
      box(18.96,v,.72+j*.54,.5,2.12,.071,oak);
      box(19.17,v,.673+j*.54,.038,2,.014,warm,intact);
      for(let k=0;k<9;k++){
        const h=.14+rand()*.28;
        box(19,v-.87+k*.21,.755+j*.54+h*.5,.221,.128,h,[ivory,cloth,steel,brass][k%4]);
      }
    }
  }
  // Ring armillary and an articulated research arm, placed on the ocean side.
  for(const x of [27.7,34.34]){
    cylinder(x,1.49,.073,.872,.048,warm,intact,48);cylinder(x,1.49,.38,.86,.75,slab,objects,48);
    cylinder(x,1.49,.76,.9,.044,brass,objects,48);
    contact(x,1.49,3.8,3.8);solid(x-.78,.73,x+.78,2.25,0,1.12);
    cylinder(x,1.49,.841,.35,.135,steel);
    if(x<30){
      for(let j=0;j<5;j++){
        const orb=put(new T.TorusGeometry(.817-j*.058,.023,8,56),j%2?steel:brass,x,1.49,1.7);
        orb.rotation.set(j*.42,j*.56,.22*j);
      }
      rod([x-.25,1.49,.87],[x+.25,1.49,2.53],.027,brass);
      put(new T.SphereGeometry(.218,24,16),brass,x,1.49,1.7);
    }else{
      const joints=[[x,1.49,.9],[x+.47,1.49,1.71],[x-.4,1.49,2.06],[x-.62,1.49,1.66]];
      joints.forEach((p,i)=>{
        if(i)rod(joints[i-1],p,i===3?.085:.127,ivory,objects,16);
        rod([p[0],1.29,p[2]],[p[0],1.69,p[2]],i===3?.106:.174,steel,objects,24);
        rod([p[0],1.27,p[2]],[p[0],1.71,p[2]],.084,brass,objects,20);
      });
      for(const a of [-1,1])rod([x-.62+a*.082,1.49,1.66],[x-.66+a*.044,1.49,1.4],.025,steel);
    }
  }
  for(const [u,v] of [[31.54,6.18],[6.76,5.73]]){
    cylinder(u,v,1.218,.111,.315,ivory);
    for(let i=0;i<12;i++){
      const e=[u+rand()*.42-.21,v+rand()*.42-.21,1.56+rand()*.36];
      rod([u,v,1.29],e,.006,leaves);
      put(new T.IcosahedronGeometry(.043,1),i%2?ivory:brass,...e);
    }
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
  // Hide the parked shell while the incoming craft is being flown.
  const shell=new T.Group();root.add(shell);
  const hatch=new T.PointLight(0xffcc88,0,9,1.65);
  hatch.position.set(-36.48,11.31,-57.12);root.add(hatch);
  const hatchStrip=box(-37,57.328,12.05,1.35,.055,.07,warm,shell);
  hatchStrip.castShadow=false;
  const panelHinge=new T.Group();
  panelHinge.position.set(21.54,1.84,-.25);future.add(panelHinge);
  box(0,0,-.34,.66,.05,.68,steel,panelHinge);
  for(let i=0;i<4;i++)box(0,.034,-.2-i*.105,.52,.028,.022,brass,panelHinge);
  const shellStart=objects.children.length;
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
  for(const mesh of objects.children.slice(shellStart))shell.add(mesh);
  const upstream=new T.Group();root.add(upstream);
  const graniteStart=objects.children.length;
  // Granite abutment and a single natural creek behind the intake.
  for(let i=0;i<105;i++){
    const y=rand()*54-18,x=73+rand()*5;
    const m=put(new T.DodecahedronGeometry(2+rand()*3,1),rock,x,y,rand()*4-1);
    m.rotation.set(rand(),rand(),rand());m.scale.y=1.65;
    // Keep the abutment clear of the service crank and the east walkway.
    if(Math.abs(y-11)<9){
      m.updateMatrix();
      const bounds=new T.Box3().setFromBufferAttribute(m.geometry.attributes.position).applyMatrix4(m.matrix);
      if(bounds.min.z< -9&&bounds.max.z> -13&&bounds.min.x<68.7)m.position.x+=68.7-bounds.min.x;
    }
  }
  for(let i=0;i<38;i++){
    const x=62.5+rand()*2.5,y=rand()*11-9;
    const m=put(new T.DodecahedronGeometry(1.6+rand()*2.2,1),rock,x,y,rand()*2);
    m.rotation.set(rand(),rand(),rand());
  }
  for(const mesh of objects.children.slice(graniteStart))if(mesh.position.z<-.5)upstream.add(mesh);
  // Stream banks use their own canopy.
  box(65,13,-.65,13,24,.92,stoneMaterial());
  function stoneMaterial(){return tex('gravel',0x827965)}
  const stream=tex('floor',0x426466,.32,.18);
  for(let i=0;i<30;i++){
    const v=-4+i*.94,z=(v-4)*.142+1.9;
    box(66+Math.max(0,v-4)*.26+(v>8.9?3.1:0),v,z-.2,3.32,1.1,.32,stream).rotation.x=.142;
    for(const j of [-1,1])put(new T.DodecahedronGeometry(.38+rand()*.38),rock,66+j*1.88+Math.max(0,v-4)*.26+(v>8.6?4.7:0),v,z-.1).rotation.y=rand()*6;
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
    if(x>=-3&&v<40&&x<70)z=Math.min(z,-.35);
    if(v<-10)z-=(Math.abs(v)-10)*2;
    values.setY(i,z);
  }
  landscape.computeVertexNormals();put(landscape,dirt,3,42,0);
  // Independent room lighting and a local lamp that cannot power the rest of the site.

  for(const y of [2.4,5.5,8.8])bench(45,y);
  for(let i=0;i<5;i++){
    const x=44.6+2.55*i;
    box(x,.88,2.35,.17,.22,4.7,steel);
    box(x,.68,.33,.14,.12,.19,warm,intact);
  }
  sign(48,.17,2.25,3.1,'CREEK    /    INTAKE','MICRO HYDRO',Math.PI);
  for(let i=0;i<15;i++){
    const x=45+rand()*12;
    const m=put(new T.DodecahedronGeometry(.45+rand()*.44,1),rock,x,.05,-.21+rand()*.36);
    m.scale.set(1.7,1.45,.75);
  }
  // Three slots cover adjacent fixtures. Leave the light count constant when
  // crossing doorways, so Three doesn't need to compile another set of shaders.
  const fixtures=[[6,5,3.7],[11,8,3.4],[29.2,9.95,3.36],[28,17,3.7],[47,16,3.65],[13,17,3.6],[10,26,3.5],[28,27,3.5],[44,25,3.5],[66.5,10.9,3.11]]
    .map(([u,v,z],id)=>({p:new T.Vector3(u,z,-v),id,d:0}));
  const lamps=Array.from({length:3},()=>{
    const l=new T.PointLight(0xffdb9c,0,11,1.7);root.add(l);return l;
  });
  const eye=new T.Vector3();
  function lightRooms(p,old){
    eye.set(30.5-p.y,p.z,p.x-14);
    for(const f of fixtures)f.d=eye.distanceTo(f.p);
    fixtures.sort((a,b)=>a.d-b.d);
    for(let i=0;i<lamps.length;i++){
      const l=lamps[i],f=fixtures[i],east=f.id===9;
      l.position.copy(f.p);l.color.setHex(east&&old?0xa9d0df:0xffdb9c);
      const power=old?0:east?30:f.id===2?36:34;
      const fade=1-T.MathUtils.smoothstep(f.d,9,14);
      l.intensity=power*fade*T.MathUtils.smoothstep(fixtures[3].d-f.d,0,1.5);
    }
  }
  const lamp=new T.PointLight(0xffbf6a,0,6);lamp.position.set(29.08,.72,-8.99);root.add(lamp);
  for(const x of [28.85,29.24])rod([x,8.44,.05],[x,8.44,.54],.024,steel);
  box(29.04,8.44,.43,.48,.21,.33,steel,objects,.035);
  const bulb=enamel(0x736d5d);box(29.04,8.32,.43,.412,.035,.267,bulb);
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
  // The full-height walls at 18 m and 43 m block sightlines across
  // adjoining rooms. Keep walls, the terrace and all exterior views shared.
  const partitions=[];
  function divide(group){
    const parts=[new T.Group(),new T.Group(),new T.Group()];
    for(const o of [...group.children]){
      if(!o.isMesh)continue;
      const x=o.position.x,y=-o.position.z;
      if(x<1||x>=59||y<0||y>=14)continue;
      o.updateMatrix();
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
      const bounds=o.geometry.boundingBox.clone().applyMatrix4(o.matrix);
      const i=x<18?0:x<43?1:2;
      if(bounds.min.z> -13.94&&bounds.max.z<-.06&&bounds.min.x>[1,18,43][i]&&bounds.max.x<[18,43,59][i])parts[i].add(o);
    }
    for(const o of parts){group.add(o);merge(o)}
    partitions.push(parts);
  }
  function rooms(p){
    const u=30.5-p.y,v=14-p.x,inside=u>1&&u<59&&v>.15&&v<13.75&&p.z<4.2;
    upstream.visible=!inside||u>42.6;
    for(const [a,b,c] of partitions){
      a.visible=!inside||u<18.4;
      b.visible=!inside||u>17.6&&u<43.4;
      c.visible=!inside||u>42.6;
    }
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
  // Three exhibit rooms. Batch independently so the south wing can be culled.
  const wing=new T.Group();root.add(wing);
  const cinnabar=enamel(0xb0482b),turquoise=enamel(0x256563),phosphor=enamel(0x152524,.4,.18);
  const panel=(x,y,z,w,d,h,m,r)=>box(x,y,z,w,d,h,m,wing,r);
  for(const [x,w,title,sub] of [[10.5,19,'AI HERITAGE','1960   —   2060'],[29.5,19,'FUTURE OF PLAY','02   /   INTERACTIVE'],[49,20,'DEMO ARCHIVE','03   /   PRESERVATION']]){
    panel(x,37.68,2.25,w-.3,.2,4.52,wood);
    for(let i=0;i<62;i++)panel(x+(i-30.5)*.24,37.53,2.25,.09,.16,4.5,oak);
    sign(x,37.39,2.89,6,sub,title,0,wing);
    for(let i=-2;i<=2;i++){
      const u=x+i*3.6;
      panel(u,29.5,4.42,.19,16.9,.26,wood);
      for(const v of [24,28,32,36]){
        cylinder(u,v,4.15,.095,.24,black,wing);
        cylinder(u,v,4.022,.076,.02,warm,intact);
      }
    }
    for(const a of [-1,1]){
      const u=x+a*(w*.5-.25);
      for(let j=0;j<9;j++)panel(u,22+j*1.86,2.31,.24,.135,4.62,oak);
      panel(u,29.5,.16,.29,16.5,.3,wood);
    }
    bench(x,32);bench(x+4,32);
    for(let i=0;i<32;i++){
      const chip=box(x+rand()*16-8,23+rand()*13,.02,.1+rand()*.32,.09,.028,i%3?wood:cloth,future);
      chip.rotation.y=rand()*6;
    }
  }
  function display(x,y,w){
    contact(x,y,w*1.6,2.3,.014,wing);solid(x-w/2,y-.49,x+w/2,y+.49,0,1.85);
    panel(x,y,.44,w,.98,.79,wood,.025);
    for(const z of [.085,.8,1.86])panel(x,y,z,w+.02,1.01,.048,black);
    panel(x,y,.839,w,.99,.028,brass);
    panel(x,y,1.354,w,.98,1,glass);
    for(const a of [-1,1])for(const b of [-1,1])panel(x+a*w*.49,y+b*.483,1.35,.025,.025,1,brass);
    box(x,y-.44,1.819,w-.13,.035,.02,warm,intact);
    for(let i=0;i<12;i++)panel(x+(i-5.5)*w/12,y-.5,.44,.026,.023,.59,oak);
  }
  function terminal(x,y){
    panel(x,y+.1,1.18,.63,.54,.56,ivory,.049);
    panel(x,y-.168,1.212,.55,.031,.398,black,.015);
    panel(x,y-.195,1.213,.496,.062,.358,phosphor,.03);
    for(let i=0;i<8;i++)panel(x+.336+i*.02,y-.15,1.26,.012,.022,.28,black);
    panel(x+.43,y+.094,1.15,.219,.46,.54,ivory,.02);
    for(const z of [1.09,1.17])panel(x+.43,y-.14,z,.164,.015,.021,black);
    panel(x,y-.328,.889,.68,.221,.055,ivory,.01);
    for(let j=0;j<4;j++)for(let i=0;i<13;i++)panel(x+(i-6)*.048,y-.268-j*.044,.928,.041,.039,.037,(i+j)%11?cloth:cinnabar);
    for(let i=0;i<5;i++)box(x-.183+i*.013,y-.229,1.31-i*.028,.064+i*.028,.008,.009,blue,intact);
  }
  for(const x of [4,8,12,16]){
    display(x,27,3);display(x,35,3);
    terminal(x,27);
    for(let j=0;j<3;j++){
      const a=x+(j-1)*.84;
      panel(a,35,1.27,.72,.045,.737,turquoise);
      for(let i=0;i<4;i++){
        panel(a-.24+i*.16,34.96,1.26,.116,.061,.266,black);
        for(let k=0;k<6;k++)panel(a-.24+i*.16,34.944,1.155+k*.04,.14,.012,.012,brass);
      }
    }
  }
  sign(12,26.485,.59,1.41,'AI HERITAGE    /    01','LOG READER',0,wing);
  const seal=box(44,25.486,1.02,.37,.075,.13,brass,root,.023);
  const star=put(new T.OctahedronGeometry(.044),brass,44,25.43,1.02,root);
  for(const x of [44,48,52,56]){
    display(x,26,2.72);
    for(let j=0;j<5;j++){
      const u=x+(j-2)*.428;
      panel(u,26,1.14,.36,.175,.48,j===2?cinnabar:steel,.02);
      for(const z of [.99,1.326])panel(u,25.904,z,.292,.014,.026,brass);
      for(const a of [-1,1])rod([u+.071*a,25.919,1.166],[u+.071*a,25.885,1.166],.061,ivory,wing,16);
    }
    for(const v of [30,34]){
      solid(x-1.42,v-.44,x+1.42,v+.44,0,2.8);
      panel(x,v,1.4,2.84,.76,2.8,steel);
      for(let j=0;j<6;j++)for(let i=-2;i<=2;i++){
        const a=x+i*.55,z=.29+j*.443;
        panel(a,v-.41,z,.525,.06,.41,wood);
        panel(a,v-.451,z,.19,.04,.085,brass);
        panel(a,v-.475,z,.154,.019,.052,ivory);
      }
    }
  }
  sign(44,25.48,.57,1.38,'03    /    VISITOR LOG','TWO PLAYERS',0,wing);
  for(const x of [22.8,25.4,28,30.6,33.2,35.8]){
    const trim=x===28?cinnabar:turquoise;
    contact(x,28,2.18,2,.014,wing);solid(x-.56,27.39,x+.56,28.46,0,2.21);
    panel(x,28,.53,1.06,.87,1.04,black,.04);
    panel(x,28.197,1.51,1.06,.53,1.09,black);
    for(const a of [-1,1]){
      panel(x+a*.505,28,1.11,.075,.88,2.18,trim,.034);
      panel(x+a*.46,27.566,1.18,.014,.015,1.97,brass);
    }
    panel(x,27.91,1.487,.916,.36,.723,black,.045);
    panel(x,27.729,1.494,.783,.058,.588,phosphor,.029);
    panel(x,27.841,2.023,1.05,.641,.33,trim,.03);
    panel(x,27.507,2.025,.93,.039,.245,black);
    for(let i=0;i<7;i++)panel(x+(i-3)*.1,27.482,2.025,.075,.023,.04+.115*Math.abs(Math.sin(i*.65)),ivory);
    panel(x,27.65,1.025,1.141,.544,.132,steel,.037);
    cylinder(x-.24,27.604,1.18,.022,.2,brass,wing);
    put(new T.SphereGeometry(.067,16,12),cinnabar,x-.24,27.604,1.293,wing);
    for(let i=0;i<3;i++)cylinder(x+.087+i*.104,27.566+i*.038,1.104,.042,.032,i===1?ivory:cinnabar,wing);
    panel(x,27.551,.655,.355,.053,.425,steel,.02);
    for(const a of [-1,1])panel(x+a*.073,27.516,.698,.039,.014,.124,brass);
  }
  sign(28,27.365,.958,.93,'01    /    CO-OP','LAST JUMP',0,wing);
  const replay=new T.Group();root.add(replay);
  for(const dx of [-.24,.24])box(28+dx,27.68,1.36,.237,.01,.014,blue,replay);
  const dots=[warm,blue].map(m=>box(28,27.68,1.4,.039,.015,.044,m,replay));
  const visitorLight=new T.PointLight(0xffcd86,0,6);root.add(visitorLight);
  function exhibitTick(s,t,p){
    const h=s.hydro,u=30.5-p.y,v=14-p.x;
    wing.visible=v>8;
    seal.rotation.z=h.sealed?0:.41;star.visible=h.sealed;
    replay.visible=s.era===2060;
    dots.forEach((m,i)=>{
      const k=Math.min(1,Math.max(0,((t%4)-.4*i)/2.86));
      m.position.x=27.69+.62*k;m.position.y=1.396+i*.047+.26*Math.sin(Math.PI*k);
    });
    visitorLight.position.set(u,2.26,-v);
    visitorLight.intensity=Math.min(1,Math.max(0,(v-19)/3))*(s.era===2060?13:0);
  }
  const creekStart=objects.children.length;
  const streamBank=creek({root,put,box,rod,objects,future,steel,glass,rock,rand,tex,S});
  for(const mesh of objects.children.slice(creekStart))if(mesh.position.z<-.5)upstream.add(mesh);
  const atriumTick=atrium({root,objects,intact,future,box,cylinder,rod,put,contact,rand,steel,brass,black,oak,wood,slab,ivory,warm,glass,leaves,cloth,tex});
  patina(S,floorWet,{tile,slab,oak,wood,brass,steel,glass,rock,cloth});
  let lastEra;
  const collision=new Solids(hits);
  const floor=collision.floor.bind(collision);
  collision.floor=(x,y,z,step,r)=>{
    let f=floor(x,y,z,step,r);
    const [u,v]=local({x,y,z}),q=roadPoint(u,v);
    if(q.d<3.12&&q.z<=z+step)f=Math.max(f,q.z);
    return f;
  };
  return {shell,collision,box,put,rod,sign,contact,solid,oak,wood,steel,ivory,brass,black,blue,warm,glass,objects,future,intact,merge,
    finish(){[objects,intact,future].forEach(divide);[objects,intact,future,stains,wing,shell,upstream,streamBank.sediment].forEach(merge)},
    tick(s,t,GP){
      exhibitTick(s,t,GP);const old=s.era===2280;
      streamBank.update(s,t);atriumTick(old);future.visible=old;intact.visible=!old;stains.visible=old&&!s.hydro.protected;
      if(s.era!==lastEra){
        const swap=new Map(signs.map(({lit,passive})=>old?[lit,passive]:[passive,lit]));
        root.traverse(o=>{if(o.isMesh&&swap.has(o.material))o.material=swap.get(o.material)});
        lastEra=s.era;
      }
      hatch.intensity=old&&shell.visible?24:0;
      panelHinge.rotation.x=.025+.18*Math.abs(Math.sin(t*Math.PI/3.1));
      lightRooms(GP,old);rooms(GP);
      floorWet.value=old?1:0;tile.roughness=old?.215:.56;tile.color.set(old?0x899490:0xbcb2a2);
      oak.color.set(old?0x8c806b:0xe8bd8c);slab.color.set(old?0x908d80:0xc6bdae);
      lamp.name='local-first-light';lamp.intensity=s.atriumLit?6.2:0;bulb.emissive.set(s.atriumLit?0xffba57:0);bulb.emissiveIntensity=s.atriumLit?3:0;
    }
  };
}
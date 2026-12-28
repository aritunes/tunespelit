// The same rigid parts are exported to Godot. Distances are in metres.
// Local +Z points out of each panel, local +Y is up. Keep pivots in model space.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

function sheet(n,h,paint,colour=true) {
  const c=document.createElement('canvas'); c.width=n;c.height=h;
  paint(c.getContext('2d'));
  const t=new T.CanvasTexture(c);
  if(colour)t.colorSpace=T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
  return t;
}

// Pitted alloy, brushed grain, chipped paint and rubbed edges. The seed is
// independent of the rain simulator so the finish survives a save or re-export.
function stock() {
  let seed=4447;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const surface=sheet(512,512,c=>{
    c.fillStyle='#eeeeed';c.fillRect(0,0,512,512);
    for(let i=0;i<6800;i++){
      const n=rand(),x=rand()*512,y=rand()*512;
      c.fillStyle=n<.5?'#131a23':'#fff';c.globalAlpha=.018+rand()*.1;
      c.fillRect(x,y,3+rand()*55,rand()*1.7);
    }
    for(let i=0;i<2380;i++){
      let x=rand()*512,y=rand()*512;
      const len=i<90?5+rand()*55:rand()*1.7;
      c.globalAlpha=.11+rand()*.65;c.lineWidth=.25+rand()*1.3;
      c.strokeStyle=i%4?'#413328':'#fff';c.beginPath();c.moveTo(x,y);
      c.lineTo(x+len*(rand()-.5),y+len*(rand()-.5));c.stroke();
    }
    for(let i=0;i<160;i++){
      const x=rand()*512,y=rand()*512,r=3+rand()*55;
      const grad=c.createRadialGradient(x,y,0,x,y,r);
      grad.addColorStop(0,'#342b20');grad.addColorStop(1,'#42362100');
      c.globalAlpha=.05+rand()*.14;c.fillStyle=grad;c.fillRect(x-r,y-r,2*r,2*r);
    }
  });
  const relief=sheet(512,512,c=>{
    c.drawImage(surface.image,0,0);
    const pixels=c.getImageData(0,0,512,512);
    for(let i=0;i<pixels.data.length;i+=4){
      const k=pixels.data[i],grain=rand();
      pixels.data[i]=k;pixels.data[i+1]=Math.min(255,235-(k-196)*.74+grain*35);
      pixels.data[i+2]=240;
    }
    c.putImageData(pixels,0,0);
  },false);
  function finish(name,color,roughness,metalness){
    const m=new T.MeshStandardMaterial({color,roughness,metalness,map:surface,roughnessMap:relief,
      bumpMap:relief,bumpScale:.0026,vertexColors:true,envMapIntensity:1.26});
    m.name=name;return m;
  }
  return {
    black:finish('Vulcanite',0x1c242b,.84,.05),
    gun:finish('Anodised',0x525e66,.65,.42),
    zinc:finish('Steel',0x99a6aa,.58,.54),
    copper:finish('Copper',0xc76c36,.46,.54),
    yellow:finish('Safety',0xdf8125,.65,.26),
    ivory:finish('Ceramic',0xb9afa1,.54,.12)
  };
}

function stencil(text,sub){
  const map=sheet(768,160,c=>{
    c.fillStyle='#171d20';c.fillRect(0,0,768,160);
    c.fillStyle='#e7e2c6';c.font='bold 80px Arial';c.fillText(text,20,90,625);
    c.font='bold 32px monospace';c.fillText(sub,23,136,626);
    c.fillStyle='#eda041';c.fillRect(660,20,88,120);
    c.fillStyle='#151a1c';c.font='bold 86px Arial';c.fillText('!',689,109);
    for(let i=0;i<800;i++){
      c.fillStyle='rgba(16,23,24,.55)';c.fillRect(i*181%768,i*i*73%157,3,2);
    }
  });
  const m=new T.MeshStandardMaterial({map,roughness:.55});m.name='Plate'+text;return m;
}

// The geometry is merged by material within each moving assembly. This keeps
// bolts, knurling and separate reflector cups out of the per-frame draw list.
export function makeHardware(room) {
  const {black,gun,zinc,copper,yellow,ivory}=stock();
  const group=(parent,name,x=0,y=0,z=0)=>{
    const g=new T.Group();g.name=name;parent.add(g);g.position.set(x,y,z);return g;
  };
  const bulb=(name,color)=>{const m=new T.MeshBasicMaterial({color});m.name=name;return m};
  const led=bulb('Indicator',0xff5322), glow=bulb('Circuit',0x2d1f15);
  const tape=new T.MeshStandardMaterial({color:0xe9a449,roughness:.54,metalness:.18,emissive:0xff9d20,emissiveIntensity:.07});tape.name='Tape';
  const bead=bulb('Phosphor',0x4d402b);
  const display=bulb('DriverCell',0x8de8d7);
  const batches=new Map();
  function add(p,m,ge,x,y,z,rx=0,ry=0,rz=0){
    if(ge.index)ge=ge.toNonIndexed();
    const pos=ge.attributes.position,n=ge.attributes.normal;
    if(m.vertexColors){
      const rgb=new Float32Array(pos.count*3),uv=ge.attributes.uv;
      const offset=x*3+y*17+z*13;
      for(let i=0;i<pos.count;i++){
        const a=pos.getX(i),b=pos.getY(i),c=pos.getZ(i);
        const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
        const edge=Math.min(1,4*(1-Math.max(nx,ny,nz)));
        const wear=1+(m===black?.46:.92)*edge;
        const k=wear*(.87+.13*Math.min(1,.7+3*b));
        rgb.set([k,k,k],3*i);
        const u=(nx>nz?c:a),v=ny>Math.max(nx,nz)?c:b;
        uv.setXY(i,u*3.5+offset,v*3.5+y*3);
      }
      ge.setAttribute('color',new T.BufferAttribute(rgb,3));
    }
    ge.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z));
    if(!batches.has(p))batches.set(p,new Map());
    const set=batches.get(p);if(!set.has(m))set.set(m,[]);set.get(m).push(ge);
  }
  function box(p,m,x,y,z,w,h,d,r=0,angle=0){
    add(p,m,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z,0,0,angle);
  }
  const cylinder=(p,m,x,y,z,r,d,axis='z',sides=20,r2=r)=>add(p,m,new T.CylinderGeometry(r,r2,d,sides),x,y,z,axis==='z'?Math.PI/2:0,0,axis==='x'?-Math.PI/2:0);
  const ring=(p,m,x,y,z,r,t)=>add(p,m,new T.TorusGeometry(r,t,6,24),x,y,z);
  function bolt(p,x,y,z,r=.007){
    cylinder(p,black,x,y,z,r*1.3,.003,'z',10);
    cylinder(p,zinc,x,y,z+.003,r,.005,'z',6);
    cylinder(p,black,x,y,z+.006,r*.55,.001,'z',6);
  }
  function wire(p,m,pts,r,n=28){
    const path=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)));
    add(p,m,new T.TubeGeometry(path,n,r,8,false),0,0,0);
  }
  const plate=(p,x,y,z,w,t,s)=>add(p,stencil(t,s),new T.PlaneGeometry(w,w/4.8),x,y,z);
  const kit=group(room,'Cabinet',16.62,.79,-10.26);
  const lid=group(kit,'Hatch',0,.139,.129);
  const core=group(kit,'Rotor',0,0,.042);
  const catchBar=group(kit,'Lock',0,-.139,.145);
  // A sealed cabinet with a top hinge, compressible gasket and two knuckles.
  box(kit,black,0,0,-.056,.724,.405,.151,.03);
  box(kit,gun,0,0,.014,.698,.373,.049,.026);
  box(kit,black,0,0,.04,.57,.292,.018,.012);
  for(const s of [-1,1]){
    box(kit,yellow,s*.307,0,.056,.067,.362,.151,.017);
    box(kit,gun,s*.258,0,.072,.032,.295,.118,.008);
    box(kit,zinc,s*.262,0,.134,.015,.213,.008);
    box(kit,gun,0,s*.164,.058,.526,.045,.123,.009);
    box(kit,black,s*.311,0,.134,.054,.096,.023,.009);
    for(const t of [-1,1]){
      box(kit,black,s*.313,t*.16,.004,.094,.087,.237,.016);
      bolt(kit,s*.313,t*.16,.124,.011);
      for(let k=0;k<4;k++)box(kit,gun,.311*s,(.065+k*.013)*t,.131,.039,.005,.006);
    }
    for(let k=0;k<4;k++)box(kit,zinc,s*.311,(k-1.5)*.016,.147,.027,.005,.005);
    cylinder(kit,black,s*.191,.141,.129,.022,.107,'x');
    cylinder(kit,zinc,s*.194,.141,.129,.016,.129,'x');
    cylinder(kit,copper,s*.155,.141,.129,.019,.016,'x');
    box(kit,gun,s*.19,0,.071,.089,.195,.055,.01);
    for(const t of [-1,1])bolt(kit,s*.188,t*.075,.101);
    wire(kit,copper,[[s*.122,.043,.074],[s*.159,.063,.078],[s*.172,.012,.082],[s*.141,-.041,.083]],.005,14);
  }
  box(lid,gun,0,-.137,0,.465,.246,.024,.01);
  box(lid,black,0,-.137,.014,.442,.222,.012,.006);
  box(lid,black,0,-.137,-.014,.429,.2,.008,.003);
  for(let k=-3;k<=3;k++){
    box(lid,tape,k*.052,-.15,.023,.026,.097,.006,.002,-.53);
    box(lid,gun,k*.052,-.137,-.021,.009,.165,.009);
  }
  plate(lid,0,-.056,.021,.273,'DRIVER  04','HOPE   /   SERVICE   48 V');
  for(const x of [-.201,.201])for(const y of [-.047,-.229])bolt(lid,x,y,.022);
  box(catchBar,black,0,0,0,.168,.044,.038,.009);
  box(catchBar,yellow,0,0,.02,.113,.028,.012,.004);
  for(let k=-3;k<=3;k++)box(catchBar,gun,k*.013,0,.028,.004,.017,.007);
  box(kit,black,0,.166,.126,.166,.045,.032,.012);
  box(kit,led,0,.166,.145,.12,.021,.01,.004);
  // Ceramic high-current plugs, wound copper rotor, machined collars and fins.
  cylinder(core,black,0,0,0,.042,.301,'x',32);
  for(let k=-11;k<=11;k++)cylinder(core,copper,k*.007,0,0,.047,.005,'x',24);
  for(const s of [-1,1]){
    cylinder(core,ivory,s*.102,0,0,.057,.044,'x',32);
    cylinder(core,gun,s*.131,0,0,.051,.017,'x',24);
    cylinder(core,display,s*.087,0,0,.058,.009,'x',28);
    cylinder(core,zinc,s*.152,0,0,.035,.026,'x',12);
    for(let k=0;k<3;k++)cylinder(core,black,s*(.105+k*.006),0,0,.058,.002,'x',24);
  }
  box(core,gun,0,0,.047,.119,.039,.016,.006);
  box(core,display,0,0,.057,.087,.008,.006);
  const halo=new T.Mesh(new T.PlaneGeometry(.82,.82),new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{led:{value:led.color}},
    vertexShader:`varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform vec3 led;void main(){
      float r=length(v);float glow=exp(-19.*r)*.36+exp(-length(v*vec2(13.,83.)))*.54;
      gl_FragColor=vec4(led,glow*(1.-smoothstep(.31,.5,r)));}`
  }));
  halo.name='Flare';halo.position.set(0,.166,.157);kit.add(halo);
  // Armoured cable follows the original walkable route. Individual lens caps
  // sit above the waterline and the moving pulse follows the cable length.
  const path=group(room,'Cable');
  const route=new T.CatmullRomCurve3([
    [16.28,.6,-10.26],[16.19,.13,-10.13],[15.9,.05,-9.78],
    [14.5,.05,-8.35],[13.2,.05,-7.1],[12,.05,-7.04],[9.1,.05,-7.1],
    [7.6,.05,-6.96],[5.3,.05,-7.1],[3.1,.05,-7.05],[2.12,.05,-7]
  ].map(p=>new T.Vector3(...p)));
  const points=route.getSpacedPoints(108),length=route.getLength();
  for(const s of [-1,1]){
    const strand=points.map((v,i)=>{
      const h=route.getTangentAt(i/108);
      return [v.x-h.z*s*.022,Math.max(.039,v.y-.006),v.z+h.x*s*.022];
    });
    wire(path,black,strand,.018,112);
  }
  for(let i=0;i<18;i++){
    const u=(.75+i*.815)/length;
    if(u>=1)break;
    const a=route.getPointAt(u),d=route.getTangentAt(u),yaw=-Math.atan2(d.z,d.x);
    add(path,gun,new RoundedBoxGeometry(.198,.046,.09,1,.012),a.x,a.y,a.z,0,yaw);
    add(path,glow,new RoundedBoxGeometry(.124,.016,.056,1,.005),a.x,a.y+.026,a.z,0,yaw);
    for(const s of [-.079,.079])add(path,zinc,new T.BoxGeometry(.012,.053,.08),a.x+s*Math.cos(yaw),a.y,a.z-s*Math.sin(yaw),0,yaw);
  }
  const pulse=group(room,'Current');
  box(pulse,display,0,0,0,.24,.009,.032,.003);
  const west=group(room,'Floodlight',2,0,-7);west.rotation.y=Math.PI/2;
  const head=group(west,'Head',0,1.84,0);
  const inlet=group(west,'Inlet',0,1.466,.138);
  const plug=group(west,'Module',0,1.466,.2);
  // Telescoping stand, strain relief loop and cast yoke over the original stand.
  cylinder(west,gun,0,.662,0,.039,1.314,'y');
  for(const h of [.14,.27,.917,1.25,1.649]){
    cylinder(west,black,0,h,0,.055,.056,'y');
    cylinder(west,zinc,0,h+.033,0,.048,.009,'y');
  }
  for(const s of [-1,1]){
    box(west,gun,s*.146,.18,0,.046,.451,.05,.009,s*.78);
    box(west,black,s*.317,.037,0,.172,.074,.129,.012);
    box(west,yellow,s*.352,1.761,0,.032,.27,.059,.011);
    cylinder(west,gun,s*.353,1.84,0,.067,.059,'x',16);
    cylinder(west,zinc,s*.391,1.84,0,.034,.026,'x',8);
  }
  box(west,yellow,0,1.642,0,.727,.043,.066,.01);
  wire(west,black,[[-.128,1.465,.074],[-.2,1.354,.044],[-.057,1.178,.002],[-.038,.402,0],[-.182,.126,.055],[-.149,.048,.302],[0,.044,.48]],.016);
  wire(west,black,[[.114,1.506,.065],[.266,1.578,.112],[.265,1.68,-.042],[.218,1.76,-.07]],.01);
  box(west,black,0,1.45,.036,.365,.255,.164,.022);
  box(west,black,0,1.45,.119,.351,.238,.027,.014);
  plate(west,0,1.357,.135,.204,'SUPPLY','48 V   /   DC');
  for(const s of [-1,1])for(const t of [-1,1])bolt(west,s*.151,1.459+t*.089,.134,.008);
  cylinder(inlet,black,0,0,0,.091,.022);
  ring(inlet,glow,0,0,.019,.078,.008);
  cylinder(inlet,black,0,0,.016,.066,.024);
  for(let j=0;j<6;j++){
    const a=j*Math.PI/3;
    cylinder(inlet,copper,Math.sin(a)*.042,Math.cos(a)*.042,.031,.009,.016,'z',10);
  }
  for(let i=0;i<4;i++)box(inlet,zinc,0,0,.031,.023,.009,.01,0,i*Math.PI/4);
  // The driver slots in end first, leaving its knurled collar accessible.
  cylinder(plug,gun,0,0,0,.069,.113,'z',24);
  for(let i=0;i<8;i++)cylinder(plug,copper,0,0,-.077+i*.009,.053,.006,'z',20);
  cylinder(plug,gun,0,0,.054,.062,.048,'z',24);
  cylinder(plug,black,0,0,.08,.048,.011);
  ring(plug,display,0,0,.085,.033,.004);
  box(plug,zinc,0,0,.088,.05,.014,.011,.002);
  // Faceted reflector cups behind a guard and an impact bumper.
  box(head,gun,0,0,.016,.667,.335,.207,.026);
  box(head,yellow,0,0,.112,.652,.312,.045,.02);
  box(head,black,0,0,.13,.603,.269,.037,.017);
  box(head,black,0,.228,0,.442,.038,.053,.014);
  for(const s of [-1,1]){
    box(head,gun,s*.201,.191,0,.041,.09,.045,.009);
    box(head,zinc,0,s*.128,.185,.58,.012,.017,.005);
    for(const t of [-1,1]){
      box(head,black,s*.311,t*.127,.016,.066,.085,.248,.017);
      bolt(head,s*.312,t*.124,.142,.009);
    }
    for(let i=-2;i<=2;i++){
      const x=i*.111,y=s*.061;
      cylinder(head,gun,x,y,.148,.053,.023,'z',20);
      cylinder(head,gun,x,y,.162,.046,.013,'z',20,.025);
      ring(head,black,x,y,.17,.047,.004);
      cylinder(head,ivory,x,y,.17,.022,.006);
      cylinder(head,bead,x,y,.176,.016,.007);
    }
  }
  for(let i=-2.5;i<3;i++)box(head,gun,i*.111,0,.191,.007,.264,.011,.003);
  box(head,gun,0,0,.191,.58,.007,.011,.002);
  // Storm damage above the display plinth. The free lead swings around
  // its last intact fastener, separate from the load-bearing conduit.
  const canopy=group(room,'Bus',18.36,5.58,-6.61);
  const drop=group(canopy,'Drop');
  wire(canopy,black,[[-.56,2.14,-4.13],[-.46,.17,-2.55],[0,0,0],[1.84,.85,1.24],[3.16,2.28,1.72]],.033,46);
  wire(canopy,gun,[[-.54,2.15,-3.78],[-.41,.4,-2.51],[0,0,0],[1.95,.57,1.44],[3.21,2.28,1.91]],.012);
  wire(drop,black,[[0,0,0],[.04,-.65,.015],[0,-1.45,-.08],[0,-1.97,-.017]],.024);
  wire(drop,black,[[.068,0,0],[.198,-.87,-.08],[.135,-1.42,-.19],[.012,-1.94,-.039]],.012);
  wire(drop,copper,[[.012,-1.08,-.03],[.14,-1.45,-.203],[.158,-1.914,-.22],[.06,-2.103,-.24]],.005);
  for(const y of [-.67,-1.23,-1.86])cylinder(drop,yellow,0,y,y< -1.1?-.056:0,.037,.049,'y',10);
  cylinder(drop,gun,0,-1.95,-.017,.063,.172,'y',12);
  cylinder(drop,black,0,-2.086,-.017,.086,.117,'y',16,.066);
  cylinder(drop,yellow,0,-2.1,-.017,.084,.032,'y',16);
  cylinder(drop,copper,0,-2.162,-.017,.061,.041,'y',12);
  for(let i=0;i<5;i++){
    const a=2*Math.PI*i/5;
    cylinder(drop,zinc,.03*Math.sin(a),-2.196,-.017+.03*Math.cos(a),.007,.048,'y',8);
  }
  wire(drop,black,[[.019,-1.76,-.028],[.028,-1.94,.054],[.11,-2.19,.137],[.08,-2.25,.126]],.005);
  const cap=group(drop,'Cap',.08,-2.25,.126);
  cylinder(cap,black,0,-.074,0,.077,.034,'z',16);
  ring(cap,yellow,0,-.074,.016,.058,.006);
  const drain=group(drop,'Drip',0,-2.195,0);
  add(drain,zinc,new T.SphereGeometry(.012,8,6),0,0,0);
  for(const [p,set] of batches)for(const [mat,list] of set){
    const geometry=mergeGeometries(list);
    geometry.computeBoundingSphere();
    const mesh=new T.Mesh(geometry,mat);
    mesh.castShadow=mesh.receiveShadow=mat.isMeshStandardMaterial===true;
    mesh.name=p.name+'_'+mat.name; p.add(mesh);
  }
  batches.clear();
  const sat=x=>Math.min(1,Math.max(0,x)), ease=x=>{x=sat(x);return x*x*(3-2*x)};
  let clock=0,opened=0,carry=0,live=0,seat=0;
  const current=new T.Vector3(),tangent=new T.Vector3();
  function update(dt,seen,taken,complete,progress,hold,hot) {
    clock+=dt;
    drop.rotation.z=.049*Math.sin(clock*1.94)+.037*Math.sin(.63*clock);
    drop.rotation.x=.067*Math.sin(clock*2.15+.7);
    cap.rotation.x=.38*Math.sin(clock*4.8+.4);cap.rotation.z=.5*Math.sin(clock*4.03);
    const fall=clock%1.14;
    drain.position.y=-2.195-4.9*fall*fall;
    drain.scale.y=.39+fall*4;
    drain.visible=fall<.81;
    opened=seen?Math.min(1,opened+dt*1.72):0;
    carry=taken?Math.min(1,carry+dt*1.41):0;
    live=complete?Math.min(1,live+dt*1.27):0;
    seat=T.MathUtils.damp(seat,complete?1:hold*.94,14,dt);
    const open=ease((opened-.09)/.85), unlock=ease(progress*1.6);
    lid.rotation.x=-2.18*open-.093*Math.sin(open*Math.PI*2)*open;
    catchBar.rotation.x=unlock*1.22;
    catchBar.position.y=-.139-.041*unlock;
    core.visible=carry<1;
    const pull=ease(carry/.7),down=ease((carry-.42)/.58);
    core.position.set(-.31*pull,-.68*down+.113*Math.sin(pull*Math.PI),.042+.094*open+.49*pull);
    core.rotation.set(.21*open+carry*2,-.91*pull,-.36*pull);
    core.scale.setScalar(1-ease((carry-.66)/.34));
    const blink=.94+.15*Math.sin(clock*4.4);
    if(seen)led.color.setRGB(.055,1.5*blink,1.15*blink);
    else led.color.setRGB(1.63*blink,.045+progress*.72,.009);
    tape.emissiveIntensity=hot?.38:seen?.14:.05;
    glow.color.setRGB(...(complete?[.37,.144,.045]:taken?[2.1,.78,.08]:[.052,.021,.005]));
    pulse.visible=taken&&!complete;
    if(pulse.visible){
      const u=(clock*.44)%1;
      route.getPointAt(u,current); route.getTangentAt(u,tangent);
      pulse.position.copy(current);pulse.position.y+=.032;
      pulse.rotation.y=-Math.atan2(tangent.z,tangent.x);
    }
    plug.visible=seat>.005;
    plug.position.z=.2+.37*(1-ease(seat/.83));
    plug.position.y=1.466-.25*(1-ease(seat/.56));
    plug.rotation.z=-1.57*(1-ease((seat-.58)/.42));
    plug.scale.setScalar(ease(seat/.24));
    const power=complete?ease(live/.3)*(1-.68*Math.exp(-900*(live-.34)**2)):0;
    head.rotation.x=.019+.098*ease(live)+.027*Math.sin(live*12.566)*(1-live);
    bead.color.setRGB(.06+power*7,.044+power*3.6,.027+power*1.38);
  }
  return {update,reset(){clock=opened=carry=live=seat=0;update(0,false,false,false,0,0,false)}};
}

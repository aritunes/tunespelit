import * as T from 'three';

// A no-save training route. Plan coordinates use x,y,height and render in x,height,-y.
export function makeBlackout(G, story, input) {
  const {W,ui,player,solids,audio}=G;
  const room=new T.Group();
  room.name='Blackout';
  room.visible=false;
  W.groups.L1.add(room);
  const position=[16.62,10.26,.79];
  const metal=new T.MeshStandardMaterial({color:0x303b40,roughness:.43,metalness:.55});
  const yellow=new T.MeshStandardMaterial({color:0xffae3e,roughness:.34,metalness:.24});
  const tape=new T.MeshStandardMaterial({color:0xb89556,emissive:0xffb536,roughness:.51,metalness:.32});
  const signal=new T.MeshBasicMaterial({color:0xff5020});
  const guide=new T.MeshBasicMaterial({color:0xffad48});
  const box=(parent,mat,p,s)=>{
    const mesh=new T.Mesh(new T.BoxGeometry(...s),mat);
    mesh.position.set(...p);parent.add(mesh);
    mesh.castShadow=mesh.receiveShadow=mat.isMeshStandardMaterial===true;
    return mesh;
  };
  const kit=new T.Group();
  room.add(kit);kit.position.set(position[0],position[2],-position[1]);
  // The removable driver, clamp, two ribs and diagonal reflector tabs.
  box(kit,metal,[0,0,-.078],[.58,.33,.15]);
  box(kit,yellow,[0,0,.002],[.54,.27,.025]);
  box(kit,metal,[0,0,.022],[.47,.19,.021]);
  for(const x of [-.21,.21])box(kit,metal,[x,.025,.02],[.025,.3,.045]);
  for(let i=-2;i<=2;i++)box(kit,tape,[.064*i,0,.043],[.031,.126,.012]).rotation.z=-.48;
  box(kit,signal,[0,.134,.043],[.083,.022,.018]);
  // Armoured corners, lock screws, lifting bail and shuttered indicator.
  const rim=new T.MeshStandardMaterial({color:0x6a797e,roughness:.53,metalness:.52});
  const black=new T.MeshStandardMaterial({color:0x13181b,roughness:.7});
  for(const side of [-1,1]){
    box(kit,rim,[.21*side,.019,.045],[.035,.051,.011]);
    box(kit,black,[.21*side,.019,.053],[.02,.025,.007]);
    for(const y of [-.088,.111]){
      const head=new T.Mesh(new T.CylinderGeometry(.009,.009,.01,8),rim);
      head.position.set(.21*side,y,.048);head.rotation.x=Math.PI/2;kit.add(head);
    }
    box(kit,metal,[side*.084,.165,-.027],[.016,.065,.037]);
    for(const y of [-.13,.13])box(kit,rim,[.27*side,y,-.035],[.045,.066,.136]);
  }
  box(kit,black,[0,.198,-.028],[.183,.029,.04]);
  box(kit,metal,[0,.134,.025],[.12,.036,.027]);
  // Lens scatter in the rain. Occluded by the case when approached from behind.
  const halo=new T.Mesh(new T.PlaneGeometry(.76,.76),new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{led:{value:signal.color}},
    vertexShader:`varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform vec3 led;void main(){
      float r=length(v);float glow=exp(-19.*r)*.36+exp(-length(v*vec2(13.,83.)))*.54;
      gl_FragColor=vec4(led,glow*(1.-smoothstep(.31,.5,r)));}`
  }));
  halo.position.set(0,.134,.06);kit.add(halo);
  const path=new T.Group();room.add(path);
  const route=[[15.9,9.78,.033],[14.5,8.35,.04],[13.2,7.1,.04],[2,7,.04]];
  for(let i=1;i<route.length;i++){
    const [x,y,z]=route[i-1],[u,v]=route[i];
    const len=Math.hypot(u-x,v-y);
    const mid=[(x+u)/2,z,-(y+v)/2];
    const line=box(path,metal,mid,[len+.025,.031,.064]);
    line.rotation.y=Math.atan2(v-y,u-x);
    for(let d=.21;d<len;d+=.83){
      const p=[x+(u-x)*d/len,z+.019,-y-(v-y)*d/len];
      box(path,guide,p,[.125,.018,.041]).rotation.y=line.rotation.y;
    }
  }
  // Retrofit the existing work light. Its original emitter and interaction stay in place.
  const west=new T.Group();
  room.add(west);west.position.set(2,0,-7);west.rotation.y=Math.PI/2;
  const panel=new T.Group();west.add(panel);
  const housing=new T.MeshStandardMaterial({color:0x303a40,roughness:.79,metalness:.18});
  const circle=(mat,x,y,z,r,d)=>{
    const m=new T.Mesh(new T.CylinderGeometry(r,r,d,20),mat===metal||mat===rim?housing:mat);
    m.rotation.x=Math.PI/2;m.position.set(x,y,z);panel.add(m);
    return m;
  };
  box(panel,black,[0,1.53,.042],[.185,.168,.088]);
  box(panel,housing,[0,1.53,.089],[.174,.158,.019]);
  circle(rim,0,1.53,.105,.069,.018);
  circle(black,0,1.53,.117,.059,.012);
  circle(guide,0,1.53,.125,.048,.009);
  circle(metal,0,1.53,.13,.036,.014);
  for(const s of [-1,1]){
    circle(black,.015*s,1.53,.138,.007,.004);
    box(panel,black,[0,1.84+.123*s,.092],[.59,.026,.037]);
    box(panel,rim,[0,1.84+.101*s,.105],[.53,.008,.018]);
    box(panel,metal,[.281*s,1.84,.09],[.033,.258,.047]);
    box(panel,metal,[.313*s,1.84,0],[.025,.22,.127]);
    box(panel,rim,[.32*s,1.84,.008],[.046,.08,.08]);
    box(panel,black,[.215*s,2.025,0],[.022,.115,.038]);
    for(const dy of [-.11,.11])circle(rim,.28*s,1.84+dy,.116,.009,.009);
    for(const dx of [-.071,.071])circle(rim,dx,1.53+.065*s,.1,.006,.007);
  }
  box(panel,black,[0,2.08,0],[.45,.029,.038]);
  box(panel,metal,[0,1.84,.12],[.54,.007,.008]);
  box(panel,housing,[0,1.4,0],[.056,.036,.056]);
  for(let i=-4;i<=4;i++)box(panel,rim,[i*.054,1.84,.116],[.006,.212,.009]);
  const lead=new T.CatmullRomCurve3([
    [-.082,1.54,.043],[-.149,1.426,.034],[-.031,1.18,.003],[-.023,.4,0],
    [-.19,.24,.055],[-.209,.033,.25],[-.14,.029,.445],[0,.033,.55]
  ].map(p=>new T.Vector3(...p)));
  panel.add(new T.Mesh(new T.TubeGeometry(lead,44,.012,8,false),black));
  // These additions belong to the ruined atrium only.
  let progress=0,seen=false,taken=false,complete=false,on=false,hot=false;
  const controls=()=>input.device==='pad'?'Y':input.device==='touch'?'Light':'F';
  const reset=enabled=>{
    on=enabled; room.visible=on && G.state.era===2280;
    progress=0;seen=taken=complete=hot=false;
    kit.visible=true;
    signal.color.setHex(0xff5020);
    tape.emissiveIntensity=.08;
    guide.color.setRGB(.045,.018,.005);
  };
  story.items.push({
    id:'driver',p:position,reach:2.85,r:.58,prio:3,
    when:()=>on && !taken && seen,
    label:()=> 'Take lamp driver',
    act:()=>{
      if(!seen||taken||!on)return;
      taken=true;kit.visible=false;
      G.state.electronics=1;
      audio.play('tick');ui.toast('Driver recovered. Follow the amber cable to the work light.');
      G.wayT=6;
    }
  });
  const lamp=story.items.find(o=>o.id==='lamp'),normal=lamp.when;
  lamp.when=()=>normal()&&(!on||taken);
  function tick(dt,beam,active){
    if(!on)return;
    room.visible=G.state.era===2280;
    const dx=position[0]-player.x,dy=position[1]-player.y,dz=position[2]-player.eye;
    const d=Math.hypot(dx,dy,dz);
    const c=Math.cos(player.pitch);
    const aim=((dx*Math.cos(player.yaw)+dy*Math.sin(player.yaw))*c+dz*Math.sin(player.pitch))/Math.max(.001,d);
    hot=beam>.6 && d<8.5 && dy>0 && aim>.974 && !solids.blocked([player.x,player.y,player.eye],position,.22);
    if(active && !seen){
      progress=T.MathUtils.clamp(progress+dt*(hot?1.6:-2.2),0,1);
      if(progress>=1){
        seen=true;audio.play('tick');ui.toast('Spare driver found. Take it from the striped case.');
      }
    }
    complete=!!G.state.atriumLit;
    signal.color.setRGB(...(seen?[.1,2.4,1.5]:[1.6,.062,.006]));
    tape.emissiveIntensity=hot?.48:seen?.29:.045;
    guide.color.setRGB(...(complete?[.33,.16,.055]:taken?[2.35,.83,.09]:[.045,.018,.005]));
  }
  function objective(){
    if(complete)return 'Work light restored. Explore the atrium or press T to compare years.';
    if(taken)return 'Follow the amber cable. Hold Use at the west work light.';
    if(seen)return 'Approach the striped case and take the lamp driver.';
    if(hot)return 'Keep the beam steady   '+Math.round(progress*100)+'%';
    return controls()+'  ·  Shine the flashlight on the striped case at reception.';
  }
  return {reset,tick,objective,get on(){return on},get phase(){return !on?0:complete?4:taken?3:seen?2:1},get target(){return taken?[2,7,1.45]:position},
    get result(){return {seen,taken,complete,progress,hot}}};
}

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
  const tape=new T.MeshStandardMaterial({color:0xffeda1,emissive:0xffba39,roughness:.21});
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
  box(path,guide,[2.06,1.53,-7],[.06,.105,.15]);
  let progress=0,seen=false,taken=false,complete=false,on=false,hot=false;
  const controls=()=>input.device==='pad'?'Y':input.device==='touch'?'Light':'F';
  const reset=enabled=>{
    on=enabled; room.visible=on;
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
    tape.emissiveIntensity=hot?1.9:seen?.52:.045;
    guide.color.setRGB(...(complete?[.33,.16,.055]:taken?[2.35,.83,.09]:[.045,.018,.005]));
  }
  function objective(){
    if(complete)return 'Work light restored. Explore the atrium or press T to compare years.';
    if(taken)return 'Follow the amber cable. Hold Use at the west work light.';
    if(seen)return 'Approach the striped case and take the lamp driver.';
    if(hot)return 'Keep the beam steady   '+Math.round(progress*100)+'%';
    return controls()+'  ·  Shine the flashlight on the striped case at reception.';
  }
  return {reset,tick,objective,get on(){return on},get target(){return taken?[2,7,1.45]:position},
    get result(){return {seen,taken,complete,progress,hot}}};
}

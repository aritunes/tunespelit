import {makeRuin} from './ruin.js';
import {makeHardware} from './hardware.js';
import * as T from 'three';

// A no-save training route. Plan coordinates use x,y,height and render in x,height,-y.
export function makeBlackout(G, story, input, S) {
  const {W,ui,player,solids,audio}=G;
  const room=new T.Group();
  room.name='Blackout';
  room.visible=false;
  W.groups.L1.add(room);
  const position=[16.62,10.26,.79];
  const hardware=makeHardware(room);
  const ruin=makeRuin(room,W,S);
  let progress=0,seen=false,taken=false,complete=false,on=false,hot=false;
  const controls=()=>input.device==='pad'?'Y':input.device==='touch'?'Light':'F';
  const reset=enabled=>{
    on=enabled; room.visible=on && G.state.era===2280;
    progress=0;seen=taken=complete=hot=false;
    hardware.reset();ruin.reset(enabled);
  };
  story.items.push({
    id:'driver',p:position,reach:2.85,r:.58,prio:3,
    when:()=>on && !taken && seen,
    label:()=> 'Take lamp driver',
    act:()=>{
      if(!seen||taken||!on)return;
      taken=true;
      G.state.electronics=1;
      audio.play('tick');ui.toast('Driver recovered. Follow the amber cable to the work light.');
      G.wayT=6;
    }
  });
  const lamp=story.items.find(o=>o.id==='lamp'),normal=lamp.when;
  lamp.when=()=>normal()&&(!on||taken);
  function tick(dt,beam,active,hold=0){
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
    ruin.tick(active?dt:0,player,beam,complete);
    hardware.update(active?dt:0,seen,taken,complete,progress,hold,hot);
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

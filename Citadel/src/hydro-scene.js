import * as T from 'three';
import {torchHint} from './evening.js';
import { sites, objective, perform } from './hydro.js';
import { plan,local,navTarget,zoneFor,drawPlan } from './atlas.js';
import { makeCitadel } from './citadel.js';
const LAND_AT={x:-45,y:66.5,z:9.5,yaw:-Math.PI/2};

import { wheelService } from './wheel-service.js';
import { gallery } from './gallery.js';
export function makeHydro(G, scene, begin, S, shared) {
  const {ui,audio,W,player} = G;
  const root = new T.Group();
  scene.add(root);root.position.set(14,0,-30.5);root.rotation.y=-Math.PI/2;root.scale.z=-1;
  const campus=makeCitadel(S,root,shared);
  const plant=new T.Group();plant.position.x=22.5;root.add(plant);
  root.visible = false;
  const mat = (color,metalness=.3,roughness=.55) => new T.MeshStandardMaterial({color,metalness,roughness});
  const dark=mat(0x26373b), copper=mat(0xb66e39,.65), oak=mat(0x986039,.04), pale=mat(0xddd8c9), teal=mat(0x207875);
  const led = color=>new T.MeshBasicMaterial({color});
  const amber=led(0xffbb58), ice=led(0x88ecff), water=mat(0x2e737b,.5,.18);
  const put=(geo,m,x,y,z,parent=root)=>{
    const mesh=new T.Mesh(geo,m);
    mesh.position.set(x,z,-y);
    mesh.castShadow=mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  };
  const box=(x,y,z,w,d,h,m,parent)=>put(new T.BoxGeometry(w,h,d),m,x,y,z,parent);
  function ring(x,y,z,r,width,m,parent) {
    const mesh=put(new T.TorusGeometry(r,width,8,48),m,x,y,z,parent);
    mesh.rotation.y=-Math.PI/2;
    return mesh;
  }
  function pedestal(x,y,z,m) {
    box(x,y,z-.54,.46,.45,.86,dark,campus.objects);
    box(x,y,z-.13,.68,.62,.09,m,campus.objects);
    box(x,y,z-.18,.66,.6,.025,copper,campus.objects);
    box(x,y,z-.95,.59,.56,.05,dark,campus.objects);
  }
  for(const id of ['scan','fit','call','table','shelf','kit','gate','print']) pedestal(...sites[id],id==='fit'?teal:oak);
  const module=new T.Group();module.position.set(10,1.18,-6);root.add(module);
  campus.box(0,0,0,.39,.255,.235,campus.ivory,module,.042);
  for(const a of [-1,1]){
    campus.box(.155*a,0,.003,.051,.267,.245,campus.steel,module,.021);
    campus.box(.13*a,0,-.116,.065,.132,.043,campus.brass,module,.01);
    campus.box(.13*a,0,.16,.024,.065,.105,campus.steel,module,.01);
    campus.box(13+.132*a,6,1.096,.076,.155,.029,campus.brass);
  }
  campus.box(0,0,.208,.28,.064,.03,campus.brass,module,.014);
  for(let i=0;i<9;i++)campus.box(-.09+i*.022,-.129,.009,.009,.014,.075,campus.black,module);
  campus.sign(10,5.759,.81,.45,'01    /    SYSTEMS','SCAN');
  campus.sign(13,5.759,.81,.45,'02    /    DOCK','SEAT');
  const stripe=box(10,6,1.31,.25,.07,.012,amber);
  for(const x of [12.79,13.21]) box(x,6,1.13,.052,.36,.15,ice);
  const radio=campus.box(31.3,9.3,1.23,.52,.32,.29,dark,root,.045);
  for(let i=0;i<9;i++)campus.box(31.1+i*.025,9.464,1.22,.013,.012,.16,campus.brass);
  campus.box(31.44,9.464,1.25,.134,.016,.085,campus.blue, campus.intact);
  campus.rod([31.51,9.25,1.35],[31.59,9.25,1.78],.009,campus.steel);
  campus.sign(31.3,9.54,.81,.45,'COMMS   /   01','RADIO',Math.PI);
  for(let i=0;i<6;i++) box(31.11+i*.039,9.132,1.23,.014,.015,.17,copper);
  const signal=box(31.45,9.13,1.25,.12,.02,.055,amber);
  const crystal=put(new T.OctahedronGeometry(.15),mat(0xc5caad,.42,.19),31.3,9.3,1.51);
  const cup=new T.Group(); root.add(cup);
  const glaze=mat(0xf1dfc2,.09,.26);
  put(new T.CylinderGeometry(.098,.079,.18,28,1,true),glaze,0,0,.09,cup);
  put(new T.CylinderGeometry(.094,.094,.008,28),dark,0,0,.162,cup);
  put(new T.TorusGeometry(.098,.008,6,32),teal,0,0,.18,cup).rotation.x=Math.PI/2;
  put(new T.TorusGeometry(.056,.013,8,24),glaze,.104,0,.09,cup);
  const before=root.children.length;
  const rotor=new T.Group(); root.add(rotor); rotor.position.set(32.5,1.4,-7);rotor.scale.set(1,.84,.84);
  const rim=mat(0x926b43,.6), blades=[];
  for(const x of [-.22,.22])ring(x,0,0,1.02,.054,rim,rotor);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const blade=box(0,-Math.sin(a),Math.cos(a),.51,.091,.32,oak,rotor);
    blade.rotation.x=a;
    blades.push(blade);
    if(i<6)for(const x of [-.22,.22])box(x,0,0,.055,.085,2,rim,rotor).rotation.x=a;
  }
  box(32.5,7.65,.12,.69,7.1,.2,dark);
  const stream=box(32.5,7.65,.24,.53,7,.04,water);
  const glints=Array.from({length:13},(_,i)=>box(32.32+(i%4)*.11,4.5,.266,.035,.16,.01,ice));
  const valve=ring(45.33,11,1.34,.27,.04,copper);
  const handle=box(45.33,11,1.34,.07,.55,.055,copper);
  for(let i=0;i<7;i++)box(31.95,4.63+i*.115,.43,.55,.042,.08,rim);
  const debris=Array.from({length:6},(_,i)=>box(31.95,4.73+i*.1,.5+.02*i,.35,.08,.07,oak));
  box(31.9,3.5,1.24,.49,.5,.31,pale);

  for(const obj of root.children.slice(before))plant.add(obj);
  // Keep the repair position visible even without the optional service pack.
  rotor.name='micro-hydro-rotor';
  const repairBlade=blades[2];repairBlade.name='fallback-paddle';
  const fallbackRack=new T.Group();plant.add(fallbackRack);
  const spareBlade=box(31.772,7,1.17,.084,.53,.285,mat(0xe4a058,.15),fallbackRack);
  spareBlade.name='fallback-spare';
  const clip=mat(0xe4ac48,.22);
  for(const a of [-1,1]){
    box(31.708,7+.192*a,1.11,.051,.041,.19,clip,fallbackRack);
    box(31.781,7+.192*a,1.03,.161,.041,.038,clip,fallbackRack);
  }
  const socket=box(-.266,-.84,.484,.049,.119,.133,clip,rotor);
  socket.name='fallback-socket';
  const galleryTick=gallery({S,scene:plant,root:plant,rotor,box,put,ring,mat,led,dark,copper,oak,water,rim,glints,blades,stream});
  for(const light of [...plant.children])if(light.isPointLight){
    light.position.x+=plant.position.x;root.add(light);
  }
  // A partial import must not leave the original wheel invisible.
  let service;
  if(new URLSearchParams(globalThis.location.search).get('wheel')!=='procedural'){
    const original=[...rotor.children],fixed=[...plant.children];
    try{
      service=wheelService(rotor,repairBlade,S);
      fallbackRack.visible=valve.visible=handle.visible=false;
    }catch(error){
      for(const child of [...rotor.children])if(!original.includes(child))rotor.remove(child);
      for(const child of [...plant.children])if(!fixed.includes(child))plant.remove(child);
      for(const child of original)child.visible=true;
      console.warn('Using procedural hydro wheel',error);
    }
  }
  const copyFrom=service?plant.getObjectByName('service-spare'):spareBlade;
  const printout=copyFrom.clone();
  printout.position.set(31.856,service?1.506:1.494,-3.5);
  printout.rotation.set(0,service?Math.PI/2:0,Math.PI/2,'ZYX');
  printout.name='fabricated-paddle';plant.add(printout);
  const marker=put(new T.OctahedronGeometry(.09),amber,0,0,0);
  const halo=ring(0,0,0,.16,.009,amber);
  campus.finish();
  const current=()=>G.state.hydro;
  let nextKnock=0;
  function groundSound(h){
    const dPod=Math.hypot(player.x+45,player.y-66.5);
    const dWater=Math.hypot(player.x-7,player.y+24.5);
    const dPanel=Math.hypot(player.x-14,player.y-9.5);
    audio.bed('podFan',.52*Math.max(0,1-dPod/9),.48);
    audio.bed('raceWater',(.08+(h.closed?.09:.44))*Math.max(0,1-dWater/22),.6);
    for(const id of ['hvac','machine','storm','carrier','buzz','print','rotor','descent'])audio.bed(id,0,.4);
    if(dPanel<6&&h.evening.elapsed>=nextKnock){
      audio.play('panelKnock');nextKnock=h.evening.elapsed+3.1;
    }else if(dPanel>=6)nextKnock=0;
  }
  function location(id){
    const h=current();
    if((id==='table'||id==='shelf') && h.step==='shelter') return h.carrying||id===h.mug;
    if(id==='gate' && h.step==='shelter')return true;
    if(id==='kit'&&h.evening&&h.step!=='kit')return h.evening.fieldWh<149.99;
    if(id===h.mug&&G.state.era===2280&&!h.found)return true;
    if(id==='caseSeal'&&h.step==='shelter')return !h.sealed;
    const goal=objective(h);return goal[0]===id&&!!goal[2];
  }
  const names={guide:'Meet the reception guide',scan:'Scan module',lift:'Lift module',fit:'Seat module',call:'Answer the call',shelter:'Enter shelter',kit:'Take field scanner',crystal:'Scan silica crystal',recover:'Read the old plan',inspect:'Inspect wheel',isolate:'Shut diversion',drain:'Clear grate',print:'Fabricate blade',fitBlade:'Fit paddle',spare:'Fit service spare',flow:'Open diversion',lamp:'Connect local light'};
  function label(id){
    const h=current();
    if(id==='kit'&&h.step!=='kit')return 'Top up from capsule reserve';
    if(id==='shelf'||id==='table')return G.state.era===2280?'Inspect the cup':h.carrying?'Leave on '+id:'Pick up cup';
    if(id==='gate'&&h.step==='shelter')return h.closed?'Open diversion':'Close diversion';
    if(id==='caseSeal'&&h.step==='shelter')return 'Seal case 03';
    return names[h.step]||objective(h)[2];
  }
  function use(id){
    const s=G.state,h=current(),old=h.step;
    if(h.evening&&id==='kit'&&old!=='kit'){
      const e=h.evening;
      const charge=Math.min(150-e.fieldWh,Math.max(0,e.stationWh-50));
      e.fieldWh+=charge;e.stationWh-=charge;G.save();
      ui.say('CAPSULE',charge?'Field battery topped up. Reserve isolated.':'Reserve protected. Use the wrist map for the road.');
      return;
    }
    if(s.era===2280&&id===h.mug){
      h.found=true;
      ui.say('FIELD LOG',id==='table'?'A ring of dust. A clean circle where the cup stood.':'Salt in the handle. Someone left it facing the sea.');
      audio.music?.cue('reunion'); G.save();return;
    }
    const line=perform(h,id);
    if(!line)return;
    audio.play(old==='scan'||old==='crystal'?'tick':'clunk');
    ui.clearLines();
    if(old==='shelter'&&id==='shelter'){
      s.cleared.gate=true;s.era=2280;s.branch='NONE';
      if(h.viaShip){
        s.returnRoute=h;s.hydro=null;s.message=true;s.looked=true;
        G.audio.bed('storm',0,1.4);
        begin(s);G.story.introShip();G.save();
        ui.say('2280   /   ORBIT','Emergency wake. Hold Use to release the lid.');
        return;
      }
      s.ship.done=true;s.isolated=true;s.arrived=true;s.known=['atrium','terrace'];
      begin(s,LAND_AT);ui.fade(1,0);requestAnimationFrame(()=>ui.fade(0,3));
      ui.say('2280','Two hundred and twenty years later. Only the capsule has power.  '+torchHint(G.device()));
    }else{
      ui.say(old==='call'?'RADIO':s.era===2060?'GUIDE':'FIELD LOG',old==='flow'?'Flow restored. Checking the generator…':line);
      if(old==='done'&&id==='cabinet')audio.music?.cue('reunion');
      if(old==='fit')G.mood(null,'dusk',6);
      if(old==='call'){G.mood(null,'storm',10);audio.music?.cue('signal')}
      if(id==='table'||id==='shelf')audio.music?.cue('photo');
      if(old==='lamp'){s.atriumLit=true;audio.play('wristUp')}
    }
    G.save();G.wayT=9;
  }
  const items=Object.entries(sites).map(([id,p])=>({id:'hydro-'+id,p:plan(...p),r:id==='wheel'?1:.58,reach:3.1,
    when:()=>location(id),label:()=>label(id),act:()=>use(id),
    hold:()=>['scan','crystal','print','drain','lamp'].includes(current().step)?.68:0}));
  function way(){
    const h=current(),[target,,action]=objective(h);
    if(!action)return null;
    const q=navTarget(player,sites[target]);
    return {p:plan(...q),t:q[3]||names[h.step]||action};
  }
  function tick(dt,time){
    const h=current(),future=G.state.era===2280;
    const [id,text,action]=objective(h);campus.tick(G.state,time,player);
    const u=30.5-player.y,v=14-player.x;
    plant.visible=!(u>1&&u<42.6&&v>.15&&v<13.75&&player.z<4.2);
    if(!G.state.known.includes('hydro')&&zoneFor(player)==='hydro')G.state.known.push('hydro');
    if(h.evening)groundSound(h);
    ui.objective(h.evening&&h.step==='kit'?text+'  ·  '+torchHint(G.device()):text,[]);
    ice.color.setHex(future?0x242b2c:0x88ecff);
    const point=sites[id];
    marker.position.set(point[0],point[2]+.58+Math.sin(time*2)*.045,-point[1]);
    marker.rotation.y=time;halo.position.copy(marker.position);halo.lookAt(G.camera.position);
    marker.visible=halo.visible=G.wayT>0&&!!action&&Math.hypot(player.x-plan(...point)[0],player.y-plan(...point)[1])<12;
    cup.visible=!h.carrying;
    const [mx,my,mz]=sites[h.mug];cup.position.set(mx,mz-.083,-my);
    glaze.color.set(future?(h.mug==='shelf'?0x777362:0xbdb6a0):0xffe6c1);
    module.visible=h.step!=='fit';stripe.visible=!future&&module.visible;
    module.position.x=stripe.position.x=['guide','scan','lift'].includes(h.step)?10:13;
    crystal.visible=h.step==='crystal'||h.step==='recover';
    crystal.rotation.y=time;
    signal.visible=!future&&h.step==='call'&&Math.sin(time*5)>0;
    const repaired=['flow','lamp','done'].includes(h.step);
    const broken=future&&!h.protected&&!repaired;
    rim.color.set(broken?0x843d1e:0x9d804b);if(service)service(h,future);
    else{
      repairBlade.visible=!future||repaired;
      spareBlade.visible=!future||(h.protected&&!repaired);socket.visible=future&&!repaired;
      if(future&&!repaired)rotor.rotation.x=-Math.PI/6;
    }
    printout.visible=future&&!h.protected&&h.step==='fitBlade';
    debris.forEach(m=>m.visible=broken&&!['print','fitBlade'].includes(h.step));
    handle.rotation.x=h.closed?Math.PI/2:0;
    stream.visible=!h.closed;
    glints.forEach((m,i)=>{m.visible=!h.closed;m.position.z=-11+(time*1.5+i*.53)%6.8});
    if(future&&h.step==='flow')rotor.rotation.x=-Math.PI/6;
    if(!h.closed&&(!future||repaired))rotor.rotation.x+=dt*.67;
    if(galleryTick(h,future,time,dt)&&h.step==='lamp'){
      audio.play('tick');ui.say('FIELD LOG','Five watts steady. Enough for one light at the Atrium desk.');
    }
    if(future)W.circuits.lamp.target=h.step==='done'?1:0;
    if(future&&zoneFor(player)==='atrium'&&!['kit','done'].includes(h.step))audio.music?.cue('garden');
  }
  return {root,items,way,tick,approach(active){
      campus.shell.visible=!active;
      if(active){
        plant.visible=true;
        root.visible=true;
        campus.tick({...G.state,hydro:G.state.returnRoute},0,player);
      }
    },collision:campus.collision,zone:()=>zoneFor(player),
    map(){const h=current();drawPlan(player,G.state,sites[objective(h)[0]],objective(h)[1])},hint(){G.wayT=16;ui.toast(objective(current())[1])}};
}
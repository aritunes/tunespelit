// Re-use the original exhibit mesh. The pelvis, legs and feet retain the authored
// seated pose. Upper parts rotate around the same centres used by pose().
import * as T from 'three';
import {parts,POSES} from './models.js';

export function wakeExhibit(room,original){
  const node=(parent,name,x,y,z)=>{
    const g=new T.Group();parent.add(g);g.name=name;g.position.set(x,y,z);
    g.rotation.order='YXZ';return g;
  };
  const root=node(room,'Surveyor',...original.position.toArray());
  root.quaternion.copy(original.quaternion);
  const waist=node(root,'Spine',0,1.06,-.01);
  const head=node(waist,'Neck',0,.41,0);
  const right=node(waist,'Shoulder',-.178,.332,.006);
  const elbow=node(right,'Elbow',-.079,-.242,0);
  const left=node(waist,'OtherArm',.178,.332,.006);
  const fore=node(left,'OtherElbow',.079,-.242,0);
  const joints=[
    [root,[0,0,0]],[waist,[0,1.06,-.01]],[head,[0,1.47,-.01]],
    [right,[-.178,1.392,-.004]],[elbow,[-.257,1.15,-.004]],
    [left,[.178,1.392,-.004]],[fore,[.257,1.15,-.004]]
  ];
  const section=(x,y)=>{
    const a=Math.abs(x);
    if(y>1.488 && a<.12)return 2;
    if(y<1.46 && (a>.205 || (a>.186 && y>1.2)) && y>.64)return (x>0?5:3)+(y>1.15?0:1);
    return y>1.09?1:0;
  };
  let lensDepth=0;
  for(const [j,[kind,raw]] of parts('robot').entries()){
    const source=original.children[j];
    const bins=joints.map(()=>[]),p=raw.attributes.position,I=raw.index.array;
    for(let i=0;i<I.length;i+=3){
      const a=I[i],b=I[i+1],c=I[i+2];
      const joint=section((p.getX(a)+p.getX(b)+p.getX(c))/3,(p.getY(a)+p.getY(b)+p.getY(c))/3);
      bins[joint].push(a,b,c);
      if(kind==='visor' && joint===2)lensDepth=Math.max(lensDepth,p.getZ(a),p.getZ(b),p.getZ(c));
    }
    for(const [idx,indices] of bins.entries()){
      if(!indices.length)continue;
      const [parent,offset]=joints[idx],ge=new T.BufferGeometry();
      const mesh=idx===0?source.geometry:raw;
      const table=new Map(),vertices=[];
      ge.setIndex(indices.map(n=>{
        if(!table.has(n)){table.set(n,vertices.length);vertices.push(n)}
        return table.get(n);
      }));
      for(const key of ['position','normal','color']){
        const attr=mesh.attributes[key],arr=new Float32Array(vertices.length*3);
        vertices.forEach((v,i)=>arr.set(attr.array.subarray(v*3,v*3+3),3*i));
        ge.setAttribute(key,new T.BufferAttribute(arr,3));
      }
      ge.translate(-offset[0],-offset[1],-offset[2]);
      const part=new T.Mesh(ge,source.material);
      part.name='Unit_'+kind+'_'+idx;part.castShadow=part.receiveShadow=true;
      part.layers.enable(1);parent.add(part);
    }
  }
  const lens=new T.MeshBasicMaterial({color:0x101416});lens.name='WakeLight';
  const housing=new T.MeshStandardMaterial({color:0x192225,metalness:.6,roughness:.29});housing.name='Optics';
  function panel(group,m,x,y,z,w,h,d){
    const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);
    o.position.set(x,y,z);group.add(o);
  }
  panel(head,housing,0,.131,lensDepth+.007,.108,.029,.012);
  for(const x of [-.023,.023])panel(head,lens,x,.131,lensDepth+.014,.032,.008,.003);
  panel(waist,housing,0,.244,.117,.103,.057,.032);
  panel(waist,lens,0,.245,.135,.071,.011,.003);
  const sit=POSES.sit;
  left.rotation.set(...sit.shoulderL);fore.rotation.set(...sit.elbowL);
  const ease=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
  let hold=0,wake=-1;
  function update(dt,player,beam,power){
    const x=19.12-player.x,y=8.35-player.y,z=.86-player.eye;
    const dist=Math.hypot(x,y,z);
    const dot=((x*Math.cos(player.yaw)+y*Math.sin(player.yaw))*Math.cos(player.pitch)+z*Math.sin(player.pitch))/Math.max(.001,dist);
    const lit=beam>.45 && dot>.973 && dist<10 && player.x<19.35;
    hold=lit?Math.min(.4,hold+dt):Math.max(0,hold-dt*2);
    if(wake<0 && (hold>.17||power))wake=0;
    if(wake>=0)wake+=dt;
    if(wake>5.3 && !lit && !power)wake=-1;
    const lift=power?ease(0,.82,wake):ease(.08,.75,wake)*(1-ease(3.75,5.25,wake));
    const point=ease(.85,1.78,wake)*(1-ease(2.94,4.14,wake));
    const look=T.MathUtils.clamp(Math.atan2(y,Math.max(.01,x))+.15,-.86,.86);
    const reach=point*(1-.5*ease(3,4,wake));
    const recoil=Math.sin(Math.max(0,wake)*9)*Math.exp(-Math.max(0,wake)*2.1)*lift;
    waist.rotation.set(-.13+.16*lift,.1-.29*point,.05-.085*reach);
    head.rotation.set(.62-(.68+Math.min(.24,.83/dist))*lift+.17*point-.16*recoil,.25+(look-.25)*lift-(look+.57)*point,.12-.15*lift);
    right.rotation.set(-.25-1.11*reach,-.22*reach,-.16-.18*reach);
    elbow.rotation.set(-.62-.32*lift+.71*reach,0,.2-.15*reach);
    left.rotation.x=.1-.17*lift;
    fore.rotation.x=-.30-.36*lift;
    const light=lift*(.93+.07*Math.sin(wake*4.8));
    lens.color.setRGB(.006+light*(power?.24:3.9),.012+light*(power?2.45:1.55),.012+light*(power?2.08:.18));
  }
  return {update,reset(on){
    original.visible=!on;hold=0;wake=-1;
    update(0,{x:0,y:0,yaw:0,pitch:0,eye:1.7},0,false);
  }};
}

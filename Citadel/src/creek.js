import * as T from 'three';
import {darkening} from './evening.js';
import {image} from './textures.js';

// The exterior watercourse is independent of the diversion. This stretch is
// seen through the east glazing between the intake and the screen of rock.
export function creek({root,put,box,rod,objects,future,steel,glass,rock,rand,tex,S}){
 const water=tex('floor',0x719498,.36,.19);
 const damp=tex('rock',0xc5b99d,.09,.75);
 const bank=tex('forest',0xae936f,.06,.85);
 const bark=tex('bark',0xecc693,.09,.93);
 const needles=new T.MeshStandardMaterial({map:image('leaf_c',true),alphaTest:.47,side:T.DoubleSide,roughness:.82,color:0xdfdbb1});
 const cover=needles.clone();cover.color.setHex(0xa6c598);
 const light={value:0},daylight={value:1},t={value:0};
 // Dappled sky bounce under the trees. The creek sits behind the granite screen.
 for(const m of [damp,bank,bark,needles,cover,water]){
   m.customProgramCacheKey=()=>m===water?'creek-water-v1':'creek-daylight-v1';
   m.onBeforeCompile=shader=>{
     shader.uniforms.daylight=daylight;shader.uniforms.season=light;shader.uniforms.grainMap={value:S.noise};shader.uniforms.flowT=t;
     shader.vertexShader='varying vec3 landscape;\n'+shader.vertexShader.replace('#include <project_vertex>',`
       #include <project_vertex>
       landscape=(modelMatrix*vec4(transformed,1.)).xyz;
     `);
     shader.fragmentShader='varying vec3 landscape; uniform sampler2D grainMap;uniform float season,flowT,daylight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
       vec2 beamUV=landscape.xz*.08+vec2(.073,.021)*landscape.y;
       float spots=texture2D(grainMap,beamUV).r*.68+texture2D(grainMap,beamUV*1.76).g*.32;
       float morning=smoothstep(.35,.64,spots);
       vec3 sky=daylight*mix(vec3(1.,.79,.52),vec3(.35,.61,.8),season);
       outgoingLight+=diffuseColor.rgb*sky*(.55+morning*2.7)*(.68+smoothstep(.0,4.,landscape.y));
       ${m===water?`
       vec2 uv=landscape.xz*vec2(.121,.168)-vec2(.079,.016)*flowT;
       float ripple=texture2D(grainMap,uv).g;
       float glint=texture2D(grainMap,uv*vec2(.89,3.8)+vec2(0.,flowT*.075)).b;
       outgoingLight+=sky*(.1+.73*smoothstep(.54,.76,ripple+glint*.21));
       `:''}
       #include <opaque_fragment>`);
   };
 }
 function spray(x,y,z,angle,w,h,m,kind){
   const geo=new T.PlaneGeometry(w,h,3,2),uv=geo.attributes.uv,p=geo.attributes.position;
   const [u,v]=kind===0?[.75,.75]:kind===1?[.5,.75]:[0,.75];
   for(let i=0;i<uv.count;i++){
     p.setZ(i,Math.sin(uv.getX(i)*3.14)*w*.15);
     uv.setXY(i,u+.25*uv.getX(i),v+.25*(1-uv.getY(i)));
   }
   const leaf=put(geo,m,x,y,z);leaf.rotation.order='YXZ';leaf.rotation.set(.15+rand()*.83,angle,rand()*.42-.21);
 }
 for(let i=0;i<48;i++){
   const x=69+rand()*5.31,y=rand()*24-5.8,h=6+rand()*11;
   const foot=y>4?1.86+.024*y:0;
   rod([x,y,foot-1],[x-.35,y+.56,h+foot],.071+rand()*.145,bark);
   for(let k=0;k<8;k++){
     const a=2.4*k,r=(.78-k*.068)*2.12;
     const end=[x+Math.cos(a)*r,y+Math.sin(a)*r,foot+h*(.38+.079*k)];
     rod([x,y,end[2]-.51],end,.042,bark,objects,5);
     spray(...end,a,2.4*r,1.63*r,k%2?needles:cover,i%3);
   }
 }
 // The low bank leaves a sightline to the water surface instead of a wall of stone.
 for(let i=0;i<85;i++){
   const side=i%2?1:-1,y=rand()*11.36-3.1,x=66+Math.max(0,y-4)*.26+side*(1.9+rand()*1.04);
   const z=1.86+(y-4)*.142,r=.13+rand()*.56;
   const stone=put(new T.DodecahedronGeometry(r,1),damp,x,y,z-.11);
   stone.scale.set(1.48,.5+rand()*.48,1);stone.rotation.y=rand()*6;
   if(i%3===0)for(let k=0;k<3;k++)spray(x,y,z+.25+k*.23,k*2.38+rand(),1.1,.92,cover,1);
 }
 for(let j=0;j<20;j++){
   const y=-1+j*.504,x=66+Math.max(0,y-4)*.26,z=1.9+(y-4)*.142;
   const a=put(new T.PlaneGeometry(4.5,.72),water,x,y,z+.007);
   a.rotation.x=-Math.PI*.5+.142;
   box(x+3.67,y,z-.74,4.23,.81,1.26,bank).rotation.x=.142;
   box(x-3.39,y,z-.72,3.15,.84,1.17,bank).rotation.x=.142;
 }
 // Stone retaining wall turns the stream around the upstream walkway.
 for(let i=0;i<11;i++){
   const x=61.6+.82*i,h=2.57+i*.025;
   box(x,9.224,h/2-.16,.816,.39,h+.32,damp);
   box(x,9.22,h+.05,.814,.48,.105,bank);
   if(i%2)spray(x,9.39,h-.11,Math.PI,.88,1.35,cover,1);
 }
 for(let i=0;i<8;i++){
   const v=9.6+i*.63;
   const block=box(69.43,v,1.431,.88,.622,3.48,bank);
   const uv=block.geometry.attributes.uv;
   for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)+i*.376,uv.getY(j)+Math.sin(i)*.78);
   if(i%2===0)spray(68.969,v,2.822,Math.PI*.5,.92,1.38,cover,1);
 }
 box(69.4,11.75,3.24,.96,5.21,.17,bank);
 for(const v of [9.58,10.36,11.66,13.07,13.8]){
   box(68.898,v,1.61,.086,.093,3.08,steel);
   for(const z of [.55,1.55,2.77])box(68.84,v,z,.045,.086,.104,steel);
 }
 for(let i=0;i<14;i++){
   const v=9.68+i*.301;
   spray(68.75,v,2.31+.64*Math.cos(i*1.83),Math.PI*.52,.42,.79,cover,1);
 }
 // Threshold, transoms, dark glazing beads and a rain gutter.
 for(const z of [.23,2.76,4.48]){
   box(58.918,5.48,z,.131,10.94,.09,steel);
   box(58.86,5.48,z+.042,.113,10.97,.021,damp);
 }
 for(let y=.02;y<=10.07;y+=2)box(58.868,y,2.33,.092,.032,4.52,steel);
 for(let i=0;i<42;i++){
   const y=.3+rand()*9.56,u=59.35+.68*rand();
   const stone=put(new T.DodecahedronGeometry(.2+rand()*.35,0),damp,u,y,.14);
   stone.scale.set(.86,.74,1.16);
   if(i%2)spray(u,y,.49,rand()*3,1.22,1.35,cover,1);
 }
 // Sediment remains after isolation. Traces follow the gallery threshold and
 // main spine, stopping at the landward edge of the Atrium.
 const sediment=new T.Group();root.add(sediment);
 const sand=tex('gravel',0x67503c,.04,.89);
 const grit=tex('rock',0x514333,.01,.98);
 const footprints=[[53.6,6],[52.65,8.52],[49.1,10.2],[47.1,13.63],[46.9,15.28],[43,15.87],[36,16.3],[28,15.72],[28.33,13.12],[29,11.3]];
 for(let j=1;j<footprints.length;j++){
   const [x,y]=footprints[j-1],[u,v]=footprints[j];
   for(let k=0;k<25;k++){
     const f=k/25,r=.09+rand()*.25;
     const mx=x+(u-x)*f+rand()*.67-.32,my=y+(v-y)*f+rand()*.73-.36;
     const g=put(new T.DodecahedronGeometry(r,0),k%3?sand:grit,mx,my,.009,sediment);
     g.rotation.y=rand()*6;g.scale.set(k%4?1.1:.4,.021,.24+rand()*.45);
   }
 }
 return {sediment,update(s,time){daylight.value=s.era===2280?.84-.81*darkening(s.hydro.evening):1;light.value=s.era===2280?1:0;t.value=time;sediment.visible=s.era===2280&&!s.hydro.protected}};
}
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {darkening} from './evening.js';
import {image} from './textures.js';

export function galleryEnvironment({S,root,structure,fixed,vines,put,tex,steel,gold,glass,basin,spill,slab,water}) {
 let seed=762;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const creek=image('creek',true,T.ClampToEdgeWrapping);
 S.galleryCreek=creek;
 const age={value:0}, time={value:0};
 const sunset={value:1};
 const common={uSunset:sunset,uAge:age,uTime:time,uWater:{value:S.sea},uSky:{value:creek},uNoise:{value:S.noise}};
 const vertexShader='varying vec2 q; void main(){q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
 function shader(body,transparent=false){
 return new T.ShaderMaterial({uniforms:common,vertexShader,transparent,depthWrite:!transparent,side:T.DoubleSide,
 fragmentShader:`varying vec2 q; uniform float uTime,uAge,uDamp,uSunset;uniform sampler2D uSky,uWater,uNoise;
 vec3 tint(vec3 c){
   float y=dot(c,vec3(.28,.61,.11));
   return mix(c*vec3(1.14,1.06,.94),mix(c,vec3(y),.76)*vec3(.31,.43,.49)+vec3(.008,.015,.022),uAge);
 }
 void main(){
 ${body}
 gl_FragColor.rgb*=uSunset;
 #include <colorspace_fragment>
 }`});
 }
 const panorama=shader(`
 vec2 p=q;
 float ripple=texture2D(uWater,q*vec2(4.,1.5)+vec2(.02*uTime,0.)).r-.5;
 p.x+=.005*ripple*(1.-smoothstep(.15,.32,q.y));
 vec3 c=tint(texture2D(uSky,p).rgb);
 gl_FragColor=vec4(c*.91+.018+vec3(.055,.058,.053)*pow(q.y,3.),1.);`);
 const outside=put(new T.PlaneGeometry(12.9,4.6),panorama,34.06,5.48,2.25,root);
 outside.rotation.y=-Math.PI/2;outside.castShadow=false;outside.material.side=T.FrontSide;
 const granite=tex('rock',0xc2b7a3,.08,.54);
 const weathered=tex('worn',0xbab4a1,.12,.43);
 const bronze=tex('metal',0xc39965,.6,.36);
 const moss=tex('moss',0x819451,.02,.92);
 const smooth=tex('gravel',0x8c8170,.03,.87);
 granite.normalMap=S.rock.normal;granite.normalScale.set(.66,.66);
 const strip=new T.MeshBasicMaterial({color:0xffe6ad});
 const block=(x,y,z,w,d,h,m,r=0,parent=structure)=>{
   const g=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d);
   const p=g.attributes.position,uv=g.attributes.uv;
   for(let i=0;i<p.count;i++)uv.setXY(i,(p.getZ(i)+y+p.getX(i)*.78)*.78,(p.getY(i)+z+p.getX(i)*.48)*.78);
   return put(g,m,x,y,z,parent);
 };
 // Narrow metal reveals hold the view into the ravine.
 for(let i=0;i<=7;i++){
   const y=.42+i*1.35;
   block(33.64,y,2.26,.105,.055,4.52,steel);
   block(33.58,y,2.26,.015,.013,4.52,bronze);
 }
 for(const z of [.58,2.97,4.12])block(33.64,5.1,z,.09,9.54,.06,steel);
 block(33.57,5.1,2.24,.024,9.51,3.8,glass);
 block(33.56,5.1,.29,.43,9.55,.59,granite,.026);
 for(let i=0;i<8;i++){
   const y=4.48+i*.732;
   block(31.737,y,.237,.245,.726,.469,granite,.015);
   block(31.738,y,.488,.283,.728,.046,weathered,.008);
   block(31.74,y,.45,.264,.73,.01,bronze);
 }
 block(32.62,7,.193,1.58,5.6,.038,smooth);
 for(let i=0;i<4;i++){
   block(31.809,8.05+.394*i,.469,.082,.388,.79,granite,.012);
 }
 block(32.33,8.64,.844,1.13,1.64,.071,weathered,.012);
 for(let i=0;i<5;i++){
   block(32.05,9.92,.454+i*.887,.84,1.02,.881,granite,.022);
   block(31.61,9.94,.454+i*.887,.024,.91,.86,weathered,.008);
 }
 block(31.57,9.54,2.21,.06,.044,4.4,bronze);
 // A continuous stone return behind the printer.
 for(let i=0;i<5;i++){
   block(32.51,3.04,.45+i*.89,.41,1.28,.884,granite,.014);
   block(32.28,2.492,.45+i*.89,.082,.093,.88,weathered);
 }
 block(32.25,3.59,2.2,.073,.031,4.4,bronze);
 for(let i=0;i<9;i++)block(32.265,2.75+i*.068,2.31,.07,.032,2.94,steel);
 // Etched section plate, fixed to the granite return.
 const card=document.createElement('canvas');card.width=640;card.height=840;
 const pen=card.getContext('2d');
 pen.fillStyle='#c6b997';pen.fillRect(0,0,640,840);
 pen.fillStyle=pen.strokeStyle='#302c25';pen.lineWidth=3;
 pen.strokeRect(16,16,608,808);
 pen.font='600 25px Segoe UI';pen.fillText('HOPE      /      WATER SYSTEMS',47,77);
 pen.font='600 65px Segoe UI';pen.fillText('Micro Hydro',42,163);
 pen.fillRect(45,191,550,4);pen.font='26px Segoe UI';
 pen.fillText('01    Intake      02    Rotor      03    Return',45,248);
 for(const r of [20,32,151,167]){
   pen.beginPath();pen.arc(320,480,r,0,6.284);pen.stroke();
 }
 for(let i=0;i<12;i++){
   let a=i*Math.PI/6;pen.beginPath();pen.moveTo(320+32*Math.cos(a),480+32*Math.sin(a));
   pen.lineTo(320+150*Math.cos(a),480+150*Math.sin(a));pen.stroke();
 }
 pen.strokeRect(62,669,512,17);pen.strokeRect(88,276,360,17);
 pen.font='600 29px Segoe UI';pen.fillText('\u00d8 1.80 m     /     SERVICE SECTION',45,767);
 const placard=new T.CanvasTexture(card);placard.colorSpace=T.SRGBColorSpace;placard.anisotropy=4;
 const plate=new T.MeshStandardMaterial({map:placard,roughness:.7,metalness:.09});
 block(32.03,9.386,2.345,.666,.045,.874,bronze,.013);
 const paper=put(new T.PlaneGeometry(.628,.833),plate,32.03,9.357,2.345,root);
 paper.material.side=T.DoubleSide;
 placard.wrapS=T.RepeatWrapping;placard.repeat.x=-1;placard.offset.x=1;
 // Fluted soffit and recessed light.
 for(let i=0;i<14;i++)block(30.1+i*.25,6.17,4.14,.20,8.9,.13,weathered);
 block(31.04,6.91,3.99,.052,6.32,.031,strip);
 for(const y of [4.25,5.6,7.05,8.5,9.85]){
   block(31.48,y,.145,.105,.105,.22,bronze,.008);
   block(31.48,y,1.04,.073,.079,.065,bronze,.008);
 }
 // Split outcrop and wet joints below the glazing.
 for(let i=0;i<61;i++){
   let y=4.18+rnd()*5.6, r=.033+rnd()*.104;
   const o=put(new T.DodecahedronGeometry(r,0),i%4?granite:moss,33.18+rnd()*.21,y,.25+rnd()*.12,fixed);
   o.scale.set(1.35,.8,1.6);o.rotation.set(rnd(),rnd(),rnd());
 }
 for(let i=0;i<39;i++){
   const y=8.85+rnd()*1.25,z=rnd()*4.1;
   let o=put(new T.DodecahedronGeometry(.32+rnd()*.35,1),granite,33.26+rnd()*.19,y,z,structure);
   o.scale.set(.74,1.15,.88);o.rotation.set(rnd(),rnd(),rnd());
 }
 // A single double-sided leaf mesh per growth stage, including the fern pinnae.
 function growth(old){
   const p=[],col=[];
   const leaf=(a,b,w,shade)=>{
     const tip=b.clone().sub(a),cross=new T.Vector3(-.44,tip.z,-tip.y).normalize().multiplyScalar(w);
     const mid=a.clone().lerp(b,.43),l=mid.clone().sub(cross),r=mid.clone().add(cross);
     mid.x-=w*.47;
     const c=new T.Color(shade).multiplyScalar(.64+.72*rnd());
     for(const v of [a,l,mid,mid,l,b,a,mid,r,mid,b,r]){
       p.push(v.x,v.y,v.z);let k=v===mid?1.26:v===a?.53:1;
       col.push(c.r*k,c.g*k,c.b*k);
     }
   };
   const V=(x,y,z)=>new T.Vector3(x,z,-y);
   for(let i=0;i<(old?37:16);i++){
     const y=old?4.25+5.45*rnd():4+rnd()*5.76;
     const x=old&&i%3===0?31.76:33.27;
     const start=V(x,y,x<32?.494:.51);
     for(let j=0;j<6;j++){
       const angle=rnd()*6.28, length=(old?.20:.12)+rnd()*.32;
       const d=V(Math.cos(angle)*length*.6,Math.sin(angle)*length*.8,length*.92);
       let a=start;
       for(let s=1;s<=8;s++){
         let f=s/8,b=start.clone().addScaledVector(d,f);b.y-=length*.58*f*f;
         for(const side of [-1,1]){
           let end=b.clone().addScaledVector(d,.13);
           end.z+=side*length*.17*(1-f*.83);
           end.x+=side*length*.06;
           leaf(a,end,.009+length*.017,old?0x536b32:0x879a3c);
         }
         a=b;
       }
     }
   }
   if(old)for(let k=0;k<57;k++){
     const y=4.13+5.63*rnd(),x=k%4?33.45:32.95;
     let prev=V(x,y,4.14),n=13+Math.floor(35*rnd());
     for(let i=0;i<n;i++){
       let a=V(x+.045*Math.cos(i*.72),y+.08*Math.sin(i*.27+k),4.14-i*.075);
       leaf(prev,a,.012,0x645337);
       const b=a.clone();b.z+=(i%2?1:-1)*(.055+rnd()*.104);b.y-=.107*rnd();b.x-=.081*rnd();
       const w=.024+.023*rnd(), shade=i%3?0x49602f:0x80873e;
       leaf(a,b,w,shade);
       for(const side of [-1,1]){
         let v=a.clone().lerp(b,.62);v.y+=side*w*.92;
         leaf(a,v,w*.65,shade);
       }
       prev=a;
     }
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
   const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x050901});
   const o=put(g,m,0,0,0,root);o.castShadow=false;return o;
 }
 // Damp margins sit on the stone and run down the joints.
 const traces=vines;
 for(let i=0;i<90;i++){
   const y=4.23+rnd()*5.57;
   const o=put(new T.DodecahedronGeometry(.053+rnd()*.057,0),moss,31.72+rnd()*.09,y,.505,traces);
   o.scale.set(.79,.14+rnd()*.29,1.44);
 }
 for(let i=0;i<33;i++){
   const y=4.22+.732*Math.floor(rnd()*8)+rnd()*.066;
   block(31.612,y,.43-rnd()*.081,.013,.008+rnd()*.021,.084+rnd()*.211,moss,0,traces);
 }
 const living=growth(false),wild=growth(true);
 const current=shader(`
 vec2 u=q*vec2(.86,3.2);
 vec2 n=texture2D(uWater,u+vec2(.01,-.19)*uTime).rg-.5;
 n+=texture2D(uWater,u*1.83+vec2(-.07,.23)*uTime).gr-.5;
 vec3 reflected=tint(texture2D(uSky,vec2(.18+.64*q.y,.32+.51*q.x)+.28*n).rgb);
 float wave=pow(max(0.,.57+n.x*.88+n.y*.55),7.);
 float d=distance((q-vec2(.42,.384))*vec2(1.,3.55),vec2(0.));
 float foam=(1.-smoothstep(.01,.34,d+.17*n.x))*smoothstep(.31,.67,texture2D(uNoise,u*2.+n).g);
 vec3 c=mix(vec3(.015,.052,.059),reflected,.16+.15*q.x)+vec3(.67,.84,.86)*(.105*min(3.,wave)+.49*foam);
 gl_FragColor=vec4(c*(.67+.33*sin(q.x*3.14)),1.);`);
 basin.geometry=new T.PlaneGeometry(1.58,5.65,1,1);basin.rotation.x=-Math.PI/2;basin.material=current;basin.castShadow=false;
 const fall=shader(`
 vec2 a=vec2(q.x*3.,q.y*.5+uTime*1.62);
 float k=texture2D(uNoise,a).b;
 float m=texture2D(uWater,a*vec2(1.,.28)).r;
 float light=smoothstep(.22,.74,.51*k+.6*m);
 gl_FragColor=vec4(mix(vec3(.042,.083,.086),vec3(.61,.72,.74),light),.09+.37*light);
 `,true);
 spill.material=fall;spill.castShadow=false;
 const fill=new T.PointLight(0xffe7b9,8,7);fill.position.set(32.93,2.75,-5.75);root.add(fill);
 // The same creek texture supplies broken glints in shallow seepage.
 const damp={value:0};common.uDamp=damp;
 const film=shader(`
   vec2 v=q*vec2(2.,3.);
   float n=texture2D(uNoise,v*.31).g*.72+texture2D(uNoise,v*1.35).b*.28;
   float wet=smoothstep(.42,.55,n+.28*q.x-.19);
   float edge=smoothstep(.0,.18,q.x)*(1.-smoothstep(.93,1.,q.x))*smoothstep(.0,.12,q.y)*(1.-smoothstep(.85,1.,q.y));
   vec2 wobble=(texture2D(uWater,v).rg-.5)*.045;
   vec3 col=tint(texture2D(uSky,vec2(q.y,.94-q.x*.75)+wobble).rgb);
   gl_FragColor=vec4(.008+.54*col,edge*(.16+.63*wet)*uDamp);
 `,true);
 const patch=put(new T.PlaneGeometry(3.2,6.4),film,30.01,7,.009,root);
 patch.rotation.x=-Math.PI/2;patch.castShadow=false;
 return (h,future,t)=>{
   sunset.value=future?.86-.806*darkening(h.evening):1;
   patch.visible=future;damp.value=h.protected?.19:.97;
   age.value=+future;time.value=t;living.visible=!future;wild.visible=traces.visible=future;
   fill.color.setHex(future?0xa9d2ed:0xffe6ba);fill.intensity=future?0:9;
   plate.color.setHex(future?0x948b77:0xfff7eb);
   strip.color.setHex(future?0x101212:0xffe6ad);
   granite.color.setHex(future?0x949c92:0xc2b7a3);
   slab.color.setHex(future?0x777e76:0xbdb7a7);
   glass.opacity=future?.13:.058;
 };
}

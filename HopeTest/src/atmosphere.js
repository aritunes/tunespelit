import * as T from 'three';
import { makeDrift } from './drift.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

// The Atrium has a wall of broken glazing facing east. Integrate along the
// view ray only up to the nearest opaque surface, in scene-linear light.
export function makeAtmosphere(scene, shared, sun, camera, opts, W) {
  const max = opts.quality === 'max';
  const mist=makeDrift();
  const uniforms = {
    uDraft:{value:mist.map}, uBeamDepth:{value:null}, uBeamMatrix:{value:new T.Matrix4()},
    tDiffuse: {value:null}, uDepth:{value:null}, uNear:{value:camera.near}, uNoise:shared.uNoise,
    uEye:{value:camera.position}, uCam:{value:camera.matrixWorld},
    uTan:{value:new T.Vector2()}, uSun:{value:new T.Vector3()},
    uLight:{value:new T.Color()}, uShadow:{value:null},
    uMatrix:{value:sun.shadow.matrix}, uT:shared.uTime,
    uOrigin:{value:new T.Vector3()},uAxis:{value:new T.Vector3()},uDark:{value:0},uShow:{value:0}, uRain:{value:0}, uRepair:{value:0}, uFuture:{value:0}, uHand:{value:0},
  };
  const march=new ShaderPass({
    uniforms,
    vertexShader:`varying vec2 vUv;
    void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 vUv;
    uniform sampler2D uDraft, uDepth,uNoise,tDiffuse;
    uniform highp sampler2DShadow uBeamDepth;
    uniform mat4 uBeamMatrix;
    uniform highp sampler2DShadow uShadow;
    uniform mat4 uMatrix,uCam;
    uniform vec3 uEye,uSun,uLight,uOrigin,uAxis;uniform float uDark;
    uniform vec2 uTan;
    uniform float uNear,uT,uRain,uRepair,uFuture,uHand,uShow;
    const int taps = ${max?36:16};
    float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
    float visibility(vec3 p){
      vec3 uv=(uMatrix*vec4(p,1.)).xyz;
      return texture(uShadow,uv-vec3(0.,0.,.00024));
    }
    // Single diffuse return from nearby visible surfaces. Work in metres in
    // view space and discard the hand, the sky and discontinuities in depth.
    vec3 surface(vec2 uv) {
      float z=uNear/max(.000001,1.-textureLod(uDepth,uv,0.).x);
      return vec3((uv*2.-1.)*uTan,-1.)*z;
    }
    vec3 diffuseReturn(vec2 uv,float z,float seed) {
      if(z<.61 || z>20.)return vec3(0.);
      vec2 texel=1./vec2(textureSize(uDepth,0));
      vec3 p=vec3((uv*2.-1.)*uTan,-1.)*z;
      vec3 a=surface(uv+vec2(texel.x,0.))-p;
      vec3 b=p-surface(uv-vec2(texel.x,0.));
      vec3 c=surface(uv+vec2(0.,texel.y))-p;
      vec3 d=p-surface(uv-vec2(0.,texel.y));
      vec3 normal=cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d);
      normal/=max(1.e-9,length(normal));
      vec3 diffuse=vec3(0.);
      float phi=seed*6.28318;
      vec2 axis=vec2(cos(phi),sin(phi));
      for(int k=0;k<12;k++){
        axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
        float rad=(float(k)+.4+seed)*.08333;
        vec2 st=uv+axis*(.095+rad*rad*1.72)/((2.*z)*uTan);
        if(any(greaterThan(abs(st-.5),vec2(.495))))continue;
        vec3 q=surface(st),v=q-p;
        float r2=dot(v,v);
        float weight=max(0.,dot(normal,v)*inversesqrt(r2+.001)-.08);
        weight*=(1.-smoothstep(.75,5.25,r2))*smoothstep(.56,.95,-q.z);
        vec3 light=max(vec3(0.),textureLod(tDiffuse,st,0.).rgb);
        diffuse+=light/(1.+light*1.65)*weight;
      }
      vec3 receiver=textureLod(tDiffuse,uv,0.).rgb;
      return diffuse*(.68/12.)*(.44+min(vec3(.64),sqrt(max(vec3(0.),receiver))));
    }
    void main(){
      vec3 vecToPixel=mat3(uCam)*vec3((vUv*2.-1.)*uTan,-1.);
      vec3 rd=normalize(vecToPixel);
      float depth=uNear/max(.000001,1.-texture2D(uDepth,vUv).r);
      float farEnd=min(25.,depth*length(vecToPixel));
      float stride=farEnd/float(taps), shift=hash(gl_FragCoord.xy);
      vec3 L=vec3(0.);
      float through=1.;
      float phase=pow(max(0.,dot(rd,uSun)),7.);
      vec3 beamStart=uEye-uOrigin;
      // World-space wind pushes sea mist under the broken roof.
      vec2 advection=vec2(.56*uT-.38*sin(.86*uT),-.17*uT);
      for(int j=0;j<taps;j++){
        float d=(float(j)+shift)*stride;
        vec3 p=uEye+d*rd;
        float bounds=smoothstep(-1.,2.,p.x)*smoothstep(-15.,-12.5,p.z)*(1.-smoothstep(8.,11.,p.y));
        bounds*=1.-smoothstep(24.,28.,p.x);
        if(bounds<.001 || p.y<-.1)continue;
        float vis=visibility(p);
        vec2 st=p.xz+advection;
        vec3 n=textureLod(uNoise,st*.059+vec2(.012*p.y,.032*p.y),0.).rgb;
        float whorl=textureLod(uNoise,st*.147+n.rb*.2+vec2(0.,p.y*.182),0.).g;
        float edge=smoothstep(8.,25.,p.x);
        float rolling=smoothstep(.29,.75,n.r*.6+whorl*.4);
        float floorFog=exp(-max(.0,p.y-.04)*(1.12+1.45*n.b));
        float draft=textureLod(uDraft,vec2(p.x/25.,-p.z/14.),0.).r;
        float low=rolling*(.24+1.3*draft)*floorFog*(.26+.74*edge)*uFuture*(.025+.365*uRain);
        float haze=(.0048+uRain*.006)*(.46+.95*n.b);
        float density=(haze+low)*bounds;
        density*=mix(1.,.82+.45*floorFog,uDark);
        // Plumes roll off the bay. Small eddies shear faster at ankle height.
        float veil=0.;
        if(uDark>.5){
          vec2 swirl=st*.224+vec2(.11*p.y,.067*uT)+.29*n.gr;
          float curl=textureLod(uNoise,swirl,0.).b;
          veil=smoothstep(.22,.77,.57*whorl+.43*curl);
          density+=bounds*(.0028+.009*edge*veil+.037*floorFog*veil*(.48+draft));
        }
        float tau=1.-exp(-density*stride);
        vec3 ambient=mix(vec3(.16,.18,.22),vec3(.131,.162,.188),uFuture);
        vec3 tint=ambient*mix(.24,1.02,edge)*mix(1.,.32,uDark);
        // Project each scattering point onto the east glass. The uprights
        // and panes interrupt the sunlight in space as well as on the tiles.
        float run=max(0.,24.89-p.x);
        vec2 face=vec2(-p.z,p.y)+run*vec2(-uSun.z,uSun.y)/max(.4,uSun.x);
        vec2 gaps=abs(fract((face-vec2(1.,.58))/vec2(1.86,2.52)+.5)-.5)*vec2(1.86,2.52);
        float opening=smoothstep(.03,.16,gaps.x)*smoothstep(.03,.14,gaps.y);
        float beam=smoothstep(.42,.64,face.y)*(1.-smoothstep(7.5,7.8,face.y))*opening;
        float dust=(.25+rolling*1.35);
        tint+=uLight*vis*(.13+beam*(.78+1.83*phase))*dust;
        // Narrow show lights go dark with exhibit power. In the later era
        // broken roof panels admit a broad, cool shaft over the fallen robot.
        float drop=max(0.,5.35-p.y);
        vec2 spot=vec2(p.x-20.24-.087*drop,min(abs(p.z+8.6),abs(p.z+3.9)));
        float spotEdge=1.-smoothstep(.075+.13*drop,.17+.28*drop,length(spot));
        tint+=vec3(3.,2.52,1.58)*spotEdge*uShow*smoothstep(.0,.28,drop)*dust;
        vec2 hole=p.xz-vec2(19.05+.51*p.y,-8.4+.12*p.y);
        float shaft=1.-smoothstep(.35,1.04+.072*p.y,length(hole)+.22*(whorl-.5));
        float rift=smoothstep(.02,.48,p.y)*shaft*rolling;
        tint+=vec3(.39,.75,1.07)*rift*uFuture*(1.9+uRain*2.7)*mix(1.,.77,uDark);
        if(uDark>.5){
          vec3 a=p-vec3(16.62,.91,-10.07);
          tint+=vec3(.6,.11,.015)*(.3+.7*rolling)/(1.+6.*dot(a,a));
          // Match the projected moon in the bay, independent of daytime sun.
          vec2 window=vec2(-p.z,p.y)+run*vec2(.175,.184);
          vec2 ribs=abs(fract((window-vec2(1.,.58))/vec2(1.86,2.52)+.5)-.5)*vec2(1.86,2.52);
          float pane=smoothstep(.052,.19,ribs.x)*smoothstep(.042,.17,ribs.y);
          float lane=exp(-abs(window.x-8.8)*.57)*edge*(1.-smoothstep(7.4,7.8,window.y));
          float forward=pow(max(0.,dot(rd,normalize(vec3(.977,.18,-.171)))),8.);
          tint+=vec3(.22,.43,.75)*lane*pane*(.24+veil*1.24)*(.38+forward*.94);
          tint+=vec3(.079,.172,.31)*floorFog*(.26+veil)*(.28+.6*edge);
          vec3 west=p-vec3(2.6,1.8,-7.);
          tint+=uRepair*vec3(1.,.37,.074)*2.65/(1.3+dot(west,west));
        }
        // Bounce in the low mist leads the eye toward the repaired desk.
        vec3 toDesk=vec3(17.39,1.57,-10.54)-p;
        tint+=uRepair*vec3(1.,.38,.074)*3.1/(.4+dot(toDesk,toDesk));
        // Integrate only inside the actual moving torch cone, stopping at scene depth.
        if (uHand>.003) {
          vec3 q=beamStart+rd*d;
          float ct=dot(normalize(q),uAxis);
          float cone=smoothstep(.88,.963,ct)*(.34+.66*smoothstep(.966,.998,ct));
          float shaftLight=cone*uHand/(1.+.175*dot(q,q));
          if(uDark>.5 && cone>.001){
            vec4 shadow=uBeamMatrix*vec4(p,1.);
            vec3 uvz=shadow.xyz/max(.001,shadow.w);
            if(all(lessThan(abs(uvz.xy-.5),vec2(.5))) && uvz.z>.0 && uvz.z<1.){
              shaftLight*=mix(.065,1.,texture(uBeamDepth,uvz-vec3(0.,0.,.00068)));
            }
            shaftLight*=.79+.56*veil;
          }
          tint+=vec3(1.,.82,.64)*shaftLight*(.42+.81*whorl);
        }
        L+=through*tint*tau;
        through*=1.-tau;
      }
      // Resolve the small reading light separately, within a metre of the fixture.
      // This avoids stippling and keeps the cone above the counter.
      if(uRepair>.001) {
        vec3 lamp=vec3(17.39,1.75,-10.90);
        float centre=dot(lamp-uEye,rd);
        float a=max(0.,centre-1.17), b=min(farEnd,centre+1.17);
        if(b>a && length(uEye+centre*rd-lamp)<1.17) {
          float h=(b-a)/14., glow=0.;
          for(int k=0;k<14;k++) {
            vec3 q=uEye+rd*(a+h*(float(k)+.5))-lamp;
            float cone=smoothstep(.64,.94,dot(normalize(q),normalize(vec3(-.4,-1.,.04))));
            glow+=h*cone*smoothstep(-.73,-.60,q.y)/(.175+dot(q,q));
          }
          L+=through*vec3(1.,.422,.089)*glow*uRepair*(.05+.068*uRain);
        }
      }
      ${max?'if(uDark>.5)L+=through*diffuseReturn(vUv,depth,shift);':''}
      gl_FragColor=vec4(L,through);
    }`
  });
  // ShaderPass clones its uniforms by default. Share live GPU textures here.
  march.material.uniforms=march.uniforms=uniforms;
  const volume=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
  let scale=max?.62:.5;
  // Filter scattered light and transmittance according to relative depth.
  // Opaque foreground edges stay at the full resolution of the main view.
  const shader=new ShaderPass({
    uniforms:{tDiffuse:{value:null},tFog:{value:null},uDepth:{value:null},uSize:{value:new T.Vector2()}},
    vertexShader:march.material.vertexShader,
    fragmentShader:`varying vec2 vUv;
    uniform sampler2D tDiffuse,tFog,uDepth;
    uniform vec2 uSize;
    void main(){
      vec2 pc=vUv*uSize-.5, f=fract(pc);
      float z=1.-texture2D(uDepth,vUv).r;
      float wt=0.;vec4 sum=vec4(0.);
      for(int i=0;i<4;i++){
        vec2 s=vec2(float(i%2),float(i/2));
        vec2 st=(floor(pc)+s+.5)/uSize;
        vec2 m=1.-abs(f-s);
        float diff=abs((1.-texture2D(uDepth,st).r)-z);
        float k=m.x*m.y/(1.+120.*diff/max(.0001,z));
        wt+=k;sum+=texture2D(tFog,st)*k;
      }
      vec4 fog=sum/max(.0000001,wt);
      gl_FragColor=vec4(texture2D(tDiffuse,vUv).rgb*fog.a+fog.rgb,1.);
    }`
  });
  const composite=shader.render.bind(shader);
  shader.render=(renderer,out,src,dt,mask)=>{
    volume.setSize(Math.ceil(src.width*scale),Math.ceil(src.height*scale));
    uniforms.uDepth.value=src.depthTexture;
    march.render(renderer,volume,src,dt,false);
    shader.uniforms.uSize.value.set(volume.width,volume.height);
    shader.uniforms.tFog.value=volume.texture;
    shader.uniforms.uDepth.value=src.depthTexture;
    composite(renderer,out,src,dt,mask);
  };
  shader.enabled=false;
  const task=new T.SpotLight(0xffc583,0,4,.86,.54,1.7);
  task.position.set(17.385,1.74,-10.90);task.target.position.set(17.10,1.05,-10.81);
  scene.add(task,task.target);
  const exhibits=[8.6,3.9].map(y=>{
    const spot=new T.SpotLight(0xffebc3,0,7,.34,.72,1.64);
    spot.position.set(20.24,5.30,-y);
    spot.target.position.set(y===8.6?20.6:21.2,.43,-y);
    scene.add(spot,spot.target);
    return spot;
  });
  const skylight=new T.SpotLight(0xa6dcff,0,10,.26,.81,1.48);
  skylight.position.set(22.64,7.15,-7.55);skylight.target.position.set(19.04,.05,-8.4);
  scene.add(skylight,skylight.target);
  let on=true;
  addEventListener('keydown',e=>{if(e.code==='KeyV'&&!e.repeat&&!e.ctrlKey&&!e.metaKey)on=!on});
  function update(zone,state,mood,dir,head,depth,dt,fan,dark,torch){
    uniforms.uDepth.value=depth;
    uniforms.uNear.value=camera.near;
    shader.enabled=!!(on && sun.shadow.map?.depthTexture && shared.uAOOn.value && zone==='atrium');
    const active=state.era===2280 && state.atriumLit && on && W.groups.L1.visible;
    uniforms.uShow.value=on && W.groups.L1.visible && state.era===2060 ? W.circuits.exhibits.out||0:0;
    for(const light of exhibits) light.intensity=uniforms.uShow.value*19.;
    skylight.intensity=on && state.era===2280 && W.groups.L1.visible ? (dark?19.5:26)*mood.rain:0;
    task.intensity=active?3.85*W.circuits.lamp.out:0;
    if(!shader.enabled)return;
    mist.update(dt,state.era,W.doors['atrium-terrace'].open,active && fan?W.circuits.lamp.out:0);
    const ty=Math.tan(camera.fov*Math.PI/360)/camera.zoom;
    uniforms.uShadow.value=sun.shadow.map.depthTexture;
    uniforms.uBeamDepth.value=torch.shadow.map?.depthTexture ?? uniforms.uShadow.value;
    uniforms.uBeamMatrix.value.copy(torch.shadow.matrix);
    uniforms.uTan.value.set(ty*camera.aspect,ty);
    uniforms.uSun.value.copy(dir);
    uniforms.uLight.value.copy(mood.key).multiplyScalar(mood.keyI*.48);
    uniforms.uRain.value=mood.rain;
    uniforms.uRepair.value=active?W.circuits.lamp.out:0;
    uniforms.uDark.value=+dark;
    if(dark)uniforms.uLight.value.setRGB(.083,.137,.22);
    torch.getWorldPosition(uniforms.uOrigin.value);
    torch.target.getWorldPosition(uniforms.uAxis.value).sub(uniforms.uOrigin.value).normalize();
    uniforms.uHand.value=head;
    uniforms.uFuture.value=+(state.era===2280);
  }
  return {shader,update, mist, setScale:k=>{scale=(max?.62:.5)*k},get scale(){return scale}};
}

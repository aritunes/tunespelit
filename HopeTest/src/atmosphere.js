import * as T from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

// The Atrium has a wall of broken glazing facing east. Integrate along the
// view ray only up to the nearest opaque surface, in scene-linear light.
export function makeAtmosphere(scene, shared, sun, camera, opts, W) {
  const max = opts.quality === 'max';
  const uniforms = {
    tDiffuse: {value:null}, uDepth:{value:null}, uNear:{value:camera.near}, uNoise:shared.uNoise,
    uEye:{value:camera.position}, uCam:{value:camera.matrixWorld},
    uTan:{value:new T.Vector2()}, uSun:{value:new T.Vector3()},
    uLight:{value:new T.Color()}, uShadow:{value:null},
    uMatrix:{value:sun.shadow.matrix}, uT:shared.uTime,
    uRain:{value:0}, uRepair:{value:0}, uFuture:{value:0}, uHand:{value:0},
  };
  const shader=new ShaderPass({
    uniforms,
    vertexShader:`varying vec2 vUv;
    void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 vUv;
    uniform sampler2D tDiffuse, uDepth,uNoise;
    uniform highp sampler2DShadow uShadow;
    uniform mat4 uMatrix,uCam;
    uniform vec3 uEye,uSun,uLight;
    uniform vec2 uTan;
    uniform float uNear,uT,uRain,uRepair,uFuture,uHand;
    const int taps = ${max?22:12};
    float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
    float visibility(vec3 p){
      vec3 uv=(uMatrix*vec4(p,1.)).xyz;
      return texture(uShadow,uv-vec3(0.,0.,.00024));
    }
    void main(){
      vec3 original=texture2D(tDiffuse,vUv).rgb;
      vec3 vecToPixel=mat3(uCam)*vec3((vUv*2.-1.)*uTan,-1.);
      vec3 rd=normalize(vecToPixel);
      float depth=uNear/max(.000001,1.-texture2D(uDepth,vUv).r);
      float farEnd=min(25.,depth*length(vecToPixel));
      float stride=farEnd/float(taps), shift=hash(gl_FragCoord.xy);
      vec3 L=vec3(0.);
      float through=1.;
      float phase=pow(max(0.,dot(rd,uSun)),7.);
      float hand=uHand*smoothstep(.86,.99,dot(rd,-uCam[2].xyz));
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
        float floorFog=exp(-max(.0,p.y-.04)*(1.6+1.6*n.b));
        float low=rolling*floorFog*(.26+.74*edge)*uFuture*(.02+.155*uRain);
        float haze=(.004+uRain*.008)*(.46+.95*n.b);
        float density=(haze+low)*bounds;
        float tau=1.-exp(-density*stride);
        vec3 ambient=mix(vec3(.16,.18,.22),vec3(.145,.213,.274),uFuture);
        vec3 tint=ambient*mix(.24,1.02,edge);
        tint+=uLight*vis*(.26+.79*phase)*(.63+.65*rolling);
        tint+=vec3(.88,.77,.56)*hand*1.05/(1.+.17*d*d);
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
          L+=through*vec3(1.,.50,.174)*glow*uRepair*(.022+.048*uRain);
        }
      }
      gl_FragColor=vec4(original*through+L,1.);
    }`
  });
  // ShaderPass clones its uniforms by default. Share live GPU textures here.
  shader.material.uniforms=shader.uniforms=uniforms;
  shader.enabled=false;
  const task=new T.SpotLight(0xffc583,0,4,.86,.54,1.7);
  task.position.set(17.385,1.74,-10.90);task.target.position.set(17.10,1.05,-10.81);
  scene.add(task,task.target);
  let on=true;
  addEventListener('keydown',e=>{if(e.code==='KeyV'&&!e.repeat&&!e.ctrlKey&&!e.metaKey)on=!on});
  function update(zone,state,mood,dir,head,depth){
    uniforms.uDepth.value=depth;
    uniforms.uNear.value=camera.near;
    shader.enabled=!!(on && sun.shadow.map?.depthTexture && shared.uAOOn.value && zone==='atrium');
    const active=state.era===2280 && state.atriumLit && on && W.groups.L1.visible;
    task.intensity=active?2.35*W.circuits.lamp.out:0;
    if(!shader.enabled)return;
    const ty=Math.tan(camera.fov*Math.PI/360)/camera.zoom;
    uniforms.uShadow.value=sun.shadow.map.depthTexture;
    uniforms.uTan.value.set(ty*camera.aspect,ty);
    uniforms.uSun.value.copy(dir);
    uniforms.uLight.value.copy(mood.key).multiplyScalar(mood.keyI*.48);
    uniforms.uRain.value=mood.rain;
    uniforms.uRepair.value=active?W.circuits.lamp.out:0;
    uniforms.uHand.value=head;
    uniforms.uFuture.value=+(state.era===2280);
  }
  return {shader,update};
}

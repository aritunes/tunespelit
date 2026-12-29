// Render in the Citadel coordinate frame, with continuous weathering across
// batched meshes. Floor level is relative to the visitor entrance at +60 m.
export function patina(S, wet, materials) {
  const {tile,slab,oak,wood,brass,steel,glass,rock,cloth}=materials;
  for(const mat of [tile,slab,oak,wood,brass,steel,glass,rock,cloth]){
    const metal=mat===brass||mat===steel;
    const floor=mat===tile;
    const finish=floor?'tile':metal?'metal':mat===glass?'glass':mat===rock?'rock':'matte';
    const compile=mat.onBeforeCompile;
    mat.customProgramCacheKey=()=> 'campus-5-'+finish;
    mat.onBeforeCompile=shader=>{
      compile.call(mat,shader);
      shader.uniforms.patinaAge=wet;
      shader.uniforms.patinaNoise={value:S.noise};
      shader.uniforms.patinaMoss={value:S.moss.map};
      shader.vertexShader='varying vec3 site;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec3 wp=(modelMatrix*vec4(transformed,1.)).xyz;
        site=vec3(30.5+wp.z,14.-wp.x,wp.y);
      `);
      shader.fragmentShader='varying vec3 site; uniform float patinaAge; uniform sampler2D patinaNoise,patinaMoss;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 faceUV=site.xy+site.z*vec2(.433,1.);
        vec3 grain=texture2D(patinaNoise,faceUV*.185).rgb;
        float fleck=texture2D(patinaNoise,faceUV*1.41).g;
        float run=texture2D(patinaNoise,vec2((site.x+site.y)*.48,site.z*.056)).g;
        float sill=1.-smoothstep(.0,.54,abs(site.z));
        float speckle=grain.r*.55+grain.g*.26+fleck*.19;
        float leak=1.-smoothstep(.2,2.1,abs(site.y-.32)+2.*(grain.g-.5));
        float old=patinaAge;
        float edgeD=abs(distance(site.xy,vec2(31.3,6.55))-2.34);
        float ring=1.-smoothstep(0.,.74,edgeD);
        float channel=1.-smoothstep(.03,1.3,abs(site.x-54.0));
        float pooling=clamp(.17+leak*.52+ring*.45+channel*.52+1.6*(grain.b-.44),0.,1.);
        float damp=old*smoothstep(.35,.76,speckle*.7+run*.28+.18*sill+.19*pooling);
        vec3 lichens=texture2D(patinaMoss,faceUV*.8).rgb*vec3(.62,.65,.42);
        diffuseColor.rgb*=.84+.3*grain.g;
        ${floor?`
          float shadeDesk=smoothstep(.0,.65,edgeD);
          float seams=min(abs(fract(site.x*.5)-.5),min(fract(site.y*.5),1.-fract(site.y*.5)));
          float deposit=old*smoothstep(.56,.84,speckle+.27*pooling+.14*(1.-smoothstep(.0,.027,seams)));
          diffuseColor.rgb*=mix(.32,1.,shadeDesk)*mix(.53,1.,smoothstep(.0,.55,abs(site.y)));
          diffuseColor.rgb*=mix(vec3(1.),vec3(.55,.63,.69)*(.45+speckle),old);
          diffuseColor.rgb=mix(diffuseColor.rgb,lichens*.48,deposit*.82);
        `:mat===glass?`
          float dirt=old*clamp(.06+smoothstep(.47,.67,run*.77+grain.g*.23)+sill,0.,1.);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.21,.17),dirt*.77);
          diffuseColor.a=clamp(.045+dirt*.22,.04,.48);
        `:metal?`
          float rust=old*smoothstep(.32,.68,.55*speckle+.34*run+.16*fleck);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.148,.057,.024)*(.44+fleck),rust);
        `:`
          diffuseColor.rgb*=mix(.58,1.,smoothstep(.0,.46,abs(site.z)));
          diffuseColor.rgb*=1.-damp*(.3+.49*run);
          diffuseColor.rgb=mix(diffuseColor.rgb,lichens*.72,smoothstep(.6,.95,damp)*sill*pooling);
          ${mat===rock?'diffuseColor.rgb*=.48+grain.r*.64; diffuseColor.rgb=mix(diffuseColor.rgb,lichens*.6,smoothstep(.45,.66,speckle)*.65);':''}
        `}
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+(fleck-.5)*.24+${floor?'old*(.26-.32*pooling)':'old*(.09-damp*.15)'},.095,.99);
      `);
      if(floor)shader.fragmentShader=shader.fragmentShader
        .replace('mix(2.4,1.3,floorWet)','mix(2.95,1.12,floorWet*(.22+.78*pooling))')
        .replace('(.045+grazing*.15)*(1.+floorWet*.92)','(.067+grazing*.16)*(1.+floorWet*pooling*1.35)')
        .replace('outgoingLight,reflected,','outgoingLight,min(reflected,vec3(1.34)),');
    };
  }
}
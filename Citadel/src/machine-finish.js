// Satin metals and quarter-sawn timber. Texture coordinates are in local metres.
export function finish(material,S,wear,rotor=false){
  material.vertexColors=true;
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{
      patina:wear, oakScan:{value:S.oak.map}, oxideScan:{value:S.rust.map},
      brushedScan:{value:S.metal.map}, micro:{value:S.noise}, ravine:{value:S.galleryCreek||S.metal.map}
    });
    shader.vertexShader='varying vec3 partPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n partPos=position;');
    shader.fragmentShader=`
      varying vec3 partPos;
      uniform sampler2D oakScan,oxideScan,brushedScan,micro,ravine;
      uniform float patina;
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 albedo=diffuseColor.rgb;
      float timber=${rotor?'step(.012,vColor.g)*step(vColor.g*1.83,vColor.r)':'0.'};
      vec2 uvPart=vec2(partPos.z+.58*partPos.x,partPos.y+.32*partPos.x);
      float radial=length(partPos.yz);
      vec2 grainUV=vec2(uvPart.x*2.7,uvPart.y*.48);
      if(timber>.5 && radial>.83 && abs(partPos.x)>.23){
        grainUV=vec2(radial*3.4,atan(partPos.z,partPos.y)*.31831);
      }
      vec3 g=texture2D(oakScan,grainUV).rgb;
      vec3 oxide=texture2D(oxideScan,uvPart*.84).rgb;
      vec3 metal=texture2D(brushedScan,uvPart*1.35).rgb;
      vec3 fleck=texture2D(micro,uvPart*1.9).rgb;
      float bands=texture2D(micro,uvPart*vec2(.31,4.7)).g;
      float damage=smoothstep(.35,.8,.36*fleck.g+.28*bands+.65*oxide.r+.21*fleck.b);
      float aging=step(.5,patina);
      float crust=aging*smoothstep(.24,.87,damage)*(.18+.36*patina);
      vec3 base=albedo*mix(clamp(.47+metal*1.52+.34*(bands-.5),.44,1.51),
          clamp(.27+g*1.88,.27,1.62),timber);
      base*=mix(vec3(1.),vec3(.64,.83,1.01),timber);
      base*=1.-.24*aging;
      base=mix(base,vec3(dot(base,vec3(.3,.55,.15)))*vec3(.91,.97,.86),.38*aging);
      diffuseColor.rgb=mix(base,oxide*vec3(.55,.53,.42)+vec3(.019,.016,.011),crust);
    `).replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      metalnessFactor=mix(.76,.035,timber)*(1.-crust*.89);
      roughnessFactor=clamp(.295+.27*timber+.28*crust+.115*aging+.32*(fleck.g-.5)+.2*(bands-.5),.18,.92);
    `).replace('#include <opaque_fragment>',`
      // A broad window and two narrow strip sources in the room's reflection field.
      vec3 refl=normalize((vec4(reflect(-normalize(vViewPosition),normal),0.)*viewMatrix).xyz);
      float graze=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      vec3 sky=texture2D(ravine,clamp(.5+.43*refl.xy,.02,.98),3.).rgb;
      float strip=pow(max(0.,1.-abs(refl.y-.61)),24.)+.4*pow(max(0.,1.-abs(refl.y+.23)),35.);
      vec3 fill=mix(vec3(1.,.82,.58),vec3(.55,.71,.87),aging);
      vec3 bounce=fill*(vec3(.08+.18*max(refl.y,0.)+strip*.68)+sky*.59);
      // Limit concentrated glints while retaining the shape of the flanges.
      outgoingLight/=1.+.29*max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      outgoingLight+=bounce*(.38+.62*graze)*mix(.12,1.,metalnessFactor)*(1.-roughnessFactor)*(.21+1.28*sqrt(albedo))*(1.-.49*aging);
      #include <opaque_fragment>
    `);
  };
  material.customProgramCacheKey=()=>rotor?'timberIron03':'iron03';
}

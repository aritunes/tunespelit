shader_type spatial;
render_mode cull_disabled;
uniform sampler2D dirt : repeat_enable, filter_linear_mipmap;
uniform sampler2D weather : repeat_enable, filter_linear_mipmap;
varying vec3 world_p;
void vertex(){world_p=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
  vec2 p=world_p.xy;
  vec3 grain=texture(weather,p*vec2(.31,.041)).rgb;
  vec3 detail=texture(weather,p*vec2(1.63,.085)).rgb;
  float bloom=texture(dirt,p*vec2(.45,.116)).g;
  float mineral=smoothstep(.35,.76,grain.g*.65+.35*detail.r);
  float scale=smoothstep(.44,.55,.47*detail.g+.4*grain.b+.13*bloom);
  float stain=clamp(mineral*.52+scale*.23+.28*bloom,0.,1.);
  vec3 glass=vec3(.028,.07,.066)*(.63+.84*grain.r);
  ALBEDO=mix(glass,vec3(.094,.102,.069),stain);
  METALLIC=.19;
  ROUGHNESS=mix(.18,.65,stain);
  SPECULAR=.43;
  NORMAL_MAP=vec3(vec2(.5)+(detail.rb-.5)*.24,1.);
  EMISSION=glass*.068;
}

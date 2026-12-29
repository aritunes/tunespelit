shader_type spatial;
render_mode cull_disabled;
uniform sampler2D base_tex : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D relief : hint_normal, repeat_enable, filter_linear_mipmap;
uniform sampler2D bloom_tex : source_color, repeat_enable, filter_linear_mipmap;
uniform bool timber;
varying vec3 world_pos;
varying vec3 world_norm;
void vertex(){
 world_pos=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 world_norm=MODEL_NORMAL_MATRIX*NORMAL;
}
void fragment(){
 vec3 n=abs(world_norm);
 vec2 p=vec2(n.x>n.z?world_pos.z:world_pos.x,world_pos.y);
 if(n.y>.72)p=world_pos.xz;
 vec3 colour=texture(base_tex,UV).rgb;
 vec3 grain=texture(relief,p*1.26).rgb;
 float damp=texture(bloom_tex,p*vec2(.45,.037)).g;
 float ooze=smoothstep(.04,.31,damp)*(.5+grain.r);
 float base=1.-smoothstep(.0,.69,world_pos.y+(grain.r-.5)*.51);
 float rim=1.-smoothstep(.01,.048,abs(world_pos.y-.23-(grain.g-.5)*.21));
 vec2 cell=abs(fract(p/vec2(1.48,.89)+.272)-.5);
 float aa=max(.0004,fwidth(p.y)+fwidth(p.x));
 float tie=length((cell-vec2(.381,.339))*vec2(1.48,.89));
 float plug=1.-smoothstep(.011,.018+aa,tie);
 float panel=1.-smoothstep(.001,.004+aa,.5-max(cell.x,cell.y));
 vec3 moss=texture(bloom_tex,p*.93).rgb;
 float patina=clamp(base*.85+ooze*.41,0.,.95);
 if(!timber)colour*=1.-.46*panel-.47*plug;
 colour=mix(colour*(.82-.31*ooze),moss*.62,patina);
 ALBEDO=colour+.039*rim;
 NORMAL_MAP=texture(relief,UV).rgb;
 NORMAL_MAP_DEPTH=.75;
 ROUGHNESS=mix(.79,.33,clamp(ooze*.47+base*.32,0.,1.));
}

shader_type spatial;
render_mode cull_disabled;
uniform sampler2D atlas : source_color, filter_linear_mipmap_anisotropic;
uniform float seconds;
void vertex(){
 float gust=sin(VERTEX.x*.69+VERTEX.z*.46-seconds*1.52)+.32*sin(seconds*3.1-VERTEX.z);
 float jitter=sin(dot(VERTEX,vec3(3.2,1.77,2.1))+seconds*3.7);
 VERTEX+=UV.y*UV.y*vec3(-.037*gust,.012*jitter,.019*gust+.008*jitter);
}
void fragment(){
 vec4 leaf=texture(atlas,UV);
 ALPHA=leaf.a;
 ALPHA_SCISSOR_THRESHOLD=.39;
 ALBEDO=leaf.rgb*COLOR.rgb*vec3(.62,.76,.61);
 ROUGHNESS=.49;
 EMISSION=leaf.rgb*vec3(.019,.032,.011);
 NORMAL=FRONT_FACING?NORMAL:-NORMAL;
}

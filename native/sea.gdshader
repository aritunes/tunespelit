shader_type spatial;
render_mode unshaded;
uniform float age;
uniform sampler2D water : repeat_enable, filter_linear_mipmap;
varying vec3 w;
void vertex(){w=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 vec2 uv=w.xz;
 vec3 v=normalize(CAMERA_POSITION_WORLD-w);
 vec3 a=texture(water,uv*.024+vec2(TIME*.008,0.)).rgb;
 vec3 b=texture(water,uv*.069-vec2(TIME*.012,TIME*.001)).rgb;
 vec3 n=normalize(vec3((a.r+b.g-1.)*.22,1.,(a.g+b.r-1.)*.25));
 vec3 r=reflect(-v,n);
 float sun=pow(max(0.,dot(r,normalize(vec3(.985,.104,.129)))),650.);
 vec3 sky=mix(vec3(.44,.195,.122),vec3(.047,.079,.095),age);
 vec3 base=mix(vec3(.086,.054,.047),vec3(.009,.021,.036),age);
 vec3 col=mix(base,sky,smoothstep(-.05,.32,r.y));
 col+=vec3(1.,.51,.19)*sun*2.9*(1.-age);
 col+=vec3(.09,.096,.112)*smoothstep(.68,.95,a.b)*age;
 ALBEDO=col;
}

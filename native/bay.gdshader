shader_type sky;
uniform sampler2D clouds : filter_linear;
uniform vec3 sun_vector = vec3(.986,.104,.129);
uniform float age = 0.0;
void sky(){
  vec3 d=EYEDIR;
  float az=atan(d.z,d.x);
  float q=az;
  for(int k=0;k<4;k++)q-=(q-.45*sin(q)-az)/(1.-.45*cos(q));
  vec2 uv=vec2(q/6.2831853+.5,1.-sqrt(asin(clamp(d.y,0.,1.))/1.5707963));
  vec3 c=pow(texture(clouds,uv).rgb,vec3(2.4))*2.7;
  float a=length(sun_vector-d);
  c+=vec3(1.,.58,.22)*(1.-age)*(.66*exp(-a*12.)+4.*(1.-smoothstep(.009,.013,a)));
  COLOR=mix(c,vec3(.055,.058,.06),1.-smoothstep(-.05,.001,d.y));
}

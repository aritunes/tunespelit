shader_type sky;
uniform sampler2D clouds : filter_linear;
uniform vec3 sun_vector = vec3(.986,.104,.129);
uniform float blackout = 0.;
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
  if(blackout>.5){
    vec3 moon=normalize(vec3(.977,.18,-.171));
    float angle=length(d-moon);
    float broken=smoothstep(.03,.31,c.b);
    c=c*vec3(.56,.86,1.25)+vec3(.27,.53,.85)*(.14+.97*broken)*exp(-angle*3.8);
    c+=vec3(.65,.94,1.34)*exp(-angle*25.)+vec3(2.5)*(1.-smoothstep(.012,.014,angle));
    c+=vec3(.05,.101,.17)*exp(-abs(d.y)*10.);
  }
  COLOR=mix(c,vec3(.055,.058,.06),1.-smoothstep(-.05,.001,d.y));
}

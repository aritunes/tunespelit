shader_type sky;
uniform sampler2D clouds : filter_linear;
uniform vec3 sun_vector = vec3(.986,.104,.129);
uniform float blackout = 0.;
uniform float age = 0.0;
uniform sampler2D weather : repeat_enable, filter_linear_mipmap;
uniform float sky_time;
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
    // Match the storm layers and halo from HopeTest/src/sky.js.
    vec2 st=vec2(az*.89,d.y*1.52);
    vec2 wind=vec2(-.008,.001)*sky_time;
    vec3 a0=texture(weather,st*.62+wind).rgb;
    vec3 a1=texture(weather,st*1.24+wind*1.26+a0.gb*.149).rgb;
    vec3 a2=texture(weather,st*3.13+wind*1.7+a1.gb*.2).rgb;
    float w=.42*a0.b+.31*a1.r+.18*a2.g+.09*texture(weather,st*7.+wind*2.7).g;
    float holes=smoothstep(.35,.68,w-.14*d.y);
    vec3 front=mix(vec3(.006,.011,.021),vec3(.113,.14,.164),pow(holes,1.7));
    front+=vec3(.065,.081,.094)*exp(-max(0.,d.y)*7.);
    c=mix(c,front,.93);
    vec3 moon=normalize(vec3(.977,.18,-.171));
    float radius=length(d-moon);
    vec2 arc=vec2(az+.173,d.y-.179);
    float fall=length(arc*vec2(.65,1.37));
    float torn=w+.13*(a1.b-.5)+.086*(a2.r-.5);
    float cover=smoothstep(.35,.60,torn);
    float rim=exp(-abs(torn-.473)*28.);
    float gap=exp(-fall*4.55)*(.075+.92*cover+.20*rim);
    vec3 air=vec3(.019,.046,.069)*exp(-abs(d.y)*12.);
    c=c*vec3(.52,.75,.93)+vec3(.42,.63,.79)*(gap*.94+exp(-radius*29.)*.43)+air;
    c+=vec3(1.43,1.62,1.7)*(1.-smoothstep(.012,.014,radius))*(.36+.64*cover);
  }
  COLOR=mix(c,vec3(.055,.058,.06),1.-smoothstep(-.05,.001,d.y));
}

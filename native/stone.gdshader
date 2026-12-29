shader_type spatial;
uniform sampler2D slab : source_color, repeat_enable, filter_linear_mipmap;
uniform sampler2D relief : hint_normal, repeat_enable, filter_linear_mipmap;
uniform sampler2D trace_map : repeat_disable, filter_linear_mipmap;
uniform float blackout;
uniform float return_light;
uniform sampler2D pool : source_color, repeat_disable, filter_linear;
uniform sampler2D weather : repeat_enable, filter_linear_mipmap;
uniform bool pool_active;
uniform float cable_live;
uniform float age;
uniform vec4 tracks[4];
uniform vec4 wake[5];
uniform float seconds;
uniform float power;
varying vec3 world_pos;
void vertex(){world_pos=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*4375.5);}
void fragment(){
  vec2 p=world_pos.xz;
  vec3 stone=texture(slab,UV).rgb;
  vec3 n=texture(relief,UV).rgb;
  vec2 seam=abs(fract(p+.5)-.5);
  float edge=smoothstep(.002,.014,min(seam.x,seam.y));
  float fall=1.-smoothstep(.08,1.3,min(length(p-vec2(13.45,-3.5)),length(p-vec2(21.45,-6.5))));
  float levels=.5+.19*sin(p.x*2.35+sin(p.y*4.))+.18*sin(p.y*1.94-p.x*.75)+.22*(hash(floor(p))-.5);
  float wet=age*smoothstep(.39,.54,levels+.066*blackout+.25*(n.r-.5)-fall*.36)*edge;
  vec3 col=stone*mix(vec3(1.,.93,.78),vec3(.32,.33,.31),age)*(.49+.51*edge);
  vec3 trace=texture(trace_map,vec2(p.x/25.,-p.y/14.)).rgb;
  ALBEDO=col*(1.-wet*.67)*mix(.34,1.,trace.r)*mix(.56,1.,mix(trace.g,1.,age));
  AO=trace.r;
  ROUGHNESS=mix(.39+.38*age,.14,wet);
  float grain=texture(relief,UV*3.57+vec2(.02*seconds,0.)).g-.5;
  float patch=clamp(.5+.32*sin(p.x*3.2+p.y)+.22*cos(p.y*6.7-p.x)+.31*grain,0.,1.);
  if(blackout>.5){
    // A rough film at puddle edges replaces the perfect mirror on dry grout.
    ROUGHNESS=mix(.71,mix(.21,.39,patch),wet);
    SPECULAR=mix(.18,pool_active?.17:.355,wet)*mix(.48,1.,trace.r);
  }
  float open=step(.30,hash(floor(p*vec2(.64,.57))))*step(-10.7,p.y);
  vec2 rings=vec2(0.);
  if(wet>.015){
    vec2 grid=p*2.7;
    vec2 dif=(fract(grid)-.5)*.371;
    float t=fract(seconds*1.5+hash(floor(grid)));
    float wave=length(dif)-.25*t;
    rings+=dif/(length(dif)+.02)*cos(wave*140.)*.063*exp(-51.*abs(wave))*(1.-t)*open;
    for(int k=0;k<4;k++){
       vec2 delta=p-tracks[k].xy;
       float dt=seconds-tracks[k].z;
       float front=length(delta)-.04-.93*dt;
       if(dt>0. && dt<1.3) rings+=delta/(length(delta)+.04)*cos(front*57.)*exp(-16.*abs(front)-1.55*dt)*.116*tracks[k].w;
    }
    for(int k=0;k<5;k++){
       vec2 delta=p-wake[k].xy;
       float dt=seconds-wake[k].z;
       float front=length(delta)-.1-1.55*dt;
       if(dt>0. && dt<1.8) rings+=delta/(length(delta)+.01)*cos(front*64.)*exp(-19.*abs(front)-1.9*dt)*.24*wake[k].w;
    }
  }
  rings+=blackout*wet*(vec2(grain,n.x-.5)*vec2(.094,.139)+.014*vec2(sin(p.y*34.+seconds+8.*grain),cos(p.x*27.-seconds+grain*5.)));
  NORMAL_MAP=vec3(mix(n.rg,vec2(.5)+rings,wet),1.);
  NORMAL_MAP_DEPTH=mix(.8,.71,blackout);
  vec3 lamp=vec3(17.39,1.75,-10.9)-world_pos;
  vec3 incident=normalize(world_pos-CAMERA_POSITION_WORLD);
  vec3 ray=reflect(incident,normalize(vec3(rings.x,1.,rings.y)+blackout*vec3(n.x-.5,0.,n.y-.5)*.117));
  vec3 dl=normalize(lamp);
  float glare=pow(max(0.,dot(dl,ray)),82.);
  float streak=exp(-abs(dl.x*ray.z-dl.z*ray.x)*23.)*smoothstep(.2,.8,dot(dl,ray));
  float shimmer=.3+.9*smoothstep(.35,.68,n.r);
  if(blackout>.5)shimmer*=.26+1.7*smoothstep(.34,.61,texture(weather,p*vec2(1.9,7.5)+rings).r);
  vec3 amber=vec3(1.,.435,.093);
  EMISSION=col*power*amber*3.1*mix(.19,1.,trace.b)/(.62+dot(lamp,lamp))
    +power*amber*(1.9*glare+.39*streak)*wet*shimmer*trace.r
    +col*vec3(.89,.43,.13)*trace.g*(1.-age)*trace.r;
  if(blackout>.5){
    vec3 moon=normalize(vec3(.977,.18,-.171));
    float band=exp(-abs(ray.z*moon.x-ray.x*moon.z)*14.)*smoothstep(.32,.91,dot(ray,moon));
    float route=exp(-abs(p.y+7.05)*5.)*smoothstep(1.7,2.4,p.x)*(1.-smoothstep(13.,13.4,p.x));
    float led=pow(.5+.5*cos(p.x*7.7+1.6),4.);
    vec3 pane=world_pos+ray*((24.88-world_pos.x)/max(.001,ray.x));
    float bars=smoothstep(.02,.07,abs(fract(pane.z*.455)-.5))*smoothstep(.01,.05,abs(fract(pane.y*.456)-.5));
    float window=smoothstep(.05,.4,ray.x)*smoothstep(.45,1.4,pane.y)*(1.-smoothstep(6.7,8.,pane.y))*bars*smoothstep(-13.8,-11.8,pane.z)*(1.-smoothstep(-1.6,.0,pane.z));
    float glancing=pow(1.-clamp(-incident.y,0.,1.),3.);
    // The lower camera sees the underside of the view frustum. Flip its
    // image once, then integrate the rough footprint in reflected space.
    if(pool_active){
      vec2 turbulence=texture(weather,p*vec2(.95,3.35)+seconds*.004).rg-.5;
      vec2 uv=vec2(SCREEN_UV.x,1.-SCREEN_UV.y);
      uv+=(rings*.145+vec2(.02,.041)*turbulence)*wet;
      vec2 axis=vec2(.0007,.0021+.0033*patch)*(.5+.5*glancing);
      vec3 rad=vec3(0.);
      for(int i=0;i<5;i++){
        float k=float(i)-2.;
        rad+=texture(pool,clamp(uv+axis*vec2(sin(k*3.86),k),vec2(.001),vec2(.999))).rgb*.2;
      }
      float fade=1.-smoothstep(.45,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
      float coat=mix(.034,.29+.195*glancing,wet)*fade*edge*trace.r;
      ALBEDO*=1.-coat*.62;
      EMISSION+=rad*coat*vec3(.79,.86,.92);
    }
    float frost=(.23+.77*trace.r)*(.42+.68*glancing)*(.25+.75*shimmer);
    float moon_path=pow(max(0.,dot(ray,moon)),116.)*smoothstep(8.,20.,p.x);
    vec3 west=vec3(2.22,1.63,-7.)-world_pos;
    vec3 west_dir=normalize(west);
    float west_band=exp(-abs(west_dir.x*ray.z-west_dir.z*ray.x)*18.)*smoothstep(.31,.9,dot(ray,west_dir));
    float glow=pow(max(0.,dot(ray,west_dir)),54.)+.24*west_band;
    float horizon=smoothstep(.33,.9,ray.x)*smoothstep(4.,21.,p.x);
    EMISSION+=wet*frost*(vec3(.27,.53,.9)*(.28*band*window+.13*window+.31*moon_path+.072*horizon)
       +amber*return_light*glow*.68);
    EMISSION+=wet*shimmer*route*amber*cable_live*(.13+.54*led);
    EMISSION+=col*trace.r*(vec3(.09,.18,.32)*smoothstep(9.,24.,p.x)+amber*return_light*3.8/(1.+dot(west,west)));
  }
}

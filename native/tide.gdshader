shader_type fog;
// The camera samples this volume in world space. Keep the high-frequency
// ripples in the floor shader and only model broad eddies in the air.
uniform float drift;
uniform float time_s;
uniform float extract;
uniform float power;
float rnd(vec2 p){
	vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
	q+=dot(q,q.yzx+33.33);
	return fract((q.x+q.y)*q.z);
}
float noise2(vec2 p){
	vec2 i=floor(p),a=fract(p);
	a=a*a*(3.-2.*a);
	return mix(mix(rnd(i),rnd(i+vec2(1,0)),a.x),
		mix(rnd(i+vec2(0,1)),rnd(i+vec2(1,1)),a.x),a.y);
}
void fog(){
	vec3 p=WORLD_POSITION;
	vec2 adv=p.xz+vec2(drift,-.15*drift+.31*sin(.32*time_s));
	float curl=noise2(adv*.44+vec2(.24*p.y,.26*time_s));
	float a=noise2(adv*.32+vec2(curl,.36*p.y));
	float b=noise2(adv*.93+vec2(-.28*p.y,curl+.11*time_s));
	float billow=smoothstep(.22,.82,.60*a+.4*b);
	float east=smoothstep(8.,24.,p.x);
	float low=exp(-max(0.,p.y-.03)*(1.36+1.35*b));
	float bank=(.18+1.8*east)*low*billow*(1.-.23*extract);
	float air=(.013+.018*east)*(.4+1.25*a);
	float mask=1.-smoothstep(-1.6,0.,SDF);
	float outside=smoothstep(24.,28.,p.x);
	// A cold skylight through the breach, split by the roof supports.
	vec2 r=p.xz-vec2(19.05+.51*p.y,-8.4+.12*p.y);
	float shaft=(1.-smoothstep(.19,1.22+.087*p.y,length(r)+.2*(b-.5)))*smoothstep(.0,.63,p.y);
	float run=max(0.,24.89-p.x);
	vec2 face=vec2(-p.z,p.y)+run*vec2(.175,.184);
	vec2 gap=abs(fract((face-vec2(1.,.58))/vec2(1.86,2.52)+.5)-.5)*vec2(1.86,2.52);
	float pane=smoothstep(.045,.26,gap.x)*smoothstep(.04,.19,gap.y)*(1.-smoothstep(7.4,7.8,face.y));
	float belt=exp(-abs(face.x-8.8)*.54)*east;
	float moon=shaft*(.16+billow)*2.1+pane*belt*(.51+1.79*billow)*(1.-outside);
	vec3 to_light=vec3(17.39,1.55,-10.51)-p;
	vec3 west=p-vec3(2.6,1.8,-7.);
	float amber=power*(2.5/(.73+dot(to_light,to_light))+1.9/(1.3+dot(west,west)));
	// Lit vapour remains under the breach after extraction starts.
	float eddy=exp(-abs(p.x-18.6)*.34-abs(p.z+7.)*.28);
	float film=eddy*(.07+.31*billow)*exp(-max(0.,p.y-.14)*1.57);
	float density=air+film+.43*bank+.15*outside+.034*shaft;
	DENSITY=density*mask;
	ALBEDO=vec3(.53,.69,.83);
	EMISSION=mask*density*(vec3(.105,.205,.335)*(.11+.27*east+.32*outside)+
		vec3(.58,.88,1.08)*moon+vec3(.19,.27,.39)*eddy*low+vec3(1.,.37,.086)*amber);
}

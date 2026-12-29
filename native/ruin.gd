extends RefCounted
# Service pack nodes are the same rigid assemblies exported by the web renderer.
var nodes:Dictionary={}
var standing:Array[MeshInstance3D]=[]
var architecture:Dictionary={}
var plant:=ShaderMaterial.new()
var optics:StandardMaterial3D
var focus_time:=0.
var wake:=-1.
var impact:=false

func setup(room,game):
	plant.shader=game.shader_text("leaves.gdshader")
	for tag in ["Spine","Shoulder","OtherArm","Neck","Elbow","OtherElbow","Truss","Spray"]:
		nodes[tag]=room.find_child(tag,true,false)
		assert(nodes[tag]!=null,"Missing "+tag)
	for j in 10:
		var tag:="Shard"+str(j)
		nodes[tag]=room.find_child(tag,true,false)
		assert(nodes[tag]!=null,"Missing "+tag)
	for mesh in room.find_children("*","MeshInstance3D",true,false):
		var m:=mesh.mesh.surface_get_material(0) as StandardMaterial3D
		if not m:continue
		var tag:=m.resource_name
		if tag=="Bracken":
			plant.set_shader_parameter("atlas",m.albedo_texture)
			mesh.material_override=plant
		elif tag=="WakeLight":
			optics=m
			m.shading_mode=BaseMaterial3D.SHADING_MODE_PER_PIXEL
			m.emission_enabled=true
		elif tag.begins_with("Storm_"):
			var key:=tag.trim_prefix("Storm_")
			m.albedo_texture=game.texture_from_web(key+"_c")
			var relief=game.texture_from_web(key+"_n")
			if relief:
				m.normal_enabled=true
				m.normal_texture=relief
				m.normal_scale=.65
		elif tag=="SafetyGlass" or tag=="Edge":
			mesh.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	assert(optics!=null and plant.get_shader_parameter("atlas")!=null)
	# Locate the three static material surfaces by the original exhibit origin.
	# Keep them for free exploration and swap in the articulated copy on B.
	var decay:Shader=game.shader_text("patina.gdshader")
	for mesh in game.find_children("*","MeshInstance3D",true,false):
		if room.is_ancestor_of(mesh):continue
		if mesh.position.distance_to(Vector3(19.12,-.8,-8.35))<.002:
			standing.append(mesh)
		var base:=String(mesh.name).get_slice("_",0)
		if base not in ["concrete","oak"]:continue
		var surface:=ShaderMaterial.new()
		surface.shader=decay
		surface.set_shader_parameter("base_tex",game.texture_from_web(base+"_c"))
		surface.set_shader_parameter("relief",game.texture_from_web(base+"_n"))
		surface.set_shader_parameter("bloom_tex",game.texture_from_web("moss_c"))
		surface.set_shader_parameter("timber",base=="oak")
		architecture[mesh]=surface
	assert(standing.size()==3)

func activate(on:bool):
	for part in standing:part.visible=not on
	for mesh in architecture:mesh.material_override=architecture[mesh] if on else null
	impact=false
	focus_time=0.
	wake=-1.

func update(dt:float,t:float,game):
	plant.set_shader_parameter("seconds",t)
	var u:=maxf(0.,t-1.42)
	var q:=minf(1.,u/.68)
	var brake:=.179*sin(9.2*(u-.68))*exp(-2.61*(u-.68)) if q>=1. else 0.
	nodes.Truss.rotation.x=.104+.019*sin(t*2.8)+.857*(1.-cos(q*1.571))-brake
	for j in 10:
		var f:Node3D=nodes["Shard"+str(j)]
		var release:=.31+.034*j
		var along:=.94+.2*j
		var angle:=.104+.019*sin((release+1.42)*2.8)+.857*(1.-cos(release/.68*1.571))
		var h:=4.14-.13-sin(angle)*along
		var fall:=maxf(0.,u-release)
		var land:=sqrt(2.*h/9.81)
		f.visible=u>=release
		var a:=minf(fall,land)
		var b:=maxf(0.,fall-land)
		var bounce:=maxf(0.,b*(1.15-4.905*b))
		f.position=Vector3(21.18-a*(.35+.077*j)-.13*minf(b,1.),.038+h-4.905*a*a+bounce,-7.42+cos(angle)*along+.23*a)
		f.rotation=Vector3(0,j*.83+a*3.1,minf(1.,fall/land)*PI*1.5+bounce*4.)
	var age:=t-2.67
	nodes.Spray.visible=age>0 and age<.52
	var s:=clampf(age/.52,.001,1.)
	nodes.Spray.position=Vector3(20.6,.044,-5.61)
	nodes.Spray.scale=Vector3(.5+s,maxf(.001,4*s*(1.-s)),.5+s)
	if age>=0. and not impact:
		impact=true
		game.floor_waves[4]=Vector4(20.6,-5.61,game.elapsed,1.62)
		game.wet.set_shader_parameter("wake",game.floor_waves)
	respond(dt,game)

func respond(dt:float,game):
	var v:Vector3=Vector3(19.12,.86,-8.35)-game.cam.global_position
	var dist:=maxf(.001,v.length())
	var beam:bool=game.torch.visible and -game.cam.global_basis.z.dot(v/dist)>.973 and dist<10. and game.body.position.x<19.35
	focus_time=clampf(focus_time+dt*(1. if beam else -2.),0.,.4)
	if wake<0. and (focus_time>.17 or game.restored):wake=0.
	if wake>=0.:wake+=dt
	if wake>5.3 and not beam and not game.restored:wake=-1.
	var lift:=smoothstep(0.,.82,wake) if game.restored else smoothstep(.08,.75,wake)*(1.-smoothstep(3.75,5.25,wake))
	var point:=smoothstep(.85,1.78,wake)*(1.-smoothstep(2.94,4.14,wake))
	var look:=clampf(atan2(-v.z,maxf(.01,v.x))+.15,-.86,.86)
	var reach:=point*(1.-.5*smoothstep(3.,4.,wake))
	var kick:=sin(maxf(0.,wake)*9.)*exp(-maxf(0.,wake)*2.1)*lift
	nodes.Spine.rotation=Vector3(-.13+.16*lift,.1-.29*point,.05-.085*reach)
	nodes.Neck.rotation=Vector3(.62-(.68+minf(.24,.83/dist))*lift+.17*point-.16*kick,.25+(look-.25)*lift-(look+.57)*point,.12-.15*lift)
	nodes.Shoulder.rotation=Vector3(-.25-1.11*reach,-.22*reach,-.16-.18*reach)
	nodes.Elbow.rotation=Vector3(-.62-.32*lift+.71*reach,0.,.2-.15*reach)
	nodes.OtherArm.rotation.x=.1-.17*lift
	nodes.OtherElbow.rotation.x=-.30-.36*lift
	optics.emission=Color("4bffe4") if game.restored else Color("ffac38")
	optics.emission_energy_multiplier=lift*4.*(.93+.07*sin(wake*4.8))

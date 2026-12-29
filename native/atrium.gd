extends Node3D
var body := CharacterBody3D.new()
var cam := Camera3D.new()
var hud := Label.new()
var future := Node3D.new()
var past := Node3D.new()
var bright := Node3D.new()
var sun := DirectionalLight3D.new()
var year := 2060
var restored := false
var eu := 35
var polymer := 1
var electronics := 1
var hold := 0.0
var wrist := false
var console: MeshInstance3D
var aim := RayCast3D.new()

func paint(col:String, glow:=0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color=Color(col)
	m.roughness=0.46
	m.metallic=0.22
	if glow>0:
		m.emission_enabled=true
		m.emission=Color(col)
		m.emission_energy_multiplier=glow
	return m

func shape(mesh:Mesh,pos:Vector3,m:Material,parent:Node3D=self) -> MeshInstance3D:
	var obj:=MeshInstance3D.new()
	obj.mesh=mesh
	obj.material_override=m
	parent.add_child(obj)
	obj.position=pos
	return obj

func block(p:Vector3,s:Vector3,m:Material,solid:=false) -> MeshInstance3D:
	var box:=BoxMesh.new()
	box.size=s
	var o:=shape(box,p,m)
	if solid:
		var b:=StaticBody3D.new()
		var c:=CollisionShape3D.new()
		var h:=BoxShape3D.new()
		h.size=s
		c.shape=h
		o.add_child(b)
		b.add_child(c)
	return o


var bay:=ShaderMaterial.new()
var env:=Environment.new()
var sky_shader:=ShaderMaterial.new()
var wet:=ShaderMaterial.new()
var loaded_textures:={}
var floor_waves:=PackedVector4Array()
var elapsed:=0.0
var step_timer:=0.0
var stride:=0
var lamp_mesh: Array[MeshInstance3D]=[]
var breeze:=true
var vent:=true
var fog_patches: Array[FogVolume]=[]
var rain:=GPUParticles3D.new()
var lamp:=SpotLight3D.new()
var reflective:=true

func shader_text(path:String)->Shader:
	var shader:=Shader.new()
	shader.code=FileAccess.get_file_as_string("res://"+path)
	return shader

func texture_from_web(name:String)->Texture2D:
	if loaded_textures.has(name):return loaded_textures[name]
	var path:=ProjectSettings.globalize_path("res://").path_join("../HopeTest/src/assets/"+name+".webp").simplify_path()
	if !FileAccess.file_exists(path):return null
	var image:=Image.new()
	if image.load_webp_from_buffer(FileAccess.get_file_as_bytes(path))!=OK:return null
	image.generate_mipmaps()
	var result:=ImageTexture.create_from_image(image)
	loaded_textures[name]=result
	return result

func import_browser_atrium():
	var bytes:=FileAccess.get_file_as_bytes("res://atrium.bin").decompress_dynamic(100000000,FileAccess.COMPRESSION_GZIP)
	var doc:=GLTFDocument.new()
	var state:=GLTFState.new()
	if bytes.is_empty() or doc.append_from_buffer(bytes,"res://",state)!=OK:
		push_error("Missing or unreadable atrium.bin")
		return
	var root=doc.generate_scene(state)
	add_child(root)
	var a=root.find_child("Before",true,false)
	var b=root.find_child("After",true,false)
	assert(a!=null and b!=null)
	a.reparent(past)
	b.reparent(future)
	wet.shader=shader_text("stone.gdshader")
	wet.set_shader_parameter("slab",texture_from_web("floor_c"))
	wet.set_shader_parameter("relief",texture_from_web("floor_n"))
	for i in 5:floor_waves.append(Vector4(0,0,-10,0))
	wet.set_shader_parameter("wake",floor_waves)
	var count:=0
	for obj in find_children("*","MeshInstance3D",true,false):
		var item:=obj as MeshInstance3D
		if !item.mesh or !item.mesh.get_surface_count():continue
		var m:=item.mesh.surface_get_material(0) as StandardMaterial3D
		count+=1
		if item.name.begins_with("floor_"):
			item.layers=2
			item.material_override=wet
			continue
		if !m:continue
		if m.resource_name.begins_with("repair"):lamp_mesh.append(item)
		var base:=String(item.name).get_slice("_",0)
		if base in ["oak","steel","cloth","concrete"]:
			if base=="steel":base="metal"
			m.albedo_texture=texture_from_web(base+"_c")
			var normal:=texture_from_web(base+"_n")
			if normal:
				m.normal_enabled=true
				m.normal_texture=normal
				m.normal_scale=.72
	print("Browser meshes ",count," · circuits ",lamp_mesh.size())
	assert(count>80)

# Leaf clusters use one instanced draw per plant. Keep the route to the lamp clear.
func grow(p:Vector3,height:float,parent:Node3D):
	var bark:=paint("423833")
	var stem:=CylinderMesh.new()
	stem.top_radius=.017
	stem.bottom_radius=.064
	stem.height=height*.8
	shape(stem,p+Vector3.UP*height*.4,bark,parent)
	var group:=MultiMeshInstance3D.new()
	var bunch:=MultiMesh.new()
	bunch.transform_format=MultiMesh.TRANSFORM_3D
	bunch.use_colors=true
	var leaf:=PlaneMesh.new()
	leaf.size=Vector2(.064,.142)
	leaf.subdivide_width=1
	leaf.subdivide_depth=4
	var green:=paint("9db376")
	green.cull_mode=BaseMaterial3D.CULL_DISABLED
	green.vertex_color_use_as_albedo=true
	green.roughness=.54
	green.metallic=0.
	# Taper and fold the blade along its midrib. Vary clusters by branch.
	var arrays:=leaf.get_mesh_arrays()
	var vertices:PackedVector3Array=arrays[Mesh.ARRAY_VERTEX]
	for i in vertices.size():
		var z:=vertices[i].z/.071
		vertices[i].x*=maxf(.02,1.-z*z)
		vertices[i].y=abs(vertices[i].x)*.41+.012*z*z
	arrays[Mesh.ARRAY_VERTEX]=vertices
	var blade:=ArrayMesh.new()
	blade.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	blade.surface_set_material(0,green)
	bunch.mesh=blade
	bunch.instance_count=2350
	for k in bunch.instance_count:
		var theta:=randf()*TAU
		var r:=randf_range(.04,.77)
		var dy:=randf_range(-.83,.81)
		r*=(1.-abs(dy*.78))*(1.+.21*sin(4.*theta+dy*3.))
		var offset:=Vector3(cos(theta)*r,dy*.4*height,sin(theta)*r)
		bunch.set_instance_transform(k,Transform3D(Basis.from_euler(Vector3(randf_range(-1.,1.),theta,randf_range(-1.,1.))),offset))
		bunch.set_instance_color(k,Color(.31,.59,.22)*randf_range(.12,.93))
	group.multimesh=bunch
	parent.add_child(group)
	group.position=p+Vector3.UP*height*.77

func solid_at(p:Vector3,s:Vector3):
	var fixed:=StaticBody3D.new()
	var col:=CollisionShape3D.new()
	var box:=BoxShape3D.new()
	box.size=s
	col.shape=box
	fixed.add_child(col)
	add_child(fixed)
	fixed.position=p

# SSIL handles local colour transfer. These diffuse-only lights carry the
# offscreen spill from the broken bay, the case and the two work lamps.
var sea_air:=FogVolume.new()
var bank:=ShaderMaterial.new()
var spill:=Node3D.new()
var work_spill:=Node3D.new()
var drift:=0.
var extract:=0.
var lamp_blend:=0.
func indirect(parent:Node3D,at:Vector3,tint:Color,energy:float,radius:float):
	var bounce:=OmniLight3D.new()
	parent.add_child(bounce)
	bounce.position=at
	bounce.light_color=tint
	bounce.light_energy=energy
	bounce.omni_range=radius
	bounce.omni_attenuation=1.15
	bounce.light_specular=0.
	bounce.light_volumetric_fog_energy=.11
	bounce.light_indirect_energy=0.
# Camera reflected in the floor plane at Y=0. Only world geometry is in
# layer one. Layer two excludes the scanner and reflective tiles from this pass.
var pool_view:=SubViewport.new()
var pool_cam:=Camera3D.new()
func setup_reflections():
	var weather=Image.create_from_data(512,512,false,Image.FORMAT_RGBA8,FileAccess.get_file_as_bytes("res://weather.bin"))
	weather.generate_mipmaps()
	var pattern=ImageTexture.create_from_image(weather)
	sky_shader.set_shader_parameter("weather",pattern)
	wet.set_shader_parameter("weather",pattern)
	# The source glazing uses a cutout mask for salt streaks. In the native
	# lighting pass keep the glass continuous and vary its roughness instead.
	var pane:=ShaderMaterial.new()
	pane.shader=shader_text("glazing.gdshader")
	pane.set_shader_parameter("weather",pattern)
	pane.set_shader_parameter("dirt",texture_from_web("moss_c"))
	for item in future.find_children("*","MeshInstance3D",true,false):
		if not item.name.begins_with("fixture_"):continue
		var b:AABB=item.global_transform*item.get_aabb()
		if b.position.z < -13.8 and b.size.z < .01 and b.size.y>3. and b.size.x>1.:
			item.material_override=pane
	for part in rig.grip.find_children("*","GeometryInstance3D",true,false):part.layers=2
	pool_view.render_target_update_mode=SubViewport.UPDATE_DISABLED
	pool_view.size=Vector2i(832,468)
	pool_view.disable_3d=false
	pool_view.gui_disable_input=true
	add_child(pool_view)
	pool_view.add_child(pool_cam)
	pool_cam.cull_mask=1
	pool_cam.near=.18
	var auxiliary:=Environment.new()
	auxiliary.sky=env.sky
	auxiliary.background_mode=Environment.BG_SKY
	auxiliary.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	auxiliary.ambient_light_color=Color("82afdb")
	auxiliary.ambient_light_energy=.235
	auxiliary.fog_enabled=true
	auxiliary.fog_density=.018
	auxiliary.fog_light_color=Color("658ab2")
	auxiliary.fog_light_energy=.35
	auxiliary.fog_sky_affect=.09
	auxiliary.tonemap_mode=Environment.TONE_MAPPER_ACES
	pool_cam.environment=auxiliary
	wet.set_shader_parameter("pool",pool_view.get_texture())
func sync_pool():
	var active:=blackout and reflective and cam.global_position.y>.25 and cam.global_basis.z.y>-.5
	wet.set_shader_parameter("pool_active",active)
	pool_view.render_target_update_mode=SubViewport.UPDATE_ALWAYS if active else SubViewport.UPDATE_DISABLED
	if !active:return
	var extent:=get_viewport().get_visible_rect().size
	var size:=Vector2i(extent*minf(.69,1152./maxf(extent.x,1.))).max(Vector2i(32,32))
	if pool_view.size!=size:pool_view.size=size
	pool_cam.fov=cam.fov
	var reflect_y:=Vector3(1.,-1.,1.)
	var basis3:=cam.global_basis
	pool_cam.global_transform=Transform3D(Basis(basis3.x*reflect_y,-basis3.y*reflect_y,basis3.z*reflect_y),cam.global_position*reflect_y)

func setup_mist():
	future.add_child(spill)
	spill.visible=false
	spill.add_child(work_spill)
	bank.shader=shader_text("tide.gdshader")
	spill.add_child(sea_air)
	sea_air.size=Vector3(37.,12.,22.)
	sea_air.position=Vector3(14.,3.8,-7.)
	sea_air.material=bank
	indirect(spill,Vector3(22.84,3.8,-5.7),Color("87c5ff"),2.25,10.)
	indirect(spill,Vector3(18.9,.63,-7.95),Color("89c6e7"),.51,4.7)
	indirect(spill,Vector3(16.55,.56,-9.6),Color("ff682e"),.24,2.95)
	indirect(work_spill,Vector3(10.21,2.1,-12.24),Color("ffb355"),1.9,6.4)
	indirect(work_spill,Vector3(16.38,1.03,-9.38),Color("ffb163"),1.85,6.9)
	indirect(work_spill,Vector3(5.3,2.4,-12.1),Color("ffc382"),2.9,8.5)
	indirect(work_spill,Vector3(8.35,1.38,-9.6),Color("ffbb75"),.8,5.1)
	indirect(work_spill,Vector3(3.21,1.21,-7.2),Color("ffb366"),2.1,7.)
func night_optics(on:bool):
	spill.visible=on
	work_spill.visible=false
	drift=0.
	extract=0.
	lamp_blend=0.
	for f in fog_patches:f.visible=!on
	sun.light_specular=.075 if on else 1.
	torch.light_specular=.26 if on else 1.
	torch.light_volumetric_fog_energy=.86 if on else .72
	exhibit_spot.light_specular=.28 if on else 1.
	exhibit_spot.light_volumetric_fog_energy=1.6 if on else 4.2
	env.volumetric_fog_temporal_reprojection_amount=.59 if on else .72
	env.volumetric_fog_anisotropy=.34 if on else .29
	env.volumetric_fog_sky_affect=1.
	env.fog_enabled=on
	env.fog_light_color=Color("86a4be")
	env.fog_light_energy=.41
	env.fog_sky_affect=.12
	env.fog_density=.0037
	env.fog_height=1.1
	env.fog_height_density=.006
	env.fog_sun_scatter=.08
	env.adjustment_enabled=on
	env.adjustment_contrast=1.025
	env.adjustment_saturation=.89
	env.adjustment_brightness=1.015
	get_viewport().screen_space_aa=Viewport.SCREEN_SPACE_AA_FXAA if on else Viewport.SCREEN_SPACE_AA_DISABLED
	env.ssil_radius=3.45 if on else 2.1
	env.ssil_intensity=1.43 if on else .81
	env.ssr_max_steps=64 if on else 48
	env.glow_intensity=.61 if on else .47
	env.reflected_light_source=Environment.REFLECTION_SOURCE_DISABLED if on else Environment.REFLECTION_SOURCE_BG
	update_mist(0.)
	sync_pool()
func update_mist(dt:float):
	drift+=dt*(.63 if breeze else .083)
	extract=lerpf(extract,1. if vent and restored else 0.,1.-exp(-dt*1.05))
	lamp_blend=lerpf(lamp_blend,1. if restored else 0.,1.-exp(-dt*4.))
	work_spill.visible=restored and blackout
	bank.set_shader_parameter("time_s",elapsed)
	bank.set_shader_parameter("drift",drift)
	bank.set_shader_parameter("power",lamp_blend)
	bank.set_shader_parameter("extract",extract)
	wet.set_shader_parameter("return_light",lamp_blend)

func setup_weather():
	sky_shader.shader=shader_text("bay.gdshader")
	var sky:=Sky.new()
	sky.sky_material=sky_shader
	env.sky=sky
	env.background_mode=Environment.BG_SKY
	env.tonemap_mode=Environment.TONE_MAPPER_ACES
	env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	env.ssao_enabled=true
	env.ssao_radius=.72
	env.ssao_intensity=2.3
	env.ssil_enabled=true
	env.ssil_radius=2.1
	env.ssil_intensity=.81
	env.volumetric_fog_anisotropy=.29
	env.volumetric_fog_temporal_reprojection_amount=.72
	env.ssr_enabled=true
	env.ssr_max_steps=48
	env.glow_enabled=true
	env.glow_intensity=.47
	env.volumetric_fog_enabled=true
	env.volumetric_fog_length=30.
	env.volumetric_fog_density=.004
	env.volumetric_fog_detail_spread=1.5
	var world:=WorldEnvironment.new()
	world.environment=env
	add_child(world)
	sun.shadow_enabled=true
	sun.directional_shadow_max_distance=45
	sun.light_angular_distance=.85
	sun.position=Vector3(26,4.07,-3.6)
	sun.look_at(Vector3(0,1.3,-7),Vector3.UP)
	# Gallery heads hang directly above both turntable rails.
	for i in 3:
		var spot:=SpotLight3D.new()
		var cold:=i==2
		if cold:exhibit_spot=spot
		var y:=8.6 if i==0 else 3.9
		(future if cold else past).add_child(spot)
		spot.position=Vector3(22.64,7.15,-7.55) if cold else Vector3(20.24,5.30,-y)
		var aim_at:=Vector3(19.04,.05,-8.4) if cold else Vector3(20.6 if i==0 else 21.2,.43,-y)
		spot.look_at(aim_at,Vector3.UP)
		spot.light_color=Color("acdfff" if cold else "ffebc3")
		spot.spot_angle=14.5 if cold else 19.
		spot.spot_range=10. if cold else 7.
		spot.light_energy=24. if cold else 14.
		spot.light_volumetric_fog_energy=4.2 if cold else 2.8
		spot.shadow_enabled=true
		spot.shadow_normal_bias=.018
	for j in 8:
		var f:=FogVolume.new()
		f.size=Vector3(7,1.72,5)
		f.shape=RenderingServer.FOG_VOLUME_SHAPE_ELLIPSOID
		var m:=FogMaterial.new()
		m.albedo=Color("96afbf")
		m.edge_fade=2.
		f.material=m
		future.add_child(f)
		fog_patches.append(f)
	future.add_child(rain)
	rain.amount=4800
	rain.lifetime=1.
	rain.preprocess=1.
	rain.position=Vector3(15,7.5,-5.7)
	rain.visibility_aabb=AABB(Vector3(-16,-11,-7),Vector3(31,13,16))
	var process:=ParticleProcessMaterial.new()
	process.emission_shape=ParticleProcessMaterial.EMISSION_SHAPE_BOX
	process.emission_box_extents=Vector3(10,.2,5.1)
	process.gravity=Vector3(-1,-6,.24)
	process.direction=Vector3(-.12,-1,.03)
	process.spread=3
	process.initial_velocity_min=5.
	process.initial_velocity_max=6.
	rain.process_material=process
	var line:=BoxMesh.new()
	line.size=Vector3(.0016,.067,.0016)
	var drops:=paint("bbd9ed",.18)
	drops.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
	drops.albedo_color.a=.29
	line.material=drops
	rain.draw_pass_1=line
	bright.add_child(lamp)
	lamp.position=Vector3(17.39,1.73,-10.9)
	lamp.look_at(Vector3(17.07,1.04,-10.72),Vector3.UP)
	lamp.spot_range=4.8
	lamp.spot_angle=47
	lamp.light_color=Color("ffb556")
	lamp.light_energy=5.
	lamp.light_volumetric_fog_energy=5.
	lamp.shadow_enabled=true
	for p in [Vector3(17.35,1.37,-10.12),Vector3(2.2,1.68,-7)]:
		var glow:=OmniLight3D.new()
		bright.add_child(glow)
		glow.position=p
		glow.light_color=Color("ffc483")
		glow.light_energy=2.
		glow.light_specular=.28
		glow.light_volumetric_fog_energy=.53
		glow.omni_range=5.

# A free-rolling service cart in the storm study. Test the next swept
# position against the same walls and plinths that stop the player.
var cart:=AnimatableBody3D.new()
var pushing:=false
var trail:=PackedVector4Array()
var wheel_step:=0
var last_axle:=Vector3.ZERO
func assemble_cart():
	future.add_child(cart)
	cart.sync_to_physics=false
	cart.position=Vector3(14.9,0,-3.35)
	cart.rotation.y=-PI/2.
	last_axle=cart.position
	var hit:=CollisionShape3D.new()
	var hull:=BoxShape3D.new()
	hull.size=Vector3(.78,.93,1.08)
	hit.shape=hull
	hit.position.y=.57
	cart.add_child(hit)
	var frame:=paint("393e42")
	var grip:=paint("132128")
	var bronze:=paint("b77a41")
	var tray:=paint("556b72")
	for h in [.22,.73]:
		var deck:=BoxMesh.new()
		deck.size=Vector3(.76,.064,1.04)
		shape(deck,Vector3(0,h,0),tray,cart)
		for side in [-1,1]:
			var edge:=BoxMesh.new()
			edge.size=Vector3(.037,.08,1.04)
			shape(edge,Vector3(.36*side,h+.052,0),bronze,cart)
	for x in [-.31,.31]:
		for z in [-.43,.43]:
			var wheel:=CylinderMesh.new()
			wheel.top_radius=.105
			wheel.bottom_radius=.105
			wheel.height=.083
			shape(wheel,Vector3(x,.107,z),grip,cart).rotation.z=PI/2.
			var leg:=BoxMesh.new()
			leg.size=Vector3(.045,.6 if z<0. else .92,.045)
			shape(leg,Vector3(x,.46 if z<0. else .62,z),frame,cart)
	var handle:=CylinderMesh.new()
	handle.top_radius=.034
	handle.bottom_radius=.034
	handle.height=.72
	shape(handle,Vector3(0,1.08,.43),grip,cart).rotation.z=PI/2.
	for j in 4:trail.append(Vector4(0,0,-10,0))
	wet.set_shader_parameter("tracks",trail)

func release_cart():
	pushing=false
	body.remove_collision_exception_with(cart)
	cart.remove_collision_exception_with(body)

func move_cart(delta:Vector3):
	var motion:=Vector3(delta.x,0,delta.z)
	var next:=cart.position+motion
	if next.x<.75 or next.x>24.25 or next.z>-.75 or next.z< -13.25 or cart.test_move(cart.global_transform,motion):
		return false
	cart.position=next
	if last_axle.distance_to(next)>.11:
		last_axle=next
		for side in [-1.,1.]:
			var at:=cart.to_global(Vector3(side*.31,0.,.42))
			trail[wheel_step%4]=Vector4(at.x,at.z,elapsed,1.)
			wheel_step+=1
		wet.set_shader_parameter("tracks",trail)
	return true

# Flashlight direction follows the view. The camera is offset from the
# emitting lens, so objects cast visible moving shadows across the room.
var torch:=SpotLight3D.new()
var blackout:=false
var driver_found:=false
var recovered:=false
var scan:=0.
var case_pos:=Vector3(16.62,.79,-10.26)
var rig=preload("res://hardware.gd").new()
var cable:Node3D
var console_display:MeshInstance3D
var exhibit_spot:SpotLight3D
var stored:Dictionary={}

func setup_torch():
	cam.add_child(torch)
	torch.position=Vector3(.32,-.21,-.06)
	torch.rotation=Vector3(.036,.054,0.)
	torch.spot_angle=25.
	torch.spot_angle_attenuation=1.6
	torch.spot_range=23.
	torch.light_energy=38.
	torch.light_color=Color("ffebcc")
	torch.light_volumetric_fog_energy=.72
	torch.shadow_enabled=true
	torch.shadow_normal_bias=.018
	torch.visible=false
	future.add_child(rig)
	rig.setup(cam,self)
	cable=rig.pieces.Cable

func start_blackout():
	if !blackout:
		stored={"restored":restored,"eu":eu,"polymer":polymer,"parts":electronics}
	blackout=true
	driver_found=false
	recovered=false
	scan=0.
	eu=35
	polymer=1
	electronics=0
	restored=false
	set_era(2280)
	torch.visible=false
	body.position=Vector3(11.7,1,-5.1)
	body.rotation.y=-PI/2+.522
	cam.rotation.x=-.036
	console.visible=false
	console_display.visible=false
	rig.stop()
	rig.ruin.activate(true)
	rig.update_rig(0.,self)
	env.ambient_light_color=Color("82afdb")
	env.ambient_light_energy=.235
	env.tonemap_exposure=.98
	sun.light_color=Color("90c5fc")
	sun.light_energy=.38
	exhibit_spot.light_energy=10.
	torch.light_energy=15.
	torch.spot_angle=30.
	torch.spot_angle_attenuation=3.45
	env.volumetric_fog_density=.0113
	night_optics(true)
	sky_shader.set_shader_parameter("blackout",1.)
	wet.set_shader_parameter("blackout",1.)

func leave_blackout():
	if !blackout:return
	blackout=false
	restored=stored.restored
	eu=stored.eu
	polymer=stored.polymer
	electronics=stored.parts
	torch.visible=false
	rig.stop()
	console.visible=true
	console_display.visible=true
	torch.light_energy=38.
	torch.spot_angle=25.
	torch.spot_angle_attenuation=1.6
	sky_shader.set_shader_parameter("blackout",0.)
	wet.set_shader_parameter("blackout",0.)
	exhibit_spot.light_energy=24.
	env.tonemap_exposure=1.
	night_optics(false)

func can_see_driver()->bool:
	var delta:=case_pos-cam.global_position
	if delta.length()>8.5 or delta.z>=0. or -cam.global_basis.z.dot(delta.normalized())<.974:return false
	var ray:=PhysicsRayQueryParameters3D.create(cam.global_position,case_pos,1,[body.get_rid()])
	return get_world_3d().direct_space_state.intersect_ray(ray).is_empty()

func search_driver(dt:float):
	if !blackout or recovered:return
	var lit:=torch.visible and can_see_driver()
	if !driver_found:
		scan=clamp(scan+dt*(1.6 if lit else -2.2),0.,1.)
		driver_found=scan>=1.

func take_driver()->bool:
	if !blackout or !driver_found or recovered or cam.global_position.distance_to(case_pos)>2.85 or !can_see_driver():return false
	recovered=true
	electronics=1
	cable.visible=true
	return true

func _ready():
	seed(2060)
	add_child(preload("res://browser_review.gd").new())
	for n in [future,past,bright,sun,body]: add_child(n)
	import_browser_atrium()
	setup_weather()
	setup_mist()
	assemble_cart()
	setup_torch()
	setup_reflections()
	grow(Vector3(23.86,.7,-13.1),2.85,self)
	grow(Vector3(22.8,.12,-10.65),1.6,future)
	grow(Vector3(19.86,.2,-12.1),2.1,future)
	solid_at(Vector3(12.5,-.15,-7),Vector3(25,.30,14))
	solid_at(Vector3(16.6,.52,-11.78),Vector3(4.7,1.04,2.1))
	for p in [Vector3(20.6,.21,-8.6),Vector3(21.2,.21,-3.9)]:
		solid_at(p,Vector3(2.24,.42,2.24))
	solid_at(Vector3(13.6,.4,-13),Vector3(1.5,.8,1.4))
	for p in [Vector3(19.2,.51,-9.3),Vector3(20,.51,-3.2)]:
		solid_at(p,Vector3(.26,1.,.26))
	var steel:=paint("222835")
	bay.shader=shader_text("sea.gdshader")
	bay.set_shader_parameter("water",texture_from_web("sea_n"))
	block(Vector3(330,-5,-5),Vector3(607,.25,705),bay)
	var city:=paint("485062")
	city.roughness=.93
	city.metallic=0
	for j in 180:
		var h:=3.+pow(randf(),3.)*24.
		var pos:=Vector3(randf_range(345.,486.),-5.+h*.5,randf_range(-139.,125.))
		var width:=randf_range(2.,6.)
		block(pos,Vector3(width,h,4.),city).reparent(past)
		if h>16.:
			block(pos+Vector3.UP*h*.48,Vector3(width*.65,4.,2.),city).reparent(past)
			block(pos+Vector3.UP*h*.6,Vector3(.32,6.,.32),city).reparent(past)
		if j%3!=0:
			block(pos-Vector3.UP*h*.25,Vector3(width,h*.55,3.8),city).reparent(future)
	console=block(Vector3(2,.76,-7),Vector3(.33,1.52,.38),steel,true)
	console_display=block(Vector3(2.17,1.3,-7),Vector3(.02,.27,.25),paint("82d2ee",2))
	var col:=CollisionShape3D.new()
	col.shape=CapsuleShape3D.new()
	body.add_child(col)
	body.position=Vector3(11.7,1,-5.1)
	body.rotation.y=-PI/2+.522
	body.add_child(cam)
	cam.position.y=0.65
	cam.fov=52
	cam.rotation.x=.024
	cam.add_child(aim)
	aim.target_position=Vector3(0,0,-2.5)
	aim.add_exception(body)
	var layer:=CanvasLayer.new()
	add_child(layer)
	layer.add_child(hud)
	hud.position=Vector2(36,32)
	hud.add_theme_font_size_override("font_size",19)
	hud.add_theme_constant_override("outline_size",7)
	hud.add_theme_color_override("font_outline_color",Color("111a27"))
	var dot:=Label.new()
	layer.add_child(dot)
	dot.text="+"
	dot.position=Vector2(634,348)
	if not OS.has_feature('headless') and OS.get_cmdline_user_args().is_empty(): Input.mouse_mode=Input.MOUSE_MODE_CAPTURED
	set_era(2060)

func set_era(value:int):
	if value==2060:leave_blackout()
	release_cart()
	cart.visible=value==2280
	cart.collision_layer=1 if value==2280 else 0
	cart.collision_mask=1 if value==2280 else 0
	for j in 4:trail[j]=Vector4(0,0,-10,0)
	wet.set_shader_parameter("tracks",trail)
	year=value
	hold=0
	past.visible=year==2060
	future.visible=!past.visible
	bright.visible=past.visible or restored
	sun.light_color=Color("ffcc83" if past.visible else "a4c6dc")
	sun.light_energy=2.6 if past.visible else .54
	env.ambient_light_color=Color("c4b8ac" if past.visible else "829baa")
	env.ambient_light_energy=.79 if past.visible else .47
	env.volumetric_fog_density=.0038 if past.visible else .011
	env.volumetric_fog_albedo=Color("edc599" if past.visible else "a0baca")
	sun.light_volumetric_fog_energy=.96 if past.visible else .44
	wet.set_shader_parameter("trace_map",texture_from_web("trace"+str(year)))
	sky_shader.set_shader_parameter("clouds",texture_from_web("sky_arrive" if past.visible else "sky_squall2280"))
	bay.set_shader_parameter("age",0. if past.visible else 1.)
	sky_shader.set_shader_parameter("age",0. if past.visible else 1.)
	wet.set_shader_parameter("age",0. if past.visible else 1.)
	for j in 5:floor_waves[j]=Vector4(0,0,-10,0)
	wet.set_shader_parameter("wake",floor_waves)
	update_lamps()

func update_lamps():
	var live:=year==2280 and restored
	for fixture in lamp_mesh:fixture.visible=live
	lamp.visible=live
	wet.set_shader_parameter("power",1. if live else 0.)

func _process(dt):
	elapsed+=dt
	if blackout:
		update_mist(dt)
		sync_pool()
		sky_shader.set_shader_parameter("sky_time",40.+elapsed)
		rig.update_rig(dt,self)
		torch.light_energy=clampf(2.3+minf(cam.global_position.distance_to(Vector3(2,1.45,-7)),cam.global_position.distance_to(case_pos))*1.72,5.4,14.4)
		wet.set_shader_parameter("cable_live",.18 if restored else 1. if recovered else 0.)
	wet.set_shader_parameter("seconds",elapsed)
	for i in (0 if blackout else fog_patches.size()):
		var f:=fog_patches[i]
		var advect:=.35 if breeze else .06
		f.position=Vector3(24.-fmod(i*2.7+elapsed*advect,14.),.12,-2.1-1.42*i+sin(i+elapsed*.5))
		f.material.density=lerp(f.material.density,(.18 if breeze else .037)*(.55 if vent and restored else 1.),min(1.,dt*1.7))
	if body.velocity.length_squared()>4.5 and year==2280:
		step_timer-=dt
		if step_timer<=0.:
			step_timer=.36
			floor_waves[stride%5]=Vector4(body.position.x,body.position.z,elapsed,1.)
			wet.set_shader_parameter("wake",floor_waves)
			stride+=1

func repair():
	if year!=2280 or restored or eu<15 or polymer<1 or electronics<1: return
	eu-=15
	polymer-=1
	electronics-=1
	restored=true
	bright.show()
	update_lamps()
	if blackout:work_spill.visible=true

func _unhandled_input(e):
	if e.is_action_pressed("ui_cancel"): Input.mouse_mode=Input.MOUSE_MODE_VISIBLE
	if e is InputEventMouseButton and e.pressed: Input.mouse_mode=Input.MOUSE_MODE_CAPTURED
	if Input.mouse_mode!=Input.MOUSE_MODE_CAPTURED: return
	if e is InputEventMouseMotion:
		body.rotate_y(-e.relative.x*0.002)
		cam.rotation.x=clamp(cam.rotation.x-e.relative.y*0.002,-1.45,1.45)
	if e is InputEventKey and e.pressed and not e.echo:
		if e.keycode==KEY_F:torch.visible=!torch.visible
		if e.keycode==KEY_B:start_blackout()
		if e.keycode==KEY_E and year==2280:
			if !pushing and take_driver():return
			if pushing:release_cart()
			elif aim.get_collider()==cart:
				pushing=true
				body.add_collision_exception_with(cart)
				cart.add_collision_exception_with(body)
		if e.keycode==KEY_T: set_era(2280 if year==2060 else 2060)
		if e.keycode==KEY_M: wrist=!wrist
		if e.keycode==KEY_J:breeze=!breeze
		if e.keycode==KEY_K:vent=!vent
		if e.keycode==KEY_V:env.volumetric_fog_enabled=!env.volumetric_fog_enabled
		if e.keycode==KEY_Q:
			reflective=!reflective
			env.ssr_enabled=reflective
			env.ssil_enabled=reflective
			get_viewport().scaling_3d_scale=1.0 if reflective else .8

func _physics_process(dt):
	var v:=Vector3.ZERO
	var active:=Input.mouse_mode==Input.MOUSE_MODE_CAPTURED
	if active:
		v.x=float(Input.is_key_pressed(KEY_D))-float(Input.is_key_pressed(KEY_A))
		v.z=float(Input.is_key_pressed(KEY_S))-float(Input.is_key_pressed(KEY_W))
	advance_player(dt,v,active,Input.is_key_pressed(KEY_E),Input.is_key_pressed(KEY_SHIFT))

func advance_player(dt:float,v:Vector3,active:bool,using_part:bool,running:bool):
	body.velocity=body.basis*v.normalized()*(6. if running else 3.5)
	body.velocity.y=-2
	var before:=body.position
	body.move_and_slide()
	if pushing and !move_cart(body.position-before):
		body.position=before
		body.velocity=Vector3.ZERO
	body.position.x=clamp(body.position.x,.48,24.51)
	body.position.z=clamp(body.position.z,-13.51,-.49)
	if active:search_driver(dt)
	var target:=!pushing and (!blackout or recovered) and aim.get_collider()==console.get_child(0)
	hold=hold+dt if active and target and year==2280 and using_part else 0.0
	if hold>=0.35: repair()
	hud.text="HOPE    /    ATRIUM    /    "+str(year)+"\nT  switch era     M  wrist     Q  quality     Esc  cursor\nJ  draft     K  fan     V  mist     F  flashlight     B  blackout"
	if wrist: hud.text+="\nPower   %d EU     Polymer   %d     Electronics   %d"%[eu,polymer,electronics]
	if year==2280:
		if pushing:hud.text+="\nE   /   Release cart"
		elif aim.get_collider()==cart:hud.text+="\nE   /   Take cart"
		elif blackout and !driver_found:
			hud.text+="\nF   /   Shine the flashlight on the striped case at reception   %d%%"%int(scan*100)
		elif blackout and !recovered:
			hud.text+="\nE   /   Take the driver from the striped case"
		elif blackout and !restored and !target:
			hud.text+="\nFollow the amber cable to the west work light"
		elif restored: hud.text+="\nOptional   /   Atrium lights restored"
		elif target: hud.text+="\nHold E   /   Restore lighting   %d%%   /   15 EU + 1 polymer + 1 electronics"%int(hold/0.35*100)
		elif wrist: hud.text+="\nOptional   /   Inspect the illuminated console on the west wall"

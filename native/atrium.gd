extends Node3D
var body := CharacterBody3D.new()
var cam := Camera3D.new()
var hud := Label.new()
var future := Node3D.new()
var past := Node3D.new()
var bright := Node3D.new()
var sun := DirectionalLight3D.new()
var sky_mat := ProceduralSkyMaterial.new()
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


func _ready():
	seed(2060)
	for n in [future,past,bright,sun,body]: add_child(n)
	var world:=WorldEnvironment.new()
	var env:=Environment.new()
	var sky:=Sky.new()
	sky.sky_material=sky_mat
	env.sky=sky
	env.background_mode=Environment.BG_SKY
	env.tonemap_mode=Environment.TONE_MAPPER_FILMIC
	env.ssao_enabled=true
	env.glow_enabled=true
	env.glow_intensity=0.65
	env.fog_enabled=true
	env.fog_density=0.0016
	env.fog_light_color=Color("abbac5")
	world.environment=env
	add_child(world)
	sun.rotation_degrees=Vector3(-9,161,0)
	sun.shadow_enabled=true
	var steel:=paint("24323b")
	var stone:=paint("a49e8c")
	var wood:=paint("89502f")
	var warm:=paint("ffbb63",3)
	var blue:=paint("80e5ee",2)
	var glass:=paint("80c5df")
	glass.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
	glass.albedo_color.a=0.1
	# Local -Z is east, X is south. The bay is beyond the east glass.
	block(Vector3(0,-0.18,-12.5),Vector3(14,0.3,25),steel,true)
	for x in 7:
		for z in 13:
			block(Vector3(x*2-6, -0.035,-z*2),Vector3(1.982,0.07,1.982),paint(["888680","93918a","838681"].pick_random()))
	for side in [-1,1]:
		block(Vector3(side*7,4,-12.5),Vector3(0.18,8,25),stone)
		for j in 52:
			block(Vector3(side*6.86,3.8,-j*0.48),Vector3(0.2,7.6,0.32),wood)
		for j in 5:
			var p:=Vector3(side*5.9,3.95,-3-j*5)
			block(p,Vector3(0.5,8.35,0.66),stone,true).rotation.z=side*0.27
			block(p+Vector3(-side*0.6,3.44,0),Vector3(0.07,0.08,4.8),warm).reparent(bright)
		for j in 3:
			var l:=OmniLight3D.new()
			bright.add_child(l)
			l.position=Vector3(side*4,4,-4-j*8)
			l.light_color=Color("ffd19b")
			l.omni_range=9
			l.light_energy=3
	for i in 9:
		block(Vector3(0,7.9,-i*3),Vector3(14,0.22,0.18),steel)
	for i in 8:
		block(Vector3(-7+i*2,4,-25),Vector3(0.1,8,0.16),steel)
		block(Vector3(-7+i*2,8,-12.5),Vector3(0.08,0.09,25),steel)
	block(Vector3(0,4,-25),Vector3(14,8,0.04),glass).reparent(past)
	block(Vector3(0,8.1,-12.5),Vector3(14,0.06,25),glass)
	block(Vector3(0,4,0),Vector3(14,8,0.2),wood)
	block(Vector3(0,5,-2),Vector3(14,0.32,4),stone)
	block(Vector3(0,0.6,-3),Vector3(7,1.2,1.1),wood,true)
	block(Vector3(0,1.22,-3),Vector3(7.2,0.08,1.2),stone)
	var logo:=Label3D.new()
	logo.text="H  O  P  E    /    2060"
	logo.rotation.y=PI
	logo.font_size=106
	logo.position=Vector3(0,3,-0.2)
	add_child(logo)
	block(Vector3(0,-60,-290),Vector3(1500,1,1400),paint("32627a"))
	for j in 80:
		var h:=randf_range(24,110)
		var pos:=Vector3(randf_range(-220,220),-60+h/2,-randf_range(180,340))
		block(pos,Vector3(10,h,12),steel).reparent(past)
		block(pos+Vector3(0,h/2,0),Vector3(9,0.6,10),warm).reparent(past)
		if j%9==0:
			block(pos-Vector3.UP*24,Vector3(10,h,12),steel).reparent(future)
	for i in 200:
		var leaf:=SphereMesh.new()
		var vine:=shape(leaf,Vector3([-1,1].pick_random()*randf_range(4.6,6.7),randf_range(6.7,8),randf_range(-24,-2)),paint(["375545","58724a","869745"].pick_random()),future)
		vine.scale=Vector3(0.28,randf_range(0.5,3),0.34)
		vine.rotation.z=randf_range(-0.45,0.45)
	for i in 45:
		var moss:=shape(SphereMesh.new(),Vector3(randf_range(-6,6),0,-randf_range(1,24)),paint("526342"),future)
		moss.scale=Vector3(randf_range(0.4,2),0.08,randf_range(1,4))
	console=block(Vector3(0,0.79,-13),Vector3(1.3,1.58,0.72),steel,true)
	block(Vector3(0,1.32,-12.63),Vector3(1,0.34,0.04),blue)
	var signboard:=Label3D.new()
	signboard.text="L1   /   LIGHTS"
	signboard.modulate=Color("122533")
	signboard.position=Vector3(0,1.32,-12.59)
	signboard.font_size=31
	add_child(signboard)
	var col:=CollisionShape3D.new()
	col.shape=CapsuleShape3D.new()
	body.add_child(col)
	body.position=Vector3(0,1,-8)
	body.add_child(cam)
	cam.position.y=0.65
	cam.fov=70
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
	Input.mouse_mode=Input.MOUSE_MODE_CAPTURED
	set_era(2060)

func set_era(value:int):
	year=value
	hold=0
	past.visible=year==2060
	future.visible=!past.visible
	bright.visible=past.visible or restored
	sun.light_color=Color("ffb472" if past.visible else "a4c6dc")
	sun.light_energy=2.7 if past.visible else 0.75
	sky_mat.sky_top_color=Color("274577" if past.visible else "455867")
	sky_mat.sky_horizon_color=Color("ffa668" if past.visible else "b4ced1")
	sky_mat.ground_horizon_color=sky_mat.sky_horizon_color

func repair():
	if year!=2280 or restored or eu<15 or polymer<1 or electronics<1: return
	eu-=15
	polymer-=1
	electronics-=1
	restored=true
	bright.show()

func _unhandled_input(e):
	if e.is_action_pressed("ui_cancel"): Input.mouse_mode=Input.MOUSE_MODE_VISIBLE
	if e is InputEventMouseButton and e.pressed: Input.mouse_mode=Input.MOUSE_MODE_CAPTURED
	if Input.mouse_mode!=Input.MOUSE_MODE_CAPTURED: return
	if e is InputEventMouseMotion:
		body.rotate_y(-e.relative.x*0.002)
		cam.rotation.x=clamp(cam.rotation.x-e.relative.y*0.002,-1.45,1.45)
	if e is InputEventKey and e.pressed and not e.echo:
		if e.keycode==KEY_T: set_era(2280 if year==2060 else 2060)
		if e.keycode==KEY_M: wrist=!wrist

func _physics_process(dt):
	var v:=Vector3.ZERO
	var active:=Input.mouse_mode==Input.MOUSE_MODE_CAPTURED
	if active:
		v.x=float(Input.is_key_pressed(KEY_D))-float(Input.is_key_pressed(KEY_A))
		v.z=float(Input.is_key_pressed(KEY_S))-float(Input.is_key_pressed(KEY_W))
	body.velocity=body.basis*v.normalized()*(6 if Input.is_key_pressed(KEY_SHIFT) else 3.5)
	body.velocity.y=-2
	body.move_and_slide()
	body.position.x=clamp(body.position.x,-6.25,6.25)
	body.position.z=clamp(body.position.z,-24.4,-0.6)
	var target:=aim.get_collider()==console.get_child(0)
	hold=hold+dt if active and target and year==2280 and Input.is_key_pressed(KEY_E) else 0.0
	if hold>=0.35: repair()
	hud.text="HOPE    /    ATRIUM    /    "+str(year)+"\nT  switch era     M  wrist     Esc  cursor"
	if wrist: hud.text+="\nPower   %d EU     Polymer   %d     Electronics   %d"%[eu,polymer,electronics]
	if year==2280:
		if restored: hud.text+="\nOptional   /   Atrium lights restored"
		elif target: hud.text+="\nHold E   /   Restore lighting   %d%%   /   15 EU + 1 polymer + 1 electronics"%int(hold/0.35*100)
		elif wrist: hud.text+="\nOptional   /   Inspect the illuminated console"


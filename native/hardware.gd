extends Node3D
# All pivots, geometry and surface maps come from HopeTest/src/hardware.js.
# The same gameplay state drives both builds. No input or inventory is handled here.
var pieces:Dictionary={}
var ruin=preload('res://ruin.gd').new()
var finishes:Dictionary={}
var grip:Node3D
var readout:Label
var clock:=0.
var opened:=0.
var carry:=0.
var live:=0.
var seated:=0.
var stride:=0.
var lift:=0.
var gesture:=0.
var last_phase:=0
var socket_glow:=OmniLight3D.new()
var signal_glow:=OmniLight3D.new()
var wire:=Curve3D.new()

func setup(camera:Camera3D,game):
	var raw:=FileAccess.get_file_as_bytes("res://hardware.bin").decompress_dynamic(64000000,FileAccess.COMPRESSION_GZIP)
	var doc:=GLTFDocument.new()
	var state:=GLTFState.new()
	if raw.is_empty() or doc.append_from_buffer(raw,"res://",state)!=OK:
		push_error("Missing or unreadable hardware.bin")
		return
	var root=doc.generate_scene(state)
	add_child(root)
	for tag in ["Cabinet","Hatch","Lock","Rotor","Module","Cable","Drop","Cap","Drip","Current","Head","Scanner","Readout"]:
		pieces[tag]=root.find_child(tag,true,false)
		assert(pieces[tag]!=null,"Missing "+tag)
	for item in root.find_children("*","MeshInstance3D",true,false):
		var mat=item.mesh.surface_get_material(0) as StandardMaterial3D
		if not mat:continue
		var tag=mat.resource_name
		if tag in ["Tape","Indicator","Circuit","Phosphor","DriverCell"]:
			mat.shading_mode=BaseMaterial3D.SHADING_MODE_PER_PIXEL
			mat.emission_enabled=true
			finishes[tag]=mat
		elif tag.begins_with("Grip"):
			mat.emission_enabled=true
			mat.emission=mat.albedo_color*Color(.27,.34,.41)
			mat.emission_energy_multiplier=.86
			if tag=="Gripglove":
				mat.albedo_color=Color("614d38")
				mat.emission=Color("473d2e")
				# Use vertex occlusion, directional cloth grain and grazing light
				# on the hand, which sits behind the flashlight emitter.
				var fabric:=ShaderMaterial.new()
				var shader:=Shader.new()
				shader.code="""shader_type spatial;
render_mode unshaded;
varying vec3 p;
void vertex(){p=VERTEX;}
void fragment(){
 vec2 q=vec2(p.x*1.3+p.z*.62,p.y+p.z*.83);
 float weave=sin(q.x*2230.)*sin(q.y*2340.);
 float rib=smoothstep(.72,.99,sin((p.z+.14*p.x)*313.+.4*sin(p.y*197.)));
 float rim=pow(1.-clamp(dot(NORMAL,VIEW),0.,1.),3.);
 float ao=clamp(COLOR.r,.19,1.);
 float key=.14+.9*max(0.,dot(NORMAL,normalize(vec3(-.44,.8,.42))));
 ALBEDO=vec3(.225,.179,.119)*ao*key*(.91+.14*weave-.32*rib)+vec3(.046,.125,.203)*rim*ao;
}"""
				fabric.shader=shader
				item.material_override=fabric
	for k in ["Tape","Indicator","Circuit","Phosphor","DriverCell"]:
		assert(finishes.has(k),"Missing finish "+k)
	ruin.setup(root,game)
	grip=pieces.Scanner
	grip.reparent(camera,false)
	for item in grip.find_children("*","GeometryInstance3D",true,false):
		item.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# Keep the instrument in front of the camera near plane at all aspects.
	camera.near=.025
	var screen:=SubViewport.new()
	screen.size=Vector2i(320,384)
	screen.disable_3d=true
	screen.render_target_update_mode=SubViewport.UPDATE_WHEN_PARENT_VISIBLE
	add_child(screen)
	var bg:=ColorRect.new()
	bg.color=Color("092027")
	bg.size=screen.size
	screen.add_child(bg)
	readout=Label.new()
	readout.position=Vector2(20,15)
	readout.add_theme_font_size_override("font_size",53)
	readout.add_theme_constant_override("line_spacing",10)
	screen.add_child(readout)
	var panel:=StandardMaterial3D.new()
	panel.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	panel.albedo_texture=screen.get_texture()
	panel.uv1_scale=Vector3(1,-1,1)
	panel.uv1_offset=Vector3(0,1,0)
	pieces.Readout.material_override=panel
	for pt in [Vector3(16.28,.6,-10.26),Vector3(16.19,.13,-10.13),Vector3(15.9,.05,-9.78),Vector3(14.5,.05,-8.35),Vector3(13.2,.05,-7.1),Vector3(12,.05,-7.04),Vector3(9.1,.05,-7.1),Vector3(7.6,.05,-6.96),Vector3(5.3,.05,-7.1),Vector3(3.1,.05,-7.05),Vector3(2.12,.05,-7)]:
		wire.add_point(pt)
	for light in [socket_glow,signal_glow]:
		add_child(light)
		light.light_volumetric_fog_energy=.3
		light.light_specular=.37
	socket_glow.position=Vector3(2.43,1.91,-7.)
	socket_glow.omni_range=3.7
	socket_glow.light_color=Color("ffb365")
	signal_glow.position=Vector3(16.62,.97,-10.02)
	signal_glow.omni_range=.51
	finishes.DriverCell.emission=Color("8de8d7")
	finishes.DriverCell.emission_energy_multiplier=1.
	stop()

func stop():
	ruin.activate(false)
	visible=false
	grip.visible=false
	clock=0.
	opened=0.
	live=0.
	carry=0.
	seated=0.
	gesture=0.
	stride=0.
	lift=0.
	last_phase=0

func update_rig(dt:float,game):
	visible=true
	clock+=dt
	ruin.update(dt,clock,game)
	var seen:bool=game.driver_found
	var taken:bool=game.recovered
	var complete:bool=game.restored
	var beam:bool=game.torch.visible
	var phase:=4 if complete else 3 if taken else 2 if seen else 1
	opened=minf(1.,opened+dt*1.72) if seen else 0.
	carry=minf(1.,carry+dt*1.41) if taken else 0.
	live=minf(1.,live+dt*1.27) if complete else 0.
	seated=lerpf(seated,1. if complete else clampf(game.hold/.35,0,1)*.94,1.-exp(-dt*14.))
	var k:=smoothstep(.09,.94,opened)
	var unlock:=smoothstep(0.,.625,float(game.scan))
	pieces.Hatch.rotation.x=-2.18*k-.093*sin(k*TAU)*k
	pieces.Lock.rotation.x=unlock*1.22
	pieces.Lock.position.y=-.139-.041*unlock
	var pull:=smoothstep(0.,.7,carry)
	var down:=smoothstep(.42,1.,carry)
	pieces.Rotor.visible=carry<1.
	pieces.Rotor.position=Vector3(-.31*pull,-.68*down+.113*sin(pull*PI),.042+.094*k+.49*pull)
	pieces.Rotor.rotation=Vector3(.21*k+carry*2,-.91*pull,-.36*pull)
	pieces.Rotor.scale=Vector3.ONE*maxf(.001,1.-smoothstep(.66,1.,carry))
	var signal_color:=Color("45ffe6") if seen else Color("ff431e")
	finishes.Indicator.emission=signal_color
	finishes.Indicator.albedo_color=signal_color
	finishes.Indicator.emission_energy_multiplier=2.8+.6*sin(4.4*clock)
	signal_glow.light_color=signal_color
	signal_glow.light_energy=.24 if seen else .15+.06*sin(clock*4.4)
	finishes.Tape.emission=Color("ffb12d")
	finishes.Tape.emission_energy_multiplier=.5 if game.scan>0. else .055
	finishes.Circuit.emission=Color("ffad48")
	finishes.Circuit.emission_energy_multiplier=(.31 if complete else 2.8) if taken else 0.
	finishes.Circuit.albedo_color=Color("8a532c") if taken else Color("34281b")
	pieces.Cable.visible=true
	pieces.Current.visible=taken and not complete
	var s:=fmod(.44*clock,1.)*wire.get_baked_length()
	pieces.Current.position=wire.sample_baked(s)+Vector3.UP*.032
	var dir:=wire.sample_baked(s+.02)-wire.sample_baked(s-.02)
	pieces.Current.rotation.y=-atan2(dir.z,dir.x)
	pieces.Module.visible=seated>.005
	pieces.Module.position=Vector3(0,1.466-.25*(1.-smoothstep(0.,.56,seated)),.2+.37*(1.-smoothstep(0.,.83,seated)))
	pieces.Module.rotation.z=-1.57*(1.-smoothstep(.58,1.,seated))
	pieces.Module.scale=Vector3.ONE*maxf(.001,smoothstep(0.,.24,seated))
	var energy:=smoothstep(0.,.3,live)*(1.-.68*exp(-900.*pow(live-.34,2.)))
	pieces.Head.rotation.x=.019+.098*smoothstep(0.,1.,live)+.027*sin(live*TAU*2.)*(1.-live)
	finishes.Phosphor.emission=Color("ffdca1")
	finishes.Phosphor.emission_energy_multiplier=energy*8.
	socket_glow.light_energy=energy*4.8
	pieces.Drop.rotation.z=.049*sin(clock*1.94)+.037*sin(clock*.63)
	pieces.Drop.rotation.x=.067*sin(clock*2.15+.7)
	pieces.Cap.rotation.x=.38*sin(clock*4.8+.4)
	pieces.Cap.rotation.z=.5*sin(clock*4.03)
	var fall:=fmod(clock,1.14)
	pieces.Drip.position.y=-2.195-4.9*fall*fall
	pieces.Drip.scale.y=.39+fall*4.
	pieces.Drip.visible=fall<.81
	# Grip recoil at unlock, wrist dip on pickup and installation.
	if phase!=last_phase:
		last_phase=phase
		gesture=0.
	gesture+=dt
	var kick:=sin(PI*minf(1.,gesture/(.35 if phase==2 else .78)))*(.23 if phase==2 else 1.) if phase>1 else 0.
	var speed:float=Vector2(game.body.velocity.x,game.body.velocity.z).length()
	stride+=dt*speed*3.1
	lift=lerpf(lift,1. if beam else 0.,1.-exp(-dt*8.))
	grip.visible=lift>.02
	grip.position=Vector3(.01*kick+.0007*speed*sin(stride),-.11*pow(1.-lift,2.)-.022*kick-.0007*speed*abs(cos(stride)),0.)
	grip.rotation=Vector3(-.4*pow(1.-lift,2.)+.13*kick,0.,-.16*kick)
	if grip.visible:
		var goal:Vector3=Vector3(2,1.45,-7) if taken else game.case_pos
		var dist:=goal.distance_to(game.cam.global_position)
		var bar:=clampi(roundi(9.*(1.-dist/16.)),0,9)
		readout.modulate=Color("ffbf6a") if taken and not complete else Color("adfffa")
		readout.text="%s\n%.2f m\n%s\n%s"%[["","SCAN","LOCK","LAMP","LIT"][phase],dist,["","DRIVER","DRIVER","WEST","ONLINE"][phase],"▮".repeat(bar)]

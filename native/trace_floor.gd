extends SceneTree
# Offline authoring tool. The exported maps run without Vulkan on either client.
const W:=800
const H:=448
var rd:RenderingDevice
func _initialize():
	call_deferred("run")
func run():
	rd=RenderingServer.create_local_rendering_device()
	if !rd or !rd.has_feature(RenderingDevice.SUPPORTS_RAYTRACING_PIPELINE):
		push_error("Rebaking requires a Vulkan ray-tracing pipeline")
		quit(1)
		return
	print("Ray tracing on ",rd.get_device_name())
	var scene=load("res://main.tscn").instantiate()
	root.add_child(scene)
	scene.set_physics_process(false)
	var suffix:="#version 460\n#extension GL_EXT_ray_tracing : require\nlayout(location=0) rayPayloadInEXT float hitDistance;\n"
	var raygen:=stage(RenderingDevice.SHADER_STAGE_RAYGEN,FileAccess.get_file_as_string("res://rays.comp"))
	var miss:=stage(RenderingDevice.SHADER_STAGE_MISS,suffix+"void main(){hitDistance=gl_RayTmaxEXT;}")
	var hit:=stage(RenderingDevice.SHADER_STAGE_CLOSEST_HIT,suffix+"void main(){hitDistance=gl_HitTEXT;}")
	var group:=RDHitGroup.new()
	group.closest_hit_shader=hit
	var pipeline:=rd.raytracing_pipeline_create([raygen],[miss],[group],1)
	var sbt:=rd.hit_sbt_create(pipeline,1)
	var span:=rd.hit_sbt_range_alloc(sbt,1)
	rd.hit_sbt_range_update(sbt,span,0,PackedInt32Array([0]))
	for year in [2060,2280]:
		scene.set_era(year)
		var points:=PackedVector3Array()
		for o in scene.find_children("*","MeshInstance3D",true,false):
			if scene.cart.is_ancestor_of(o) or !o.is_visible_in_tree() or !o.mesh or o.name.begins_with("floor_") or o.global_position.x>30:continue
			var faces:PackedVector3Array=o.mesh.get_faces()
			if !faces.is_empty():points.append_array(o.global_transform*faces)
		print(year," triangles ",points.size()/3)
		var data:=points.to_byte_array()
		var vb:=rd.vertex_buffer_create(data.size(),data,RenderingDevice.BUFFER_CREATION_ACCELERATION_STRUCTURE_BUILD_INPUT_READ_ONLY_BIT)
		var geo:=RDAccelerationStructureGeometry.new()
		geo.vertex_buffer=vb
		geo.vertex_stride=12
		geo.vertex_count=points.size()
		geo.vertex_format=RenderingDevice.DATA_FORMAT_R32G32B32_SFLOAT
		geo.flags=RenderingDevice.ACCELERATION_STRUCTURE_GEOMETRY_OPAQUE_BIT
		var b:=rd.blas_create([geo],RenderingDevice.ACCELERATION_STRUCTURE_PREFER_FAST_TRACE_BIT)
		rd.blas_build(b)
		var instance:=RDAccelerationStructureInstance.new()
		instance.blas=b
		instance.mask=255
		instance.hit_sbt_range=span
		instance.transform=Transform3D.IDENTITY
		instance.flags=RenderingDevice.ACCELERATION_STRUCTURE_INSTANCE_TRIANGLE_FACING_CULL_DISABLE_BIT
		var t:=rd.tlas_create(1,RenderingDevice.ACCELERATION_STRUCTURE_PREFER_FAST_TRACE_BIT)
		rd.tlas_build(t,[instance])
		var out:=rd.storage_buffer_create(W*H*4)
		var room:=RDUniform.new()
		room.binding=0
		room.uniform_type=RenderingDevice.UNIFORM_TYPE_ACCELERATION_STRUCTURE
		room.add_id(t)
		var pixels:=RDUniform.new()
		pixels.binding=1
		pixels.uniform_type=RenderingDevice.UNIFORM_TYPE_STORAGE_BUFFER
		pixels.add_id(out)
		var bindings:=rd.uniform_set_create([room,pixels],raygen.shader,0)
		var cl:=rd.raytracing_list_begin()
		rd.raytracing_list_bind_raytracing_pipeline(cl,pipeline)
		rd.raytracing_list_bind_uniform_set(cl,bindings,0)
		rd.raytracing_list_trace_rays(cl,0,sbt,W,H,1)
		rd.raytracing_list_end()
		rd.submit()
		rd.sync()
		var img:=Image.create_from_data(W,H,false,Image.FORMAT_RGBA8,rd.buffer_get_data(out))
		var file:=ProjectSettings.globalize_path("res://").path_join("../HopeTest/src/assets/trace"+str(year)+".webp").simplify_path()
		print("Map ",img.get_used_rect()," ",img.get_pixel(340,165))
		if img.get_used_rect().size.x!=W or img.get_pixel(659,275).r>.9:
			push_error("Missing turntable shadows. Check the Vulkan acceleration structure.")
			quit(1)
			return
		var result:=img.save_webp(file,false)
		if result!=OK:
			push_error(result)
			quit(1)
			return
		for rid in [bindings,out,t,b,vb]:rd.free_rid(rid)
	rd.hit_sbt_range_free(sbt,span)
	for rid in [sbt,pipeline,hit.shader,miss.shader,raygen.shader]:rd.free_rid(rid)
	rd.free()
	quit()

func stage(kind:RenderingDevice.ShaderStage,text:String)->RDPipelineShader:
	var src:=RDShaderSource.new()
	src.set_stage_source(kind,text)
	var code:=rd.shader_compile_spirv_from_source(src)
	var problem:=code.get_stage_compile_error(kind)
	if problem!="":
		push_error(problem)
		quit(1)
		return null
	var result:=RDPipelineShader.new()
	result.shader=rd.shader_create_from_spirv(code)
	return result

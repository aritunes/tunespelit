extends SceneTree
func _initialize():
	call_deferred("test")
func test():
	var scene=load("res://main.tscn").instantiate()
	root.add_child(scene)
	await physics_frame
	scene.repair()
	assert(!scene.restored)
	scene.set_era(2280)
	assert(!scene.bright.visible)
	scene.repair()
	scene.repair()
	assert(scene.bright.visible and scene.eu==20 and scene.polymer==0 and scene.electronics==0)
	scene.set_era(2060)
	scene.set_era(2280)
	assert(scene.bright.visible)
	print("Era, repair cost, persistence and repeat interaction passed")
	quit()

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
	assert(scene.cart.visible and scene.cart.collision_layer==1)
	assert(scene.move_cart(Vector3(.24,0,0)))
	assert(scene.wheel_step==2 and scene.trail[0].w==1)
	assert(!scene.move_cart(Vector3(35,0,0)))
	scene.repair()
	scene.repair()
	assert(scene.bright.visible and scene.eu==20 and scene.polymer==0 and scene.electronics==0)
	scene.set_era(2060)
	assert(scene.cart.collision_layer==0 and scene.trail[0].w==0)
	scene.set_era(2280)
	assert(scene.bright.visible)
	print("Era, cart, wakes, bounds, repair cost, persistence and repeat interaction passed")
	quit()

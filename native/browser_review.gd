extends Node
# In the paired local worktrees, keep a read-only eye on the browser files.
# Skip standalone downloads where no adjacent browser checkout exists.
var active:=""
var synced:=""
var previous:=""
var cooldown:=0.

func _ready():
	var project:=ProjectSettings.globalize_path("res://")
	active=project.path_join("../../HopeTest/src").simplify_path()
	synced=project.path_join("../HopeTest/src").simplify_path()
	set_process(DirAccess.dir_exists_absolute(active) and DirAccess.dir_exists_absolute(synced) and FileAccess.file_exists(active.path_join("main.js")))

func _process(dt):
	cooldown-=dt
	if cooldown>0:return
	cooldown=20.
	var changed:=PackedStringArray()
	var names:={}
	for folder in [active,synced]:
		for name in DirAccess.get_files_at(folder):
			if name.ends_with(".js") or name.ends_with(".html"):names[name]=true
	for name in names:
		var a:=active.path_join(name)
		var b:=synced.path_join(name)
		if !FileAccess.file_exists(a) or !FileAccess.file_exists(b) or FileAccess.get_sha256(a)!=FileAccess.get_sha256(b):
			changed.append(name)
	changed.sort()
	var result:=", ".join(changed)
	if result!=previous:
		if result=="":print("Browser sources match again.")
		else:print("Browser changes pending native review — ",result)
		previous=result

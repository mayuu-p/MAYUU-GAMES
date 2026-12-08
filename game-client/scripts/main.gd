extends Node3D

var player: CharacterBody3D
var remaining_bots := 6
var match_ended := false
var timer := 0.0
var hud: Label

func _ready() -> void:
    _make_world()
    _box(Vector3(0, -0.5, 0), Vector3(90, 1, 90), Color(0.20, 0.32, 0.20))
    for i in range(12):
        var a := TAU * float(i) / 12.0
        _box(Vector3(cos(a) * 38, 1, sin(a) * 38), Vector3(4, 2, 3), Color(0.34, 0.35, 0.31))
    for p in [Vector3(-9,1,-7), Vector3(9,1,-10), Vector3(14,1,7), Vector3(-14,1,9), Vector3(0,1,16)]:
        _box(p, Vector3(4,2,2.5), Color(0.38,0.37,0.32))
    _spawn_bots()
    _spawn_player()
    _make_hud()

func _process(delta: float) -> void:
    if not match_ended:
        timer += delta
    if is_instance_valid(hud) and is_instance_valid(player):
        hud.text = "MAYUU BATTLE  |  HP %d  |  AMMO %d\nHOSTILES: %d  |  TIME: %02d:%02d\nWASD move · Right click capture mouse · Left click fire · R reload · ESC release" % [player.health, player.ammo, remaining_bots, int(timer)/60, int(timer)%60]

func _make_world() -> void:
    var w := WorldEnvironment.new()
    var e := Environment.new()
    e.background_mode = Environment.BG_SKY
    e.sky = Sky.new()
    e.sky.sky_material = ProceduralSkyMaterial.new()
    e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
    e.ambient_light_color = Color(0.65,0.72,0.78)
    e.ambient_light_energy = 0.8
    w.environment = e
    add_child(w)
    var sun := DirectionalLight3D.new()
    sun.rotation_degrees = Vector3(-48,-28,0)
    sun.shadow_enabled = true
    add_child(sun)

func _box(pos: Vector3, size: Vector3, color: Color) -> void:
    var body := StaticBody3D.new()
    body.position = pos
    var mesh := MeshInstance3D.new()
    var bm := BoxMesh.new()
    bm.size = size
    mesh.mesh = bm
    var mat := StandardMaterial3D.new()
    mat.albedo_color = color
    mesh.material_override = mat
    body.add_child(mesh)
    var cs := CollisionShape3D.new()
    var bs := BoxShape3D.new()
    bs.size = size
    cs.shape = bs
    body.add_child(cs)
    add_child(body)

func _spawn_bots() -> void:
    for i in range(6):
        var bot := CharacterBody3D.new()
        bot.set_script(load("res://scripts/bot.gd"))
        var a := TAU * float(i) / 6.0
        bot.position = Vector3(cos(a)*17, 0.1, sin(a)*17-5)
        bot.bot_destroyed.connect(_on_bot_destroyed)
        add_child(bot)

func _spawn_player() -> void:
    player = CharacterBody3D.new()
    player.set_script(load("res://scripts/player.gd"))
    player.position = Vector3(0,0.1,12)
    player.health_changed.connect(func(_v): pass)
    player.player_died.connect(_on_player_died)
    add_child(player)

func _make_hud() -> void:
    var layer := CanvasLayer.new()
    add_child(layer)
    hud = Label.new()
    hud.position = Vector2(20,20)
    hud.add_theme_font_size_override("font_size",20)
    hud.add_theme_color_override("font_color",Color.WHITE)
    layer.add_child(hud)
    var restart := Button.new()
    restart.text = "RESTART"
    restart.position = Vector2(20,125)
    restart.pressed.connect(func(): get_tree().reload_current_scene())
    layer.add_child(restart)

func _on_bot_destroyed() -> void:
    remaining_bots = maxi(0, remaining_bots-1)
    if remaining_bots == 0:
        match_ended = true

func _on_player_died() -> void:
    match_ended = true

extends CharacterBody3D

signal health_changed(value: int)
signal player_died

const SPEED := 5.5
var health := 100
var ammo := 30
var reserve := 90
var yaw := 0.0
var pitch := -0.12
var shot_cd := 0.0
var reload_cd := 0.0
var reloading := false
var dead := false
var pivot: Node3D
var cam: Camera3D
var move_touch := -1
var look_touch := -1
var touch_origin := Vector2.ZERO
var move_vec := Vector2.ZERO

func _ready() -> void:
    var mesh := MeshInstance3D.new()
    var cm := CapsuleMesh.new()
    cm.radius = 0.4
    cm.height = 1.8
    mesh.mesh = cm
    var m := StandardMaterial3D.new()
    m.albedo_color = Color(0.1,0.28,0.42)
    mesh.material_override = m
    mesh.position.y = 0.9
    add_child(mesh)
    var cs := CollisionShape3D.new()
    var cap := CapsuleShape3D.new()
    cap.radius = 0.4
    cap.height = 1.8
    cs.shape = cap
    cs.position.y = 0.9
    add_child(cs)
    pivot = Node3D.new()
    pivot.position.y = 1.45
    add_child(pivot)
    cam = Camera3D.new()
    cam.position = Vector3(0,0.7,5.3)
    cam.current = true
    pivot.add_child(cam)
    _camera()
    _mobile_ui()

func _mobile_ui() -> void:
    var layer := CanvasLayer.new()
    add_child(layer)
    var fire := Button.new()
    fire.text = "FIRE"
    fire.custom_minimum_size = Vector2(90,90)
    fire.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT)
    fire.position = Vector2(-115,-120)
    fire.pressed.connect(shoot)
    layer.add_child(fire)
    var reload := Button.new()
    reload.text = "RELOAD"
    reload.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT)
    reload.position = Vector2(-215,-75)
    reload.pressed.connect(start_reload)
    layer.add_child(reload)

func _unhandled_input(event: InputEvent) -> void:
    if event is InputEventMouseButton and event.pressed:
        if event.button_index == MOUSE_BUTTON_RIGHT:
            Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
        elif event.button_index == MOUSE_BUTTON_LEFT:
            shoot()
    elif event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
        yaw -= event.relative.x * 0.0025
        pitch = clamp(pitch-event.relative.y*0.0025,-0.65,0.35)
        _camera()
    elif event is InputEventKey and event.pressed:
        if event.keycode == KEY_ESCAPE:
            Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
        elif event.keycode == KEY_R:
            start_reload()
    elif event is InputEventScreenTouch:
        if event.pressed:
            if event.position.x < get_viewport().get_visible_rect().size.x*0.43 and move_touch == -1:
                move_touch = event.index
                touch_origin = event.position
            elif look_touch == -1:
                look_touch = event.index
                shoot()
        else:
            if event.index == move_touch:
                move_touch = -1
                move_vec = Vector2.ZERO
            if event.index == look_touch:
                look_touch = -1
    elif event is InputEventScreenDrag:
        if event.index == move_touch:
            move_vec = ((event.position-touch_origin)/75.0).limit_length(1.0)
        elif event.index == look_touch:
            yaw -= event.relative.x*0.0045
            pitch = clamp(pitch-event.relative.y*0.0045,-0.65,0.35)
            _camera()

func _physics_process(delta: float) -> void:
    if dead: return
    shot_cd = maxf(0,shot_cd-delta)
    if reloading:
        reload_cd -= delta
        if reload_cd <= 0:
            var n := mini(30-ammo,reserve)
            ammo += n
            reserve -= n
            reloading = false
    var inp := Vector2(Input.get_action_strength("move_right")-Input.get_action_strength("move_left"), Input.get_action_strength("move_back")-Input.get_action_strength("move_forward"))
    if move_vec.length() > 0.08: inp = move_vec
    inp = inp.limit_length(1.0)
    var f := Vector3(sin(yaw),0,cos(yaw))
    var r := Vector3(f.z,0,-f.x)
    var d := r*inp.x+f*inp.y
    velocity.x = d.x*SPEED
    velocity.z = d.z*SPEED
    if not is_on_floor(): velocity.y -= 18*delta
    else: velocity.y = 0
    move_and_slide()

func _camera() -> void:
    rotation.y = yaw
    pivot.rotation.x = pitch

func shoot() -> void:
    if dead or reloading or shot_cd > 0: return
    if ammo <= 0:
        start_reload()
        return
    shot_cd = 0.18
    ammo -= 1
    var a := cam.global_position
    var b := a + (-cam.global_transform.basis.z*100)
    var q := PhysicsRayQueryParameters3D.create(a,b)
    q.exclude = [self]
    var hit := get_world_3d().direct_space_state.intersect_ray(q)
    if hit and hit.collider is Node and hit.collider.has_method("take_damage"):
        hit.collider.take_damage(34)

func start_reload() -> void:
    if not reloading and ammo < 30 and reserve > 0:
        reloading = true
        reload_cd = 1.5

func take_damage(amount: int) -> void:
    if dead: return
    health = maxi(0,health-amount)
    health_changed.emit(health)
    if health == 0:
        dead = true
        player_died.emit()

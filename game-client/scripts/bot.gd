extends CharacterBody3D

signal bot_destroyed

var hp := 100
var player: Node3D
var attack_cd := 0.0
var wander_cd := 0.0
var wander := Vector3.ZERO

func _ready() -> void:
    var mesh := MeshInstance3D.new()
    var cm := CapsuleMesh.new()
    cm.radius = 0.42
    cm.height = 1.8
    mesh.mesh = cm
    var mat := StandardMaterial3D.new()
    mat.albedo_color = Color(0.7,0.18,0.12)
    mesh.material_override = mat
    mesh.position.y = 0.9
    add_child(mesh)
    var cs := CollisionShape3D.new()
    var shape := CapsuleShape3D.new()
    shape.radius = 0.42
    shape.height = 1.8
    cs.shape = shape
    cs.position.y = 0.9
    add_child(cs)
    player = get_tree().current_scene.get_node_or_null("Player")

func _physics_process(delta: float) -> void:
    if not is_instance_valid(player):
        player = get_tree().current_scene.get_node_or_null("Player")
        return
    if player.get("dead"): return
    attack_cd -= delta
    wander_cd -= delta
    var dist := global_position.distance_to(player.global_position)
    if dist < 25:
        var dir := player.global_position-global_position
        dir.y = 0
        if dir.length() > 0.1:
            dir = dir.normalized()
            velocity.x = dir.x*1.6
            velocity.z = dir.z*1.6
            look_at(Vector3(player.global_position.x,global_position.y,player.global_position.z))
        if dist < 17 and attack_cd <= 0:
            attack_cd = 1.4
            player.take_damage(6)
    else:
        if wander_cd <= 0:
            wander_cd = randf_range(2,4)
            wander = Vector3(randf_range(-1,1),0,randf_range(-1,1)).normalized()
        velocity.x = wander.x
        velocity.z = wander.z
    if not is_on_floor(): velocity.y -= 18*delta
    else: velocity.y = 0
    move_and_slide()

func take_damage(amount: int) -> void:
    hp -= amount
    if hp <= 0:
        bot_destroyed.emit()
        queue_free()

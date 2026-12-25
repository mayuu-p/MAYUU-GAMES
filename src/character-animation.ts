import * as THREE from 'three';

export type CharacterMotion = {
  moving?: boolean;
  speed?: number;
  sprinting?: boolean;
  crouching?: boolean;
  prone?: boolean;
  jumping?: boolean;
  aiming?: boolean;
  reloading?: boolean;
  shooting?: boolean;
  dead?: boolean;
};

type RigBones = {
  hips?: THREE.Object3D;
  spine?: THREE.Object3D;
  chest?: THREE.Object3D;
  head?: THREE.Object3D;
  leftUpperArm?: THREE.Object3D;
  rightUpperArm?: THREE.Object3D;
  leftForeArm?: THREE.Object3D;
  rightForeArm?: THREE.Object3D;
  leftThigh?: THREE.Object3D;
  rightThigh?: THREE.Object3D;
  leftShin?: THREE.Object3D;
  rightShin?: THREE.Object3D;
  leftFoot?: THREE.Object3D;
  rightFoot?: THREE.Object3D;
};

const findBone = (root: THREE.Object3D, names: string[]) =>
  names.map(name => root.getObjectByName(name)).find(Boolean) || undefined;

/**
 * Animation state machine for the bundled Mixamo Soldier rig.
 * Uses authored Idle/Walk/Run clips when present and procedural additive
 * poses for stances/actions for which that source asset has no authored clip.
 */
export function createCharacterAnimator(
  actor: THREE.Object3D,
  humanoid: THREE.Object3D,
  mixer: THREE.AnimationMixer,
  clips: THREE.AnimationClip[]
) {
  const bones: RigBones = {
    hips: findBone(humanoid, ['mixamorigHips', 'Hips']),
    spine: findBone(humanoid, ['mixamorigSpine', 'Spine']),
    chest: findBone(humanoid, ['mixamorigSpine2', 'mixamorigChest', 'Spine2', 'Chest']),
    head: findBone(humanoid, ['mixamorigHead', 'Head']),
    leftUpperArm: findBone(humanoid, ['mixamorigLeftArm', 'LeftArm']),
    rightUpperArm: findBone(humanoid, ['mixamorigRightArm', 'RightArm']),
    leftForeArm: findBone(humanoid, ['mixamorigLeftForeArm', 'LeftForeArm']),
    rightForeArm: findBone(humanoid, ['mixamorigRightForeArm', 'RightForeArm']),
    leftThigh: findBone(humanoid, ['mixamorigLeftUpLeg', 'LeftUpLeg']),
    rightThigh: findBone(humanoid, ['mixamorigRightUpLeg', 'RightUpLeg']),
    leftShin: findBone(humanoid, ['mixamorigLeftLeg', 'LeftLeg']),
    rightShin: findBone(humanoid, ['mixamorigRightLeg', 'RightLeg']),
    leftFoot: findBone(humanoid, ['mixamorigLeftFoot', 'LeftFoot']),
    rightFoot: findBone(humanoid, ['mixamorigRightFoot', 'RightFoot'])
  };

  const clip = (pattern: RegExp) => clips.find(item => pattern.test(item.name));
  const actions = {
    idle: clip(/idle/i),
    walk: clip(/walk/i),
    run: clip(/run/i),
    sprint: clip(/sprint/i),
    jump: clip(/jump/i),
    crouch: clip(/crouch/i),
    prone: clip(/prone|crawl/i),
    aim: clip(/aim|rifle.?idle/i),
    reload: clip(/reload/i),
    death: clip(/death|die|dying/i)
  };
  let current: THREE.AnimationAction | null = null;
  let currentName = '';
  let poseTime = 0;
  let gaitPhase = 0;
  let recoil = 0;
  let reloadPulse = 0;
  const weights = { crouch: 0, prone: 0, aim: 0, reload: 0, jump: 0, dead: 0, sprint: 0 };
  const appliedPose = new Map<THREE.Object3D, { rotation: THREE.Vector3; y: number }>();

  const setBase = (name: keyof typeof actions) => {
    const nextClip = actions[name];
    if (!nextClip || currentName === name) return;
    const next = mixer.clipAction(nextClip);
    next.reset().fadeIn(.18).play();
    current?.fadeOut(.18);
    current = next;
    currentName = name;
  };

  setBase('idle');

  const update = (state: CharacterMotion, dt: number) => {
    poseTime += dt;
    const speed = Math.max(0, Number(state.speed || 0));
    const locomotion = state.moving
      ? (state.sprinting || speed >= 6.5 ? 'sprint' : speed >= 5.4 ? 'run' : 'walk')
      : 'idle';
    const requested = state.dead && actions.death ? 'death'
      : state.reloading && actions.reload ? 'reload'
      : state.jumping && actions.jump ? 'jump'
      : state.prone && actions.prone ? 'prone'
      : state.crouching && actions.crouch ? 'crouch'
      : state.aiming && actions.aim ? 'aim'
      : locomotion;
    const base = requested === 'sprint' && !actions.sprint ? 'run' : requested;
    setBase(base as keyof typeof actions);
    // Remove last frame's procedural layer before the mixer evaluates this frame.
    for (const [bone, offset] of appliedPose) {
      bone.rotation.x -= offset.rotation.x;
      bone.rotation.y -= offset.rotation.y;
      bone.rotation.z -= offset.rotation.z;
      bone.position.y -= offset.y;
    }
    appliedPose.clear();
    mixer.update(dt);

    const authoredStance = (state.prone && !!actions.prone) || (state.crouching && !!actions.crouch);
    const authoredAim = state.aiming && !!actions.aim;
    const authoredReload = state.reloading && !!actions.reload;
    const authoredJump = state.jumping && !!actions.jump;
    const authoredDeath = state.dead && !!actions.death;
    const targetWeights = {
      crouch: state.crouching && !authoredStance ? 1 : 0,
      prone: state.prone && !actions.prone ? 1 : 0,
      aim: state.aiming && !authoredAim ? 1 : 0,
      reload: state.reloading && !authoredReload ? 1 : 0,
      jump: state.jumping && !authoredJump ? 1 : 0,
      dead: state.dead && !authoredDeath ? 1 : 0,
      sprint: state.sprinting || speed >= 6.5 ? 1 : 0
    };
    for (const key of Object.keys(weights) as (keyof typeof weights)[]) {
      weights[key] = THREE.MathUtils.damp(weights[key], targetWeights[key], 10, dt);
    }
    const crouch = weights.crouch, prone = weights.prone, aim = weights.aim;
    const reload = weights.reload, jump = weights.jump, dead = weights.dead, sprint = weights.sprint;
    const breath = Math.sin(poseTime * 1.7) * .018;
    const proceduralLocomotion = state.moving && !(state.sprinting && actions.sprint) && !(state.moving && actions.walk && actions.run);
    const gaitRate = state.sprinting || speed >= 6.5 ? 13.2 : speed >= 5.4 ? 10.2 : 7.4;
    if (state.moving) gaitPhase += dt * gaitRate;
    const gait = proceduralLocomotion ? Math.sin(gaitPhase) : 0;
    const counterGait = proceduralLocomotion ? Math.sin(gaitPhase + Math.PI) : 0;
    const gaitAmount = proceduralLocomotion ? (state.sprinting || speed >= 6.5 ? .98 : speed >= 5.4 ? .76 : .54) : 0;

    // Capture the mixer-authored pose each frame before layering procedural offsets.
    // This prevents cumulative bone/hip drift when an action has no animation track.
    const applyPose = (bone: THREE.Object3D | undefined, rotation: THREE.Vector3, yOffset = 0) => {
      if (!bone) return;
      bone.rotation.x += rotation.x;
      bone.rotation.y += rotation.y;
      bone.rotation.z += rotation.z;
      bone.position.y += yOffset;
      const previous = appliedPose.get(bone) || { rotation: new THREE.Vector3(), y: 0 };
      previous.rotation.add(rotation);
      previous.y += yOffset;
      appliedPose.set(bone, previous);
    };
    applyPose(bones.hips, new THREE.Vector3(prone * 1.12 + dead * 1.25, 0, 0), -crouch * .28 - prone * .72 + jump * .04);
    applyPose(bones.spine, new THREE.Vector3(-crouch * .12 - prone * .7 - aim * .12 - sprint * .13 + breath, 0, dead * .18));
    applyPose(bones.chest, new THREE.Vector3(-aim * .12 - reload * .08 + (state.shooting ? -.12 : 0), 0, 0));
    applyPose(bones.head, new THREE.Vector3(aim * .07 + dead * .22, 0, 0));
    applyPose(bones.leftThigh, new THREE.Vector3(crouch * -.68 + prone * -1.05 + jump * -.24 + gait * gaitAmount, 0, 0));
    applyPose(bones.rightThigh, new THREE.Vector3(crouch * -.68 + prone * -1.05 + jump * -.24 + counterGait * gaitAmount, 0, 0));
    applyPose(bones.leftShin, new THREE.Vector3(Math.max(0, -gait) * gaitAmount * 1.05 + crouch * .72 + prone * -.12, 0, 0));
    applyPose(bones.rightShin, new THREE.Vector3(Math.max(0, -counterGait) * gaitAmount * 1.05 + crouch * .72 + prone * -.12, 0, 0));
    applyPose(bones.leftFoot, new THREE.Vector3(Math.max(0, gait) * gaitAmount * -.42, 0, 0));
    applyPose(bones.rightFoot, new THREE.Vector3(Math.max(0, counterGait) * gaitAmount * -.42, 0, 0));

    // Rifle-ready pose: bring both arms forward. Reload adds a brief left-hand
    // movement; firing adds a decaying recoil impulse on the upper body.
    recoil = Math.max(0, recoil - dt * 4.8);
    if (state.shooting) recoil = Math.min(1, recoil + .7);
    reloadPulse = state.reloading ? Math.min(1, reloadPulse + dt * 3.2) : Math.max(0, reloadPulse - dt * 4);
    applyPose(bones.rightUpperArm, new THREE.Vector3(-aim * .48 - reload * .12 - recoil * .16 - gait * gaitAmount * .34, 0, 0));
    applyPose(bones.leftUpperArm, new THREE.Vector3(-aim * .62 - reloadPulse * .24 - counterGait * gaitAmount * .34, 0, 0));
    applyPose(bones.rightForeArm, new THREE.Vector3(-aim * .3 - reload * .18 + gait * gaitAmount * .12, 0, 0));
    applyPose(bones.leftForeArm, new THREE.Vector3(-aim * .38 + reloadPulse * .32 + counterGait * gaitAmount * .12, 0, 0));
    actor.userData.animationState = state.dead ? 'DEATH' : state.reloading ? 'RELOAD' : state.shooting ? 'SHOOT' :
      state.prone ? 'PRONE' : state.crouching ? 'CROUCH' : state.jumping ? 'JUMP' :
      aim ? 'AIM' : locomotion.toUpperCase();
  };

  return { update, bones, actions };
}

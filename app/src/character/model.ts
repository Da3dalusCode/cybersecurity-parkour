import * as THREE from 'three';
import { addWardrobe, addHand } from './modelBody';
import { addPortrait } from './modelFace';
import { pullover } from './modelTextiles';
import { Jaw } from './modelExpression';
import { Tailor, type Point } from './modelMesh';

export type Side = 'left' | 'right';
export const sides = ['left', 'right'] as const;

/** All landmarks are metres in bind space, +Y up, +Z forward, anatomical left +X.
 * Defining them once keeps collision, IK and skinning in the same frame. */
type Joint = { name: string; parent: string | null; at: Point };
export const ANDREW_REST: Joint[] = [
  { name: 'hips', parent: null, at: [0, .94, 0] },
  { name: 'spine', parent: 'hips', at: [0, 1.06, 0] },
  { name: 'chest', parent: 'spine', at: [0, 1.26, 0] },
  { name: 'neck', parent: 'chest', at: [0, 1.455, 0] },
  { name: 'head', parent: 'neck', at: [0, 1.54, 0] },
  { name: 'jaw', parent: 'head', at: [0, 1.59, .015] },
];

for (const side of sides) {
  const s = side === 'left' ? 1 : -1;
  const add = (name: string, parent: string, x: number, y: number, z = 0) => {
    ANDREW_REST.push({ name: side + name, parent, at: [s * x, y, z] });
  };
  add('Shoulder', 'chest', .067, 1.4);
  add('UpperArm', side + 'Shoulder', .223, 1.403);
  add('Forearm', side + 'UpperArm', .223, 1.10);
  add('Hand', side + 'Forearm', .223, .84);
  add('Thigh', 'hips', .098, .94);
  add('Shin', side + 'Thigh', .098, .51);
  add('Foot', side + 'Shin', .098, .08);
  add('Toe', side + 'Foot', .098, .035, .13);
  add('Eye', 'head', .039, 1.658, .094);
  add('Lid', side + 'Eye', .039, 1.658, .109);
  add('Thumb1', side + 'Hand', .211, .801, .022);
  add('Thumb2', side + 'Thumb1', .199, .783, .045);
  add('Thumb3', side + 'Thumb2', .192, .761, .056);
  for (const [name, z, y, length] of [
    ['Index', .031, .75, .079], ['Middle', .010, .747, .087],
    ['Ring', -.011, .748, .082], ['Pinky', -.031, .756, .066],
  ] as const) {
    add(name + '1', side + 'Hand', .223, y, z);
    add(name + '2', side + name + '1', .223, y - .45 * length, z);
    add(name + '3', side + name + '2', .223, y - .75 * length, z);
  }
}

export type Andrew = ReturnType<typeof createAndrew>;

// A sleeve stretched over a bent elbow needs an intermediate orientation. Linear
// blends of just the two end orientations collapse the joint at deep flexion.
// These drivers share the joint origin, track its half angle, and have no input
// controls of their own. Matrix updates also run for replays and shadow passes.
class BendDriver extends THREE.Bone {
  constructor(private joint: THREE.Bone) {
    super();
    this.name = joint.name + 'Bend';
    this.position.copy(joint.position);
    joint.parent!.add(this);
  }

  override updateMatrix() {
    this.quaternion.identity().slerp(this.joint.quaternion, .5);
    super.updateMatrix();
  }
}

function makeRig() {
  const root = new THREE.Group();
  root.name = 'Andrew Gole';
  const bones: Record<string, THREE.Bone> = {};
  const landmarks: Record<string, Point> = {};
  const jaw = new Jaw();
  for (const { name, parent, at } of ANDREW_REST) {
    const bone = name==='jaw' ? jaw : new THREE.Bone();
    bone.name = name;
    bone.position.fromArray(at);
    if (parent) {
      bone.position.sub(new THREE.Vector3(...landmarks[parent]));
      bones[parent].add(bone);
    } else root.add(bone);
    bones[name] = bone;
    landmarks[name] = at;
  }
  const all = Object.values(bones);
  for (const side of sides) {
    for (const part of ['UpperArm', 'Forearm', 'Thigh', 'Shin']) {
      all.push(new BendDriver(bones[side + part]));
    }
  }
  return {root,bones,landmarks,jaw,all};
}

/** The treatment shot shares the player's outfit, never the live pose. */
export function seatedAndrew(avatar:Andrew) {
  const {root,bones,jaw,all}=makeRig();
  const mesh=avatar.mesh.clone(false);
  root.add(mesh);
  root.updateMatrixWorld(true);
  const skeleton=new THREE.Skeleton(all);
  mesh.bind(skeleton);
  jaw.weights=mesh.morphTargetInfluences;
  return {root,bones,dispose:()=>skeleton.dispose()};
}

/** Each instance owns its skeleton, geometry and material resources. */
export function createAndrew() {
  const {root,bones,landmarks,jaw,all}=makeRig();
  const tailor = new Tailor(all,pullover);
  addWardrobe(tailor);
  for (const side of sides) addHand(tailor, side, landmarks);
  const expression = addPortrait(tailor);
  const mesh = tailor.finish();
  // Keep the office's relatively coarse shadow map off the moving eyelids and
  // glasses. Contact shading under the jaw and brows is in the skin material.
  mesh.receiveShadow = false;
  expression.install(mesh,jaw);
  root.add(mesh);
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(all);
  mesh.bind(skeleton);
  const dispose = () => {
    skeleton.dispose();
    mesh.geometry.dispose();
    mesh.material.forEach((material) => {
      material.map?.dispose();
      material.dispose();
    });
  };
  return { root, bones, mesh, skeleton, dispose };
}

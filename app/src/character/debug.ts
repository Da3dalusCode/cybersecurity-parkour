import {
  Bone, BufferAttribute, BufferGeometry, DynamicDrawUsage, Group, LineBasicMaterial,
  LineSegments, Matrix4, Points, PointsMaterial, Vector3,
} from 'three'
import { LINKS, type Link } from './impactsRig'
import { recentHit } from './impacts'

const directions = [new Vector3(1,0,0), new Vector3(0,1,0), new Vector3(0,0,1)]
type Lines = Vector3[]

function arc(lines: Lines, center: Vector3, u: Vector3, v: Vector3,
  radius: number, from = 0, to = 2*Math.PI, ticks = false) {
  const n = Math.max(3, Math.ceil((to-from)*2.5))
  let previous = center
  for (let i = 0; i <= n; i++) {
    const angle = from + (to-from) * i/n
    const point = center.clone().addScaledVector(u, radius*Math.cos(angle))
      .addScaledVector(v, radius*Math.sin(angle))
    if (i > 0) lines.push(previous, point)
    if (ticks && (i === 0 || i === n)) lines.push(point, point.clone().lerp(center, .32))
    previous = point
  }
}

// Exactly the capsule dimensions used to select impacts and resolve contacts.
function capsule({ a, b, radius }: Link) {
  const lines: Lines = []
  const axis = b.clone().sub(a).normalize()
  const u = new Vector3().crossVectors(axis, Math.abs(axis.x) < .8 ? directions[0] : directions[1]).normalize()
  const v = new Vector3().crossVectors(axis, u)
  for (const end of [a,b]) arc(lines, end, u, v, radius)
  for (const dir of [u,v]) {
    arc(lines, a, dir, axis, radius, -Math.PI, 0)
    arc(lines, b, dir, axis, radius, 0, Math.PI)
    for (const k of [-radius,radius]) lines.push(a.clone().addScaledVector(dir,k), b.clone().addScaledVector(dir,k))
  }
  return lines
}

// Limit angles live in the joint's *parent* frame. Drawing them in the
// moving bone frame would falsely suggest the constraints follow the limb.
function limits(part: Link, offset: Vector3) {
  const lines: Lines = []
  if (!part.limits) return lines
  const { lo, hi } = part.limits
  const up = /^(spine|chest|neck|head)$/.test(part.name)
  const forward = /Foot|Toe/.test(part.name)
  const rest = forward ? directions[2] : new Vector3(0, up ? 1 : -1, 0)
  const r = Math.min(part.radius*1.25, .092)
  for (const key of ['x','z','y'] as const) {
    if (hi[key]-lo[key] < .28) continue
    const axis = directions['xyz'.indexOf(key)]
    const u = Math.abs(axis.dot(rest)) < .99 ? rest : directions[0]
    const v = new Vector3().crossVectors(axis, u)
    arc(lines, offset, u, v, key === 'y' ? .72*r : r, lo[key], hi[key], true)
  }
  return lines
}

/** Add group to the scene, not to the moving character. All lines are batched
 * by layer, rendered after geometry and reusable between frames. */
export function createDebug(root: Group, bones: Record<string, Bone>) {
  const group = new Group()
  group.name = 'Andrew • physics inspection'
  const drawing = Object.values(bones)
  const parts = LINKS.map(part => {
    const bone = bones[part.name]
    return { bone, shape: capsule(part), limit: limits(part, bone.position) }
  })
  const scratch = new Vector3(), origin = new Vector3(), target = new Vector3()
  const disposeList: {dispose: () => void}[] = []

  function layer(name: string, color: number, opacity: number, count: number, size = 0) {
    const geometry = new BufferGeometry()
    const vertices = new BufferAttribute(new Float32Array(count*3), 3).setUsage(DynamicDrawUsage)
    geometry.setAttribute('position', vertices)
    const style = { color, transparent: true, opacity, depthTest: false, depthWrite: false, toneMapped: false }
    const object = size ? new Points(geometry, new PointsMaterial({...style, size, sizeAttenuation: false}))
      : new LineSegments(geometry, new LineBasicMaterial(style))
    object.name = name
    object.frustumCulled = false
    object.renderOrder = 2000 + group.children.length
    disposeList.push(geometry, object.material)
    group.add(object)
    let pointer = 0
    function add(v: Vector3) { vertices.setXYZ(pointer++, v.x, v.y, v.z) }
    function segment(a: Vector3, b: Vector3) { add(a); add(b) }
    function draw(lines: Lines, matrix: Matrix4) {
      for (const point of lines) add(scratch.copy(point).applyMatrix4(matrix))
    }
    function flush() {
      geometry.setDrawRange(0, pointer)
      vertices.needsUpdate = true
      pointer = 0
    }
    return { add, segment, draw, flush }
  }
  const shapes = layer('Collision capsules', 0x3b91ff, .48,
    parts.reduce((sum, p) => sum+p.shape.length, 0))
  const ranges = layer('Joint limits', 0xffc131, .9,
    parts.reduce((sum, p) => sum+p.limit.length, 0))
  const skeleton = layer('Skeleton', 0x42ffe7, 1, drawing.length*2)
  const joints = layer('Pivots', 0xaaffff, 1, drawing.length, 4)
  const ik = layer('IK targets', 0xff38ce, 1, 500)
  const impulse = layer('Impulse', 0xff3428, 1, 18)
  const ring: Lines = []
  arc(ring, new Vector3(), directions[0], directions[1], .058)
  arc(ring, new Vector3(), directions[0], directions[2], .058)
  const translation = new Matrix4()
  const normal = new Vector3(), side = new Vector3()
  function update(targets: Record<string, Vector3 | undefined>) {
    root.updateWorldMatrix(true, true)
    for (const { bone, shape, limit } of parts) {
      shapes.draw(shape, bone.matrixWorld)
      ranges.draw(limit, bone.parent!.matrixWorld)
    }
    for (const bone of drawing) {
      origin.setFromMatrixPosition(bone.matrixWorld)
      if (bone.parent instanceof Bone) skeleton.segment(origin, target.setFromMatrixPosition(bone.parent.matrixWorld))
      if (!/Lid|Eye|[123]$/.test(bone.name)) joints.add(origin)
    }
    for (const key of ['leftHand', 'rightHand', 'leftFoot', 'rightFoot']) {
      const point = targets[key]
      if (!point) continue
      ik.draw(ring, translation.makeTranslation(point.x,point.y,point.z))
      ik.segment(point, origin.setFromMatrixPosition(bones[key].matrixWorld))
      for (const axis of directions) {
        ik.segment(origin.copy(point).addScaledVector(axis,-.084), target.copy(point).addScaledVector(axis,.084))
      }
    }
    const hit = recentHit.get(root)
    if (hit) {
      normal.copy(hit.impulse).normalize()
      target.copy(hit.point).addScaledVector(normal, Math.min(.68, .18 + hit.impulse.length()*.015))
      impulse.segment(hit.point, target)
      side.crossVectors(normal, Math.abs(normal.y) < .9 ? directions[1] : directions[0]).normalize()
      for (let i = 0; i < 4; i++) {
        impulse.segment(target, origin.copy(target).addScaledVector(normal,-.08).addScaledVector(side,.052))
        side.crossVectors(normal, side)
      }
    }
    shapes.flush(); ranges.flush(); skeleton.flush(); joints.flush(); ik.flush(); impulse.flush()
  }
  function dispose() {
    group.removeFromParent()
    for (const item of disposeList) item.dispose()
  }
  return { group, update, dispose }
}

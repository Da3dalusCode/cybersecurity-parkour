import {
  DoubleSide, InstancedBufferAttribute, InstancedMesh, MeshDepthMaterial, MeshLambertMaterial,
  Object3D, PlaneGeometry, RGBADepthPacking, Vector3, type Group,
} from 'three'
import type { Art } from './finishes'
import { BOXES, VAULTS } from './layout'

// Top sheets of the three piles in centralDesk(). The piles stay behind.
const desks = VAULTS.map((z, i) => {
  const [x, offset, height, yaw] = [
    [-.822, -.214, .046, .127],
    [.811, .14, .012, -.24],
    [1.171, .104, .095, .182],
  ][i]
  const desk = BOXES.find(b => b.kind === 'desk' && b.z === z)!
  return { desk, x, z: z + offset, height, yaw }
})
const width = .216, depth = .279

function makePage(stack: typeof desks[number], i: number, index: number, across: boolean) {
  const { desk, x, z, yaw, height } = stack
  const top = desk.y + desk.h / 2
  const pose = new Object3D()
  pose.rotation.order = 'YXZ'
  const origin = new Vector3(x, top + height + .002 + i * .00085, z)
  const velocity = new Vector3(), spin = new Vector3()
  let moving = false, perched = true, bend = 0
  function reset() {
    pose.position.copy(origin)
    pose.rotation.set(0, yaw + .012 * i, 0)
    moving = false
    perched = true
    bend = 0
  }
  reset()

  function launch(player: Vector3, forward: number) {
    if (!perched || moving) return
    // Vaults run along Z. On a table slide, turn the draft through 90°
    // and push the top sheets away from the centre of the runner's path.
    const side = Math.sign(across ? desk.z - z : desk.x - x) || 1
    const offset = across ? player.z - pose.position.z : player.x - pose.position.x
    const strength = Math.max(.55, 1.09 - .23 * Math.abs(offset))
    // The bottom page barely lifts. The top page catches the full draft.
    const lift = [1.65, 3.85, 4.65, 5.55][i]
    velocity.set(side * [1.15, .58, -.40, 1.42][i], lift * strength,
      forward * [.14, 2.52, 1.31, 1.25][i])
    if (across) velocity.set(velocity.z, velocity.y, -.63 * velocity.x)
    spin.set(forward * [2.7, 8.4, -6.1, 4.5][i], side * (i % 2 ? 2.8 : -3.2) + index, side * (i - 1.75) * 2.5)
    moving = true
  }

  function step(dt: number) {
    const p = pose.position, a = pose.rotation
    // Broadside drag is much higher than edge-on drag. A tiny lateral
    // component of the load makes each page drift as it turns.
    const normal = up.set(0, 1, 0).applyQuaternion(pose.quaternion)
    const vn = velocity.dot(normal)
    velocity.y -= 9.81 * dt
    velocity.addScaledVector(normal, -.31 * vn * Math.abs(vn) * dt)
    velocity.multiplyScalar(Math.exp(-dt * (.47 + .075 * velocity.length())))
    p.addScaledVector(velocity, dt)
    spin.multiplyScalar(Math.exp(-1.25 * dt))
    a.set(a.x + dt * spin.x, a.y + dt * spin.y, a.z + dt * spin.z)

    // Release only after the page clears the lip. An overhanging page
    // slides off under the torque of its unsupported centre of mass.
    const overX = Math.abs(p.x - desk.x) - desk.w / 2
    const overZ = Math.abs(p.z - desk.z) - desk.d / 2
    if (perched && (overX > 0 || overZ > 0)) {
      pose.updateMatrix()
      const m = pose.matrix.elements
      if (overX > .5 * (width * Math.abs(m[0]) + depth * Math.abs(m[8]))
        || overZ > .5 * (width * Math.abs(m[2]) + depth * Math.abs(m[10]))) perched = false
    }
    const onPile = perched && Math.abs(p.x - x) < width / 2 && Math.abs(p.z - z) < depth / 2
    const surface = (perched ? top : 0) + (onPile ? height : 0) + .0015 + .00055 * i
    // Vertical support of the two rotated half-edges. First contact is
    // the lowest corner, then friction damps the spin and folds it flat.
    const clearance = () => .5 * (width * Math.abs(Math.sin(a.z) * Math.cos(a.x)) + depth * Math.abs(Math.sin(a.x)))
    // Pressure flexes the sheet along its long axis. Relax it as the
    // lowest corner touches so even the bow cannot go below the surface.
    const gap = Math.max(0, p.y - surface - clearance())
    const maxBend = Math.min(.026, gap * .4)
    bend += (-.003 * vn * Math.abs(vn) - bend) * (1 - Math.exp(-16 * dt))
    bend = Math.min(maxBend, Math.max(-maxBend, bend))
    if (p.y > surface + clearance()) return
    velocity.y = Math.max(velocity.y, 0)
    const friction = Math.exp(-16 * dt)
    velocity.multiplyScalar(friction)
    spin.multiplyScalar(friction)
    const pitch = Math.round(a.x / Math.PI) * Math.PI
    const bank = Math.round(a.z / Math.PI) * Math.PI
    a.x = pitch + (a.x - pitch) * friction
    a.z = bank + (a.z - bank) * friction
    p.y = surface + clearance()
    if (perched && (overX > 0 || overZ > 0)) {
      if (overX > overZ) velocity.x += Math.sign(p.x - desk.x) * dt * 5
      else velocity.z += Math.sign(p.z - desk.z) * dt * 5
    } else if (velocity.lengthSq() < .0004 && clearance() < .0015) {
      a.set(pitch, a.y, bank)
      p.y = surface
      moving = false
    }
  }
  return { pose, reset, launch, step, get moving() { return moving }, get bend() { return bend } }
}

const up = new Vector3()

export function createPaperPhysics(room: Group, art: Art, piles = desks, trigger: 'vault'|'slide' = 'vault') {
  // Share the memo atlas and one instance batch across all piles in a room.
  const across = trigger === 'slide'
  const geometry = new PlaneGeometry(width, depth, 1, 6).rotateX(-Math.PI / 2)
  const uv = geometry.attributes.uv
  const [u, v, w, h] = art.map.sheet
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u + uv.getX(i) * w, v + uv.getY(i) * h)
  const pages = piles.flatMap((s, j) => Array.from({ length: 4 }, (_, i) => makePage(s, i, j, across)))
  const bends = new InstancedBufferAttribute(new Float32Array(pages.length), 1)
  geometry.setAttribute('pageBend', bends)
  const material = new MeshLambertMaterial({ map: art.materials.print.map, color: '#f2f2ef', side: DoubleSide })
  const shadow = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide })
  // The same parabola drives the document, its normals and its shadow.
  for (const pass of [material, shadow]) pass.onBeforeCompile = shader => {
    const k = 4 / (depth * depth)
    shader.vertexShader = 'attribute float pageBend;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += pageBend * (1.0 - position.z * position.z * ' + k + ');')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal.z += pageBend * position.z * ' + (2 * k) + ';')
    if (pass === material) shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, diffuse, .68);')
  }
  const batch = new InstancedMesh(geometry, material, pages.length)
  batch.customDepthMaterial = shadow
  geometry.addEventListener('dispose', () => { shadow.dispose(); batch.dispose() })
  batch.name = 'Loose memos'
  batch.castShadow = batch.receiveShadow = true
  room.add(batch)
  function write() {
    pages.forEach(({pose, bend}, i) => {
      pose.updateMatrix()
      batch.setMatrixAt(i, pose.matrix)
      bends.setX(i, bend)
    })
    bends.needsUpdate = true
    batch.instanceMatrix.needsUpdate = true
    batch.computeBoundingSphere()
  }
  write()
  let previous = Infinity, lastTime = -1, inRange = -1
  return (player: Vector3, time: number, dt: number, action: string, restart = false) => {
    const reset = restart || time < lastTime
    if (reset) {
      pages.forEach(page => page.reset())
      previous = Infinity
      inRange = -1
    }
    const travel = across ? player.x : player.z
    const near = action === trigger ? piles.findIndex(({desk,x,z}) => across
      ? Math.abs(player.x-x) < .88 && Math.abs(player.z-z) < 1 && Math.abs(player.y-desk.y-desk.h/2) < .15
      : Math.abs(player.z - desk.z) < .66 && Math.abs(player.x - desk.x) < desk.w / 2 + .1) : -1
    if (near !== -1 && near !== inRange) {
      for (let i = 0; i < 4; i++) pages[near * 4 + i].launch(player, travel > previous ? 1 : -1)
    }
    lastTime = time
    previous = travel
    inRange = near
    let dirty = reset
    for (const page of pages) if (page.moving && dt > 0) {
      const steps = Math.ceil(Math.min(.1, dt) * 120)
      for (let i = 0; i < steps && page.moving; i++) page.step(Math.min(.1, dt) / steps)
      dirty = true
    }
    if (dirty) write()
  }
}

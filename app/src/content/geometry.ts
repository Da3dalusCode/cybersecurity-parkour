import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, Euler,
  BufferAttribute, Group, IcosahedronGeometry, Matrix3, Matrix4,
  Mesh, PlaneGeometry, Quaternion, SphereGeometry, TubeGeometry, Vector3, type Material,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Point } from '../game/types'

const cube = new BoxGeometry()
const quad = new PlaneGeometry()
const ball = new IcosahedronGeometry(.5)
const orb = new SphereGeometry(.5,10,6)
const cylinders = new Map<string, CylinderGeometry>()
const mouldings = new Map<string, BufferGeometry>()
const white = '#ffffff'
const up = new Vector3(0, 1, 0)
const vertex = new Vector3()
const normal = new Vector3()
const paint = new Color()
const basis = new Matrix3()
const local = new Matrix4()
const world = new Matrix4()
const scale = new Vector3()
const offset = new Vector3()
const rotation = new Quaternion()
const orientation = new Euler(0, 0, 0, 'YXZ')

export type Layer = 'body'|'trim'|'oak'|'fabric'|'glass'|'light'|'print'|'signage'|'contact'
export type Finishes = Record<Layer, Material>
export type UV = [number, number, number, number]

// Store vertices at GPU precision as they are built. Growing number[] for
// every layer would repeatedly copy the entire room before the final upload.
// Both page sizes fit an exact number of either UV pairs or XYZ triples.
class VertexStream {
  private chunk=new Float32Array(192)
  private pages:Float32Array[]=[]
  private used=0
  length=0

  constructor(private size:2|3){}

  push(x:number,y:number,z=0){
    if(this.used===this.chunk.length){
      this.pages.push(this.chunk)
      this.chunk=new Float32Array(3072)
      this.used=0
    }
    this.chunk[this.used++]=x
    this.chunk[this.used++]=y
    if(this.size===3)this.chunk[this.used++]=z
    this.length+=this.size
  }
  attribute(){
    const data=new Float32Array(this.length)
    let offset=0
    for(const page of this.pages){
      data.set(page,offset)
      offset+=page.length
    }
    data.set(this.chunk.subarray(0,this.used),offset)
    return new BufferAttribute(data,this.size)
  }
}

// World-space vertex colours and texture coordinates. Each layer becomes one
// indexed mesh, including the little things like keycaps and drawer handles.
class Batch {
  positions = new VertexStream(3)
  normals = new VertexStream(3)
  colours = new VertexStream(3)
  coords = new VertexStream(2)
  indices: number[] = []

  geometry() {
    const data = new BufferGeometry()
    data.setAttribute('position', this.positions.attribute())
    data.setAttribute('normal', this.normals.attribute())
    data.setAttribute('color', this.colours.attribute())
    data.setAttribute('uv', this.coords.attribute())
    data.setIndex(this.indices)
    data.computeBoundingSphere()
    return data
  }
}

export class SetBuilder {
  constructor(private batches = new Map<Layer, Batch>(), private matrix = new Matrix4(),
    private accents?: Map<Layer, Batch>) {}

  /** A temporary modelling space. +Z points out of the front of the object. */
  at(x: number, y: number, z: number, yaw = 0, pitch = 0, roll = 0) {
    const m = new Matrix4().makeRotationFromEuler(orientation.set(pitch, yaw, roll))
    m.setPosition(x, y, z).premultiply(this.matrix)
    return new SetBuilder(this.batches, m, this.accents)
  }

  /** Split furniture by room, optionally keeping the tiny printed labels,
   * contact shadows and indicator lights in one draw call per material. */
  part(options?: {shareDetails: boolean}) {
    return new SetBuilder(new Map(),this.matrix,options?.shareDetails ? this.batches : undefined)
  }

  private batch(layer: Layer) {
    const streams = this.accents && (layer==='print'||layer==='signage'||layer==='contact'||layer==='light')
      ? this.accents : this.batches
    let b = streams.get(layer)
    if (!b) { b = new Batch(); streams.set(layer, b) }
    return b
  }

  private add(shape: BufferGeometry, layer: Layer, colour: string, area?: UV) {
    const { position, normal: surface, uv } = shape.attributes
    const b = this.batch(layer)
    const start = b.positions.length / 3
    const indices = shape.index
    paint.set(colour)
    world.multiplyMatrices(this.matrix, local)
    basis.getNormalMatrix(world)
    for (let i = 0; i < position.count; i++) {
      vertex.fromBufferAttribute(position, i).applyMatrix4(world)
      normal.fromBufferAttribute(surface, i).applyMatrix3(basis).normalize()
      b.positions.push(vertex.x, vertex.y, vertex.z)
      b.normals.push(normal.x, normal.y, normal.z)
      // Subtle darkening at skirting height and the undersides of fixtures.
      const k = layer === 'body' || layer === 'oak' || layer === 'trim'
        ? (vertex.y < .08 ? .87 : 1) * (normal.y < -.6 ? .84 : 1) : 1
      b.colours.push(k * paint.r, k * paint.g, k * paint.b)
      if (layer === 'oak') {
        b.coords.push((vertex.x + vertex.z) * .6, (Math.abs(normal.y) > .7 ? vertex.z : vertex.y) * 1.4)
      } else if (layer === 'fabric') {
        b.coords.push((vertex.x+vertex.z)*1.45, (Math.abs(normal.y)>.7 ? vertex.z : vertex.y)*1.45)
      } else if (area) {
        b.coords.push(area[0] + area[2] * uv.getX(i), area[1] + area[3] * uv.getY(i))
      } else {
        b.coords.push(uv.getX(i), uv.getY(i))
      }
      if (!indices) b.indices.push(start + i)
    }
    if (indices) for (let i = 0; i < indices.count; i++) b.indices.push(start + indices.getX(i))
  }

  block(x: number, y: number, z: number, w: number, h: number, d: number,
    colour: string, layer: Layer = 'body') {
    local.makeScale(w, h, d).setPosition(x, y, z)
    this.add(cube, layer, colour)
  }

  bevel(x: number, y: number, z: number, w: number, h: number, d: number, radius: number,
    colour: string, layer: Layer = 'body') {
    const key = [w,h,d,radius].join('/')
    let hull = mouldings.get(key)
    if (!hull) {
      // The rounded box helper emits three new vertices per triangle. Share
      // coincident face corners once per mould while preserving UV seams.
      hull = mergeVertices(new RoundedBoxGeometry(w,h,d,1,radius),.000001)
      mouldings.set(key,hull)
    }
    local.makeTranslation(x,y,z)
    this.add(hull,layer,colour)
  }

  // Faceted cloth and skin. The last ring sits just inside the next segment.
  limb(a: Point, b: Point, start: number, end: number, colour: string) {
    const axis = vertex.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const len = axis.length()
    rotation.setFromUnitVectors(up,axis.normalize())
    const m = new Matrix4().makeRotationFromQuaternion(rotation)
    m.setPosition(...a).premultiply(this.matrix)
    new SetBuilder(this.batches, m).loft([
      [-start*.45,.001,.001], [0,start,start], [len*.78,end*1.06,end*1.06],
      [len,end,end], [len+end*.13,.001,.001],
    ],colour,7)
  }

  /** A three-point cloth fold. Both faces are visible on thin lapels. */
  fold(a: Point,b: Point,c: Point,colour: string) {
    const stream = this.batch('body')
    const points = [a,b,c].map(p => new Vector3(...p).applyMatrix4(this.matrix))
    const ab = points[1].clone().sub(points[0])
    const ac = points[2].clone().sub(points[0])
    normal.crossVectors(ab,ac).normalize()
    paint.set(colour)
    const start = stream.positions.length / 3
    for (const sign of [1,-1]) for (const v of points) {
      stream.positions.push(v.x,v.y,v.z)
      stream.normals.push(normal.x*sign,normal.y*sign,normal.z*sign)
      stream.colours.push(paint.r,paint.g,paint.b)
      stream.coords.push(0,0)
    }
    stream.indices.push(start,start+1,start+2,start+3,start+5,start+4)
  }

  ball(x: number, y: number, z: number, w: number, h: number, d: number,
    colour: string, layer: Layer = 'body') {
    local.makeScale(w, h, d).setPosition(x, y, z)
    this.add(ball, layer, colour)
  }

  orb(x: number, y: number, z: number, w: number, h: number, d: number,
    colour: string, layer: Layer = 'body') {
    local.makeScale(w, h, d).setPosition(x, y, z)
    this.add(orb, layer, colour)
  }

  wire(knots: Point[], radius: number, colour: string, segments = 8, sides = 4, layer: Layer = 'body') {
    const path = new CatmullRomCurve3(knots.map(p => new Vector3(...p)))
    const tube = new TubeGeometry(path,segments,radius,sides)
    local.identity()
    this.add(tube,layer,colour)
    tube.dispose()
  }

  /** A continuous, closed surface. Each ring samples the same cross section,
   *  with shared normals along the seam. Used for upholstery and foliage. */
  shell(segments: number, rows: number, surface: (angle:number,row:number)=>Point,
    colour: string, layer: Layer = 'body', tint?: (angle:number,row:number)=>number) {
    const stream = this.batch(layer)
    const start = stream.positions.length / 3
    const vectors: Vector3[] = []
    const normals: Vector3[] = []
    paint.set(colour)
    for (let j=0; j<rows; j++) for (let i=0; i<segments; i++) {
      const angle = i * 2 * Math.PI / segments
      const v = new Vector3(...surface(angle,j)).applyMatrix4(this.matrix)
      vectors.push(v)
      normals.push(new Vector3())
      const t = tint ? tint(angle,j) : 1
      stream.positions.push(v.x,v.y,v.z)
      stream.colours.push(paint.r*t,paint.g*t,paint.b*t)
      stream.coords.push(i/segments,j/(rows-1))
    }
    const a = new Vector3(), b = new Vector3()
    for (let j=0; j<rows-1; j++) for (let i=0; i<segments; i++) {
      const p = j*segments+i, q = j*segments+(i+1)%segments
      normal.crossVectors(a.subVectors(vectors[q+segments],vectors[p]),
        b.subVectors(vectors[p+segments],vectors[q])).normalize()
      for (const idx of [p,q,p+segments,q+segments]) normals[idx].add(normal)
      stream.indices.push(start+p,start+q,start+q+segments,start+q+segments,start+p+segments,start+p)
    }
    for (const n of normals) {
      n.normalize()
      stream.normals.push(n.x,n.y,n.z)
    }
  }

  can(x: number, y: number, z: number, radius: number, height: number,
    colour: string, taper = 1, sides = 10, layer: Layer = 'body') {
    const key = taper + '/' + sides
    let hull = cylinders.get(key)
    if (!hull) {
      hull = new CylinderGeometry(taper, 1, 1, sides)
      cylinders.set(key, hull)
    }
    local.makeScale(radius, height, radius).setPosition(x, y, z)
    this.add(hull, layer, colour)
  }

  rod(a: Point, b: Point, thickness: number, colour: string, layer: Layer = 'body') {
    const v = vertex.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const len = v.length()
    rotation.setFromUnitVectors(up, v.normalize())
    offset.set((a[0]+b[0])*.5, (a[1]+b[1])*.5, (a[2]+b[2])*.5)
    local.compose(offset, rotation, scale.set(thickness, len, thickness))
    this.add(cube, layer, colour)
  }

  // Rings are (height, half width, half depth, optional Z offset). Adjacent
  // rings meet with flat-shaded quads instead of a stack of disconnected parts.
  loft(rings: [number, number, number, number?][], colour: string, sides = 10, layer: Layer = 'body',
    tint?: (height: number, angle: number) => Color) {
    const stream = this.batch(layer)
    const p = new Vector3(), q = new Vector3()
    paint.set(colour)
    const loops = rings.map(([y, rx, rz, z = 0]) =>
      Array.from({ length: sides }, (_, i) => {
        const angle = (i + .5) * Math.PI * 2 / sides
        return new Vector3(rx * Math.sin(angle), y, z + rz * Math.cos(angle)).applyMatrix4(this.matrix)
      }))
    for (let row = 1; row < loops.length; row++) for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      const a = loops[row - 1][i], b = loops[row - 1][j], c = loops[row][j], d = loops[row][i]
      normal.crossVectors(p.subVectors(c, a), q.subVectors(d, b)).normalize()
      const idx = stream.positions.length / 3
      let corner = 0
      for (const v of [a, b, c, d]) {
        const tone = tint ? tint(rings[corner < 2 ? row-1 : row][0],
          ((corner===0 || corner===3 ? i : j)+.5)*2*Math.PI/sides) : paint
        stream.positions.push(v.x, v.y, v.z)
        stream.normals.push(normal.x, normal.y, normal.z)
        stream.colours.push(tone.r, tone.g, tone.b)
        stream.coords.push(0, 0)
        corner++
      }
      stream.indices.push(idx, idx+1, idx+2, idx+2, idx+3, idx)
    }
  }

  plane(x: number, y: number, z: number, w: number, h: number,
    colour: string, layer: Layer, area?: UV) {
    local.makeScale(w, h, 1).setPosition(x, y, z)
    this.add(quad, layer, colour, area)
  }

  print(x: number, y: number, z: number, w: number, h: number, area: UV) {
    this.plane(x, y, z, w, h, white, 'print', area)
  }

  label(x: number, y: number, z: number, w: number, h: number, area: UV) {
    this.plane(x, y, z, w, h, white, 'signage', area)
  }

  contact(x: number, y: number, z: number, w: number, d: number) {
    local.makeRotationX(-Math.PI / 2).scale(scale.set(w, d, 1)).setPosition(x, y + .0015, z)
    this.add(quad, 'contact', white)
  }

  finish(name: string, materials: Finishes) {
    const group = new Group()
    group.name = name
    this.batches.forEach((stream, layer) => {
      const mesh = new Mesh(stream.geometry(), materials[layer])
      mesh.name = name + ' · ' + layer
      mesh.castShadow = layer === 'body' || layer === 'oak' || layer === 'fabric'
      mesh.receiveShadow = mesh.castShadow || layer === 'trim'
      group.add(mesh)
    })
    this.batches.clear()
    return group
  }
}

import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BufferGeometry,Float32BufferAttribute,Group,Mesh,MeshBasicMaterial,
  OrthographicCamera,PerspectiveCamera,Scene,type WebGLRenderer
} from 'three'
import {trimBatches} from '../src/game/prepare'

function batch(){
  const scene=new Scene(),parent=new Group()
  const camera=new PerspectiveCamera(60,1,.1,30)
  const shadow=new OrthographicCamera(-2,2,2,-2,.1,30)
  shadow.position.x=20
  shadow.updateMatrixWorld()
  // Three widely separated rows of triangles. The final row ends partway
  // through a chunk so the shadow pass must clamp to the actual index count.
  const geometry=new BufferGeometry(),positions:number[]=[],indices:number[]=[]
  for(const x of [-20,0,20]){
    const i=positions.length/3
    positions.push(x,-1,-3,x+1,-1,-3,x,1,-3)
    for(let n=0;n<(x===20?1500:1536);n++)indices.push(i,i+1,i+2)
  }
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new Float32BufferAttribute(positions,3))
  geometry.setAttribute('uv',new Float32BufferAttribute(new Float32Array(18),2))
  geometry.setIndex(indices)
  const material=new MeshBasicMaterial()
  const mesh=new Mesh(geometry,material)
  scene.add(parent)
  parent.add(mesh)
  const gl={} as WebGLRenderer
  const colorArgs=[gl,scene,camera,geometry,material,parent] as const
  const shadowArgs=[gl,scene,camera,shadow,geometry,material,parent] as const
  return {scene,parent,mesh,geometry,material,colorArgs,shadowArgs}
}

test('color and shadow passes trim separate rows and restore the shared geometry',()=>{
  const {scene,parent,mesh,geometry:g,colorArgs,shadowArgs}=batch()
  trimBatches(scene)
  const hook=mesh.onBeforeRender
  trimBatches(scene)
  assert.equal(mesh.onBeforeRender,hook)
  mesh.onBeforeRender(...colorArgs)
  assert.deepEqual(g.drawRange,{start:1536*3,count:1536*3})
  mesh.onAfterRender(...colorArgs)
  assert.deepEqual(g.drawRange,{start:0,count:Infinity})
  mesh.onBeforeShadow(...shadowArgs)
  assert.deepEqual(g.drawRange,{start:3072*3,count:1500*3})
  mesh.onAfterShadow(...shadowArgs)
  assert.deepEqual(g.drawRange,{start:0,count:Infinity})

  parent.position.x=20
  scene.updateMatrixWorld()
  mesh.onBeforeRender(...colorArgs)
  assert.deepEqual(g.drawRange,{start:0,count:1536*3})
  mesh.onAfterRender(...colorArgs)
  parent.position.x=10
  scene.updateMatrixWorld()
  mesh.onBeforeRender(...colorArgs)
  assert.equal(g.drawRange.count,0)
  mesh.onAfterRender(...colorArgs)
  mesh.frustumCulled=false
  mesh.onBeforeRender(...colorArgs)
  assert.deepEqual(g.drawRange,{start:0,count:Infinity})
})

test('batch culling leaves nonstandard draw ranges, transparent geometry and custom hooks alone',()=>{
  const {scene,mesh,geometry,material}=batch()
  geometry.setDrawRange(3,600)
  trimBatches(scene)
  assert.equal(mesh.onBeforeRender,Mesh.prototype.onBeforeRender)
  geometry.setDrawRange(0,Infinity)
  material.transparent=true
  trimBatches(scene)
  assert.equal(mesh.onBeforeRender,Mesh.prototype.onBeforeRender)
  material.transparent=false
  const hook=()=>{}
  mesh.onBeforeShadow=hook
  trimBatches(scene)
  assert.equal(mesh.onBeforeShadow,hook)
  assert.equal(mesh.onBeforeRender,Mesh.prototype.onBeforeRender)
})

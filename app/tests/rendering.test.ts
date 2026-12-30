import test from 'node:test'
import assert from 'node:assert/strict'
import {Group, Light, Mesh, PerspectiveCamera, Scene, Vector2, Vector3, Vector4, type ShaderMaterial, type WebGLRenderer, type WebGLRenderTarget} from 'three'
import {prepareFloor} from '../src/game/prepare.ts'
import {createLens} from '../src/game/lens.ts'
import {lighting} from '../src/content/Office.tsx'
import {AREAS} from '../src/content/building.ts'

test('changing floors in the lift restores the original lighting without adding lights',()=>{
  const site=new Group(), track=lighting(site)
  const lights=site.children.filter((child):child is Light=>child instanceof Light)
  const visit=(name:string)=>{
    track(new Vector3(...AREAS.find(area=>area.name===name)!.start))
    return lights.map(light=>[light.color.getHex(),light.intensity])
  }
  const morning=visit('Front office')
  assert.notDeepEqual(visit('Server room'),morning)
  assert.deepEqual(visit('Front office'),morning)
  assert.deepEqual(site.children.filter(child=>child instanceof Light),lights)
})

test('floor preparation includes hidden props and restores scene and renderer after a failed draw',()=>{
  const scene=new Scene(), hidden=new Group(), visible=new Group()
  hidden.visible=false
  visible.frustumCulled=false
  scene.add(hidden,visible)
  const viewport=new Vector4(0,0,960,540)
  let target:WebGLRenderTarget|null=null
  const order:string[]=[]
  const gl={
    getRenderTarget:()=>target,
    setRenderTarget:(next:WebGLRenderTarget|null)=>{
      target=next
      next?.addEventListener('dispose',()=>order.push('dispose'))
    },
    getViewport:(v:Vector4)=>v.copy(viewport),
    setViewport:(v:Vector4)=>viewport.copy(v),
    compile(){
      assert.equal(hidden.visible,true)
      assert.equal(hidden.frustumCulled,false)
      order.push('compile')
    },
    render(){
      assert.equal(target?.width,2)
      order.push('draw')
      throw new Error('simulated draw failure')
    },
  }
  assert.throws(()=>prepareFloor(gl as unknown as WebGLRenderer,scene,new PerspectiveCamera(),true),/simulated/)
  assert.deepEqual(order,['compile','draw','dispose'])
  assert.equal(hidden.visible,false)
  assert.equal(hidden.frustumCulled,true)
  assert.equal(visible.visible,true)
  assert.equal(visible.frustumCulled,false)
  assert.equal(target,null)
  assert.deepEqual(viewport.toArray(),[0,0,960,540])
})

test('Auto uses one allocation across scale changes and restores full framing on preset change',()=>{
  let disposed=0
  const frames:number[][]=[], viewports:number[][]=[]
  const wind:number[][]=[]
  const style={transform:'',transformOrigin:''}
  let first:WebGLRenderTarget|undefined
  const gl={
    domElement:{style},capabilities:{maxSamples:4},info:{autoReset:true,reset(){}},
    getSize:(v:Vector2)=>v.set(960,540),
    getDrawingBufferSize:(v:Vector2)=>v.set(1200,675),
    getPixelRatio:()=>1.25,
    setViewport:(...v:number[])=>viewports.push(v),
    setRenderTarget(target:WebGLRenderTarget|null){
      if(!target)return
      if(!first){
        first=target
        first.addEventListener('dispose',()=>disposed++)
      }
      assert.equal(target,first)
      assert.equal(target.scissorTest,true)
      assert.ok(target.viewport.equals(target.scissor))
      frames.push([target.width,target.height,target.viewport.z,target.viewport.w])
    },
    render(object:Scene|Mesh){
      if(object instanceof Mesh)wind.push((object.material as ShaderMaterial).uniforms.rush.value.toArray())
    },
  }
  const lens=createLens(gl as unknown as WebGLRenderer)
  const scene=new Scene(), camera=new PerspectiveCamera()
  for(const scale of [1.25,1,.75,1.25]){
    lens.draw(scene,camera,1,scale)
    assert.equal(!!style.transform,scale<1.25)
    assert.equal(gl.info.autoReset,true)
  }
  assert.deepEqual(frames,[[1200,675,1200,675],[1200,675,960,540],[1200,675,720,405],[1200,675,1200,675]])
  assert.deepEqual(viewports.at(-1),[0,0,960,540])
  lens.draw(scene,camera,1,.75,.8,3.5)
  lens.draw(scene,camera,0,.75)
  assert.equal(style.transform,'')
  assert.equal(style.transformOrigin,'')
  lens.draw(scene,camera,1,1.25)
  // A low-preset draw skips the lens. Coming back out of Rush clears the
  // previous intensity and simulation time, even if no time has passed.
  assert.deepEqual(wind.slice(-2),[[.8,3.5],[0,0]])
  assert.equal(disposed,0)
  lens.dispose()
  assert.equal(disposed,1)
})

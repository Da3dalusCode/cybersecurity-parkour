import assert from 'node:assert/strict'
import test from 'node:test'
import {PerspectiveCamera,Vector3} from 'three'
import {createController} from '../src/game/controller'
import {WORLD} from '../src/content/building'
import {Chase} from '../src/game/camera'
import {DT} from '../src/game/engine'

const bench=WORLD.find(b=>b.label==='studioBench'&&b.x===-36)!
const canopy=WORLD.find(b=>b.label==='pergolaTop'&&b.x===118)!
const scenarios=[
  {scene:'roof canopy',roof:true,x:118,z:-3.9,yaw:Math.PI,zoom:5.7,pitch:1.1},
  {scene:'walk into a late slide',walking:true,x:bench.x+4.8,z:bench.z,yaw:-Math.PI/2},
  {scene:'slide into a vault',slideVault:true,x:-6.5,z:35.7,yaw:0,pitch:-.26},
  {scene:'workcell corner',turn:true,x:68.5,z:-21.78,yaw:Math.PI/2,zoom:5.7}
]
for(const {scene,x,z,yaw,zoom,pitch,roof,walking,slideVault,turn} of scenarios)test('Camera follows '+scene,()=>{
  for(const hz of [30,60,120]){
    const runner=createController(WORLD,()=>{}),view=new Chase(),cam=new PerspectiveCamera(52,16/9,.038,90)
    runner.reset([x,0,z],yaw)
    view.reset(yaw)
    if(zoom)view.distance=zoom
    if(pitch)view.pitch=pitch
    const f=runner.frame,p=new Vector3(),prior=f.position.clone(),actions=new Set<string>()
    const last=new Vector3(),rot=cam.quaternion.clone(),dt=1/hz
    let timer=0,crossed=false
    for(let i=0;i<hz*5;i++){
      if(i===Math.round(hz*.1)&&turn)view.recenter(Math.PI)
      timer+=dt
      while(timer>=DT-1e-8){
        prior.copy(f.position)
        const jump=f.vaultDistance!==undefined
        const slide=slideVault?f.position.z<33&&f.position.z>29:walking&&f.position.x<bench.x+1.8
        runner.step({x:walking?-1:0,z:slideVault?-1:roof?1:0,sprint:!walking,jump,held:jump,slide},DT)
        timer-=DT
      }
      view.advance(dt,false)
      // Sample a continuous path between fixed physics ticks.
      p.lerpVectors(prior,f.position,timer/DT)
      last.copy(cam.position);rot.copy(cam.quaternion)
      view.apply(cam,{...f,position:p},dt,false)
      if(i){
        const step=last.distanceTo(cam.position)*hz/60
        const angle=rot.angleTo(cam.quaternion)*hz/60
        assert.ok(step<.49,`camera cut at ${hz} Hz, frame ${i}: ${step}`)
        assert.ok(angle<.095,`camera whip at ${hz} Hz, frame ${i}: ${angle}`)
      }
      actions.add(f.action)
      if(roof&&Math.abs(cam.position.z-canopy.z)<canopy.d/2){
        assert.ok(cam.position.y<canopy.y-canopy.h/2-.1)
        crossed=true
      }
      if(walking&&Math.abs(cam.position.x-bench.x)<bench.w/2){
        assert.ok(cam.position.y>.15&&cam.position.y<bench.y-bench.h/2-.1)
        crossed=true
      }
      if(walking&&p.x<bench.x-4.8||slideVault&&p.z<24||roof&&p.z>11||turn&&i>hz)break
    }
    if(roof||walking)assert.ok(crossed)
    if(roof||slideVault)assert.ok(actions.has('vault'))
    if(walking||slideVault)assert.ok(actions.has('slide'))
    if(turn)assert.equal(view.yaw,Math.PI)
  }
})

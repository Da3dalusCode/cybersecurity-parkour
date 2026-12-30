import test from 'node:test'
import assert from 'node:assert/strict'
import {ROOF_BOXES,ROOF_SPAWN,ROOF_TASKS} from '../src/content/roofLayout'
import {createController} from '../src/game/controller'

test('roof circuit stays on the stunt line through two overhead crossings',()=>{
  for(const hz of [30,60,120]) {
    const events:string[]=[]
    const c=createController(ROOF_BOXES,e=>events.push(e.type))
    c.reset(ROOF_SPAWN,0)
    const p=c.frame.position
    let jumped=false, goal=0
    for(let i=0;i<hz*30 && goal<ROOF_TASKS.length;i++){
      const target=ROOF_TASKS[goal]
      const dx=target.point[0]-p.x,dz=target.point[2]-p.z
      const dist=Math.hypot(dx,dz)
      const held=goal===2&&p.x>124.6&&p.x<129.55
      const slide=goal===2&&p.x>138.55&&p.x<142.25||goal===3&&p.z<16.85&&p.z>12.8
      c.step({x:dx/dist,z:dz/dist,sprint:true,jump:held&&!jumped||c.frame.vaultDistance!==undefined,held,slide},1/hz)
      if(held)jumped=true
      if(Math.hypot(target.point[0]-p.x,target.point[2]-p.z)<target.radius)goal++
    }
    const status=hz+'Hz at '+p.toArray().join(',')+' after '+events.filter(e=>e!=='step').join(' ')
    assert.equal(goal,ROOF_TASKS.length,status)
    assert.equal(events.filter(e=>e==='slide').length,2,status)
    assert.equal(events.filter(e=>e==='vault').length,7,status)
    assert.equal(events.filter(e=>e==='jump').length,1,status)
    assert.equal(events.filter(e=>e==='impact').length,0,status)
  }
})

test('perimeter contains high-speed jumps from the service deck and solar array',()=>{
  for(const [x,y,z,dx,dz] of [[119,1.44,36,0,1],[152.8,0,5,1,0],[112,0,12,-1,0],[148,0,-7,0,-1]]) {
    const c=createController(ROOF_BOXES,()=>{})
    c.reset([x,y,z],Math.atan2(dx,dz))
    for(let i=0;i<125;i++){
      c.step({x:dx,z:dz,sprint:true,jump:i===5,held:true,slide:false},1/60)
      const p=c.frame.position
      assert.ok(p.x>110&&p.x<155&&p.z>-10&&p.z<38)
    }
  }
})

test('alternate stairs and the raised solar arrays support a walking approach',()=>{
  for(const [x,z,direction,end,minHeight] of [
    [112.52,26.3,1,32.26,1.42],
    [118,17.25,1,23.32,1.42],
    [146,18.16,1,28.23,1.42],
    [152.43,18.79,1,25.18,1.29],
    [141.24,3.39,-1,.66,.795],
  ]){
    const events:string[]=[]
    const c=createController(ROOF_BOXES,e=>events.push(e.type))
    c.reset([x,0,z],direction===1?0:Math.PI)
    const p=c.frame.position
    if(x===118 || x===112.52){
      let last=0
      for(let sample=z;sample<end;sample+=.02){
        const surface=c.frame.groundAt(x,sample,1.5)
        assert.ok(surface>=last,`Drop between stair and landing at ${x},${sample}`)
        last=surface
      }
    }
    for(let i=0;i<60*7 && direction*(end-p.z)>0;i++){
      c.step({x:0,z:direction,sprint:false,jump:false,held:false,slide:false},1/60)
    }
    assert.ok(direction*(p.z-end)>=0,`Blocked at ${p.toArray()}`)
    assert.ok(p.y>=minHeight,`Below landing at ${p.toArray()}`)
    assert.ok(!events.includes('impact'))
  }
})

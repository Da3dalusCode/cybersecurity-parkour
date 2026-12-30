import test from 'node:test'
import assert from 'node:assert/strict'
import {floorAt,WORLD} from '../src/content/building'
import {CARTS,COFFEE,COFFEE_BOXES,COFFEE_REACH,inReach,TRAY} from '../src/content/coffeeLayout'
import {makeWorld,HEIGHT} from '../src/game/controllerWorld'
import {COFFEE_SECONDS,Shift} from '../src/game/shift'

test('coffee rests on a real worktop and is reachable on foot on every floor',()=>{
  const world=makeWorld(WORLD)
  const run=new Shift(0,true)
  run.started=true
  for(const [i,[x,y,z]] of COFFEE.entries()){
    const yaw=i?CARTS[i-1].yaw:0
    const at=(distance:number)=>({x:x+Math.sin(yaw)*distance,y:0,z:z+Math.cos(yaw)*distance})
    if(i){
      assert.equal(floorAt(x),i)
      assert.ok(Math.abs(world.ground(x,z,1.8)+TRAY-y)<.001)
    }else{
      // The kitchen brewer raises its drip tray above the built-in counter.
      assert.ok(Math.abs(world.ground(x,z,1.2)+.103-y)<.001)
    }
    const front=at(.77)
    assert.equal(world.blocked(front.x,0,front.z,HEIGHT),false,'approach blocked at cup '+i)
    run.tick(1/60,{...front,y:1.04})
    assert.ok(!run.coffees.has(i),'cannot collect while leaping overhead')
    run.tick(1/60,front)
    assert.equal(run.coffees.get(i),run.elapsed)
    assert.equal(run.boost,COFFEE_SECONDS)
  }
  assert.equal(run.coffees.size,COFFEE.length)
  assert.equal(run.score,0)
  assert.deepEqual(run.proof,[])
})

test('the full cart serves from both ends, both sides and the rounded corners on each floor',()=>{
  const world=makeWorld(WORLD)
  const carts=COFFEE_BOXES.filter(b=>b.label==='coffeeCart')
  assert.equal(carts.length,CARTS.length)
  for(const [i,b] of carts.entries()){
    for(const sx of [-1,0,1])for(const sz of [-1,0,1]){
      if(!sx&&!sz)continue
      // Leave 50 cm of clearance, going around the planter behind the first cart.
      const x=b.x+sx*(b.w/2+.5)+(i===0&&sx===0&&sz===1?.42:0)
      const z=b.z+sz*(b.d/2+.5)
      const y=world.ground(x,z,.65)
      const run=new Shift([3,4,5,6,7][i])
      run.started=true
      const side='cart '+(i+1)+' approach '+[sx,sz]
      assert.equal(world.blocked(x,y,z,HEIGHT),false,side)
      run.tick(1/60,{x,y,z})
      assert.equal(run.coffees.get(i+1),run.elapsed,side)
      assert.equal(run.boost,COFFEE_SECONDS,side)
      assert.equal(run.coffeeReady(i+1,0),true)
      assert.equal(run.coffeeReady(i+1,run.elapsed),false)
      run.resetAt([x,y,z])
      run.tick(COFFEE_SECONDS,{x,y,z})
      assert.equal(run.boost,0,side)
    }
    assert.equal(inReach(i+1,{x:b.x+b.w/2+.75,y:0,z:b.z+b.d/2+.75}),false)
    assert.equal(inReach(i+1,{x:b.x+b.w/2+.90,y:0,z:b.z}),true)
    assert.equal(inReach(i+1,{x:b.x+b.w/2+1,y:0,z:b.z}),false)
  }
})

test('an early kitchen visit gives one drink and each required stop brews a fresh mug',()=>{
  const run=new Shift(2)
  run.started=true
  const near={x:17.25,y:0,z:-12.1}
  assert.equal(inReach(0,{x:16.5,y:0,z:-13.76}),false,'behind the kitchen wall')
  assert.equal(inReach(0,{x:18.28,y:0,z:-12.1}),false,'at the sink')
  run.tick(1/60,near)
  const early=run.elapsed
  assert.equal(run.boost,COFFEE_SECONDS)
  assert.equal(run.stop,0)
  assert.equal(run.score,0)
  assert.deepEqual(run.proof,[])
  assert.equal(run.coffeeReady(0),false)
  run.tick(COFFEE_SECONDS,near)
  assert.equal(run.boost,0)
  for(let lap=1;lap<=2;lap++){
    while(run.taskIndex!==1&&run.stop<run.config.route.length){
      const [x,y,z]=run.goal.point
      const before=run.stop
      run.tick(1,{x,y,z})
      assert.equal(run.stop,before+1)
    }
    const ready=run.elapsed
    assert.equal(run.coffeeReady(0),true)
    run.tick(1,near)
    const taken=run.elapsed
    assert.equal(run.boost,COFFEE_SECONDS)
    assert.equal(run.taskIndexBefore(),1)
    run.tick(COFFEE_SECONDS,near)
    assert.equal(run.boost,0)
    assert.equal(run.coffeeReady(0),false)
    // Rewind to either side of the stop using recorded shift time.
    assert.equal(run.coffeeReady(0,ready-1/60),false)
    assert.equal(run.coffeeReady(0,ready),true)
    assert.equal(run.coffeeReady(0,taken),false)
  }
  assert.equal(run.coffees.get(0),early)
  assert.equal(run.coffeeReady(0,0),true)
  assert.equal(run.coffeeReady(0,early),false)
})

test('coffee carts have room beside the course and leave other furniture clear',()=>{
  for(const a of COFFEE_BOXES)for(const b of WORLD){
    if(COFFEE_BOXES.includes(b))continue
    if(a.label==='coffeeCart'&&b.kind==='wall'){
      const dx=Math.max(0,Math.abs(a.x-b.x)-(a.w+b.w)/2)
      const dz=Math.max(0,Math.abs(a.z-b.z)-(a.d+b.d)/2)
      assert.ok(Math.hypot(dx,dz)>COFFEE_REACH,'cart at '+a.x+' reaches through '+b.label)
    }
    const overlaps=Math.abs(a.x-b.x)<(a.w+b.w)/2-.001&&Math.abs(a.z-b.z)<(a.d+b.d)/2-.001&&
      Math.abs(a.y-b.y)<(a.h+b.h)/2-.001
    assert.ok(!overlaps,a.label+' at '+a.x+' collides with '+b.label)
  }
})

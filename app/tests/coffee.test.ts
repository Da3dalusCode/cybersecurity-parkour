import test from 'node:test'
import assert from 'node:assert/strict'
import {floorAt,WORLD} from '../src/content/building'
import {CARTS,COFFEE,COFFEE_BOXES,TRAY} from '../src/content/coffeeLayout'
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
      run.tick(1/60,at(-.94))
      assert.ok(!run.coffees.has(i),'cannot reach through the machine')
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

test('coffee carts have room beside the course and leave other furniture clear',()=>{
  for(const a of COFFEE_BOXES)for(const b of WORLD){
    if(COFFEE_BOXES.includes(b))continue
    const overlaps=Math.abs(a.x-b.x)<(a.w+b.w)/2-.001&&Math.abs(a.z-b.z)<(a.d+b.d)/2-.001&&
      Math.abs(a.y-b.y)<(a.h+b.h)/2-.001
    assert.ok(!overlaps,a.label+' at '+a.x+' collides with '+b.label)
  }
})

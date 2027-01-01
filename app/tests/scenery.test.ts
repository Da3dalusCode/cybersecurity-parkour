import test from 'node:test'
import assert from 'node:assert/strict'
import {Shift,SHIFTS} from '../src/game/shift'
import {ground,executiveFloor,terrace,serverFloor,cytekFloor,routeScenery,loadScenery,sceneryReady} from '../src/content/scenery'

test('shifts load just their floor, retries reuse it and free roam prepares all the lifts',async()=>{
  const expected=[ground,ground,ground,ground,executiveFloor,terrace,serverFloor,cytekFloor]
  assert.equal(expected.length,SHIFTS.length)
  expected.forEach((floor,id)=>assert.equal(routeScenery(id),floor,SHIFTS[id].name))
  const office=new Shift(0),warehouse=new Shift(3),roam=new Shift(0,true)
  assert.equal(sceneryReady(office),false)
  const loading=loadScenery(office)
  assert.equal(loadScenery(warehouse),loading)
  await loading
  assert.equal(sceneryReady(warehouse),true)
  assert.equal(sceneryReady(roam),false)
  assert.ok(expected.slice(4).every(f=>!f.ready))
  assert.equal(typeof ground.assets.createGround,'function')
  assert.equal(typeof ground.assets.createCasino,'function')
  await loadScenery(roam)
  assert.ok(sceneryReady(roam))
  for(const create of [executiveFloor.assets.createRobot,terrace.assets.createRoof,
    serverFloor.assets.createDataHall,cytekFloor.assets.createCytek])assert.equal(typeof create,'function')
})

import assert from 'node:assert/strict'
import test from 'node:test'
import {Mesh} from 'three'
import {createAndrew} from '../src/character/model'
import {createMotion} from '../src/character/motion'
import {createController} from '../src/game/controller'
import {Tape} from '../src/game/replay'

test('the Cytek drink follows the recorded hand, leaving the coffee tray and next shift unchanged', t=>{
  const model=createAndrew()
  const motion=createMotion(model.root,model.bones)
  t.after(()=>{motion.dispose();model.dispose()})
  const {cup}=motion
  const tray=cup.clone()
  const controller=createController([],()=>{})
  controller.reset([0,0,0],0)
  motion.setTea(true)
  motion.setCup(true)
  motion.reset()
  motion.step(controller.frame,1/60)
  assert.ok(cup.visible)
  assert.equal(cup.getObjectByName('Coffee')!.visible,false)
  assert.equal(tray.getObjectByName('Coffee')!.visible,true)
  assert.equal(tray.getObjectByName('Tea'),undefined)
  const tea=cup.getObjectByName('Tea')!
  const batch=tea.children[0]
  assert.ok(batch instanceof Mesh)
  assert.equal(tea.children.length,1)
  batch.geometry.computeBoundingBox()
  assert.ok(batch.geometry.boundingBox.max.y>.062,'string crosses the rim')
  assert.ok(batch.geometry.boundingBox.min.y<0,'tag hangs down the outside')
  const tape=new Tape(model)
  tape.record(0,29,0,cup,0,false,false,'idle',0)
  motion.setCup(false)
  motion.step(controller.frame,1/60)
  assert.equal(cup.visible,false)
  const sample=tape.play(0)
  cup.visible=sample.cup
  cup.quaternion.fromArray(sample.pose,sample.pose.length-4)
  assert.ok(cup.visible && tea.visible)
  motion.setTea(false)
  motion.reset()
  motion.setCup(true)
  motion.step(controller.frame,1/60)
  assert.ok(cup.visible && cup.getObjectByName('Coffee')!.visible)
  assert.equal(tea.visible,false)
  motion.setTea(true)
  assert.equal(cup.getObjectByName('Tea'),tea)
})

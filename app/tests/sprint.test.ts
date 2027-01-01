import assert from 'node:assert/strict'
import test,{type TestContext} from 'node:test'
import {bindInput,clearInput,lift,press,readInput} from '../src/game/input'
import {patch,state} from '../src/game/session'

function bindTestKeyboard(t:TestContext){
  const keyboard=new EventTarget()
  const restore:(()=>void)[]=[]
  class Element {}
  for(const [name,value] of Object.entries({
    window:keyboard,document:new EventTarget(),
    HTMLInputElement:Element,HTMLSelectElement:Element,HTMLButtonElement:Element
  })){
    const old=Object.getOwnPropertyDescriptor(globalThis,name)
    Object.defineProperty(globalThis,name,{configurable:true,value})
    restore.push(()=>{
      if(old)Object.defineProperty(globalThis,name,old)
      else Reflect.deleteProperty(globalThis,name)
    })
  }
  const unbind=bindInput(),original=state()
  t.after(()=>{
    unbind()
    clearInput()
    patch(original)
    for(const cleanup of restore)cleanup()
  })
  return (type:'keydown'|'keyup',code:string,shiftKey=false,repeat=false,ctrlKey=false)=>{
    return keyboard.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{code,shiftKey,repeat,ctrlKey}))
  }
}

test('Ctrl shortcuts stay with the browser, C and the touch button still slide',t=>{
  const key=bindTestKeyboard(t)
  patch({phase:'running',panel:null})
  for(const side of ['ControlLeft','ControlRight']){
    for(const code of [side,'KeyW','KeyC','Space']){
      assert.ok(key('keydown',code,false,false,true),code+' should keep its browser default')
      const input=readInput(0)
      assert.equal(input.slide,false)
      assert.equal(input.z,0)
      assert.equal(input.jump,false)
      if(code!==side)key('keyup',code,false,false,true)
    }
    key('keyup',side)
  }
  key('keydown','KeyC')
  assert.ok(readInput(0).slide)
  key('keyup','KeyC')
  assert.equal(readInput(0).slide,false)
  press('KeyC')
  assert.ok(readInput(0).slide)
  lift('KeyC')
  assert.equal(readInput(0).slide,false)
})

// A held modifier doesn't send another keydown after the game clears input.
test('Shift held across an input reset still sprints on the next movement key',t=>{
  const key=bindTestKeyboard(t)
  for(const [side,forward,phase] of [
    ['ShiftLeft','KeyW','running'],['ShiftRight','ArrowUp','loading']
  ] as const){
    patch({phase:'running'})
    key('keydown',side,true)
    key('keydown',forward,true)
    assert.ok(readInput(0).sprint)
    key('keyup',forward,true)
    clearInput()
    patch({phase})
    assert.equal(readInput(0).sprint,false)
    key('keydown',forward,true)
    const running=readInput(0)
    assert.ok(running.sprint&&running.z===-1,side+' still held after reset')
    key('keyup',side,false)
    const walking=readInput(0)
    assert.ok(!walking.sprint&&walking.z===-1,'releasing Shift while moving should walk')
    clearInput()
    key('keydown',forward,false)
    assert.equal(readInput(0).sprint,false)
    key('keyup',forward,false)
    clearInput()
  }
})

test('rolling through a finish cannot restart the shift, including a fresh roll on results',t=>{
  const key=bindTestKeyboard(t)
  patch({phase:'running',panel:null,profile:{...state().profile,mouse:false,sound:false}})
  const run=state().shift
  key('keydown','KeyR')
  assert.ok(readInput(0).roll)
  patch({phase:'result'})
  clearInput()
  key('keydown','KeyR',false,true)
  key('keyup','KeyR')
  for(const code of ['KeyR','KeyZ','Space']){
    key('keydown',code)
    key('keyup',code)
    assert.equal(state().phase,'result')
    assert.equal(state().shift,run)
  }
  key('keydown','KeyT',false,true)
  assert.equal(state().phase,'result')
  key('keydown','KeyT')
  assert.equal(state().phase,'loading')
  assert.notEqual(state().shift,run)
  assert.equal(state().shift.id,run.id)
})

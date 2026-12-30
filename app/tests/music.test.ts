import test from 'node:test'
import assert from 'node:assert/strict'
import {sound} from '../src/game/audio'
import {activateMusic,audioFocus,configure,patch,state,toggleMusic,toggleMute} from '../src/game/session'
import {readProfile} from '../src/game/shift'

test('music is armed on first visit, respects old mutes and remembers an independent opt-out',()=>{
  const saved=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  let data='{}'
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:()=>data,setItem:(_:string,value:string)=>{data=value}
  }})
  try{
    assert.equal(readProfile().music,true)
    data='{"sound":false}'
    assert.equal(readProfile().music,false)
    data='{"sound":false,"music":true}'
    assert.equal(readProfile().music,true)
    toggleMusic()
    activateMusic()
    assert.equal(state().music,'off')
    assert.equal(readProfile().music,false)
  }finally{
    if(saved)Object.defineProperty(globalThis,'localStorage',saved)
    else Reflect.deleteProperty(globalThis,'localStorage')
    patch({music:'ready',profile:readProfile()})
  }
})

test('a gesture starts music once, late loads respect cancellation and mute restores the mix',async t=>{
  const playing:boolean[]=[]
  t.mock.method(sound,'playMusic',(play:boolean)=>playing.push(play))
  t.mock.method(sound,'unlock',()=>{})
  const load=t.mock.method(sound,'loadMusic',async()=>{})
  assert.equal(state().music,'ready')
  configure({sound:false})
  assert.equal(load.mock.callCount(),0)
  activateMusic()
  activateMusic()
  assert.equal(load.mock.callCount(),1)
  toggleMusic()
  await Promise.resolve()
  assert.equal(state().music,'off')
  assert.ok(!playing.includes(true))
  toggleMusic()
  await Promise.resolve()
  assert.equal(state().music,'on')
  assert.equal(state().profile.sound,false)
  assert.equal(playing.at(-1),true)
  toggleMute()
  assert.equal(playing.at(-1),false)
  toggleMute()
  await Promise.resolve()
  assert.equal(playing.at(-1),true)
  assert.equal(state().profile.sound,false)
  patch({phase:'paused'})
  assert.equal(playing.at(-1),false)
  patch({phase:'running'})
  assert.equal(playing.at(-1),true)
  audioFocus(false)
  assert.equal(playing.at(-1),false)
  audioFocus(true)
  assert.equal(playing.at(-1),true)
  toggleMusic()
  assert.equal(playing.at(-1),false)
})

import assert from 'node:assert/strict'
import test from 'node:test'
import {Vector3} from 'three'
import {WORLD} from '../src/content/building'
import {clearance} from '../src/game/camera'
import {HEIGHT,LOW_HEIGHT,makeWorld} from '../src/game/controllerWorld'
import {BACK_DOOR,doors,RACK_07,type DoorState} from '../src/game/roulette'

test('the shelf and freight shutter block a player and the follow camera from either side',()=>{
  for(const key of ['closed','inside','won'] as DoorState[]){
    const world=makeWorld([...WORLD,...doors[key]])
    for(const [x,z,blocked] of [[6.58,RACK_07.z,key==='closed'],[BACK_DOOR.x,BACK_DOOR.z,key!=='won']] as const){
      for(const dy of [0,1])for(const height of [HEIGHT,LOW_HEIGHT]){
        for(const off of [-.7,0,.7])assert.equal(world.blocked(x,dy,z+off,height),blocked,key)
      }
      for(const side of [-1,1]){
        const from=new Vector3(x+side,1.45,z)
        const available=clearance(from,new Vector3(-side*2,0,0),key)
        assert.equal(available<1,blocked,key+' camera')
      }
    }
    // A shortcut cannot be reached by skirting a jamb or crawling under a panel.
    for(let z=45.68;z<54.42;z+=.13){
      if(key!=='won')assert.ok(world.blocked(BACK_DOOR.x,0,z,LOW_HEIGHT))
      if(key==='closed')assert.ok(world.blocked(6,0,z,LOW_HEIGHT)||world.blocked(6.58,0,z,LOW_HEIGHT))
    }
  }
})

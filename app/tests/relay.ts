import assert from 'node:assert/strict'
import {relayAction,state} from '../src/game/session'

export function isolate(){
  const s=state().shift
  const relay=s.relay!
  assert.equal(s.connect(),false)
  for(let i=0;i<4;i++){
    for(let n=0;relay.connected===i&&n<3;n++)relayAction(i)
    assert.equal(relay.connected,i+1)
  }
  relayAction('apply')
  assert.ok(s.contained)
  assert.equal(s.relay,undefined)
}

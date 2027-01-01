import {heading,wrap} from '../src/game/camera'
import type {Engine} from '../src/game/engine'
import {lift,look,press} from '../src/game/input'
import {request,state} from '../src/game/session'

// The tests hold movement separately. Only send look deltas, a single G
// command for camera checks, and real key presses from the current prompts.
// Never write to the controller, camera, route progress or score.
export function aim(game:Engine,smooth=false){
  const {chase,frame,goal,shift}=game
  if(shift.interaction||shift.cutaway||shift.stopped||state().request)return
  if(Math.abs(wrap(chase.inputYaw-chase.yaw))>1e-5)return
  const delta=wrap(heading(frame.position,goal)-chase.yaw)
  if(smooth&&Math.abs(delta)>.15)request('center')
  else look.x=delta
}

export function vaultKey(game:Engine,hold=false,gold=false){
  const distance=game.frame.vaultDistance
  if(hold||distance!==undefined&&(!gold||distance<=1.88))press('Space')
  else lift('Space')
}

type Options={smooth?:boolean;gold?:boolean;jump?:boolean;slide?:boolean}
export function drive(game:Engine,options:Options={}){
  aim(game,options.smooth)
  const {x,z}=game.frame.position
  const id=game.shift.taskIndex, reverse=game.shift.id===1&&id<40
  // The same on-screen prompts name touch buttons on a phone.
  const cue=game.message.replace(/^Hold Jump /,'Hold Space ').replace(/^Slide (now|to slide)/,'C $1')
  const jump=options.jump??(reverse?id===1&&z<11.7&&z>8.1:cue.startsWith('Hold Space'))
  const slide=options.slide??(reverse?id===2&&x>2.6&&x<6.4||id===1&&z<7.9&&z>5.2:
    cue.startsWith('C now')||cue.startsWith('C to slide'))
  vaultKey(game,jump,options.gold)
  if(slide)press('KeyC')
  else lift('KeyC')
}

import {WORLD} from '../content/building'
import {makeWorld,span} from './controllerWorld'
import type {MotionFrame,Point} from './types'

// Use the same solid bounds as movement. Check ahead, including the end of
// a vault, so a narrow window for the next move is visible before touchdown.
const world=makeWorld(WORLD.filter(b=>b.label==='wallLine'||b.kind==='low'||b.kind==='desk'||b.kind==='obstacle'))
export function traversalCue(frame:MotionFrame,goal:Point,jump:string,slide:string){
  const p=frame.position
  if(frame.action==='roll')return ''
  if(frame.action==='slide')return frame.progress>.28&&frame.progress<.96
    ?jump+' on the way out · Slide jump +180':''
  if(frame.action==='wallrun')return frame.progress>.7?'Tap '+jump+' again to kick away.':'Ride the wall over the case.'
  if(frame.action==='fall'&&frame.velocity.y< -1&&(p.y-frame.groundAt(p.x,p.z,p.y)>1.4||frame.velocity.y< -7.5))
    return slide+' now to roll on landing!'
  const dx=goal[0]-p.x,dz=goal[2]-p.z
  const length=Math.hypot(dx,dz)
  if(length<.1)return ''
  const x=dx/length,z=dz/length
  for(const b of world.near(p.x+x*1.9,p.z+z*1.9)){
    if(b.label==='wallLine'&&Math.abs(p.x-b.x)<1.45&&Math.abs(z)>.9){
      const start=(b.z-p.z)*z-b.d/2
      if(start< -.1&&start> -3.4)return 'Optional · '+jump+' beside the stripes to wall run.'
    }
    if(b.kind==='wall')continue
    const d=span(b,p.x,p.z,x,z)
    if(!d||d.enter>=length)continue
    if(b.kind==='low'){
      if(d.enter<3.3&&b.bottom-p.y<1.78)return slide+' now to slide underneath!'
      continue
    }
    if(d.enter>3.25||frame.grounded&&b.top-p.y<=.28)continue
    if(b.h>1.17)return 'Hold '+jump+' to climb up!'
    if(d.exit-d.enter>2.05)return 'Hold '+jump+' to jump on top!'
  }
  return ''
}

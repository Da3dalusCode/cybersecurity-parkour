import {WORLD} from '../content/building'
import {heading,wrap} from './camera'
import {makeWorld,span} from './controllerWorld'
import type {MotionFrame,Point} from './types'

// Check permanent dividers, including glass, but leave the runner free to
// vault or slide past furniture. Allow room for the runner at a door jamb.
const walls=makeWorld(WORLD.filter(b=>b.kind==='wall'&&b.h>1.6)
  .map(b=>({...b,w:b.w+.48,d:b.d+.48})))
function clearPassage(p:{x:number;z:number},x:number,z:number){
  const dx=x-p.x,dz=z-p.z
  // The spatial index includes 1.5 metres on either side of each query.
  const n=Math.ceil(Math.hypot(dx,dz)/3)
  for(let i=0;i<n;i++){
    const t=(i+.5)/n
    for(const b of walls.near(p.x+t*dx,p.z+t*dz)){
      const hit=span(b,p.x,p.z,dx,dz)
      if(hit&&hit.enter<1)return false
    }
  }
  return true
}

// Doorway markers are navigational, never mandatory checkpoints. Don't
// send someone back through a turn they've already cut successfully.
export function pastCorner(p:{x:number;z:number},bend:Point,exit:Point){
  const x=p.x-bend[0],z=p.z-bend[2],dx=exit[0]-bend[0],dz=exit[2]-bend[2]
  const length=Math.hypot(dx,dz)
  return x*dx+z*dz>.9*length&&Math.abs(x*dz-z*dx)<2.5*length&&clearPassage(p,exit[0],exit[2])
}

// On a missed turn, point back into the open aisle instead of through the
// intervening wall. As soon as the destination clears, drop this marker.
export function rejoinPoint(frame:MotionFrame,from:Point,to:Point):Point|undefined {
  const p=frame.position
  if(clearPassage(p,to[0],to[2]))return
  const dx=from[0]-to[0],dz=from[2]-to[2]
  const n=Math.ceil(Math.hypot(dx,dz)/1.25)
  for(let i=1;i<=n;i++){
    const t=i/n,x=to[0]+dx*t,z=to[2]+dz*t
    if(clearPassage(p,x,z))return [x,frame.groundAt(x,z,to[1]+(from[1]-to[1])*t+.25),z]
  }
}

// Bearing is measured from the runner, not the end of the camera boom.
// In a tight aisle the next stop can be behind Andrew but still on screen.
export function turnCue(frame:MotionFrame,yaw:number,target:Point,next:Point|undefined,off:boolean){
  const p=frame.position
  const angle=wrap(heading(p,target)-yaw)
  const direction=(a:number):'back'|'right'|'left'=>Math.abs(a)>2.5?'back':a>0?'right':'left'
  if(Math.abs(angle)>(off?.32:.79))return {turn:direction(angle),when:'now'}
  if(!next||off||Math.abs(angle)>.61)return
  const lead=Math.max(8.5,Math.hypot(frame.velocity.x,frame.velocity.z)*1.35)
  if(Math.hypot(target[0]-p.x,target[2]-p.z)>lead)return
  const exit=Math.atan2(next[0]-target[0],target[2]-next[2])
  const bend=wrap(exit-yaw)
  if(Math.abs(bend)>.78)return {turn:direction(bend),when:'ahead'}
}

// Use the same solid bounds as movement. Check ahead, including the end of
// a vault, so a narrow window for the next move is visible before touchdown.
const world=makeWorld(WORLD.filter(b=>b.label==='wallLine'||b.kind==='low'||b.kind==='desk'||b.kind==='obstacle'))
export function traversalCue(frame:MotionFrame,goal:Point,jump:string,slide:string){
  const p=frame.position
  // A jump can be queued as the feet plant. Show the striped wall cue
  // before entering the vault window for a case directly after a drop.
  const rolling=frame.action==='roll'
  if(rolling&&frame.progress<.6)return ''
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
    if(b.label==='wallLine'&&frame.vaultDistance===undefined&&Math.abs(p.x-b.x)<1.45&&Math.abs(z)>.9){
      const start=(b.z-p.z)*z-b.d/2
      if(start< -.1&&start> -3.4)return 'Optional · '+jump+' beside the stripes to wall run.'
    }
    if(rolling||b.kind==='wall')continue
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

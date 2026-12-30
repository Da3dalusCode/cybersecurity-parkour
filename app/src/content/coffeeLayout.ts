import type {Box,Point} from '../game/types'
import {RADIUS} from '../game/controllerWorld'

// In floor order. Keep the sprint line open and put the serving edge toward it.
// The robot's lane is reserved, so its cart is just beyond the first turn.
export const CARTS=[
  {x:8.23,z:24.94,yaw:Math.PI},
  {x:82.50,z:10.85,yaw:Math.PI/2},
  {x:116.50,z:15.2,yaw:Math.PI/2},
  {x:196.50,z:8.6,yaw:Math.PI/2},
  {x:257.50,z:13.1,yaw:Math.PI/2},
]
export const CART_WIDTH=1.42,CART_DEPTH=.72,WORKTOP=.96
export const CUP_X=.35,CUP_Z=.224,TRAY=.018
export const COFFEE_BOXES:Box[]=[]
// The existing kitchen has its own built-in brewer and cutaway during errands.
export const COFFEE:Point[]=[[16.5,1.028,-13.056]]
// Take a drink anywhere along the counter in front of the built-in machine.
// Only its serving edge is reachable, the back is against the kitchen wall.
const counters:Pick<Box,'x'|'z'|'w'|'d'>[]=[{x:16.5,z:-12.78,w:.52,d:0}]
for(const {x,z,yaw} of CARTS){
  const s=Math.sin(yaw),c=Math.cos(yaw)
  function box(label:string,dx:number,dz:number,w:number,d:number,base:number,h:number){
    const b:Box={label,kind:'prop',x:x+c*dx+s*dz,y:base+h/2,z:z-s*dx+c*dz,
      w:Math.abs(c*w)+Math.abs(s*d),d:Math.abs(s*w)+Math.abs(c*d),h}
    COFFEE_BOXES.push(b)
    return b
  }
  counters.push(box('coffeeCart',0,0,CART_WIDTH,CART_DEPTH,0,WORKTOP))
  box('espressoMachine',-.325,-.041,.58,.51,WORKTOP,.59)
  COFFEE.push([x+c*CUP_X+s*CUP_Z,WORKTOP+TRAY,z-s*CUP_X+c*CUP_Z])
}

// One arm beyond the runner's capsule. Measure to the nearest point on the
// worktop, so a pass at the machine end counts as much as one by the cup.
export const COFFEE_REACH=RADIUS+.65
export function inReach(i:number,p:{x:number;y:number;z:number}){
  const b=counters[i]
  if(Math.abs(COFFEE[i][1]-p.y-1)>.67||i===0&&p.z<b.z)return false
  const dx=Math.max(0,Math.abs(p.x-b.x)-b.w/2)
  const dz=Math.max(0,Math.abs(p.z-b.z)-b.d/2)
  return dx*dx+dz*dz<=COFFEE_REACH**2
}

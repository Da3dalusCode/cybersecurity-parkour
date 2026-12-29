import type {Box,Point} from '../game/types'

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
for(const {x,z,yaw} of CARTS){
  const s=Math.sin(yaw),c=Math.cos(yaw)
  function box(label:string,dx:number,dz:number,w:number,d:number,base:number,h:number){
    COFFEE_BOXES.push({label,kind:'prop',x:x+c*dx+s*dz,y:base+h/2,z:z-s*dx+c*dz,
      w:Math.abs(c*w)+Math.abs(s*d),d:Math.abs(s*w)+Math.abs(c*d),h})
  }
  box('coffeeCart',0,0,CART_WIDTH,CART_DEPTH,0,WORKTOP)
  box('espressoMachine',-.325,-.041,.58,.51,WORKTOP,.59)
  COFFEE.push([x+c*CUP_X+s*CUP_Z,WORKTOP+TRAY,z-s*CUP_X+c*CUP_Z])
}

export function inReach(i:number,p:{x:number;y:number;z:number}){
  const [x,y,z]=COFFEE[i]
  const dx=p.x-x,dz=p.z-z
  if(dx*dx+dz*dz>1||Math.abs(y-p.y-1)>.67)return false
  // A pass along the front or either end works. No reaching through the back.
  return i===0||dx*Math.sin(CARTS[i-1].yaw)+dz*Math.cos(CARTS[i-1].yaw)>-.12
}

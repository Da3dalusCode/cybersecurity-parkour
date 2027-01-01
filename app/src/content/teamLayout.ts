import type {Box} from '../game/types'
import type {Seat} from './staffReactions'
import {SUITE_X as west} from './privateLayout'

// The plan uses the north-west corner of the office as its origin.
const pi=Math.PI,half=pi/2
export const TEAM_BOXES:Box[]=[]
export const TEAM_SEATS:Seat[]=[]
export const FURNITURE_YAW=new Map<Box,number>()

// Each desk bank has a local frame. Its short, uncluttered end projects
// into the running line while the rest belongs to two facing rows of staff.
function at(x:number,z:number,yaw=0){
  const c=Math.round(Math.cos(yaw)),s=Math.round(Math.sin(yaw))
  function spot(u:number,v:number){return {x:west+x+c*u+s*v,z:z-s*u+c*v}}
  function box(label:string,kind:Box['kind'],u:number,v:number,w:number,h:number,d:number,base=0){
    const b={label,kind,...spot(u,v),y:base+h/2,w:c?w:d,h,d:c?d:w}
    TEAM_BOXES.push(b)
    return b
  }
  function chair(u:number,v:number,side:number,id?:number){
    const seat={...spot(u,v),y:0,facing:yaw+(side>0?pi:0)}
    if(id!==undefined)TEAM_SEATS.push({...seat,id})
    box(id===undefined?'studentChair':'teamStaff','prop',u,v,.71,id===undefined?1.12:1.46,.71)
    return {...seat,id}
  }
  return {x:west+x,z,yaw,box,chair}
}

export const BANKS:{x:number;z:number;yaw:number;staff:(number|undefined)[];start:number}[]=[]
function bank(x:number,z:number,yaw:number,staff:(number|undefined)[],start=1.22){
  const p=at(x,z,yaw)
  const rows=staff.length/2
  BANKS.push({x:p.x,z,yaw,staff,start})
  for(let i=0;i<rows;i++){
    const u=start+.945+i*1.89
    p.box('teamDesk','desk',u,0,1.89,.765,1.6)
    p.box('teamScreen','prop',u,0,.74,.51,.5,.765)
    for(const side of [-1,1])p.chair(u,side*1.175,side,staff[i*2+(side>0?1:0)])
  }
}

function vault(x:number,z:number,yaw:number,staff:(number|undefined)[]){
  const b=at(x,z,yaw).box('teamVault','desk',0,0,2.44,.78,1)
  FURNITURE_YAW.set(b,yaw)
  bank(x,z,yaw,staff)
}
function standing(x:number,z:number){
  const p=at(x,z)
  p.box('teamStanding','low',0,0,3.28,.112,.90,1.065)
  for(const side of [-1,1])p.box('standingLeg','prop',side*1.47,0,.115,1.065,.78)
}
function counter(x:number,z:number,width:number,yaw=0){
  const b=at(x,z,yaw).box('teamCounter','desk',0,0,width,.78,1)
  FURNITURE_YAW.set(b,yaw)
}

// Print room and the two parallel Support aisles. The continuous lane at
// x=12.6 belongs to Sam. Nothing here depends on when he walks through.
standing(34,57)
counter(34,49,4.4)
vault(27,43,half,[3,undefined,undefined,11])
vault(19.2,43,half,[undefined,5,2,undefined])
standing(7,36)
bank(7,36,0,[undefined,13],1.64)
vault(15.9,29,-half,[12,undefined,undefined,undefined])
vault(24,29,-half,[undefined,4,undefined,9])
at(33,29).box('projectTable','desk',0,0,3.4,.78,2.9)
counter(53,29,4.45,-half)

// Training and the long row of windows. The clear side at each standing
// desk leaves room to pass on foot, including the robot's curved detour.
vault(59,21,pi,[2,undefined,undefined,7])
bank(59,21,0,[undefined,11,undefined,undefined],1.4)
standing(59,14)
bank(59,14,pi,[undefined,12,undefined,undefined],1.64)
bank(59,14,0,[6,undefined],3.2)
at(67,7).box('trainingTable','desk',0,0,3.24,.78,3.6)
vault(76,15,pi,[undefined,3,undefined,undefined])
standing(76,25)
bank(76,25,pi,[13,undefined,undefined,undefined],1.64)
vault(76,36,pi,[4,undefined,undefined,5])
vault(75.86,46,pi,[undefined,11,undefined,undefined])

// A clean centre strip on the boardroom table leads all the way to the
// opposite doors. The participants sit outside the path of the slide.
const board=at(62,54)
board.box('boardTable','desk',0,0,8,.78,2.28)
export const BOARD_CHAIRS:ReturnType<typeof board.chair>[]=[]
for(const [i,u] of [-2.8,-.95,.95,2.8].entries()){
  BOARD_CHAIRS.push(board.chair(u,-1.79,-1,[6,undefined,8,12][i]))
  BOARD_CHAIRS.push(board.chair(u,1.79,1,[undefined,9,7,undefined][i]))
}
counter(47,47,4.5)
standing(47,37)

// Furnish the remaining work areas without obstructing a late turn.
bank(30,30.9,-half,[undefined,13,undefined,undefined],.64)
bank(40.9,38,pi,[undefined,12,undefined,undefined],.29)
bank(63.9,36,pi,[5,undefined,undefined,2,undefined,undefined],.08)
for(const [x,z] of [[1.7,27],[80,1.8],[79.9,58.7],[39.05,65.54],[50.9,58.95],[60.3,43.17],[42,30.95],[57,60]]){
  at(x,z).box('planter','prop',0,0,.64,1.48,.64)
}
for(const [x,z,yaw=0] of [[37.74,49.47],[37.74,50.98],[37.49,67.61,pi],[44.94,45.67],[36.97,41.36]]){
  FURNITURE_YAW.set(at(x,z).box('printer','prop',0,0,1.55,1.31,1.1),yaw)
}
for(const [x,z,width,yaw=0] of [[35,68.92,6,pi],[29.4,49,3.68],[37.3,56.95,3.15],[63,40.36,5.25,pi],
  [60,49.65,5.53],[65.55,49.65,5.49],[46,57.27,5.02,pi],[79.74,10.93,3.14,pi],[8.12,46.31,4.45,pi]]){
  FURNITURE_YAW.set(at(x,z).box('supply','desk',0,0,width,1.13,.69),yaw)
}

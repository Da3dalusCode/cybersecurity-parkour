import type {Box,Point} from './types'

export type Bet='red'|'black'
export type Wager='express'|'jackpot'|'house'
export const SPIN_TIME=2.5
export const LOSS_SECONDS=5
// Front face of the shelf. Keep the interaction off the main shipping aisle.
export const RACK_07={x:7.14,z:49.7,width:2.55,depth:1.12,travel:2.68}
export const BACK_DOOR={x:-.85,z:47.5,width:2.1}
export const exitCheckpoint:Point=[BACK_DOOR.x-.65,0,BACK_DOOR.z]
export function atRack({x,y,z}:{x:number;y:number;z:number}){
  return Math.abs(z-RACK_07.z)<=1.65&&x>=7.09&&x<=8.79&&y>=-.1&&y<1.5
}
export const tableSpot:Point=[3.35,0,50.95]
export function inClub({x,z}:{x:number;z:number}){
  return z>45.6&&z<54.5&&x>BACK_DOOR.x&&x<6
}
// The camera and body use the same barriers. The shelf parks alongside the
// entrance and only a win removes the rear shutter.
const rack:Box={kind:'wall',label:'rack07',x:RACK_07.x-RACK_07.depth/2,y:1.41,z:RACK_07.z,
  w:RACK_07.depth,h:2.82,d:RACK_07.width}
const parked:Box={...rack,z:rack.z-RACK_07.travel}
const door:Box={kind:'wall',label:'lockedExit',x:BACK_DOOR.x,y:1.42,z:BACK_DOOR.z,w:.16,h:2.84,d:BACK_DOOR.width}
export const doors={closed:[rack,door],inside:[parked,door],won:[parked]}
export type DoorState=keyof typeof doors
export function slideProgress(time:number){
  const t=Math.min(1,Math.max(0,time/.62))
  return t*t*(3-2*t)
}
// A clean full circuit scores about 16,750. The express run earns ~6,500
// before the payout. A match puts those runs within one good trick.
export const PAYOUT={express:10500,jackpot:12000,house:0} as const
const red=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36])
export const pocketColor=(pocket:number)=>pocket===0?'green':red.has(pocket)?'red':'black'

// A spin is outside simulation time. The run resumes only on explicit input,
// so the player can read the result and reclaim their mouse before moving.
export class Roulette {
  elapsed=0
  spin:number|null=null
  bet?:Bet
  pocket=0
  get result():Wager{
    return !this.pocket?'jackpot':pocketColor(this.pocket)===this.bet?'express':'house'
  }
  play(bet:Bet){
    if(this.spin!==null)return
    this.bet=bet
    this.pocket=Math.floor(Math.random()*37)
    this.spin=0
  }
  step(dt:number){
    this.elapsed+=dt
    if(this.spin===null)return false
    const spinning=this.spin<SPIN_TIME
    this.spin+=dt
    return spinning&&this.spin>=SPIN_TIME
  }
}

export const enterClub:Point[]=[[5.95,0,RACK_07.z],tableSpot]
const backWay:Point[]=[[3.35,0,BACK_DOOR.z],[-2.5,0,BACK_DOOR.z]]
export const shortcut:Point[]=[...backWay,[-6.5,0,46]]
export const jackpot:Point[]=[...backWay,[-6.5,0,46],[-6.5,0,35.5],[-6.5,0,23.2]]
export const resumeAssembly:Point[]=[[7.1,0,49.7],[9.1,0,49.7],[9.1,0,58],[12.65,0,58]]

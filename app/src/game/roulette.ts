import type {Point} from './types'

export type Bet='red'|'black'
export type Wager='express'|'jackpot'|'house'
export const SPIN_TIME=2.5
export const LOSS_SECONDS=5
// A clean bridge run earns about 5,100 more points than taking the shortcut.
// Pay for that opportunity once, leaving a well-executed long route competitive.
export const PAYOUT={express:5000,jackpot:6000,house:0} as const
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

export const shortcut:Point[]=[[-6.35,0,53.25],[-11.85,0,53.25],[-11.85,0,48.5]]
export const jackpot:Point[]=[[-6.5,0,53.25],[-6.5,0,46],[-6.5,0,35.5],[-6.5,0,23.2]]

import type {MoveEvent} from './types'

export const RUSH_SECONDS=3
export const RUSH_SPEED=1.30
export const LINK_SECONDS=3.25
export const EXTRA_SECONDS=.8
export const VAULT_RANGE=3.25
export const PERFECT_NEAR=1.0
export const PERFECT_FAR=1.92

// All timing uses the shift clock so calls, replanning and pauses are free.
// Only stunts that scored reach this meter. A banked Rush survives a quiet
// stretch, but a stumble or a reset drops it.
export class Rush {
  private until=0
  private last=-Infinity
  private links=0
  private hasTraversal=false
  ready=false
  readonly styles=new Set<MoveEvent['type']>()
  best=0
  uses=0
  extendedAt=-Infinity

  remaining(now:number){return Math.max(0,Math.round((this.until-now)*60))/60}
  charge(now:number){
    if(this.ready)return 3
    return now-this.last<LINK_SECONDS?Math.min(2,this.links):0
  }
  get needsVariation(){return this.links>=2&&!this.hasTraversal}
  cancel(){
    this.last=this.extendedAt=-Infinity
    this.until=this.links=0
    this.hasTraversal=this.ready=false
    this.styles.clear()
  }
  spend(now:number){
    if(!this.ready)return false
    this.cancel()
    this.until=now+RUSH_SECONDS
    this.uses++
    return true
  }
  trick(type:MoveEvent['type'],now:number){
    if(this.remaining(now)>0){
      if(!this.styles.has(type)){
        this.styles.add(type)
        this.extendedAt=now
        this.until+=EXTRA_SECONDS
        this.best=Math.max(this.best,this.styles.size)
      }
    }else if(!this.ready){
      if(now-this.last>=LINK_SECONDS){
        this.links=0
        this.hasTraversal=false
      }
      this.last=now
      if(type!=='jump')this.hasTraversal=true
      this.ready=++this.links>=3&&this.hasTraversal
    }
  }
}

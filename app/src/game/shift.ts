import { TASKS, WING_TASKS, SPAWN, VAULTS } from '../content/layout'
import {EXEC_TASKS} from '../content/executiveLayout'
import {ROOF_TASKS} from '../content/roofLayout'
import {DATA_TASKS} from '../content/dataLayout'
import type { MoveEvent, Point } from './types'

export const INTERACTION_TIME=.92
export const REFILL_TIME=2.2
export const WATER:Point[]=[[-.955,0,30.98],[-1.43,0,12.5],[-6.53,0,12.5]]
export const SHIFTS = [
  { name: 'Morning rounds', brief: 'Finish four errands at your own pace. The desks are faster.', route: [0,1,2,3], limit: 0, pages: 0, par: 35 },
  { name: 'Paper chase', brief: 'Run the office in reverse. Grab five lost memos on the way.', route: [2,1,0,3], limit: 0, pages: 5, par: 45 },
  { name: 'Out of office', brief: 'Two laps. Eight stops. Sixty seconds before the building closes.', route: [0,1,2,3,0,1,2,3], limit: 60, pages: 0, par: 42 },
  { name: 'South wing', brief: 'Six stops from reception to the recording balcony and shipping floor.', route: [4,5,6,7,8,9], limit: 0, pages: 0, par: 27 },
  { name: 'Sam’s robot', brief: 'An executive demo goes wrong. Cut three circuits, then yell the shutdown command.', route: [10,11,12,13,14], limit: 0, pages: 0, par: 34 },
  { name: 'On the roof', brief: 'Cross the terrace and service deck. Reset the AC and check the solar array.', route: [15,16,17,18,19], limit: 0, pages: 0, par: 40 },
  { name: 'Server room', brief: 'The whole building is shaking. Race through the data hall and rebalance the clusters.', route: [20,21,22,23,24], limit: 0, pages: 0, par: 38 },
] as const
// Keep stable IDs for existing local saves and the online boards.
export const CAMPAIGN=[0,3,4,5,6] as const
export const SHIFT_ORDER:number[]=[...CAMPAIGN,1,2]
export const nextShift=(id:number,profile:Profile)=>{
  if(id===6)return unlocked(1,profile)?1:0
  return SHIFT_ORDER[SHIFT_ORDER.indexOf(id)+1]
}
export const ASSIGNMENTS=[
  'Vault all three desks on the way to the printer',
  'Collect ten memos before clocking out',
  'Complete both laps without a stumble or reset',
  'Slide under both workbenches',
  'Trip all three circuits in under 18 seconds',
  'Build a five-move chain on the roof',
  'Vault, slide and jump in a single run'
]
export const STOPS=[...TASKS,...WING_TASKS,...EXEC_TASKS,...ROOF_TASKS,...DATA_TASKS]
const lapLine={...TASKS[3],point:SPAWN,radius:1.35,title:'Start lap two',room:'Front office'}
export const unlocked=(id:number,profile:Profile)=>!!SHIFTS[id]&&(id===0||id>=3||!!profile.records[id-1]?.stars)
export const MEMOS: Point[] = [
  [0,1.35,8], [0,1.35,3.3], [0,1.35,-1.4], [0,.95,-7.8],
  [4.9,.95,-11.6], [9,1.75,-12.9], [13.2,.95,-11.6],
  [16.5,1.38,-2.15], [11.1,1.2,-1.5], [16.5,1.65,4.1], [16.5,1.99,8],
  [9.6,1.22,12.5], [5,.49,12.5],
  [6.25,1.6,20.6],[10,1.3,23.2],[16.5,2.11,26.2],[16.5,1.48,30.8],
  [8.2,1.64,35.5],[1.8,1.46,35.5],[-6.5,.48,30.1],[-6.5,1.39,26.55],
  [-2.5,1.4,23.2],[2,1.37,23.2],[-4.23,2.01,39.095],[.71,1.46,28.26],
  [-2.31,1.26,29.47],[18.82,2.7,39.54],[-8.15,1.55,29.64],
  [76.2,1.44,8],[80.1,1.4,8],[84,1.5,13.24],[84,1.85,25.38],[65.4,1.4,33],
  [55,1.4,27.4],[55,1.4,21.5],[55,1.4,15.6],[69.7,2.13,21.45],[50.17,2,20.6],
  [118,1.46,2.45],[118,1.5,7.48],[118,2.45,25],[128.8,2.82,31.75],[141.4,1.93,31.75],
  [146,1.87,25.3],[146,.52,14],[146,1.55,6],[136,1.42,-3],[121,.93,-3],
  [198,1.55,5],[198,1.3,12],[198,1.6,19],[198,1.5,26],[204,1.56,35],[211,1.6,35],
  [218,1.4,27],[218,1.54,20],[213,1.4,13],[208,1.34,19],[208,.55,24],[208,1.56,29],
  [208,2.11,39],[208,1.56,46],[208,1.35,51]
]
export const KNITS = [['Navy',[1,1,1]],['Spruce',[.74,1.55,.57]],['Cabernet',[2.1,.61,.55]],['Smoke',[1.53,1.22,.74]],['Royal',[.72,1.43,2.35]],['Copper',[3.15,1.15,.32]]] as const
export const LEVELS = ['Desk jockey','Aisle sprinter','Cubicle climber','Wall runner','Office legend','Chief stunt officer']
const thresholds = [0, 300, 850, 1500, 2500, 4000]
export const levelOf = (xp: number) => thresholds.filter(n=>xp>=n).length
export const nextLevel = (xp: number) => thresholds[levelOf(xp)] ?? 0
export const timeText = (s: number) => {
  const tenths = Math.max(0, Math.floor(s*10))
  return Math.floor(tenths/600) + ':' + String(Math.floor(tenths/10)%60).padStart(2,'0') + '.' + tenths%10
}
type RecordCard = { best: number; time: number; stars: number }
export type Profile = {
  xp: number; knit:number; records: RecordCard[]; sound: boolean; reduced: boolean; quality:'auto'|'high'|'low'; assists:boolean; mouse:boolean
}
const key = 'xceltek.parkour.v1'
export function readProfile(): Profile {
  let save: Partial<Profile> = {}
  try { save = JSON.parse(localStorage.getItem(key) || '{}') || {} } catch { /* private browsing */ }
  const bool = (value: unknown, fallback: boolean)=>typeof value==='boolean'?value:fallback
  const positive = (v: unknown)=>typeof v==='number' && isFinite(v) && v>0 ? v : 0
  return {
    knit:Number.isInteger(save.knit)&&positive(save.knit)<levelOf(positive(save.xp))?positive(save.knit):0,
    xp: positive(save.xp), sound: bool(save.sound,true), assists: bool(save.assists,true),mouse:bool(save.mouse,true),
    reduced: bool(save.reduced,typeof matchMedia==='function' && matchMedia('(prefers-reduced-motion: reduce)').matches),
    quality: save.quality==='high'||save.quality==='low'?save.quality:'auto',
    records: SHIFTS.map((_,i)=>{
      const r=save.records?.[i]
      return {time:positive(r?.time),best:positive(r?.best),stars:Math.min(3,positive(r?.stars))}
    })
  }
}
export function saveProfile(profile: Profile) {
  try { localStorage.setItem(key,JSON.stringify(profile)); return true } catch { return false }
}
const tricks: Partial<Record<MoveEvent['type'], [string,number]>> = {
  vault:['Speed vault',100],slide:['Power slide',65],wallrun:['Wall run',210],walljump:['Wall kick',150],
  climb:['Climb up',85],roll:['Safety roll',115],jump:['Jump',25]
}
export const events = ['checkpoint','vault','slide','wallrun','walljump','climb','roll','jump','stumble','recover','reset','shutdown','moveA','moveB'] as const
type Position={x:number;y:number;z:number}
export class Shift {
  readonly config
  elapsed = 0
  started = false
  stop = 0
  score = 0
  collected = new Set<number>()
  styles = new Set<string>()
  moves = 0
  chain = 0
  longest = 0
  lastTrick = -10
  lastAction = ''
  lastSpot: Point = [0,0,0]
  until = 0
  toast = ''
  bonus = 0
  toastId = 0
  injuries = 0
  lastStamp = -10
  outcome: 'success' | 'timeout' | null = null
  timeBonus = 0
  gained = 0
  previousLevel = 0
  newBest = false
  constructor(public id: number,readonly roam=false) { this.config = SHIFTS[id] }
  get taskIndex() { return this.config.route[Math.min(this.stop,this.config.route.length-1)] }
  get goal() { return this.id===2&&this.stop===3?lapLine:STOPS[this.taskIndex] }
  get wing() {return this.id===3}
  get robot() {return this.id===4}
  get roof() {return this.id===5}
  get finale(){return this.id===6&&!this.roam}
  migrating=false
  migrated=false
  batches:(0|1)[]=[]
  get loads(){
    const a=this.batches.filter(i=>i===0).length*18,b=this.batches.filter(i=>i===1).length*14
    return [98-a,76-b,12+a+b]
  }
  get balanced(){return this.loads.every(v=>v===62)}
  plan(input:0|1|'undo'){
    if(!this.migrating)return
    if(input==='undo')this.batches.pop()
    else if(this.batches.length<3)this.batches.push(input)
  }
  private consolePosition?:Position
  applyMigration(){
    if(!this.consolePosition||!this.migrating||!this.balanced)return false
    for(const id of this.batches)this.mark(id===0?'moveA':'moveB',this.consolePosition)
    this.migrating=false
    this.migrated=true
    return true
  }
  stoppedAt=-1
  cutaway=0
  interaction=0
  water=-1
  delivered=false
  get waterRoute(){return this.roam&&this.water>=0&&this.water<WATER.length}
  // A compact log of scoring events for optional submission. No keyboard,
  // camera, account or personal data is recorded during play.
  proof:number[][]=[]
  private spots:{type:string,x:number,z:number}[]=[]
  private deskVaults=new Set<number>()
  private slides=new Set<number>()
  resets=0
  private mark(kind:typeof events[number],p:Position){
    if(!this.roam&&this.proof.length<=512)
      this.proof.push([Math.round(this.elapsed*60),events.indexOf(kind),p.x,p.y,p.z])
  }
  resetAt(point:Point){
    if(!this.started||this.roam)return
    this.resets++
    this.mark('reset',{x:point[0],y:point[1],z:point[2]})
    this.breakChain()
  }
  get assignment(){
    switch(this.id){
      case 0:return this.deskVaults.size>=3
      case 1:return this.collected.size>=10
      case 2:return this.stop>=8&&!this.resets&&!this.injuries
      case 3:return this.slides.size===2
      case 4:return this.stop>=4&&this.overrideTime<18
      case 5:return this.longest>=5
      case 6:return ['vault','slide','jump'].every(action=>this.styles.has(action))
      default:return false
    }
  }
  private overrideTime=Infinity
  get firstVisit(){return (this.config.route as readonly number[]).indexOf(this.taskIndexBefore())===this.stop-1}
  get stopped(){return this.stoppedAt>=0}
  get needsPapers() { return this.stop===this.config.route.length-1 && this.collected.size<this.config.pages }
  get timer() { return this.config.limit ? Math.max(0,this.config.limit-this.elapsed) : this.elapsed }
  get chainLife() { return this.chain ? Math.max(0,1-(this.elapsed-this.lastTrick)/3.25) : 0 }
  nearest(x:number,z:number) {
    let dist=Infinity, target=this.goal.point
    MEMOS.forEach((p,i)=>{
      const d=(p[0]-x)**2+(p[2]-z)**2
      if (!this.collected.has(i) && d<dist) {dist=d; target=p}
    })
    return target
  }
  note(label:string, value=0) {
    this.toastId++
    this.toast=label
    this.bonus=value
    this.score+=value
    this.until=this.elapsed+1.3
  }
  breakChain() { this.chain=0; this.lastTrick=-10 }
  stunt(type:MoveEvent['type'], p: {x:number;y:number;z:number}) {
    const result=tricks[type]
    if (type==='recover' || type==='stumble') {
      if (this.elapsed-this.lastTrick<.08 && this.lastAction===type) return
      this.breakChain()
      this.mark(type,p)
      this.injuries++
      this.note(type==='recover'?'Walk it off':'Close call')
      return
    }
    if (!result) return
    const same=this.lastAction===type
    const travel=Math.hypot(p.x-this.lastSpot[0],p.z-this.lastSpot[2])
    if ((same && travel<1.65) || (type==='jump' && travel<.8 && this.moves>0)) return
    // Each part of a route rewards fresh terrain. A reset never clears this list.
    if(!this.roam){
      const spots=this.spots.filter(v=>v.type===type)
      if(spots.length>=5||spots.some(v=>(v.x-p.x)**2+(v.z-p.z)**2<2.25**2))return
      this.spots.push({type,x:p.x,z:p.z})
      this.mark(type as typeof events[number],p)
      if(this.id===0&&this.stop===0&&type==='vault'&&Math.abs(p.x)<1.72){
        const desk=VAULTS.findIndex(z=>p.z>=z&&p.z-z<2.25)
        if(desk>=0)this.deskVaults.add(desk)
      }
      if(this.wing&&type==='slide'&&((this.taskIndex===6&&p.z>27.3&&p.z<31.5&&Math.abs(p.x-16.5)<2)||
        (this.taskIndex===8&&p.z<33.2&&p.z>29.6&&Math.abs(p.x+6.5)<2)))this.slides.add(this.taskIndex)
    }
    this.chain = Math.min(8,this.chain+1)
    this.longest=Math.max(this.chain,this.longest)
    this.moves++
    this.styles.add(type)
    this.lastSpot=[p.x,p.y,p.z]
    this.lastAction=type
    this.lastTrick=this.elapsed
    this.note(result[0], Math.round(result[1] * this.chain * (same ? .7 : 1)))
  }
  tick(dt:number, p:{x:number;y:number;z:number},shout=false) {
    if (!this.started || this.outcome || this.migrating) return
    this.elapsed+=dt
    if (!this.chainLife) this.breakChain()
    if (this.config.limit && this.timer<=0) { this.outcome='timeout'; return }
    const before=this.collected.size
    for (let i=0;i<MEMOS.length;i++) {
      if (this.collected.has(i)) continue
      const [x,y,z]=MEMOS[i]
      if ((p.x-x)**2+(p.z-z)**2 < .78**2 && y>=p.y-.22 && y<p.y+1.94) {
        this.collected.add(i)
        this.note('Memo '+this.collected.size,75)
      }
    }
    if(this.roam)return
    if(this.collected.size!==before)this.mark('checkpoint',p)
    const {point:[x,y,z],radius}=this.goal
    if(!this.stopped){
      if ((this.taskIndex!==23||!this.migrated)&&(Math.abs(p.y-y)>1.65 || (p.x-x)**2+(p.z-z)**2>radius*radius || this.needsPapers)) return
      if(this.taskIndex===23&&!this.migrated){
        if(this.collected.size===before)this.mark('checkpoint',p)
        this.migrating=true
        this.consolePosition={x:p.x,y:p.y,z:p.z}
        return
      }
      if(this.taskIndex===14){
        if(!shout)return
        if(this.collected.size!==before)this.proof.pop()
        this.mark('shutdown',p)
        this.stoppedAt=this.elapsed
        // Pay the command and final stop together so the score displayed
        // during power-down agrees with the result before the time bonus.
        this.note('Voice accepted',850)
        return
      }
    }
    if(this.stopped&&this.elapsed-this.stoppedAt<1.8)return
    if(this.collected.size===before)this.mark('checkpoint',p)
    this.spots.length=0
    if(this.taskIndex===13)this.overrideTime=this.elapsed
    this.lastStamp=this.elapsed
    this.stop++
    this.note(['Printed','Coffee secured','Meeting started',this.id===2&&this.stop===4?'Lap one':'Back at desk',
      'Visitor signed in','Projector ready','Recording','Scanned','Manifest in hand','Returned',
      'Robot loose!','Power cut','Relay tripped','Override armed','Robot offline',
      'Reserved','Wind logged','AC online','Meter read','Lift called',
      'Host A at 98%','Replicas in sync','Host C online','VMs migrated','Cluster healthy'][this.taskIndexBefore()],this.stopped?0:250)
    if (this.stop===this.config.route.length) {
      this.timeBonus=Math.max(0,Math.ceil((this.config.par*1.6-this.elapsed)*25))
      this.score+=this.timeBonus+(this.assignment?500:0)
      this.outcome='success'
    }
  }
  taskIndexBefore() { return this.config.route[Math.max(0,this.stop-1)] }
  get stamps() {
    return [
      {label:this.finale?'All three hosts balanced':'All errands complete',ok:this.outcome==='success'},
      {label:'Finish in '+this.config.par+'s',ok:this.outcome==='success' && this.elapsed<=this.config.par},
      {label:ASSIGNMENTS[this.id]+' · 500 pts',ok:this.assignment}
    ]
  }
  settle(profile:Profile) {
    if (this.outcome!=='success'||this.gained) return profile
    const records=profile.records.slice()
    const r=records[this.id]
    this.newBest=this.score>r.best
    this.previousLevel=levelOf(profile.xp)
    const medals=this.stamps.filter(s=>s.ok).length
    this.gained=200+medals*50+Math.min(350,Math.round(this.score/25))
    records[this.id]={time:r.time?Math.min(this.elapsed,r.time):this.elapsed,best:Math.max(this.score,r.best),stars:Math.max(r.stars,medals)}
    return {...profile,records,xp:profile.xp+this.gained}
  }
}

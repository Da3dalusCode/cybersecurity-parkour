import { TASKS, WING_TASKS, SPAWN, VAULTS } from '../content/layout'
import {EXEC_TASKS} from '../content/executiveLayout'
import {ROOF_TASKS} from '../content/roofLayout'
import {DATA_TASKS} from '../content/dataLayout'
import {COFFEE,inReach} from '../content/coffeeLayout'
import {CYTEK_TASKS,EXIT_SECONDS,RETRY_SECONDS,DECK_BONUS,DECK_MEMO,GATES,HIGH_ROUTE,toGate} from '../content/cytekLayout'
import {Relay} from './relay'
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
  { name: 'Cytek lockdown', brief: 'Dodge the lasers, isolate a breach and reach Fadi before the shutters close.', route: [25,26,27,28,29], limit: 0, pages: 0, par: 28 },
] as const
// Keep stable IDs for existing local saves and the online boards.
export const CAMPAIGN=[0,3,4,7,5,6] as const
export const SHIFT_ORDER:number[]=[...CAMPAIGN,1,2]
export const nextShift=(id:number)=>SHIFT_ORDER[SHIFT_ORDER.indexOf(id)+1]
// Overtime is an optional race on a completed shift. It changes the clock
// and local rewards only, so both modes use the same ranked scoring rules.
export const OVERTIME=[9,10,19,8,13,14,15,13]
export const COFFEE_SECONDS=5
export const COFFEE_SPEED=1.25
export {COFFEE}
export const ASSIGNMENTS=[
  'Vault all three desks on the way to the printer',
  'Collect ten memos before clocking out',
  'Complete both laps without a stumble or reset',
  'Slide under both workbenches',
  'Trip all three circuits in under 18 seconds',
  'Build a five-move chain on the roof',
  'Vault, slide and jump in a single run',
  'Beat lockdown without tripping an alarm or resetting'
]
export const STOPS=[...TASKS,...WING_TASKS,...EXEC_TASKS,...ROOF_TASKS,...DATA_TASKS,...CYTEK_TASKS]
const lapLine={...TASKS[3],point:SPAWN,radius:1.35,title:'Start lap two',room:'Front office'}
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
  [208,2.11,39],[208,1.56,46],[208,1.35,51],
  [259,1.5,4],[259,1.72,20],[259,1.49,26],[264,1.46,31],[GATES[1].x,.47,31],[277,1.94,31],
  [281,2.92,26],[281,1.72,GATES[2].z],[274,1,8],[264.6,1.36,24],DECK_MEMO,[266.6,1.15,5]
]
export const KNITS = [['Navy',[1,1,1]],['Spruce',[.74,1.55,.57]],['Cabernet',[2.1,.61,.55]],['Smoke',[1.53,1.22,.74]],['Royal',[.72,1.43,2.35]],['Copper',[3.15,1.15,.32]],['Cytek teal',[.46,1.95,1.22]],['Champagne',[3.76,2.57,1.17]]] as const
export const LEVELS = ['Desk jockey','Aisle sprinter','Cubicle climber','Wall runner','Office legend','Chief stunt officer']
const thresholds = [0, 300, 850, 1500, 2500, 4000]
export const levelOf = (xp: number) => thresholds.filter(n=>xp>=n).length
export const nextLevel = (xp: number) => thresholds[levelOf(xp)] ?? 0
export const timeText = (s: number) => {
  const tenths = Math.max(0, Math.floor(s*10))
  return Math.floor(tenths/600) + ':' + String(Math.floor(tenths/10)%60).padStart(2,'0') + '.' + tenths%10
}
type RecordCard = { best: number; time: number; stars: number; overtime:boolean; splits:number[] }
export const punches=(p:Profile)=>p.records.filter(r=>r.overtime).length
export const outfitReady=(p:Profile,i:number)=>i<LEVELS.length?i<levelOf(p.xp):punches(p)>=(i===6?1:SHIFTS.length)
export type Profile = {
  foot:0|1|2; xp: number; knit:number; records: RecordCard[]; sound: boolean; reduced: boolean; quality:'auto'|'high'|'low'; assists:boolean; mouse:boolean
}
const key = 'xceltek.parkour.v1'
export function readProfile(): Profile {
  let save: Partial<Profile> = {}
  try { save = JSON.parse(localStorage.getItem(key) || '{}') || {} } catch { /* private browsing */ }
  const bool = (value: unknown, fallback: boolean)=>typeof value==='boolean'?value:fallback
  const positive = (v: unknown)=>typeof v==='number' && isFinite(v) && v>0 ? v : 0
  const profile:Profile={
    knit:0,foot:save.foot===1||save.foot===2?save.foot:0,
    xp: positive(save.xp), sound: bool(save.sound,true), assists: bool(save.assists,true),mouse:bool(save.mouse,true),
    reduced: bool(save.reduced,typeof matchMedia==='function' && matchMedia('(prefers-reduced-motion: reduce)').matches),
    quality: save.quality==='high'||save.quality==='low'?save.quality:'auto',
    records: SHIFTS.map((_,i)=>{
      const r=save.records?.[i]
      const stars=Math.min(3,positive(r?.stars))
      const splits=Array.isArray(r?.splits)&&r.splits.length===SHIFTS[i].route.length?r.splits.map(positive):[]
      return {time:positive(r?.time),best:positive(r?.best),stars,overtime:!!stars&&r?.overtime===true,splits}
    })
  }
  const knit=positive(save.knit)
  if(Number.isInteger(knit)&&KNITS[knit]&&outfitReady(profile,knit))profile.knit=knit
  return profile
}
export function saveProfile(profile: Profile) {
  try { localStorage.setItem(key,JSON.stringify(profile)); return true } catch { return false }
}
const tricks: Partial<Record<MoveEvent['type'], [string,number]>> = {
  vault:['Speed vault',100],slide:['Power slide',65],wallrun:['Wall run',210],walljump:['Wall kick',150],
  climb:['Climb up',85],roll:['Safety roll',115],jump:['Jump',25]
}
export const events = ['checkpoint','vault','slide','wallrun','walljump','climb','roll','jump','stumble','recover','reset','shutdown','moveA','moveB','turn1','turn2','turn3','turn4','duck'] as const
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
  splits:number[]=[]
  splitDelta?:number
  firstPunch=false
  hurt=false
  treatment=0
  constructor(public id: number,readonly roam=false,readonly overtime=false) { this.config = SHIFTS[id] }
  get taskIndex() { return this.config.route[Math.min(this.stop,this.config.route.length-1)] }
  get goal() { return this.id===2&&this.stop===3?lapLine:STOPS[this.taskIndex] }
  get wing() {return this.id===3}
  get robot() {return this.id===4}
  get roof() {return this.id===5}
  get cytek(){return this.id===7&&!this.roam}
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
  coffees=new Map<number,number>()
  boostUntil=0
  // Express the remaining charge in simulation ticks. Fractional roundoff at
  // the five-second boundary must never buy an extra frame of acceleration.
  get boost(){return Math.max(0,Math.round((this.boostUntil-this.elapsed)*60))/60}
  scans:('clear'|'alarm'|undefined)[]=[]
  detour=-1
  get waypoint(){return this.cytek&&this.stop===2?HIGH_ROUTE[this.detour]:undefined}
  private deckAt=-Infinity
  deckRoll=false
  private slidAt=-10
  relay?:Relay
  contained=false
  private consoleAt?:Position
  private escapeUntil=0
  private paid=new Set<number>()
  alarms=0
  gateError:''|'beam'|'late'|'missed'=''
  retryDelay=0
  get escape(){return this.cytek&&this.contained&&!this.outcome&&this.stop<5&&this.scans[3]!=='clear'}
  get remaining(){return Math.max(0,this.escapeUntil-this.elapsed)}
  connect(){
    const at=this.consoleAt
    if(!this.relay||this.relay.connected!==4||!at)return false
    // Only record the final orientation of each switch. Repeated taps while
    // the clock is paused cannot bloat a replay.
    this.relay.turns.forEach((n,i)=>{
      const key=(['turn1','turn2','turn3','turn4'] as const)[i]
      for(let j=0;j<n;j++)this.mark(key,at)
    })
    this.contained=true
    this.relay=undefined
    this.escapeUntil=this.elapsed+EXIT_SECONDS
    this.note('Breach contained',400)
    return true
  }
  private trip(reason:typeof this.gateError){
    this.alarms++
    this.gateError=reason
    this.retryDelay=RETRY_SECONDS
    this.scans[this.stop-1]='alarm'
    this.breakChain()
    return true
  }
  private checkGate(p:Position){
    const i=this.stop-1,gate=GATES[i]
    if(!this.cytek||!gate)return false
    if(this.escape&&!this.remaining)return this.trip('late')
    if(this.scans[i])return false
    const d=toGate(gate,p)
    // The high route follows the west side of the slide scanner. Crossing
    // the plane elsewhere cannot activate the control deck or the exit.
    if(d<-.18)return this.trip('missed')
    if(d>.16||Math.hypot(p.x-gate.x,p.z-gate.z)>1.98)return false
    const clear=gate.move==='jump'?p.y>.59:this.elapsed-this.slidAt<.76&&p.y<.1
    if(!clear)return this.trip('beam')
    this.scans[i]='clear'
    this.note(i===3?'Through the shutter':'Beam cleared',this.paid.has(i)?0:200)
    this.paid.add(i)
    return true
  }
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
    if(this.cytek&&this.stop>0){
      this.scans[this.stop-1]=undefined
      this.gateError=''
      this.retryDelay=0
      if(this.contained)this.escapeUntil=this.elapsed+(this.stop===4?4:EXIT_SECONDS)
    }
    if(!this.cytek||this.stop!==1)this.detour=-1
    this.deckAt=-Infinity
    if(!this.started||this.roam)return
    this.resets++
    this.slidAt=-10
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
      case 7:return !this.resets&&!this.alarms&&this.contained&&this.scans.filter(s=>s==='clear').length===4
      default:return false
    }
  }
  private overrideTime=Infinity
  get firstVisit(){return (this.config.route as readonly number[]).indexOf(this.taskIndexBefore())===this.stop-1}
  get stopped(){return this.stoppedAt>=0}
  get needsPapers() { return this.stop===this.config.route.length-1 && this.collected.size<this.config.pages }
  get limit() {return this.overtime?OVERTIME[this.id]+this.collected.size:this.config.limit}
  get timer() { return this.limit ? Math.max(0,this.limit-this.elapsed) : this.elapsed }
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
      this.deckAt=-Infinity
      if (this.elapsed-this.lastTrick<.08 && this.lastAction===type) return
      this.breakChain()
      this.mark(type,p)
      this.injuries++
      this.note(type==='recover'?'Walk it off':'Close call')
      return
    }
    if (!result) return
    // A second slide in the same spot can duck a laser after a retry.
    // It must not earn a second trick bonus.
    const duck=()=>{
      if(type==='slide'&&this.cytek){
        this.slidAt=this.elapsed
        this.mark('duck',p)
      }
    }
    const same=this.lastAction===type
    const travel=Math.hypot(p.x-this.lastSpot[0],p.z-this.lastSpot[2])
    if ((same && travel<1.65) || (type==='jump' && travel<.8 && this.moves>0)) return duck()
    // Each part of a route rewards fresh terrain. A reset never clears this list.
    if(!this.roam){
      const spots=this.spots.filter(v=>v.type===type)
      if(spots.length>=5||spots.some(v=>(v.x-p.x)**2+(v.z-p.z)**2<2.25**2))return duck()
      this.spots.push({type,x:p.x,z:p.z})
      this.mark(type as typeof events[number],p)
      if(type==='slide')this.slidAt=this.elapsed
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
    const deck=type==='roll'&&!this.deckRoll&&this.elapsed-this.deckAt<5&&
      p.y<.3&&Math.abs(p.x-270)<3.5&&p.z>29&&p.z<36.7
    if(deck)this.deckRoll=true
    this.note(deck?'Deck roll':result[0],Math.round(result[1]*this.chain*(same?.7:1))+(deck?DECK_BONUS:0))
  }
  tick(dt:number, p:{x:number;y:number;z:number},shout=false) {
    if (!this.started || this.outcome || this.migrating || this.relay || this.gateError) return
    this.elapsed+=dt
    if (!this.chainLife) this.breakChain()
    if (this.limit && this.timer<=0) { this.outcome='timeout'; return }
    for(let i=0;i<COFFEE.length;i++){
      // The kitchen serves a fresh mug on each lap at the coffee stop.
      if(this.coffees.has(i)||(!this.roam&&i===0))continue
      if(inReach(i,p)){
        this.coffees.set(i,this.elapsed)
        this.boostUntil=this.elapsed+COFFEE_SECONDS
      }
    }
    const before=this.collected.size
    for (let i=0;i<MEMOS.length;i++) {
      if (this.collected.has(i)) continue
      const [x,y,z]=MEMOS[i]
      if ((p.x-x)**2+(p.z-z)**2 < .78**2 && y>=p.y-.22 && y<p.y+1.94) {
        this.collected.add(i)
        if(MEMOS[i]===DECK_MEMO)this.deckAt=this.elapsed
        this.note('Memo '+this.collected.size+(this.overtime?' · +1s':''),75)
      }
    }
    if(this.roam)return
    const scanned=this.checkGate(p)
    if(scanned||this.collected.size!==before)this.mark('checkpoint',p)
    if(this.gateError)return
    const {point:[x,y,z],radius}=this.goal
    if(!this.stopped){
      if ((this.taskIndex!==23||!this.migrated)&&(Math.abs(p.y-y)>1.65 || (p.x-x)**2+(p.z-z)**2>radius*radius || this.needsPapers)) return
      if(this.cytek&&this.stop>0&&this.scans[this.stop-1]!=='clear')return
      if(this.taskIndex===27&&(p.y<1.28||p.y>1.7))return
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
    this.splits.push(this.elapsed)
    if(this.taskIndex===1)this.boostUntil=this.elapsed+COFFEE_SECONDS
    if(this.taskIndex===27){
      this.consoleAt={x:p.x,y:p.y,z:p.z}
      this.relay=new Relay(Math.round(this.elapsed*60))
    }
    this.stop++
    this.note(['Printed','Coffee secured','Meeting started',this.id===2&&this.stop===4?'Lap one':'Back at desk',
      'Visitor signed in','Projector ready','Recording','Scanned','Manifest in hand','Returned',
      'Robot loose!','Power cut','Relay tripped','Override armed','Robot offline',
      'Reserved','Wind logged','AC online','Meter read','Lift called',
      'Host A at 98%','Replicas in sync','Host C online','VMs migrated','Cluster healthy',
      'Call received','West sector clear','Control deck','Office unlocked','Report delivered'][this.taskIndexBefore()],this.stopped?0:250)
    if (this.stop===this.config.route.length) {
      this.timeBonus=Math.max(0,Math.ceil((this.config.par*1.6-this.elapsed)*25))
      this.score+=this.timeBonus+(this.assignment?500:0)
      this.outcome='success'
    }
  }
  taskIndexBefore() { return this.config.route[Math.max(0,this.stop-1)] }
  get stamps() {
    return [
      {label:this.cytek?'Report delivered to Fadi':this.finale?'All three hosts balanced':'All errands complete',ok:this.outcome==='success'},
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
    this.firstPunch=this.overtime&&!r.overtime
    if(this.firstPunch)this.gained+=250
    records[this.id]={overtime:this.overtime||r.overtime,splits:!r.time||this.elapsed<=r.time?this.splits.slice():r.splits,time:r.time?Math.min(this.elapsed,r.time):this.elapsed,best:Math.max(this.score,r.best),stars:Math.max(r.stars,medals)}
    return {...profile,records,foot:profile.foot===1?0:profile.foot,xp:profile.xp+this.gained}
  }
}

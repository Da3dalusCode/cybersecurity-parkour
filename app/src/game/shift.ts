import {FRONT_TASKS,FRONT_LAP,FRONT_MEMOS,FRONT_ROUTES} from '../content/frontLayout'
import {studio,lab,plant,DISPATCH_ROUTE,PURSUIT,RECOVERY} from '../content/departments'
import { TASKS, WING_TASKS, SPAWN, VAULTS } from '../content/layout'
import {EXEC_TASKS} from '../content/executiveLayout'
import {ROOF_TASKS,TERRACE_TASKS,TERRACE_MEMOS,ROOF_ROUTE} from '../content/roofLayout'
import {DATA_TASKS} from '../content/dataLayout'
import {COFFEE,inReach} from '../content/coffeeLayout'
import {CYTEK_ROUTE,CYTEK_MEMOS,CYTEK_TASKS,onTable,DECK_BONUS,DECK_MEMO,HIGH_ROUTE} from '../content/cytekLayout'
import {arrived} from './arrival'
import type { Action, MoveEvent, Point } from './types'
import {LINK_SECONDS,Rush} from './rush'
import type {GhostTrack} from './ghostFormat'
import {enterClub,jackpot,shortcut,resumeAssembly,tableSpot,LOSS_SECONDS,PAYOUT,type Roulette,type Wager} from './roulette'

export const INTERACTION_TIME=.92
export const REFILL_TIME=2.2
export const WATER:Point[]=[[-.955,0,30.98],[-1.43,0,12.5],[-6.53,0,12.5]]
export const SHIFTS = [
  { name: 'Morning rounds', brief: 'Pick up the demo kit, rehearse on stage and make the morning meeting.', route: FRONT_ROUTES[0], limit: 0, pages: 0, par: 68 },
  { name: 'Paper chase', brief: 'Run the demo route in reverse. Bring back five lost memos.', route: FRONT_ROUTES[1], limit: 0, pages: 5, par: 68 },
  { name: 'Last pickup', brief: 'One office lap, then a longer delivery run through the studio. Beat the closing bell.', route: FRONT_ROUTES[2], limit: 100, pages: 0, par: 82 },
  { name: 'Warehouse', brief: 'Stage the client PCs, test the switches and get the order onto the truck at dock four.', route: DISPATCH_ROUTE, limit: 0, pages: 0, par: 72 },
  { name: 'Sam’s robot', brief: 'Chase a runaway prototype through the lab and yell the shutdown command.', route: PURSUIT, limit: 0, pages: 0, par: 70 },
  { name: 'On the roof', brief: 'Cross the plant deck, climb to the beacon and get the rooftop garden running.', route: ROOF_ROUTE, limit: 0, pages: 0, par: 68 },
  { name: 'Server room', brief: 'Bring the cooling plant back online, then rebalance the cluster.', route: RECOVERY, limit: 0, pages: 0, par: 68 },
  { name: 'Incident response', brief: 'Trace a fake invoice across Cytek. Deliver the signed incident report and Fadi’s tea.', route: CYTEK_ROUTE, limit: 0, pages: 0, par: 70 },
] as const
// Keep stable IDs for existing local saves and the online boards.
export const CAMPAIGN=[0,3,4,7,5,6] as const
export const SHIFT_ORDER:number[]=[...CAMPAIGN,1,2]
export const nextShift=(id:number)=>SHIFT_ORDER[SHIFT_ORDER.indexOf(id)+1]
// Overtime is an optional race on a completed shift. It changes the clock
// and local rewards only, so both modes use the same ranked scoring rules.
export const OVERTIME=[39,40,51,44,43,42,41,43]
export const COFFEE_SECONDS=5
export const COFFEE_SPEED=1.25
export {COFFEE}
export const ASSIGNMENTS=[
  'Vault all three desks on the way to the printer',
  'Collect ten memos before clocking out',
  'Complete both laps without a stumble or reset',
  'Slide under both the roller bench and sorting bench',
  'Arm the override in under 52 seconds',
  'Build a five-move chain on the roof',
  'Vault, slide and jump in a single run',
  'Slide across the boardroom table'
]
export const STOPS=[...TASKS,...WING_TASKS,...EXEC_TASKS,...ROOF_TASKS,...DATA_TASKS,...CYTEK_TASKS]
function register(first:number,tasks:typeof STOPS){
  tasks.forEach((task,i)=>{
    if(STOPS[first+i])throw Error('Duplicate objective '+(first+i))
    STOPS[first+i]=task
  })
}
register(40,FRONT_TASKS)
register(60,TERRACE_TASKS)
register(80,studio.tasks)
register(90,lab.tasks)
register(100,plant.tasks)
const lapLine={...TASKS[3],fixtures:undefined,point:SPAWN,radius:1.35,title:'Start lap two',room:'Front office'}
export const DISPATCH_MEMOS: Point[] = [[8.2,1.64,35.5],[1.8,1.46,35.5]]
export const MEMOS: Point[] = [
  [0,1.35,8], [0,1.35,3.3], [0,1.35,-1.4], [0,.95,-7.8],
  [4.9,.95,-11.6], [9,1.75,-12.9], [13.2,.95,-11.6],
  [16.5,1.38,-2.15], [11.1,1.2,-1.5], [16.5,1.65,4.1], [16.5,1.99,8],
  [9.6,1.22,12.5], [5,.49,12.5],
  [6.25,1.6,20.6],[10,1.3,23.2],[16.5,2.11,26.2],[16.5,1.48,30.8],
  ...DISPATCH_MEMOS,[-6.5,.48,30.1],[-6.5,1.39,26.55],
  [-2.5,1.4,23.2],[2,1.37,23.2],[-4.23,2.01,39.095],[.71,1.46,28.26],
  [-2.31,1.26,29.47],[18.82,2.7,39.54],[-8.15,1.55,29.64],
  [76.2,1.44,8],[80.1,1.4,8],[84,1.5,13.24],[84,1.85,25.38],[65.4,1.4,33],
  [55,1.4,27.4],[55,1.4,21.5],[55,1.4,15.6],[69.7,2.13,21.45],[50.17,2,20.6],
  [118,1.46,2.45],[118,1.5,7.48],[118,2.45,25],[128.8,2.82,31.75],[141.4,1.93,31.75],
  [146,1.87,25.3],[146,.52,14],[146,1.55,6],[136,1.42,-4],[121,.93,-5.41],
  [198,1.55,5],[198,1.3,12],[198,1.6,19],[198,1.5,26],[204,1.56,35],[211,1.6,35],
  [218,1.4,27],[218,1.54,20],[213,1.4,13],[208,1.34,19],[208,.55,24],[208,1.56,29],
  [208,2.11,39],[208,1.56,46],[208,1.35,51],
  [259,1.5,4],[259,1.52,18],[259,1.52,24],[264,1.15,31],[272.3,1.6,31],[276.4,1.5,31],
  [281,1.15,25],[281,1.55,16.8],[274,1,8],[265.5,1.36,24.9],DECK_MEMO,[266.6,1.15,5],...CYTEK_MEMOS,...TERRACE_MEMOS,
  ...FRONT_MEMOS,...studio.memos,...lab.memos,...plant.memos
]
export const KNITS = [['Navy',[1,1,1]],['Spruce',[.74,1.55,.57]],['Cabernet',[2.1,.61,.55]],['Smoke',[1.53,1.22,.74]],['Royal',[.72,1.43,2.35]],['Copper',[3.15,1.15,.32]],['Cytek teal',[.46,1.95,1.22]],['Champagne',[3.76,2.57,1.17]],['Ultraviolet',[2.47,.75,2.7]],['Flame',[5.6,.73,.24]]] as const
export const LEVELS = ['Desk jockey','Aisle sprinter','Cubicle climber','Wall runner','Office legend','Chief stunt officer']
const thresholds = [0, 300, 850, 1500, 2500, 4000]
export const levelOf = (xp: number) => thresholds.filter(n=>xp>=n).length
export const nextLevel = (xp: number) => thresholds[levelOf(xp)] ?? 0
export const timeText = (s: number, precise=false) => {
  // Don't round 50.349999999998 down to 50.3 when comparing finishes.
  const units=precise?100:10
  const ticks=Math.max(0,precise?Math.round(s*units):Math.floor(s*units+1e-7))
  const seconds=Math.floor(ticks/units)
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+'.'+String(ticks%units).padStart(precise?2:1,'0')
}
type RecordCard = { best: number; time: number; stars: number; overtime:boolean; splits:number[] }

// Compare legs only when both runs took the same path between stops.
// The Warehouse's two shortcuts leave different gaps in the route.
export function legTimes(splits:number[],best:number[]=[]){
  const legs:{stop:number;start:number;end:number;seconds:number;delta?:number}[]=[]
  let last=-1,prior=-1
  for(let stop=0;stop<splits.length;stop++){
    const end=splits[stop]
    if(end){
      const start=splits[last]||0,seconds=end-start
      const reference=best[stop]-(best[prior]||0)
      const delta=last===prior&&reference>0?Math.round((seconds-reference)*100)/100:undefined
      legs.push({stop,start,end,seconds,delta})
      last=stop
    }
    if(best[stop])prior=stop
  }
  return legs
}
export const punches=(p:Profile)=>p.records.filter(r=>r.overtime).length
export const outfitReady=(p:Profile,i:number)=>i<LEVELS.length?i<levelOf(p.xp)
  :i<8?punches(p)>=(i===6?1:SHIFTS.length):p.hatTricks.length>=(i===8?1:SHIFTS.length)
export type Profile = {
  music:boolean
  ghost:boolean; hatTricks:number[]
  xp: number; knit:number; records: RecordCard[]; sound: boolean; reduced: boolean; quality:'auto'|'high'|'low'; mouse:boolean
}
const key = 'xceltek.parkour.v1'
export function readProfile(): Profile {
  let save: Partial<Profile> = {}
  try { save = JSON.parse(localStorage.getItem(key) || '{}') || {} } catch { /* private browsing */ }
  const bool = (value: unknown, fallback: boolean)=>typeof value==='boolean'?value:fallback
  const positive = (v: unknown)=>typeof v==='number' && isFinite(v) && v>0 ? v : 0
  const profile:Profile={
    music:bool(save.music,save.sound!==false),
    ghost:bool(save.ghost,true),
    hatTricks:SHIFTS.flatMap((_,id)=>Array.isArray(save.hatTricks)&&save.hatTricks.includes(id)?[id]:[]),
    knit:0,
    xp: positive(save.xp), sound: bool(save.sound,true),mouse:bool(save.mouse,true),
    reduced: bool(save.reduced,typeof matchMedia==='function' && matchMedia('(prefers-reduced-motion: reduce)').matches),
    quality: save.quality==='high'||save.quality==='low'?save.quality:'auto',
    records: SHIFTS.map((_,i)=>{
      const r=save.records?.[i]
      const stars=Math.min(3,positive(r?.stars))
      const splits=Array.isArray(r?.splits)&&r.splits.length===SHIFTS[i].route.length?r.splits.map(positive):[]
      // Previous courses had fewer splits. Preserve points, earned stars,
      // outfits and Overtime while starting a comparable clock for the new route.
      return {time:splits.length?positive(r?.time):0,best:positive(r?.best),stars,overtime:!!stars&&r?.overtime===true,splits}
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
export const events = ['checkpoint','vault','slide','wallrun','walljump','climb','roll','jump','stumble','recover','reset','shutdown','moveA','moveB','express','jackpot','house'] as const
type Position={x:number;y:number;z:number}
export class Shift {
  readonly config
  elapsed = 0
  started = false
  stop = 0
  score = 0
  collected = new Set<number>()
  styles = new Set<string>()
  slideJumps = 0
  perfectVaults = 0
  recording?:GhostTrack
  readonly rush = new Rush()
  firstHatTrick = false
  lastStunt = ''
  stuntPoints = 0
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
  previousRecord?:RecordCard
  replayStart=0
  finishAction?:Action
  splits:number[]=[]
  splitDelta?:number
  slowLeg?:{stop:number;seconds:number}
  firstPunch=false
  // Checkpoint resets keep the injury. Every new run starts healthy.
  foot:0|1|2=0
  hurt=false
  treatment=0
  constructor(public id: number,readonly roam=false,readonly overtime=false) { this.config = SHIFTS[id] }
  get taskIndex() { return this.config.route[Math.min(this.stop,this.config.route.length-1)] }
  goalAt(stop:number) {
    return this.id===2&&stop===FRONT_LAP?lapLine:STOPS[this.config.route[Math.min(stop,this.config.route.length-1)]]
  }
  get goal() { return this.goalAt(this.stop) }
  get via() {
    if((this.declined||this.wager==='house')&&this.taskIndex===80)return resumeAssembly
    if(this.visiting&&this.taskIndex===80)return enterClub
    if(this.wager==='express'&&this.taskIndex===87)return shortcut
    if(this.wager==='jackpot'&&this.taskIndex===9)return jackpot
    return this.goal.via
  }
  casino?:Roulette
  rackAt=Infinity
  exitAt=Infinity
  sealedAt=Infinity
  visiting=false
  get rackOpen(){return this.rackAt<=this.elapsed&&this.elapsed<this.sealedAt}
  get shortcutOpen(){return this.wager==='express'||this.wager==='jackpot'}
  get leavingCasino(){
    return this.wager==='express'&&this.taskIndex===87||this.wager==='jackpot'&&this.taskIndex===9
  }
  declined=false
  wager?:Wager
  get wagerPoints(){return this.wager?PAYOUT[this.wager]:0}
  get canVisit(){
    return this.wing&&!this.roam&&this.started&&!this.outcome&&!this.wager&&!this.declined&&
      this.taskIndex===80
  }
  canBet({x,y,z}:Position){
    if(this.canVisit)return Math.hypot(x-tableSpot[0],z-tableSpot[2])<=1.13&&y>=-.1&&y<1.5
    // Older recordings made their choice at the scanner on stop 7.
    return this.wing&&!this.roam&&this.started&&!this.outcome&&!this.wager&&!this.declined&&
      this.taskIndex===84&&x>=-11&&x<=1&&z>=49&&z<=61.5&&y<1.5
  }
  // Keep the real clock, ghost and scoring proof in sync. A win saves time
  // through running a shorter route. Skipped stops give no points or splits.
  settleBet(result:Wager,p:Position,record?:()=>void){
    if(!this.canBet(p))return false
    this.wager=result
    this.visiting=false
    this.mark(result,p)
    if(result==='house'){
      for(let n=0;n<LOSS_SECONDS*60;n++){
        this.elapsed+=1/60
        if(this.limit&&this.timer<=0){this.outcome='timeout';break}
        record?.()
      }
      this.breakChain()
      this.note('House wins · +'+LOSS_SECONDS+'s')
    }else{
      this.exitAt=this.elapsed
      const target=result==='jackpot'?9:87
      while(this.taskIndex!==target&&this.stop<this.config.route.length){
        this.splits.push(0)
        this.stop++
      }
      this.spots.length=0
      this.splitDelta=undefined
      this.note(result==='jackpot'?'Jackpot · Dispatch':'Shortcut won',this.wagerPoints)
    }
    return true
  }
  get wing() {return this.id===3}
  get robot() {return this.id===4}
  get roof() {return this.id===5}
  get cytek(){return this.id===7&&!this.roam}
  get consoleCount(){
    return this.outcome==='success'?5:this.taskIndex>=100?1:this.taskIndex-20
  }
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
  coffeeReady(i:number,time=this.elapsed){
    let ready=time<(this.coffees.get(i)??Infinity)
    if(i===0&&!this.roam){
      // The kitchen also brews a fresh mug for each required coffee stop.
      // Its start and pickup are already recorded in the route's split times.
      const route=this.config.route
      for(let stop=0;stop<route.length;stop++){
        if(stop>0&&time<(this.splits[stop-1]??Infinity))break
        if(route[stop]===1)ready=time<(this.splits[stop]??Infinity)
      }
    }
    return ready
  }
  boostUntil=0
  // Express the remaining charge in simulation ticks. Fractional roundoff at
  // the five-second boundary must never buy an extra frame of acceleration.
  get boost(){return Math.max(0,Math.round((this.boostUntil-this.elapsed)*60))/60}
  detour=-1
  get waypoint(){return this.cytek&&this.taskIndex===27?HIGH_ROUTE[this.detour]:undefined}
  private deckAt=-Infinity
  deckRoll=false
  tableSlide=false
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
    this.rush.cancel()
    if(!this.cytek||this.taskIndex===27)this.detour=-1
    this.deckAt=-Infinity
    if(!this.started||this.roam)return
    this.resets++
    this.mark('reset',{x:point[0],y:point[1],z:point[2]})
    this.breakChain()
  }
  get assignment(){
    switch(this.id){
      case 0:return this.deskVaults.size>=3
      case 1:return this.collected.size>=10
      case 2:return this.stop>=this.config.route.length&&!this.resets&&!this.injuries
      case 3:return this.slides.size===2
      case 4:return this.overrideTime<52
      case 5:return this.longest>=5
      case 6:return ['vault','slide','jump'].every(action=>this.styles.has(action))
      case 7:return this.tableSlide
      default:return false
    }
  }
  private overrideTime=Infinity
  get firstVisit(){return (this.config.route as readonly number[]).indexOf(this.taskIndexBefore())===this.stop-1}
  get stopped(){return this.stoppedAt>=0}
  get needsPapers() { return this.stop===this.config.route.length-1 && this.collected.size<this.config.pages }
  get limit() {return this.overtime?OVERTIME[this.id]+this.collected.size:this.config.limit}
  get timer() { return this.limit ? Math.max(0,Math.round((this.limit-this.elapsed)*60)/60) : this.elapsed }
  get chainLife() { return this.chain ? Math.max(0,1-(this.elapsed-this.lastTrick)/LINK_SECONDS) : 0 }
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
  stunt(type:MoveEvent['type'], p: Position,perfect=false,rollStyle?:MoveEvent['rollStyle']) {
    const result=tricks[type]
    if (type==='recover' || type==='stumble') {
      this.rush.cancel()
      this.deckAt=-Infinity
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
      if(this.cytek&&this.taskIndex===27&&type==='slide'&&onTable(p))this.tableSlide=true
      if(this.id===0&&this.stop===0&&type==='vault'&&Math.abs(p.x)<1.72){
        const desk=VAULTS.findIndex(z=>p.z>=z&&p.z-z<2.25)
        if(desk>=0)this.deskVaults.add(desk)
      }
      if(this.wing&&type==='slide'&&((this.taskIndex===6&&p.z>27.3&&p.z<31.5&&Math.abs(p.x-16.5)<2)||
        ((this.taskIndex===8||this.wager==='jackpot')&&p.z<33.2&&p.z>29.6&&Math.abs(p.x+6.5)<2)))this.slides.add(this.taskIndex)
    }
    // The timing window spans the last half of the slide, plus six ticks
    // of input tolerance. The same event pair can be scored in the Worker.
    const interval=Math.round((this.elapsed-this.lastTrick)*60)
    const linked=type==='jump'&&this.lastAction==='slide'&&interval>=18&&interval<=52&&travel>=1.65
    if(linked)this.slideJumps++
    if(perfect)this.perfectVaults++
    this.rush.trick(type,this.elapsed)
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
    this.lastStunt=deck?'Library roll':linked?'Slide jump':perfect?'Perfect vault':
      rollStyle==='dive'?'Dive roll':rollStyle==='forward'?'Forward roll':result[0]
    this.stuntPoints=Math.round(result[1]*this.chain*(same?.7:1))+(deck?DECK_BONUS:linked?180:0)
    this.note(this.lastStunt,this.stuntPoints)
  }
  tick(dt:number, p:{x:number;y:number;z:number},shout=false) {
    if (!this.started || this.outcome || this.migrating || this.casino) return
    this.elapsed+=dt
    if (!this.chainLife) this.breakChain()
    if (this.limit && this.timer<=0) { this.outcome='timeout'; return }
    for(let i=0;i<COFFEE.length;i++){
      // Required brews are awarded by the stop itself, including the cutaway.
      if(i===0&&!this.roam&&this.taskIndex===1)continue
      if(inReach(i,p)&&this.coffeeReady(i)){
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
    if(this.collected.size!==before)this.mark('checkpoint',p)
    if(!this.stopped){
      if ((this.taskIndex!==23||!this.migrated)&&(!arrived(this.goal,p)||this.needsPapers)) return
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
    this.stop++
    this.note(STOPS[this.taskIndexBefore()].done??['Printed','Coffee secured','Meeting started',this.id===2&&this.stop===FRONT_LAP+1?'Lap one':'Back at desk',
      'Dock pass issued','Imaging client PCs','All ports online','Scanned','Manifest in hand','Order dispatched',
      'Robot loose!','Power cut','Relay tripped','Override armed','Robot offline',
      'Reserved','Wind logged','AC online','Meter read','Lift called',
      'Host A at 98%','Replicas in sync','Host C online','VMs migrated','Cluster healthy',
      'Call received','Report collected','Report signed','Tea for Fadi','Report delivered'][this.taskIndexBefore()],this.stopped?0:250)
    if (this.stop===this.config.route.length) {
      this.timeBonus=Math.max(0,Math.ceil((this.config.par*1.6-this.elapsed)*25))
      this.score+=this.timeBonus+(this.assignment?500:0)
      this.outcome='success'
    }
  }
  taskIndexBefore() { return this.config.route[Math.max(0,this.stop-1)] }
  get stamps() {
    return [
      {label:this.wing?'Order dispatched':this.cytek?'Report and tea delivered to Fadi':this.finale?'All three hosts balanced':'All errands complete',ok:this.outcome==='success'},
      {label:'Finish in '+this.config.par+'s',ok:this.outcome==='success' && this.elapsed<=this.config.par+1e-7},
      {label:ASSIGNMENTS[this.id]+' · 500 pts',ok:this.assignment}
    ]
  }
  settle(profile:Profile) {
    this.previousRecord??=profile.records[this.id]
    if (this.outcome!=='success'||this.gained) return profile
    const records=profile.records.slice()
    const r=records[this.id]
    // Compare each leg to the same leg of the prior best. Cumulative splits
    // alone would blame every subsequent stop for one missed turn.
    if(r.time&&r.splits.length===this.splits.length){
      for(const {stop,delta} of legTimes(this.splits,r.splits)){
        if(delta!==undefined&&delta>(this.slowLeg?.seconds??.09))this.slowLeg={stop,seconds:delta}
      }
    }
    this.newBest=this.score>r.best
    this.previousLevel=levelOf(profile.xp)
    const medals=this.stamps.filter(s=>s.ok).length
    this.gained=200+medals*50+Math.min(350,Math.round(this.score/25))
    this.firstPunch=this.overtime&&!r.overtime
    if(this.firstPunch)this.gained+=250
    this.firstHatTrick=this.rush.best>=3&&!profile.hatTricks.includes(this.id)
    if(this.firstHatTrick)this.gained+=250
    records[this.id]={overtime:this.overtime||r.overtime,splits:!r.time||this.elapsed<=r.time?this.splits.slice():r.splits,time:r.time?Math.min(this.elapsed,r.time):this.elapsed,best:Math.max(this.score,r.best),stars:Math.max(r.stars,medals)}
    const hatTricks=this.firstHatTrick?[...profile.hatTricks,this.id]:profile.hatTricks
    this.foot=0
    return {...profile,records,hatTricks,xp:profile.xp+this.gained}
  }
}

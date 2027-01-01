import {PerspectiveCamera, Vector3} from 'three'
import {createAndrew} from '../character/model'
import {createMotion} from '../character/motion'
import {applyGesture} from '../character/gesture'
import {createImpacts} from '../character/impacts'
import {SPAWN,VAULTS,WING_TASKS,TASKS} from '../content/layout'
import {SAM_AT_DESK,SAM_START,WEST} from '../content/executiveLayout'
import {arrived,touchesRing} from './arrival'
import {FADI_CALL} from '../content/fadiCall'
import {DECK_BONUS,BOARDROOM,HIGH_ROUTE,onTable} from '../content/cytekLayout'
import {WORLD as BOXES, AREAS, atLift,shiftArea} from '../content/building'
import {createController,RUN} from './controller'
import {sound,shouts} from './audio'
import {pastCorner,rejoinPoint,traversalCue,turnCue} from './guide'
import {Chase,heading,clearance} from './camera'
import {clearInput,readInput,idleInput,look} from './input'
import {TRIALS} from './lab'
import {Reactions} from './reactions'
import {Tape,securityView} from './replay'
import {RenderPose} from './renderPose'
import {GhostRun} from './ghost'
import {atRack,doors,exitCheckpoint,inClub,slideProgress,Roulette,SPIN_TIME,type DoorState} from './roulette'
import {RobotChase,SAM_CALL} from './robotRoute'
import {makeWaterBottle} from '../character/motionCup'
import {INTERACTION_TIME,KNITS,WATER,REFILL_TIME} from './shift'
import {release} from './mouse'
import {finish,patch,showLift,speedPenalty,state} from './session'
import type { Input, MoveEvent, Point } from './types'

export const DT=1/60
function raceTrack(){
  const {opponent}=state()
  return opponent===null?null:opponent?.track
}
export class Engine {
  readonly avatar=createAndrew()
  readonly bottle=makeWaterBottle(this.avatar.bones.rightHand)
  readonly motion=createMotion(this.avatar.root,this.avatar.bones)
  private rendered=new RenderPose(this.avatar,this.motion.cup)
  readonly impacts=createImpacts(this.avatar.root,this.avatar.bones,BOXES)
  readonly controller=createController(this.obstacles('closed'),event=>this.handle(event),()=>this.robot)
  readonly frame=this.controller.frame
  readonly reactions=new Reactions()
  readonly chase=new Chase()
  tape=new Tape(this.avatar)
  shift=state().shift
  lab=state().lab
  ghost=new GhostRun(this.shift,this.lab,raceTrack())
  trial=0
  trialTime=0
  clock=0
  shoutAt=-10
  shoutId=0
  cup=false
  room=''
  private replayId=0
  private pendingPose=false
  private poseStart=-10
  private poseAngle=0
  private landedHard=false
  private footZoom=0
  get performing(){return this.clock-this.poseStart<2.22}
  private readonly pursuit=new RobotChase()
  private chaseFov=52
  robot=this.pursuit.reset(10)
  private accumulated=0
  private interpolate=false
  private pushOffUntil=0
  private get area(){return this.shift.roam?state().area:shiftArea(this.shift.id)}
  private knit=-1
  private lastSpot: Point=AREAS[this.area].start
  private command=false
  private corner=0
  private rejoin?:Point
  // Turns guide the route. A player who cuts a corner or goes around
  // the furniture can still reach the actual objective from any direction.
  private get turn(){
    const s=this.shift
    if(!s.roam&&!s.needsPapers&&!s.waypoint)return s.via?.[this.corner]
  }
  private throughHall=false
  constructor(){
    if(this.area===6)this.shift.water=0
    this.reset()
  }
  // A restart replaces run data without rebuilding the office, rig, shadow maps
  // and GPU programs, so replay -> next shift has the same cost as a reset.
  restart(){
    const changedMode=this.shift.roam!==state().shift.roam
    this.shift=state().shift
    this.setDoors('closed',changedMode)
    this.reactions.reset(true)
    if(this.area===6)this.shift.water=0
    this.lab=state().lab
    this.ghost=new GhostRun(this.shift,this.lab,raceTrack())
    this.tape=new Tape(this.avatar)
    this.lastSpot=AREAS[this.area].start
    this.command=false
    this.corner=0
    this.throughHall=false
    this.cup=false
    this.celebrating=false
    this.landedHard=false
    this.clock=this.shoutId=this.accumulated=this.replayId=0
    this.interpolate=false
    this.pushOffUntil=0
    this.room=''
    this.robot=this.pursuit.reset(10)
    this.reset()
  }
  dispose(){
    this.bottle.dispose()
    this.motion.dispose()
    this.avatar.dispose()
  }
  get replayDelivered(){
    return this.shift.cytek&&this.shift.outcome==='success'&&this.tape.time>=this.tape.duration
  }
  get goal():Point {return this.rejoin??this.destination}
  get casinoOffer(){
    return !this.lab&&!this.performing&&!this.shift.treatment&&!this.shift.hurt&&
      !this.shift.rackOpen&&!this.shift.interaction&&!this.shift.casino&&this.shift.canVisit&&atRack(this.frame.position)
  }
  private obstacles(next:DoorState){
    const boxes=[...BOXES,...doors[next]]
    if(state().shift.roam)boxes.push(SAM_AT_DESK)
    return boxes
  }
  private setDoors(next:DoorState,changedMode=false){
    if(this.chase.doors===next&&!changedMode)return
    this.controller.setObstacles(this.obstacles(next))
    this.chase.doors=next
  }
  private updateDoors(){
    const s=this.shift,p=this.frame.position
    const reduced=state().profile.reduced
    // Close behind the runner once clear, so the return trip past the
    // stock room looks ordinary, too. No moving panel can trap the player.
    if((s.shortcutOpen&&p.x< -3.8)||(!s.canVisit&&!s.shortcutOpen&&p.x>8.8)){
      s.sealedAt=s.elapsed
      this.setDoors('closed')
      return
    }
    if(s.shortcutOpen){
      if(reduced||slideProgress(s.elapsed-s.exitAt)>.8)this.setDoors('won')
      return
    }
    if(reduced||slideProgress(s.elapsed-s.rackAt)>.79)this.setDoors('inside')
    if(!s.canVisit)return
    const inside=inClub(p)
    if(!s.visiting&&inside){s.visiting=true;this.corner=1}
    if(s.visiting&&!inside&&(p.x>9.2||Math.abs(p.z-49.7)>2.6)){
      s.visiting=false
      this.corner=0
    }
    if(inside&&s.canBet(p)&&!this.performing&&this.frame.grounded){
      this.corner=0
      this.rejoin=undefined
      clearInput()
      this.frame.velocity.x=this.frame.velocity.z=0
      s.casino=new Roulette()
      release()
      sound.stopVoice()
      patch({request:null})
    }
  }
  get pickupTurn(){
    const s=this.shift
    if(!s.interaction||s.outcome||s.roam&&!s.waterRoute)return
    return turnCue(this.frame,this.chase.yaw,this.goal,undefined,false)?.turn
  }
  private get destination():Point {
    if(this.shift.waterRoute)return WATER[this.shift.water]
    if(this.shift.waypoint)return this.shift.waypoint
    if(this.turn)return this.turn
    if(this.leavingReception)return WING_TASKS[0].point
    const p=this.frame.position
    if(this.turnHome&&!this.shift.needsPapers)return SPAWN
    return this.shift.needsPapers?this.shift.nearest(p.x,p.z):this.shift.goal.point
  }
  // A preview must follow the actual sequence of doorways, including the
  // library detour and the start of lap two, not a line to the next fixture.
  get nextGoal():Point|undefined {
    const s=this.shift
    if(s.waterRoute)return WATER[s.water+1]
    if(s.roam||s.needsPapers||s.stopped||s.outcome||s.visiting)return
    if(this.rejoin)return this.destination
    if(s.waypoint)return HIGH_ROUTE[s.detour+1]??s.goal.point
    if(this.turn)return s.via?.[this.corner+1]??s.goal.point
    if(this.leavingReception||this.turnHome)return s.goal.point
    if(s.stop+1>=s.config.route.length)return
    if(s.id===1&&s.stop+2===s.config.route.length)
      return s.collected.size<s.config.pages?undefined:SPAWN
    if(s.cytek&&s.taskIndex===26&&s.detour===0)return HIGH_ROUTE[0]
    const next=s.goalAt(s.stop+1)
    return next.via?.[0]??next.point
  }
  private get turnHome(){return this.shift.id===1&&this.shift.taskIndex===3&&!this.throughHall}
  // A badge can be picked up at the front of the counter. Clear the desk
  // before turning toward IT staging or the route hits the glass.
  private get leavingReception(){
    const p=this.frame.position
    return this.shift.taskIndex===5&&p.x<9&&p.z<21.96
  }
  get goalRadius(){
    const s=this.shift
    if(this.rejoin)return .75
    if(s.waterRoute)return s.water===0?.73:s.water===1?.59:.85
    if(s.waypoint)return .54
    if(this.turn)return .9
    if(s.needsPapers)return .78
    if(this.turnHome)return 1.35
    return s.goal.radius
  }
  get voiceLength(){return this.performing||this.shoutId===-1?1.32:(shouts[(this.shoutId-1)%shouts.length]??shouts[0]).duration}
  get caption(){return !this.shift.cutaway&&this.clock-this.shoutAt<this.voiceLength}
  get canShutDown(){
    const s=this.shift
    return s.taskIndex===14&&!s.stopped&&this.pursuit.atFinish&&arrived(s.goal,this.frame.position)
  }
  get message(){
    if(this.lab)return this.trial?TRIALS[this.trial-1].name:'Free movement'
    if(this.shift.roam){
      const {x,y,z}=this.frame.position
      if(x>266&&x<274&&z>33&&y>1.1)return 'Hold '+(state().touch?'Slide':'C')+' before landing to roll.'
      if(atLift(x,z,y))return 'Elevator · E to change floors'
      if(this.shift.waterRoute)return ['Walk up to the blue tap.','Take the left doorway back to the office.','Through the glass doors to your desk.'][this.shift.water]
      if(Math.abs(x-152.5)<1.74&&z>25.5&&z<30&&this.frame.grounded&&y>1.8)
        return state().touch?'Sprint and jump from the lip.':'Sprint to the edge, then hold Space.'
      if(this.frame.grounded&&Math.hypot(this.frame.velocity.x,this.frame.velocity.z)<.6)
        return 'Hold '+(state().touch?'Jump':'Space')+' facing a solid ledge to climb.'
      return ''
    }
    if(this.shift.needsPapers){
      const left=this.shift.config.pages-this.shift.collected.size
      return 'Find '+left+' more memo'+(left===1?'':'s')
    }
    const {x,z}=this.frame.position, index=this.shift.taskIndex, touch=state().touch
    const jump=touch?'Jump':'Space',slide=touch?'Slide':'C'
    const sliding=this.frame.action==='slide'
    const stalled=Math.hypot(this.frame.velocity.x,this.frame.velocity.z)<1.6 && this.frame.grounded && this.shift.started
    if(this.shift.robot){
      if(index===14&&this.shift.stopped)return 'Robot stopped.'
      if(this.canShutDown)return touch?'Tap Yell to shut it down!':'Press F to yell CYBERSECURITY!'
      if(sliding)return ''
      if(index===12&&this.frame.grounded&&this.frame.position.y>.68&&x>WEST+62&&x<WEST+66)
        return slide+' now to slide across the boardroom table!'
      return traversalCue(this.frame,this.goal,jump,slide)||this.shift.goal.hint
    }
    if(index>=30){
      const cue=traversalCue(this.frame,this.goal,jump,slide)
      if(cue||sliding)return cue
      if(this.shift.visiting)return 'Walk through the opening and up to the table.'
      if(index===80&&(this.shift.declined||this.shift.wager==='house')&&this.turn)return inClub(this.frame.position)?'Head back out through the shelf.':'Follow the side aisle to the racks.'
      if(index===87&&this.shift.wager==='express')return inClub(this.frame.position)?'Take the back door to the label printer.':'Follow the aisle to the label printer.'
      return this.shift.goal.hint
    }
    if(this.shift.cytek){
      if(this.shift.waypoint){
        if(this.shift.detour===0)return 'Take the stairs to the library.'
        if(this.shift.detour===1)return 'Grab the memo at the top.'
        if(this.frame.action==='fall')return slide+' now to roll for '+DECK_BONUS+' pts!'
        return this.frame.position.y>2?'Sprint off the edge. Roll as you land.':'Head for the boardroom.'
      }
      if(index===27){
        if(sliding)return ''
        if(!this.shift.tableSlide&&this.frame.grounded&&onTable(this.frame.position))return touch?'Slide now for the table bonus!':'C now to slide across the table!'
        const ahead=BOARDROOM.x-BOARDROOM.w/2-x
        if(ahead<0)return 'Take the report to the client.'
        // After a library landing, let the runner turn into the room before
        // asking for a jump. A jump while still turning carries into a chair.
        const linedUp=this.frame.velocity.x>3.4||!this.frame.grounded||ahead<1.1
        if(linedUp&&ahead<3.65&&Math.abs(z-BOARDROOM.z)<1.2&&this.frame.action!=='roll')
          return 'Hold '+jump+' to get onto the table!'
      }
      return this.shift.goal.hint
    }
    if(this.shift.finale){
      if(sliding)return ''
      if(index===24){
        if(z>20.8&&z<24.4)return slide+' now to slide under the conduit!'
        if(z>34.8&&z<38.1)return 'Hold '+jump+' to jump onto the server stack!'
        if(z>38.1)return 'The verification console is at the far end.'
        if(z<24.4)return 'Sprint over the switches. Slide under the conduit.'
      }
      if(stalled)return 'Hold '+jump+' to mantle or move around the equipment.'
      return this.shift.goal.hint
    }
    if(this.shift.wing){
      if(sliding)return ''
      if(this.shift.wager==='jackpot'&&inClub(this.frame.position))return 'Take the back door straight to dispatch.'
      if(this.shift.wager==='jackpot'&&z>29.6)
        return z<32.86?slide+' now to slide under the sorting bench!':'Straight through shipping. Skip the scanner.'
      if(this.leavingReception)return 'Vault the counter or walk around it.'
      if(index===6&&z>=31.5||index===8&&z<=29.6)return 'Head for the yellow circle.'
      if(index===6&&z>28.05&&z<31.5)return slide+' now to slide under the roller bench!'
      if(index===8&&z<32.86&&z>29.6)return slide+' now to slide under the sorting bench!'
      if(stalled)return 'Tap '+jump+' and move forward to climb.'
      return this.shift.goal.hint
    }
    if(this.shift.roof){
      if(sliding)return ''
      if(index===17&&x>=142.3)return 'The AC control box is ahead.'
      if(index===18&&z<=13.4)return 'Vault the vent and head for the meter.'
      if(index===19&&x<=126)return 'Finish at the lift doors.'
      if(index===17&&x>138.32&&x<142.3||index===18&&z<17.12&&z>13.4)return slide+' now to slide under the pipe!'
      if(index===17&&x>124.42&&x<127.5)return 'Hold '+jump+' to jump onto the unit!'
      if(index===17&&x>=127.5)return 'Slide under the pipes ahead.'
      return this.shift.goal.hint
    }
    if(stalled){
      if(Math.abs(x-5)<1.2 && Math.abs(z-12.5)<1.4) return 'Move forward and press '+slide+' to slide through.'
      if((Math.abs(x-16.5)<1.35 && (Math.abs(z-8)<2.95 || Math.abs(z+2.15)<1.2))
        || (Math.abs(x)<1.5 && VAULTS.some(d=>Math.abs(z-d)<1.22))) {
        return 'Tap '+jump+' and move forward to climb up.'
      }
    }
    if(this.shift.id===1){
      if(index===2){
        if(x<6)return x<2.1?'Sprint toward the standing desk.':slide+' now to slide under the desk!'
        return 'Climb the ramp to the meeting room.'
      }
      if(index===1) return z>9&&z<11.8?'Hold '+jump+' to get onto the table.':z>2?'Down the stairs and over the cart.':''
      if(index===0) return x>6?'Grab the memos on your way to the printer.':''
      return this.turnHome?'Sprint across the desks to the end of the aisle.':'The office door opens as you approach.'
    }
    if(index===0&&z> -2&&this.frame.action!=='vault')return 'Tap '+jump+' at each desk. Aim for gold.'
    if(index===0)return ''
    if(index===1) return x>11?'':z>-12.35?'Optional wall run · Jump along the left wall.':jump+' to wall run. Tap again to kick off.'
    if(index===2) {
      if(z<3.18) return z < -4?'':'Run up the stairs. Jump at the top.'
      if(z<5.9) return 'Hold '+jump+' to clear the table!'
      return z<10.5 ? slide+' to slide across the table.' : ''
    }
    if(x>8.6)return 'Get ready to slide at the bottom of the ramp.'
    if(x>4.75)return slide+' now to slide under the standing desk!'
    return this.shift.goal.room==='CTO office'?'Run through the sliding door.':''
  }
  reset(test=0) {
    this.rendered.reset()
    if(this.shift.robot)this.robot=this.pursuit.reset(this.shift.taskIndex)
    this.pendingPose=false;this.poseStart=-10
    if(test || this.clock>0)clearInput()
    this.reactions.reset()
    this.motion.setTea(this.shift.cytek)
    if(this.shift.cytek)this.cup=this.shift.taskIndex===29&&!this.shift.outcome
    this.trial=test;this.trialTime=0
    const preset=TRIALS[test-1]
    const at=preset?.start ?? this.lastSpot
    // At the rear exit the first waypoint is inside the now sealed room.
    this.corner=at===exitCheckpoint?1:0
    this.rejoin=undefined
    const roamAngle=this.area===11?-.34:this.area===0||this.area===10?0:this.area===2?Math.PI/2:this.area===4||this.area===9?-Math.PI/2:Math.PI
    // At a reset the previous frame may still be in front of reception.
    const target=this.leavingReception?this.shift.goal.point:this.goal
    const angle=preset?.direction ?? (this.lab?0:this.shift.roam&&!this.shift.waterRoute?roamAngle:heading({x:at[0],z:at[2]},target))
    this.controller.reset(at,Math.PI-angle)
    this.motion.reset();this.impacts.reset()
    // Compose each test from a clear angle in that aisle.
    const camAngle=preset ? angle+[0,1.26,1.26,1.59,1.26,1.26,-.25,0,-1.95][test-1]:angle
    this.chase.reset(camAngle,!!preset)
    this.shift.breakChain()
    this.shoutAt=-10
    this.pose()
  }
  yell(force=false){
    if(this.performing||this.pendingPose)return
    if(this.clock-this.shoutAt<(force?this.voiceLength+.10:1.85))return
    this.shoutAt=this.clock;this.shoutId++
    if(force&&!this.lab)this.reactions.trigger('yell',this.frame.position,this.clock)
    void sound.yell(this.shoutId)
  }
  private handle(ev:MoveEvent){
    const {type,bone,impulse,point}=ev
    if(type==='impact'&&impulse){
      // An unrolled drop of roughly 2.5 m. Ordinary sprint jumps and
      // scripted vault landings never generate this contact.
      if(!this.lab&&(ev.landingSpeed??0)>=10.1)this.landedHard=true
      this.impacts.hit(bone??'chest',impulse,point)
      this.chase.shake=(ev.strength??.5)*.68
    }
    if(type==='land')this.chase.shake=Math.max(this.chase.shake,(ev.strength??0)*.32)
    const nearRobot=this.shift.taskIndex===14&&this.frame.position.z<23
    if(!nearRobot&&['jump','slide','vault','climb','wallrun','walljump','roll'].includes(type))this.yell()
    if(!this.lab){
      const rush=this.shift.rush,ready=rush.ready,styles=rush.styles.size
      this.shift.stunt(type,this.frame.position,ev.perfect,ev.rollStyle)
      if(!ready&&rush.ready)sound.charged()
      else if(styles===2&&rush.styles.size===3)sound.hatTrick()
      else if(ev.perfect)sound.perfect()
      this.reactions.trigger(type,this.frame.position,this.clock,this.frame.velocity,ev.rollStyle)
    }
    sound.step(ev)
  }
  knock(severe:number) {
    if(!this.lab) return
    const impulse=severe===0?new Vector3(10,.5,-4):severe===2?new Vector3(-14,-3,3):new Vector3(-13,3,-28)
    this.impacts.hit(severe===0?'rightForearm':severe===2?'leftShin':'chest',impulse)
    this.controller.knock(impulse)
    this.chase.shake=.45
    sound.step({type:'impact'})
  }
  private startGesture(){
    const p=this.frame.position
    const target=new Vector3(p.x,p.y+1.46,p.z)
    const offset=new Vector3()
    if(!this.lab)this.reactions.trigger('yell',p,this.clock)
    this.poseStart=this.clock
    this.pendingPose=false
    this.shoutAt=this.clock
    this.poseAngle=this.frame.yaw
    // Keep the raised hand and face in view even when a wall is in front of Andrew.
    // In tight spaces he turns on his mark to face a clear sightline.
    let best=-1
    for(const factor of [0,1,-1,2,-2,3,-3,4,-4,5,-5,6]){
      const yaw=this.frame.yaw+factor*Math.PI/6
      offset.set(Math.sin(yaw)*1.56,.11,Math.cos(yaw)*1.56)
      const room=clearance(target,offset)
      if(room>best){best=room;this.poseAngle=yaw}
      if(room>1.561)break
    }
    void sound.perform()
  }
  private front(cam:PerspectiveCamera,angle:number){
    const p=this.avatar.root.position
    cam.position.set(p.x+Math.sin(angle)*1.56,p.y+1.57,p.z+Math.cos(angle)*1.56)
    cam.lookAt(p.x+Math.cos(angle)*.09,p.y+1.463,p.z-Math.sin(angle)*.09)
    cam.fov=34/Math.max(.5,Math.min(1,cam.aspect/.85))
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
  }
  private pose(){
    const f=this.frame, root=this.avatar.root
    f.limp=this.lab?0:[0,.76,1][this.shift.foot]
    root.position.copy(f.position)
    // A quaternion restored after a cutaway can have π on the other Euler
    // axes. Always rebuild yaw from the controller when returning to play.
    root.rotation.set(0,this.performing?this.poseAngle:f.yaw,0)
    const s=(this.clock-this.shoutAt)*1.06/this.voiceLength
    f.shout=s>1.06?0:Math.min(1,s*23,(1.06-s)*12)*(.72+.28*Math.sin(26*s))
    const water=this.shift.waterRoute&&this.shift.water>0
    this.motion.setCup((this.cup||water)&&!this.performing)
    this.motion.step(f,DT)
    this.bottle.cup.visible=water&&this.motion.cup.visible
    if(water){
      this.bottle.cup.quaternion.copy(this.motion.cup.quaternion)
      this.motion.cup.visible=false
    }
    this.impacts.step(f,DT)
    if(this.performing)applyGesture(this.avatar,this.clock-this.poseStart)
    root.updateMatrixWorld()
  }
  private updateShift(input:Input) {
    const s=this.shift,p=this.frame.position
    if(input.x||input.z||input.jump||input.slide||input.roll)s.started=true
    const before=s.stop, count=s.collected.size, stopPoint=s.goal.point
    const shutdown=this.command&&this.canShutDown
    if(shutdown){
      if(!this.caption)this.yell(true)
      sound.shutdown()
    }
    const boost=s.boostUntil
    s.tick(DT,p,shutdown)
    this.ghost.record(this.avatar)
    if(s.outcome==='success'){
      s.recording=this.ghost.shared
      s.finishAction=this.frame.action
    }
    if(s.boostUntil!==boost)sound.coffee()
    if(s.migrating){
      release()
      patch({request:null})
      return
    }
    if(s.roam&&s.started&&p.y<.72&&!this.performing){
      const at=(goal:Point,r:number)=>Math.hypot(p.x-goal[0],p.z-goal[2])<=r
      if(s.water<0&&at(WATER[0],1.25))s.water=0
      if(s.waterRoute&&(touchesRing(p,this.goal,this.goalRadius)||s.water===2&&arrived(TASKS[3],p))){
        this.lastSpot=this.goal
        s.water++
        if(s.water===1){
          sound.refill()
          if(!state().profile.reduced)s.interaction=REFILL_TIME
          s.note('Bottle filled')
        }
        if(!s.waterRoute){
          if(!state().profile.reduced)s.interaction=INTERACTION_TIME
          s.note('Water delivered',s.delivered?0:500)
          s.delivered=true
          sound.stamp()
        }
      }
    }
    this.command=false
    if(s.collected.size>count)sound.memo()
    if(s.stop>before){
      this.corner=0
      this.lastSpot=stopPoint
      const best=state().profile.records[s.id].splits[before]
      s.splitDelta=best?s.elapsed-best:undefined
      if(s.taskIndexBefore()===1||s.taskIndexBefore()===28)this.cup=true
      if(s.taskIndexBefore()===3)this.cup=false
      if(s.taskIndexBefore()===29){
        this.cup=false
        this.motion.setCup(false)
        this.motion.cup.visible=false
      }
      if(s.finale&&s.taskIndexBefore()<=24){
        this.shoutAt=-10
        if(!state().profile.reduced)sound.clusterCheck()
        else sound.stamp()
        s.interaction=s.outcome?(state().profile.reduced?3.5:5):state().profile.reduced?0:1.65
      }else if(s.taskIndexBefore()===25){
        this.shoutAt=-10
        this.reactions.reset()
        sound.briefing()
        s.cutaway=FADI_CALL
      }else if(s.taskIndexBefore()===26)sound.errand(0)
      else if(s.taskIndexBefore()===28)sound.tea()
      else if(s.taskIndexBefore()===10){
        this.shoutAt=-10
        sound.alarm()
        if(!state().profile.reduced)s.cutaway=SAM_CALL
      }else if([0,1,7].includes(s.taskIndexBefore())&&s.firstVisit){
        sound.errand(s.taskIndexBefore())
        if(!state().profile.reduced)s.interaction=INTERACTION_TIME
      }else sound.stamp()
    }
    const waypoint=s.waypoint
    if(s.rackOpen){
      if(s.leavingCasino&&p.x<=exitCheckpoint[0])this.lastSpot=exitCheckpoint
      this.updateDoors()
    }
    if(s.casino)return
    const turned=waypoint&&Math.abs(waypoint[1]-p.y)<.5&&touchesRing(p,waypoint,.54)
    if(turned)s.detour++
    const next=this.turn
    const rounded=next&&(touchesRing(p,next,.9)||pastCorner(p,next,s.via?.[this.corner+1]??s.goal.point))
    if(rounded)this.corner++
    const clearedAisle=this.turnHome&&!s.needsPapers&&(touchesRing(p,SPAWN,1.35)||p.z>11.93||p.x< -3.92&&p.z>10)
    if(clearedAisle){this.throughHall=true;this.lastSpot=SPAWN}
    this.rejoin=!s.roam&&!s.waypoint&&!s.needsPapers&&!s.outcome
      ?rejoinPoint(this.frame,s.via?.[this.corner-1]??this.lastSpot,this.destination):undefined
    if(s.robot)this.robot=this.pursuit.advance(s.taskIndex,p,DT,s.stopped)
    if(s.started&&!s.roam)this.tape.record(s.elapsed,s.taskIndex,this.caption?(this.performing?-1:this.shoutId):0,
      this.motion.cup,s.lastStamp,s.stopped,this.performing,this.frame.action,this.clock,
      this.reactions.latest,this.reactions.remarkAt(this.clock),s.robot?this.robot:undefined,this.chase.doors)
    if(s.outcome)s.replayStart=this.tape.firstTime
    if(s.outcome&&!s.interaction)finish()
  }
  advance(input:Input) {
    this.clock+=DT
    const s=this.shift
    if(s.treatment){
      input=idleInput()
      s.started=true
      if(s.foot===2&&!state().profile.reduced){
        // Two sets of bootfalls, then the fabric sound on each turn.
        const frame=480-s.treatment
        if(frame<96&&(frame%16===0||frame%16===6))sound.step({type:'step',strength:.24+frame/120})
        if(frame===168||frame===217||frame===260||frame===308)sound.step({type:'roll'})
      }
      if(--s.treatment===0){
        s.foot=0
        patch({shift:s})
        s.note('Back on both feet')
        sound.stamp()
      }
    }
    if(this.pendingPose||this.performing)input=idleInput()
    const trial=TRIALS[this.trial-1]
    if(trial){
      if(input.x||input.z||input.jump||input.slide)this.trial=0
      else {
        this.trialTime+=DT
        if(trial.impact && this.trialTime>=trial.impact && this.trialTime-DT<trial.impact)this.knock(1)
        input=trial.script(this.trialTime,DT)
      }
    }
    if(s.stopped){
      input.x=input.z=0
      input.roll=false
    }
    // Keep forward at a sprint through the shutter. Steering, braking and
    // the turn into shipping remain under the player's control.
    if(s.shortcutOpen&&s.elapsed-s.exitAt<1.65){
      input.sprint=true
      // Give a thumb time to get back to the stick after tapping Sprint out.
      // Starting any movement or stunt immediately takes over the push.
      if(input.x||input.z||input.jump||input.slide||input.roll)this.pushOffUntil=0
      if(s.elapsed<this.pushOffUntil){
        input.x=Math.sin(this.chase.inputYaw)
        input.z=-Math.cos(this.chase.inputYaw)
      }
    }
    this.controller.step({...input,boost:s.boost>0,rush:s.rush.remaining(s.elapsed)>0,
      penalty:this.lab?0:speedPenalty(s.foot)/100},DT)
    if(this.pendingPose&&this.frame.action==='idle'&&!this.shift.stopped)this.startGesture()
    this.pose()
    if(!this.lab)this.updateShift(input)
    if(this.landedHard){
      this.landedHard=false
      const foot=s.foot
      if(!s.outcome&&!s.migrating&&!s.treatment&&foot<2){
        this.footZoom=0
        this.pendingPose=false
        s.hurt=true
        clearInput()
        release()
        s.foot=foot===0?1:2
        patch({shift:s})
        sound.ouch()
      }
    }
  }
  private footView(cam:PerspectiveCamera,dt:number,reduced:boolean){
    this.footZoom=reduced?1:Math.min(1,this.footZoom+dt*2.4)
    const a=this.frame.yaw
    const focus=this.avatar.bones.rightFoot.getWorldPosition(new Vector3())
    focus.x+=.074*Math.sin(a)
    focus.z+=.074*Math.cos(a)
    focus.y=Math.max(this.frame.position.y+.08,focus.y)
    const offset=new Vector3()
    for(const turn of [-1.03,-.6,-1.65,.6,1.1,2.3]){
      offset.set(Math.sin(a+turn)*.83,.38,Math.cos(a+turn)*.83)
      const length=clearance(focus,offset)
      offset.multiplyScalar(length)
      if(length>.8)break
    }
    cam.position.copy(focus).add(offset)
    cam.lookAt(focus)
    cam.fov=32+28*(1-this.footZoom)**2
    const half=offset.length()*Math.tan(cam.fov*Math.PI/360)
    if(cam.aspect>=1.2)cam.translateX(.4*half*cam.aspect)
    else cam.translateY(-.43*half)
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
  }
  private celebrating=false
  private victory(cam:PerspectiveCamera,remaining:number,reduced:boolean){
    if(!this.celebrating){
      this.celebrating=true
      sound.balanced()
      this.frame.action='idle';this.frame.velocity.set(0,0,0)
      this.frame.yaw=Math.PI;this.frame.grounded=true
      this.motion.reset()
    }
    const t=3.5-remaining
    this.pose()
    if(!reduced)applyGesture(this.avatar,.28+t*.47)
    const pos=this.avatar.root.position
    cam.position.set(pos.x-(reduced?0:.36*Math.sin(t*.9)),1.42,pos.z-(reduced?2.6:2.84-.16*t))
    cam.lookAt(pos.x,1.26,pos.z)
    cam.fov=49+Math.max(0,.9-cam.aspect)*24
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
  }
  render(cam:PerspectiveCamera,delta:number){
    const {phase,slow,frozen,profile,request}=state()
    if(this.knit!==profile.knit){
      this.knit=profile.knit
      this.avatar.mesh.material[1].color.fromArray(KNITS[this.knit][1])
    }
    if(phase==='replay'){
      this.poseStart=-10
      if(request?.type==='replay'||request?.type==='seek'){
        const at=request.value??0
        this.tape.time=request.type==='seek'?at:this.tape.fromRaceClock(at)
        this.replayId=0;this.shoutAt=-10
        patch({request:null})
      }
      this.tape.time+=Math.min(delta,.12)*(slow?.5:1)
      const sample=this.tape.play(this.tape.time)
      this.clock=sample.clock
      this.motion.cup.visible=sample.cup&&!this.replayDelivered
      this.motion.cup.quaternion.fromArray(sample.pose,sample.pose.length-4)
      if(sample.shout!==0 && sample.shout!==this.replayId) {
        this.replayId=this.shoutId=sample.shout;this.shoutAt=this.clock
        if(sample.shout<0)void sound.perform()
        else void sound.yell(sample.shout)
      }
      if(this.shift.robot&&this.tape.robot)this.robot=this.tape.robot
      this.room=securityView(cam,this.avatar.root.position,sample.room,sample.doors)
      if(sample.performance)this.front(cam,this.avatar.root.rotation.y)
      if(this.tape.time>this.tape.duration+.5)patch({phase:'result'})
      return
    }
    if(phase!=='running'||this.shift.migrating)return
    let dt=Math.min(delta,.12)
    const table=this.shift.casino
    if(table){
      const before=table.spin
      if(table.step(dt)){
        this.shift.settleBet(table.result,this.frame.position,()=>this.ghost.record(this.avatar))
        this.corner=0
        this.rejoin=undefined
        if(table.result==='house')sound.ouch()
        else void sound.casinoWin()
        patch({request:null})
      }else if(before!==null&&before<SPIN_TIME){
        // The ball passes fewer frets per second as it slows.
        const fret=(t:number)=>Math.floor(37*(1-(1-t/SPIN_TIME)**1.8))
        if(fret(before)!==fret(table.spin!))sound.rouletteClick()
      }
      return
    }
    if(this.shift.hurt){
      this.accumulated=0
      this.footView(cam,dt,profile.reduced)
      return
    }
    if(this.shift.interaction>0){
      const skip=request?.type==='skip'
      const exit=request?.type==='center'&&this.pickupTurn
      const remaining=this.shift.interaction
      const canceled=skip||exit||request?.type==='reset'
      this.shift.interaction=canceled?0:Math.max(0,remaining-dt)
      if(skip)patch({request:null})
      if(this.shift.finale&&this.shift.outcome){
        if(this.shift.interaction<=3.5)this.victory(cam,this.shift.interaction,profile.reduced)
        if(!this.shift.interaction)finish()
        return
      }
      if(this.shift.interaction>0)return
      // Resume on the nearest simulation tick. A long frame that crosses
      // the end of a close-up shouldn't count the entire close-up tail.
      if(!canceled)dt=DT*Math.round(Math.max(0,dt-remaining)/DT)
    }
    // Cut to the caller without consuming the player's time or momentum.
    if(this.shift.cutaway>0){
      const remaining=this.shift.cutaway
      if(!this.shift.cytek&&remaining===SAM_CALL)this.chaseFov=cam.fov
      this.shift.cutaway=Math.max(0,remaining-dt)
      const high=this.shift.cytek&&request?.type==='high'
      if(high)this.shift.detour=0
      if(high||request?.type==='skip'||request?.type==='reset'){
        this.shift.cutaway=0
        sound.stopVoice()
      }
      if(high||request?.type==='skip')patch({request:null})
      if(this.shift.cutaway>0){
        if(this.shift.cytek){
          const close=profile.reduced?.5:1-this.shift.cutaway/FADI_CALL
          cam.position.set(269.43-.17*close,1.29,cam.aspect<1?8:8.19-.09*close)
          cam.lookAt(267.83,1.19+.035*close,8)
          cam.fov=(38-4*close)/Math.min(1,Math.max(.62,cam.aspect))
        }else{
          const [x,,z]=SAM_START
          cam.position.set(x-.35,1.54,z+1.92)
          cam.lookAt(x,1.425,z+.09)
          cam.fov=34/Math.min(1,Math.max(.58,cam.aspect))
        }
        cam.updateProjectionMatrix();cam.updateMatrixWorld()
        return
      }
      if(!this.shift.cytek)cam.fov=this.chaseFov
      if(!high&&request?.type!=='skip'&&request?.type!=='reset')
        dt=DT*Math.round(Math.max(0,dt-remaining)/DT)
    }
    let single=false
    if(request&&this.shift.treatment&&request.type!=='ride')patch({request:null})
    else if(request){
      patch({request:null})
      switch(request.type){
        case 'sprintOut':
          if(this.shift.shortcutOpen&&inClub(this.frame.position)){
            // One explicit push-off from the result screen, like a standing
            // roll. Return the camera facing that push without following turns.
            const angle=heading(this.frame.position,this.goal)
            const {pitch,distance}=this.chase
            this.chase.reset(angle)
            this.chase.pitch=pitch
            this.chase.distance=distance
            look.x=look.y=0
            const speed=RUN*(1-speedPenalty(this.shift.foot)/100)
            this.frame.velocity.set(Math.sin(angle)*speed,0,-Math.cos(angle)*speed)
            this.pushOffUntil=this.shift.elapsed+.22
          }
          break
        case 'casino':
          if(this.casinoOffer){
            this.shift.rackAt=this.shift.elapsed
            this.shift.sealedAt=Infinity
            this.shift.visiting=true
            this.corner=0
            this.rejoin=undefined
            sound.knock()
            patch({request:null})
          }
          break
        case 'perform':if(!this.performing&&!this.shift.stopped){this.pendingPose=true;this.trial=0}break
        case 'yell':this.command=true;this.yell(true);break
        case 'lift':{
          const {x,y,z}=this.frame.position
          if(this.shift.roam&&atLift(x,z,y))showLift()
          break
        }
        case 'ride':{
          this.shift.rush.cancel()
          this.shift.water=this.area===6?0:-1
          this.shift.boostUntil=0
          this.shift.interaction=0
          this.lastSpot=AREAS[this.area].start
          this.reset()
          break
        }
        case 'rush':if(!this.lab&&!this.shift.stopped&&!this.performing&&this.shift.rush.spend(this.shift.elapsed))sound.rush();break
        case 'reset':
          if(this.shift.rackOpen&&(inClub(this.frame.position)||this.shift.leavingCasino&&this.lastSpot!==exitCheckpoint))
            this.shift.note('Go through the open door')
          else if(!this.shift.stopped){this.shift.resetAt(this.lastSpot);this.reset()}
          break
        case 'center':{
          // Discard any last swipe delta queued in the same frame as Recenter.
          look.x=0
          const angle=this.lab||(this.shift.roam&&!this.shift.waterRoute)?Math.PI-this.frame.yaw:heading(this.frame.position,this.goal)
          this.chase.recenter(angle)
          break
        }
        case 'test':if(this.lab){this.reset(request.value);patch({frozen:false})}break
        case 'step':single=true;patch({frozen:true});break
        case 'hit':this.knock(request.value??0);break
        case 'cup':if(this.lab)this.cup=!this.cup;break
      }
    }
    this.chase.advance(dt,profile.reduced)
    this.accumulated=single?DT:frozen?0:this.accumulated+dt*(slow?.25:1)
    // At a steady one or more whole ticks per frame there is no sample
    // gap to smooth. Once frames straddle ticks, keep a constant offset.
    if(!frozen&&Math.abs(this.accumulated/DT-Math.round(this.accumulated/DT))>1e-5)this.interpolate=true
    if(this.interpolate&&this.accumulated>=DT-1e-8)this.rendered.restore()
    while(this.accumulated>=DT-1e-8 && state().phase==='running'&&!this.shift.hurt&&!this.shift.cutaway&&!this.shift.interaction&&!this.shift.migrating&&!this.shift.casino){
      const last=this.interpolate&&this.accumulated<2*DT-1e-8
      if(last)this.rendered.beforeStep()
      this.advance(readInput(this.chase.inputYaw))
      this.accumulated-=DT
      if(last)this.rendered.afterStep()
    }
    const s=this.shift
    if(s.hurt||s.cutaway||s.interaction||s.migrating||s.casino||s.outcome){
      // Don't bank unused substeps and then charge them on resume.
      this.accumulated=0
      this.rendered.reset()
    }else if(single||frozen)this.rendered.reset()
    else if(this.interpolate)this.rendered.draw(this.accumulated/DT)
    const view=this.interpolate?{...this.frame,position:this.avatar.root.position}:this.frame
    this.chase.apply(cam,view,dt,profile.reduced)
    if(this.shift.finale&&!this.shift.outcome){
      const t=this.clock
      if(Math.floor(t/.83)>Math.floor((t-dt)/.83))sound.rumble()
      if(!profile.reduced){
        const scale=(.5+.5*Math.pow(Math.cos(t*3.78),8))*(this.shift.migrated?.62:1)
        cam.position.y+=scale*(.018*Math.sin(31*t)+.01*Math.sin(52*t))
        cam.rotateZ(.006*scale*Math.sin(27*t))
        cam.rotateY(.004*scale*Math.cos(33*t))
        cam.updateMatrixWorld()
      }
    }
    if(this.performing)this.front(cam,this.poseAngle)
    if(this.shift.stopped&&!profile.reduced){
      const pos=this.avatar.root.position
      const x=(this.robot.x+pos.x)/2,z=(this.robot.z+pos.z)/2
      const dx=pos.x-this.robot.x,dz=pos.z-this.robot.z
      const radius=Math.hypot(dx,dz)||1
      const distance=2.68+Math.max(0,radius-2)*.51
      cam.position.set(x+dz/radius*distance,1.39,z-dx/radius*distance)
      cam.lookAt(x,.96,z)
      cam.fov=49/Math.min(1,Math.max(.53,cam.aspect/1.14))
      cam.updateProjectionMatrix();cam.updateMatrixWorld()
    }
  }
}

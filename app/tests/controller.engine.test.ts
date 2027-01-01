import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, PerspectiveCamera, Ray, Vector3 } from 'three'
import { BOXES } from '../src/content/layout'
import { Engine, DT } from '../src/game/engine'
import { checkRun } from '../../scores/replay'
import { FADI_CALL } from '../src/content/fadiCall'
import { SAM_START } from '../src/content/executiveLayout'
import { SAM_CALL } from '../src/game/robotRoute'
import { clearInput, press, lift, steer } from '../src/game/input'
import { TRIALS } from '../src/game/lab'
import { configure, home, patch, request, start, state } from '../src/game/session'
import { Shift, SHIFTS, nextShift } from '../src/game/shift'
import {floorAt} from '../src/content/building'
import type { Action } from '../src/game/types'
import {drive,aim,vaultKey} from './manual'

// Use the normal keyboard latch, frame accumulator, follow camera and live
// skinned player. The browser host supplies a camera and marks the scene ready.
function play(id: number, lab: boolean, check: (game: Engine, tick: () => void, camera:PerspectiveCamera) => void) {
  configure({ sound: false })
  start(id, lab)
  assert.equal(state().phase, 'loading', 'shift ' + id + ' must actually be unlocked')
  const game = new Engine()
  const camera = new PerspectiveCamera(52, 16 / 9, .05, 100)
  patch({ phase: 'running' })
  try {
    check(game, () => {
      game.render(camera, DT)
      assert.ok(camera.matrixWorld.elements.every(Number.isFinite))
      assert.ok(game.avatar.root.position.toArray().every(Number.isFinite))
    },camera)
  } finally {
    clearInput()
    game.dispose()
    home()
  }
}

function setKey(key: string, on: boolean) {
  if (on) press(key)
  else lift(key)
}

// Trace the real camera through the level, including the overhead worktop.
const obstructions=BOXES.filter(b=>b.label!=='floor' && b.label!=='glass' && !b.ramp).map(b=>({
  name:b.label, box:new Box3().setFromCenterAndSize(new Vector3(b.x,b.y,b.z),new Vector3(b.w,b.h,b.d))
}))
function follow(game:Engine, camera:PerspectiveCamera) {
  const point=new Vector3(),direction=new Vector3(),hit=new Vector3(),last=new Vector3()
  const ray=new Ray()
  let tick=0
  return ()=>{
    const here=game.frame.action+' tick '+tick
    if(tick++)assert.ok(camera.position.distanceTo(last)<.5,'camera jumped at '+here)
    last.copy(camera.position)
    for(const name of ['head','chest','hips','leftFoot','rightFoot']){
      game.avatar.bones[name].getWorldPosition(point)
      if(name==='head')point.y+=.2
      if(name==='chest'||name==='head'){
        ray.set(last,direction.copy(point).sub(last).normalize())
        const dist=last.distanceTo(point)
        for(const obstacle of obstructions){
          if(ray.intersectBox(obstacle.box,hit))
            assert.ok(last.distanceTo(hit)>=dist-.075,name+' behind '+obstacle.name+' at '+here)
        }
      }
      point.project(camera)
      assert.ok(Math.max(Math.abs(point.x), Math.abs(point.y),Math.abs(point.z))<=1,name+' outside view at '+here)
    }
  }
}

test('following the visible prompts clears both laps with a fresh jump at each table',t=>{
  const profile=state().profile
  t.after(()=>{patch({profile})})
  patch({profile:{...profile, records:profile.records.map((r,i)=>({...r,stars:i<2?1:0}))}})
  play(2,false,(game,tick,camera)=>{
    const track=follow(game,camera)
    press('KeyW')
    press('ShiftLeft')
    for(let t=0;t<5400&&!game.shift.outcome;t++){
      // Read action prompts at 12 Hz, with continuous aim between prompts.
      if(t%5===0)drive(game,{smooth:true})
      else aim(game,true)
      tick()
      track()
    }
    assert.equal(game.shift.outcome,'success')
    assert.equal(game.shift.stop,17)
    assert.equal(game.shift.injuries,0)
  })
})

test('holding forward at a sprint stops at the first obstacle on keys and on the stick',()=>{
  for(const id of [0,1,2])for(const stick of [false,true])play(id,false,(game,tick)=>{
    const yaw=game.chase.yaw
    if(stick)steer(0,-1)
    else{press('KeyW');press('ShiftLeft')}
    let stuck=0
    for(let i=0;i<240&&stuck<80;i++){
      tick()
      stuck=game.frame.action==='idle'?stuck+1:0
    }
    assert.equal(stuck,80)
    assert.equal(game.shift.stop,0)
    assert.equal(game.shift.moves,0)
    assert.equal(game.shift.outcome,null)
    assert.equal(game.chase.yaw,yaw)
    const {x,z}=game.frame.position
    if(id===1)assert.ok(x>4&&x<4.4,'standing desk')
    else assert.ok(z>8&&z<9,'first desk')
  })
})

test('vaults alone stall at the first slide or jump and timed controls finish all three original shifts', () => {
  for (let id = 0; id < 3; id++) {
    const route = SHIFTS[id]
    play(id, false, (game, tick) => {
      press('KeyW')
      press('ShiftLeft')
      let stuck = 0
      for (let i = 0; i < 15 / DT && stuck < 80; i++) {
        aim(game)
        vaultKey(game)
        tick()
        stuck = game.frame.action === 'idle' ? stuck + 1 : 0
      }
      assert.equal(stuck, 80, route.name + ' must require more than sprinting forward')
      assert.equal(game.shift.outcome, null)
      assert.equal(game.shift.taskIndex, [41,2,2][id])
      const { x, z } = game.frame.position
      if (id === 0) assert.ok(x < -35 && x > -35.5, 'build room bench')
      else if (id === 1) assert.ok(x > 4 && x < 4.4, 'standing desk')
      else assert.ok(z > 5.3 && z < 5.8, 'conference table')
    })

    play(id, false, (game, tick) => {
      press('KeyW')
      press('ShiftLeft')
      const { shift, frame } = game
      let captions = 0, sawCup = false
      const actions = new Set<Action>()
      const path: Vector3[] = []
      const interactions = new Set<number>()
      for (let i = 0; i < route.par / DT && !shift.outcome; i++) {
        const { x, z } = frame.position
        const goal = shift.taskIndex
        const reverse = id === 1
        // Vary takeoff and duck timing between laps, using visible landmarks.
        const jumpAt = id === 0 ? 2.85 : shift.stop < 4 ? 4.15 : 4.65
        const slideAt = id === 0 ? 9.4 : shift.stop < 4 ? 7.5 : 6.45
        aim(game)
        vaultKey(game, goal>=40 ? game.message.startsWith('Hold Space') : reverse ? goal === 1 && z < 11.7 && z > 8.1
          : goal === 2 && z > jumpAt && z < 7.35)
        setKey('KeyC', goal>=40 ? game.message.startsWith('C now') : reverse
          ? (goal === 2 && x > 2.6 && x < 6.4) || (goal === 1 && z < 7.9 && z > 5.2)
          : (goal === 3 && x < slideAt && x > 3.9) || (goal === 2 && z > 8.2 && z < 10.7))
        tick()
        actions.add(frame.action)
        if (game.caption) captions++
        if (game.motion.cup.visible) sawCup = true
        // Cut-ins freeze simulation time. The CCTV tape contains exactly
        // one trajectory per clock tick even when the insert spans 55 frames.
        if(shift.interaction>0){
          interactions.add(shift.taskIndexBefore())
          assert.equal(shift.elapsed,shift.lastStamp)
        }
        if(path.length===Math.round(shift.elapsed/DT)){
          assert.ok(shift.interaction>0)
          assert.ok(path.at(-1)!.distanceTo(frame.position)<1e-6)
        }else path.push(frame.position.clone())
      }
      assert.equal(shift.outcome, 'success', route.name + ' near ' + frame.position.toArray())
      assert.ok(shift.elapsed>=45,'full sprint length')
      assert.equal(path.length,Math.round(shift.elapsed/DT))
      assert.deepEqual([...interactions].sort(),[0,1])
      assert.equal(shift.stop, route.route.length)
      assert.deepEqual(checkRun(id,shift.proof),{score:shift.score,ms:Math.round(shift.elapsed*1000)},route.name+' scores')
      assert.equal(checkRun(id,shift.proof.slice(0,-1)),null)
      assert.equal(checkRun(id,shift.proof.map(r=>[1,...r.slice(1)])),null)
      assert.equal(shift.injuries, 0)
      assert.ok(shift.collected.size >= route.pages && shift.longest > 1)
      assert.ok(actions.has('jump') && actions.has('slide') && actions.has('vault'))
      assert.ok(captions > 60 && game.shoutId >= 2 && sawCup)
      assert.equal(state().phase, 'result')

      // Read back the recorded skeletal tape, including the camera cuts.
      clearInput()
      patch({ phase: 'replay' })
      request('replay')
      const rooms = new Set<string>()
      for (let i = 0; i < path.length + 40 && state().phase === 'replay'; i++) {
        tick()
        rooms.add(game.room)
        const recorded = path[Math.min(i + 1, path.length - 1)]
        assert.ok(game.avatar.root.position.distanceTo(recorded) < .22)
      }
      assert.ok(rooms.size >= 4)
      assert.equal(state().phase, 'result')
    })
  }
})

test('the south wing, robot chase, Cytek, rooftop and server room are playable from a fresh profile',()=>{
  for(let id=3;id<SHIFTS.length;id++)play(id,false,(game,tick,cam)=>{
    const {shift}=game
    const points=new Set<number>(),modes=new Set<string>(),foot=new Vector3()
    press('KeyW');press('ShiftLeft')
    let requested=0,braking=0,alarm=0,carriedTea=false
    for(let i=0;i<shift.config.par/DT&&!shift.outcome;i++){
      if(i%5===0){
        drive(game,{smooth:true})
        if(game.message.startsWith('Press F'))lift('KeyW')
        if(game.message.startsWith('Press F')&&!shift.stopped&&++braking>13){
          assert.equal(shift.stop,shift.config.route.length-1)
          assert.equal(game.robot.mode,'runaway')
          request('yell');requested++
        }
      }else aim(game,true)
      if(shift.migrating){
        const time=shift.elapsed
        tick()
        assert.equal(time,shift.elapsed)
        shift.plan(1);shift.plan(1);shift.plan(1)
        assert.equal(shift.applyMigration(),false)
        shift.plan('undo');shift.plan('undo');shift.plan(0);shift.plan(0)
        assert.deepEqual(shift.loads,[62,62,62])
        assert.equal(shift.applyMigration(),true)
      }
      points.add(shift.taskIndex)
      tick()
      assert.equal(floorAt(game.frame.position.x),id-2)
      modes.add(game.robot.mode)
      if(shift.cytek&&game.motion.cup.visible){
        assert.equal(shift.taskIndex,29)
        assert.ok(game.motion.cup.getObjectByName('Tea')?.visible)
        carriedTea=true
      }
      if(shift.cytek&&shift.cutaway>0&&shift.cutaway<FADI_CALL){
        assert.equal(shift.elapsed,shift.lastStamp)
        foot.set(267.84,1.25,8).project(cam)
        assert.ok(Math.max(Math.abs(foot.x),Math.abs(foot.y))<.75,'Fadi visible during his call')
        alarm++
        continue
      }
      if(shift.cutaway>0&&shift.cutaway<SAM_CALL){
        assert.equal(shift.elapsed,shift.lastStamp)
        foot.set(SAM_START[0],1.65,SAM_START[2]+.09).project(cam)
        assert.ok(Math.max(Math.abs(foot.x),Math.abs(foot.y))<.75,'Sam visible while speaking')
        alarm++
        continue
      }
      for(const part of ['head','rightFoot','leftFoot'] as const){
        game.avatar.bones[part].getWorldPosition(foot)
        if(part==='head')foot.y+=.2
        foot.project(cam)
        assert.ok(Math.max(Math.abs(foot.x),Math.abs(foot.y),Math.abs(foot.z))<=1,part+' off screen '+id+' '+i)
      }
    }
    if(shift.finale){
      assert.ok(shift.migrated,JSON.stringify([shift.stop,game.frame.position,game.message]))
      const elapsed=shift.elapsed
      for(let i=0;i<305&&state().phase==='running';i++)tick()
      assert.equal(state().phase,'result')
      assert.equal(shift.elapsed,elapsed)
      assert.equal(checkRun(id,shift.proof.filter(row=>row[1]<12)),null)
    }
    assert.deepEqual([...points],shift.config.route)
    assert.equal(shift.outcome,'success',shift.config.name)
    assert.ok(shift.elapsed>=45,'full sprint length')
    assert.equal(shift.injuries,0)
    assert.equal(shift.stop,shift.config.route.length)
    assert.ok(shift.gained>0)
    assert.deepEqual(checkRun(id,shift.proof),{score:shift.score,ms:Math.round(shift.elapsed*1000)},shift.config.name+' scores')
    if(shift.cytek){
      assert.ok(alarm>=Math.floor(FADI_CALL/DT)-1)
      assert.ok(shift.tableSlide)
      assert.ok(carriedTea,'Andrew carries Fadi’s tea')
      assert.equal(game.cup,false,'The tea was delivered')
      assert.equal(game.motion.cup.visible,false)
      assert.equal(shift.splits.length,11)
      assert.equal(shift.assignment,true)
    }
    if(shift.robot){
      assert.ok(alarm>=Math.floor(SAM_CALL/DT)-1)
      assert.deepEqual([...modes],['idle','runaway','off'])
      assert.equal(requested,1)
      assert.ok(shift.elapsed-shift.stoppedAt>=1.8)
      assert.ok(Math.abs(game.robot.z-10)<.01)
    }
    const t=game.tape.duration,score=shift.score
    const playback=new Set<string>()
    patch({phase:'replay'});request('replay')
    for(let i=0;i<(t+1)/DT&&state().phase==='replay';i++){
      tick()
      assert.match(game.room,/^CAM /)
      playback.add(game.robot.mode)
    }
    assert.deepEqual(playback,modes)
    if(shift.cytek)assert.equal(game.motion.cup.visible,false,'The replay also ends with one cup on the desk')
    assert.equal(state().phase,'result')
    assert.equal(shift.score,score)
  })
})

test('a restored close-up cannot reverse Andrew when moving to another floor',()=>{
  play(0,false,(game,tick)=>{
    const root=game.avatar.root
    root.quaternion.setFromAxisAngle(new Vector3(0,1,0),Math.PI)
    start(3)
    game.restart()
    patch({phase:'running'})
    tick()
    const forward=root.getWorldDirection(new Vector3())
    assert.ok(forward.z>.99)
    assert.ok(Math.abs(forward.x)<.01)
  })
})

test('the campaign visits six locations, then offers the two bonus shifts',()=>{
  assert.deepEqual([0,3,4,7,5,6,1,2].map(i=>nextShift(i)),[3,4,7,5,6,1,2,undefined])
})

test('resets and revisiting two vaults do not farm points',()=>{
  const s=new Shift(0)
  s.started=true
  for(let i=0;i<10;i++){
    s.elapsed+=2
    s.stunt('vault',{x:0,y:0,z:7+2.8*(i%2)})
    if(i>1)s.resetAt([0,0,7])
  }
  assert.equal(s.moves,2)
  assert.equal(s.score,240)
  assert.equal(s.assignment,false)
})

test('water break uses only the orange bottle and awards no ranked XP',()=>{
  for(const sprint of [false,true]){
    configure({sound:false,reduced:false})
    start(0,false,true,6)
    const game=new Engine(),camera=new PerspectiveCamera(52,16/9,.05,100)
    patch({phase:'running'})
    const xp=state().profile.xp
    press('KeyW')
    if(sprint)press('ShiftLeft')
    try{
      let frames=0
      for(let i=0;i<1200&&!game.shift.delivered;i++){
        aim(game)
        game.render(camera,DT)
        if(game.bottle.cup.visible){
          assert.equal(game.motion.cup.visible,false)
          frames++
        }
      }
      assert.ok(frames>60)
      assert.ok(game.shift.delivered)
      assert.ok(game.shift.score>=500)
      assert.deepEqual(game.shift.proof,[])
      assert.equal(state().profile.xp,xp)
      assert.equal(game.shift.outcome,null)
    }finally{clearInput();game.dispose();home()}
  }
})

test('the movement lab drives the actual skeleton through all scripted actions', () => {
  play(0, true, (game, tick,camera) => {
    const expected: Action[][] = [
      ['walk', 'run'], ['walk'], ['walk'], ['walk'], ['fall', 'recover'],
      ['vault'], ['wallrun'], ['slide'], ['recover'],
    ]
    assert.ok(TRIALS.length >= expected.length)
    const head = new Vector3()
    for (const [i, trial] of TRIALS.entries()) {
      const seen = new Set<Action>()
      const track=follow(game,camera)
      request('test', i + 1)
      let maxY = 0, turn = 0, lastYaw = Math.PI - trial.direction
      for (let t = 0; t < trial.duration; t += DT) {
        tick()
        track()
        const { position, action, yaw } = game.frame
        seen.add(action)
        maxY = Math.max(position.y, maxY)
        turn += Math.abs(Math.atan2(Math.sin(yaw - lastYaw), Math.cos(yaw - lastYaw)))
        lastYaw = yaw
        for (const bone of game.avatar.skeleton.bones) {
          assert.ok(bone.matrixWorld.elements.every(Number.isFinite), trial.name + ' ' + bone.name)
          assert.ok(Math.abs(bone.quaternion.lengthSq() - 1) < .001)
        }
        if (action === 'slide') {
          game.avatar.bones.head.getWorldPosition(head)
          if (head.x > 4.52 && head.x < 5.48) assert.ok(head.y < 1.06)
        }
      }
      for (const action of expected[i] ?? []) assert.ok(seen.has(action), trial.name + ' ' + action)
      const p = game.frame.position
      if (i === 1) assert.ok(turn > 5.5)
      if (i === 2) assert.ok(p.y > .63 && p.z > 3)
      if (i === 3) assert.ok(maxY > .6 && p.z > 2.24)
      if (i === 4 || i === 8) assert.equal(game.frame.action, 'idle')
      if (i === 5) assert.ok(p.z < 7)
      if (i === 6) assert.ok(p.x > 10 && maxY > 1)
      if (i === 7) assert.ok(p.x < 4)
    }
    const before = game.clock
    patch({ frozen: true })
    tick()
    assert.equal(game.clock, before)
    request('step')
    tick()
    assert.equal(game.clock, before + DT)
    tick()
    assert.equal(game.clock, before + DT)
  })
})

test('marked walls give a clean alternate line over the cases on three different floors',()=>{
  for(const id of [3,4,6])play(id,false,(game,tick)=>{
    const s=game.shift
    press('KeyW');press('ShiftLeft')
    for(let i=0;i<5400&&!s.outcome;i++){
      if(i%5===0){
        const cue=game.message
        drive(game,{jump:cue.startsWith('Hold Space')||cue.includes('beside the stripes')})
        if(cue.startsWith('Press F'))request('yell')
      }else aim(game)
      if(s.migrating){s.plan(1);s.plan(0);s.plan(0);assert.ok(s.applyMigration())}
      tick()
    }
    assert.equal(s.outcome,'success',s.config.name)
    assert.ok(s.styles.has('wallrun'))
    assert.equal(s.injuries,0)
    assert.deepEqual(checkRun(id,s.proof),{score:s.score,ms:Math.round(s.elapsed*1000)})
  })
})

test('a jump timed at the exit of a slide carries momentum and gets the same bonus on the board',()=>{
  play(6,false,(game,tick)=>{
    const s=game.shift
    let fast=false
    press('KeyW');press('ShiftLeft')
    for(let i=0;i<5000&&!s.outcome;i++){
      if(i%5===0){
        const cue=game.message
        drive(game,{jump:cue.startsWith('Hold Space')||cue.includes('Slide jump')&&game.frame.progress>.7})
      }else aim(game)
      if(s.migrating){s.plan(0);s.plan(1);s.plan(0);s.applyMigration()}
      tick()
      if(s.toast==='Slide jump'&&game.frame.action==='jump'&&game.frame.velocity.length()>8.5){
        fast||=Math.hypot(game.frame.velocity.x,game.frame.velocity.z)>7.5
        assert.equal(s.bonus,180+25*s.chain)
      }
    }
    assert.equal(s.outcome,'success')
    assert.ok(fast&&s.slideJumps>=2)
    assert.equal(s.injuries,0)
    assert.deepEqual(checkRun(6,s.proof),{score:s.score,ms:Math.round(s.elapsed*1000)})
  })
})

import {useEffect,useMemo} from 'react'
import {useFrame} from '@react-three/fiber'
import {Color,DirectionalLight,Fog,Group,Mesh,PerspectiveCamera,SkinnedMesh,Texture,type Material} from 'three'
import {ground,executiveFloor,terrace,serverFloor,cytekFloor} from './scenery'
import type {createRobot,createSam} from './executiveScene'
import type {createGround,createPaperPhysics,createErrands} from './groundScene'
import type {createDataHall,createStations} from './serverScene'
import type {Engine} from '../game/engine'
import {insertScene,state} from '../game/session'
import {lighting} from './daylight'
import {createFinishes} from './finishes'
import {lightInterior} from './lighting'
import {createCoffee} from './coffee'
import {CYTEK_SEATS} from './cytekLayout'
import {commonsGuests,seatedTeam} from './staff'
import type {createCytek} from './cytek'
import {COMMONS_GUESTS,EXEC_BOXES,EXEC_SEATS,ROBOT_HOME} from './executiveLayout'
import {floorAt} from './building'
import {SAM_CALL} from '../game/robotRoute'

function makeBuilding(){
  const art=createFinishes()
  const field=lightInterior(art)
  const site=new Group()
  const track=lighting(site)
  const serve=createCoffee(site,art)
  let office:ReturnType<typeof createGround>|undefined
  let papers:ReturnType<typeof createPaperPhysics>|undefined
  let errands:ReturnType<typeof createErrands>|undefined
  let executive:Group|undefined,roof:Group|undefined,hall:Group|undefined
  let executiveTeam:ReturnType<typeof seatedTeam>|undefined
  let guests:ReturnType<typeof commonsGuests>|undefined
  let team:ReturnType<typeof seatedTeam>|undefined
  let cytek:ReturnType<typeof createCytek>|undefined
  let hallArt:ReturnType<typeof createDataHall>|undefined
  let stations:ReturnType<typeof createStations>|undefined
  let bot:ReturnType<typeof createRobot>|undefined, sam:ReturnType<typeof createSam>|undefined
  const sky=new Color(),air=new Fog('#e6e4dd',12,65)
  let active=0,last=-1,previousRun:Engine['shift']|undefined,alarmTime=0
  const tick=(game:Engine,camera:PerspectiveCamera)=>{
    const pos=game.avatar.root.position
    const id=floorAt(pos.x)
    const run=game.shift
    if(active!==id){
      // Only build rooms the player visits. Leave the others out of the
      // matrix update and draw loops, retaining them for the return trip.
      if(id===1&&!office){
        const {createGround,createPaperPhysics,createErrands}=ground.assets
        office=createGround(art)
        papers=createPaperPhysics(office.room,art)
        errands=createErrands(office.room,art,game)
      }
      if(id===2&&!executive){
        const {createExecutive,createRobot,createSam}=executiveFloor.assets
        executive=createExecutive(art)
        executiveTeam=seatedTeam(executive,art,EXEC_SEATS)
        guests=commonsGuests(executive,art,COMMONS_GUESTS,ROBOT_HOME)
        bot=createRobot(EXEC_BOXES)
        executive.add(bot.root)
        sam=createSam(executive,art)
      }
      if(id===3&&!roof){
        roof=terrace.assets.createRoof(art)
      }
      if(id===4&&!hall){
        const {createDataHall,createStations}=serverFloor.assets
        hallArt=createDataHall(art)
        hall=hallArt.room
        stations=createStations(hall,art,game)
      }
      if(id===5&&!cytek){
        cytek=cytekFloor.assets.createCytek(art)
        team=seatedTeam(cytek.room,art,CYTEK_SEATS)
      }
      active=id
      for(const [index,level] of [office?.room,executive,roof,hall,cytek?.room].entries()){
        if(level)index+1===id?site.add(level):level.removeFromParent()
      }
      sky.set(id===5?'#85a8bb':id===4?'#77858d':id===3?'#bfdaee':id===2?'#dce3e7':'#e6e4dd')
      air.color.copy(sky)
      air.near=[0,12,18,42,13,19][id];air.far=[0,65,83,145,86,80][id]
      camera.far=id===3?185:89
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      last=-1
    }
    const t=game.clock
    const reset=last<0||last>t||previousRun!==run
    const dt=reset?0:Math.min(t-last,.12)
    previousRun=run;last=t
    track(pos)
    const sample=state().phase==='replay'?game.tape.current:undefined
    const department=id===1?office?.room:id===2?executive:id===4?hall:undefined
    department?.userData.department?.(run,sample?.room??run.taskIndex,t,dt,state().profile.reduced,sample?.time)
    const reaction=sample?sample.reaction:run.cutaway?undefined:game.reactions.latest
    const action=sample?.action??game.frame.action
    serve(game,id,state().phase==='replay',state().profile.reduced)
    if(id===1&&office){
      const reduced=state().profile.reduced
      office.update(pos,t,dt,reduced,reaction)
      errands?.update(camera,reduced,state().phase==='replay')
      office.cull(camera)
      papers?.(pos,t,dt,reduced?'idle':action)
    }
    if(id===4&&hall){
      const {profile,phase}=state()
      const onRoute=run.finale&&phase!=='replay'
      hallArt?.update(t,onRoute?run.consoleCount:0,profile.reduced,onRoute&&!!run.outcome)
      stations?.update(camera,profile.reduced,phase==='replay')
    }
    if(id===5&&cytek){
      const {profile,phase}=state()
      team?.(pos,t,dt,reaction,profile.reduced)
      cytek.update(run,phase==='replay',camera,profile.reduced,t,pos,action,game.replayDelivered?undefined:sample?.room)
    }
    if(id===3)roof?.userData.update?.(t,game,state().profile.reduced,state().phase==='replay')
    if(id===2&&bot&&sam){
      executiveTeam?.(pos,t,dt,reaction,state().profile.reduced)
      const r=game.robot
      guests?.(pos,r,t,state().profile.reduced)
      if(reset)for(let i=0;i<5;i++)bot.update(t,.18,0,'idle')
      bot.root.position.set(r.x,r.y,r.z)
      bot.root.rotation.y=r.yaw
      bot.update(t,dt,r.speed,r.mode,r.air)
      const beat=run.cutaway>0?SAM_CALL-run.cutaway:0
      const age=run.roam?Infinity:(sample?.time??run.elapsed)-(run.splits[0]??Infinity)
      sam(t+beat,beat>0?Math.max(0,beat-alarmTime):dt,age,pos,run.cutaway>0?beat:undefined)
      alarmTime=beat
    }
  }
  function dispose(){
    bot?.dispose()
    for(const level of [office?.room,executive,roof,hall,cytek?.room])if(level&&!level.parent)site.add(level)
    const materials=new Set<Material>([...Object.values(art.materials),art.floor,art.ceiling])
    site.traverse(obj=>{
      if(obj instanceof SkinnedMesh)obj.skeleton.dispose()
      if(obj instanceof DirectionalLight)obj.shadow.dispose()
      if(obj instanceof Mesh&&obj.parent){
        obj.geometry.dispose()
        if(Array.isArray(obj.material))obj.material.forEach(m=>materials.add(m))
        else materials.add(obj.material)
      }
    })
    materials.forEach(m=>{
      if('map' in m&&m.map instanceof Texture)m.map.dispose()
      m.dispose()
    })
    field.dispose()
  }
  return {site,sky,air,tick,dispose,restore:()=>{errands?.restore();stations?.restore()}}
}

export default function BuildingScene({game}:{game:Engine}){
  const building=useMemo(makeBuilding,[])
  useEffect(()=>()=>building.dispose(),[building])
  useFrame(({camera,scene})=>{
    if(state().phase==='loading'||insertScene(state()))return
    building.tick(game,camera as PerspectiveCamera)
    scene.background=building.sky
    scene.fog=building.air
  },.1)
  // The lens draws at priority 1. No insert transforms may survive the frame.
  useFrame(building.restore,2)
  return <primitive object={building.site} dispose={null}/>
}

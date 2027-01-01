import {Canvas, useFrame, useThree} from '@react-three/fiber'
import {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react'
import {NoToneMapping, PCFSoftShadowMap, type PerspectiveCamera} from 'three'
import BuildingScene from './content/BuildingScene'
import {HUD} from './Hud'
import {createSurgery} from './content/surgery'
import type {createCasino} from './content/casino'
import {ground,sceneryReady} from './content/scenery'
import {createDebug} from './character/debug'
import {Engine} from './game/engine'
import {bindCamera,clearInput} from './game/input'
import {createMarkers} from './game/markers'
import {createGhostView} from './game/ghostView'
import {createRushView,updateVaultCue} from './game/rushView'
import {floorAt} from './content/building'
import {prepareFloor} from './game/prepare'
import {createLens} from './game/lens'
import {careSeconds,insertScene,state,patch,useSession} from './game/session'

function Playfield({setDpr}:{setDpr:(scale:number)=>void}){
  const gl=useThree(s=>s.gl)
  const size=useThree(s=>s.size)
  const game=useMemo(()=>new Engine(),[])
  const surgery=useRef<ReturnType<typeof createSurgery>>()
  const casino=useRef<ReturnType<typeof createCasino>>()
  const debug=useMemo(()=>createDebug(game.avatar.root,game.avatar.bones),[game])
  const props=useMemo(createMarkers,[])
  const ghost=useMemo(()=>createGhostView(game.avatar),[game])
  const rush=useMemo(createRushView,[])
  const wind=useRef(0)
  const lens=useMemo(()=>createLens(gl),[gl])
  const quality=useSession(s=>s.profile.quality)
  const prepared=useMemo(()=>new Set<number>(),[gl,quality])
  const metrics=useRef({preparedFrame:false,fps:0,t:0,frames:0,cool:1.5,hud:0,scale:1})
  useLayoutEffect(()=>{
    const m=metrics.current
    m.cool=1.5;m.t=0;m.frames=0
    const hd=Math.sqrt(1920*1080/(size.width*size.height))
    m.scale=quality==='low'?Math.min(.78,hd*.75):quality==='high'?Math.min(1.75,devicePixelRatio,hd*1.4):Math.min(1,hd)
    setDpr(quality==='auto'?Math.min(devicePixelRatio,1.25,hd):m.scale)
  },[quality,setDpr,size.width,size.height])
  useEffect(()=>{
    const off=bindCamera(gl.domElement)
    const lost=(e:Event)=>{e.preventDefault();patch({phase:'error'})}
    gl.domElement.addEventListener('webglcontextlost',lost)
    const unsubscribe=useSession.subscribe((s,old)=>{
      if(s.phase!==old.phase && !(s.phase==='running'&&old.phase==='loading'))clearInput()
    })
    if(import.meta.env.DEV)Object.assign(window,{__game:game,__session:useSession})
    return ()=>{
      unsubscribe();off();clearInput()
      surgery.current?.dispose()
      surgery.current=undefined
      casino.current?.dispose()
      casino.current=undefined
      gl.domElement.removeEventListener('webglcontextlost',lost)
      props.dispose();debug.dispose();ghost.dispose();rush.dispose();game.dispose();lens.dispose()
      if(import.meta.env.DEV)Object.assign(window,{__game:undefined,__session:undefined})
    }
  },[gl,game,props,debug,ghost,rush,lens])
  useFrame(({scene,camera})=>{
    const session=state(),insert=insertScene(session)
    if(session.phase==='loading')return
    const {profile,shift}=session
    if(insert==='casino'&&shift.casino){
      const shot=casino.current??=ground.assets.createCasino()
      const {elapsed,spin,pocket,result}=shift.casino
      shot.camera.aspect=size.width/size.height
      shot.pose(elapsed,spin,pocket,result!=='house',profile.reduced)
      lens.draw(shot.scene,shot.camera,quality==='low'?0:1,metrics.current.scale)
      return
    }
    if(insert==='surgery'){
      const shot=surgery.current??=createSurgery(game.avatar)
      shot.pose(careSeconds(shift.foot)-shift.treatment/60,size.width/size.height,profile.reduced)
      lens.draw(shot.scene,shot.camera,quality==='low'?0:1,metrics.current.scale)
      return
    }
    const floor=floorAt(game.avatar.root.position.x)
    if(!prepared.has(floor)){
      prepareFloor(gl,scene,camera as PerspectiveCamera,quality!=='low')
      prepared.add(floor)
      metrics.current.preparedFrame=true
    }
    lens.draw(scene,camera as PerspectiveCamera,quality==='low'?0:1,metrics.current.scale,wind.current,game.clock)
  },1)
  useFrame(({camera},dt)=>{
    const s=state()
    // Don't charge the player for shader preparation on the previous frame.
    if(metrics.current.preparedFrame){dt=0;metrics.current.preparedFrame=false}
    if(s.phase==='loading') {
      if(!sceneryReady(s.shift))return
      if(game.shift!==s.shift)game.restart()
      patch({phase:'running'});dt=0
    }
    const cam=camera as PerspectiveCamera, replay=s.phase==='replay'
    const wasInteracting=!!game.shift.interaction
    game.render(cam,dt)
    // The simulation and HUD clock still drive captions and the countdown.
    // Refresh the hidden runner, guides and effects on the first frame back.
    if(!insertScene(state())){
      ghost.update(game,cam,s.profile.ghost&&s.phase==='running',s.profile.reduced)
      updateVaultCue(game.frame.vaultDistance)
      const amount=rush.update(game,s.phase==='running'&&!s.profile.reduced)
      wind.current=amount?wind.current+(amount-wind.current)*(1-Math.exp(-dt*14)):0
      debug.group.visible=s.debug&&!replay
      if(debug.group.visible)debug.update(game.motion.targets)
      props.update(game,cam,s.debug,replay,s.profile.reduced)
    }
    const m=metrics.current
    m.hud+=dt
    if(dt>0 && dt<.5 && s.phase==='running'&&!s.frozen){
      m.frames++;m.t+=dt;m.cool-=dt
      if(m.t>=.85){
        m.fps=Math.round(m.frames/m.t);m.frames=0;m.t=0
        if(m.cool<=0&&s.profile.quality==='auto'){
          const d=m.fps<32?-.1875:m.fps<43?-.125:m.fps>=58?.0625:0
          const hd=Math.sqrt(1920*1080/(innerWidth*innerHeight))
          const scale=Math.min(1.25,devicePixelRatio,hd,Math.max(Math.min(.6875,.62*hd),m.scale+d))
          if(scale!==m.scale){m.scale=scale; m.cool=d>0?6:2.5}
        }
      }
    }
    if(wasInteracting!==!!game.shift.interaction || m.hud>=.075 || s.phase==='loading' || s.stats.caption!==game.caption||!!s.stats.casinoOffer!==game.casinoOffer){
      m.hud=0
      const f=game.frame
      patch({stats:{fps:m.fps,calls:gl.info.render.calls,triangles:gl.info.render.triangles,scale:m.scale,
        action:f.action,speed:Math.hypot(f.velocity.x,f.velocity.z),elapsed:game.clock,
        ghostTime:s.profile.ghost?game.ghost.time:undefined,
        pickupTurn:game.pickupTurn,casinoOffer:game.casinoOffer,
        caption:game.caption,performing:game.performing,meters:Math.round(Math.hypot(f.position.x-game.goal[0],f.position.z-game.goal[2])),
        remark:replay?game.tape.current?.remark:game.reactions.remarkAt(game.clock),message:game.message, replayTime:game.tape.time,duration:game.tape.duration,room:game.room}})
    }
  })
  return <>
    <BuildingScene game={game}/>
    <primitive object={game.avatar.root} dispose={null}/>
    <primitive object={ghost.root} dispose={null}/>
    <primitive object={rush.mesh} dispose={null}/>
    <primitive object={props.group} dispose={null}/>
    <primitive object={debug.group} dispose={null}/>
  </>
}

export default function Game(){
  const [dpr,setDpr]=useState(1)
  const low=useSession(s=>s.profile.quality==='low')
  const frozen=useSession(s=>s.phase==='paused'||s.phase==='result')
  const playing=useSession(s=>s.phase==='running'||s.phase==='replay')
  return <><Canvas frameloop={frozen?'demand':'always'} shadows={low?false:{type:PCFSoftShadowMap}} flat
    dpr={dpr} gl={{antialias:true,alpha:false,toneMapping:NoToneMapping,powerPreference:'high-performance'}}
    fallback={<p>This game needs WebGL 2. Enable graphics acceleration and reload.</p>}
    camera={{fov:52,near:.038,far:75}}>
    <Playfield setDpr={setDpr}/>
  </Canvas>
  {playing&&<HUD/>}</>
}

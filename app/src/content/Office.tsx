import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { DirectionalLight, Group, HemisphereLight, Mesh, Texture, type Material, Vector3 } from 'three'
import { architecture } from './architecture'
import { createFinishes, type Art } from './finishes'
import { furniture } from './furniture'
import { lightInterior, groundFurniture } from './lighting'
import { coworkers, seatedTeam, type Reaction } from './staff'
import { frontStudio } from './frontStudio'
import { FRONT_SEATS } from './frontLayout'
import { southWing } from './wing'
import { officeVisibility } from './visibility'
import {createCTO} from './cto'
import {floorAt} from './building'

// One rig follows the player through the lift. Vary its colour temperature
// without introducing extra lights, extra shadow maps or shader permutations.
const exposures={
  1:['#fff6f3',1.54,'#fff1e9',3.08,.961],
  2:['#fff2dc',1.69,'#ffebd3',2.65,1.10],
  3:['#d0e9ff',1.64,'#ffe8c4',2.93,1.01],
  4:['#a4daff',1.40,'#d0ebff',1.92,.87],
  5:['#d5efff',1.68,'#fff0cd',2.3,.93],
} as const

export function lighting(scene: Group) {
  const skylight = new HemisphereLight('#fff6f3','#d0bfc8',1.78)
  const sun = new DirectionalLight('#fff1e9',2.20)
  const direction = new Vector3(-.59,1,.355).normalize()
  const right = new Vector3(direction.z,0,-direction.x).normalize()
  const up = new Vector3().crossVectors(direction,right)
  const radius=8, size=1792, step=radius*2/size
  sun.castShadow = true
  sun.shadow.mapSize.set(size,size)
  Object.assign(sun.shadow.camera, {left:-radius, right:radius, top:radius, bottom:-radius, near:1, far:40})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = .007
  sun.shadow.bias = -.000056
  const bounce = new DirectionalLight('#e2edff',1.06)
  bounce.position.set(10,8,-10)
  scene.add(skylight,sun,sun.target,bounce)
  let active=0

  // Follow Andrew in light space in whole texels. The penumbra on his
  // hand stays small, and shadows stay put on stationary equipment.
  return (player:Vector3) => {
    const floor=floorAt(player.x)
    if(active!==floor){
      const [sky,fill,key,direct,indirect]=exposures[floor]
      skylight.color.set(sky)
      skylight.intensity=fill
      sun.color.set(key)
      sun.intensity=direct
      bounce.intensity=indirect
      active=floor
    }
    const target=sun.target.position.copy(player)
    target.addScaledVector(right,Math.round(player.dot(right)/step)*step-player.dot(right))
    target.addScaledVector(up,Math.round(player.dot(up)/step)*step-player.dot(up))
    sun.position.copy(target).addScaledVector(direction,20)
  }
}

export function createGround(art:Art) {
  const room = new Group()
  room.name = 'Xceltek'
  architecture(room,art)
  const equipment=furniture(art)
  groundFurniture(equipment,art.floor)
  room.add(equipment)
  southWing(room,art)
  const studio=frontStudio(room,art)
  const workers = new Group()
  const animatePeople = coworkers(workers,art)
  const animateStudio = seatedTeam(workers,art,FRONT_SEATS)
  const cull = officeVisibility(room,workers,studio)
  const door = createCTO(room,art)
  room.add(workers)
  function update(player: Vector3, time: number, dt: number, still=false, reaction?:Reaction) {
    door(player,dt)
    if(still) return
    animatePeople(player,time,dt,reaction,still)
    animateStudio(player,time,dt,reaction,still)
  }
  return {room,cull,update}
}

export function createOffice() {
  const art=createFinishes()
  const field=lightInterior(art)
  const {room,cull,update:people}=createGround(art)
  const track=lighting(room)
  track(new Vector3(0,0,12.5))
  function update(player:Vector3,time:number,dt:number,still=false){
    track(player)
    people(player,time,dt,still)
  }
  function dispose() {
    field.dispose()
    const materials = new Set<Material>()
    room.traverse(part => {
      if (part instanceof Mesh) {
        part.geometry.dispose()
        materials.add(part.material)
      }
      if (part instanceof DirectionalLight) part.shadow.dispose()
    })
    for (const material of materials) {
      if ('map' in material && material.map instanceof Texture) material.map.dispose()
      material.dispose()
    }
  }
  return { room, art, update, cull, dispose, field }
}

function Office({player, paused}: {player?: Vector3, paused?: boolean}) {
  const set = useMemo(createOffice,[])
  const still = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches,[])
  const time = useRef(0)
  useEffect(() => () => set.dispose(),[set])
  useFrame(({camera})=>set.cull(camera),.1)
  useFrame(({camera},dt) => {
    if (paused) return
    time.current += dt
    set.update(player ?? camera.position,time.current,dt,still)
  })
  return (
    <>
      <color attach="background" args={['#e6e4dd']} />
      <fog attach="fog" args={['#e6e4dd',12,65]} />
      <primitive object={set.room} dispose={null} />
    </>
  )
}

export default memo(Office)

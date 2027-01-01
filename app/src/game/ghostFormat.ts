import {AREAS,shiftArea} from '../content/building'
import {events,SHIFTS,STOPS} from './shift'
import {exitCheckpoint,LOSS_SECONDS} from './roulette'

// Shared by the browser and the score Worker. No scene or DOM dependencies.
export type GhostTrack={route:string;ticks:number;stride:number;poses:string}
export const joints=['hips','spine','chest','neck','head',...['left','right'].flatMap(side=>
  ['Shoulder','UpperArm','Forearm','Hand','Thigh','Shin','Foot'].map(part=>side+part))]
export const STRIDE=4, CAP=1440, SIZE=10+4*(1+joints.length)
export function routeKey(id:number){
  if(!Number.isInteger(id)||!SHIFTS[id])return ''
  return SHIFTS[id].route.map(stop=>[stop,...STOPS[stop].point].join(',')).join('/')
}
const bounds=[[-68,34,-23,110],[369,453,-1,71],[98,179,-92,41],[189,227,-9,135],[250,350,-7,45]]
export const raceBounds=(id:number)=>bounds[Math.max(0,id-3)]

// Reject oversize and noncanonical payloads before decoding. Every pose is
// 90 bytes, so this encoding never has padding or a partial base64 group.
export function hasTrackShape(value:unknown,id:number):value is GhostTrack{
  if(!Number.isInteger(id)||!SHIFTS[id]||!value||typeof value!=='object'||Array.isArray(value))return false
  const {ticks,stride,route,poses}=value as GhostTrack
  if(route!==routeKey(id)||Object.keys(value).length!==4||!Number.isSafeInteger(ticks)||ticks<1)return false
  let cadence=STRIDE
  while(ticks>1+CAP*cadence)cadence*=2
  if(stride!==cadence)return false
  const count=Math.ceil((ticks-1)/stride)+1
  return typeof poses==='string'&&poses.length===count*SIZE*4/3&&/^[A-Za-z0-9+/]+$/.test(poses)
}

// A motion recording is cosmetic. Validate it against the shift clock,
// course bounds and, on submission, the already checked scoring events.
// Never use it to award points or determine the result.
export function validateTrack(value:unknown,id:number,ms:number,proof?:unknown):value is GhostTrack{
  if(!hasTrackShape(value,id)||value.ticks>60*60*30||Math.round(value.ticks*1000/60)!==ms)return false
  const {ticks,stride}=value
  const data=atob(value.poses)
  const byte=(i:number)=>data.charCodeAt(i)
  const coord=(i:number)=>{
    const word=byte(i)*256+byte(i+1)
    return (word>=32768?word-65536:word)/64
  }
  const [minX,maxX,minZ,maxZ]=raceBounds(id)
  const spawn=AREAS[shiftArea(id)].start
  const route=SHIFTS[id].route
  const stops=[spawn,...route.map(stop=>STOPS[stop].point)]
  // Personal ghosts have no proof. Submitted runs also verify the win
  // and the active checkpoint through the scoring events.
  const resetPoints=id===3?[...stops,exitCheckpoint]:stops
  let [lastX,lastY,lastZ]=spawn
  let lastTick=0,lastResets=0,nextEvent=0,expectedResets=0
  let heldUntil=0
  if(proof!==undefined&&(!Array.isArray(proof)||!proof.length||proof.length>512))return false
  const rows=proof as number[][]|undefined
  if(rows)for(const row of rows){
    if(!Array.isArray(row)||row.length!==5||!row.every(Number.isFinite)||
      !Number.isInteger(row[0])||!Number.isInteger(row[1])||!events[row[1]])return false
  }
  const reachable=(x:number,y:number,z:number,dt:number)=>
    Math.hypot(x-lastX,z-lastZ)<=(dt?dt*12.5/60+.55:.013)&&Math.abs(y-lastY)<=(dt?dt*16/60+1.5:.009)
  for(let i=0;i<data.length;i+=SIZE){
    const x=coord(i),y=coord(i+2),z=coord(i+4)
    if(x<minX||x>maxX||z<minZ||z>maxZ||y< -2||y>8)return false
    // Packed world coordinates and hip offsets are inherently finite. A
    // valid rotation remains close to unit length after byte quantization.
    for(let j=i+10;j<i+SIZE;j+=4){
      const norm=(byte(j)-128)**2+(byte(j+1)-128)**2+(byte(j+2)-128)**2+(byte(j+3)-128)**2
      if(norm<124**2||norm>130**2)return false
    }
    const tick=Math.min(ticks,1+i/SIZE*stride),resets=byte(i+9)
    if(i===0&&(resets||Math.hypot(x-spawn[0],y-spawn[1],z-spawn[2])>.4))return false
    if(rows){
      while(nextEvent<rows.length){
        const [at,key,px,py,pz]=rows[nextEvent],kind=events[key]
        // Resets occur after the pose at their timestamp, checkpoints before.
        if(at>tick||at===tick&&kind==='reset')break
        nextEvent++
        if(kind!=='reset'&&kind!=='checkpoint'&&kind!=='shutdown'&&
          kind!=='house'&&kind!=='express'&&kind!=='jackpot')continue
        if(at<lastTick)return false
        if(kind==='reset'){
          if(!resetPoints.some(p=>p[0]===px&&p[1]===py&&p[2]===pz))return false
          expectedResets++
        }else if(!reachable(px,py,pz,at-lastTick))return false
        lastTick=at;lastX=px;lastY=py;lastZ=pz
        if(kind==='house')heldUntil=at+LOSS_SECONDS*60
      }
      if(resets!==(expectedResets&255))return false
    }
    const dt=Math.max(0,tick-Math.max(lastTick,heldUntil))
    if(!rows&&resets!==lastResets){
      if(!resetPoints.some(p=>Math.hypot(x-p[0],z-p[2])<=dt*12.5/60+.55&&Math.abs(y-p[1])<=dt*16/60+1.5))return false
    }else if(!reachable(x,y,z,dt))return false
    lastTick=tick;lastResets=resets;lastX=x;lastY=y;lastZ=z
  }
  if(rows&&(nextEvent!==rows.length||rows[rows.length-1][0]!==ticks||events[rows[rows.length-1][1]]!=='checkpoint'))return false
  // The robot can coast through its shutdown. Other stops can settle on
  // contact with equipment just outside the painted floor ring.
  const goal=stops[stops.length-1]
  return Math.hypot(lastX-goal[0],lastZ-goal[2])<=(id===4?10:5)
}

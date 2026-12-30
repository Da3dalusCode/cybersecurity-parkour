import {Group} from 'three'
import {BACK_DOOR,doors,RACK_07,slideProgress} from '../game/roulette'
import type {Shift} from '../game/shift'
import {clubInterior} from './casino'
import {studio} from './departments'
import {freightRack} from './dispatch'
import type {Art} from './finishes'
import {SetBuilder} from './geometry'

const half=Math.PI/2,steel='#465563',ink='#233443',trim='#9faeb6',brass='#be8243'

// The outside uses the same paint, kick plates and steel uprights as the
// service aisles. No lights or signage extend beyond the inner lining.
export function stockRoom(room:Group,b:SetBuilder,art:Art){
  for(const box of studio.boxes){
    if(box.label==='stockCeiling'){
      b.block(box.x,box.y,box.z,box.w,box.h,box.d,steel)
      continue
    }
    if(box.label!=='stockWall'&&box.label!=='stockHeader')continue
    const end=box.d>box.w
    const out=end?(box.x>3?half:-half):(box.z>50?0:Math.PI)
    const wall=b.at(box.x,box.y-box.h/2,box.z,out)
    const w=Math.max(box.w,box.d)
    wall.block(0,box.h/2,0,w,box.h,.16,'#b9c6ca','trim')
    wall.block(0,box.h/2,-.085,w,box.h,.01,'#351a2a','trim')
    if(box.label==='stockHeader')continue
    wall.block(0,.625,.08,w,1.25,.018,steel,'trim')
    wall.block(0,1.26,.08,w,.085,.024,'#ffc24a','trim')
    wall.block(0,.13,.08,w,.26,.03,ink,'trim')
    wall.block(0,3.73,.08,w,.14,.025,steel,'trim')
    for(let x=-w/2+.08;x<w/2;x+=2.14)wall.block(x,1.9,.09,.096,3.8,.04,trim,'trim')
    for(let x=-w/2+.06;x<w/2;x+=.55)wall.block(x,1.85,-.1,.036,3.7,.021,'#61304a','trim')
    for(const h of [.13,.93,3.44])wall.block(0,h,-.109,w,.046,.023,brass,'trim')
    wall.block(0,3.37,-.116,w,.021,.014,'#ffd284','light')
  }
  const inside=b.at(2.575,0,50.05,half)
  inside.block(0,.011,0,8.74,.01,6.69,'#441937','trim')
  for(const sign of [-1,1]){
    for(const d of [0,.07]){
      inside.block(sign*(4.14-d),.018,0,.022,.003,6.23-d*2,brass,'trim')
      inside.block(0,.018,sign*(3.11-d),8.28-d*2,.003,.022,brass,'trim')
    }
    inside.block(0,3.64,sign*2.41,7.8,.16,.32,'#33182b')
    inside.block(0,3.55,sign*2.41,7.6,.025,.066,'#ffdfad','light')
  }
  // Completely opaque steel backing conceals even the gaps between cartons.
  const moving=new SetBuilder(),rack=doors.closed[0]
  freightRack(moving,rack,art,true)
  moving.block(0,1.42,-.48,2.55,2.84,.09,steel,'trim')
  for(const side of [-1,1]){
    moving.block(1.22*side,1.42,-.531,.053,2.82,.02,trim,'trim')
    moving.block(.92*side,.075,0,.31,.15,.87,ink)
  }
  const shelf=moving.finish('Rack 07',art.materials)
  shelf.rotation.y=half
  shelf.position.set(rack.x,0,rack.z)
  room.add(shelf)
  const rail=b.at(6,0,RACK_07.z,half)
  rail.block(1.34,2.88,.166,5.41,.14,.232,steel)
  rail.block(1.34,2.873,.286,5.41,.026,.018,trim)
  for(const off of [.19,.93])rail.block(1.34,.009,off,5.42,.018,.052,steel,'trim')
  // The shutter looks like every other roll-up door from the aisle.
  const frame=b.at(BACK_DOOR.x,0,BACK_DOOR.z,half)
  for(const sign of [-1,1])frame.block(sign*1.061,1.42,0,.092,2.84,.25,ink)
  frame.block(0,2.96,0,2.36,.25,.33,steel)
  const gate=new SetBuilder()
  for(let i=0;i<16;i++){
    gate.block(0,.089+i*.1775,0,2.1,.178,.094,i%2?'#637786':'#607281','trim')
    for(const sign of [-1,1])gate.block(0,.172+i*.1775,.049*sign,2.1,.014,.014,trim,'trim')
  }
  gate.block(0,.065,0,2.1,.13,.124,ink,'trim')
  const shutter=gate.finish('Freight shutter',art.materials)
  shutter.rotation.y=half
  shutter.position.set(BACK_DOOR.x,0,BACK_DOOR.z)
  room.add(shutter)
  const interior=new Group()
  room.add(interior)
  let dealers:ReturnType<typeof clubInterior>|undefined
  return (run:Shift,time:number,reduced:boolean,elapsed:number)=>{
    const closing=reduced?Number(elapsed>=run.sealedAt):slideProgress(elapsed-run.sealedAt)
    const open=elapsed<run.rackAt?0:(reduced?1:slideProgress(elapsed-run.rackAt))*(1-closing)
    shelf.position.z=rack.z-open*RACK_07.travel
    interior.visible=open>0
    if(interior.visible){
      dealers??=clubInterior(interior,art)
      dealers(time,reduced)
    }
    const lift=elapsed<run.exitAt?0:(reduced?1:slideProgress(elapsed-run.exitAt))*(1-closing)
    shutter.scale.y=1-.995*lift
    shutter.position.y=2.84*(1-shutter.scale.y)
  }
}

import type { Art } from './finishes'
import type { SetBuilder } from './geometry'
import { LIFT_HEADER, LIFT_OPENING, LIFT_REVEAL } from './layout'
import type { UpperLift } from './liftLayout'

/** Mount against a wall. The local +Z axis faces out into the lobby. */
export function elevator(m: SetBuilder, art: Art, floor=1, reveal=0) {
  const steel='#a8a9a6'
  m.block(0,1.473,.026,2.35,2.946,.052,'#646764','trim')
  m.block(0,1.396,.044,2.145,2.787,.032,'#343737','trim')
  for (const side of [-1,1]) {
    const door=m.at(side*.519,0,0)
    door.block(0,1.369,.063,1.027,2.734,.014,steel,'trim')
    door.block(side*.503,1.369,.071,.012,2.733,.002,'#828482','trim')
    door.block(-side*.503,1.369,.071,.012,2.733,.002,'#d1d0c7','trim')
    m.block(side*1.108,1.467,.049,.132,2.932,.062,'#93938f','trim')
    m.block(side*1.055,1.463,.081,.014,2.923,.003,'#c8c7c2','trim')
    m.block(side*1.111,1.567,.081,.071,.171,.003,'#343532','trim')
  }
  m.block(0,2.837,.052,2.16,.204,.056,steel,'trim')
  m.block(0,.021,.042,2.32,.041,.083,'#777874','trim')
  m.label(0,2.839,.082,.24,.172,art.signs['floor'+floor])
  // Call buttons and directory stay flush with the outer wall when the
  // doors are set back inside a deep opening.
  const panel=m.at(reveal?-1.616:-1.666,1.604,reveal)
  const size=floor===1&&reveal?.84:1
  panel.block(0,0,.034,.783*size,.891*size,.056,'#a6a39b','trim')
  panel.label(0,0,.065,.743*size,.851*size,art.signs['directory'+floor])
  const buttons=m.at(reveal?1.562:1.344,1.231,reveal)
  buttons.bevel(0,0,.025,.172,.39,.043,.016,steel,'trim')
  for(const s of [-1,1]) {
    const key=buttons.at(0,s*.084,.047,0,Math.PI/2)
    key.can(0,.01,0,.052,.021,'#4e5451',1,16,'trim')
    key.can(0,.021,0,.04,.009,'#ffcb83',1,16,'light')
    key.can(0,.026,0,.033,.009,'#696d6b',1,14,'trim')
  }
}

/** A closed car with a walkable recessed landing. Build the shaft, piers
 * and lintel directly from the same solids the player and camera hit. */
export function enclosedLift(m:SetBuilder,art:Art,lift:UpperLift,floor:2|4|5,finish:string,accent:string){
  const {shaft,face,boxes}=lift
  const {x,w,h,d}=shaft
  const steel='#49565d',base='#24323b'
  for(const b of boxes){
    m.block(b.x,b.y,b.z,b.w,b.h,b.d,b===shaft?'#c7c9c7':finish,'trim')
  }
  const door=m.at(x,0,face), front=door.at(0,0,LIFT_REVEAL)
  elevator(door,art,floor,LIFT_REVEAL)
  door.block(0,.008,LIFT_REVEAL/2,LIFT_OPENING,.016,LIFT_REVEAL,steel,'trim')
  for(const z of [.14,.22,.3])door.block(0,.017,z,LIFT_OPENING,.003,.013,'#a9b0ae','trim')
  for(const side of [-1,1]){
    door.block(side*(LIFT_OPENING/2-.005),LIFT_HEADER/2,LIFT_REVEAL/2,.012,LIFT_HEADER,LIFT_REVEAL,steel,'trim')
    const jamb=front.at(side*(w+LIFT_OPENING)/4,0,0)
    jamb.block(0,.084,.004,(w-LIFT_OPENING)/2,.168,.015,base,'trim')
    front.block(side*(w/2-.045),h/2,.006,.05,h,.018,accent,'trim')
  }
  door.block(0,LIFT_HEADER-.006,.22,LIFT_OPENING,.015,.27,steel,'trim')
  door.block(0,LIFT_HEADER-.018,.23,1.93,.017,.048,'#fff8dc','light')
  front.block(0,3.52,.008,w-.14,.98,.024,base,'trim')
  front.block(0,4.034,.012,w-.14,.046,.024,accent,'trim')
  if(floor!==5)front.label(0,3.52,.023,2.76,.69,art.signs.lift)

  // Wrap the exposed returns and rear in protective skirting and seams.
  const back=m.at(x,0,shaft.z)
  back.block(0,.096,0,w+.027,.192,d+.028,base,'trim')
  back.block(0,.68,0,w+.012,.984,d+.012,steel,'trim')
  back.block(0,1.21,0,w+.016,.073,d+.016,accent,'trim')
  for(const side of [-1,1]){
    back.block(side*(w/2-.03),h/2,-d/2+.027,.082,h,.084,steel,'trim')
    back.block(side*w/2,(h+1.24)/2,0,.012,h-1.24,.032,'#84939a','trim')
    back.block(side*w/6,(h+1.24)/2,-d/2,.032,h-1.24,.012,'#84939a','trim')
  }
}

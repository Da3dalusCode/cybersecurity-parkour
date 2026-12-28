import type { Art } from './finishes'
import type { SetBuilder } from './geometry'

/** Mount against a wall. The local +Z axis faces out into the lobby. */
export function elevator(m: SetBuilder, art: Art, floor=1) {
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
  m.block(-1.666,1.604,.034,.783,.891,.056,'#a6a39b','trim')
  m.label(-1.666,1.604,.065,.743,.851,art.signs['directory'+floor])
  m.bevel(1.344,1.231,.025,.172,.39,.043,.016,steel,'trim')
  for(const s of [-1,1]) {
    const key=m.at(1.344,1.231+s*.084,.047,0,Math.PI/2)
    key.can(0,.01,0,.052,.021,'#4e5451',1,16,'trim')
    key.can(0,.021,0,.04,.009,'#ffcb83',1,16,'light')
    key.can(0,.026,0,.033,.009,'#696d6b',1,14,'trim')
  }
}

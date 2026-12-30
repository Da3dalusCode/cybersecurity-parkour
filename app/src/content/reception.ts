import type { Box } from '../game/types'
import type { SetBuilder } from './geometry'
import type { Art } from './finishes'
import { mug, pencils, phone, plant, stack, vaultMat, worktop } from './furniture'

const half=Math.PI/2
const brass='#b29565', walnut='#906244', teal='#496661', linen='#e7ddca'

function badge(s:SetBuilder,art:Art) {
  s.block(0,.004,0,.091,.007,.123,'#bbc3c4')
  s.at(0,.009,0,0,-half).label(0,0,0,.086,.115,art.signs.badge)
  s.block(0,.011,-.057,.034,.007,.022,'#757776')
  s.wire([[0,.008,-.065],[.066,.008,-.106],[.104,.006,-.013],[.085,.006,.109],
    [.019,.007,.145],[-.087,.006,.137],[-.059,.006,.036],[0,.009,-.065]],.004,'#426998',16)
}

export function reception(m:SetBuilder,b:Box,art:Art) {
  const s=m.at(0,0,0,Math.PI)
  const {h,w,d}=b
  // Recessed kick, vertical oak battens, and one uninterrupted quartz worktop.
  s.bevel(0,.05,0,w-.167,.1,d-.14,.043,'#44444a')
  s.bevel(0,.465,0,w-.082,.77,d-.095,.074,teal)
  for (const side of [-1,1]) {
    for(let j=0;j<11;j++){
      const x=side*(.879+j*.076)
      s.block(x,.467,d*.5-.04,.052,.731,.046,j%3 ? '#b08b65' : '#c69873','oak')
    }
    s.bevel(1.651*side,.465,-.014,.132,.734,d-.144,.041,'#b38760','oak')
    const rear=s.at(side*.805,.468,-d*.5+.031,Math.PI)
    for(let j=0;j<3;j++){
      rear.block(0,(j-1)*.236,0,1.583,.228,.022,walnut,'oak')
      rear.block(0,.054+(j-1)*.236,.023,.216,.018,.027,brass)
    }
  }
  s.block(0,.096,0,w-.081,.02,d-.078,brass)
  s.block(0,h-.096,0,w-.074,.086,d-.029,walnut,'oak')
  s.bevel(0,h-.039,0,w,.078,d,.024,'#eee6da')
  s.block(0,.477,d/2-.026,1.593,.486,.039,brass)
  s.label(0,.477,d/2-.004,1.542,.433,art.signs.welcome)
  const top=s.at(0,h,0)
  vaultMat(top,d)
  plant(top.at(-1.548,0,-.151))
  phone(top.at(-1.214,0,-.16,-.304))
  pencils(top.at(-1.535,0,.101))
  stack(top.at(-1.207,0,.179,.08),art,.046)
  const rack=top.at(1.418,0,-.076,-.209)
  rack.bevel(0,.027,0,.395,.054,.183,.013,walnut,'oak')
  for(let i=0;i<3;i++){
    const card=rack.at((i-1)*.109,.121,0,0,-.216)
    card.block(0,0,0,.104,.167,.022,'#b9bcbb')
    card.label(0,.016,.013,.092,.122,art.signs.badge)
  }
  rack.label(0,.028,.094,.278,.069,art.signs['VISITOR BADGES'])
  badge(top.at(1.205,0,.211,.192),art)
  badge(top.at(1.517,0,.223,-.23),art)
}

export function signIn(m:SetBuilder,b:Box,art:Art) {
  const s=m.at(0,0,0,-half)
  worktop(s,b.d,b.w,b.h,-1,2)
  const book=s.at(-.739,b.h,.026,.04)
  book.contact(0,0,0,.682,.581)
  book.bevel(0,.009,0,.448,.018,.327,.007,'#3e5865')
  for(const side of [-1,1]) {
    book.block(side*.114,.026,0,.207,.018,.309,linen)
    book.at(side*.114,.036,0,0,-half).label(0,0,0,.193,.273,art.signs.shippingForm)
  }
  for(let i=0;i<8;i++)book.at(0,.032,(i-3.5)*.035,0,half).can(0,0,0,.016,.005,brass,1,7)
  book.rod([.084,.042,.051],[.147,.042,-.106],.012,'#304759')
  badge(s.at(.811,b.h,-.073,-.198),art)
  s.block(.767,b.h+.011,.192,.103,.021,.092,'#f9e297')
}

export function waitingBench(s:SetBuilder,b:Box) {
  const {w,h,d}=b
  s.bevel(0,h-.135,0,w-.018,.105,d,.034,walnut,'oak')
  for(const dz of [-.915,.915]){
    const leg=s.at(0,0,dz)
    leg.bevel(0,.035,0,w-.219,.07,.107,.018,'#48494b')
    for(const side of [-1,1])leg.rod([side*.241,.049,0],[side*.284,h-.154,0],.071,'#555557')
    leg.block(0,h-.17,0,w-.146,.067,.094,brass)
  }
  for(let j=0;j<3;j++){
    const seat=s.at(0,h-.055,(j-1)*d/3)
    seat.bevel(0,0,0,w,.11,d/3-.014,.05,'#b39081','fabric')
    for(const x of [-.188,.188])seat.orb(x,.053,0,.037,.011,.037,'#946c58')
  }
}

function dispenser(s:SetBuilder) {
  s.contact(0,0,0,.6,.571)
  s.bevel(0,.032,0,.374,.064,.391,.017,'#40494f')
  s.bevel(0,.281,-.068,.357,.493,.219,.022,'#a9afb1')
  s.bevel(0,.252,.042,.321,.361,.013,.006,'#58636a')
  s.bevel(0,.493,0,.371,.139,.363,.027,'#78868b')
  s.bevel(0,.503,.179,.327,.087,.011,.005,'#323e46')
  s.bevel(0,.065,.115,.338,.002,.139,.001,'#1c2a30')
  for(let i=-12;i<=12;i++)s.block(i*.013,.066,.115,.006,.002,.122,'#a9b5ba')
  for(const side of [-1,1]){
    const tap=s.at(side*.082,0,.121)
    const dye=side<0?'#ce5943':'#348aca'
    tap.bevel(0,.502,.065,.116,.056,.013,.006,dye)
    if(side>0){
      tap.orb(0,.497,.072,.018,.018,.003,'#d6f3ff','light')
      tap.fold([-.008,.502,.073],[0,.517,.073],[.008,.502,.073],'#e4f6ff')
    }else for(const x of [-.011,0,.011]){
      tap.wire([[x,.491,.073],[x+.002,.498,.073],[x-.002,.506,.073],[x,.513,.073]],.0016,'#ffeddb')
    }
    tap.can(0,.414,0,.034,.034,'#39444c',1.22,20)
    tap.can(0,.386,0,.022,.042,'#c1cacf',1.34,20)
    tap.can(0,.367,0,.023,.008,dye,1,20)
    tap.can(0,.349,0,.013,.035,'#798890',1.37,16)
    tap.can(0,.333,0,.015,.009,'#c7d2d9',1,16)
    tap.can(0,.329,0,.01,.002,'#192a32',1,16)
  }
  s.can(0,.596,0,.049,.113,'#567585')
  s.can(0,.653,0,.059,.099,'#719aaa',2.51,16)
  s.can(0,.833,0,.148,.273,'#83aabd',1,16)
  s.can(0,.97,0,.143,.026,'#719aaa',.916,16)
  for(const y of [.739,.872,.908])s.can(0,y,0,.156,.011,'#93b5c4',1,16)
}

export function bistro(m:SetBuilder,b:Box,art:Art) {
  const s=m.at(0,0,0,Math.PI)
  const {w,h,d}=b
  s.block(0,.052,0,w-.153,.104,d-.145,'#50494b')
  s.block(0,.52,0,w-.067,.86,d-.083,'#685644','oak')
  for(let j=0;j<8;j++){
    const door=s.at((j-3.5)*(w-.083)/8,.512,d*.5-.039)
    door.block(0,0,0,.576,.829,.043,j%2 ? '#a07953':'#af8259','oak')
    door.block(j%2 ? -.211:.211,.287,.039,.019,.167,.037,brass)
  }
  s.bevel(0,h-.036,0,w,.072,d,.016,linen)
  const top=s.at(0,h,0)
  dispenser(top.at(1.987,0,-.052))
  for(let i=0;i<3;i++){
    const cups=top.at(1.419+.125*i,0,.14)
    cups.can(0,.089,0,.036,.178,linen,1.296)
    for(let j=0;j<6;j++)cups.can(0,.115+j*.012,0,.047,.004,'#d3c8b4')
  }
  for(let i=0;i<4;i++){
    const x=-2.104+i*.254
    const h=.217+(i%3)*.074
    top.can(x,h*.5,-.114,.104,h,['#ae835e','#738d89','#bbc4b7','#c99d73'][i])
    top.can(x,h,-.114,.109,.036,walnut,1,14)
    top.can(x,h+.032,-.114,.021,.034,brass)
    top.block(x,h*.54,-.011,.106,.043,.013,linen)
  }
  mug(top.at(-1.611,0,.19),teal)
  stack(top.at(-1.094,0,.069),art,.036)
}

export function island(m:SetBuilder,b:Box,art:Art) {
  const s=m.at(0,0,0,half)
  worktop(s,b.d,b.w,b.h,-1)
  const top=s.at(0,b.h,0)
  plant(top.at(-1.354,0,-.123))
  mug(top.at(-1.113,0,.238),teal)
  top.at(-1.335,.012,.279,-.173,-half).print(0,0,0,.247,.319,art.map.sheet)
  const bowl=top.at(1.188,0,.137)
  bowl.contact(0,0,0,.518,.489)
  bowl.can(0,.067,0,.113,.134,teal,1.794,16)
  bowl.can(0,.138,0,.204,.017,linen,1,16)
  for(let i=0;i<7;i++)bowl.orb(Math.sin(i)*.124,.164,Math.cos(i)*.124,.097,.099,.094,
    ['#bc573b','#e7a137','#82984a'][i%3])
  bowl.orb(0,.192,0,.112,.106,.112,'#d89b43')
}

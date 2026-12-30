import type {Box} from '../game/types'
import type {SetBuilder} from './geometry'
import type {Art} from './finishes'
import {keyboard,monitor,worktop} from './furniture'
import {desktop,networkSwitch} from './warehouse'
import {directory} from './wingShell'

const charcoal='#20313b',steel='#9baab1',amber='#ffac3d'

export function fleetBoard(m:SetBuilder,b:Box,art:Art){
  const w=b.w
  m.block(0,1.528,-.134,w,2.495,.091,charcoal,'trim')
  m.label(0,1.537,-.081,w-.191,2.313,art.signs.course)
  for(const side of [-1,1]){
    m.block(side*(w/2-.038),1.527,-.082,.056,2.485,.072,amber,'trim')
    m.block(side*(w/2-.114),.423,-.075,.079,.014,.024,'#9effdf','light')
  }
  directory(m.at(0,3.259,-.058),art,'IT STAGING',2.092)
}

export function imagingCart(s:SetBuilder,b:Box,art:Art){
  const {w,h,d}=b
  s.block(0,h/2,0,w-.057,h-.031,d-.032,charcoal)
  s.block(0,h-.037,0,w,.074,d,steel)
  for(const x of [-.33,.33]){
    s.block(x,.453,.354,.621,.794,.044,'#405962')
    s.block(x,.146,.378,.499,.088,.014,steel)
    for(let j=0;j<5;j++)s.block(x,.153+j*.014,.388,.445,.007,.008,charcoal)
  }
  s.label(0,.555,.383,.717,.18,art.signs.IMAGING)
  keyboard(s.at(0,h,.093),art)
  for(const x of [-.549,.549])desktop(s.at(x,h,-.088),art)
}

export function stagingBench(s:SetBuilder,b:Box,art:Art){
  const {w,h,d}=b
  s.block(0,h-.033,0,w,.066,d,steel)
  s.block(0,.526,-d*.343,w-.178,.288,.033,charcoal)
  s.block(0,h-.074,.1,w-.023,.046,d-.2,amber)
  for(const side of [-1,1]){
    const leg=s.at(side*(w/2-.071),0,0)
    leg.block(0,.039,0,.099,.07,d-.075,charcoal)
    leg.block(0,h/2,0,.079,h-.057,.24,charcoal)
    desktop(s.at(side*(w/2-.14),h,0),art)
    const top=s.at(side*.58,h,0)
    monitor(top.at(0,0,-.155),art,3)
    top.label(0,.317,-.128,.594,.331,art.signs.course)
    keyboard(top.at(0,0,.153),art)
    top.wire([[.21,.02,.14],[.227,.012,-.14],[.214,.034,-.31],[.039,.21,-.198]],.007,'#1d2b35')
  }
}

export function networkBench(m:SetBuilder,b:Box,art:Art){
  const front=m.at(0,0,0,Math.PI)
  worktop(front,b.w,b.d,b.h,1,2)
  const top=front.at(0,b.h,0)
  for(const dx of [-.338,.338]){
    const display=top.at(dx,0,-.222,-dx*.162)
    monitor(display,art,3)
    display.label(0,.317,.026,.594,.331,dx<0?art.signs.console:art.signs.course)
  }
  keyboard(top.at(.238,0,.173),art)
  for(const [i,x] of [-1.202,-.466,1.113].entries()){
    const bench=top.at(x,.045,i===1?.183:.103)
    networkSwitch(bench,art)
    if(i!==1)networkSwitch(bench.at(0,.089,0),art)
    for(let j=0;j<3;j++){
      const xx=x+.026+j*.073
      top.wire([[xx,.043,i===1?.385:.305],[xx,.044,.498],[xx-.191,.02,.463],
        [x-.283,.014,.346],[x-.323,.028,-.189]],.007,['#328ed2',amber,'#5dc8ae'][j])
    }
  }
  const live=top.at(1.113,.178,.103)
  live.block(0,.083,0,.405,.161,.137,charcoal)
  live.label(0,.081,.072,.354,.093,art.signs.ONLINE)
  front.block(0,.694,.401,b.w-.091,.34,.046,charcoal)
  front.label(0,.698,.426,.892,.223,art.signs['NETWORK TEST'])
}

export function stockRoom(m:SetBuilder,b:Box,art:Art){
  const {w,h,d}=b
  m.block(0,h/2,-d*.431,w,h,.096,charcoal)
  for(let j=0;j<4;j++){
    const shelf=m.at(0,.076+j*.505,0)
    shelf.block(0,0,0,w,.055,d,'#516473')
    shelf.block(0,0,d/2,w,.038,.012,amber)
    if(j===3)break
    for(let k=0;k<6;k++){
      const bin=shelf.at((k-2.5)*w/6,.031,0)
      if(j===1&&k%2===0){
        for(let p=0;p<3;p++)desktop(bin.at((p-1)*.24,0,0),art)
      }else{
        bin.block(0,.196,0,.811,.392,d-.124,'#b28356')
        bin.label(0,.217,d/2-.059,.431,.268,art.signs[(k+j)%2?'DESKTOP PC':'SWITCH  48'])
      }
    }
  }
  for(let i=0;i<=6;i++)m.block((i-3)*(w-.052)/6,h/2,0,.052,h,d,charcoal)
}

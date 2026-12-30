import type { Box } from '../game/types'
import type { SetBuilder } from './geometry'
import type { Art } from './finishes'
import { keyboard, monitor, mug, stack, vaultMat, worktop } from './furniture'
import { directory } from './wingShell'

const half=Math.PI/2
const charcoal='#33343a',steel='#a9a8a3', walnut='#936746',brass='#ad9065'

export function projection(m:SetBuilder,b:Box,art:Art) {
  const h=2.419, w=b.w
  m.block(0,1.528,-.103,w-.079,h,.036,charcoal,'trim')
  m.label(0,1.537,-.081,w-.191,h-.106,art.signs.course)
  m.at(0,2.732,-.103,0,0,half).can(0,0,0,.079,w,'#e4ded4',1,12,'trim')
  m.block(0,.342,-.081,w-.046,.053,.056,'#7a7b7f','trim')
  for(const side of [-1,1]){
    m.block(side*(w*.5-.058),2.718,-.1,.123,.188,.167,'#8a8884','trim')
    m.block(side*(w*.5-.127),.341,-.142,.079,.041,.151,steel,'trim')
  }
  const pull=m.at(0,.316,-.079)
  pull.wire([[0,0,0],[0,-.117,0],[-.029,-.153,0],[0,-.181,0],[.029,-.154,0],[0,-.12,0]],.005,charcoal,11)
  directory(m.at(0,3.259,-.058),art,'TRAINING ROOM',2.092)
  const speaker=m.at(w*.5+.707,1.978,-.015)
  speaker.bevel(0,0,0,.41,.68,.151,.025,'#333438','trim')
  for(const y of [-.123,.155]){
    const ring=speaker.at(0,y,.077,0,half)
    ring.can(0,0,0,.124,.017,'#636367',1,16,'trim')
    ring.can(0,.019,0,.106,.027,'#26262b',.693,16,'trim')
  }
}

export function lectern(s:SetBuilder,b:Box,art:Art) {
  const {w,h,d}=b
  s.bevel(0,.068,0,w-.139,.112,d-.097,.027,charcoal)
  s.block(0,.491,0,w-.207,.811,d-.139,walnut,'oak')
  s.block(0,h-.067,0,w-.047,.08,d-.035,'#6d4f3e','oak')
  s.bevel(0,h-.029,0,w,.058,d,.014,'#d3b799','oak')
  s.block(0,.475,.321,w-.276,.656,.066,'#3f605e')
  s.label(0,.584,.357,.749,.189,art.signs.PROJECTOR)
  for(let j=0;j<6;j++)s.block(0,.216+j*.033,.355,.654,.012,.013,'#263c3f')
  for(const x of [-.538,.538]){
    s.block(x,.479,.36,.013,.637,.011,brass)
    s.block(x*.474,.54,-.323,.501,.599,.042,'#b2845d','oak')
  }
  const top=s.at(0,h,0)
  const keys=top.at(.465,0,.067,.123)
  keys.bevel(0,.02,0,.23,.04,.143,.011,charcoal)
  for(let i=0;i<5;i++)keys.block((i-2)*.04,.043,.009,.031,.009,.031,i===0?'#84c28d':steel,'light')
  const mic=top.at(-.554,0,-.21)
  mic.can(0,.018,0,.063,.036,charcoal,.774,12)
  mic.wire([[0,.028,0],[0,.199,0],[.026,.282,.034],[.116,.3,.085]],.008,charcoal,9)
  mic.at(.119,.30,.081,1.07).orb(0,0,.011,.043,.041,.094,charcoal)
  top.at(-.365,.003,.121,.182,-half).label(0,0,0,.271,.154,art.signs.course)
}

function notebook(m:SetBuilder,art:Art,open:boolean) {
  m.contact(0,0,0,.49,.366)
  m.block(0,.004,0,.279,.008,.199,'#704d45')
  m.block(0,.013,0,.271,.012,.194,'#e5ded1')
  if(open){
    m.at(0,.021,0,0,-half).label(0,0,0,.267,.158,art.signs.course)
  }else{
    m.block(0,.019,0,.28,.004,.199,'#295256')
    m.block(.032,.023,-.042,.143,.003,.036,'#dbd9cc')
  }
  for(let j=0;j<7;j++)m.at(-.134,.018,(j-3)*.025,0,half).can(0,0,0,.009,.009,steel,1,6)
}

export function seminarDesk(s:SetBuilder,b:Box,art:Art) {
  const {w,h,d}=b, inAisle=b.label==='trainingDesk'
  s.bevel(0,h-.027,0,w,.054,d,.012,'#dfbd94','oak')
  s.block(0,h-.061,0,w-.027,.016,d-.024,walnut,'oak')
  s.block(0,.526,-d*.343,w-.358,.288,.033,'#5e6f74')
  s.block(0,.393,-d*.343,w-.367,.026,.055,'#505b60')
  for(const side of [-1,1]) {
    const leg=s.at(side*(w/2-.161),0,0)
    leg.bevel(0,.039,0,.084,.063,d-.095,.019,charcoal)
    leg.block(0,h-.086,0,.094,.061,d-.086,steel)
    leg.rod([0,.035,-.108],[0,h-.086,-.153],.073,'#72777b')
    leg.rod([0,.037,.143],[0,h-.094,.064],.067,'#85888a')
    leg.block(0,h-.128,0,.09,.062,.291,charcoal)
  }
  const top=s.at(0,h,0)
  if(inAisle){
    vaultMat(top,d)
    stack(top.at(-1.048,0,.077,.11),art,.046)
    notebook(top.at(1.032,0,-.171,.167),art,false)
  } else {
    const first=b.z<28, left=b.x<16
    const occupied=first===left
    for(const x of [-.58,.58]){
      const seated=occupied && (x<0)===left
      const pad=top.at(x,0,.173,seated?.008:-x*.16)
      notebook(pad,art,seated||x<0)
      if(!seated)pad.at(.179,.008,.014,0,half).can(0,0,0,.007,.144,charcoal,1,6)
    }
    if(left)mug(top.at(-1.109,0,.133),first?'#e5dec9':'#5e7b82')
    if(!left || first){
      const drink=top.at(.92,0,-.099)
      drink.contact(0,0,0,.153,.152)
      drink.can(0,.077,0,.041,.154,'#95bbc9',1,10)
      drink.can(0,.169,0,.041,.043,'#b3cdd4',.56)
      drink.can(0,.196,0,.022,.023,'#40586c')
      drink.can(0,.073,0,.042,.049,'#e5e3d6')
    }
  }
}

function mixer(s:SetBuilder) {
  s.contact(0,0,0,.683,.588)
  s.bevel(0,.034,0,.476,.069,.339,.019,'#37373b')
  for(let i=0;i<8;i++){
    const channel=s.at((i-3.5)*.052,.07,0)
    channel.block(0,.001,.021,.009,.004,.164,'#17191d')
    channel.block(0,.011,.019+Math.cos(i*12.44)*.062,.038,.021,.026,'#d9d8d1')
    channel.can(0,.012,-.112,.017,.023,i%3?steel:'#b7634f',1,8)
    channel.block(0,.005,.127,.024,.006,.015,i%3?'#7fd092':'#f5be74','light')
  }
}

export function studio(m:SetBuilder,b:Box,art:Art) {
  const front=m.at(0,0,0,Math.PI)
  worktop(front,b.w,b.d,b.h,1,2)
  const top=front.at(0,b.h,0)
  for(const dx of [-.338,.338]){
    const display=top.at(dx,0,-.222,-dx*.162)
    monitor(display,art,3)
    display.label(0,.317,.026,.594,.331,dx<0?art.signs.console:art.signs.course)
  }
  keyboard(top.at(.238,0,.173),art)
  mixer(top.at(-.366,0,.171))
  const live=top.at(.916,0,-.194,-.133)
  live.block(0,.083,0,.405,.161,.137,charcoal)
  live.label(0,.081,.072,.354,.093,art.signs['ON AIR'])
  const camera=top.at(-1.258,0,-.016,.154)
  camera.bevel(0,.024,0,.244,.048,.226,.018,charcoal)
  camera.can(0,.064,0,.089,.049,steel)
  camera.bevel(0,.176,0,.232,.194,.193,.043,'#27272a')
  const lens=camera.at(0,.18,.133,0,half)
  lens.can(0,0,0,.074,.134,'#14171b',1,15)
  lens.can(0,.071,0,.059,.014,'#566f81',1,15)
  lens.can(0,.081,0,.042,.012,'#213849',1,15)
  camera.block(.081,.231,.096,.018,.018,.01,'#f7735e','light')
  top.wire([[-1.212,.028,-.108],[-1.132,.014,-.26],[-.937,.009,-.331],[-.549,.011,-.303]],.009,charcoal,8)
  mug(top.at(.974,0,.196),'#526572')
}

export function flightCase(s:SetBuilder,b:Box,art:Art) {
  const {w,h,d}=b
  s.bevel(0,.491,0,w-.044,h-.124,d-.036,.019,'#36393e')
  for(const x of [-1,1]){
    for(const z of [-1,1]){
      s.block(x*(w/2-.023),.49,z*(d/2-.023),.046,h-.131,.046,steel)
      s.at(x*.554,.073,z*.258,0,half).can(0,0,0,.074,.067,charcoal,1,10)
    }
  }
  for(const y of [.122,.663,.861])s.block(0,y,0,w,.044,d,steel)
  for(const side of [-1,1]){
    const face=s.at(0,0,side*(d/2-.016),side>0?0:Math.PI)
    for(const x of [-.431,.431]){
      face.block(x,.655,.015,.074,.153,.027,'#80858b')
      face.block(x,.648,.03,.05,.057,.011,'#b9b7b0')
    }
    face.label(0,.382,.007,.501,.123,art.signs['STUDIO  02'])
  }
}

export function archive(s:SetBuilder,b:Box,art:Art) {
  const {w,h,d}=b
  s.block(0,h/2,-d*.443,w,h,.061,'#694f41','oak')
  s.block(0,.069,0,w-.121,.138,d-.12,charcoal)
  for(let j=0;j<4;j++) s.block(0,.126+j*.497,0,w,.043,d,'#b1845f','oak')
  for(let j=0;j<=6;j++)s.block((j-3)*(w-.05)/6,.866,0,.041,h-.097,d-.014,walnut,'oak')
  const tones=['#727e83','#3d5157','#954938','#c0a67c','#778997']
  for(let j=0;j<6;j++)for(let i=0;i<3;i++){
    const shelf=s.at((j-2.5)*(w-.05)/6,.148+i*.497,.035)
    if((i+j*2)%4===0) {
      shelf.bevel(0,.174,0,.906,.347,.523,.025,'#48484a')
      shelf.block(0,.182,.268,.264,.07,.042,charcoal)
      shelf.label(.271,.274,.264,.156,.038,art.signs['STAFF ONLY'])
    }else if((i+j*2)%4===1){
      for(const x of [-.218,.218]) {
        shelf.block(x,.171,0,.409,.342,.468,'#d0c6b2')
        shelf.block(x,.332,0,.424,.074,.487,'#59666f')
        shelf.block(x,.179,.241,.151,.029,.016,'#524943')
      }
    } else {
      for(let k=0;k<7;k++){
        const binder=shelf.at((k-3)*.118,0,.058)
        binder.block(0,.186,0,.107,.372,.352,tones[(i+j*2+(k%2))%5])
        binder.block(0,.263,.177,.069,.15,.005,'#e1dcd2')
        binder.block(0,.102,.177,.023,.025,.004,charcoal)
      }
    }
  }
}

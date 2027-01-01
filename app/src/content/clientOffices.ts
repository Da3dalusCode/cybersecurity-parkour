import {CanvasTexture,Group,MeshBasicMaterial,SRGBColorSpace} from 'three'
import type {Box} from '../game/types'
import type {Art} from './finishes'
import {fixture,keyboard,monitor,mug,pencils,phone,plant,stack,taskChair,vaultMat} from './furniture'
import {SetBuilder} from './geometry'
import {BANKS,BOARD_CHAIRS,FURNITURE_YAW,TEAM_BOXES} from './teamLayout'
import {SUITE_X as west} from './privateLayout'

const pi=Math.PI,half=pi/2
const navy='#173650',teal='#247e7e',ivory='#f6f1e6',amber='#f6b34b'
const steel='#495361',ink='#272d36',maple='#e1bd93',oak='#a67250',walnut='#7e4f40'

function slideBadge(){
  const sheet=document.createElement('canvas')
  sheet.width=512;sheet.height=96
  const c=sheet.getContext('2d')!
  c.fillStyle=navy;c.fillRect(0,0,512,96)
  c.textAlign='center';c.font='900 74px Arial, sans-serif'
  c.fillStyle=ivory;c.fillText('SLIDE',256,75)
  c.strokeStyle=amber;c.lineWidth=14;c.lineJoin='round'
  for(const x of [72,440]){
    c.beginPath();c.moveTo(x-30,33);c.lineTo(x,65);c.lineTo(x+30,33);c.stroke()
  }
  const map=new CanvasTexture(sheet)
  map.colorSpace=SRGBColorSpace;map.anisotropy=4
  return new MeshBasicMaterial({map})
}

// Empty places and occupied seats use the same sitting height. The spare
// chairs use a simpler upholstered shell to keep the long window view cheap.
function chair(m:SetBuilder,id?:number){
  if(id!==undefined){taskChair(m,id);return}
  m.contact(0,0,0,.94,.94)
  for(let i=0;i<5;i++){
    const leg=m.at(0,0,0,2*pi*i/5)
    leg.rod([0,.14,0],[.296,.083,0],.042,steel)
    leg.at(.296,.041,0,0,half).can(0,0,0,.043,.048,ink,1,7)
  }
  m.can(0,.231,0,.047,.307,steel,.77)
  m.block(0,.401,0,.32,.072,.286,ink)
  m.bevel(0,.466,0,.5,.092,.486,.045,'#49596a','fabric')
  const rest=m.at(0,.832,-.267,0,-.157)
  rest.bevel(0,0,0,.441,.532,.084,.042,'#485667','fabric')
  rest.block(0,-.146,-.044,.073,.521,.041,steel)
  for(const s of [-1,1]){
    m.block(s*.258,.539,0,.031,.189,.052,steel)
    m.block(s*.258,.637,0,.055,.034,.233,ink)
  }
}

function computer(top:SetBuilder,art:Art,id:number,occupied:boolean){
  // Keep every screen on the neutral mail and scheduling views.
  if(occupied){
    monitor(top.at(0,0,-.198),art,id%2)
    keyboard(top.at(0,0,.217),art)
  }else{
    top.block(0,.013,-.181,.272,.026,.155,steel)
    top.block(0,.164,-.219,.058,.298,.058,ink)
    top.block(0,.302,-.18,.616,.347,.045,ink)
    top.print(0,.303,-.155,.587,.316,art.map['screen'+id%2])
    top.block(0,.012,.201,.428,.024,.156,ink)
    top.at(0,.026,.201,0,-half).print(0,0,0,.42,.146,art.map.keyboard)
    top.orb(.3,.024,.2,.082,.047,.116,steel)
  }
  if(id===2||id===11)phone(top.at(-.611,0,.041,.318))
  else if(id%3===0)stack(top.at(-.654,0,-.125,-.12),art,.047)
  else top.at(-.601,.003,.042,0,-half,.122).print(0,0,0,.219,.285,art.map.sheet)
  if(occupied){
    mug(top.at(.558,0,.159,.21),[teal,ivory,'#ad5444'][id%3])
    if(id%4===0)plant(top.at(.696,0,-.156))
    else pencils(top.at(.694,0,-.198))
  }
  for(let j=0;j<id%4;j++){
    top.block(.36+j*.091,.003,-.069,.082,.006,.08,[amber,'#ed917d','#a4d0c5'][j])
  }
}

function workstation(m:SetBuilder,art:Art,b:typeof BANKS[number],color:string){
  const pairs=b.staff.length/2,length=pairs*1.89
  const row=m.at(b.start+length/2,0,0)
  row.contact(0,0,0,length+.6,2.24)
  // The end frames carry two rows of shared desks. Leave the leg space
  // open so the sitting pose and hands line up with the keyboards.
  for(let i=0;i<=pairs;i++){
    const frame=row.at(i*1.89-length/2+(i===0?.063:i===pairs?-.063:0),0,0)
    frame.block(0,.389,0,.064,.644,1.384,steel)
    frame.block(0,.041,0,.119,.08,1.51,ink)
    frame.block(0,.693,0,.132,.048,1.55,steel)
    frame.block(0,.485,0,.068,.417,1.137,color,'fabric')
  }
  row.block(0,.646,0,length-.174,.097,.188,steel)
  for(let j=0;j<pairs;j++){
    const pair=row.at((j+.5)*1.89-length/2,0,0)
    pair.block(0,.727,0,1.875,.024,1.586,oak,'oak')
    pair.bevel(0,.746,0,1.887,.038,1.6,.009,maple,'oak')
    pair.block(0,1.005,0,1.865,.48,.048,color,'fabric')
    pair.block(0,1.257,0,1.887,.024,.062,steel)
    for(const side of [-1,1]){
      const id=b.staff[2*j+(side>0?1:0)]
      const station=pair.at(0,0,0,side===1?0:pi)
      chair(station.at(0,0,1.175,id!==undefined?pi:pi+.107*side),id)
      computer(station.at(0,.765,.4),art,id??j+3,id!==undefined)
      const pin=station.at(-.605,1.072,.03,0,0,.072*side)
      pin.print(0,0,0,.309,.172,id&&id%2?art.map.postcard:art.map.calendar)
      pin.ball(.073,.077,.004,.015,.016,.013,'#c84d28')
    }
  }
}

// The vault is the short extension at the open end of the bank, not a
// free-standing hurdle. The striped centre stays free of tall objects.
function deskEnd(m:SetBuilder,art:Art,w:number,counter:boolean){
  m.contact(0,0,0,w+.55,1.55)
  if(counter){
    const count=Math.round(w/.698),unit=(w-.06)/count
    m.block(0,.059,0,w-.17,.118,.87,ink)
    m.block(0,.41,0,w-.06,.628,.931,oak,'oak')
    for(const dir of [0,pi]){
      const face=m.at(0,0,0,dir)
      for(let j=0;j<count;j++){
        const x=(j+.5-count/2)*unit
        for(const y of [.271,.57]){
          face.block(x,y,.469,unit-.012,.289,.024,maple,'oak')
          face.block(x,y+.049,.491,.224,.034,.024,steel)
          face.block(x,y+.048,.506,.191,.019,.011,'#bbc2c2')
        }
      }
    }
    for(const side of [-1,1]){
      const basket=m.at(side*(w/2-.509),.78,0,side*.127)
      for(const j of [0,1]){
        basket.block(0,j*.108+.013,0,.352,.018,.416,steel)
        for(const dx of [-.168,.168])basket.block(dx,j*.108+.055,0,.016,.087,.416,steel)
        stack(basket.at(0,j*.108+.022,.025),art,j===0?.053:.023)
      }
    }
  }else{
    for(const side of [-1,1]){
      const leg=m.at(side*(w/2-.165),0,0)
      leg.block(0,.375,0,.079,.7,.744,steel)
      leg.block(0,.034,0,.113,.068,.858,ink)
      leg.block(0,.704,0,.163,.05,.914,steel)
    }
    m.block(0,.59,0,w-.34,.224,.069,teal,'fabric')
    stack(m.at(w/2-.266,.78,-.189,.129),art,.051)
    m.at(-w/2+.288,.784,.16,0,-half,-.13).print(0,0,0,.22,.287,art.map.sheet)
  }
  m.block(0,.723,0,w-.026,.02,.963,walnut,'oak')
  m.bevel(0,.754,0,w,.052,1,.013,maple,'oak')
  vaultMat(m.at(0,.78,0),1)
}

function standingDesk(m:SetBuilder,art:Art){
  m.contact(0,0,0,3.89,1.33)
  for(const side of [-1,1]){
    const leg=m.at(side*1.47,0,0)
    leg.bevel(0,.046,0,.115,.066,.78,.018,ink)
    leg.block(0,.332,0,.104,.519,.126,steel)
    leg.block(0,.798,0,.082,.512,.102,'#bdc3c8')
    leg.block(0,1.04,0,.105,.05,.709,ink)
    for(const z of [-.316,.316])leg.can(0,.011,z,.034,.022,ink)
    const front=m.at(0,1.191,.45*side,side<0?pi:0)
    front.block(0,0,0,1.377,.25,.035,navy)
    front.label(0,0,.024,1.32,.241,[0,0,1,1])
    for(const x of [-1.17,1.17])front.block(x,-.047,.006,.476,.019,.021,'#81deee','light')
  }
  m.block(0,1.093,0,3.247,.056,.857,steel)
  m.bevel(0,1.149,0,3.28,.056,.9,.015,maple,'oak')
  const top=m.at(0,1.177,0)
  monitor(top.at(-1.12,0,-.165,.1),art,1)
  keyboard(top.at(-1.129,0,.188),art)
  stack(top.at(1.06,0,.125,-.165),art)
  mug(top.at(1.385,0,-.167),ivory)
}

function teamTable(m:SetBuilder,art:Art,b:Box){
  const {w,d}=b,board=b.label==='boardTable',training=b.label==='trainingTable'
  m.contact(0,0,0,w+.71,d+.76)
  for(const side of [-1,1]){
    const leg=m.at(side*w*.296,0,0)
    leg.bevel(0,.064,0,.539,.089,d*.713,.034,steel)
    leg.bevel(0,.398,0,.301,.6,d*.619,.038,walnut,'oak')
    for(const z of [-.21,0,.21])leg.block(0,.405,z*d,.312,.49,.013,oak,'oak')
  }
  m.bevel(0,.684,0,w-.045,.075,d-.046,.029,board?walnut:oak,'oak')
  m.block(0,.723,0,w-.064,.012,d-.062,board?'#cf9e57':steel)
  m.bevel(0,.754,0,w,.052,d,.024,board?'#b87e59':training?'#c3936d':maple,'oak')
  const top=m.at(0,.78,0)
  // The speaker boxes sit flush in the central cable trough. The board
  // members' pads and mugs are only on the two outside edges.
  if(board){
    top.block(0,.002,0,6.61,.004,.174,'#8b5c44','oak')
    for(const x of [-1.62,1.62]){
      top.bevel(x,.011,0,.429,.018,.142,.008,ink)
      for(let i=-6;i<=6;i++)top.block(x+i*.023,.021,0,.005,.003,.093,steel)
      top.block(x+.18,.023,0,.017,.005,.052,'#8fe5b5','light')
    }
  }
  const places=board?[-2.8,-.95,.95,2.8]:[-.927,.927]
  for(const [i,x] of places.entries())for(const side of [-1,1]){
    const setting=top.at(x,0,side*(d*.5-(board?.09:.316)),side===1?0:pi)
    if(board)setting.bevel(0,-.023,.21,.824,.042,.249,.011,walnut,'oak')
    setting.block(0,.004,0,.74,.008,.519,board?'#234849':training?'#45677a':'#58737a','fabric')
    setting.block(0,.009,.216,.697,.002,.009,'#d3ba89')
    setting.at(0,.011,-.009,0,-half,.033*side).print(0,0,0,.29,.375,art.map.sheet)
    const pen=setting.at(.212,.017,0,0,half,.021*side)
    pen.can(0,0,0,.008,.162,navy,1,7)
    pen.can(0,.066,0,.009,.014,amber,1,7)
    if((i%2===0)===(side===1))mug(setting.at(-.288,.01,-.111),ivory)
    if(training){
      const laptop=setting.at(0,.012,-.108,0,.013)
      laptop.bevel(0,.014,0,.375,.027,.211,.009,'#8492a0')
      laptop.block(0,.028,0,.078,.003,.054,'#aebbc1')
    }
  }
}

function cabinets(m:SetBuilder,art:Art,b:Box){
  const {w,h}=b
  fixture(m,{...b,x:0,z:0},art)
  const top=m.at(0,h,0)
  for(let i=0;i<6;i++){
    const binder=top.at(i*.082-w/2+.216,0,.087)
    binder.block(0,.159,0,.078,.318,.269,[navy,teal,walnut][i%3])
    binder.block(0,.209,.137,.064,.126,.009,ivory)
    binder.at(0,.073,.14,0,half).can(0,0,0,.018,.008,ink,1,8)
  }
  if(b.z>55)plant(top.at(w/2-.31,0,.012))
  else stack(top.at(w/2-.39,0,.036,.105),art,.072)
}

export function furnishClientOffices(room:Group,art:Art){
  const s=new SetBuilder()
  const materials={...art.materials,signage:slideBadge()}
  // Batch heavy geometry by work area. Share the small props' printed
  // faces, indicators and soft contact shadows across all batches.
  const names=['Print','Support','Training','Sales','Window desks','Boardroom','Crossing']
  const batches=names.map(()=>s.part({shareDetails:true}))
  function at(x:number,z:number,yaw=0){
    const index=x<west+43?(z<47?1:0):x>west+71?4:z<24?2:x<west+51?6:z<49?3:5
    return batches[index].at(x,0,z,yaw)
  }
  for(const b of BANKS){
    const color=b.x<west+43?'#437475':b.z<24?'#416987':b.x>west+71?'#7a7756':'#805866'
    workstation(at(b.x,b.z,b.yaw),art,b,color)
  }
  for(const b of TEAM_BOXES){
    const {label,x,z,w,d}=b
    const m=at(x,z,FURNITURE_YAW.get(b))
    switch(label){
      case 'teamVault':case 'teamCounter':
        deskEnd(m,art,Math.max(w,d),label==='teamCounter')
        break
      case 'teamStanding':standingDesk(m,art);break
      case 'boardTable':case 'projectTable':case 'trainingTable':
        teamTable(m,art,b);break
      case 'printer':case 'planter':
        fixture(m,{...b,x:0,z:0},art);break
      case 'supply':cabinets(m,art,b);break
    }
  }
  for(const {x,z,facing,id} of BOARD_CHAIRS)chair(at(x,z,facing),id)
  const display=s.at(west+62,2.593,49.24)
  display.bevel(0,0,0,3.86,2.18,.103,.032,ink)
  display.print(0,0,.058,3.71,2.087,art.map.meeting)
  display.block(1.75,-1.066,.054,.046,.01,.011,'#7debb9','light')
  room.add(s.finish('Office details',materials))
  batches.forEach((batch,i)=>room.add(batch.finish(names[i]+' furniture',materials)))
}

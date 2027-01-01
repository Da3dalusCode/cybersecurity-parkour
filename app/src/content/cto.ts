import type { Group, Vector3 } from 'three'
import type { Art } from './finishes'
import { SetBuilder } from './geometry'
import { keyboard, mug, pencils, phone, plant, stack } from './furniture'
import { BOXES } from './layout'
import { sign } from './architecture'

const half=Math.PI/2
const frame='#363d40', brass='#c6a06e', steel='#878984', walnut='#976142'
const entrance=-4.1, center=12.5

function liftingColumn(s:SetBuilder) {
  s.contact(0,0,0,.957,.262)
  s.bevel(0,.052,0,.812,.059,.116,.019,frame)
  for(const side of [-1,1]){
    s.can(side*.347,.013,0,.034,.026,'#232427')
    s.rod([side*.157,.078,0],[side*.035,.207,0],.043,'#333e46')
    s.block(side*.353,.052,.059,.044,.022,.004,'#6d7779')
  }
  s.bevel(0,.316,0,.137,.504,.117,.009,frame)
  s.bevel(0,.722,0,.112,.383,.099,.007,'#59646a')
  s.block(0,.949,0,.091,.216,.081,steel)
  for(const y of [.56,.91])s.block(0,y,0,.142,.021,.124,'#1d2426')
  s.bevel(0,1.059,0,.749,.057,.139,.011,frame)
  s.block(0,1.011,0,.224,.061,.154,frame)
  s.block(.12,1.01,0,.024,.054,.137,steel)
}

function surface(s:SetBuilder,w:number,d:number) {
  s.bevel(0,1.14,0,w,.056,d,.014,'#cf9864','oak')
  s.block(0,1.11,0,w-.022,.007,d-.022,'#8a5b3e','oak')
  s.block(0,1.103,0,w-.04,.007,d-.04,brass)
  s.bevel(0,1.091,0,w-.086,.026,d-.086,.007,frame)
}

function screen(s:SetBuilder,art:Art,side:number) {
  const content=side===0?'screen2':side===1?'meeting':'calendar'
  s.bevel(0,0,0,.644,.375,.036,.012,'#232731')
  s.print(0,.004,.020,.622,.352,art.map[content])
  s.block(.283,-.179,.019,.028,.006,.003,'#a4f3db','light')
  s.bevel(0,0,-.033,.217,.196,.049,.023,'#393e43')
  for(let i=0;i<5;i++)s.block(0,.024+i*.011,-.058,.131,.004,.003,'#171921')
  if(side===0) {
    s.bevel(0,.199,0,.131,.044,.044,.012,frame)
    s.at(0,.198,.021,0,half).can(0,0,0,.014,.016,'#14191e',1,10)
    s.block(.038,.202,.026,.009,.004,.004,'#e9ffdc','light')
  }else{
    const memo=s.at(.241*side,-.171,.025,0,-.145,side*.056)
    memo.block(0,0,0,.084,.082,.003,side>0?'#ffda75':'#efad76')
    for(let i=0;i<3;i++)memo.block(0,.023-i*.013,.003,.059-.011*i,.005,.003,'#805846')
  }
}

function monitorTree(s:SetBuilder,art:Art) {
  s.block(0,.011,-.347,.179,.022,.161,'#3c4240')
  s.can(0,.239,-.343,.027,.478,frame,1,14)
  s.can(0,.477,-.343,.032,.022,steel,1,14)
  s.can(0,.299,-.343,.047,.127,'#262c31',1,14)
  s.rod([0,.317,-.344],[0,.372,-.179],.06,frame)
  s.block(0,.368,-.18,.11,.128,.046,frame)
  screen(s.at(0,.373,-.114),art,0)
  for(const side of [-1,1]){
    s.rod([0,.273,-.349],[side*.381,.264,-.313],.059,'#404d54')
    s.can(side*.381,.273,-.313,.045,.121,'#292d35',1,10)
    s.rod([side*.381,.305,-.313],[side*.641,.38,-.102],.054,'#424a4f')
    s.block(side*.641,.381,-.102,.106,.114,.075,'#232932')
    s.wire([[side*.634,.291,-.081],[side*.579,.276,-.097],[side*.366,.184,-.313],
      [side*.056,.172,-.361],[side*.038,.053,-.335],[side*.139,.012,-.366]],.006,frame,13)
    screen(s.at(.639*side,.373,-.037,-side*.226),art,side)
  }
  s.can(.139,.002,-.366,.038,.009,frame)
}

function lapDock(s:SetBuilder,art:Art) {
  s.contact(0,0,0,.579,.406)
  s.bevel(0,.011,0,.383,.022,.252,.009,'#b1b6b9')
  s.at(0,.023,-.032,0,-half).print(0,0,0,.334,.138,art.map.keyboard)
  s.block(0,.023,.082,.113,.003,.067,'#979fa4')
  const lid=s.at(0,.017,-.119,0,-.323)
  lid.bevel(0,.119,0,.379,.241,.014,.006,frame)
  lid.print(0,.12,.009,.355,.211,art.map.screen3)
  lid.block(0,.121,-.009,.049,.037,.004,'#c4c8c8')
  s.wire([[-.189,.013,-.064],[-.27,.014,-.104],[-.22,.016,-.179],[0,.014,-.212]],.005,frame)
}

function keyboardStation(s:SetBuilder,art:Art) {
  monitorTree(s,art)
  s.bevel(.035,.003,.214,.96,.006,.367,.003,'#314948','fabric')
  keyboard(s.at(-.033,.006,.234),art)
  const controller=s.at(.713,-.064,.457,0,-.189)
  controller.bevel(0,0,0,.193,.046,.034,.009,frame)
  controller.block(-.046,0,.018,.063,.024,.003,'#7aaeb6','light')
  for(let i=0;i<4;i++)controller.block(.009+i*.022,0,.019,.016,.018,.005,'#939da0')
  phone(s.at(1.29,0,.156,.312))
  plant(s.at(1.581,0,-.193))
  pencils(s.at(1.64,0,.217))
  // Andrew's water bottle is dynamic during the water break.
  s.block(.989,.008,.182,.115,.016,.11,'#f6dc84')
  s.block(.993,.013,.136,.132,.009,.012,'#2b475e')
  s.block(-.616,.007,.22,.085,.014,.167,'#273136')
  s.block(-.616,.015,.22,.072,.003,.148,'#427384')
}

function cornerDesk(s:SetBuilder,art:Art) {
  const desk=s.at(-7.76,0,12.54)
  surface(desk,.92,3.74)
  surface(s.at(-6.32,0,13.95),1.96,.92)
  for(const b of BOXES){
    if(b.label==='ctoLeg'||b.label==='ctoEnd')liftingColumn(s.at(b.x,0,b.z,b.label==='ctoEnd'?half:0))
  }
  desk.block(-.077,1.034,0,.114,.091,3.42,frame)
  s.block(-6.636,1.039,13.984,2.248,.083,.115,frame)
  desk.wire([[-.197,1.051,.22],[-.242,.985,.489],[-.152,1.039,1.026],
    [-.204,.993,1.613],[-.132,.732,1.633],[-.14,.263,1.582],[-.229,.056,1.629],
    [-.621,.011,1.632],[-1.187,.043,1.648]],.014,'#283137',20,6)
  keyboardStation(desk.at(0,1.168,-.04,half),art)
  const wing=s.at(-6.32,1.168,13.95,Math.PI)
  lapDock(wing.at(.383,0,.083,.237),art)
  stack(wing.at(-.086,0,.198,.103),art,.081)
  mug(wing.at(.731,0,.24),'#e7d8bb')
  const plaque=s.at(-5.48,1.168,13.825,half+.124)
  plaque.bevel(0,.017,0,.584,.034,.138,.009,walnut,'oak')
  plaque.block(0,.111,0,.547,.181,.022,brass)
  plaque.print(0,.111,.013,.529,.163,art.map.nameplate)
  const lamp=wing.at(-.417,0,-.186)
  lamp.can(0,.009,0,.114,.018,frame,1,16)
  lamp.rod([0,.016,0],[-.061,.382,0],.024,frame)
  lamp.rod([-.061,.382,0],[.153,.491,.133],.019,brass)
  lamp.can(-.062,.381,0,.029,.034,brass)
  const head=lamp.at(.158,.477,.142,0,-.18,.252)
  head.can(0,0,0,.084,.088,frame,.615,16)
  head.can(0,-.042,0,.083,.009,brass,1,16)
  head.can(0,-.047,0,.076,.006,'#fff1bb',1,16,'light')
  plant(desk.at(-.056,1.168,1.487))

  // Rubber standing mat inset with a woven surface and a bevel at its edge.
  const mat=s.at(-6.704,0,12.421)
  mat.bevel(0,.004,0,1.008,.008,1.521,.004,'#313736','trim')
  mat.bevel(0,.008,0,.961,.006,1.476,.003,'#455456','fabric')
  for(const side of [-1,1])mat.block(0,.011,.705*side,.903,.001,.009,'#748182','trim')
}

function readingChair(s:SetBuilder) {
  const cloth='#6e8a85', pipe='#546d69'
  s.contact(0,0,0,1.071,1.085)
  for(const side of [-1,1]){
    const x=side*.313
    for(const z of [-.311,.311]){
      s.rod([x,.028,z],[x*.871,.332,z*.809],.043,walnut,'oak')
      s.can(x,.023,z,.032,.046,brass,1,9)
    }
    s.bevel(x*.98,.306,0,.068,.108,.73,.024,walnut,'oak')
    s.bevel(x*1.112,.49,.016,.127,.295,.707,.055,cloth,'fabric')
    s.bevel(x*1.113,.647,.037,.129,.066,.652,.032,'#8ba39a','fabric')
  }
  s.bevel(0,.353,.009,.793,.143,.743,.069,pipe,'fabric')
  s.bevel(0,.449,.043,.637,.163,.638,.081,'#819f96','fabric')
  const back=s.at(0,.672,-.283,0,-.183)
  back.bevel(0,0,0,.792,.593,.172,.083,cloth,'fabric')
  back.bevel(0,.024,.068,.694,.472,.131,.062,'#88a39a','fabric')
  for(const x of [-.164,0,.164]) back.orb(x,.08,.133,.031,.029,.018,pipe)
}

function files(s:SetBuilder,art:Art) {
  s.block(0,.053,0,3.273,.105,.546,frame)
  s.block(0,.468,-.021,3.428,.755,.61,'#704a39','oak')
  s.bevel(0,.834,0,3.484,.054,.683,.014,'#cc9763','oak')
  for(let i=0;i<4;i++){
    const item=s.at((i-1.5)*.851,.45,.307)
    if(i===2){
      item.block(0,.014,-.016,.817,.679,.024,'#4c382b')
      item.block(0,0,.005,.813,.024,.043,walnut,'oak')
      for(let j=0;j<9;j++){
        const x=(j-4)*.083, h=.219+(j%4)*.025
        item.block(x,.012+h*.5,.007,.076,h,.022,['#4a636c','#b7a589','#6c8d7b'][j%3])
        item.block(x,.102,.02,.044,.068,.004,'#e7dcca')
        item.block(x,.06,.02,.017,.014,.005,frame)
      }
      for(let j=0;j<2;j++){
        item.block(j*.373-.181,-.162,.009,.357,.258,.032,'#948c7c')
        item.block(j*.373-.181,-.057,.03,.37,.049,.027,'#70665b')
        item.block(j*.373-.181,-.149,.027,.153,.069,.006,'#ece1c5')
      }
    }else{
      item.bevel(0,.019,0,.839,.706,.047,.009,i===1?'#ae704d':'#b17c55','oak')
      item.block(i===0?.337:-.337,.162,.041,.023,.206,.048,brass)
      item.block(i===0?.336:-.336,.169,.067,.016,.153,.004,'#ecbd81')
    }
  }
  const top=s.at(0,.861,0)
  plant(top.at(1.437,0,-.041))
  const photo=top.at(.937,0,.029,-.103)
  photo.block(0,.024,0,.348,.048,.139,walnut,'oak')
  const glass=photo.at(0,.159,0,0,-.143)
  glass.block(0,0,0,.371,.258,.031,brass)
  glass.block(0,0,.017,.349,.235,.005,'#ebe8d7')
  glass.print(0,0,.022,.305,.191,art.map.postcard)
  stack(top.at(-1.432,0,.02,-.049),art,.103)
  const dock=top.at(-.951,0,-.022,.127)
  dock.bevel(0,.04,0,.461,.081,.311,.024,frame)
  for(let i=0;i<3;i++)dock.block(0,.082,(i-1)*.035,.346,.006,.011,'#252829')
  for(let i=0;i<4;i++)dock.block(.093+i*.031,.042,.156,.014,.011,.004,'#8ab99d','light')
  dock.block(-.112,.04,.157,.149,.023,.004,steel)
}

function featureWall(s:SetBuilder,art:Art) {
  // Echo the acoustic fins around the office logo on the window returns.
  // Open spacing keeps a view down the gallery behind Andrew's monitors.
  const window=s.at(-8.962,0,center,half)
  for(const side of [-1,1]){
    for(let i=0;i<6;i++) {
      const x=side*(1.46+.153*i)
      window.block(x,2.063,0,.086,3.93,.062,i%2?'#a46c4f':'#b67d58','oak')
      window.plane(x-.037,2.063,.033,.012,3.93,'#e4af78','trim')
    }
    window.block(side*1.342,2.063,0,.084,3.93,.068,frame,'trim')
    window.plane(side*1.342,2.063,.036,.053,3.89,brass,'trim')
    window.plane(side*1.342,2.063,.039,.021,3.75,'#ffd999','light')
  }
  const wall=s.at(-6.55,0,17.916,Math.PI)
  wall.block(0,2.142,0,4.767,4.216,.047,'#345653','trim')
  wall.block(0,.074,.035,4.774,.143,.037,frame,'trim')
  wall.block(0,3.991,.042,4.743,.172,.137,walnut,'oak')
  wall.block(0,3.901,.085,4.723,.014,.052,'#ffe0b4','light')
  wall.block(0,3.819,.04,4.756,.017,.032,brass,'trim')
  for(const side of [-1,1]){
    for(let i=0;i<7;i++)wall.block(side*(1.501+.131*i),2.017,.046,.081,3.748,.054,
      i%3===0?'#b98557':'#a97e5d','oak')
    wall.block(side*1.381,2.029,.038,.026,3.563,.035,brass,'trim')
  }
  const inset=wall.at(0,2.332,.054)
  inset.block(0,0,0,2.203,.619,.046,'#203935','trim')
  sign(inset.at(0,0,.043),art,'Xceltek',2.082)
  for(const side of [-1,1]){
    const x=side*.71
    wall.block(x,1.276,.038,.152,.081,.016,'#b9b2a0','trim')
    for (const d of [-.025,.025])wall.block(x+d,1.281,.047,.021,.012,.005,frame,'trim')
  }
}

function sensorDoor(room: Group, art: Art, s: SetBuilder) {
  const entry=s.at(entrance,0,center,half)
  entry.block(0,3.841,0,2.632,.818,.14,'#dcd5cc','trim')
  entry.block(0,3.39,0,2.673,.153,.219,frame,'trim')
  entry.block(0,3.339,.116,2.645,.026,.018,brass,'trim')
  entry.block(0,3.31,0,.247,.076,.171,frame,'trim')
  entry.block(0,3.31,.087,.067,.024,.005,'#9bd8c4','light')
  entry.block(0,.008,0,2.605,.016,.131,'#92918a','trim')
  const badge=entry.at(2.054,1.731,.069)
  badge.block(0,0,0,1.076,.377,.051,frame,'trim')
  badge.block(0,0,.027,1.04,.346,.01,brass,'trim')
  badge.print(0,0,.033,1.006,.32,art.map.nameplate)
  for(const x of [-.503,.503])badge.block(x,0,-.073,.012,.313,.146,brass,'trim')
  const reader=entry.at(1.465,1.34,.065)
  reader.bevel(0,0,0,.133,.217,.05,.012,frame,'trim')
  reader.block(0,.069,.029,.093,.012,.005,'#8adbb4','light')
  for(let i=0;i<3;i++)reader.block(0,-.067+i*.023,.027,.061,.006,.008,'#95a8ab','trim')
  entry.block(0,3.542,0,2.636,.149,.218,'#525757','trim')
  entry.block(0,3.615,0,2.638,.019,.224,brass,'trim')
  for(const side of [-1,1]){
    const jamb=entry.at(side*1.325,0,.073)
    jamb.block(0,1.687,0,.084,3.362,.061,frame,'trim')
    jamb.plane(0,1.684,.032,.046,3.346,brass,'trim')
    jamb.plane(0,1.69,.034,.017,3.182,'#ffe1ab','light')
    for(const y of [.292,.367,2.99,3.065])jamb.plane(0,y,.036,.083,.043,frame,'trim')
    const sensor=entry.at(0,3.486,.141*side,side<0?Math.PI:0,-.19)
    sensor.bevel(0,0,0,.367,.122,.103,.014,frame,'trim')
    sensor.block(0,0,.051,.31,.059,.006,'#161b23','trim')
    sensor.block(.116,0,.055,.023,.019,.006,'#9de4b8','light')
  }

  const panels=[-1,1].map(side=>{
    const leaf=new SetBuilder()
    const face=leaf.at(entrance-.117,0,center,half)
    face.plane(0,1.662,0,1.279,3.242,'#afc9ca','glass')
    for(const y of [1.132,1.213])face.plane(0,y,.003,1.268,.042,'#e1eeeb','glass')
    for(const y of [.059,3.26])face.block(0,y,0,1.274,.093,.039,frame,'trim')
    face.block(side*.619,1.659,0,.033,3.217,.041,steel,'trim')
    face.block(-side*.631,1.659,0,.012,3.217,.031,frame,'trim')
    for(const dir of [-1,1]){
      const handle=face.at(side*.431,1.143,dir*.082)
      handle.can(0,0,0,.021,.521,brass,1,12,'trim')
      for(const y of [-.185,.185])handle.block(0,y,-dir*.034,.03,.034,.069,steel,'trim')
    }
    const panel=leaf.finish(side<0?'North sliding glass door':'South sliding glass door',art.materials)
    panel.position.z=side*.639
    room.add(panel)
    return panel
  })
  let amount=0, open=false
  return (player:Vector3,dt:number)=>{
    const dx=Math.abs(player.x-entrance), dz=Math.abs(player.z-center)
    const distance=Math.hypot(dx,Math.max(0,dz-1.36))
    // Trigger in time at full sprint. A separate inner clearance check also
    // handles teleporting, restarts and skipped frames without trapping Andrew.
    open=distance<(open?4.04:3.84)
    const speed=open ? .361 : .547
    amount=Math.max(0,Math.min(1,amount+(open?1:-1)*dt/speed))
    if (distance<1.17)amount=1
    const travel=.639+amount*amount*(3-2*amount)*1.308
    panels[0].position.z=-travel
    panels[1].position.z=travel
  }
}

export function createCTO(room: Group,art: Art) {
  const s=new SetBuilder()
  const animate=sensorDoor(room,art,s)
  cornerDesk(s,art)
  featureWall(s,art)
  files(s.at(-6.674,0,17.577,Math.PI),art)
  readingChair(s.at(-8.13,0,15.722,1.87))
  room.add(s.finish('Andrew Gole · CTO',art.materials))
  return animate
}

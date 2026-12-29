import {Group} from 'three'
import type {Box} from '../game/types'
import type {Art} from './finishes'
import {keyboard, monitor, mug, potted, softSeat, stack, taskChair, worktop} from './furniture'
import {FRONT_BOXES, FRONT_SEATS, FRONT_TASKS} from './frontLayout'
import {STUDIO_ROOMS} from './frontArt'
import type {SetBuilder} from './geometry'

const half=Math.PI/2, navy='#263d4a', metal='#a2a9ab', rubber='#282e33', yellow='#f9af3e'

function cart(m:SetBuilder,art:Art,w:number,h:number,d:number){
  // A double-deck dolly. Leave the entire top clear for the hand plant.
  const edge=w/2-.112
  for(const side of [-1,1]){
    for(const x of [-edge,edge]){
      const corner=m.at(x,0,side*(d/2-.095))
      corner.at(0,.073,0,0,half).can(0,0,0,.071,.052,rubber,1,10)
      corner.at(0,.073,0,0,half).can(0,0,0,.041,.056,metal,1,8)
      corner.block(.039,.125,0,.027,.104,.066,navy)
      corner.block(0,h/2+.075,0,.047,h-.156,.047,metal)
    }
    const bin=m.at(side*(w*.239),.226,0)
    bin.block(0,.158,0,w*.44,.314,d*.81,'#446171')
    bin.block(0,.306,0,w*.446,.057,d*.824,navy)
    const face=bin.at(0,0,side*d*.405,side>0?0:Math.PI)
    face.block(0,.161,.002,.226,.076,.01,rubber)
    face.label(0,.084,.003,.269,.067,art.signs.tag)
  }
  m.block(0,.188,0,w,.076,d,navy)
  m.block(0,h-.083,0,w,.103,d,yellow)
  m.bevel(0,h-.025,0,w+.01,.05,d+.01,.016,'#f5c575')
  for(const side of [-1,1]){
    const fascia=m.at(0,h-.087,side*(d/2+.002),side>0?0:Math.PI)
    for(const x of [-edge-.04,-edge+.038,edge-.038,edge+.04]){
      fascia.at(x,0,0,0,0,-.48).block(0,0,0,.039,.091,.006,rubber)
    }
  }
}

function bench(m:SetBuilder,art:Art,w:number,h:number,d:number){
  m.bevel(0,h/2,0,d,h,w,.022,'#e5e6e0')
  for(const side of [-1,1]){
    const strip=m.at(0,h/2,side*w*.5,side>0?0:Math.PI)
    strip.block(0,0,0,d-.039,h*.88,.012,'#1485b5')
    strip.block(0,.068,.006,1.22,.222,.021,navy)
    strip.label(0,.068,.018,1.186,.211,art.signs.SLIDE)
    for(const x of [-1.08,1.08])strip.block(x,0,.008,.331,.043,.016,'#afe9fd','light')
  }
}

function benchLeg(m:SetBuilder,w:number,h:number){
  m.block(0,h*.52,0,.169,h*.96,.116,navy)
  m.block(0,h*.32,0,.136,h*.51,.127,'#3f616f')
  m.block(0,h*.55,0,.183,.12,.143,'#25a7cf')
  m.block(0,.051,0,w,.068,.117,metal)
  for(const x of [-.32,.32])m.can(x,.012,0,.039,.026,rubber,1,8)
  m.block(0,h-.051,0,w,.102,.12,navy)
}

// Aluminium extrusion, reinforced corners and recessed latches frame
// each case. The same smaller flight cases sit on the storage shelves.
function flightCase(m:SetBuilder,art:Art,w:number,h:number,d:number,full=false){
  m.block(0,h/2,0,w,h,d,navy)
  for(const y of [.022,h*.76,h-.022])m.block(0,y,0,w+.015,.033,d+.02,metal)
  for(const side of [-1,1]){
    const face=m.at(0,0,side*d*.5,side>0?0:Math.PI)
    for(const x of [-1,1]){
      face.block(x*(w*.5-.017),h/2,0,.044,h,.042,metal)
      face.block(x*w*.299,h*.72,.018,.073,.103,.018,'#c8c5bb')
      if(full){
        face.block(x*w*.299,h*.72,.03,.04,.052,.01,'#41515c')
        face.block(x*(w*.5-.04),h-.042,.01,.084,.084,.036,'#d0d0ca')
      }
    }
    face.block(0,h*.51,.007,w*.33,h*.205,.021,rubber)
    face.block(0,h*.52,.019,w*.23,.022,.011,metal)
    face.label(0,h*.218,.003,w*.48,w*.12,art.signs.tag)
  }
}
function cases(m:SetBuilder,art:Art){
  for(const x of [-.806,.806])for(const z of [-.594,.594])for(const y of [0,.66]){
    flightCase(m.at(x,y,z),art,1.58,.654,1.154,true)
  }
  for(const side of [-1,1]){
    const end=m.at(side*1.6,0,0,side>0?half:-half)
    end.block(0,.65,0,2.345,.056,.021,yellow)
    for(const x of [-1,1]){
      end.block(x*.943,.66,0,.082,1.32,.026,yellow)
      end.block(x*.943,.348,.021,.131,.179,.034,metal)
    }
    end.label(0,.957,.009,1.52,.285,art.signs.CLIMB)
    end.label(0,.336,.005,.735,.181,art.signs.tag)
  }
}

function deck(m:SetBuilder,b:Box){
  const cross=b.label?.startsWith('control')
  const length=cross?b.d:b.w, width=cross?b.w:b.d, slope=b.ramp?Math.atan2(b.h,length):0
  const run=Math.hypot(length,b.ramp?b.h:0)
  const yaw=(cross?-half:0)+(b.ramp?.startsWith('-')?Math.PI:0)
  const top=m.at(0,b.ramp?b.h/2:b.h,0,yaw,0,slope)
  top.block(0,-.041,0,run,.082,width,cross?'#53636c':'#d0a275',cross?'fabric':'oak')
  for(const side of [-1,1]){
    const edge=top.at(0,0,side*(width/2-.056))
    edge.block(0,.002,0,run,.005,.112,'#efb862','trim')
    edge.block(0,-b.h*.54,0,run,b.h*1.08-.066,.091,navy,'trim')
    edge.block(0,-.091,side*.054,run,.016,.024,'#ffe2a6','light')
  }
  if(b.ramp){
    for(const x of [-.43,-.382,.382,.43])top.block(x*run,.004,0,.045,.009,width-.23,navy,'trim')
  }else{
    for(const x of [-1,1])m.at(0,0,0,yaw).block(x*(length/2-.06),b.h*.44,0,.118,b.h*.88,width-.036,navy)
  }
}

function cabinet(m:SetBuilder,w:number,h:number,d:number){
  const inset=d/2-.057
  m.block(0,.06,0,w-.111,.12,d-.064,rubber)
  m.block(0,h*.52,0,w,h*.85,d-.093,'#795b48')
  m.block(0,h-.032,0,w+.015,.064,d+.017,'#d5ae79','oak')
  for(let n=0;n<4;n++){
    const door=m.at(w*(n-1.5)/4,h*.519,inset)
    door.block(0,0,0,w/4-.013,h*.83,.062,'#b08966','oak')
    door.block(0,h*.273,.052,.169,.018,.051,navy)
  }
}
function rack(m:SetBuilder,art:Art){
  for(const x of [-1.5,1.5])for(const z of [-.372,.372])m.block(x,1.17,z,.077,2.34,.078,navy)
  for(let i=0;i<=4;i++){
    m.block(0,.079+i*.558,0,3.1,.061,.803,'#8e9798')
    if(i===4)break
    for(let j=-1;j<=1;j++){
      const bin=m.at(j*.899,.11+i*.558,0)
      if((i+j)%3===0)flightCase(bin,art,.75,.399,.662)
      else{
        bin.block(0,.18,0,.761,.362,.62,i%2?'#719499':'#c6ac83')
        bin.block(0,.36,0,.781,.043,.641,i%2?'#52767d':'#b19671')
        bin.block(-.201,.22,.316,.192,.042,.012,'#403f43')
        bin.label(.148,.18,.315,.299,.075,art.signs.tag)
      }
    }
  }
}

function audience(m:SetBuilder){
  m.block(0,.274,0,4.59,.12,.472,navy)
  for(const x of [-1.96,-.65,.65,1.96])m.block(x,.159,0,.085,.317,.366,rubber)
  for(let i=-3;i<=3;i++){
    const seat=m.at(i*.664,0,0)
    seat.bevel(0,.404,.052,.567,.149,.497,.044,'#764c42','fabric')
    seat.at(0,.634,-.216,0,-.167).bevel(0,0,0,.574,.598,.121,.056,'#a9614c','fabric')
    seat.block(.311,.463,0,.047,.27,.211,navy)
    seat.block(.311,.595,0,.058,.033,.35,'#91614b')
  }
}
function station(m:SetBuilder,art:Art,label:string){
  cabinet(m,2,.88,.88)
  const top=m.at(0,.88,0)
  const slide=label==='reader'||label==='videoDesk'||label==='approval'
  if(slide){
    monitor(top.at(-.29,0,-.134),art,label==='approval'?3:1)
    keyboard(top.at(-.31,0,.232),art)
    if(label==='approval'){
      const panel=top.at(-.29,.316,-.107)
      panel.block(0,0,0,.59,.329,.005,'#197055','light')
      panel.rod([-.116,.01,.008],[-.041,-.061,.008],.028,'#edfff6','light')
      panel.rod([-.049,-.061,.008],[.102,.084,.008],.028,'#edfff6','light')
    }else if(label==='videoDesk')top.label(-.29,.316,-.107,.591,.329,art.signs.screen)
  }else if(label==='projector'||label==='rehearsal'){
    top.bevel(-.27,.128,0,.642,.219,.474,.029,'#eae6de')
    top.block(-.27,.024,0,.59,.049,.442,navy)
    const lens=top.at(-.425,.122,.24,0,half)
    lens.can(0,0,0,.087,.058,rubber,1,16)
    lens.can(0,.03,0,.065,.013,'#334c58',1,16)
    for(let i=0;i<6;i++)top.block(-.223+i*.041,.132,.238,.018,.085,.006,navy)
  }else if(label!=='kit'){
    stack(top.at(-.683,0,.064,.027),art,.073)
  }
  if(label==='videoDesk'||label==='notes')mug(top.at(.36,0,.196),'#df874e')
  else stack(top.at(.301,0,.102,.16),art,.061)
  const sign=top.at(.616,0,-.124)
  const room=label==='reader'||label==='projector'?1:label==='approval'||label==='notes'?2:
    label==='videoDesk'||label==='rehearsal'?3:0
  sign.block(0,.021,0,.373,.042,.221,navy)
  sign.block(0,.187,0,.048,.371,.048,metal)
  sign.block(0,.396,0,.662,.18,.047,navy)
  sign.label(0,.396,.025,.643,.159,art.signs[STUDIO_ROOMS[room].name])
}

// The object being picked up, the paperwork and the projector lamps
// change in the chase shot without interrupting the run. Look up the
// station by its fixture so the reverse route can use the same scene.
export function studioStations(group:Group,s:SetBuilder,art:Art){
  const states:{id:number;prop:Group;showWhenDone:boolean}[]=[]
  for(const [i,task] of FRONT_TASKS.slice(0,8).entries()){
    const name=task.fixtures![0]
    const b=FRONT_BOXES.find(box=>box.label===name)!
    const m=s.at(b.x,0,b.z,b.w>b.d?0:b.x< -37?half:-half)
    station(m,art,name)
    const top=m.part().at(0,b.h,0)
    const projector=name==='projector'||name==='rehearsal'
    if(name==='kit'){
      flightCase(top.at(-.35,0,0),art,.889,.435,.62,true)
      top.block(-.35,.454,0,.299,.037,.049,rubber)
    }else if(name==='buildTray'||name==='notes'){
      stack(top.at(-.33,0,.086,-.12),art,.116)
      top.block(-.342,.119,.148,.158,.007,.097,'#ffdc5e')
    }else if(projector){
      top.at(-.425,.122,.28,0,half).can(0,0,0,.063,.009,'#cff7ff',1,16,'light')
      top.block(-.122,.245,.112,.093,.016,.024,'#9effb7','light')
    }else continue
    const prop=top.finish('Studio station '+name,art.materials)
    group.add(prop)
    states.push({id:40+i,prop,showWhenDone:projector||name==='buildTray'})
  }
  let previous=-2
  return (current:number,done:(id:number)=>boolean)=>{
    if(current===previous)return
    previous=current
    for(const {prop,id,showWhenDone} of states)prop.visible=done(id)===showWhenDone
  }
}

export function studioWorkstations(s:SetBuilder,art:Art){
  for(const {x,y,z,id,facing} of FRONT_SEATS){
    const m=s.at(x,y,z,facing)
    taskChair(m,id)
    worktop(m.at(0,0,.77,Math.PI),2.06,.92,.76,1,id)
    const top=m.at(0,.76,.77,Math.PI)
    monitor(top.at(-.46,0,-.21,.273),art,id)
    keyboard(top.at(0,0,.267),art)
    stack(top.at(.565,0,.154,.04),art)
    mug(top.at(-.736,0,.215),id%3?'#cc724e':'#a1b28a')
  }
}

export function studioFixture(s:SetBuilder,b:Box,art:Art){
  const {x,y,z,w,h,d,label}=b, m=s.at(x,y-h/2,z)
  switch(label){
    case 'studioBench':bench(m.at(0,0,0,half),art,w,h,d);break
    case 'studioLeg':benchLeg(m,w,h);break
    case 'kitCart':cart(m.at(0,0,0,half),art,d,h,w);break
    case 'stageCart':cart(m,art,w,h,d);break
    case 'avCases':cases(m,art);break
    case 'controlDeck':case 'controlRamp':case 'stageDeck':case 'stageRamp':deck(m,b);break
    case 'partsCabinet':cabinet(m,w,h,d);break
    case 'equipmentRack':rack(m,art);break
    case 'reviewSofa':softSeat(m.at(0,0,0,Math.PI));break
    case 'audience':audience(m);break
    case 'studioPlanter':potted(m);break
  }
}

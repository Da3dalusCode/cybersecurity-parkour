import {Group,Mesh,MeshLambertMaterial,MeshBasicMaterial,PlaneGeometry,type PerspectiveCamera} from 'three'
import {SetBuilder} from './geometry'
import {employee} from './staff'
import {keyboard,monitor,mug,officeChair,pencils,phone,potted,softSeat,stack} from './furniture'
import {clock} from './architecture'
import {elevator} from './elevator'
import {addLockdown} from './lockdown'
import {addCytekLab} from './cytekLab'
import {CYTEK_BOXES,FADI_CALL,GATES} from './cytekLayout'
import {cytekArt,cytekCarpet} from './cytekArt'
import {fadeShadows} from './lighting'
import type {Art} from './finishes'
import type {Shift} from '../game/shift'

const half=Math.PI/2,pi=Math.PI
const ink='#122635',slate='#30475c',silver='#96a5aa',gold='#deb672',mint='#74efdc',walnut='#965e40'

// Amplitude of the recorded briefing in 50 ms windows. Drives the jaw
// even when muted, with no audio analyser or extra render pass.
const syllables='1015765334421000001464289962235654132100015952994993699875422001333799897579348988520000169555557404454863565200003653112995037799999981454146114999798312532110000000'
function reception(m:SetBuilder,art:Art){
  const wall=m.at(263.96,0,8,-half)
  wall.block(0,2.3,0,14,4.6,.12,ink,'trim')
  for(let i=-42;i<=42;i++){
    wall.block(i*.164,2.4,.091,.097,4.22,.087,i%3?'#72442d':'#885236','oak')
  }
  for(const y of [.23,4.51]){
    wall.block(0,y,.112,14,.125,.083,slate,'trim')
    wall.block(0,y,.16,14,.025,.02,'#ffe3a3','light')
  }
  const sign=wall.at(-2.74,2.18,.15)
  sign.block(0,0,0,4.58,1.41,.092,gold)
  sign.label(0,0,.054,4.54,1.37,art.signs.cytek)
  const top=m.at(259,.85,4,pi)
  stack(top.at(-1.12,0,.09,-.13),art,.052)
  pencils(top.at(-1.32,0,-.17))
  const badge=top.at(.99,0,.26,.24)
  badge.bevel(0,.013,0,.256,.023,.146,.008,'#f7f7ea')
  badge.block(0,.026,-.049,.243,.003,.027,'#258677')
  badge.block(-.081,.026,.013,.048,.003,.066,slate)
  for(let j=0;j<3;j++)badge.block(.028,.026,j*.023-.008,j?.1:.13,.003,.008,ink)
  top.block(0,-.449,.27,2.67,.484,.27,'#76472f','oak')
  top.block(0,-.432,.409,1.28,.216,.024,ink)
  top.block(0,-.432,.422,1.18,.026,.009,gold)
}

function president(m:SetBuilder,art:Art){
  // The desk, reading lamp and wall behind the chair all face the door.
  const desk=m.at(268.45,0,8,half)
  for(const s of [-1,1])desk.block(1.09*s,.375,0,.83,.74,.93,walnut,'oak')
  desk.block(0,.404,.421,1.38,.61,.09,walnut,'oak')
  desk.bevel(0,.75,0,3.1,.08,1,.025,'#b77e50','oak')
  desk.block(0,.695,.47,3,.014,.015,gold)
  desk.block(0,.38,.479,1.93,.49,.035,ink,'oak')
  desk.block(0,.797,-.12,1.12,.012,.67,ink,'fabric')
  desk.bevel(.25,.919,.402,.56,.222,.04,.012,gold)
  desk.label(.25,.919,.424,.55,.212,art.signs.fadi)
  keyboard(desk.at(0,.805,-.32,pi),art)
  monitor(desk.at(-.87,.79,.14,pi+.38),art,2)
  phone(desk.at(-1.19,.79,-.21,pi+.3))
  stack(desk.at(1.21,.79,-.12,.1),art,.095)
  mug(desk.at(.57,.81,-.23,.4),'#fdf1db')
  pencils(desk.at(-1.34,.79,.26))
  const light=desk.at(.97,.79,.19)
  light.can(0,.02,0,.111,.04,gold)
  light.can(0,.269,0,.012,.51,gold)
  light.can(0,.49,0,.172,.218,'#ffdf9b',.69,20,'light')
  officeChair(m.at(267.72,0,8,half),'#352825',true)
  const library=m.at(264.22,0,8,half)
  library.block(0,2.27,0,14,4.56,.17,walnut,'oak')
  library.block(0,.49,.29,10,.98,.66,'#633d2d','oak')
  library.block(0,1,.29,10.1,.04,.71,gold)
  for(let j=-4;j<=4;j++){
    library.block(j,.54,.625,.984,.883,.017,walnut,'oak')
    library.block(j,.71,.648,.16,.014,.025,gold)
  }
  for(let i=-14;i<=14;i++){
    library.block(i*.119,2.78,.143,.084,3.55,.112,'#79452e','oak')
  }
  library.block(0,2.08,.22,2.48,.76,.105,ink)
  library.label(0,2.08,.29,2.46,.74,art.signs.cytek)
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const shelf=library.at(s*3.49,1.03+j*.594,.33)
      shelf.block(0,-.015,0,3.24,.03,.56,walnut,'oak')
      shelf.block(0,-.032,.21,3.18,.009,.023,'#ffdc97','light')
      for(let k=0;k<17;k++){
        const h=.19+.16*(.5+.5*Math.sin(3.21*k+2*j))
        const book=shelf.at(-1.46+.178*k,0,.07)
        book.block(0,h/2,0,.139,h,.29,[ink,slate,'#944837','#6d8077','#ccae80'][(k+j)%5])
        book.block(0,h*.75,.146,.123,.012,.01,gold)
      }
    }
    library.block(s*1.78,2.72,.26,.023,3.38,.025,'#ffde9d','light')
  }
  clock(library.at(5.74,2.32,.097))
}

export function createCytek(art:Art){
  const room=new Group(),m=new SetBuilder(),screens=new SetBuilder()
  const {display,uv}=cytekArt()
  const carpet=new MeshLambertMaterial({map:cytekCarpet()})
  fadeShadows(carpet)
  const floor=new Mesh(new PlaneGeometry(38,50).rotateX(-half),carpet)
  floor.position.set(270,0,19);floor.receiveShadow=true
  room.add(floor)
  const fadi=employee(14,art)
  fadi.mesh.name='Fadi Basma · Xceltek'
  fadi.mesh.position.set(267.72,0,8)
  fadi.mesh.rotation.y=half
  room.add(fadi.mesh)
  reception(m,art)
  president(m,art)
  elevator(m.at(259,0,-6),art,5)
  m.block(270,5.9,19,38,.2,50,ink,'trim')
  for(let z=-3;z<=42;z+=5){
    m.block(270,5.63,z,38,.31,.18,slate,'trim')
    for(const x of [254,259,264,270,276,281,286]){
      m.block(x,5.44,z,3.5,.14,.86,'#58636c','trim')
      m.block(x,5.361,z,3.3,.023,.69,'#fff4de','light')
    }
  }
  for(const x of [251,289]){
    const side=x===251?1:-1
    const wall=m.at(x,0,19,side*half)
    wall.block(0,.31,0,50,.62,.25,slate,'trim')
    wall.block(0,.65,0,50,.065,.54,silver,'trim')
    for(let i=-25;i<=25;i+=2.5)wall.block(i,3,.03,.104,5.82,.24,ink,'trim')
    for(const y of [1.26,4.57])wall.block(0,y,0,50,.07,.16,slate,'trim')
    screens.at(x-side*6,0,19,side*half).label(0,2,0,94,17.62,uv.city)
    wall.plane(0,3,0,50,5.7,'#89c8ed','glass')
  }
  for(const z of [-6,44]){
    const wall=m.at(270,0,z,z===44?pi:0)
    wall.block(0,2.9,-.1,38,5.8,.2,ink,'trim')
    for(let i=-18;i<=18;i+=2)wall.block(i,2.9,.01,.047,5.8,.04,slate,'trim')
    if(z===-6)wall.label(0,3,.05,5.8,1.71,art.signs.cytek)
    for(const x of [-15,0,15])for(const y of [1.4,1.52,4.54]){
      if(!x&&z===-6)continue
      wall.block(x,y,.048,4.67,.033,.017,y===1.4?mint:slate,y===1.4?'light':'trim')
    }
    if(z===44)for(const x of [-8,8])
      screens.at(270+x,0,z,pi).label(0,3,.06,8.6,4.3,uv[x>0?'dash0':'dash1'])
  }
  m.block(270,4.66,8,12.36,.12,14.38,slate,'trim')
  for(const z of [4,8,12])m.block(270,4.58,z,4,.04,.47,'#ffebc7','light')
  screens.at(277,0,8,half).label(0,4.29,0,3.44,.86,uv.office)
  m.at(270,0,15).label(0,3.33,.15,5.02,1.48,art.signs.cytek)
  m.at(276.09,0,5.72,half).label(0,1.6,.016,.81,.311,art.signs.fadi)
  for(const b of CYTEK_BOXES){
    const {x,z,w,d,h}=b
    const a=m.at(x,0,z)
    switch(b.label){
      case 'glass':{
        const span=Math.max(w,d),p=a.at(0,0,0,w>d?0:half)
        p.plane(0,h/2,0,span,h,'#97cede','glass')
        for(const y of [.13,1.37,1.47,4.36])p.block(0,y,0,span,y===1.37||y===1.47?.029:.23,.123,slate)
        for(let j=0;j<=Math.ceil(span/2.5);j++)
          p.block(span*(j/Math.ceil(span/2.5)-.5),h/2,0,.074,h,.146,ink)
        break
      }
      case 'guard':{
        const rail=a.at(0,1.4,0,w>d?0:half)
        for(const i of [-1,0,1])rail.block(i*1.95,.44,0,.087,.88,.1,slate)
        rail.block(0,.12,0,4,.24,.12,ink)
        rail.block(0,.9,0,4,.074,.12,silver)
        rail.block(0,.82,0,4,.028,.071,mint,'light')
        rail.plane(0,.52,0,4,.67,'#bce1fe','glass')
        break
      }
      case 'relayStep':
      case 'relayDeck':
        a.block(0,h/2,0,w,h,d,slate)
        a.block(0,h-.031,0,w,.062,d,'#374f62')
        a.block(-w/2,h-.022,0,.078,.048,d-.04,b.label==='relayDeck'?mint:silver,'light')
        break
      case 'platform':
      case 'deckStep':
        a.block(0,h/2,0,w,h,d,slate)
        a.block(0,h-.021,0,w+.002,.045,d+.002,silver)
        if(b.label==='platform'){
          for(const s of [-1,1])a.block(0,h+.004,s*2.27,5.94,.007,.17,'#ffb445','light')
          a.at(0,0,0,pi).label(0,h*.53,2.41,3.82,1.13,art.signs.cytek)
        }
        break
      case 'plant':potted(a);break
      case 'sofa':softSeat(a.at(0,0,0,z>8?pi:0));break
      case 'scannerDesk':
      case 'bench':{
        const span=Math.max(w,d),depth=Math.min(w,d)
        const p=a.at(0,0,0,w>d?0:half)
        p.bevel(0,h-.045,0,span,.09,depth,.026,b.label==='bench'?'#bd8967':silver,'oak')
        for(const s of [-1,1]){
          p.block(s*(span*.5-.15),h/2,0,.129,h-.07,depth*.87,slate)
          p.block(0,h-.18,s*(depth/2-.097),span-.21,.19,.14,ink)
          p.block(0,h-.143,s*(depth/2-.02),span-.31,.023,.031,mint,'light')
        }
        p.block(0,h*.47,0,span-.28,h*.67,.14,slate)
        break
      }
      case 'terminal':
        a.block(0,.5,0,w*.83,1,d*.78,ink)
        a.bevel(0,1.16,0,w,.66,d,.043,slate)
        screens.at(x,1.15,z,x<270?half:-half).label(0,0,.407,.79,.41,uv.dash0)
        a.block(0,1.47,0,w+.02,.031,d+.014,mint,'light')
        break
      case 'operations':
      case 'console':{
        const side=b.label==='operations',angle=side?(x<270?half:-half):pi
        const p=a.at(0,0,0,angle)
        const width=side?d:w
        p.block(0,.37,0,width-.07,.71,.91,slate)
        p.block(0,.753,0,width,.07,1.12,ink)
        p.block(0,.72,.56,width,.03,.02,mint,'light')
        for(let i=-1;i<=1;i++){
          const nx=i*(width/3-.02)
          p.block(nx,1,0,.09,.43,.09,silver)
          p.block(nx,1.19,0,1.05,.58,.084,ink)
          screens.at(x,0,z,angle).label(nx,1.19,.044,1,.50,uv['dash'+(i===0?1:0)])
          p.at(nx,.792,.26,0,-half).print(0,0,0,.48,.14,art.map.keyboard)
        }
        break
      }
    }
  }
  const syncLockdown=addLockdown(m,screens,uv,room,art)
  const syncLab=addCytekLab(m,screens,uv,room,art)
  const beams=GATES.map((g,i)=>{
    const p=m.at(g.x,0,g.z,g.angle),bar=new SetBuilder()
    const jump=g.move==='jump',tint=jump?'#ff8138':'#4fdcff'
    for(const s of [-1,1]){
      p.block(s*2.1,1.62,0,.32,3.24,.32,ink)
      p.block(s*2.1,1.56,-.17,.062,2.98,.023,tint,'light')
      p.block(s*2.1,.17,0,.43,.34,.45,slate)
      bar.block(s*2.1,3.04,-.178,.235,.235,.026,'#ffffff','light')
    }
    p.block(0,3.16,0,4.48,.25,.33,ink)
    screens.at(g.x,0,g.z,g.angle+pi).label(0,i===3?3.45:3.08,i===3?.422:.178,2.65,.662,uv['scan'+i])
    for(const y of jump?[.33,.61]:[1.1,1.38,1.66,1.94,2.22]){
      bar.block(0,y,0,3.91,.045,.049,'#ffffff','light')
      for(const s of [-1,1])p.block(s*1.931,y,0,.122,.15,.15,silver)
    }
    const light=new MeshBasicMaterial({color:tint})
    const scanner=bar.finish('Scanner '+i,{...art.materials,light})
    scanner.position.set(g.x,0,g.z);scanner.rotation.y=g.angle
    room.add(scanner)
    return {light,tint,scanner}
  })
  room.add(m.finish('Cytek · interior',art.materials),screens.finish('Cytek · displays',{...art.materials,signage:display}))
  function update(run:Shift,replay:boolean,camera:PerspectiveCamera,reduced=false,time=run.elapsed){
    syncLab(run,reduced)
    syncLockdown(run,replay,reduced,time)
    fadi.detail(camera.position.distanceToSquared(fadi.mesh.position))
    const calling=run.cytek&&run.cutaway>0&&!replay
    const t=calling?FADI_CALL-run.cutaway:time
    const frame=Math.floor(t*20),u=t*20-frame
    const open=calling?Number(syllables[frame]||0)*(1-u)+Number(syllables[frame+1]||0)*u:0
    if(fadi.jaw)fadi.jaw.rotation.x=open*.009
    const nod=reduced?0:.015*Math.sin(2.6*t)+open*.003
    fadi.look.rotation.set(-.035+nod,-.08+nod*.76,-.113+nod*.55)
    fadi.lids.scale.y=1-.94*Math.max(0,1-Math.abs(t%3.64-1.85)*10)
    beams.forEach(({light,tint,scanner},i)=>{
      const state=replay?undefined:run.scans[i]
      scanner.visible=state!=='clear'&&!(i===3&&!run.cytek)
      light.color.set(state==='alarm'?'#ff3246':tint)
    })
  }
  return {room,update}
}

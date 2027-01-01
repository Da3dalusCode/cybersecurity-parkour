import {
  BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Group, Mesh,
  MeshBasicMaterial, PlaneGeometry, SRGBColorSpace,
} from 'three'
import type { Box } from '../game/types'
import { SetBuilder } from './geometry'
import {BOXES,CEILING,DAIS,WING_START,OFFICE_DOOR,LIFT_HEADER,LIFT_OPENING,LIFT_REVEAL} from './layout'
import type { Art } from './finishes'
import { elevator } from './elevator'

const metal = '#393c40'
const wall = '#e3d9d2'
const half = Math.PI / 2

const canopies=new WeakMap<Art,MeshBasicMaterial>()

// Paint four different sprays of sunlit leaves once. Each branch carries
// overlapping sprays at different angles, so the silhouettes and shadows
// change in perspective as the camera travels along the windows.
function canopyMaterial() {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=768
  const c=canvas.getContext('2d')!
  let value=29387
  const random=()=>((value=Math.imul(value,1664525)+1013904223>>>0)/4294967296)
  const colour=['#2f4734','#3c583d','#496a41','#597f43','#739549',
    '#8cae57','#a1be66','#bad576','#dceaa4']
  for(let tile=0;tile<4;tile++){
    c.save()
    c.translate((tile%2+.5)*384,(Math.floor(tile/2)+.5)*384)
    const clumps=Array.from({length:38},(_,i)=>{
      const angle=i*2.3999
      const r=Math.sqrt(random())*127
      const x=r*Math.cos(angle), y=.86*r*Math.sin(angle)
      return {x,y,radius:27+random()*24,level:random()*2.3-(x*.35+y)*.016}
    }).sort((a,b)=>a.level-b.level)
    for(const {x,y,radius,level} of clumps){
      c.fillStyle=colour[Math.max(0,Math.round(level*.7))]
      c.beginPath()
      c.ellipse(x,y+5,radius*.89,radius*.64,-.25,0,Math.PI*2)
      c.fill()
      for(let i=0;i<124;i++){
        const a=random()*Math.PI*2, span=radius*Math.sqrt(random())
        const dx=Math.cos(a)*span, dy=Math.sin(a)*span*.84
        const k=Math.round(level+1.47+random()*2.6-(dy+.51*dx)*.049)
        c.fillStyle=colour[Math.max(0,Math.min(8,k))]
        const len=3.64+random()*8.2
        c.beginPath()
        c.ellipse(x+dx,y+dy,len,len*(.41+.2*random()),a+random()-.5,0,Math.PI*2)
        c.fill()
      }
    }
    c.restore()
  }
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=2
  return new MeshBasicMaterial({map,side:DoubleSide,alphaTest:.46,vertexColors:true})
}

/** Only dedicated courtyard batches use the leaf atlas. Its material and
 * texture are owned by the scene and disposed along with other finishes. */
export function courtyardMaterials(art:Art) {
  let foliage=canopies.get(art)
  if(!foliage){
    foliage=canopyMaterial()
    canopies.set(art,foliage)
  }
  return {...art.materials,print:foliage}
}

export function tree(s: SetBuilder, seed: number, centerY:number) {
  const offset=.16*Math.sin(seed*13.66)
  const width=1.176+.234*Math.cos(seed*5.23)
  const bark=seed%3===0 ? '#625344' : '#715e49'
  const tones=['#e7ffe7','#fff6d9','#d6e1d5','#ffd6af','#efffdd','#c2ebcf']
  const sun=tones[seed%tones.length]
  const soil=-3.68-centerY
  const trunk=(y:number)=>offset*(.39*y+.7)+Math.sin(2*y+seed)*.046
  const rings=[[soil,.266],[soil+.219,.187],[(soil-1.42)/2,.142],[-1.42,.126],
    [-.978,.112],[-.578,.091],[-.159,.071],[.277,.048],[.994,.021]]
  s.shell(8,rings.length,(a,j)=>{
    const [y,r]=rings[j]
    const radius=r*(1+.11*Math.cos(a*4+seed))
    return [trunk(y)+radius*Math.sin(a),y,radius*Math.cos(a)]
  },bark,'trim',a=>.79+.18*Math.cos(a+seed))
  for(const [height,radius,colour] of [[.002,1.18,'#748362'],[.005,.79,'#667858'],
    [.008,.565,'#716047']] as const) {
    s.can(trunk(soil),soil+height,0,radius,.004,colour,1,12,'trim')
  }
  for(let i=0;i<13;i++){
    const a=i*2.3999+seed
    const t=i/12, phase=Math.sin(a*3.87+seed)
    const reach=width*(1.13-.832*t)+.146*phase
    const x=Math.sin(a)*reach, z=Math.cos(a)*reach
    const y=-.127+t*1.447+.208*Math.cos(29.419*a)
    const branch=y-1.219+.164*phase, fork=trunk(branch)
    s.wire([[fork,branch,0],[fork*.7+x*.314,y-.805,z*.32],[x*.655,y-.542,z*.651],
      [x*.724,y-.311,z*.709],[x*.97,y-.127,z-.094]],.035-.011*t,bark,4,4,'trim')
    const span=1.681+.264*phase
    const light=t>.354 || Math.cos(a)>.46 ? sun : '#b8c3ad'
    for(let j=0;j<3;j++){
      const index=(seed+i+3*j)%4
      const tilt=[0,-1,1][j]
      const leaf=s.at(x+.167*Math.sin(j*4+a),y+j*.067,z+(j===0?.288:-.219),
        tilt*.947+.169*phase, .326*Math.sin(j*3+a), .271*Math.sin(a*4+j))
      leaf.plane(0,0,0,j===0?span:span*.886,span*(.824+.13*Math.cos(a)),light,'print',
        [index%2*.5,Math.floor(index/2)*.5,.5,.5])
    }
  }
}

export function ground(group: Group, art: Art, x1: number, z1: number, x2: number, z2: number,
  y1: number, y2: number) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute([
    x1,y1,z1, x1,y1,z2, x2,y2,z1, x2,y2,z2,
  ], 3))
  const u1 = (x1+9)/30, u2 = (x2+9)/30, v1 = (42-z1)/55.6, v2 = (42-z2)/55.6
  geometry.setAttribute('uv', new Float32BufferAttribute([u1,v1, u1,v2, u2,v1, u2,v2], 2))
  geometry.setIndex([0,1,2, 1,3,2])
  geometry.computeVertexNormals()
  const mesh = new Mesh(geometry, art.floor)
  mesh.name = 'Carpet and vinyl'
  mesh.receiveShadow = true
  group.add(mesh)
}

export function windows(s: SetBuilder, width: number, art: Art, east: boolean, group: Group) {
  s.block(0,.41,0,width,.82,.14,wall,'trim')
  s.block(0,3.93,0,width,.64,.14,wall,'trim')
  s.block(0,.783,.082,width,.063,.19,'#c7c5bd','trim')
  s.block(0,.819,.088,width,.034,.246,'#f9f5e9','trim')
  s.block(0,.054,.081,width,.108,.025,'#7c746f','trim')
  // Put the neighbouring offices across a courtyard. Looking through the
  // blinds while running now produces real parallax against the distant sky.
  s.print(0,2,-21,110,26,art.map.window)
  // A continuous planted verge extends down the same side of both wings.
  s.block(0,-3.78,-8,94,.2,16,'#86966e','trim')
  s.block(0,-3.74,-4.45,94,.148,2.39,'#b5afa3','trim')
  for(const z of [-3.241,-5.658]) s.block(0,-3.697,z,94,.108,.113,'#c8bead','trim')
  for(let i=-14;i<=19;i++)s.block(i*2.56,-3.663,-4.45,.026,.007,2.319,'#908d82','trim')
  s.plane(0,2.21,.012,width,2.78,'#e4f5ff','glass')
  for (let i=-3; i<=3; i++) {
    const x=i*10.7+(east ? 2 : 0)
    const z=-15+Math.cos(i*8.2)*1.96
    const top=1.84 + Math.sin(17*i+(east ? .7 : 0))*1.59
    const colour = i%2===0 ? '#d7cfc5' : '#bbc8d3'
    s.block(x,top-6.19,z,9.7,11.62,4,colour,'trim')
    s.block(x,top-.19,z,9.95,.38,4.24,'#ece4dc','trim')
    s.block(x,top+.2,z,3.23,.39,1.32,'#c0bcae','trim')
    s.block(x-.041,top+.024,z+1.822,9.74,.063,.255,'#aaa699','trim')
    for(let j=0; j<3; j++) {
      s.block(x,top-1.53-j*2.54,z+2,9.63,1.33,.07,'#527a9f','trim')
      s.block(x,top-2.24-j*2.54,z+2,9.67,.114,.195,'#eee6dc','trim')
    }
    for(let j=0;j<=6;j++) s.block(x-4.68+j*1.56,top-4,z+2.063,.136,7.4,.126,colour,'trim')
  }
  for(let start=0; start<15; start+=3) {
    const grove = s.part()
    for(let i=start; i<start+3; i++) {
      const x=i*3.06-20.8
      const z=-8.17+Math.sin(i*57)*1.21
      const y=-.384+.818*Math.sin(i*8.03)
      tree(grove.at(x,y,z),i*7+(east ? 1 : 3),y)
    }
    group.add(grove.finish('Courtyard',courtyardMaterials(art)))
  }
  for (let i=0; i<=12; i++) {
    const x = (i/12-.5) * width
    s.block(x,2.2,.04,.067,2.81,.096,metal,'trim')
    s.block(x,2.2,.091,.025,2.81,.012,'#8d9392','trim')
    if (i === 12) break
    const bay = x + width/24
    const slats = 7 + (i*13 % 4) * 3
    s.block(bay,3.57,.114,width/12,.104,.137,'#d4cfc6','trim')
    s.block(bay,3.509,.132,width/12,.024,.09,'#afa89a','trim')
    for (let j=0; j < slats; j++) {
      s.at(bay,3.464 - j * .076,.115,0,.39+.11*Math.sin(i)).block(0,0,0,width/12-.023,.012,.094,'#eae7dc','trim')
    }
    for (const sign of [-1,1]) s.block(bay + sign*.84, 3.49 - slats*.038, .155,
      .011, slats*.076,.012,'#aaa69a','trim')
    s.block(bay,3.477-slats*.076,.114,width/12-.023,.041,.107,'#c3bfb5','trim')
    s.block(bay+1.19,2.643,.187,.009,1.813,.012,'#797b78','trim')
    s.can(bay+1.19,1.723,.187,.021,.074,'#f0eee0',.63,7,'trim')
  }
}

function wallSegment(s: SetBuilder, b: Box, art: Art, group: Group) {
  const length = Math.max(b.w,b.d)
  const m = s.at(b.x,0,b.z,b.w < b.d ? (b.x < 0 ? half : -half) : b.label==='south' ? Math.PI : 0)
  if (b.label==='windows') return windows(m,length,art,b.x>0,group)
  if (b.label==='glass') {
    const count = Math.ceil(length / 2.7)
    for (let i=0; i<=count; i++) {
      m.block((i/count-.5)*length,CEILING/2,0,.065,CEILING,.11,metal,'trim')
    }
    for (const y of [.06,3.37]) m.block(0,y,0,length,.114,.11,metal,'trim')
    m.block(0,3.86,0,length,.79,.14,wall,'trim')
    m.plane(0,1.7,0,length,3.28,'#95b9cd','glass')
    for (const y of [1.13,1.21]) m.plane(0,y,.001,length,.04,'#e1f0ed','glass')
    return
  }
  m.block(0,CEILING/2,0,length,CEILING,.14,b.label==='kitchen' ? '#cfdbce' : wall,'trim')
  for (const sign of [-1,1]) {
    m.block(0,.055,sign*.08,length,.11,.033,'#766f6b','trim')
    m.block(0,CEILING-.04,sign*.08,length,.08,.045,'#c2b9b0','trim')
  }
}

export function poster(o: SetBuilder, art: Art, which: number) {
  o.block(0,0,0,.695,1.025,.044,'#393630','trim')
  o.block(0,0,.026,.659,.99,.016,'#f2ede0','trim')
  o.print(0,0,.036,.551,.854,art.map['poster'+which])
}

function landscape(o: SetBuilder, art: Art) {
  o.block(0,0,0,1.784,1.146,.046,'#624c41','trim')
  o.block(0,0,.02,1.704,1.071,.014,'#e8ddc7','trim')
  o.block(0,0,.028,1.48,.89,.006,'#9e9688','trim')
  o.print(0,0,.033,1.452,.864,art.map.postcard)
}

export function whiteboard(o: SetBuilder, art: Art) {
  o.bevel(0,0,0,2.58,1.418,.065,.028,'#a5a4a0','trim')
  o.block(0,0,.033,2.512,1.34,.028,'#ebece7','trim')
  o.block(0,-.686,.094,1.146,.042,.154,'#979898','trim')
  for (const [i,color] of ['#3b536a','#364e3a','#a94839'].entries()) {
    o.rod([.2-i*.181,-.655,.134],[.32-i*.181,-.655,.134],.02,color,'trim')
  }
  for(let j=0;j<2;j++) {
    const plan=o.at(-.81+.51*j,.019,.058)
    plan.block(0,.41,0,.285,.02,.004,j===0 ? '#455e83' : '#9f5841','trim')
    for(let k=0;k<4;k++) {
      plan.at(.05*Math.sin(j+k),.229-k*.189,0,0,0,.083*Math.cos(k*24)).block(0,0,0,.164,.152,.007,
        ['#8fb2c2','#fcdf84','#e7aa75','#f9df94'][(j+k)%4],'trim')
    }
  }
  o.print(.638,.364,.05,.719,.397,art.map.calendar)
  o.print(.32,-.186,.05,.277,.362,art.map.sheet)
  o.print(.739,-.168,.05,.283,.372,art.map.sheet)
}

export function sign(s: SetBuilder, art: Art, message: string, width = 1.34) {
  s.block(0,0,0,width+.04,width/4+.04,.042,'#c9c8bf','trim')
  s.print(0,0,.023,width,width/4,art.map[message])
}

export function noticeboard(s: SetBuilder, art: Art, width: number) {
  s.block(0,0,0,width,1.02,.056,'#826649','trim')
  s.block(0,0,.028,width-.072,.949,.026,'#b78b63','trim')
  const count=Math.floor((width-.12)/.282)
  for (let i=0; i<count; i++) {
    const note = s.at((i-(count-1)/2)*.278,.15+Math.sin(i*2.39)*.066,.046,0,0,Math.sin(i)*.09)
    note.print(0,0,0,.213,.294,art.map.sheet)
    note.ball(.016,.124,.001,.023,.023,.016,'#b4452e','trim')
    if (i%3===1) {
      note.block(.033,-.384,0,.198,.194,.007,'#97b4bd','trim')
    } else {
      note.block(-.023,-.306,0,.155,.133,.007,i%3===0 ? '#eac590' : '#f4db83','trim')
      note.block(.021,-.407,.005,.147,.124,.009,'#f9f6e8','trim')
    }
  }
}

function entry(s: SetBuilder, width: number, title: string, art: Art) {
  const copy = title==='COPY ROOM'
  const bottom = copy ? 3.34 : 3.705
  s.block(0,(CEILING+bottom)/2,0,width,CEILING-bottom,.14,copy?'#163948':wall,'trim')
  s.block(0,bottom,0,width,.056,.19,metal,'trim')
  for (const side of [-1,1]) {
    const casing = copy ? '#b45b33' : metal
    s.block(side*(width/2-.018),bottom/2,0,.087,bottom,.185,casing,'trim')
    s.block(side*(width/2-.018),bottom/2,.104,.04,bottom,.022,copy ? '#ffc669' : '#797570',copy?'light':'trim')
    if (copy) {
      const door = s.at(side*1.68,0,-.792,-side*half+.054*side)
      door.bevel(0,1.65,0,1.56,3.3,.088,.008,'#b78052','oak')
      door.block(0,.225,.048,1.53,.42,.011,'#908b84','trim')
      door.block(-side*.628,1.048,.051,.138,.315,.031,'#797c80','trim')
      door.block(-side*.626,1.078,.091,.054,.054,.105,'#bbbcb9','trim')
      door.block(-side*.56,1.078,.153,.185,.032,.041,'#dddcd6','trim')
    }
  }
  if(copy)s.block(0,bottom+.028,.104,width,.051,.022,'#ffc669','light')
  else sign(s.at(0,(CEILING+bottom)*.5,.084),art,title,1.46)
}

export function clock(m: SetBuilder) {
  m.at(0,0,0,0,half).can(0,0,0,.245,.062,metal,1,24,'trim')
  m.at(0,0,.035,0,half).can(0,0,0,.215,.016,'#fffdef',1,24,'trim')
  for (let i=0;i<12;i++) m.at(0,0,.048,0,0,i*Math.PI/6).block(0,.178,0,.012,.039,.006,metal,'trim')
  m.rod([0,0,.051],[-.107,.016,.051],.018,metal,'trim')
  m.rod([0,0,.052],[.157,-.033,.052],.013,metal,'trim')
  m.rod([0,0,.055],[.041,-.164,.055],.007,'#cb452f','trim')
}

export function lobbyDoor(s: SetBuilder, art: Art) {
  s.block(0,1.43,0,1.914,2.86,.052,metal,'trim')
  for (const side of [-1,1]) {
    s.block(side*.453,1.43,.03,.869,2.69,.038,'#535762','trim')
    s.block(side*.453,1.74,.056,.741,1.87,.016,'#778996','trim')
    s.block(side*.453,.72,.069,.741,.077,.028,metal,'trim')
    s.block(side*.13,1.15,.101,.028,.46,.039,'#d8d7d4','trim')
  }
  sign(s.at(0,3.09,.097),art,'EXIT',.78)
}

function stairRails(s: SetBuilder) {
  for(const x of [13.588,19.412]) {
    const side=s.at(x,0,1.4)
    for(let j=0;j<=4;j++) {
      const z=.4*j, y=.16*j
      if (j<4) {
        side.at(0,.5+y+.08,z+.2,half).plane(0,0,0,.393,.929,'#73929c','glass')
        side.block(0,y+.079,z+.2,.067,.157,.395,metal,'trim')
      }
      if (j%2===0) {
        side.can(0,(y+.951)/2,z,.026,y+.951,'#818182',1,10,'trim')
        side.can(0,.036,z,.047,.072,metal,1,10,'trim')
      }
    }
    side.rod([0,.956,0],[0,1.596,1.6],.045,metal,'trim')
    side.at(0,.956+DAIS*.5,.8,0,half-Math.atan(.4)).can(0,0,0,.038,1.744,'#c1b6ab',1,12,'trim')
  }
}

// Ground floor door trims. The piers and lintels are solid boxes built
// together with the two Warehouse shafts, including the office-facing one.
export function groundLift(door:SetBuilder,art:Art,accent:string){
  const steel='#8e9292'
  for(const side of [-1,1]){
    door.block(side*(LIFT_OPENING+.006)/2,LIFT_HEADER/2,LIFT_REVEAL/2,.031,LIFT_HEADER,LIFT_REVEAL,steel,'trim')
    door.block(side*(LIFT_OPENING/2+.042),1.494,LIFT_REVEAL+.009,.084,2.988,.032,accent,'trim')
  }
  door.block(0,LIFT_HEADER-.015,LIFT_REVEAL/2,LIFT_OPENING,.03,LIFT_REVEAL,steel,'trim')
  door.block(0,LIFT_HEADER-.036,.257,2.071,.015,.065,'#fff1d9','light')
  door.block(0,.016,LIFT_REVEAL/2,LIFT_OPENING,.032,LIFT_REVEAL,'#999e9e','trim')
  for(let i=0;i<4;i++)door.block(0,.035,.121+i*.068,LIFT_OPENING,.008,.013,metal,'trim')
  door.block(0,.005,LIFT_REVEAL+.094,LIFT_OPENING,.008,.097,accent,'trim')
  elevator(door,art,1,LIFT_REVEAL)
  door.block(0,3.055,LIFT_REVEAL+.021,2.549,.126,.076,accent,'trim')
}

export function architecture(group: Group, art: Art) {
  const s = new SetBuilder()
  ground(group,art,-9,-13.6,21,18,0,0)
  ground(group,art,11,3,21,18,DAIS,DAIS)
  ground(group,art,8,9.5,11,15.5,0,DAIS)
  s.block(16,.315,10.5,10,.63,15,'#7b7165','trim')
  for (const item of BOXES.slice(0,WING_START)) {
    if (item.kind==='wall') wallSegment(s,item,art,group)
    if (item.label==='step') {
      const top = item.y + item.h / 2
      s.block(item.x,item.y-.025,item.z,item.w,item.h-.05,item.d,'#8d5741')
      // Split the tread and its brass edge at the seam, both flush at top.
      s.block(item.x,top-.025,item.z+.0165,item.w,.05,item.d-.033,'#325865')
      s.block(item.x,top-.025,item.z-item.d/2+.01,item.w,.05,.046,'#e6c282')
      const riser=s.at(item.x,top-.075,item.z-.204,Math.PI)
      riser.plane(0,0,0,item.w,.047,'#452e2b','trim')
      for(const side of [-1,1])riser.plane(side*2.23,0,.002,1.03,.022,'#ffde96','light')
    }
  }
  for (const z of [9.5,15.5]) {
    s.at(9.5,.32,z,0,0,Math.atan2(.64,3)).block(0,-.339,0,3.07,.68,.027,'#716962','trim')
    s.at(9.5,.32,z,0,0,Math.atan2(.64,3)).block(0,.002,0,3.07,.015,.11,'#d1b185','trim')
  }
  for (const z of [9.3,15.69]) s.block(11,DAIS+.05,z,.13,.1,.37,metal,'trim')
  stairRails(s)

  const roof = new Mesh(new PlaneGeometry(30,31.6),art.ceiling)
  roof.name = 'Acoustic tile'
  roof.position.set(6,CEILING,2.2)
  roof.rotation.x = half
  group.add(roof)
  for (let i=0; i<9; i++) for (let j=0; j<10; j++) {
    const x = -9+(i*4+2)*30/36, z = -13.6+(j*4+2)*31.6/40
    if ((i + j) % 4 === 1) {
      s.block(x,CEILING-.008,z,.79,.017,.73,'#807c79','trim')
      for (let k=0; k<6; k++) {
        s.block(x,CEILING-.019-.004*k,z,.72-k*.098,.007,.67-k*.097,k%2===0 ? '#cdc8c6' : '#837d7b','trim')
      }
    } else {
      s.block(x,CEILING-.006,z,1.65,.012,.782,'#c1baba','trim')
      s.block(x,CEILING-.014,z,1.589,.006,.735,'#f7f1e8','light')
      s.block(x,CEILING-.018,z,1.534,.005,.698,'#fffefa','light')
    }
  }
  // The service bulkheads line up with the glass bays. Leave headroom on
  // the desk, pallet and conference routes, including at the apex of a jump.
  for (const x of [-5.25,7.5]) {
    s.block(x,CEILING-.052,2.2,.54,.104,31.6,'#cbc3bf','trim')
    s.block(x,CEILING-.106,2.2,.515,.012,31.6,'#bfb8b3','trim')
  }
  for (const z of [9.65,1,-6]) {
    s.block(1.125,CEILING-.05,z,12.75,.1,.38,'#c8bdb7','trim')
    s.block(1.125,CEILING-.101,z,12.75,.012,.341,'#b5aaa5','trim')
  }
  entry(s.at(0,0,-6),3.5,'COPY ROOM',art)
  entry(s.at(16.5,0,-6,Math.PI),5.8,'RECEIVING',art)
  entry(s.at(16.5,0,3,Math.PI),5.8,'CONFERENCE',art)
  entry(s.at(11,0,12.5,half),6,'FRONT OFFICE',art)
  sign(s.at(16.5,3.04,-13.48),art,'BREAK ROOM')
  // Continue the mural around the printer. Both exits remain neutral so
  // this landmark works in either direction on the two bonus shifts.
  const press=s.at(0,0,-13.595)
  press.plane(0,2.135,0,2.28,4.07,'#1d5260','trim')
  for(const side of [-1,1]){
    for(const [i,tint] of ['#e8583b','#ffbb57','#fff5d8','#66cabe'].entries()){
      press.plane(side*(1.22+i*.16),2.135,.002,.16,4.07,tint,'trim')
    }
  }
  noticeboard(s.at(3.24,1.62,-13.54),art,2.26)
  s.print(7.77,2.132,-13.579,6.42,4.07,art.map.coffeeMural)
  // Slatted walnut at the coffee station carries the stripe around the clock.
  s.plane(14.045,2.13,-13.584,2.64,4.06,'#5e3e31','trim')
  s.plane(17.413,3.325,-13.584,4.124,1.67,'#5e3e31','trim')
  for(let i=0;i<53;i++) {
    const x=12.79+i*.127
    const bottom=x>15.34 ? 2.49 : .10
    s.plane(x,(4.16+bottom)/2,-13.571,.098,4.16-bottom,i%3===0?'#ac7051':'#a46a49','trim')
    s.plane(x-.049,(4.16+bottom)/2,-13.569,.013,4.16-bottom,'#d09165','trim')
  }
  for(const [i,tint] of ['#e8583b','#ffbb57','#fff5d8','#66cabe'].entries())
    s.plane(13.97+i*.22,2.13,-13.553,.221,4.06,tint,'trim')
  noticeboard(s.at(10.91,1.87,-6.11,Math.PI),art,1.95)
  for(const [x,y,z,direction] of [[12.738,1.816,-6.118,-1],[9.942,1.754,17.878,1]]) {
    const guide=s.at(x,y,z,Math.PI)
    guide.block(0,0,0,1.639,.442,.039,'#d1cdc2','trim')
    guide.label(0,0,.023,1.596,.396,art.signs[direction<0?'←  WAREHOUSE':'WAREHOUSE  →'])
  }
  noticeboard(s.at(10.24,1.92,-5.89),art,2.26)
  const frontElevator=s.at(OFFICE_DOOR.x,0,OFFICE_DOOR.z,Math.PI)
  groundLift(frontElevator,art,'#d4ac74')
  frontElevator.block(0,3.563,LIFT_REVEAL+.036,2.01,.543,.038,'#beb7ad','trim')
  frontElevator.label(0,3.563,LIFT_REVEAL+.057,1.964,.491,art.signs.lift)
  sign(s.at(-7.09,2.17,-5.891),art,'SUPPORT')
  s.print(-3.50,2.14,-5.913,3.5,4.08,art.map.paperPlane)
  s.print(4.175,2.14,-5.913,4.85,4.08,art.map.press)
  clock(s.at(3.19,2.29,-5.877))
  clock(s.at(14.3,2.53,-13.48))
  poster(s.at(-3.45,1.91,-6.1,Math.PI),art,0)
  poster(s.at(4.8,1.86,-6.1,Math.PI),art,1)
  poster(s.at(11.85,1.83,-13.49),art,2)
  poster(s.at(8.7,1.83,-6.11,Math.PI),art,3)
  landscape(s.at(15.763,2.38,17.888,Math.PI),art)
  whiteboard(s.at(19.121,2.321,17.89,Math.PI),art)
  group.add(s.finish('Office shell',art.materials))
}

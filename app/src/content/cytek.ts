import {Frustum,Group,Matrix4,Mesh,MeshLambertMaterial,PlaneGeometry,type PerspectiveCamera,type Vector3} from 'three'
import {SetBuilder,type UV} from './geometry'
import {employee} from './staff'
import {fixture,keyboard,monitor,mug,officeChair,pencils,phone,plant,potted,softSeat,stack,taskChair,vaultMat,worktop} from './furniture'
import {clock} from './architecture'
import {CYTEK_BOXES,CYTEK_SEATS,EAST_DOORS,HANDOUTS} from './cytekLayout'
import {FADI_CALL,syllables} from './fadiCall'
import {cytekArt,cytekCarpet} from './cytekArt'
import {cytekShell} from './cytekShell'
import {addEastWing} from './cytekEast'
import {createPaperPhysics} from './paperPhysics'
import {fadeShadows} from './lighting'
import type {Art} from './finishes'
import type {Shift} from '../game/shift'
import type {Box} from '../game/types'

const half=Math.PI/2,pi=Math.PI
const ink='#203640',slate='#405961',gold='#deb672',walnut='#965e40',oak='#c89969',paper='#f2eee5'

function reception(a:SetBuilder,labels:SetBuilder,art:Art,brand:UV){
  const w=4.8
  a.bevel(0,.713,0,w,.094,.94,.033,paper)
  a.block(0,.346,-.031,w-.116,.641,.82,walnut,'oak')
  a.block(0,.058,0,w-.18,.115,.82,ink)
  a.block(0,.151,-.437,w-.16,.019,.015,'#ffe9aa','light')
  for(let i=-26;i<=26;i++)a.block(i*.087,.407,-.463,.058,.516,.064,oak,'oak')
  a.bevel(0,.405,-.5,1.69,.453,.073,.026,gold)
  labels.at(259,.405,3.46,pi).label(0,0,0,1.64,.41,brand)
  const top=a.at(0,.76,0)
  vaultMat(top,.94)
  monitor(top.at(1.66,0,-.12),art,2)
  keyboard(top.at(1.66,0,.216),art)
  phone(top.at(2.137,0,.178,-.26))
  stack(top.at(-1.415,0,-.034,-.18),art,.042)
  pencils(top.at(-1.866,0,.153))
  plant(top.at(-2.167,0,-.06))
  for(let i=0;i<3;i++){
    const card=top.at(-1.512+i*.161,.01,-.278,i*.08)
    card.block(0,0,0,.113,.012,.157,paper)
    card.at(0,.007,0,0,-half).label(0,0,0,.107,.15,art.signs.badge)
  }
}

function workstation(a:SetBuilder,b:Box,art:Art){
  const off=b.label==='analyst'?-1.64:0
  const id=Math.round(b.x+b.z)
  worktop(a,b.w,b.d,b.h,id%2?1:-1,id%3)
  const desk=a.at(off,b.h,0)
  for(const s of [-1,1])monitor(desk.at(s*.327,0,-.15,-s*.16),art,(id+2*s+(s>0?1:0))%4)
  keyboard(desk.at(0,0,.236),art)
  mug(desk.at(-.551,0,.223,.42),id%2?'#dfb35a':'#ecebd7')
  if(off){
    vaultMat(a.at(0,b.h,0),b.d)
    const end=a.at(-off,.76,0)
    stack(end.at(.065,0,.081,.21),art,.091)
    pencils(end.at(-.253,0,-.146))
    phone(end.at(.348,0,-.052,.32))
    // A felt pinboard backs just the occupied end of each hot desk.
    desk.block(0,.182,-.388,1.42,.365,.052,'#69938c','fabric')
    for(const x of [-.67,.67])desk.block(x,.159,-.392,.036,.392,.081,slate)
    desk.at(.36,.18,-.417,pi,0,.14).print(0,0,0,.18,.234,art.map.sheet)
    desk.at(-.32,.18,-.417,pi,0,-.075).print(0,0,0,.281,.165,art.map.postcard)
  }else{
    stack(desk.at(.939,0,.138,.18),art,.037)
    phone(desk.at(-.97,0,-.058,-.27))
    if(b.w>3)plant(desk.at(1.565,0,-.127))
  }
}

function meeting(a:SetBuilder,art:Art){
  // Keep the centre of the oak table clear between the two place settings.
  for(const x of [-2.19,0,2.19]){
    a.bevel(x,.046,0,.77,.078,1.48,.031,ink)
    a.bevel(x,.382,0,.547,.65,1.16,.037,walnut,'oak')
    a.block(x,.143,0,.551,.022,1.17,gold)
  }
  a.bevel(0,.685,0,6.22,.07,1.88,.029,walnut,'oak')
  a.bevel(0,.729,0,6.4,.062,2,.026,'#d2a576','oak')
  for(const s of [-1,1]){
    a.block(0,.761,.41*s,6.34,.003,.008,'#916841','oak')
    a.block(0,.695,.97*s,6.29,.012,.013,gold)
    const edge=a.at(0,.76,s*.692,s===1?0:pi)
    for(const [i,x] of [-2.25,0,2.25].entries()){
      const place=edge.at(x,0,0)
      place.bevel(0,.005,0,.826,.009,.479,.004,'#51635f','fabric')
      if((i===0)===(s>0)){
        const pc=place.at(0,.012,-.059,.055)
        pc.bevel(0,.01,0,.407,.021,.268,.009,'#afb5b5')
        pc.at(0,.021,-.035,0,-half).print(0,0,0,.368,.131,art.map.keyboard)
        pc.block(0,.021,.076,.119,.002,.067,'#8f9596')
        const lid=pc.at(0,.021,-.122,0,-.192)
        lid.bevel(0,.132,0,.41,.274,.017,.008,ink)
        lid.print(0,.132,.01,.38,.241,art.map['screen'+(i+1)])
        lid.block(0,.137,-.011,.047,.043,.008,'#c1c9c7')
      }else{
        const notes=place.at(-.09,.012,.007,i*.065-.06)
        notes.block(0,.012,0,.245,.024,.321,s>0?'#d8a154':'#a9684d')
        notes.at(0,.0245,0,0,-half).print(0,0,0,.222,.302,art.map.sheet)
        notes.rod([.208,.009,.09],[.184,.009,-.066],.012,ink)
      }
      mug(place.at(.544,.001,-.066,.54),i===1?'#d1a464':paper)
    }
  }
  for(const x of [-1.094,1.094]){
    a.bevel(x,.763,0,.452,.012,.126,.006,'#715135')
    a.block(x,.77,0,.368,.004,.096,'#494745')
    for(const s of [-1,1])a.block(x+s*.156,.775,0,.026,.006,.053,'#ece6d7')
  }
}

function galley(a:SetBuilder){
  a.block(0,.408,0,3.02,.788,.89,'#637c70','oak')
  a.block(0,.071,0,2.86,.139,.86,ink)
  a.bevel(0,.858,0,3.2,.104,1.03,.022,paper)
  for(const s of [-1,1]){
    const row=a.at(0,0,0,s<0?pi:0)
    for(let i=-2;i<=2;i++){
      const front=row.at(i*.588,.459,.445)
      front.block(0,0,0,.576,.68,.04,'#739589','oak')
      front.block(0,.218,.036,.169,.022,.036,gold)
    }
  }
  plant(a.at(1.311,.91,.038))
  const bowl=a.at(-1.192,.91,.046)
  bowl.can(0,.073,0,.104,.14,'#eed8b6',2.09,24)
  for(let i=0;i<7;i++)bowl.orb(Math.cos(i)*.108,.15+(i%3)*.026,Math.sin(i)*.108,.133,.13,.13,['#b85034','#b4ad51','#eb9d34'][i%3])
}

function cases(a:SetBuilder,w:number,h:number){
  a.block(0,.048,0,w-.113,.096,.641,slate)
  a.block(0,h/2,0,w-.069,h-.114,.704,walnut,'oak')
  a.block(0,h-.039,0,w,.078,.807,oak,'oak')
  const n=Math.round(w/.62)
  for(let i=0;i<n;i++){
    const front=a.at(((i+.5)/n-.5)*w,h*.5,.37)
    front.block(0,0,0,w/n-.016,h-.157,.043,oak,'oak')
    front.block(0,h*.178,.036,.169,.023,.041,ink)
  }
}

function teaCounter(a:SetBuilder,labels:SetBuilder,teaLabel:UV,art:Art){
  cases(a,4.16,.855)
  a.bevel(0,.89,0,4.16,.07,.82,.016,'#e8ddca')
  a.block(0,1.281,-.391,4.16,.71,.041,'#b7b2a7')
  for(let row=0;row<4;row++)for(let j=-5;j<=5;j++){
    a.block(j*.378,1.022+row*.178,-.366,.37,.17,.012,row%2?'#edebe2':'#e2e3d8')
  }
  const top=a.at(0,.925,0)
  // A glazed kettle with a brass lid, arch handle and open whistling spout.
  const pot=top.at(-1.42,0,.037,.78)
  const jade='#197568',bronze='#d4a358'
  pot.contact(0,0,0,.622,.565)
  pot.can(0,.021,0,.177,.042,ink,1,20)
  pot.loft([[.038,.157,.157],[.062,.19,.19],[.12,.202,.202],
    [.194,.18,.18],[.247,.124,.124],[.26,.082,.082]],jade,22)
  pot.can(0,.07,0,.194,.009,bronze,1,22)
  pot.can(0,.264,0,.114,.031,bronze,.69,20)
  pot.can(0,.289,0,.022,.035,ink,1.28,12)
  pot.orb(0,.309,0,.084,.037,.069,walnut)
  pot.wire([[-.154,.21,0],[-.173,.317,0],[-.112,.439,0],[0,.465,0],
    [.112,.439,0],[.173,.317,0],[.154,.21,0]],.017,ink,18,6)
  pot.wire([[-.11,.437,0],[0,.465,0],[.11,.437,0]],.025,walnut,10,8)
  const spout=pot.at(.13,.139,0,0,0,-.838)
  spout.can(0,.1,0,.067,.22,jade,.44,16)
  spout.can(0,.207,0,.036,.02,bronze,1,16)
  spout.can(0,.218,0,.027,.005,ink,1,14)
  // The tray raises the saucer to the existing pickup height.
  const tray=top.at(-.92,0,.134)
  tray.bevel(0,.041,0,.386,.082,.336,.023,walnut,'oak')
  tray.can(0,.091,0,.086,.02,paper,1.21,20)
  tray.can(0,.101,0,.104,.004,bronze,1,20)
  const tin=top.at(-.51,0,.083,.42)
  tin.bevel(0,.144,0,.26,.288,.172,.011,'#134d45')
  tin.bevel(0,.29,0,.265,.029,.177,.009,bronze)
  labels.at(-.51,.925,.083,.42).label(0,.145,.088,.242,.272,teaLabel)
  // Wrapped tea bags beside the tin.
  for(let i=0;i<3;i++){
    const sachet=top.at(-.59+.054*i,.007,.271,.14*i)
    sachet.block(0,.006*i,0,.085,.009,.106,i===1?jade:paper)
    sachet.block(0,.006*i+.005,.029,.074,.002,.014,bronze)
  }
  const sink=top.at(.406,0,.043)
  sink.bevel(0,.011,0,.84,.022,.505,.01,'#a4acad')
  sink.bevel(0,.024,0,.76,.014,.434,.006,'#667379')
  sink.can(0,.034,0,.053,.007,'#c6c9c4')
  sink.wire([[0,0,-.317],[0,.237,-.317],[0,.326,-.219],
    [0,.326,-.086],[0,.263,-.04]],.023,'#a0a8ab',14,7)
  const oven=top.at(1.541,0,.015)
  oven.bevel(0,.202,0,.817,.405,.536,.034,'#dddfd9')
  oven.block(-.075,.211,.269,.586,.321,.016,ink)
  oven.block(.304,.211,.269,.113,.314,.019,slate)
  oven.print(.304,.306,.282,.102,.061,art.map.countdown)
  oven.wire([[.162,.083,.276],[.162,.1,.32],[.162,.31,.32],[.162,.329,.276]],.018,'#c2c5c4')
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)oven.block(.27+i*.034,.116+j*.048,.283,.025,.022,.01,paper)
  plant(top.at(.975,0,-.118))
}

function teaCup(a:SetBuilder){
  a.contact(0,0,0,.203,.177)
  a.can(0,.008,0,.037,.016,paper,1,18)
  a.loft([[.009,.036,.036],[.031,.051,.051],[.091,.059,.059],[.112,.061,.061]],'#fff7df',20)
  a.can(0,.113,0,.062,.005,gold,1,20)
  a.can(0,.116,0,.055,.002,'#b45c14',1,20)
  a.wire([[-.047,.082,0],[-.086,.096,0],[-.099,.075,0],[-.081,.048,0],[-.045,.038,0]],.008,paper,10,6)
  // The bag sits just under the surface. Its string runs over the rim to a folded paper tag.
  const bag=a.at(.016,.118,.011,-.44)
  bag.block(0,0,0,.036,.002,.044,'#d49545')
  bag.block(0,.001,.014,.035,.002,.005,'#ecc891')
  a.wire([[.018,.12,.025],[.038,.125,.04],[.048,.12,.048],[.055,.073,.049]],.0017,'#fff6ce',7,4)
  const tag=a.at(.056,.061,.05,.8,0,.093)
  tag.block(0,0,0,.043,.045,.004,'#155b4d')
  tag.block(0,-.012,0,.043,.006,.006,gold)
  tag.at(0,.005,0,0,0,.6).orb(0,0,0,.013,.023,.008,'#e9ce78')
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


function mezzanine(a:SetBuilder,b:Box,art:Art){
  const {w,d,h}=b
  switch(b.label){
    case 'platform':
      // Only the oak cap reaches walking height. Its west edge butts
      // against the last stair, which is level with the landing.
      a.block(0,(h-.206)/2,0,w,h-.206,d,'#b89773','oak')
      for(let i=-24;i<=24;i++)a.block(i*.16,1.305,-d/2,.098,2.61,.074,walnut,'oak')
      a.block(0,h-.127,0,w,.158,d+.024,ink)
      a.block(0,h-.024,0,w,.048,d+.031,'#d4b994','oak')
      a.block(0,h-.263,-d/2-.042,w,.028,.048,'#ffdaa0','light')
      break
    case 'deckStep':
      a.block(0,(h-.07)/2,0,w,h-.07,d,'#9c856b','oak')
      a.block(-.005,h-.035,0,w+.01,.07,d+.012,'#e4c19d','oak')
      a.block(-.254,h-.075,0,.012,.028,d-.05,'#eed3a1','light')
      break
    case 'guard':{
      const side=a.at(0,0,0,w>d?0:half),length=Math.max(w,d)
      side.plane(0,.47,0,length,.935,'#bbd7d6','glass')
      side.block(0,.98,0,length,.082,.108,walnut,'oak')
      side.block(0,.047,0,length,.094,.094,ink)
      const count=Math.ceil(length/1.21)
      for(let i=0;i<=count;i++)side.block(length*(i/count-.5),.49,0,.053,.98,.053,ink)
      break
    }
    case 'library':
      cases(a,w,.693)
      a.block(0,1.21,-.344,w,1.04,.084,walnut,'oak')
      for(const y of [1.23,1.751])a.block(0,y,0,w,.061,d,oak,'oak')
      for(let i=-3;i<=3;i++)a.block(i*1.017,1.21,0,.074,1.068,d,oak,'oak')
      for(let i=0;i<6;i++){
        const shelf=a.at((i-2.5)*1.017,i%2?.695:1.261,.2)
        for(let j=0;j<8;j++){
          const book=shelf.at((j-3.5)*.108,0,0)
          const high=.316+.087*Math.cos(i*j+2)
          book.block(0,high/2,0,.097,high,.283,[ink,slate,'#91755a','#bab09e'][j%4])
          book.block(0,high*.762,.146,.074,.022,.017,paper)
        }
        if(i%3===1)stack(a.at((i-2.5)*1.017,i%2?1.267:.695,.125),art,.17)
      }
      break
  }
}

function printRoom(s:SetBuilder,a:SetBuilder,art:Art,b:Box){
  const {x,z,w,h,d}=b
  if(b.label==='phone'){
    const shelf=a.at(0,0,0,half)
    cases(shelf,d,.887)
    phone(shelf.at(0,.887,.074,-.12))
    pencils(shelf.at(-.509,.887,-.128))
    stack(shelf.at(.387,.887,.103,.27),art,.069)
    return
  }
  if(b.label==='copier'){
    fixture(a.at(0,0,0,half),{...b,label:'printer',x:0,z:0,w:d,d:w},art)
    return
  }
  if(b.label==='files'){
    cases(a.at(0,0,0,half),d,h)
    for(const k of [-3.66,-.76,2.98])plant(a.at(0,h,k))
    stack(a.at(.08,h,1.64,.3),art,.21)
    return
  }
  if(b.label==='supply'){
    fixture(a.at(0,0,0,pi),{...b,x:0,z:0},art)
    return
  }
  fixture(s,{...b,x,z},art)
}

// Split-runs and CCTV can face either way through the partition. Test the
// world-space furniture batches against the camera and both real openings.
// A side of the room is never hidden based on the active objective alone.
function furnitureVisibility(groups:Group[]){
  const view=new Frustum(),vp=new Matrix4()
  const pieces=groups.flatMap(group=>group.children).filter(part=>part instanceof Mesh).map(part=>{
    const geometry=part.geometry
    geometry.computeBoundingBox()
    const bounds=geometry.boundingBox!.clone()
    if(part.castShadow){
      // Include the directional shadow, as in the main office.
      bounds.max.x+=.61*bounds.max.y
      bounds.min.z-=.38*bounds.max.y
      bounds.min.y=0
    }
    return {part,bounds:bounds.expandByScalar(.13)}
  })
  return (camera:PerspectiveCamera)=>{
    view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const {x,z}=camera.position
    let left=-Infinity,right=Infinity
    for(const {normal:n,constant} of view.planes){
      const edge=-constant-n.x*289-Math.max(0,n.y*5.8)
      if(n.z>1e-6)left=Math.max(left,edge/n.z-.13)
      if(n.z< -1e-6)right=Math.min(right,edge/n.z+.13)
    }
    for(const {part,bounds} of pieces){
      const {min,max}=bounds
      part.visible=view.intersectsBox(bounds)
      if(!part.visible||(x-289)*(min.x-289)>=0||(x-289)*(max.x-289)>=0)continue
      const u=(289-x)/(min.x-x),v=(289-x)/(max.x-x)
      const lo=Math.max(left,z+Math.min(u*(min.z-z),v*(min.z-z)))
      const hi=Math.min(right,z+Math.max(u*(max.z-z),v*(max.z-z)))
      part.visible=hi>=lo&&EAST_DOORS.some(([start,end])=>lo<end+.13&&hi>start-.13)
    }
  }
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
  president(m,art)
  cytekShell(m,screens,uv,art)
  // Keep furniture in regional batches so the renderer can cull whole
  // rooms. The tiny labels, contacts and illuminated parts are shared.
  const regions=Array.from({length:6},()=>m.part({shareDetails:true}))
  const zone=(x:number,z:number)=>regions[(z<14?0:z<27?2:4)+(x<264?0:1)]
  for(const b of CYTEK_BOXES){
    const {x,z,w,d,h}=b,base=b.y-h/2
    const s=zone(x,z),a=s.at(x,base,z)
    switch(b.label){
      case 'reception':reception(a,screens,art,uv.brand);break
      case 'analyst':case 'pod':case 'private':
        workstation(b.label==='analyst'&&z===24?a.at(0,0,0,pi):a,b,art);break
      case 'boardroom':meeting(a,art);break
      case 'signingDesk':{
        const desk=a.at(0,0,0,half)
        worktop(desk,d,w,h,1)
        const top=desk.at(0,h,0)
        top.block(0,.006,0,1.01,.012,.574,'#486061','fabric')
        top.rod([.302,.016,.071],[.282,.016,-.116],.014,gold)
        stack(top.at(-.779,0,.17,.13),art,.069)
        pencils(top.at(-.93,0,-.227))
        mug(top.at(.72,0,.118),paper)
        break
      }
      case 'sideboard':{
        const base=a.at(0,0,0,-half)
        cases(base,d,h)
        for(const p of [-2.51,2.51])plant(base.at(p,h,0))
        for(let j=0;j<4;j++)mug(base.at(.397*j,h,.139),paper)
        stack(base.at(-1.14,h,0),art,.128)
        break
      }
      case 'phone':case 'copier':case 'files':case 'sorter':case 'supply':printRoom(s,a,art,b);break
      case 'sofa':softSeat(a.at(0,0,0,z===6||z===12.8||z>35?pi:0));break
      case 'lowTable':
        a.bevel(0,h-.035,0,w,.07,d,.029,oak,'oak')
        for(const k of [-.706,.706])a.block(k,.17,0,.12,.34,.641,ink)
        stack(a.at(.126,h,0,.23),art,.048)
        plant(a.at(-.638,h,0))
        break
      case 'plant':potted(a);break
      case 'lunch':fixture(s,b,art);break
      case 'guest':taskChair(a,2);break
      case 'backsplash':a.block(0,h/2,0,w,h,d,'#e1d5c0','trim');break
      case 'island':galley(a);break
      case 'brewer':teaCounter(a.at(0,0,0,-half),screens.at(x,0,z,-half),uv.tea,art);break
      case 'uppers':case 'fridge':
        fixture(s.at(x,0,z,-half),{...b,x:0,z:0,w:d,d:w},art)
        break
      case 'library':case 'platform':case 'deckStep':case 'guard':mezzanine(a,b,art);break
    }
  }
  for(const {x,y,z,facing,id} of CYTEK_SEATS){
    if(x>289)continue
    const chair=zone(x,z).at(x,y,z,facing)
    if(x>269&&z>28&&z<34)officeChair(chair,'#654f42',true)
    else taskChair(chair,id)
  }
  for(const z of [37.63,40.37]){
    const rail=m.at(260,0,z)
    for(let i=0;i<=14;i++)rail.block(i*.5,.466+i*.2,0,.043,.934,.053,ink)
    rail.at(3.5,2.348,0,0,0,Math.atan(.4)).block(0,0,0,7.611,.076,.098,oak,'oak')
  }
  // Only the loose top sheets move. The two report stacks are batched
  // with the table, well inside its ends and clear of laptops and mugs.
  for(const {desk,x,z,yaw,height} of HANDOUTS){
    stack(zone(x,z).at(x,desk.y+desk.h/2,z,yaw),art,height)
  }
  const flutter=createPaperPhysics(room,art,HANDOUTS,'slide')
  const labels={...art.materials,signage:display}
  const furniture=regions.map((region,i)=>region.finish('Cytek · furniture '+i,art.materials))
  room.add(m.finish('Cytek · interior',art.materials),screens.finish('Cytek · graphics',labels))
  const papers=new SetBuilder()
  papers.at(257.428,.853,30.876,half,-half).label(0,0,0,.265,.353,uv.report)
  const printout=papers.finish('Incident response report',labels)
  papers.at(282.45,.776,31,half,-half).label(0,0,0,.265,.353,uv.report)
  const contract=papers.finish('Signature copy',labels)
  teaCup(papers)
  const tea=papers.finish('Fadi’s tea',art.materials)
  tea.rotation.y=-half
  room.add(printout,contract,tea)
  const east=addEastWing(room,art,uv,display,furniture)
  room.add(...furniture)
  const cull=furnitureVisibility(furniture)
  let previousRun:Shift|undefined,previousTime=0,playingBack=false
  function update(run:Shift,replay:boolean,camera:PerspectiveCamera,reduced=false,time=run.elapsed,
    player?:Vector3,action='idle',replayTask?:number){
    const task=run.cytek?(replay&&replayTask!==undefined?replayTask:run.taskIndex):25
    const delivered=task===29&&run.outcome==='success'&&(!replay||replayTask===undefined)
    cull(camera)
    east(task)
    if(player){
      const reset=run!==previousRun||playingBack!==replay
      const now=reduced?0:time
      flutter(player,now,reset?0:Math.max(0,now-previousTime),reduced?'idle':action,reset)
      previousTime=now
      previousRun=run
      playingBack=replay
    }
    printout.visible=!run.cytek||task===26
    contract.visible=task===27
    tea.visible=task!==29||delivered
    if(delivered)tea.position.set(268.22,.79,7.43)
    else tea.position.set(283.106,1.028,8)
    fadi.detail(camera.position.distanceToSquared(fadi.mesh.position))
    const calling=run.cytek&&run.cutaway>0&&!replay
    const t=calling?FADI_CALL-run.cutaway:time
    const frame=Math.floor(t*20),u=t*20-frame
    const open=calling?Number(syllables[frame]||0)*(1-u)+Number(syllables[frame+1]||0)*u:0
    if(fadi.jaw)fadi.jaw.rotation.x=open*.009
    const nod=reduced?0:.015*Math.sin(2.6*t)+open*.003
    fadi.look.rotation.set(-.035+nod,-.08+nod*.76,-.113+nod*.55)
    fadi.lids.scale.y=1-.94*Math.max(0,1-Math.abs(t%3.64-1.85)*10)
  }
  return {room,update}
}

import {
  CanvasTexture, Group, MathUtils, Mesh, MeshBasicMaterial,
  PlaneGeometry, SRGBColorSpace, Vector3, type PerspectiveCamera,
} from 'three'
import type { Engine } from '../game/engine'
import { SetBuilder } from './geometry'
import type { Art } from './finishes'
import { insertRig } from './errands'
import { DATA_BOXES, DATA_TASKS } from './dataLayout'

const half=Math.PI/2
const black='#22272e',iron='#454e56',edge='#697785',silver='#bdc7ca',gold='#ffa735'
const smooth=(t:number,a:number,b:number)=>MathUtils.smoothstep(t,a,b)
const keyX=.183,keyZ=.196,keyY=1.003

/** One cart design for all five stations. The castors, KVM and cooling
 * slots are static. Each station has its own screen and moving Enter key. */
function crashCart(art:Art) {
  const s=new SetBuilder()
  s.contact(0,0,0,2.13,1.04)
  for(const k of [-1,1]){
    const side=s.at(.584*k,0,0)
    for(const z of [-.248,.248]){
      const wheel=side.at(0,0,z,k*z)
      wheel.contact(0,0,0,.22,.194)
      wheel.can(0,.125,0,.028,.102,iron)
      wheel.block(0,.097,0,.085,.032,.082,edge)
      const axle=wheel.at(0,.057,0,0,0,half)
      axle.can(0,0,0,.056,.064,black,1,14)
      axle.can(0,0,0,.034,.067,edge)
      axle.can(0,0,0,.016,.083,silver)
      side.bevel(0,.527,z,.07,.801,.079,.012,iron)
      side.block(0,.526,z+.04,.044,.633,.004,edge)
    }
    side.wire([[0,.817,.323],[k*.104,.817,.323],[k*.104,.817,-.28],[0,.817,-.28]],.021,iron,14,8)
    for(const y of [.196,.475,.884])side.block(0,y,0,.083,.058,.616,black)
  }
  for(const y of [.187,.474]){
    s.bevel(0,y,0,1.199,.056,.615,.019,iron)
    s.block(0,y+.02,.31,1.04,.008,.005,edge)
  }
  // Battery backup and the KVM selector below the pull-out tray.
  for(const k of [-1,1]){
    const ups=s.at(.256*k,.223,0)
    ups.bevel(0,.103,0,.48,.206,.536,.017,black)
    for(let i=-6;i<=6;i++)ups.block(.071+i*.021,.102,.27,.008,.131,.006,'#141a21')
    ups.bevel(-.133,.113,.27,.115,.079,.006,.002,'#485563')
    ups.block(-.132,.115,.275,.087,.048,.004,'#79a3ba','light')
    ups.block(-.149,.114,.278,.027,.021,.002,black)
  }
  s.bevel(0,.564,0,.989,.118,.515,.015,'#283339')
  for(let i=0;i<8;i++){
    const x=-.374+i*.107
    s.block(x,.556,.261,.065,.035,.012,iron)
    s.block(x,.59,.262,.013,.008,.006,i===1?'#85eaac':edge,'light')
  }
  s.wire([[.19,.84,-.219],[.22,.69,-.328],[.35,.522,-.344],[.46,.398,-.288],[.42,.298,-.242]],.012,black,15)
  s.wire([[.458,.557,-.254],[.413,.649,-.313],[.394,.782,-.319],[.378,.865,-.261]],.008,'#3a7da4',12)
  s.bevel(0,.900,0,1.354,.089,.654,.019,iron)
  s.bevel(0,.948,.012,1.425,.044,.708,.014,'#85929b')
  s.block(0,.963,.363,1.254,.007,.011,silver)
  s.block(0,.884,.33,1.186,.016,.008,'#292f36')
  s.block(-.472,.886,.337,.144,.022,.005,gold)
  for(let j=0;j<5;j++) s.block(.462+.023*j,.89,.337,.008,.008,.006,j===0?'#79ecbf':silver,'light')

  // VESA post, strain relief, looped display lead and inset glass panel.
  s.bevel(0,.984,-.173,.369,.026,.193,.011,iron)
  s.bevel(0,1.236,-.231,.109,.506,.055,.011,edge)
  s.bevel(0,1.36,-.177,.231,.188,.074,.024,iron)
  s.wire([[-.124,1.24,-.165],[-.118,1.146,-.215],[-.133,1.059,-.238],[-.202,.977,-.212]],.008,black,12,6)
  s.bevel(0,1.402,-.128,1.046,.616,.054,.014,black)
  s.bevel(0,1.412,-.163,.694,.497,.036,.017,'#2a3037')
  for(let j=0;j<22;j++)s.block((j-10.5)*.025,1.61,-.182,.013,.04,.005,black)
  s.block(0,1.406,-.1002,1.016,.58,.005,'#141619')
  s.block(0,1.106,-.098,.055,.005,.004,edge)
  s.block(.476,1.107,-.097,.012,.005,.003,'#86ffbd','light')
  s.contact(0,.97,-.113,.669,.256)
  // Individual key caps and a trackball for gloved operation.
  s.contact(-.03,.97,.188,.784,.312)
  s.bevel(0,.98,.196,.505,.019,.194,.006,'#1b2026')
  for(let j=0;j<6;j++){
    for(let i=0;i<16;i++){
      if(i>=13&&(j===2||j===3))continue
      if(j===5&&i>=4&&i<=10)continue
      const x=(i-7.5)*.029,z=(j-2.5)*.028+.196
      s.block(x,.996,z,.026,.014,.025,(i===0||j===0||j===5)?'#424a52':'#33373c')
      s.block(x-.005,1.0034,z-.004,.005+(i%3)*.002,.0007,.002,'#a6adb5')
    }
  }
  s.block(-.0145,.996,.266,.197,.014,.025,iron)
  s.wire([[-.216,.98,.102],[-.257,.983,.019],[-.178,.981,-.029],[-.158,.981,-.145]],.004,black)
  s.bevel(.368,.986,.186,.127,.033,.159,.014,black)
  s.orb(.368,1.005,.171,.069,.061,.069,'#b5352c')
  for(const k of [-1,1])s.block(.368+.029*k,1.003,.239,.052,.009,.029,iron)
  s.bevel(-.437,.978,.168,.19,.013,.25,.005,'#404850')
  s.at(-.437,.986,.168,0,-half).print(0,0,0,.177,.228,art.map.sheet)
  s.block(-.437,.99,.057,.078,.009,.023,edge)
  s.at(-.342,.985,.184,-.12,half).can(0,0,0,.006,.149,'#2f485b',1,9)
  const key=new SetBuilder()
  key.bevel(0,-.007,0,.083,.018,.051,.004,gold)
  key.block(.009,.0024,.002,.032,.001,.003,black)
  key.block(.024,.0024,-.004,.003,.001,.014,black)
  for(const k of [-1,1])key.at(-.007,.0024,.002+k*.004,k*.7).block(0,0,0,.012,.001,.003,black)
  return {cart:s.finish('KVM crash cart',art.materials),button:key.finish('Enter',art.materials)}
}

const labels=[
  ['Inspect cluster','Run capacity check','Host A overloaded'],
  ['Check replication','Check storage replicas','Replicas in sync'],
  ['Restore host C','Exit maintenance mode','Host C online'],
  ['Migrate workloads','Move workloads to C','Migration complete'],
  ['Verify balance','Verify all three hosts','Cluster healthy'],
]
const status=['Capacity','Replication','Availability','Live migration','Final check']
const next=['Check the storage replicas','Bring host C back online','Move workloads to host C','Verify the new balance','All services online']
const progress=['Reading hosts','Comparing replicas','Restoring capacity','Moving workloads','Checking balance']
const ink='#e7edf3',muted='#a7b6c3',green='#75dbae',orange='#ffbb65',coral='#fa8b74',blue='#8ab9ff'

function panel(i:number){
  const canvas=document.createElement('canvas')
  canvas.width=896;canvas.height=504
  const c=canvas.getContext('2d')!
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  const face=new Mesh(new PlaneGeometry(1.004,.565),new MeshBasicMaterial({map}))
  face.position.set(0,1.406,-.096)
  face.name='Cluster KVM '+(i+1)
  function rect(x:number,y:number,w:number,h:number,color:string,r=0){
    c.fillStyle=color
    c.beginPath()
    if(r)c.roundRect(x,y,w,h,r)
    else c.rect(x,y,w,h)
    c.fill()
  }
  function text(label:string,x:number,y:number,size:number,color=ink,bold=true) {
    c.fillStyle=color;c.font=(bold?'bold ':'')+size+'px Arial'
    c.fillText(label,x,y)
  }
  function mark(x:number,y:number){
    c.strokeStyle=green;c.lineWidth=6;c.lineJoin=c.lineCap='round'
    c.beginPath();c.moveTo(x-10,y);c.lineTo(x-2,y+8);c.lineTo(x+13,y-9);c.stroke()
  }
  let shown=-1,lastStage=-1
  function draw(frame:number,stage=0){
    if(frame===shown&&stage===lastStage)return
    shown=frame;lastStage=stage
    const [title,instruction,result]=labels[i]
    const complete=frame===15
    const n=frame/15
    const balanced=stage>=4||i===3&&complete
    const maintenance=stage<3&&!(i===2&&complete)
    rect(0,0,896,504,'#172433')
    rect(0,0,896,62,'#293c4c')
    for(let j=0;j<3;j++)rect(38,14+j*12,38,8,j===2?blue:ink,2)
    text('XCELTEK   /   CLUSTER 01',94,40,23)
    for(let j=0;j<5;j++)rect(662+41*j,26,32,10,j<stage||j===i&&complete?green:j===stage?orange:'#536775',3)
    text(complete?i===0&&balanced?'Capacity restored':result:title,36,126,45,complete&&(i!==0||balanced)?green:ink)
    const tag='0'+(i+1)+'  /  '+status[i]
    c.textAlign='right';text(tag,861,121,22,muted);c.textAlign='left'
    rect(36,153,824,2,'#35495b')
    const loads=[98,76,12]
    for(let j=0;j<3;j++){
      const y=197+j*79
      const load=Math.round(MathUtils.lerp(loads[j],62,balanced?1:i===3?n:0))
      const idle=j===2&&maintenance
      const tint=idle?'#9eacc0':load>91?coral:load>70?orange:green
      const key=i===1?'Copy '+(j+1):'Host '+'ABC'[j]
      text(key,36,y+10,29)
      const amount=i===1?Math.min(100,Math.round(n*126-j*13)):load
      const width=Math.max(0,amount*3.54)
      rect(167,y-10,354,21,'#35495b',6)
      if(width>1)rect(167,y-10,width,21,i===1?green:tint,6)
      const value=i===1&&!frame?'—':Math.max(0,amount)+'%'
      text(value,543,y+10,30)
      const desc=i===1?(complete?'In sync':frame?'Checking':'Ready'):
         idle?'Maintenance':load>91?'Overload':balanced?'Healthy':i===3&&frame?'Migrating':'Online'
      text(desc,663,y+9,25,i===1?complete?green:muted:tint)
    }
    rect(35,412,826,66,'#263a4a',8)
    const action=complete?next[Math.max(i,stage-1)]:stage<i?'Waiting for '+status[stage].toLowerCase():frame?progress[i]+'…':instruction
    if(complete)mark(74,445)
    else{
      rect(53,427,54,36,orange,5)
      text('↵',67,454,28,'#212b39')
    }
    text(action,complete?105:128,455,28)
    if(complete){
      c.textAlign='right';text(i===4?'3 / 3 HEALTHY':'NEXT   →',833,453,21,green);c.textAlign='left'
    }else if(frame)rect(35,474,n*826,4,blue)
    map.needsUpdate=true
  }
  draw(0)
  return {face,draw}
}

export function createStations(room:Group,art:Art,game:Engine) {
  const rig=insertRig(game)
  const base=crashCart(art)
  const stations=DATA_BOXES.filter(b=>b.label==='console').map((box,i)=>{
    const [tx,,tz]=DATA_TASKS[i].point
    const yaw=Math.atan2(tx-box.x,tz-box.z)
    const g=new Group()
    g.position.set(box.x,box.y-box.h/2,box.z)
    g.rotation.y=yaw
    const button=base.button.clone(),screen=panel(i)
    g.add(base.cart.clone(),button,screen.face)
    room.add(g)
    return {g,yaw,button,screen}
  })
  const root=new Vector3(),wrist=new Vector3(),tip=new Vector3(),contact=new Vector3()
  const look=new Vector3()
  function update(camera:PerspectiveCamera,reduced:boolean,replay:boolean){
    const r=game.shift
    const running=r.finale&&!game.lab&&!replay
    const hit=running&&r.interaction>0&&!reduced?r.taskIndexBefore()-20:-1
    const elapsed=(hit===4?5:1.65)-r.interaction
    const shot=hit>=0&&hit<5&&elapsed<(hit===4?1.5:1.65)
    const reach=smooth(elapsed,.035,.417),release=smooth(elapsed,.575,1.08)
    const press=smooth(elapsed,.39,.462)*(1-smooth(elapsed,.563,.688))
    const show=Math.floor(15*smooth(elapsed,.423,1.106))
    for(const [i,{button,screen}] of stations.entries()){
      const current=shot&&i===hit
      screen.draw(current?show:running&&r.consoleCount>i?15:0,shot?hit:running?r.consoleCount:0)
      button.position.set(keyX,keyY-(current?press*.007:0),keyZ)
    }
    if(!shot)return
    const {g,yaw}=stations[hit]
    rig.save(camera)
    g.localToWorld(root.set(-.069,0,.789))
    g.localToWorld(contact.set(keyX+.029*(1-reach)+.051*release,
      keyY+.011-press*.007+.132*(1-reach)+.082*release,keyZ+.151*(1-reach)+.226*release))
    g.localToWorld(wrist.set(keyX+.031,keyY+.063,keyZ+.156))
    wrist.addScaledVector(contact,1).sub(g.localToWorld(look.set(keyX,keyY,keyZ)))
    // Solve for the end of the right index rather than snapping the palm
    // to the key. The second pass corrects small wrist-limit deflections.
    const b=game.avatar.bones
    for(let j=0;j<2;j++){
      rig.reach(root.x,root.z,yaw+Math.PI,.265+.083*(reach-release),wrist,.148,-half)
      b.rightIndex1.rotation.z=.47
      b.rightIndex2.rotation.z=.207
      b.rightIndex3.rotation.z=.068
      b.rightIndex3.localToWorld(tip.set(0,-.019,0))
      wrist.add(contact).sub(tip)
    }
    game.avatar.root.updateMatrixWorld(true)
    const focus=smooth(elapsed,.588,1.49)
    g.localToWorld(camera.position.set(.692-.139*focus,1.424+.027*focus,1.082-.088*focus))
    g.localToWorld(look.set(.014,1.278+.107*focus,-.069))
    camera.lookAt(look)
    camera.fov=(45-focus*4)/Math.min(1,Math.max(.53,camera.aspect/1.49))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  return {update,restore:rig.restore}
}

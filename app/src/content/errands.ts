import {
  BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Group, MathUtils, Mesh, MeshBasicMaterial, MeshLambertMaterial,
  MeshDepthMaterial, RGBADepthPacking, PlaneGeometry, Quaternion, SRGBColorSpace, Vector3, type PerspectiveCamera,
} from 'three'
import { Limb } from '../character/motionIK'
import type { Engine } from '../game/engine'
import {createRefill,refillPalm,refillGrip} from './refill'
import { INTERACTION_TIME,REFILL_TIME } from '../game/shift'
import { SetBuilder } from './geometry'
import type { Art } from './finishes'

const half=Math.PI/2
const smooth=(t:number,a:number,b:number)=>MathUtils.smoothstep(t,a,b)
const zAxis=new Vector3(0,0,1)
const digits=['Index','Middle','Ring','Pinky']

// The insert is staged at the equipment, independent of which side the runner
// entered from. Borrow Andrew's actual skeleton only while rendering and
// restore every transform before physics, replay or the next chase-camera tick.
export function insertRig(game:Engine) {
  const {root,bones:b}=game.avatar
  const arm=new Limb(b.rightUpperArm,b.rightForearm,b.rightHand,true)
  const joints=[root,...Object.values(b)]
  const saved=joints.map(j=>({p:j.position.clone(),q:j.quaternion.clone()}))
  const cp=new Vector3(),cq=new Quaternion(),q=new Quaternion(),inv=new Quaternion()
  const axis=new Vector3(1,0,0)
  let cam:PerspectiveCamera|undefined,fov=0,carry=false,water=false

  function save(camera:PerspectiveCamera) {
    cam=camera
    fov=cam.fov;cp.copy(cam.position);cq.copy(cam.quaternion)
    water=game.bottle.cup.visible
    game.bottle.cup.visible=false
    carry=game.motion.cup.visible
    game.motion.cup.visible=false
    joints.forEach((j,i)=>{
      saved[i].p.copy(j.position)
      saved[i].q.copy(j.quaternion)
      j.quaternion.identity()
    })
  }
  function restore(){
    if(!cam)return
    joints.forEach((j,i)=>{
      j.position.copy(saved[i].p)
      j.quaternion.copy(saved[i].q)
    })
    game.bottle.cup.visible=water
    game.motion.cup.visible=carry
    root.updateMatrixWorld(true)
    cam.fov=fov;cam.position.copy(cp);cam.quaternion.copy(cq)
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
    cam=undefined
  }
  function reach(x:number,z:number,yaw:number,lean:number,wrist:Vector3,grip:number,palmUp=0){
    root.position.set(x,0,z)
    root.rotation.y=yaw
    b.hips.position.set(0,.91-lean*.11,0)
    b.hips.rotation.x=lean*.45
    b.spine.rotation.x=lean*.35
    b.chest.rotation.x=lean*.2
    b.neck.rotation.x=.19
    b.rightShoulder.rotation.y=.19
    b.leftUpperArm.rotation.set(.08,-.12,.21)
    b.leftForearm.rotation.x=-.69
    inv.copy(root.quaternion).invert()
    b.rightShoulder.getWorldQuaternion(arm.parent).premultiply(inv)
    b.rightUpperArm.getWorldPosition(arm.origin).sub(root.position).applyQuaternion(inv)
    arm.target.copy(wrist).sub(root.position).applyQuaternion(inv)
    arm.orientation.setFromAxisAngle(zAxis,palmUp).multiply(q.setFromAxisAngle(axis,-half))
    arm.solve(1,.26,0,.013)
    for(const digit of digits){
      b['right'+digit+'1'].rotation.z=.81*grip
      b['right'+digit+'2'].rotation.z=1.02*grip
      b['right'+digit+'3'].rotation.z=.72*grip
    }
    b.rightThumb1.rotation.set(.16+grip*.22,.13,.26*grip)
    root.updateMatrixWorld(true)
  }
  return {save,restore,reach}
}

function printout() {
  const canvas=document.createElement('canvas')
  canvas.width=384; canvas.height=512
  const c=canvas.getContext('2d')!
  c.fillStyle='#fffdf7';c.fillRect(0,0,384,512)
  c.fillStyle='#1c394d';c.fillRect(0,0,384,81)
  c.fillStyle='#ffffff';c.font='bold 32px Arial';c.fillText('XCELTEK',24,52)
  c.fillStyle='#da5429';c.font='bold 18px Arial';c.fillText('INTERNAL  /  01',26,121)
  c.fillStyle='#182331';c.font='bold 35px Arial';c.fillText('Security report',24,169)
  c.fillStyle='#77858a'
  for(let i=0;i<6;i++) c.fillRect(26,195+15*i,304-((i*31)%77),6)
  for(let i=0;i<7;i++){
    c.fillStyle=i===6?'#d45631':'#527a7e'
    const h=38+i*15+(i%3)*11
    c.fillRect(27+i*47,446-h,34,h)
  }
  c.fillStyle='#b6c3c7';c.fillRect(26,450,326,3)
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  const geometry=new PlaneGeometry(.252,.33,8,16)
  const sheet=new Mesh(geometry,new MeshLambertMaterial({map,side:DoubleSide}))
  sheet.name='Printed security report'
  // The printable sheet is double-sided. Keep its depth shader separate
  // from the shared front-sided furniture depth material.
  const depth=new MeshDepthMaterial({depthPacking:RGBADepthPacking,side:DoubleSide})
  sheet.customDepthMaterial=depth
  geometry.addEventListener('dispose',()=>depth.dispose())
  sheet.castShadow=sheet.receiveShadow=true
  sheet.frustumCulled=false
  const {position,uv}=geometry.attributes
  function bend(lift:number,clock:number) {
    for(let i=0;i<position.count;i++){
      const x=uv.getX(i)-.5,d=uv.getY(i)
      const curl=-.056*d*d*lift+.014*x*x+.019*Math.sin(clock*13-d*4)*lift*d
      position.setXYZ(i,x*.252-.053,curl,-d*.33+.021*d*d*lift)
    }
    position.needsUpdate=true
    geometry.computeVertexNormals()
  }
  bend(0,0)
  return {sheet,bend}
}

function tools(room:Group,art:Art,game:Engine){
  const make=(name:string,draw:(s:SetBuilder)=>void)=>{
    const s=new SetBuilder()
    draw(s)
    const group=s.finish(name,art.materials)
    room.add(group)
    return group
  }
  const {sheet,bend}=printout()
  room.add(sheet)
  const cup=game.motion.cup.clone()
  cup.name='Fresh coffee'
  cup.rotation.set(0,Math.PI,0)
  room.add(cup)
  const coffee=cup.getObjectByName('Coffee')!
  const brew=make('Dispensing coffee',s=>{
    s.can(0,.5,0,.0056,1,'#9c4715',1.16,10)
    s.can(.004,.5,.003,.0017,1,'#d9914c',1.2,6)
    s.orb(-.001,.026,.001,.017,.041,.019,'#9b4b24')
  })
  const lamp=make('Printer ready',s=>{
    s.block(0,0,0,.086,.019,.009,'#94ff7a','light')
  })
  lamp.position.set(.428,.964,-12.50)
  const scanner=make('Handheld barcode scanner',s=>{
    s.bevel(0,-.067,0,.078,.029,.079,.011,'#262a2f')
    s.at(0,.01,0,0,.19).bevel(0,0,0,.051,.156,.062,.021,'#414a52')
    s.bevel(0,.054,.038,.034,.041,.022,.007,'#c66c37')
    s.bevel(0,.117,.026,.137,.089,.168,.022,'#484e54')
    s.bevel(0,.117,-.043,.142,.094,.062,.022,'#292e32')
    s.bevel(0,.118,-.074,.107,.062,.01,.005,'#191b1e')
    s.bevel(0,.118,-.08,.092,.044,.005,.002,'#303339')
    for(let i=0;i<4;i++)s.block(-.018+i*.012,.118,-.083,.006,.016,.002,'#b9c7d4')
    s.bevel(0,.12,.108,.144,.091,.026,.011,'#202125')
    s.block(0,.161,.078,.035,.002,.014,'#cd7e37')
    s.block(0,.119,.126,.095,.023,.006,'#a13429','light')
    s.bevel(0,.157,.026,.101,.018,.077,.005,'#222329')
    s.block(0,.166,.026,.062,.004,.025,'#e16237','light')
    for(const sgn of [-1,1])for(let i=0;i<5;i++)s.block(sgn*.069,.119,-.003+i*.016,.002,.034,.006,'#24292e')
  })
  const pass=make('Scan accepted',s=>{
    s.block(0,.168,.026,.062,.004,.025,'#61ff7d','light')
  })
  scanner.add(pass)
  const beam=make('Reading barcode',s=>{
    s.block(0,0,0,.194,.007,.003,'#ff2410','light')
    s.block(0,0,-.002,.177,.002,.003,'#ff9d70','light')
  })
  const fanMesh=new BufferGeometry()
  const corners=new Float32BufferAttribute(new Float32Array(9),3)
  fanMesh.setAttribute('position',corners)
  const fan=new Mesh(fanMesh,new MeshBasicMaterial({
    color:'#ff3a21',transparent:true,opacity:.16,depthWrite:false,side:DoubleSide,
  }))
  fan.frustumCulled=false
  room.add(fan)
  const aperture=new Vector3()
  function scan(){
    fan.visible=beam.visible
    if(!beam.visible)return
    scanner.localToWorld(aperture.set(0,.119,.128))
    corners.setXYZ(0,aperture.x,aperture.y,aperture.z)
    const {x,y,z}=beam.position
    corners.setXYZ(1,x-.097,y,z)
    corners.setXYZ(2,x+.097,y,z)
    corners.needsUpdate=true
  }
  const badge=make('Dock pass',s=>{
    s.bevel(0,0,0,.083,.114,.008,.004,'#babbb7')
    s.label(0,0,.005,.079,.106,art.signs.dockPass)
    s.bevel(0,.061,0,.023,.019,.011,.003,'#6a7279')
  })
  const imaging=make('Client PCs queued',s=>{
    s.block(16.744,2.177,18.18,4.425,2.305,.008,'#202d38','trim')
    s.label(16.744,2.177,18.19,3.13,.782,art.signs['CLIENT PCs'])
  })
  const offline=make('Network test pending',s=>{
    const light=s.at(16.5,2.224,37.743,Math.PI).at(1.113,.178,.103)
    light.block(0,.081,.076,.36,.107,.005,'#412124','trim')
  })
  const live=make('Switches online',s=>{
    const desk=s.at(16.5,2.224,37.743,Math.PI)
    const light=desk.at(1.113,.178,.103)
    light.block(0,.154,.072,.373,.012,.008,'#75ffbc','light')
    light.block(0,.01,.072,.373,.012,.008,'#75ffbc','light')
  })
  const board=document.createElement('canvas')
  board.width=1024;board.height=576
  const c=board.getContext('2d')!
  c.fillStyle='#182e3e';c.fillRect(0,0,1024,576)
  // The standby slide borrows the copy-room bands. Keep the names and
  // meeting status in the plain area on the left.
  for(const [i,color] of ['#214456','#e8583b','#ffbb57','#fff5d8','#66cabe'].entries()){
    c.beginPath()
    c.arc(1044,288,338-47*i,0,Math.PI*2)
    c.fillStyle=color
    c.fill()
  }
  c.fillStyle='#193a4a'
  c.beginPath()
  c.arc(1044,288,101,0,Math.PI*2)
  c.fill()
  c.font='bold 29px Arial';c.fillStyle='#f7bd45';c.fillText('XCELTEK    /    CONFERENCE ROOM',64,86)
  c.font='bold 67px Arial';c.fillStyle='white';c.fillText('IT weekly review',64,254)
  c.font='38px Arial';c.fillStyle='#cddae4';c.fillText('Waiting for Andrew to join…',64,335)
  for(let i=0;i<4;i++){
    const x=98+i*82
    c.fillStyle=['#a24d4a','#447c77','#457995','#876246'][i]
    c.beginPath();c.arc(x,456,34,0,Math.PI*2);c.fill()
    c.fillStyle='white';c.font='bold 31px Arial';c.fillText('MTBK'[i],x-12,467)
  }
  const map=new CanvasTexture(board)
  map.colorSpace=SRGBColorSpace
  const waiting=new Mesh(new PlaneGeometry(3.55,1.997),new MeshBasicMaterial({map,transparent:true}))
  waiting.name='Meeting room on standby'
  room.add(waiting)
  waiting.rotation.y=Math.PI
  waiting.position.set(16.5,2.174,14.02)
  return {sheet,bend,cup,brew,coffee,lamp,scanner,pass,beam,scan,waiting,badge,imaging,offline,live}
}

export function createErrands(room:Group,art:Art,game:Engine) {
  const rig=insertRig(game)
  const refill=createRefill(room,art)
  const bottle=game.bottle.cup.clone()
  bottle.rotation.set(0,0,0)
  room.add(bottle)
  const {sheet,bend,cup,brew,coffee,lamp,scanner,pass,beam,scan,waiting,badge,imaging,offline,live}=tools(room,art,game)
  const wrist=new Vector3(),grip=new Vector3()
  const hand=game.avatar.bones.rightHand
  let prev=-1
  function update(camera:PerspectiveCamera,still:boolean,replay:boolean) {
    const {shift:r,clock,lab}=game
    const pos=game.avatar.root.position
    const current=r.taskIndex
    const shot=r.interaction>0&&!replay&&!still
    const id=shot?(r.roam?r.water===1?20:21:r.taskIndexBefore()):-1
    const t=shot?1-r.interaction/(id===20?REFILL_TIME:INTERACTION_TIME):0
    const onShift=!replay&&!r.roam&&!lab
    const done=(task:number)=>onShift&&r.config.route.some((key,i)=>i<r.stop&&key===task)
    room.userData.demoDay?.(onShift?current:-1,done)
    const printReady=(!done(0)||current===0)&&Math.abs(pos.x)<10&&pos.z< -3
    const cupReady=!lab&&!r.roam&&Math.abs(pos.x-16.5)<11&&pos.z< -4&&
      r.coffeeReady(0,replay?game.tape.current?.time:r.elapsed)
    sheet.visible=id===0||printReady
    lamp.visible=sheet.visible&&!still&&Math.sin((shot?t:clock)*23)>.1
    // Free roam puts a collectible takeaway cup on this same drip tray.
    cup.visible=id===1||cupReady
    scanner.visible=id===7||Math.hypot(pos.x+6.5,pos.z-35.5)<11
    beam.visible=pass.visible=brew.visible=false
    // The other room changes play in the chase camera, without stopping
    // Andrew. The second lap resets each station when it becomes a goal.
    const meeting=onShift&&r.config.route.some(key=>key===2)
    const joining=meeting&&r.stop>0&&r.taskIndexBefore()===2
    const join=joining&&!still?1-smooth(r.elapsed-r.lastStamp,0,.23):0
    waiting.visible=meeting&&(!done(2)||current===2||join>0)
    waiting.material.opacity=joining?join:1
    imaging.visible=onShift&&r.wing&&!done(5)
    offline.visible=onShift&&r.wing&&!done(6)
    live.visible=done(6)
    badge.visible=done(4)&&!done(9)&&!shot
    if(badge.visible){
      const chest=game.avatar.bones.chest
      chest.localToWorld(badge.position.set(.095,.021,.123))
      chest.getWorldQuaternion(badge.quaternion)
      badge.rotateY(.317)
      if(!still)badge.rotateZ(.043*Math.sin(15*clock))
    }
    if(prev===0&&id!==0)bend(0,0)
    if(shot)rig.save(camera)
    bottle.visible=!r.waterRoute
    bottle.position.set(-7.512,1.261,11.774)
    refill(id===20?t:-1,wrist,camera)
    if(id===20)rig.reach(-.77,31.07,0,.37-.14*smooth(t,.76,.99),wrist,refillGrip(t),refillPalm(t))
    if(id===21){
      const place=1-smooth(t,0,.53),release=smooth(t,.55,.73),away=smooth(t,.64,1)
      bottle.position.x+=.28*place
      bottle.position.y+=.162*place+.052*Math.sin(place*Math.PI)
      wrist.copy(bottle.position)
      wrist.x+=.078+.26*away
      wrist.y+=.06*away-.008
      wrist.z-=.061+.046*release
      rig.reach(-6.91,12.018,-half,.24+.23*(1-place-away),wrist,.88-.76*release)
      camera.position.set(-6.89,1.54,11.235)
      camera.lookAt(-7.42,1.302,11.77)
    }
    if(sheet.visible){
      const slide=id===0?smooth(t,0,.38):0
      const reach=smooth(t,.13,.466),pull=smooth(t,.48,.99)
      sheet.position.set(.177,.855,-12.39+slide*.195)
      if(id===0){
        // Lower the fingertips under the tray lip before sliding them in.
        const lower=smooth(t,.044,.339), pinch=smooth(t,.368,.461)
        wrist.set(.246-.069*reach+.087*pull,1.012-.181*lower+.288*pull,-11.884-.221*reach+.272*pull)
        rig.reach(-.049,-11.65,Math.PI,.33+.28*(reach-pull),wrist,-.04+.122*pinch,1.54)
        hand.localToWorld(grip.set(.024,-.078,.004))
        sheet.position.lerp(grip,smooth(t,.387,.484))
        bend(pull,t)
        camera.position.set(.796,1.311+.183*pull,-11.726+.073*pull)
        camera.lookAt(.116,.93+.114*pull,-12.32+.175*pull)
      }
    }
    if(cup.visible){
      cup.position.set(16.5,1.09,-13.056)
      coffee.position.y=.047
      if(id===1){
        const reach=smooth(t,.205,.546),pull=smooth(t,.576,.982)
        const close=smooth(t,.435,.576)
        wrist.set(16.73-.10*reach+.047*pull,1.16-.07*reach+.176*pull*pull,-12.723-.255*reach+.31*pull)
        rig.reach(16.427,-12.385,Math.PI,.314+.22*(reach-pull),wrist,.21+.82*close)
        hand.localToWorld(grip.copy(game.motion.cup.position))
        cup.position.lerp(grip,close)
        coffee.position.y=.003+.044*smooth(t,0,.339)
        coffee.scale.x=coffee.scale.z=.95+.05*smooth(t,0,.339)
        brew.visible=t<.362
        brew.position.set(16.5,cup.position.y+coffee.position.y,-13.06)
        brew.scale.y=1.293-brew.position.y
        brew.scale.x=brew.scale.z=(1-smooth(t,.31,.364))*(1+.09*Math.sin(79*t))
        camera.position.set(16.862,1.377+.133*pull,-12.532+.14*pull)
        camera.lookAt(16.534,1.154+.069*pull,-13.024+.235*pull)
      }
    }
    if(scanner.visible){
      if(id===7){
        const aim=smooth(t,.03,.41)-smooth(t,.82,1)
        wrist.set(-7.123+.06*aim,1.185-.125*aim+.017*Math.sin(t*9),36.688+.208*aim)
        rig.reach(-6.851,36.39,0,.43,wrist,1)
        hand.localToWorld(scanner.position.set(.046,-.084,.008))
        scanner.rotation.set(.33-.231*aim,-.23,.037)
        beam.visible=t>.294&&t<.683
        beam.position.set(-7.107,1.049+.054*smooth(t,.29,.68),37.339)
        pass.visible=t>.667
        camera.position.set(-7.58,1.423,36.68)
        camera.lookAt(-7.088,1.123,37.196)
      }else{
        scanner.position.set(-5.684,1.059,37.536)
        scanner.rotation.set(0,2.52,0)
        pass.visible=done(7)
      }
    }
    scan()
    if(shot&&id!==20){
      camera.fov=(id===0?43:39)/Math.min(1,Math.max(.58,camera.aspect/1.27))
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
    }
    prev=id
  }
  return {update,restore:rig.restore}
}

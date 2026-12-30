import {
  AdditiveBlending,CanvasTexture,Color,DirectionalLight,DoubleSide,Fog,Group,HemisphereLight,InstancedMesh,MathUtils,
  Mesh,MeshBasicMaterial,MeshLambertMaterial,MeshPhongMaterial,Object3D,PerspectiveCamera,PlaneGeometry,PointLight,
  Scene,Shape,ShapeGeometry,SRGBColorSpace,Vector3,type Material,
} from 'three'
import {SPIN_TIME} from '../game/roulette'
import {SetBuilder,type Finishes} from './geometry'
import type {Art} from './finishes'
import {casinoHosts} from './casinoHosts'
import {roulette} from './roulette'

const tau=Math.PI*2
const smooth=MathUtils.smoothstep

// Share one falloff between the brass lamps, server lights and wheel.
function halo(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d')!
  const gradient=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [distance,alpha] of [[0,1],[.09,.78],[.2,.38],[.4,.13],[.68,.036],[1,0]]){
    gradient.addColorStop(distance,'rgba(255,255,255,'+alpha+')')
  }
  ctx.fillStyle=gradient
  ctx.fillRect(0,0,128,128)
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  return map
}

const ink='#101326',plum='#351637',wine='#672446',brass='#c47f38',gold='#ffcf6c'
const amber='#ffc75f',cream='#ffedb7',teal='#34f5d6',pink='#ff477c'
function warehouse(scene:Object3D,materials:Finishes,walkIn=false){
  const b=new SetBuilder()
  if(!walkIn){
    b.block(0,-.065,0,14,.13,13,ink)
    b.block(0,2.3,-3.75,12,8,.1,'#17102e')
  }
  b.block(0,walkIn?1.84:1.52,-2.11,3.02,walkIn?3.68:7,.1,plum)
  // A fan of illuminated brass inlay, set into fluted burgundy velvet.
  const lift=walkIn?.52:0
  const back=b.at(0,1.15+lift,-2.01)
  const y=walkIn?.69-lift:0,h=walkIn?3.68:6
  for(let i=-19;i<20;i++){
    back.can(i*.075,y,0,.04,h,i%2?wine:'#511735')
    if(i%4===0)back.can(i*.075,y,.04,.006,h,brass)
  }
  for(let i=-10;i<=10;i++){
    const beam=back.at(0,-.49,.088,0,0,i*.113)
    const length=1.8-Math.abs(i)*.048
    beam.block(0,length*.5,0,.029,length,.012,brass)
    beam.block(0,length*.5,.01,.009,length,.008,amber,'light')
    beam.ball(0,length+.045,.01,.038,.065,.038,cream,'light')
  }
  const crest=back.at(0,.04,.122)
  for(const [z,r,c] of [[0,.574,brass],[.023,.548,ink],[.047,.506,brass],[.059,.495,plum]] as const){
    crest.at(0,0,z,0,Math.PI/2).can(0,0,0,r,.024,c,1,64)
  }
  for(let i=0;i<40;i++){
    const s=crest.at(0,0,.05,0,0,tau*i/40)
    s.orb(0,.53,0,.018,.018,.018,cream,'light')
  }
  const spade=new Shape()
  spade.moveTo(0,.394)
  spade.bezierCurveTo(-.042,.283,-.325,.167,-.325,-.015)
  spade.bezierCurveTo(-.325,-.219,-.111,-.231,-.035,-.127)
  spade.quadraticCurveTo(-.05,-.279,-.154,-.333)
  spade.lineTo(.154,-.333)
  spade.quadraticCurveTo(.05,-.279,.035,-.127)
  spade.bezierCurveTo(.111,-.231,.325,-.219,.325,-.015)
  spade.bezierCurveTo(.325,.167,.042,.283,0,.394)
  for(const [scale,z,color] of [[1,.078,brass],[.959,.085,cream],[.866,.09,'#321740'],[.798,.096,amber]] as const){
    const relief=new Mesh(new ShapeGeometry(spade),new MeshBasicMaterial({color}))
    relief.position.set(0,1.19+lift,-1.888+z)
    relief.scale.setScalar(scale)
    scene.add(relief)
  }
  for(const s of [-1,1]){
    crest.fold([0,-.118,.104],[s*.033,.003,.104],[0,.199,.104],plum)
    crest.fold([s*.132,.032,.104],[0,-.012,.104],[0,.069,.104],plum)
  }
  crest.plane(0,0,.138,1.27,1.27,'#ae402f','glass')
  for(const side of [-1,1]){
    // Leave the warehouse equipment in sight, converted into lights for the club.
    for(let j=0;j<(walkIn?1:3);j++){
      const rack=b.at((1.49+.84*j)*side,walkIn?.07:0,-1.68+.27*j,-side*.31)
      rack.block(0,1.25,0,.82,2.64,.49,'#16152b')
      rack.block(0,1.25,.231,.743,2.54,.055,'#070918')
      for(const k of [-1,1]){
        rack.block(.386*k,1.25,.241,.031,2.61,.047,'#483d5f')
        rack.block(.386*k,1.25,.271,.008,2.61,.008,j===1?pink:teal,'light')
      }
      for(let i=0;i<20;i++){
        const unit=rack.at(0,.077+.123*i,.27)
        unit.block(0,0,0,.684,.106,.037,i%3?'#222036':'#2a263e')
        if(walkIn){
          unit.block(-.13,0,.021,.301,.047,.007,'#0a0d1e')
          unit.block(.19,0,.021,.109,.009,.007,i%4?teal:amber,'light')
          continue
        }
        for(let k=0;k<5;k++){
          unit.block(.049*k-.29,0,.021,.039,.07,.007,'#0a0d1e')
          unit.block(.049*k-.29,-.024,.026,.021,.006,.003,(i+j+k)%3?'#0a443c':teal,'light')
        }
        for(let k=0;k<8;k++){
          const bright=(i*5+k*k+j*3)%13
          unit.block(k*.036+.048,0,.022,.014,.013,.005,bright<3?teal:bright<5?amber:'#26334c','light')
        }
      }
      for(let k=0;k<3;k++){
        rack.wire([[.31,.45+k*.246,.29],[.413,.54+k*.24,.41],[.484,1.69+k*.1,.38],
          [.366,1.96+k*.123,.4],[.29,2.05+k*.123,.304]],.012,[wine,'#00888e',brass][k],18,5)
      }
      rack.plane(0,1.29,.46,1.14,walkIn?2.62:2.92,j===1?'#a83f83':'#026e91','glass')
    }
    // Suspended shades, hot glass and pull chains.
    const lamp=b.at(1.605*side,1.75,walkIn?-1.07:-.67)
    lamp.can(0,1,0,.012,2,brass)
    for(const [y,r] of [[.306,.048],[.265,.122],[.201,.179],[-.215,.18],[-.264,.13]]){
      lamp.can(0,y,0,r,.04,brass,.93,12)
      lamp.can(0,y-.017,0,r+.002,.008,gold,1,12,'light')
    }
    lamp.can(0,0,0,.159,.49,amber,1,12,'light')
    for(let i=0;i<12;i++){
      const ribs=lamp.at(0,0,0,tau*i/12)
      ribs.block(0,0,.159,.012,.429,.014,brass)
      ribs.block(0,0,.157,.061,.324,.003,cream,'light')
      ribs.can(0,-.341,.105,.004,.14,brass)
      ribs.ball(0,-.43,.105,.027,.077,.027,amber,'light')
    }
    lamp.plane(0,0,.215,walkIn?.93:1.44,1.67,'#ee753f','glass')
  }
  if(walkIn)clubStand(b)
  scene.add(b.finish('After-hours server aisle',materials))
}

// The roulette builder measures from the wheel. Its padded rail spans
// local z=-.58 to +1.213, so shift the actors and tabletop as a unit.
const tableOffset=-.3165

// The close shot cuts off below the padded rail. In the room the mahogany
// pedestal and brass kick plate need to reach all the way to the floor.
function clubStand(b:SetBuilder){
  b.contact(0,.002,0,4.06,2.16)
  b.bevel(0,.049,0,3.02,.098,1.31,.042,ink)
  b.bevel(0,.103,0,3.1,.035,1.39,.016,brass,'trim')
  b.bevel(0,.318,0,3.04,.41,1.33,.046,'#431a2a')
  b.bevel(0,.51,0,3.16,.082,1.44,.037,ink)
  b.bevel(0,.486,0,3.163,.024,1.442,.011,gold,'trim')
  for(let i=-14;i<=14;i++){
    b.block(i*.101,.292,.668,.065,.342,.014,i%2?wine:plum)
    if(i%4===0)b.block(i*.101,.292,.677,.009,.342,.004,brass,'trim')
  }
  for(const s of [-1,1]){
    const frame=b.at(0,.294,.696,0,0,s*Math.PI/4)
    for(const side of [-1,1])frame.block(side*.102,0,0,.012,.213,.013,gold,'trim')
  }
  b.block(0,.461,.686,2.96,.011,.009,amber,'light')
  // Complete the dealer's waist-up rig for oblique views from the door.
  const dealer=b.at(-.752,0,tableOffset-.779,.297)
  dealer.contact(0,.002,0,.75,.68)
  b.contact(.802,.002,tableOffset-.83,.92,.72)
  for(const side of [-1,1]){
    const leg=dealer.at(side*.091,0,-side*.014,side*.13)
    leg.loft([[.066,.069,.071],[.08,.079,.087],[.123,.073,.078],[.302,.072,.08,-.018],
      [.407,.074,.083,.009],[.597,.085,.096],[.706,.085,.091]],'#171e35',14)
    leg.bevel(0,.026,.046,.148,.052,.282,.024,'#100e1d')
    leg.bevel(0,.061,.044,.145,.081,.279,.04,'#231e2e')
  }
}

// Reuse the betting scene's rigs and table with the office's own lights.
// The warm spill and pink rim are confined to this set's material, including
// the skinned hosts. No extra lights or shadow maps enter the main scene.
export function clubInterior(room:Group,art:Art){
  const set=new Group()
  set.name='Warehouse club'
  set.position.set(1.6,0,50.95)
  set.rotation.y=Math.PI/2
  const body=new MeshLambertMaterial({vertexColors:true})
  body.customProgramCacheKey=()=> 'club-lamps'
  body.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 nClub=inverseTransformDirection(normal,viewMatrix);
      float lamp=max(0.,dot(nClub,vec3(-.375,.44,.812)));
      float rim=max(0.,dot(nClub,vec3(.78,.18,-.59)));
      outgoingLight+=diffuseColor.rgb*(vec3(.45,.32,.207)*lamp+vec3(.71,.21,.41)*rim);
      #include <opaque_fragment>
    `)
  }
  const falloff=halo()
  const glass=new MeshBasicMaterial({map:falloff,vertexColors:true,transparent:true,depthWrite:false,
    blending:AdditiveBlending,visible:!!falloff})
  const palette:Finishes={...art.materials,body,trim:body,glass}
  warehouse(set,palette,true)

  const table=new Scene()
  table.name='Dealer and roulette'
  table.position.z=tableOffset
  set.add(table)
  room.add(set)
  const hosts=casinoHosts(table,body)
  const wheel=roulette(table,palette)
  function tick(time:number,reduced:boolean){
    const palm=hosts(time,-1,false,reduced)
    wheel.pose(time,null,0,false,reduced,palm&&table.worldToLocal(palm))
  }
  tick(0,true)
  return tick
}

// Launch in camera space. The wheel close-up and the pullback have very
// different fields of view, but the fountains should stay at the screen edges.
function confetti(scene:Scene,camera:PerspectiveCamera){
  const sheet=new PlaneGeometry(1,1,1,2)
  sheet.attributes.position.setZ(2,.13)
  sheet.attributes.position.setZ(3,.13)
  const paper=new InstancedMesh(sheet,new MeshBasicMaterial({side:DoubleSide}),236)
  const piece=new Object3D()
  const inks=[gold,cream,pink,teal,'#baa5ff',amber,'#53abff'].map(tint=>new Color(tint))
  const tint=new Color()
  let seed=804
  const sample=()=> (seed=seed*16807%2147483647)/2147483647
  const pieces=Array.from({length:paper.count},(_,i)=>({
    delay:(i>=174?.67:0)+sample()*.302-.12,
    reach:sample()*.697,speed:1.28+sample()*1.27,phase:sample()*tau,
    flutter:6+sample()*6,depth:.85+sample()*.23,size:.022+sample()*.022,
  }))
  // Project a small clearance around each face as the camera moves.
  const clear=[
    [-.75,1.59,-.65,.183,.21],[.79,1.63,-.69,.207,.216],
  ].map(([x,y,z,w,h])=>({at:new Vector3(x,y,z),screen:new Vector3(),w,h}))
  paper.name='Confetti'
  paper.frustumCulled=false
  scene.add(paper)
  function launch(t:number,jackpot:boolean){
    const time=t-SPIN_TIME
    paper.visible=time>=0&&time<3.55
    if(!paper.visible)return
    paper.position.copy(camera.position)
    paper.quaternion.copy(camera.quaternion)
    const hh=1/camera.projectionMatrix.elements[5],hw=hh*camera.aspect
    for(const {at,screen} of clear){
      screen.copy(at).applyMatrix4(camera.matrixWorldInverse)
      screen.z=-screen.z
      screen.x/=hw*screen.z
      screen.y/=hh*screen.z
    }
    paper.count=jackpot?pieces.length:112
    for(let i=0;i<paper.count;i++){
      const {delay,reach,speed,phase,flutter,depth,size}=pieces[i]
      const s=i%2===0?1:-1
      const age=Math.max(0,time-delay)
      const turn=phase+age*flutter
      const x=s*(.943-reach*(1-Math.exp(-age*2.17))+.057*Math.sin(turn*.77))
      const y=-.42+speed*(1-Math.exp(-age*3.5))-age*1.04+.048*Math.sin(turn)
      const edge=Math.max(Math.abs(x),.66-y)
      const pauseCorner=1-smooth(Math.min(x,y),.695,.786)
      let scale=smooth(age,0,.055)*smooth(y,-.575,-.396)*smooth(edge,.29,.465)*pauseCorner
      for(const {screen,w,h} of clear){
        const dx=Math.abs(x-screen.x)*hw*screen.z-w
        const dy=Math.abs(y-screen.y)*hh*screen.z-h
        scale*=smooth(Math.max(dx,dy),0,.077)
      }
      const length=scale*size*depth*2*Math.min(hw,hh)
      piece.position.set(x*hw*depth,y*hh*depth,-depth)
      piece.rotation.set(.88*Math.cos(turn),turn,phase+.88*turn)
      piece.scale.set(length*(i%4===0?.76:.47),length,length*.87)
      piece.updateMatrix()
      paper.setMatrixAt(i,piece.matrix)
      paper.setColorAt(i,tint.copy(inks[i%inks.length]).multiplyScalar(.93+.47*Math.cos(2*turn)))
    }
    paper.instanceMatrix.needsUpdate=true
    paper.instanceColor!.needsUpdate=true
  }
  return {launch,dispose:()=>paper.dispose()}
}

export function createCasino(){
  const scene=new Scene(),camera=new PerspectiveCamera(38,16/9,.035,18)
  scene.background=new Color(ink)
  scene.fog=new Fog('#170d2a',3.37,8.7)
  const body=new MeshLambertMaterial({vertexColors:true})
  const light=new MeshBasicMaterial({vertexColors:true})
  const metal=new MeshPhongMaterial({vertexColors:true,specular:'#f1bc86',shininess:39})
  const falloff=halo()
  const glow=new MeshBasicMaterial({map:falloff,vertexColors:true,transparent:true,depthWrite:false,
    blending:AdditiveBlending,visible:!!falloff})
  const palette:Finishes={body,trim:metal,oak:body,fabric:body,glass:glow,light,print:light,signage:light,contact:body}
  const key=new DirectionalLight('#ffe3bf',2.07)
  key.position.set(-1.51,3.25,2.71)
  key.castShadow=true
  key.shadow.mapSize.set(1024,1024)
  Object.assign(key.shadow.camera,{left:-2.1,right:2.1,top:2.1,bottom:-2.1,near:1,far:10})
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias=-.0001
  key.shadow.normalBias=.002
  const rim=new DirectionalLight('#ff78ac',2.9)
  rim.position.set(1,1,-2.6)
  const table=new PointLight('#ffce73',.73,2.7,1.6)
  table.position.set(0,1.78,.4)
  const side=new DirectionalLight('#96c9ff',.82)
  side.position.set(1,.15,.1)
  scene.add(key,rim,side,table,new HemisphereLight('#eee1ff','#c46c79',1.34))
  warehouse(scene,palette)
  const hosts=casinoHosts(scene,body)
  const wheel=roulette(scene,palette)
  const foil=confetti(scene,camera)

  function pose(elapsed:number,spin:number|null,pocket:number,win:boolean,reduced=false){
    const t=spin??-1
    const close=reduced?0:smooth(t,.26,1.35)-smooth(t,3.02,3.73)
    const arrive=reduced?1:smooth(elapsed,0,1.03)
    const drift=reduced?0:Math.sin(elapsed*.47)*.044
    const burst=win&&!reduced?smooth(t,2.47,2.61)-smooth(t,2.61,3.3):0
    table.intensity=.71+1.54*burst
    camera.position.set(drift*(1-close)+.27*(1-arrive),
      2.19+.4*close+.16*(1-arrive),2.63-1.34*close+.71*(1-arrive))
    camera.lookAt(0,1.17-.262*close,.063+.136*close)
    camera.fov=2*Math.atan((.329+.053*close)/Math.min(1,camera.aspect*.823))*180/Math.PI
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const palm=hosts(elapsed,t,win,reduced)
    wheel.pose(elapsed,spin,pocket,win,reduced,palm)
    foil.launch(win&&!reduced?t:-1,pocket===0)
  }
  function dispose(){
    const materials=new Set<Material>(Object.values(palette))
    scene.traverse(o=>{
      if(o instanceof Mesh){
        o.geometry.dispose()
        materials.add(o.material)
      }
    })
    materials.forEach(m=>m.dispose())
    key.shadow.dispose()
    falloff?.dispose()
    wheel.dispose()
    foil.dispose()
  }
  pose(0,null,0,false)
  return {scene,camera,pose,dispose}
}

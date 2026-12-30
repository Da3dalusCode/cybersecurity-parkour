import {BufferGeometry,CanvasTexture,DoubleSide,Float32BufferAttribute,Group,Mesh,MeshBasicMaterial,SRGBColorSpace} from 'three'
import {COFFEE_SPEED} from '../game/shift'
import type {Engine} from '../game/engine'
import {CARTS,CART_DEPTH,CART_WIDTH,COFFEE,CUP_X,CUP_Z,TRAY,WORKTOP} from './coffeeLayout'
import {SetBuilder} from './geometry'
import type {Art} from './finishes'

const dark='#192931',chrome='#c5c9c2',gold='#de9341',cream='#ffeed3',red='#c34522',half=Math.PI/2

// Switch the signs and the drink together, including when rewinding a replay.
// Both states share a texture so pickups never require redrawing or uploading.
function enamel(){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=1024
  const c=canvas.getContext('2d')!
  c.textAlign='center'
  for(const ready of [false,true]){
    const text=ready?'+'+Math.round(100*(COFFEE_SPEED-1))+'% SPEED':'EMPTY'
    const accent=ready?'#ffc258':'#b1baba',ink=ready?'#ffefcc':'#859290'
    c.fillStyle=ready?'#113336':'#1f2a2c';c.fillRect(0,0,512,512)
    c.lineWidth=6;c.strokeStyle=ready?'#eaa950':'#586869';c.strokeRect(10,10,492,268)
    c.font='800 113px Barlow, sans-serif'
    c.fillStyle=ink;c.fillText('COFFEE',256,136,446)
    c.fillStyle=accent;c.fillRect(37,156,438,91)
    c.font='800 66px Barlow, sans-serif'
    c.fillStyle='#153737';c.fillText(text,256,224,419)
    c.lineWidth=4;c.strokeRect(9,298,494,204)
    c.font='700 99px Kalam, cursive'
    c.fillStyle=ink;c.fillText('Espresso',256,404,446)
    c.font='800 58px Barlow, sans-serif'
    c.fillStyle=accent;c.fillText(text,256,483)
    c.translate(0,512)
  }
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  map.repeat.y=.5
  return map
}

function machine(m:SetBuilder){
  m.bevel(0,.037,0,.574,.074,.498,.018,dark)
  m.bevel(0,.21,-.134,.548,.37,.216,.026,'#243941')
  m.block(0,.228,-.023,.517,.31,.014,'#778489')
  m.bevel(0,.43,0,.59,.192,.508,.042,red)
  m.block(0,.412,.254,.53,.107,.011,chrome)
  m.block(0,.481,.253,.483,.008,.009,'#ffbf85','light')
  m.block(0,.333,.154,.473,.008,.037,'#fff0c4','light')
  for(const x of [-.21,.21]){
    m.block(x,.203,-.012,.047,.282,.037,'#d8d3bf')
    m.at(x,.411,.27,0,half).can(0,0,0,.036,.034,dark,1,12)
    m.block(x,.421,.288,.004,.025,.003,cream)
    for(let k=0;k<5;k++)m.block(Math.sign(x)*.296,.438,-.153+k*.027,.003,.073,.011,'#732f24')
  }
  // Boiler gauge, switches, split group head and a steam wand.
  const dial=m.at(-.067,.411,.26,0,half)
  dial.can(0,.01,0,.05,.02,dark,1,16)
  dial.can(0,.022,0,.042,.005,cream,1,16)
  dial.rod([0,.026,0],[.019,.026,-.027],.005,red)
  for(let i=0;i<3;i++){
    m.block(.042+i*.042,.409,.267,.033,.046,.017,dark)
    m.block(.042+i*.042,.412,.277,.019,.018,.005,i?'#ffce7c':'#88e7bf','light')
  }
  m.can(-.063,.314,.113,.085,.053,chrome,1,14)
  m.can(-.063,.284,.113,.078,.024,dark,1,14)
  m.can(-.063,.267,.113,.028,.02,chrome)
  m.rod([-.09,.28,.139],[-.239,.28,.287],.029,dark)
  m.wire([[.178,.341,.115],[.185,.277,.124],[.237,.168,.184],[.21,.123,.201]],.009,chrome,5,5)
  m.block(0,.077,.113,.516,.011,.213,'#43545b')
  for(let i=0;i<11;i++)m.block((i-5)*.046,.086,.113,.017,.009,.189,chrome)
  for(const x of [-.154,.154]){
    m.can(x,.527,-.039,.116,.018,dark)
    m.can(x,.559,-.039,.101,.053,'#5c3926',1.08,14)
    m.can(x,.59,-.039,.116,.016,chrome,1,14)
  }
}

function cartModel(art:Art,map:CanvasTexture){
  const m=new SetBuilder()
  m.contact(0,.004,0,2.54,1.54)
  for(const x of [-.54,.54])for(const z of [-.225,.225]){
    m.contact(x,.004,z,.32,.25)
    const wheel=m.at(x,.078,z,0,half)
    wheel.can(0,0,0,.078,.065,dark,1,12)
    wheel.can(0,0,0,.044,.074,chrome,1,12)
    m.block(x,.144,z,.053,.098,.079,chrome)
  }
  m.bevel(0,.528,0,1.283,.725,.612,.032,'#163637')
  for(const h of [.195,.86]){
    m.block(0,h,0,1.311,.041,.635,dark)
    m.block(0,h+.008,0,1.318,.011,.64,gold)
  }
  for(let i=-8;i<=8;i++){
    m.block(i*.072,.528,.311,.06,.6,.023,i%3?'#ad6135':'#c17848')
    m.block(i*.072,.528,-.311,.06,.6,.023,'#9e5735')
  }
  for(let i=0;i<4;i++){
    const end=i%2,w=end?.526:.826,h=w*(end?288:224)/512
    const face=m.at(0,.526,0,i*half).at(0,0,i%2?.648:.328)
    face.block(0,0,0,w+.035,h+.035,.021,gold)
    face.print(0,0,.012,w,h,[0,end?224/512:0,1,h/w])
  }
  m.bevel(0,WORKTOP-.033,0,CART_WIDTH,.066,CART_DEPTH,.017,'#d69b5e')
  m.block(0,.886,0,1.354,.02,.67,'#ffd881','light')
  const table=m.at(0,WORKTOP,0)
  machine(table.at(-.325,0,-.041))
  table.contact(-.325,0,-.041,.81,.627)
  table.contact(CUP_X,0,CUP_Z,.35,.273)
  // Paper napkins and stir sticks at the back. Leave the hot cup out front.
  table.block(.205,.052,-.182,.216,.104,.14,dark)
  table.contact(.205,0,-.182,.357,.256)
  for(let i=0;i<6;i++)table.at(.204,.118+i*.006,-.137-i*.018,0,.22-i*.095).block(0,0,0,.172,.084,.01,cream)
  table.can(.485,.069,-.174,.078,.138,'#7a532f',1.11,14)
  table.can(.485,.138,-.174,.078,.003,'#402725')
  table.contact(.485,0,-.174,.28,.267)
  for(let i=0;i<9;i++){
    table.at(.485+.036*Math.sin(i*2.38),.162,-.174+.032*Math.cos(i*2.38),i,.12,i*.052-.22)
      .block(0,0,0,.013,.18+.028*Math.cos(i*2),.006,i%2?'#edbf83':'#d48f54')
  }
  table.can(CUP_X,.006,CUP_Z,.13,.012,dark,1,16)
  table.can(CUP_X,.014,CUP_Z,.126,.008,'#ffbe4d',1,16,'light')
  table.can(CUP_X,TRAY-.001,CUP_Z,.114,.003,'#59382e',1,16)
  return m.finish('Espresso cart',{...art.materials,print:new MeshBasicMaterial({map})})
}

function takeaway(art:Art){
  const cup=new SetBuilder()
  cup.can(0,.093,0,.055,.186,cream,1.32,20)
  cup.can(0,.007,0,.056,.009,'#e1b488',1,20)
  cup.can(0,.095,0,.062,.095,'#da5522',1.135,20)
  for(const y of [.052,.137])cup.can(0,y,0,.062+y*.078,.008,'#ffb233',1,20)
  for(let i=0;i<3;i++){
    const side=cup.at(0,.095,0,i*Math.PI*2/3).at(0,0,.067,0,0,-.54)
    side.orb(0,0,0,.038,.055,.009,dark)
    side.wire([[-.002,-.022,.004],[.004,-.008,.005],[-.004,.009,.005],[.002,.022,.004]],.0019,cream,5)
  }
  cup.can(0,.186,0,.078,.015,dark,1,22)
  cup.can(0,.2,0,.075,.016,'#364348',.92,22)
  cup.can(0,.209,0,.061,.004,dark,1,22)
  cup.ball(0,.212,.045,.029,.003,.013,'#0c1015')
  return cup.finish('Takeaway coffee',art.materials)
}

// Two slender, tapering curls. Their edges fade to zero alpha. Using two
// intersecting strips per curl keeps steam visible from any approach.
function vapour(){
  const geometry=new BufferGeometry(),indices:number[]=[],rgba:number[]=[]
  const rows=14
  const position=new Float32BufferAttribute(new Float32Array(4*rows*3*3),3)
  for(let k=0;k<4;k++)for(let j=0;j<rows;j++){
    const t=j/(rows-1),i=(k*rows+j)*3
    for(let a=0;a<3;a++)rgba.push(1,.91,.76,a===1?.69*Math.sin(Math.PI*Math.pow(t,.64))*(1-t):0)
    if(j)indices.push(i-3,i-2,i,i-2,i+1,i,i-2,i-1,i+1,i-1,i+2,i+1)
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position',position)
  geometry.setAttribute('color',new Float32BufferAttribute(rgba,4))
  const mat=new MeshBasicMaterial({transparent:true,depthWrite:false,side:DoubleSide,vertexColors:true})
  mat.forceSinglePass=true
  const mesh=new Mesh(geometry,mat)
  mesh.name='Steam'
  let previous=-1
  function update(time:number){
    if(time===previous)return
    previous=time
    for(let k=0;k<4;k++)for(let j=0;j<rows;j++){
      const t=j/(rows-1),phase=k<2?0:2.6
      const curl=phase+9*t-2.9*time
      const x=(.016+t*.061)*Math.sin(curl)+t*.023,z=(.01+t*.046)*Math.cos(curl)
      const w=.012+.058*t
      for(let a=-1;a<=1;a++)
        position.setXYZ((k*rows+j)*3+1+a,x+(k%2?0:w*a),t*(k<2?.42:.34),z+(k%2?w*a:0))
    }
    position.needsUpdate=true
  }
  update(0)
  return {mesh,update}
}

// A floor swap only moves one shared model. No new lights or shadow passes.
export function createCoffee(site:Group,art:Art){
  const signs=enamel(),counterSign=signs.clone()
  const cart=cartModel(art,signs),drink=takeaway(art),steam=vapour()
  const lights=cart.getObjectByName('Espresso cart · light')!
  const plaque=new SetBuilder()
  // The cupboard door above the built-in brewer.
  plaque.print(16.646,2.092,-13.203,.44,.2475,[0,224/512,1,288/512])
  const cabinet=plaque.finish('Coffee sign',{...art.materials,print:new MeshBasicMaterial({map:counterSign})})
  drink.traverse(o=>o.castShadow=false)
  const kitchen=drink.clone()
  kitchen.position.set(...COFFEE[0])
  kitchen.scale.y=.95
  steam.mesh.position.set(0,.207,.045)
  const kitchenSteam=steam.mesh.clone()
  kitchenSteam.scale.y=.29
  kitchen.add(kitchenSteam)
  drink.add(steam.mesh)
  cart.add(drink)
  drink.position.set(CUP_X,WORKTOP+TRAY,CUP_Z)
  site.add(cart,kitchen,cabinet)
  let current=0
  return (game:Engine,floor:number,replay:boolean,reduced:boolean)=>{
    const {shift,clock}=game
    if(floor!==current){
      const {x,z,yaw}=CARTS[floor-1]
      current=floor
      cart.position.set(x,0,z)
      cart.rotation.y=yaw
    }
    const time=replay?game.tape.current?.time:shift.elapsed
    drink.visible=lights.visible=!game.lab&&shift.coffeeReady(floor,time)
    signs.offset.y=drink.visible?0:.5
    cabinet.visible=floor===1
    const ready=cabinet.visible&&!game.lab&&shift.coffeeReady(0,time)
    counterSign.offset.y=ready?0:.5
    kitchen.visible=ready&&shift.roam
    const p=game.avatar.root.position
    steam.mesh.visible=Math.abs(p.x-cart.position.x)+Math.abs(p.z-cart.position.z)<16
    kitchenSteam.visible=Math.abs(p.x-kitchen.position.x)+Math.abs(p.z-kitchen.position.z)<10
    if(kitchen.visible&&kitchenSteam.visible||drink.visible&&steam.mesh.visible)steam.update(reduced?0:clock)
  }
}

import {CanvasTexture,MathUtils,Mesh,MeshBasicMaterial,MeshLambertMaterial,RingGeometry,SRGBColorSpace,type Scene,type Vector3} from 'three'
import {SetBuilder,type Finishes} from './geometry'
import {SPIN_TIME,pocketColor} from '../game/roulette'
import type {Point} from '../game/types'

// Single-zero wheel, clockwise from the green pocket. Red and black alternate.
const order=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26]
const tau=Math.PI*2
const arc=tau/order.length
const ink='#101226',red='#ce173d',green='#059061',bone='#fff0c8',gold='#ffcb65',brass='#be7a27'
const smooth=MathUtils.smoothstep
const polar=(r:number,y:number,a:number):Point=>[r*Math.sin(a),y,r*Math.cos(a)]
const colours={green,red,black:ink}
const colour=(pocket:number)=>colours[pocketColor(pocket)]

// One set of baked markings per table. Tangent-aligned numbers are upright
// when their pocket reaches the front edge.
function lettering(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1536
  const ctx=canvas.getContext('2d')!
  ctx.save()
  ctx.translate(768,768)
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.font='bold 73px Georgia,serif'
  ctx.fillStyle='#fff9e6'
  for(const number of order){
    ctx.fillText(String(number),0,637)
    ctx.rotate(arc)
  }
  // Pack the betting grids into the unused centre of the wheel texture.
  ctx.restore()
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.fillStyle='#ffefbc'
  ctx.font='bold 44px Georgia,serif'
  for(let i=0;i<36;i++){
    ctx.fillText(String(i+1),768+80*(i%3-1),768+80*(Math.floor(i/3)-5.5))
  }
  const texture=new CanvasTexture(canvas)
  texture.anisotropy=4
  texture.colorSpace=SRGBColorSpace
  return texture
}

function velvet(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=1536;canvas.height=768
  const ctx=canvas.getContext('2d')!
  const data=ctx.createImageData(canvas.width,canvas.height)
  let seed=7188
  for(let i=0;i<data.data.length;i+=4){
    seed=(seed*16807)%2147483647
    const x=i/4%1536-768,y=Math.floor(i/6144)-333
    const radius=Math.sqrt(x*x+y*y)
    const k=.87+.21*seed/2147483647-.19*smooth(Math.abs(x),500,780)-.25*smooth(Math.abs(y),242,425)
      -.61*(1-smooth(radius,312,352))
    data.data[i]=10*k;data.data[i+1]=115*k;data.data[i+2]=97*k;data.data[i+3]=255
  }
  ctx.putImageData(data,0,0)
  ctx.strokeStyle='#cbaf73'
  for(const r of [340,348,362]){
    ctx.beginPath()
    ctx.lineWidth=r===348?3:1
    ctx.arc(768,333,r,0,tau)
    ctx.stroke()
  }
  ctx.translate(768,333)
  for(let i=0;i<72;i++){
    ctx.rotate(tau/72)
    ctx.beginPath()
    ctx.moveTo(0,344)
    ctx.lineTo(-5,354)
    ctx.lineTo(0,362)
    ctx.lineTo(5,354)
    ctx.closePath()
    ctx.stroke()
  }
  const texture=new CanvasTexture(canvas)
  texture.anisotropy=4
  texture.colorSpace=SRGBColorSpace
  return texture
}

function chip(b:SetBuilder,x:number,z:number,count:number,tint:string){
  b.can(x,.001,z,.053,.002,'#002b32',1,16)
  for(let i=0;i<count;i++){
    const c=b.at(x+Math.cos(i)*.0015,.006+i*.011,z,.133*i)
    c.can(0,0,0,.041,.0105,tint,1,20)
    for(let j=0;j<4;j++)c.at(0,0,0,j*Math.PI/4).block(0,0,0,.013,.0108,.082,bone)
    c.can(0,.0053,0,.033,.0013,tint,1,20)
  }
  b.can(x,.002+.011*count,z,.026,.001,bone,1,20)
  b.can(x,.003+.011*count,z,.023,.001,tint,1,20)
  b.at(x,.004+.011*count,z,.785).block(0,0,0,.017,.001,.017,bone)
}

function felt(b:SetBuilder){
  b.bevel(0,-.156,.21,3.38,.218,1.78,.101,'#352233')
  b.bevel(0,-.073,.21,3.39,.031,1.781,.014,brass,'trim')
  b.bevel(0,-.054,.21,3.34,.107,1.71,.048,'#086257')
  b.at(0,.0004,.104,0,-Math.PI/2).plane(0,0,0,3.12,1.56,'#ffffff','signage')
  for(const side of [-1,1]){
    const rail=b.at(1.617*side,0,.17)
    rail.bevel(0,.004,0,.172,.122,1.72,.06,'#321934')
    rail.block(-.07*side,.038,0,.01,.01,1.58,gold)
    for(let j=0;j<16;j++)rail.orb(0,.065,.096*(j-7.5),.021,.008,.021,gold,'trim')
    b.block(1.35*side,.001,.205,.005,.002,1.51,gold)
    b.block(1.377*side,.001,.205,.002,.002,1.51,gold)
  }
  b.bevel(0,0,1.02,3.38,.158,.166,.073,'#321934')
  b.block(0,.055,.961,3.24,.009,.009,gold)
  for(const side of [-1,1]){
    const layout=b.at(side*1.006,0,.204)
    for(let col=0;col<=3;col++)layout.block((col-1.5)*.112,.002,0,.004,.003,1.248,'#e1bf77')
    for(let row=0;row<=12;row++)layout.block(0,.002,(row-6)*.104,.336,.003,.004,'#e1bf77')
    for(let i=0;i<36;i++){
      const cell=layout.at((i%3-1)*.112,.002,(Math.floor(i/3)-5.5)*.104)
      cell.can(0,0,0,.041,.004,colour(i+1),1,14)
    }
    layout.at(0,.0053,0,0,-Math.PI/2).plane(0,0,0,.336,1.248,'#ffffff','print',
      [648/1536,288/1536,240/1536,960/1536])
    for(const z of [-.42,.42])layout.at(.24*side,.001,z,.785).block(0,0,0,.07,.002,.07,gold)
    for(const x of [-.146,.146])layout.block(x,.001,.692,.045,.002,.003,gold)
  }
  for(let j=0;j<3;j++){
    chip(b,-.81-.089*j,-.005+.022*j,[4,9,6][j],[red,ink,'#4142ba'][j])
    chip(b,.81+.09*j,.01-.014*j,[6,4,8][j],[ink,red,'#933199'][j])
  }
  for(const side of [-1,1]){
    chip(b,side*.895,.36,3,side===1?ink:red)
    chip(b,side*.91,.46,1,side===1?red:ink)
    chip(b,side*.803,.431,1,'#4049bb')
  }
}

function band(b:SetBuilder,c:string,rows:[number,number][],metal=false){
  b.shell(112,rows.length,(a,j)=>polar(rows[j][0],rows[j][1],a),c,metal?'trim':'body',
    a=>metal?.88+.11*Math.cos(8*a)+.23*Math.sin(3*a):.96+.04*Math.cos(9*a))
}

export function roulette(scene:Scene,palette:Finishes){
  const labels=lettering()
  const cloth=velvet()
  const print=new MeshBasicMaterial({map:labels,transparent:true,depthWrite:false,visible:!!labels})
  const fabric=new MeshLambertMaterial({map:cloth,visible:!!cloth})
  const table=new SetBuilder(),drum=new SetBuilder()
  felt(table)
  // Wood shell, gilded lips and a sloping mahogany ball track.
  band(table,'#47212b',[[.621,.001],[.654,.047],[.655,.109],[.647,.127],[.624,.134],[.61,.129]])
  band(table,brass,[[.655,.034],[.663,.043],[.663,.052],[.657,.059],[.653,.06]],true)
  band(table,gold,[[.657,.104],[.659,.118],[.646,.135],[.64,.137]],true)
  band(table,'#933d27',[[.641,.136],[.615,.141],[.602,.14],[.598,.124],[.594,.111],[.574,.107],[.52,.052]])
  band(table,brass,[[.609,.141],[.597,.143],[.591,.137],[.591,.121],[.594,.112]],true)
  band(table,'#351328',[[.583,.114],[.56,.098],[.547,.086],[.521,.069],[.502,.065]])
  band(table,gold,[[.531,.075],[.526,.081],[.519,.081],[.513,.072],[.51,.067]],true)
  for(let j=0;j<16;j++){
    const pin=table.at(0,0,0,tau*j/16)
    pin.ball(0,.096,.544,.044,.031,.024,gold,'trim')
    pin.orb(0,.14,.627,.014,.008,.014,bone,'light')
  }
  // Sloped centre cone, ebony hub and a spinning brass turret.
  band(drum,'#401827',[[.323,.035],[.281,.057],[.195,.097],[.14,.117],[.046,.132]])
  for(const r of [.15,.18,.26,.306]){
    const y=.176-.416*r
    band(drum,brass,[[r+.008,y],[r,y+.004],[r-.004,y+.003]],true)
  }
  band(drum,ink,[[.118,.11],[.11,.142],[.097,.155],[.046,.159]])
  band(drum,gold,[[.096,.155],[.083,.177],[.057,.18],[.052,.198],[.028,.211]],true)
  drum.can(0,.201,0,.025,.168,brass,1,20,'trim')
  drum.orb(0,.254,0,.097,.097,.097,gold,'trim')
  drum.orb(0,.32,0,.055,.055,.055,gold,'trim')
  for(let i=0;i<4;i++){
    const arm=drum.at(0,.249,0,i*tau/4)
    arm.at(0,0,.078,0,Math.PI/2).can(0,0,0,.013,.13,gold,1,10,'trim')
    arm.orb(0,0,.144,.04,.046,.065,brass,'trim')
    arm.orb(0,0,.173,.026,.026,.026,gold,'trim')
  }
  band(drum,brass,[[.513,.048],[.513,.066],[.508,.069],[.504,.069]],true)
  band(drum,brass,[[.402,.04],[.402,.064],[.398,.071],[.39,.07],[.388,.038]],true)
  band(drum,gold,[[.322,.034],[.319,.051],[.311,.055],[.304,.05]],true)
  for(let j=0;j<order.length;j++){
    const cell=drum.at(0,0,0,-arc*j)
    const tint=colour(order[j])
    for(const [inner,outer,y] of [[.397,.509,.068],[.311,.395,.035]]){
      const a=polar(inner,y,-arc/2),b=polar(outer,y,-arc/2)
      const c=polar(outer,y,arc/2),d=polar(inner,y,arc/2)
      cell.fold(a,b,c,tint)
      cell.fold(c,d,a,tint)
    }
    const rib=cell.at(0,0,0,arc/2)
    rib.block(0,.051,.351,.006,.038,.079,brass,'trim')
    rib.block(0,.068,.453,.003,.003,.107,gold)
  }
  const base=table.finish('Rosewood rail',{...palette,print,signage:fabric})
  const rotor=drum.finish('Numbered wheel',palette)
  const ring=new Mesh(new RingGeometry(.399,.5435,112),print)
  ring.rotation.x=-Math.PI/2
  ring.position.y=.07
  rotor.add(ring)
  const ivory=new SetBuilder()
  ivory.orb(0,0,0,.048,.048,.048,'#fff6d3','light')
  ivory.orb(0,.01,.011,.033,.031,.033,'#ffffff','light')
  ivory.plane(0,0,.026,.152,.152,'#ffcd74','glass')
  const ball=ivory.finish('Ivory ball',palette)
  const streak=new SetBuilder()
  for(let j=1;j<=8;j++){
    streak.at(0,.135,0,j*.048,-Math.PI/2)
      .plane(0,-.562,0,.174,.064-j*.004,'#e6ba75','glass')
  }
  const trail=streak.finish('Ball trail',palette)
  const pointer=new SetBuilder()
  for(const sign of [-1,1]){
    const edge=pointer.at(0,0,0,sign*arc*.5)
    edge.block(0,.079,.412,.006,.008,.204,gold,'light')
  }
  pointer.at(0,.081,.449,0,-Math.PI/2).plane(0,0,0,.184,.31,'#c99533','glass')
  const marker=pointer.finish('Result lights',palette)
  base.position.set(0,.81,.11)
  base.add(rotor,ball,marker,trail)
  scene.add(base)
  function pose(elapsed:number,spin:number|null,pocket:number,win:boolean,reduced:boolean,palm?:Vector3){
    const t=spin??-1
    const u=MathUtils.clamp(t/SPIN_TIME,0,1)
    const start=reduced?0:(elapsed-(spin??0))*.126
    const target=arc*order.indexOf(pocket)
    // Counter-rotate through complete turns from the current idle angle.
    // Both rotations stop at the front, independent of frame rate or a pause.
    const travel=2*tau+MathUtils.euclideanModulo(target-start,tau)
    const advance=reduced?Number(t>=SPIN_TIME):u*(2-u)
    rotor.rotation.y=start+travel*advance
    const settle=reduced?Number(t>=SPIN_TIME):smooth(t,1.58,SPIN_TIME)
    const bounce=Math.abs(Math.sin((t-SPIN_TIME)*21))*settle*(1-settle)
    const radius=.562-.21*settle+.071*bounce
    // Give the dealer time to release the ball before its first lap.
    const roll=MathUtils.clamp((t-.28)/(SPIN_TIME-.28),0,1)
    const angle=-2.69-(tau*5-2.69)*(reduced?advance:roll*(2-roll))
    const y=.137-.076*settle+.132*bounce+.032*(smooth(t,2.12,2.31)-smooth(t,2.39,SPIN_TIME))
    ball.position.set(...polar(radius,y,angle))
    if(palm){
      const toss=smooth(t,.106,.28)
      ball.position.lerp(palm.sub(base.position),1-toss)
      ball.position.y+=.076*Math.sin(Math.PI*toss)
    }
    trail.visible=!reduced&&t>.28&&t<1.58
    trail.rotation.y=angle
    trail.scale.x=.93*smooth(t,.28,.305)*(1-smooth(t,1.06,1.58))
    marker.visible=t>=SPIN_TIME
    marker.scale.y=1+(win&&!reduced?.047*Math.sin(15*t):0)
  }
  return {pose,dispose(){labels?.dispose();cloth?.dispose()}}
}

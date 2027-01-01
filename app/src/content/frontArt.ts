import {CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace} from 'three'
import type {Art} from './finishes'
import type {UV} from './geometry'
import {FRONT_BOXES} from './frontLayout'

export const STUDIO_ROOMS=[
  {z:-11.6, name:'Build room',     accent:'#eda84b', carpet:'#64544d'},
  {z:-4.5,  name:'Equipment',      accent:'#78b5d9', carpet:'#394f66'},
  {z:2.3,   name:'Client review',  accent:'#65c69c', carpet:'#366560'},
  {z:13.5,  name:'Auditorium',     accent:'#f37d52', carpet:'#623849'},
]

function canvas(w:number,h:number){
  const sheet=document.createElement('canvas')
  sheet.width=w
  sheet.height=h
  return sheet.getContext('2d')!
}
function texture(c:CanvasRenderingContext2D){
  const map=new CanvasTexture(c.canvas)
  map.anisotropy=4
  map.colorSpace=SRGBColorSpace
  return map
}

// All wayfinding, case transfers and projection screens share one atlas.
export function studioSigns(art:Art){
  const c=canvas(1024,1024), signs:Record<string,UV>={}
  const navy='#152d39',ivory='#fbf6e9'
  function paint(key:string,x:number,y:number,w:number,h:number,bg:string){
    c.setTransform(1,0,0,1,x,y)
    c.fillStyle=bg
    c.fillRect(0,0,w,h)
    signs[key]=[(x+2)/1024,1-(y+h-2)/1024,(w-4)/1024,(h-4)/1024]
  }
  function type(str:string,x:number,y:number,size:number,fill:string,weight=700){
    c.fillStyle=fill
    c.font=weight+' '+size+'px Arial, sans-serif'
    c.fillText(str,x,y)
  }
  paint('screen',0,0,1024,512,navy)
  c.save()
  c.beginPath()
  c.rect(0,0,1024,512)
  c.clip()
  for(const [i,color] of ['#294855','#41626b','#f07c58','#efb05a','#8bd0bf'].entries()){
    c.fillStyle=color
    c.beginPath()
    c.arc(942,225,381-68*i,0,Math.PI*2)
    c.fill()
  }
  for(let n=0;n<4;n++){
    c.fillStyle=[ivory,'#8bd0bf','#ffc06d','#ec785a'][n]
    c.fillRect(55+n*57,60,55,9)
  }
  type('X C E L T E K',52,119,27,'#91d7ce')
  type('Demo',45,258,134,ivory,900)
  type('day',45,372,134,ivory,900)
  type('PRODUCT STUDIO     /     SESSION  01',55,469,22,'#c5d7d2')
  c.restore()

  for(const [i,room] of STUDIO_ROOMS.entries()){
    paint(room.name,0,512+i*128,512,128,navy)
    c.fillStyle=room.accent
    c.fillRect(0,0,108,128)
    type('0'+(i+1),21,84,58,navy,900)
    type(room.name,134,80,53,ivory)
  }
  for(const [i,key] of ['DEMO STUDIO','SUPPORT','SLIDE','CLIMB'].entries()){
    paint(key,512,512+i*96,512,96,[navy,navy,'#0875a5','#d29539'][i])
    c.textAlign='center'
    type(key,256,i>1?69:65,i>1?66:48,i===3?navy:ivory,900)
    for(const side of [-1,1]){
      c.fillStyle=i===3?navy:i===2?ivory:'#efac5c'
      if(i<2)c.fillRect(256+side*223-6,20,12,56)
      else {
        c.save()
        c.translate(256+side*205,48)
        c.rotate(i===3?Math.PI:0)
        c.beginPath()
        c.moveTo(-33,-22)
        c.lineTo(0,2)
        c.lineTo(33,-22)
        c.lineTo(33,-1)
        c.lineTo(0,24)
        c.lineTo(-33,-1)
        c.fill()
        c.restore()
      }
    }
  }
  c.textAlign='start'
  paint('tag',512,896,512,128,ivory)
  type('STUDIO   /   AV',19,68,52,navy,900)
  type('HANDLE WITH CARE',23,104,23,navy)
  for(let i=0;i<25;i++)c.fillRect(372+i*5,18,i%3+1,91)
  return {...art,signs,materials:{...art.materials,signage:new MeshBasicMaterial({map:texture(c)})}}
}

export function studioCarpet(art:Art){
  // Store the pools of light and contact shadows separately from the
  // repeating yarn detail. Neither requires additional lights or geometry.
  const scale=20,c=canvas(56*scale,31.6*scale)
  c.setTransform(scale,0,0,scale,65*scale,13.6*scale)
  c.fillStyle='#7f7770'
  c.fillRect(-65,-13.6,56,31.6)
  // Continue the gold-trimmed lane from the printer to the build desk.
  c.fillStyle='#365563'
  c.fillRect(-20.75,-12.7,11.75,2.64)
  for(const side of [-1,1]) {
    c.fillStyle='#223b50'
    c.fillRect(-20.75,-11.38+side*1.225-.095,11.75,.19)
    c.fillStyle='#eda84b'
    c.fillRect(-20.75,-11.38+side*1.147-.055,11.75,.11)
  }
  for(const [i,{z,accent,carpet}] of STUDIO_ROOMS.entries()){
    c.fillStyle=carpet
    c.fillRect(-55.25,[-13.6,-8.01,-1.06,6.1][i],34.5,[5.59,6.95,7.16,11.9][i])
    c.fillStyle='#101e2e67'
    c.fillRect(-55.25,z-1.42,34.5,2.84)
    for(const side of [-1,1]){
      c.fillStyle='#efdfb783'
      c.fillRect(-55.25,z+side*1.276,34.5,.043)
      for(let x=-54.8;x<-20.85;x+=.625)c.fillRect(x,z+side*1.118,.168,.062)
      c.fillStyle=accent
      c.fillRect(-56.6,z+side*1.45,36.9,.075)
      for(const x of [-56.6,-21.4]){
        c.fillRect(x,z+side*1.37,1.74,.15)
      }
    }
    for(let x=-60;x<=-13;x+=6){
      const pool=c.createRadialGradient(x,z,.3,x,z,3.35)
      pool.addColorStop(0,'#fff4cc5a')
      pool.addColorStop(1,'#ffefca00')
      c.fillStyle=pool
      c.fillRect(x-3.35,z-3.35,6.7,6.7)
    }
  }
  c.save()
  c.transform(1,-.34,0,1,0,-22.1)
  const sunlight=c.createLinearGradient(-65,0,-53,0)
  sunlight.addColorStop(0,'#e4f6ff16')
  sunlight.addColorStop(.27,'#fff7db99')
  sunlight.addColorStop(.56,'#ffeec765')
  sunlight.addColorStop(1,'#ffe9d500')
  c.fillStyle=sunlight
  for(let i=0;i<13;i++)c.fillRect(-65,-13.63+2.65*i,12,2.5)
  c.restore()
  for(const b of FRONT_BOXES){
    if(b.ramp||b.y-b.h/2>.05||b.y<0)continue
    const span=b.kind==='wall'?.78:.42
    const shade=c.createRadialGradient(0,0,0,0,0,1)
    shade.addColorStop(0,'#14162989')
    shade.addColorStop(.61,'#14162953')
    shade.addColorStop(1,'#18152700')
    c.save()
    c.translate(b.x,b.z)
    c.scale(b.w*.66+span,b.d*.66+span)
    c.fillStyle=shade
    c.fillRect(-1,-1,2,2)
    c.restore()
  }
  const finish=art.floor.clone()
  finish.map=texture(c)
  finish.onBeforeCompile=art.floor.onBeforeCompile
  finish.customProgramCacheKey=art.floor.customProgramCacheKey
  const floor=new Mesh(new PlaneGeometry(56,31.6),finish)
  floor.name='Studio carpet'
  floor.rotation.x=-Math.PI/2
  floor.position.set(-37,0,2.2)
  floor.receiveShadow=true
  return floor
}

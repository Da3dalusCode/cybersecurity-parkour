import {MeshLambertMaterial,type Group} from 'three'
import {SetBuilder} from './geometry'
import {ANNEX} from './roofAnnexLayout'
import {canvas,sequence,tex,type RoofPaint} from './roofFinishes'
import {fadeShadows} from './lighting'

// One world-aligned sheet for both levels and the bridge. The built-in
// contact shadows stay readable on mobile with shadow maps disabled.
export function northPaving(room:Group,paint:RoofPaint){
  const w=1024,h=1792,c=canvas(w,h),rand=sequence(971)
  c.save()
  c.scale(w/45,h/74)
  c.translate(-110,84)
  function rect(x:number,z:number,width:number,depth:number,tone:string){
    c.fillStyle=tone;c.fillRect(x,z,width,depth)
  }
  function tile(x:number,z:number,width:number,depth:number,u:number,v:number,palette:string[]){
    rect(x,z,width,depth,'#77746b')
    for(let i=x;i<x+width-.01;i+=u)for(let j=z;j<z+depth-.01;j+=v){
      const dx=Math.min(u,x+width-i),dz=Math.min(v,z+depth-j)
      rect(i,j,dx-.031,dz-.031,palette[Math.floor(rand()*palette.length)])
      rect(i,j,dx-.032,.047,'#fffded4d')
      rect(i,j,.046,dz-.033,'#fffde320')
    }
  }
  function edge(x:number,z:number,width:number){
    rect(x,z,width,.33,'#494c47')
    for(let j=.14;j<width-.15;j+=.38){
      c.save()
      c.translate(x+j,z+.167);c.rotate(.52)
      rect(-.09,-.188,.18,.376,'#ffc966')
      c.restore()
    }
  }
  tile(110,-84,45,60,1.2,1.2,['#bcb9ae','#bebbb2','#c4c0b6','#c1bfb8','#c2beb1'])
  tile(110,-84,45,20,1.5,1,['#8d9495','#a2a7a5','#9aa19f','#99a3a7'])
  tile(143.6,-64,4.8,7,1.2,1,['#929da1','#909797'])
  // The planting room uses warm clay pavers and a central drain.
  tile(111.6,-54,8.8,19,.55,.55,['#cf956b','#dba67b','#bd8668','#c68b62'])
  for(const x of [113.2,118.64,143.28,148.48]){
    const z=x<140?-54:-50
    rect(x,z,.17,19,'#55504a')
    for(let j=z;j<z+19;j+=.134)rect(x,j,.17,.06,'#a6a59d')
  }
  for(const x of [143.82,148.11]){
    rect(x,-79,.085,21.9,'#ffcb6d')
    rect(x,-49.84,.085,23.55,'#e5c783')
  }
  for(const z of [-78.2,-73.75])rect(114,z,34.2,.087,'#ffcb6d')
  for(const z of [-69.6,-64.8])edge(144.11,z,3.78)
  edge(113,-64.39,5.5)
  rect(113,-64,5.47,6.6,'#809756')
  for(let j=0;j<3200;j++)rect(113+rand()*5.45,-64+rand()*6.49,.07,.13,rand()>.5?'#c4ca7b6b':'#495e353b')
  // Slip-resistant timber in the gardens and galvanized gratings on the
  // service side of the skywalk. Preserve the 5 m clear paths at each end.
  const wood=['#b17e57','#bc845b','#bb855d','#c88f63','#c9996c']
  tile(112,-33.5,42,5,.21,2.5,wood)
  tile(149,-24,5,14,.21,3.5,wood)
  tile(143,-24,5,14,1.25,2,['#849094','#919997','#879397'])
  for(let j=-24;j<-10;j+=.12)rect(143,j,5,.04,'#24364569')
  for(const x of [143.4,147.46,149.4,153.5])rect(x,-24,.083,14,'#ffda86')
  for(const z of [-23.91,-10.17])rect(143,z,11,.1,'#424b4c')
  for(const b of ANNEX){
    if(b.kind==='floor'||b.kind==='ramp'||b.kind==='stair'||b.label==='glassRoof')continue
    for(let j=6;j>=1;j--){
      const k=j*j*.013
      c.fillStyle=j>2?'#2630320c':'#2b211f2f'
      c.beginPath()
      c.roundRect(b.x-b.w*.5-k,b.z-b.d*.5-k,b.w+2*k,b.d+2*k,k)
      c.fill()
    }
  }
  c.restore()
  const dots=c.getImageData(0,0,w,h)
  for(let i=0;i<dots.data.length;i+=4){
    const n=(rand()-.5)*18
    dots.data[i]+=n;dots.data[i+1]+=n;dots.data[i+2]+=n
  }
  c.putImageData(dots,0,0)
  const material=new MeshLambertMaterial({map:tex(c)})
  fadeShadows(material)
  const m=new SetBuilder()
  const sheet=(x:number,z:number,y:number,w:number,d:number)=>{
    m.at(x+w/2,y,z+d/2,0,-Math.PI/2).plane(0,0,0,w,d,'#fff','trim',
      [(x-110)/45,(-10-z-d)/74,w/45,d/74])
  }
  sheet(110,-84,2.8,45,20)
  sheet(143.6,-64,2.8,4.8,7)
  sheet(110,-64,0,45,40)
  sheet(143,-24,0,11,14)
  room.add(m.finish('North terrace stone, raised deck and garden boardwalk',{...paint.mats,trim:material}))
}

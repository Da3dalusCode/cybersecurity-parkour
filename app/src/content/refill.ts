import { Group, MathUtils, MeshLambertMaterial, Vector3, type PerspectiveCamera } from 'three'
import type { Art } from './finishes'
import { SetBuilder } from './geometry'

// The close-up is staged at the blue nozzle, on the grille in the bistro.
const X=-.955, Y=1.174, Z=31.755
const pourY=1.343
const smooth=(t:number,a:number,b:number)=>MathUtils.smoothstep(t,a,b)
const tau=Math.PI*2

// Thumb and fingers pinch the rim, let it seat, then take a side grip.
export const refillGrip=(t:number)=>.10+.492*(smooth(t,.206,.302)-smooth(t,.601,.664))+.82*smooth(t,.73,.817)
export const refillPalm=(t:number)=>-1.47*(1-smooth(t,.642,.755))

export function createRefill(room:Group,art:Art) {
  const props=new Group()
  props.name='Water break'
  props.visible=false
  room.add(props)
  const part=(name:string,draw:(s:SetBuilder)=>void,parent=props,liquid=false)=>{
    const b=new SetBuilder()
    draw(b)
    const result=b.finish(name,liquid?{...art.materials,body:new MeshLambertMaterial({
      vertexColors:true,transparent:true,opacity:.924,depthWrite:false,
    })}:art.materials)
    if(liquid)result.children.forEach(mesh=>{mesh.renderOrder=1;mesh.castShadow=false})
    parent.add(result)
    return result
  }
  // Same silhouette and zig-zag bands as motionCup. The shell has an open
  // mouth so the surface of the water remains visible throughout the pour.
  const cup=part('Andrew’s water bottle',b=>{
    b.can(0,-.089,0,.038,.008,'#a7c9d9',1.077,28)
    b.can(0,-.091,0,.0381,.004,'#69899a',1,28)
    b.shell(32,2,(a,j)=>{
      const r=.041+j*.002
      return [r*Math.sin(a),j?.078:-.085,r*Math.cos(a)]
    },'#8ed7ff','glass')
    for(const [h,r] of [[-.07,.042],[.043,.0437]]) {
      b.shell(40,2,(a,j)=>[r*Math.sin(a),h+.015*Math.abs(Math.sin(5*a))+.0056*j,r*Math.cos(a)],
        '#ff6a29')
    }
    for(const [y,r,w,col] of [[.076,.0435,.0031,'#e2f2ff'],[.081,.042,.0018,'#b3ccde'],
      [-.083,.041,.0016,'#cef0ff']] as const) {
      b.shell(32,10,(a,j)=>{
        const u=j*tau/9,ring=r+w*Math.cos(u)
        return [ring*Math.sin(a),y+w*Math.sin(u),ring*Math.cos(a)]
      },col)
    }
    for(const a of [1.91,2.07,3.82]) {
      const at=(y:number)=>{
        const r=.0431+y*.012
        return [r*Math.sin(a),y,r*Math.cos(a)] as [number,number,number]
      }
      b.wire([at(-.047),at(-.014),at(.039)],a===1.91?.0014:.00065,'#f5ffff',6,4,'glass')
    }
  })
  cup.children.forEach(m=>{if(m.name.endsWith('glass'))m.renderOrder=3})
  const lid=part('Orange screw cap',b=>{
    b.can(0,-.002,0,.046,.017,'#ff5c13',1,32)
    b.can(0,.0085,0,.046,.004,'#ff8938',.891,32)
    b.can(0,.0104,0,.037,.0009,'#ff7024',1,32)
    b.can(0,-.009,0,.0462,.002,'#cd4210',1,32)
    for(let i=0;i<48;i++)b.at(0,0,0,i*tau/48).block(0,-.002,.0458,.0019,.011,.00136,'#fa772b')
  })
  const water=part('Chilled water',b=>{
    b.shell(32,4,(a,j)=>{
      const r=[.039,.04,.0413,.0001][j]
      return [r*Math.sin(a),[0,.004,.144,.144][j],r*Math.cos(a)]
    },'#258fcc','body',(a,j)=>[.53,.8,1.1,1.46][j]*(1+.132*Math.cos(a*4)))
  },cup,true)
  water.position.y=-.084
  const surface=part('Meniscus',b=>{
    b.can(0,0,0,.0403,.0008,'#67c5e9',1,32)
    for(const phase of [0,2.6]) b.wire(Array.from({length:8},(_,i)=>{
      const a=phase+i*.22
      return [.037*Math.sin(a),.0007,.037*Math.cos(a)]
    }),.001,'#cffaff')
  },cup)
  const ripple=part('Ripples',b=>{
    for(const r of [.016,.032])b.wire(Array.from({length:21},(_,j)=>{
      const a=j*tau/20
      return [r*Math.sin(a),.001,r*Math.cos(a)]
    }),.00088,'#bef1fb',20)
    b.orb(0,.001,0,.021,.006,.019,'#e0f9ff')
    for(let i=0;i<10;i++){
      const a=i*2.37,r=.006+i*.0022,d=.002+i%3*.0013
      b.orb(Math.cos(a)*r,.004+(i%4)*.003,Math.sin(a)*r,d,d*1.21,d,'#d6f4ff')
    }
  },surface)
  const stream=part('Cold tap',b=>{
    b.shell(14,18,(a,j)=>{const r=.0073-.0026*j/17+.00032*Math.cos(a*3+j);return [r*Math.sin(a),-j/17,r*Math.cos(a)]},'#5dc7e9','body',(a,j)=>.96+.18*Math.sin(5*a+j*.5))
    b.can(-.0042,-.5,-.0035,.00131,1,'#e5fbff',1.34,6)
    b.can(-.0006,-.5,-.0052,.00142,1,'#b9efff',1.24,7)
  })
  const baseShadow=part('Tray contact',b=>b.contact(0,0,0,.129,.122))
  baseShadow.position.set(X,Y-.0925,Z)
  const capShadow=part('Cap contact',b=>b.contact(0,0,0,.137,.137))
  capShadow.position.set(-1.106,1.016,31.585)
  const target=new Vector3()
  return (t:number,wrist:Vector3,camera:PerspectiveCamera)=>{
    props.visible=t>=0
    if(!props.visible)return
    const draw=smooth(t,.826,.983),lift=smooth(t,.876,1)
    cup.position.set(X-.068*draw,Y+.154*lift,Z-.18*draw)
    baseShadow.visible=lift<.14
    baseShadow.position.z=cup.position.z
    baseShadow.position.x=cup.position.x
    const fill=smooth(t,.032,.466)
    water.scale.y=.049+.951*fill
    surface.position.y=water.position.y+.144*water.scale.y
    const level=Y+surface.position.y
    const start=smooth(t,.415,.474),end=smooth(t,0,.057)
    const head=MathUtils.lerp(pourY,level,start),tail=MathUtils.lerp(pourY,level,end)
    stream.visible=end>0&&head>tail
    stream.position.set(X,head,Z)
    const width=1+.12*Math.sin(t*162)
    stream.scale.set(width,Math.max(.0001,head-tail),width)
    ripple.visible=t>.045&&t<.513
    ripple.scale.setScalar((.82+.18*Math.sin(t*116))*(1-smooth(t,.452,.52)))
    ripple.rotation.y=t*56
    const reach=smooth(t,.038,.234),pick=smooth(t,.31,.506)
    const align=smooth(t,.449,.59),seat=smooth(t,.584,.629),turn=smooth(t,.623,.673)
    lid.position.set(-1.106+.151*align,1.026+.249*pick-.0095*seat,31.585+.17*align)
    lid.rotation.y=-turn*.81
    lid.rotation.z=.086*Math.sin(Math.PI*pick)
    if(t>=.629)lid.position.copy(cup.position).y+=.0915
    capShadow.visible=pick<.085
    wrist.copy(lid.position)
    wrist.x-=.013+.051*(1-reach)
    wrist.y+=.05+.063*(1-reach)
    wrist.z-=.106+.173*(1-reach)
    const release=smooth(t,.642,.74),regrip=smooth(t,.728,.818)
    wrist.lerp(target.set(cup.position.x-.061,
      cup.position.y-.008,cup.position.z-.078),release)
    const away=release-regrip
    wrist.x-=.066*away
    wrist.z-=.068*away
    camera.position.set(-1.292,1.454+.065*lift,31.283-.166*draw)
    camera.lookAt(X-.051-.024*draw,Y-.03+.183*lift,Z-.058-.142*draw)
    camera.fov=(45+6*(1-smooth(t,.32,.56)))/Math.min(1,Math.max(.66,camera.aspect/1.25))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
}

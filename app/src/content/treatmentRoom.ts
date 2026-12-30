import {Color,DirectionalLight,Fog,HemisphereLight,Mesh,MeshBasicMaterial,MeshStandardMaterial,Scene} from 'three'
import {SetBuilder,type Finishes} from './geometry'

// This cutaway keeps both approach lanes clear even if Andrew lands against
// a wall, on stairs, or at the edge of the roof.
export function treatmentRoom(){
  const scene=new Scene()
  scene.background=new Color('#8ec4c7')
  scene.fog=new Fog('#9cd0d4',5.5,16)
  const sun=new DirectionalLight('#fff1db',2.25)
  sun.position.set(-2.28,3.04,1.8)
  sun.castShadow=true
  sun.shadow.mapSize.set(1024,1024)
  Object.assign(sun.shadow.camera,{left:-3,right:3,bottom:-3,top:3,near:1.3,far:12})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.0035
  sun.shadow.bias=-.00009
  const rim=new DirectionalLight('#c0eeff',1.55)
  rim.position.set(2,3,-4)
  scene.add(sun,rim,new HemisphereLight('#fff6ee','#d6ced3',1.74))
  const body=new MeshStandardMaterial({vertexColors:true,roughness:.74})
  const light=new MeshBasicMaterial({vertexColors:true})
  const palette:Finishes={body,light,trim:body,oak:body,fabric:body,glass:body,print:light,signage:light,contact:body}
  const b=new SetBuilder()
  const ink='#183149',aqua='#307b82',pale='#d3e5dc',orange='#f26839',gold='#ffbc49',steel='#adbdca'
  function plus(obj:SetBuilder,w:number){
    obj.block(0,0,0,w,w*.31,.008,'#fffdf0')
    obj.block(0,0,0,w*.31,w,.009,'#fffdf0')
  }
  b.block(0,-.06,-1,9,.12,14,'#83aeb1')
  b.block(0,3.25,-1,9,.1,14,'#bfd6d4','trim')
  b.block(0,1.6,-7.2,9,3.2,.1,ink)
  b.block(0,1.12,-7.13,9,.11,.04,gold)
  b.block(0,.94,-7.13,9,.18,.04,aqua)
  for(const x of [-1.42,1.42]){
    const panel=b.at(x,1.7,-7.09)
    panel.block(0,0,0,1.19,2.96,.03,aqua)
    for(let i=-2;i<=2;i++)panel.block(0,.26*i,.025,.96,.09,.01,ink)
  }
  for(let z=-7;z<=4;z++){
    b.block(0,.0005,z,8,.001,.009,'#638e98')
    if(z%2===0)b.block(0,3.17,z,2.6,.09,.4,'#fff9db','light')
  }
  for(let x=-3;x<=3;x++)b.block(x,0,-1,.008,.001,12,'#638e98')
  for(const side of [-1,1]){
    const s=b.at(3.25*side,0,0,-side*Math.PI/2)
    s.block(-side*1.5,1.6,0,12,3.2,.1,pale)
    s.block(-side*1.5,.58,.06,12,1.16,.04,aqua)
    s.block(-side*1.5,.08,.1,12,.16,.02,ink)
    s.block(-side*1.5,1.2,.1,12,.075,.02,gold)
    for(let x=-4;x<=4;x+=2){
      s.block(x,2.19,.08,1.88,1.16,.05,ink)
      s.block(x,2.19,.115,1.78,1.06,.025,'#d6f8fa','light')
      for(let y=1.77;y<2.72;y+=.12)s.block(x,y,.16,1.82,.027,.08,'#9bbfc4')
    }
    const back=b.at(side*2.47,0,-4.1)
    back.block(0,1.6,0,1.84,3.2,.16,pale)
    back.block(0,.63,.085,1.84,1.26,.024,aqua)
    back.block(0,1.33,.09,1.84,.1,.018,orange)
    back.block(-side*.92,1.28,0,.13,2.56,.28,ink)
    back.bevel(-side*.07,1.95,.13,.75,.75,.08,.06,aqua)
    plus(back.at(-side*.07,1.95,.18),.48)
    const door=b.at(side*1.54,0,-4.15,side*1.46)
    door.block(-side*.74,1.23,0,1.48,2.46,.07,aqua)
    door.block(-side*.74,1.73,.05,.94,.78,.05,ink)
    door.block(-side*.74,1.73,.08,.86,.69,.025,'#a3d5dc')
    door.block(-side*.74,.96,.086,1.22,.1,.08,steel)
    b.block(side*1.61,.002,-1,.058,.002,9,gold)
    b.block(side*1.73,.002,-1,.07,.002,9,pale)
    const cabinet=b.at(side*2.42,0,-1.89)
    cabinet.bevel(0,.42,0,1.05,.8,.68,.038,aqua)
    cabinet.block(0,.89,0,1.11,.106,.74,ink)
    for(let j=0;j<3;j++){
      cabinet.bevel(0,.21+j*.23,.352,.96,.213,.04,.018,pale)
      cabinet.bevel(0,.24+j*.23,.395,.37,.027,.04,.01,ink)
    }
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.19,h=.14+i*.03
      cabinet.can(x,.94+h*.5,0,.061,h,'#faf2d4')
      cabinet.can(x,.94+h,0,.064,.035,i%2?aqua:orange)
    }
  }
  b.block(0,2.91,-4.1,3.15,.62,.28,ink)
  for(let i=-1;i<=1;i++)b.block(i*.86,2.74,-3.95,.72,.065,.03,'#fff6d0','light')

  // Padded folding bench with scissor legs, casters and a knee bolster.
  b.bevel(0,.44,-.28,.73,.09,1.68,.035,ink)
  b.bevel(0,.505,-.28,.714,.08,1.65,.038,'#e0e8df')
  b.bevel(0,.566,-.28,.72,.105,1.65,.05,'#58aaa6')
  b.bevel(-.116,.646,.26,.32,.12,.235,.058,'#fff0c9')
  b.bevel(0,.785,-.54,.65,.42,.14,.07,'#58aaa6')
  for(const side of [-1,1]){
    for(const z of [-.94,.38]){
      b.rod([side*.275,.41,-.56-z],[side*.275,.109,z],.046,steel)
      b.at(side*.275,.068,z,0,0,Math.PI/2).can(0,0,0,.066,.05,ink)
    }
    b.block(side*.365,.458,-.28,.016,.036,1.43,gold)
  }
  const bag=b.at(-1.55,0,.95,.38)
  bag.bevel(0,.17,0,.49,.32,.25,.053,orange)
  bag.bevel(0,.195,.129,.37,.18,.048,.024,'#cd4825')
  plus(bag.at(0,.195,.158),.12)
  bag.wire([[-.096,.314,0],[-.075,.392,0],[.075,.392,0],[.096,.314,0]],.017,ink)
  const set=b.finish('First aid',palette)
  scene.add(set)
  return {scene,dispose(){
    set.traverse(o=>{if(o instanceof Mesh)o.geometry.dispose()})
    sun.shadow.dispose();body.dispose();light.dispose()
  }}
}

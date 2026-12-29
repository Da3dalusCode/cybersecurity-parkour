import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial, type Bone, type Group } from 'three'
import { SetBuilder } from '../content/geometry'

// Batch the infusion, string and folded paper tag in place of the coffee.
function teaBag(){
  const tea=new SetBuilder()
  tea.can(0,.047,0,.0465,.002,'#f3a337',1,32)
  tea.can(0,.048,0,.043,.001,'#b96113',1,32)
  // Drape over the back rim, clear of both the handle and the printed X.
  const rim=tea.at(0,0,0,2.54)
  rim.wire([[.012,.045,.018],[.006,.055,.038],[.003,.063,.047],
    [.002,.064,.051],[.001,.061,.054],[-.001,.045,.054],[-.002,.013,.053]],.00135,'#89612f',20,5)
  const tag=rim.at(-.002,0,.053,0,.053,-.1)
  tag.block(0,-.002,0,.028,.028,.002,'#086253')
  tag.fold([-.014,.012,0],[.014,.012,0],[0,.02,0],'#086253')
  tag.block(0,.01,.0012,.006,.0016,.001,'#ffe7b5')
  tag.at(0,-.002,.0014,0,0,-.63).ball(0,0,0,.012,.021,.002,'#ffc649')
  return tea
}

/** Ivory ceramic mug. Local -X points toward the right wrist. The drink
 * surface is separate so the brewer can fill an identical copy on its tray. */
export function makeCup(hand:Bone) {
  const clay='#f6ead7',navy='#19395b'
  const s=new SetBuilder()
  const profile=[
    [-.062,0],[-.062,.038],[-.061,.042],[-.058,.045],[-.05,.047],
    [.058,.053],[.061,.052],[.062,.05],[.061,.048],[.058,.047],
    [-.043,.041],[-.051,.035],[-.051,0],
  ]
  s.shell(40,profile.length,(a,j)=>{
    const [y,r]=profile[j]
    return [Math.sin(a)*r,y,Math.cos(a)*r]
  },clay,'body',(_,j)=>j===8?.96:j>8?.76:j<4?.88:1)
  s.wire([[-.047,.045,0],[-.077,.048,0],[-.096,.036,0],[-.097,.009,0],
    [-.092,-.018,0],[-.073,-.035,0],[-.043,-.035,0]],.0092,clay,26,10)
  for(const a of [.27,Math.PI+.27]){
    const face=s.at(0,0,0,a)
    for(const sign of [-1,1]){
      for(let i=-5;i<=5;i++){
        const x=i*.00369
        const y=sign*x*1.21
        const r=.0504+y*.05555
        const angle=Math.asin(x/r)
        face.at(x,y,r*Math.cos(angle),angle,-.055,sign*.88)
          .block(0,.001,.0004,.009,.008,.0012,navy)
      }
    }
  }
  const drink=new SetBuilder()
  drink.can(0,0,0,.0465,.002,'#723c1c',1,32)
  drink.can(0,.001,0,.043,.001,'#482312',1,32)
  for(let i=0;i<17;i++){
    const a=i*1.943,r=.038+.004*Math.sin(i*32)
    drink.orb(r*Math.sin(a),.0017,r*Math.cos(a),.003+i%3*.001,.0014,.003,'#d69a59')
  }
  const ceramic=new MeshStandardMaterial({vertexColors:true,roughness:.29})
  const glaze={body:ceramic,trim:ceramic,oak:ceramic,fabric:ceramic,glass:ceramic,
    light:ceramic,print:ceramic,signage:ceramic,contact:ceramic}
  const mug=s.finish('Ceramic mug',glaze)
  const cup=mug.children[0] as Mesh<BufferGeometry,MeshStandardMaterial>
  cup.removeFromParent()
  const coffee=drink.finish('Coffee',glaze)
  coffee.position.y=.047
  cup.add(coffee)
  cup.name='Andrew’s mug'
  cup.position.set(.13,-.078,.008)
  cup.rotation.x=Math.PI/2
  cup.visible=false
  hand.add(cup)
  let tea:Group|undefined
  function setTea(enabled:boolean){
    if(enabled&&!tea){
      tea=teaBag().finish('Tea',glaze)
      cup.add(tea)
    }
    coffee.visible=!enabled
    if(tea)tea.visible=enabled
  }
  return {cup,setTea,dispose(){
    hand.remove(cup)
    cup.traverse(obj=>{if(obj instanceof Mesh)obj.geometry.dispose()})
    ceramic.dispose()
  }}
}

/** A faceted version of Andrew's orange-lidded tumbler. The grip, the bottle
 * axis and all dimensions are relative to his right wrist in the bind pose. */
export function makeWaterBottle(hand: Bone) {
  const p: number[] = [], colors: number[] = []
  const color = new Color()
  const add = (r: number, h: number, angle: number) => {
    p.push(r * Math.sin(angle), h, r * Math.cos(angle))
    colors.push(color.r, color.g, color.b)
  }
  function band(y: number, z: number, bottom: number, top: number, rgb: number, stripe = false) {
    for (let n = 0; n < 20; n++) {
      const a = n * Math.PI / 10, b = (n + 1) * Math.PI / 10
      const ramp = stripe ? .015 * (n % 2) : 0
      const next = stripe ? .015 - ramp : 0
      color.setHex(rgb)
      add(bottom, y + ramp, a); add(bottom, y + next, b); add(top, z + next, b)
      add(bottom, y + ramp, a); add(top, z + next, b); add(top, z + ramp, a)
    }
  }
  band(-.093, -.093, 0, .038, 0x587082)
  band(-.093, -.085, .038, .041, 0xb9cfdb)
  band(-.085, .082, .041, .043, 0x6992ad)
  band(-.070, -.064, .042, .042, 0xf2682d, true)
  band(.043, .048, .0437, .0437, 0xf2682d, true)
  band(.072, .081, .044, .044, 0xe4eef3)
  band(.081, .098, .046, .046, 0xff5e13)
  band(.098, .102, .046, .041, 0xff8535)
  band(.102, .102, .041, 0, 0xff6e21)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(p, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: .43, flatShading: true })
  const cup = new Mesh(geometry, material)
  cup.name = 'Andrew’s tumbler'
  cup.position.set(.061, -.078, .008)
  cup.rotation.x = Math.PI / 2
  cup.castShadow = true
  cup.visible = false
  hand.add(cup)
  return {
    cup,
    dispose() {
      hand.remove(cup)
      geometry.dispose()
      material.dispose()
    },
  }
}

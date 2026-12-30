import { Group, MathUtils, Mesh, MeshLambertMaterial, Vector3 } from 'three'
import { SetBuilder, type Finishes } from './geometry'
import { portrait, team } from './staffFaces'
import { Figure } from './staffSculpt'

const sea='#167576', dark='#123951', pants='#204b60', trim='#c0ed43', tape='#e4f9ef'
const sole='#132336', radio='#182c41', rubber='#348dd3', glove='#52baf5'
const down=new Vector3(0,-1,0)
const mix=MathUtils.lerp

// All the rotating parts share a material. Each cuff, badge and garment is
// batched with the body part it belongs to, including the reflective strips.
function cloth(b:SetBuilder,colour:string,...rows:[number,number,number?,number?][]){
  b.shell(16,rows.length,(a,j)=>{
    const [y,w,d=w,z=0]=rows[j]
    return [Math.sin(a)*w,y,z+Math.cos(a)*d]
  },colour,'body',(_,j)=>j===0?.7:1)
}

function patch(b:SetBuilder){
  b.bevel(0,0,0,.087,.095,.016,.008,'#0b345c')
  b.block(0,0,.009,.061,.021,.003,tape)
  b.block(0,0,.01,.021,.061,.003,tape)
}

function jacket(b:SetBuilder,id:number){
  cloth(b,sea,[-.061,.012],[-.046,.181,.133],[.004,.192,.146],[.112,.174,.128],
    [.218,.166,.122],[.345,.194,.146,.008],[.445,.211,.128],[.49,.175,.084],[.514,.046,.042])
  cloth(b,trim,[.161,.176,.132],[.24,.18,.135,.003])
  cloth(b,tape,[.185,.179,.136],[.217,.181,.138,.002])
  cloth(b,dark,[.422,.212,.14],[.466,.21,.116],[.496,.156,.082],[.524,.073,.07])
  cloth(b,team[id].skin,[.48,.071],[.521,.059],[.594,.057,.056,.014],[.622,.064,.07,.025])
  cloth(b,sea,[.491,.098],[.535,.085],[.535,.058])
  b.wire([[0,.02,.144],[0,.195,.144],[0,.335,.16],[0,.43,.14],[0,.517,.095]],.009,dark)
  b.block(0,.457,.137,.013,.037,.009,tape)
  patch(b.at(.094,.359,.14,.32))
  b.bevel(-.09,.336,.137,.086,.127,.044,.011,radio)
  b.can(-.113,.435,.14,.008,.107,sole)
  for(let i=0;i<4;i++)b.block(-.09,.353-i*.013,.161,.057,.005,.005,pants)
  b.block(-.105,.381,.161,.019,.008,.004,trim)
  cloth(b,radio,[.035,.193,.151],[.104,.186,.142])
  b.bevel(0,.069,.15,.087,.056,.025,.01,'#728598')
  for(const s of [-1,1]){
    const pouch=b.at(.168*s,.069,.056,1.1*s)
    pouch.bevel(0,0,0,.128,.123,.073,.017,dark)
    pouch.bevel(0,.017,.035,.124,.062,.02,.009,pants)
    pouch.block(0,.008,.047,.025,.022,.006,radio)
    const strap=b.at(.116*s,0,0)
    strap.wire([[0,.422,.124],[0,.481,.083],[0,.502,0],[0,.481,-.083],[0,.422,-.124]],.021,trim)
  }
}

function sleeve(b:SetBuilder,s:number){
  cloth(b,sea,[-.365,.006],[-.339,.065],[-.286,.067],[-.256,.08],[-.209,.074],[-.07,.088],
    [-.01,.098],[.035,.083],[.063,.049],[.071,.001])
  cloth(b,trim,[-.247,.083],[-.186,.083])
  cloth(b,tape,[-.228,.085],[-.204,.085])
  patch(b.at(.084*s,-.112,0,s*Math.PI*.5))
}

function arm(b:SetBuilder){
  cloth(b,dark,[-.283,.044],[-.239,.05],[-.204,.058],[-.143,.061],[-.066,.073],
    [.011,.071],[.052,.048],[.066,.001])
  cloth(b,tape,[-.218,.06],[-.188,.063])
  cloth(b,rubber,[-.341,.033],[-.295,.042],[-.251,.052],[-.242,.053],[-.239,.048])
  cloth(b,glove,[-.266,.054],[-.254,.055])
}

function hand(b:SetBuilder,s:number){
  cloth(b,glove,[-.053,.018,.032],[-.04,.027,.046],[-.017,.029,.049],
    [.007,.035,.047],[.038,.034,.04],[.068,.031,.036],[.08,.015,.025])
  const thumb=-.056*s
  b.wire([[0,.037,.016],[-.012*s,.012,.046],[-.037*s,-.002,.056],[thumb,-.024,.047]],.016,glove,12,8)
  b.orb(thumb,-.024,.047,.032,.033,.033,glove)
  b.orb(-.013*s,.006,.025,.044,.072,.045,glove)
  for(let j=0;j<4;j++){
    const z=.034-.022*j
    const y=-[.081,.09,.086,.076][j]
    const pad=(-.054+.003*j)*s
    b.wire([[0,-.021,z],[-.004*s,-.056,z],[-.026*s,y,z],[pad,y+.012,z]],.0116,glove,12,8)
    b.orb(pad,y+.012,z,.024,.024,.023,glove)
  }
}

function thigh(b:SetBuilder,s:number){
  cloth(b,pants,[-.503,.013],[-.479,.062],[-.44,.084],[-.38,.089],[-.346,.098],
    [-.265,.096],[-.11,.116],[-.039,.128],[.035,.115],[.085,.019])
  const cargo=b.at(s*.098,-.243,0,s*1.57)
  cargo.bevel(0,0,0,.135,.155,.034,.013,dark)
  cargo.bevel(0,.047,.012,.136,.054,.025,.007,pants)
  b.orb(0,-.434,.039,.157,.174,.118,radio)
}

function shin(b:SetBuilder){
  cloth(b,pants,[-.431,.056],[-.344,.065],[-.319,.073],[-.253,.068],[-.144,.085],
    [-.09,.082],[.003,.081],[.053,.057],[.075,.006])
  cloth(b,trim,[-.29,.077],[-.229,.077])
  cloth(b,tape,[-.272,.079],[-.248,.079])
}

function boot(b:SetBuilder){
  b.bevel(0,-.075,.052,.143,.038,.277,.017,sole)
  b.bevel(0,-.044,.054,.141,.07,.274,.032,'#2c4051')
  cloth(b,radio,[-.049,.068,.127,.049],[-.017,.071,.125,.049],[.027,.069,.077],[.078,.072,.069],[.082,.05])
  for(let j=0;j<3;j++)b.block(0,.024-j*.012,.076+j*.022,.071,.009,.01,'#728698')
  b.block(0,.044,-.069,.054,.017,.008,trim)
}

// Solve the two links in the plane of the elbow or knee pole. The goal is
// independent of the bend so the glove stays exactly on the moving bandage.
function chain(upper:Group,lower:Group,end:Group,start:Vector3,pole:Vector3,a:number,b:number){
  const axis=end.position.clone().sub(start)
  const distance=Math.max(.001,axis.length())
  axis.divideScalar(distance)
  const along=(distance*distance+a*a-b*b)/(2*distance)
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  const joint=start.clone().addScaledVector(axis,along)
    .addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
  function align(part:Group,from:Vector3,to:Vector3,length:number){
    const direction=to.clone().sub(from)
    part.position.copy(from)
    part.scale.y=direction.length()/length
    part.quaternion.setFromUnitVectors(down,direction.normalize())
  }
  align(upper,start,joint,a)
  align(lower,joint,end.position,b)
}

export function createMedic(side:-1|1){
  const root=new Group()
  const id=side===-1?12:2
  root.name=side===-1?'Medic · dressing':'Medic · support'
  const material=new MeshLambertMaterial({vertexColors:true})
  const finishes:Finishes={body:material,trim:material,oak:material,fabric:material,glass:material,
    light:material,print:material,signage:material,contact:material}
  function part(name:string,build:(b:SetBuilder)=>void){
    const builder=new SetBuilder()
    build(builder)
    const group=builder.finish(name,finishes)
    root.add(group)
    return group
  }
  const torso=part('jacket',b=>jacket(b,id))
  const f=new Figure()
  portrait(f,id)
  const face=f.finish(material,[0,0,0],[[0,0,0],[0,0,0]],id)
  face.mesh.name='medic face'
  face.mesh.scale.setScalar(side===1?.94:.91)
  root.add(face.mesh)
  const limbs=[1,-1].map(s=>({
    s,
    thigh:part('cargo',b=>thigh(b,s)),shin:part('trouser leg',shin),foot:part('boot',boot),
    sleeve:part('sleeve',b=>sleeve(b,s)),arm:part('cuff',arm),
    palm:part(s===1?'left glove':'right glove',b=>hand(b,s)),
  }))
  function pose(t:number,left:Vector3,right:Vector3){
    const smooth=(start:number,end:number)=>MathUtils.smoothstep(t,start,end)
    const beat=t+(side===1?.086:0)
    const turn=smooth(1.24,1.78)
    const run=1-smooth(1.19,1.65)
    const kneel=smooth(1.55,2.28)-smooth(6.51,7.19)
    const assist=smooth(1.8,2.35)-smooth(6.35,6.82)
    const leave=smooth(7.03,7.8)
    const phase=beat*1.85
    const swing=Math.sin(phase*Math.PI*2)
    const breath=Math.sin(beat*3.58)
    // Brake over the last 0.3 s. Keep the bend into the aisle clear of the bench.
    const distance=Math.min(t,1.55)-Math.max(0,Math.min(t,1.55)-1.25)**2/.6
    root.position.set(side*(1.15-.146*smooth(0,.46)-.184*smooth(1.19,1.67)+.56*leave),
      .921-.468*kneel-run*(.045+.032*Math.cos((phase-.14)*Math.PI*4))+.006*breath*(1-kneel)
        -.093*Math.sin(leave*Math.PI),
      -5.5+6.15*distance/1.4-.34*leave)
    root.rotation.y=-side*(1.65*turn+.23*leave)
    const inverse=root.quaternion.clone().invert()
    const bend=.032+.20*run+(.341+.024*Math.cos(beat*5.4))*kneel
    torso.rotation.set(bend,.138*run*swing+.036*kneel*breath,.025*run*swing,'YXZ')
    const head=face.mesh
    head.position.set(0,.56,.044).applyQuaternion(torso.quaternion)
    const check=smooth(6.05,6.61)+.9*(smooth(3.4+.26*side,3.8+.26*side)-smooth(4.09+.26*side,4.56+.26*side))
    const nod=.18*Math.sin(Math.PI*(smooth(6.79,7.29)))
    head.rotation.set(.071+.628*kneel*(1-check)+nod-.32*check*kneel,
      -side*(.29*(smooth(.89,1.43)-turn)+.68*check+.12*turn-.44*leave),.032*breath,'YXZ')
    face.glance.set(-side*(.17+.25*check),-.38*kneel+.68*check*kneel)
    const blink=((beat%2.68)-1.24)/.046
    face.lids.scale.y=1-.945*Math.exp(-blink*blink)
    // The cut back to the doorway can cross the shadow camera boundary
    // between frames. Keep the portrait rig current even when culled.
    head.updateWorldMatrix(true,true)
    head.skeleton.update()

    for(const {s,thigh,shin,foot,sleeve,arm,palm} of limbs){
      const near=s===side
      const p=(phase+(s===1?0:.5))%1
      const flight=Math.max(0,(p-.28)/.72)
      const lift=Math.sin(Math.PI*flight)
      const footSwing=p<.28?.334-2.385*p:-.334*Math.cos(flight*Math.PI)-.198*Math.sin(flight*Math.PI*2)
      // Plant the inside shoe before dropping the other knee, then push
      // through that planted leg to get up. Alternate contacts on the exit.
      const step=near?smooth(7.09,7.44):smooth(7.44,7.81)
      const settle=near?smooth(1.88,2.23)-smooth(6.48,6.83):smooth(1.46,1.88)-smooth(6.83,7.09)
      const stepUp=Math.sin(Math.PI*step)+.78*Math.sin(Math.PI*settle)
      const pitch=1.11*run*lift*(1-flight)+1.44*(near?settle:0)+.25*stepUp
      const rise=.094*Math.cos(pitch)+.19*Math.sin(pitch)
      foot.rotation.set(pitch,.11*s*(1-run),0,'YXZ')
      foot.position.set(s*(.109+(near?.073:.22)*settle),rise+.226*lift*run+.066*stepUp-root.position.y,
        mix(mix(near?-.095:.113,near?-.299:.299,settle),footSwing,run)+.56*(leave-step))
      const splay=.136+(near?0:.79*settle)
      chain(thigh,shin,foot,new Vector3(s*.09,0,0),new Vector3(s*splay,0,1),.439,.43)

      const shoulder=new Vector3(s*.186,.448,.007).applyQuaternion(torso.quaternion)
      const drive=-Math.cos((p+.11)*Math.PI*2)
      palm.position.set(s*(.253+.018*run),-.205+.37*run+.154*run*drive,
        .123+run*(.129+.284*drive)+.196*kneel)
      const target=(s===1?left:right).clone().sub(root.position).applyQuaternion(inverse)
      palm.position.lerp(target,assist)
      chain(sleeve,arm,palm,shoulder,new Vector3(s*.54,-1,-.79),.327,.367)
      palm.quaternion.copy(arm.quaternion)
      palm.rotateX(assist*(side===1&&near?.62:.25))
    }
  }
  return {root,pose,dispose(){
    root.traverse(object=>{if(object instanceof Mesh)object.geometry.dispose()})
    material.dispose()
    face.mesh.material.dispose()
  }}
}

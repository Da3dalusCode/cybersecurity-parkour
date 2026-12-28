import { Matrix4, Quaternion, Vector3 } from 'three'
import { shoulderX, elbowArc, creaseSteps, type SamPattern } from './samMesh'

// Time, upper arm direction, forearm direction, forearm roll, wrist flex,
// finger curl and pointing. Directions are chest-local, +X away from the ribs.
type Cue=[number,number,number,number,number,number,number,number,number,number,number]
const right:Cue[]=[
  [0,   .52,-.75,.41, -.21,.68,.72, .61,-.19,-.08,0],
  [.23,  .75,-.06,.66, -.36,.88,.32, .79,-.26,-.29,0], // catch Andrew's eye
  [.51, .77,-.19,.61, -.23,.86,.44, .76,-.26,-.22,0],
  [.78, .61,-.69,.42, -.47,.6,.63, 1.56,.03,.04,0],
  [1.03,.56,-.68,.46, -.19,.51,.84,2.79,.14,.08,0],  // open palms
  [1.31,.54,-.69,.49, -.17,.42,.88,2.86,.14,.17,0],
  [1.73,.51,-.86,.1,  -.31,.46,.84,1.55,.18,.29,0],
  [2.01,.7,-.55,.45,  -.32,.77,.55,.54,-.28,-.08,0],
  [2.24,.43,-.22,.87, -.11,.69,.76,.52,-.74,-.31,0], // stop
  [2.42,.46,-.29,.83, -.1,.67,.79, .52,-.71,-.29,0],
  [2.67,.68,-.58,.48,  .38,.48,.78,.27,-.29,.14,.77],
  [2.92,.69,-.26,.67,  .55,.36,.76,.71,-.07,.54,1],   // that robot
  [3.14,.67,-.31,.66,  .54,.37,.77,.68,-.06,.56,1],
  [3.76,.62,-.66,.43, -.08,.57,.82,.95,-.12,.05,0],
]
const left:Cue[]=[
  [0,   .38,-.9,.2,    -.06,.2,.98, 1.33,.26,.19,0],
  [.36, .44,-.86,.24,  -.35,.46,.83,1.46,.11,.17,0],
  [.67, .39,-.9,.22,   -.6,.58,.55, 1.61,.08,.38,0],
  [.94, .36,-.86,.41,  -.67,.58,.45,1.72,.22,.37,0],
  [1.24,.37,-.82,.46,  -.47,.47,.76,2.26,.21,.28,0],
  [1.52,.54,-.79,.25,  -.21,.38,.91,2.14,.14,.21,0],
  [1.87,.4,-.91,.11,   -.45,.26,.85,1.9,.21,.23,0],
  [2.3, .45,-.77,.41,  -.64,.63,.45,1.52,.16,.51,0],
  [2.63,.49,-.84,.21,  -.57,.49,.65,1.27,.17,.39,0],
  [3.01,.57,-.78,.25,  -.27,.28,.92,1.71,.17,.12,0],
  [3.64,.47,-.86,.16,  -.19,.38,.89,1.83,.08,.16,0],
]

// Cubic interpolation with flat tangents at the first and last pose.
function sample(curve:Cue[],t:number,pose:number[]){
  let k=0
  while(k<curve.length-2&&curve[k+1][0]<t)k++
  const a=curve[Math.max(0,k-1)],b=curve[k],c=curve[k+1],d=curve[Math.min(curve.length-1,k+2)]
  const u=Math.max(0,Math.min(1,(t-b[0])/(c[0]-b[0])))
  for(let i=1;i<b.length;i++) {
    const t1=k===0?0:(c[i]-a[i])*.44
    const t2=k===curve.length-2?0:(d[i]-b[i])*.44
    pose[i]=b[i]+u*(1-u)*((1-u)*t1-u*t2)+u*u*(3-2*u)*(c[i]-b[i])
  }
}

const down=new Vector3(0,-1,0)
export function gesture(pattern:SamPattern,s:number) {
  const b=pattern.joints
  const shoulder=b['shoulder'+s],cap=b['cap'+s],belly=b['biceps'+s]
  const elbow=b['elbow'+s],cuff=b['cuff'+s]
  const folds=Array.from({length:creaseSteps+1},(_,i)=>b['fold'+s+'_'+i])
  const near=b['near'+s],far=b['far'+s]
  const wrist=b['wrist'+s],thumb=b['thumb'+s]
  const fingers=[0,1,2,3].map(i=>b['digit'+s+'_'+i])
  const tips=[0,1,2,3].map(i=>b['digit'+s+'_'+i+'Tip'])
  const arm=new Vector3(),forearm=new Vector3(),x=new Vector3(),y=new Vector3(),z=new Vector3()
  const basis=new Matrix4(),swing=new Quaternion(),pose:number[]=[]
  const active=s<0?right:left
  return (t:number,alarm:number,shrug:number) => {
    sample(active,t,pose)
    // A little delay in the trailing wrist lets the two hands settle separately.
    alarm+=s*.22*alarm*(1-alarm)
    const idle=alarm*Math.max(0,Math.min(1,(t-3.52)*1.76))
    const fidget=idle*Math.sin(3.87*t+s*1.7)
    const beckon=fidget*.36+idle*.19*Math.sin(6.13*t+s)
    const tension=alarm*(.042+.022*Math.sin(8.74*t+s*.32))
    const rise=alarm*(.007+.012*shrug)+.005*fidget-.007*s*(1-alarm)
    const reach=alarm*(.008+.017*pose[3])
    shoulder.position.set(.01*shoulderX*s,.27+rise,.048+reach)
    cap.position.copy(shoulder.position)
    belly.position.copy(shoulder.position)
    arm.set(s*(.19+alarm*(pose[1]-.19)+.035*fidget),-.982+alarm*(pose[2]+.982),
      .031+alarm*(pose[3]-.031)+.06*fidget).normalize()
    forearm.set(s*(-.074+alarm*(pose[4]+.074)-.31*beckon),-.952+alarm*(pose[5]+.952)+.4*beckon,
      .224+alarm*(pose[6]-.224)-.21*beckon+.08*s*(1-alarm)).normalize()
    // Align the humerus with the bend plane. Rotation about the resulting
    // X axis is the only elbow DOF. The collar follows just the shoulder swing.
    x.crossVectors(forearm,arm).normalize()
    y.copy(arm).negate()
    z.crossVectors(x,y)
    shoulder.quaternion.setFromRotationMatrix(basis.makeBasis(x,y,z))
    swing.setFromUnitVectors(down,arm)
    cap.quaternion.identity().slerp(swing,.41)
    belly.quaternion.copy(cap.quaternion).slerp(shoulder.quaternion,.72)
    const hinge=Math.asin(Math.max(-.836,Math.min(.993,arm.dot(forearm))))
    elbow.rotation.x=hinge
    for(let j=0;j<=creaseSteps;j++){
      const [rise,depth]=elbowArc(Math.PI*.5-hinge,j)
      const fold=folds[j]
      fold.position.set(0,-.31+rise*.01,depth*.01)
      fold.rotation.x=hinge*j/creaseSteps
    }
    cuff.rotation.z=-s*(1.31+alarm*(pose[7]-1.31)+.19*beckon)
    near.rotation.z=cuff.rotation.z/3
    far.rotation.z=cuff.rotation.z*2/3
    wrist.rotation.set(.105+alarm*(pose[8]-.105)+.13*beckon+tension*Math.sin(t*12.3),
      s*(.064+.07*alarm),0,'YXZ')
    const point=pose[10]*alarm
    const curl=.31+alarm*(pose[9]-.31)+.09*fidget
    thumb.rotation.y=-s*(.03+.145*alarm-.21*point)
    thumb.rotation.x=.06+.19*curl
    fingers.forEach((finger,i)=>{
      const natural=curl+.055*i+.056*Math.sin(i*2.41+t*3.14)*alarm
      finger.rotation.x=.61*natural+point*((i===0?-.18:1.19+.022*i)-.61*natural)
      tips[i].rotation.x=natural*.59+point*((i===0?-.24:1.31)-natural*.59)
      finger.rotation.y=s*(i-1.5)*(.014+alarm*.052-point*.063)
    })
  }
}

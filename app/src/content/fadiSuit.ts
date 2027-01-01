import {CatmullRomCurve3, Vector3} from 'three'
import {Figure,dye,type Ring,type Sweep} from './staffSculpt'
import type {Point} from '../game/types'

type Seam=(row:number,x:number,extra?:number)=>Point

// Measured in the seated actor's bind pose, in millimetres. The collar
// folds over the band, then rolls down the chest on either side of the knot.
export function fadiSuit(f:Figure,seam:Seam,jacket:string,silk:string){
  const cotton='#b8cfeb'
  for(const s of [-1,1]){
    const line=(widths:number[],extra:number)=>widths.map((w,i)=>seam(16-i,s*w,extra-(i<2?6:0)))
    const bib=line([0,0,0,0,0,0,0,0],11)
    bib[0]=[0,1055,143]
    const opening=[55,72,74,69,59,46,32,12]
    f.strip(bib,line(opening.map(x=>x+4),8),cotton)
    // A turned wool edge casts a narrow shadow onto the shirt. Break the
    // lapel at the collar seam, with the lower notch pointing up and out.
    const outside=line([69,108,133,104,145,108,68,12],12)
    outside[3][1]+=9
    outside[4][1]+=43
    const inside=line(opening,18)
    const roll=line(opening.map(x=>x+7),23)
    f.strip(inside,line(opening.map(x=>x-2),10),dye(jacket,.65))
    f.strip(inside,roll,dye(jacket,1.76))
    f.strip(roll.slice(0,4),outside.slice(0,4),dye(jacket,1.54))
    f.strip(roll.slice(3),outside.slice(3),dye(jacket,1.28))
    f.sweep([roll[3],outside[3]].map(p=>[...p,1.3]),dye(jacket,.56),5)
    f.sweep(outside.map(p=>[...p,1.25]),dye(jacket,.72),5,[0,0,1])
  }

  for(const s of [-1,1]){
    function curve(points:Point[]){
      return new CatmullRomCurve3(points.map(([x,y,z])=>new Vector3(s*x,y,z)),false,'catmullrom',.42)
    }
    const roll=curve([[7,1060,155],[26,1068,151],[46,1082,141],
      [61,1095,120],[65,1099,94],[56,1100,70],[37,1102,52],[0,1102,46]])
    const hem=curve([[57,998,178],[66,1013,173],[72,1029,162],
      [78,1049,138],[82,1057,90],[75,1057,52],[51,1058,24],[0,1059,10]])
    const edge=(u:number):Point[]=>Array.from({length:22},(_,i)=>{
      const v=i/21,p=roll.getPoint(v).lerp(hem.getPoint(v),u)
      p.z+=Math.sin(Math.PI*u)*8*Math.max(0,1-v*1.9)
      p.x+=Math.sin(Math.PI*u)*s*2
      return [p.x,p.y,p.z]
    })
    const rim=edge(0),turn=edge(.28),fall=edge(.61),bottom=edge(1)
    const cloth=[rim,turn,fall,bottom]
    // Continue the actual collar into the neck, closing the return without
    // leaving a second, separate band visible over the folded points.
    f.strip(rim,rim.map(([x,y,z])=>[x*.82,y-6,94+(z-94)*.8]),dye(cotton,.75))
    f.panel(s>0?cloth.slice().reverse():cloth,cotton)
    f.sweep(rim.map(p=>[...p,1.05]),dye(cotton,1.04),6,[0,1,0])
    f.sweep(bottom.map(p=>[...p,1.35]),dye(cotton,.71),6,[0,1,0])
    f.sweep([rim[0],turn[0],fall[0],bottom[0]].map(p=>[...p,1.2]),dye(cotton,.94),6)
  }

  // The gathered blade disappears behind the knot. Leave a shallow
  // centre fold immediately below the knot and a shaded underside.
  const tie:Ring[]=[]
  for(let i=8;i<=13;i++){
    const [,y,z]=seam(i,0,i===8?-10:i===9?14:22)
    tie.push([y,i===8?4:i===9?16:38-(i-6)*2.7,6,z])
  }
  tie.push([1011,13.5,6,176],[1023,12.4,6,175],[1031,11.8,6,172])
  f.loft(tie,silk,20,(v,c,a)=>{
    const dip=Math.max(0,1-Math.abs(v.x)/6.5)*Math.max(0,Math.cos(a))*Math.max(0,(v.y-982)/48)
    v.z-=4*dip
    c.multiplyScalar((1-.58*dip)*(1.27+.32*Math.sin(a*3)))
  })
  f.loft([[1026,11,6,175,0,.58],[1028,14,10,175,0,.88],[1035,17,12,174],
    [1052,25,15,168],[1059,25,14,164],[1065,21,10,161],[1069,8,5,159]],silk,20,
    (_v,c,a,j)=>c.multiplyScalar(1.36+.47*Math.cos(2*a+j*.48)))

  // Finish the two jacket sleeves over the shirt cuffs on the existing
  // forearm bones. Fadi's mouse hand reaches farther out than his other hand.
  for(const side of [-1,1]){
    f.joint=side<0?2:3
    const cuff=(t:number,w:number,d:number,k=1):Sweep=>[
      side*(253+(side<0?49:-134)*t),768+side*6+(side<0?65:37)*t,127+262*t,w,d,k]
    f.sweep([cuff(.67,46,45),cuff(.74,52,51),cuff(.825,54,49),cuff(.859,53,48),
      cuff(.87,51,47,.78),cuff(.87,47,42,.67)],jacket,16)
    f.sweep([cuff(.858,53,47,.81),cuff(.895,51,46),cuff(.985,47,43),
      cuff(1.015,44,40,.9),cuff(1.017,35,34,.65)],cotton,16)
    f.sweep([cuff(.957,48.8,44.6),cuff(.968,48.4,44.2)],dye(cotton,.71),16)
  }
  f.joint=0
}

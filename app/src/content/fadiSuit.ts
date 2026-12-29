import {CatmullRomCurve3, Vector3} from 'three'
import {Figure,dye,type Ring} from './staffSculpt'
import type {Point} from '../game/types'

type Seam=(row:number,x:number,extra?:number)=>Point

// Measured in the seated actor's bind pose, in millimetres. The collar
// folds over the band, then rolls down the chest on either side of the knot.
export function fadiSuit(f:Figure,seam:Seam,jacket:string,silk:string){
  const cotton='#b7cfed'
  for(const s of [-1,1]){
    const line=(widths:number[],extra:number)=>widths.map((w,i)=>seam(16-i,s*w,extra-(i<2?6:0)))
    const bib=line([0,0,0,0,0,0,0,0],11)
    bib[0]=[0,1055,143]
    f.strip(bib,line([52,76,75,63,53,43,31,18],8),cotton)
    f.strip(line([60,81,75,61,51,41,29,15],16),line([69,109,125,102,142,100,61,15],16),dye(jacket,1.36))
    f.strip(line([60,81,75,61,51,41,29,15],19),line([64,85,79,65,55,45,33,15],19),dye(jacket,.81))
  }

  // One continuous band, low in front and high behind the neck.
  const band:Ring[]=[[1030,81,72,90],[1076,73,66,91],[1095,69,61,91],[1098,67,58,91],[1096,61,50,91],[1080,54,45,91]]
  f.loft(band,dye(cotton,.83),36,(v,c,a,j)=>{
    const front=Math.max(0,Math.cos(a))
    v.y-=(j===0?0:j===1?26:39)*front**3
    c.multiplyScalar(j>=3?.79:.93)
  })

  for(const s of [-1,1]){
    function curve(points:Point[]){
      return new CatmullRomCurve3(points.map(([x,y,z])=>new Vector3(s*x,y,z)),false,'catmullrom',.42)
    }
    const roll=curve([[7,1060,155],[26,1068,151],[46,1082,141],
      [63,1094,122],[70,1098,93],[63,1100,62],[42,1102,42],[0,1102,31]])
    const hem=curve([[56,989,183],[68,1005,179],[78,1025,169],
      [84,1045,150],[86,1057,90],[77,1057,52],[51,1058,24],[0,1059,10]])
    const edge=(u:number):Point[]=>Array.from({length:22},(_,i)=>{
      const v=i/21,p=roll.getPoint(v).lerp(hem.getPoint(v),u)
      p.z+=Math.sin(Math.PI*u)*11*Math.max(0,1-v*1.9)
      p.x+=Math.sin(Math.PI*u)*s*2
      return [p.x,p.y,p.z]
    })
    const rim=edge(0),turn=edge(.28),fall=edge(.61),bottom=edge(1)
    const cloth=[rim,turn,fall,bottom]
    f.panel(s>0?cloth.slice().reverse():cloth,cotton)
    f.sweep(rim.map(p=>[...p,1.4]),dye(cotton,1.04),6,[0,1,0])
    f.sweep(bottom.map(p=>[...p,1.35]),dye(cotton,.71),6,[0,1,0])
    f.sweep([rim[0],turn[0],fall[0],bottom[0]].map(p=>[...p,1.2]),dye(cotton,.94),6)
  }

  // The gathered blade disappears behind the knot. Leave a shallow
  // centre fold immediately below the knot and a shaded underside.
  const tie:Ring[]=[]
  for(let i=8;i<=13;i++){
    const [,y,z]=seam(i,0,i===8?-10:i===9?14:22)
    tie.push([y,i===8?4:i===9?16:32-(i-6)*2.45,5,z])
  }
  tie.push([1011,13.5,6,176],[1023,12.4,6,175],[1031,11.8,6,172])
  f.loft(tie,silk,20,(v,c,a)=>{
    const dip=Math.max(0,1-Math.abs(v.x)/6.5)*Math.max(0,Math.cos(a))*Math.max(0,(v.y-982)/48)
    v.z-=5*dip
    c.multiplyScalar(1-.58*dip)
  })
  f.loft([[1026,11,6,175,0,.58],[1028,13,10,175,0,.88],[1035,15,11,174],
    [1052,22,13,168],[1059,23,12,164],[1065,20,10,161],[1069,8,5,159]],silk,20)
}

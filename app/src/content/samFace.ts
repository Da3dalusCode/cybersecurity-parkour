import { Color, MathUtils } from 'three'
import { blend, type Point } from '../character/modelMesh'
import { m, SamPattern, sides } from './samMesh'

export const skin=0xe2a079, blush=0xd48a65, shadow=0xb6694e
const head='head', jaw='jaw'
const coffee=0x3c2c2c, ash=0x63595b, smoke=0x908883, silver=0xb6aaa2
const here=([x,y,z]:Point):Point=>[x,115+y,7+z]
const clamp=(v:number)=>MathUtils.clamp(v,0,1)

export function sculptSam(a:SamPattern) {
  a.mesh.finishType='face'
  // Each row describes the depth from bridge to ear for this particular face.
  // The nose, pads of the cheeks, sockets and square jaw meet on one surface.
  const profile=[
    [ .23, .1, 5,5,5,5,5,5,5,5,5,5,5],
    [-.4,4.23,9.5,9.5,9.4,9.4,9.3,9.2,9,8,6,5,3.6],
    [-.2,6.01,12,12,12,11.9,11.7,11.4,10.9,9.9,8.9,6.7,2.3],
    [ .54,7.62,12.99,12.96,12.86,12.8,12.5,12.25,11.67,11.1,9.7,6.6,.8],
    [1.81,8.93,13.37,13.33,13.21,13.11,12.87,12.6,12.04,11.39,9.7,6.3,0],
    [2.99,9.86,13.23,13.21,13.13,13.05,12.87,12.53,12.12,11.38,9.61,5.85,0],
    [3.72,10.24,13.37,13.34,13.29,13.22,13.12,12.8,12.23,11.46,9.74,5.94,0],
    [4.48,10.55,13.5,13.5,13.41,13.31,13.06,12.82,12.37,11.5,9.85,5.97,0],
    [5.08,10.75,13.57,13.51,13.45,13.32,13.05,12.91,12.54,11.67,10.08,6.1,0],
    [6.25,11.04,13.58,13.55,13.3,13.09,12.98,12.83,12.53,11.68,10.29,6.28,0],
    [7.24,11.46,14.1,13.89,13.64,13.2,12.87,12.74,12.54,11.87,10.33,6.55,0],
    [7.87,11.72,15.95,15.55,14.52,13.56,12.9,12.74,12.5,11.89,10.55,6.72,0],
    [8.65,11.84,16.81,16.44,14.86,13.48,12.94,12.83,12.58,11.89,10.58,6.92,0],
    [9.51,12.07,16.5,16.18,14.38,13.03,12.83,12.79,12.48,11.86,10.45,6.99,0],
    [10.77,12.16,15.32,14.92,13.42,12.6,12.23,12.1,11.82,11.61,10.27,6.95,0],
    [11.65,12.05,14.55,14.05,12.94,12.07,11.68,11.4,11.05,10.8,9.94,6.75,0],
    [12.96,11.82,13.72,13.36,12.77,11.95,11.53,11.22,10.91,10.71,9.82,6.55,0],
    [14.26,11.88,13.35,13.21,13.07,12.93,12.71,12.34,12,11.63,10.3,6.94,0],
    [15.49,11.94,13.31,13.26,13.17,13.11,12.93,12.64,12.3,11.86,10.52,7.16,0],
    [16.78,12,13.11,13.08,13,12.94,12.76,12.55,12.12,11.56,10.28,6.95,0],
    [18.93,11.85,12.33,12.31,12.29,12.13,11.94,11.65,11.28,10.91,9.44,6.29,0],
    [20.6,11.13,11.5,11.49,11.42,11.34,11.15,10.81,10.08,9.2,7.48,5.28,0],
    [22.5,9.51,9.15,9.1,9.04,8.91,8.8,8.5,7.99,7.28,6.1,4,0],
    [25.21,6.2,5.75,5.61,5.54,5.4,5.26,5,4.61,4.16,3.94,2.89,0],
  ]
  const fromCenter=[0,.086,.169,.248,.34,.43,.533,.64,.776,.92,1]
  const rows=profile.map(([y,r,...z],j)=>{
    const path:Point[]=[]
    const jaw=clamp((7.2-y)/7)
    for(let k=-10;k<=10;k++){
      const u=fromCenter[Math.abs(k)]
      path.push(here([r*Math.sign(k)*u,y+u*u*jaw*2.81,z[Math.abs(k)]]))
    }
    for(let i=1;i<12;i++){
      const angle=Math.PI*i/12
      path.push(here([r*Math.cos(angle),y+2.81*jaw+Math.sin(angle)*jaw*4.12,
        z[10]-Math.sin(angle)*Math.min(j*2.45+2,11.6)*(1-clamp((y-16)/10)*.6)]))
    }
    return path
  })
  a.surface(rows,(i,j)=>{
    const k=Math.abs(i-10)
    if(j>=22)return ash
    if(k>10)return j<6?0x514042:shadow
    // A trimmed salt-and-pepper beard fades at the temples and lip corners.
    const density=clamp(([5.47,5.46,5.53,5.73,6.19,7.63,8.62,9.4,10.41,12.01,14.5][k]-j)/1.52)
    if (density>0) {
      const dark=j<2?0x483637:k>=9?0x9b8982:k>6?0x806868:k<2&&j<5?0x816964:0x573e3c
      return new Color(dark).lerp(new Color(0xd19272),1-density).getHex()
    }
    if(k===10||j===21)return shadow
    if(j===7&&k<5)return 0xc47657
    if(j===10&&k<=2)return 0xb66249
    if(j===12&&k<=1)return 0xeeaa7e
    if(j>=11&&j<=13&&k>=5&&k<=7)return 0xe39170
    if(j>=14&&j<=17&&k>=3&&k<=7)return 0xc77c5c
    if(k>=9||j===20)return blush
    return skin
  },(i,j)=>{
    // The mouth corners split the displacement of the lower jaw.
    const side=clamp(1.53-Math.abs(i-10)*.13)
    return blend(head,jaw,clamp((8-j)*.83)*side)
  },true)
  for (const s of sides) {
    const E=(x:number,y:number,z:number)=>here([s*x,y,z])
    a.oval(E(12.05,10.05,.51),[1.78,3.24,1.92],blush,head)
    a.oval(E(12.6,10.24,1.47),[.94,2.05,1.11],shadow,head)
    a.cord([E(12.2,8.41,2.08),E(12.18,9.83,2.46),E(12.97,10.9,2.51),E(12.78,11.63,2.31),E(12.28,11.95,1.91)],
      [.38,.29,.34,.21,.02],skin,head)
    a.cord([E(.79,7.41,14.81),E(1.31,7.64,14.67),E(1.91,7.79,14.36),E(2.15,7.68,14.18)],
      [.035,.172,.126,.026],0x8c4b3d,head)
    // Lower eyelid and subtle crow's feet.
    a.cord([E(2.4,10.98,12.62),E(4.34,10.44,12.47),E(6.07,10.39,12.12),E(7.89,10.8,11.58)],
      [.01,.122,.093,.02],0xc68060,head)
    a.cord([E(7.99,12.36,10.69),E(8.77,12.54,10.25),E(9.28,12.7,9.65)],
      [.081,.051,.01],shadow,head)
    a.cord([E(3.16,7.29,13.18),E(4.12,6.51,12.97),E(4.87,5.46,12.91),E(5.18,4.71,12.61)],
      [.03,.094,.091,.01],0xb56952,head)
    const eye='lid'+s, X=[2.28,2.9,3.87,5.05,6.26,7.48,8.03]
    const Z=[12.91,13.04,13,12.8,12.38,11.5,10.84]
    const low=[12.25,11.72,11.38,11.25,11.44,11.96,12.41]
    const high=[12.25,12.95,13.5,13.78,13.64,13.13,12.41]
    const line=(ys:number[],bias=0)=>X.map((x,i)=>E(x,ys[i],Z[i]+bias))
    let prior:number[]=[]
    for(let j=0;j<=4;j++) {
      const row=X.map((x,i)=>{
        const y=MathUtils.lerp(low[i],high[i],j/4)
        const bulge=.27*Math.sin(i*Math.PI/6)*Math.sin(j*Math.PI/4)
        return a.mesh.point(m(E(x,y,Z[i]+bulge)),j===4?0xb69382:j===3?0xe0c8af:0xfff4e6,eye,(x-5.02)*s,y-4.44)
      })
      if(s<0)row.reverse()
      if(j)a.mesh.strip(prior,row)
      prior=row
    }
    a.surface([line(high,.085),line([12.89,13.54,14.04,14.31,14.21,13.66,13.26],.09),
      line([14.05,14.36,14.78,14.94,14.91,14.69,14.11],-.05),
      line([15.12,15.54,15.65,15.88,15.68,15.44,15.22],-.85)],
      (_,j)=>[0xbf7355,0xdf9168,shadow,skin][j],(_,j)=>blend(eye,head,j*.5),false,s<0)
    a.cord(line(low,.035),[.03,.069,.086,.089,.08,.065,.04],0x925340,eye)
    a.cord(line(high,.12),[.045,.103,.146,.164,.162,.151,.07],coffee,eye)
    // Arched asymmetrical brows pivot at the sockets, independent of the lids.
    const j=s>0?.32:-.25
    a.sweep([E(1.62,15.49+j,13.25),E(2.48,15.72+j,13.43),E(4.22,15.95+j,13.27),
      E(6.32,15.85+j,12.68),E(7.86,15.5+j,11.92),E(9.12,14.73+j,10.72),E(9.54,14.22+j,9.87)],
      [.39,.76,.82,.63,.47,.25,.03],[.29,.51,.53,.43,.32,.17,.02],coffee,'brow'+s,[0,1,0],8)
    a.cord([E(2.67,15.84+j,13.61),E(4.44,16.19+j,13.42),E(6.42,16.15+j,12.92),E(7.76,15.77+j,12.13)],
      [.02,.12,.103,.01],ash,'brow'+s)
  }
  a.cord([[-5,17.78,12.06],[-2.07,17.91,12.66],[1.3,17.93,12.73],[4.5,17.8,12.25]].map(p=>here(p as Point)),
    [.02,.063,.058,.01],0xcf8464,head)
  mouth(a)
  hair(a)
}

function mouth(a:SamPattern) {
  // The lip line opens into a single moving pocket. The teeth and tongue
  // emerge as the jaw pivots, instead of floating on the surface at rest.
  const X=[-4.32,-3.6,-2.71,-1.81,-.92,0,.92,1.81,2.71,3.6,4.32]
  const top=[4.81,4.88,4.95,5.02,5.09,5.04,5.08,5,4.94,4.98,5.11]
  const z=[12.94,13.24,13.46,13.67,13.84,13.89,13.84,13.67,13.46,13.24,12.94]
  const lip=(dy:number,dz:number)=>X.map((x,i)=>here([x,top[i]+dy*(1-(x/4.32)**2),z[i]+dz]))
  const bind=(i:number,w:number)=>blend(head,jaw,.42*(X[i]/4.32)**4+w*(1-(X[i]/4.32)**4))
  a.surface([lip(-.31,.04),lip(-.25,.035),lip(-.08,.04),lip(0,.02)],
    (_,j)=>[0x5e2121,0x4d191a,0x2f171a,0x381f21][j],
    (i,j)=>bind(i,[1,.82,.3,0][j]))
  a.surface([lip(-.29,.08).slice(2,9),lip(-.21,.08).slice(2,9)],0xbc5b50,
    (i,j)=>bind(i+2,j===0?.98:.78))
  a.surface([lip(-.093,.085).slice(1,10),lip(.014,.09).slice(1,10)],
    (_,j)=>j?0xe6cbbb:0xfff9ef,(i,j)=>bind(i+1,j?0:.24))
  a.surface([lip(-.066,.145),lip(.096,.28),lip(.31,.04)],
    (_,j)=>[0x7d4035,0xab5445,0xcd7558][j],(i)=>bind(i,0))
  a.surface([lip(-.67,-.04),lip(-.41,.26),lip(-.28,.18)],
    (_,j)=>[0xb26a56,0xd88768,0xaa5244][j],(i)=>bind(i,1))
  for(const s of sides){
    const E=(x:number,y:number,z:number)=>here([x*s,y,z])
    a.sweep([E(.11,5.96,13.56),E(.83,6.09,13.58),E(1.76,6.04,13.53),
      E(2.98,5.75,13.28),E(4,5.47,12.98),E(4.97,4.79,12.63),E(5.22,4.21,12.3)],
      [.23,.63,.7,.66,.54,.42,.09],[.22,.58,.56,.47,.43,.32,.03],
      (i)=>i===0?0x735751:0x523839,head,[0,1,0],9)
    a.cord([E(.59,6.28,14.04),E(1.57,6.29,14.02),E(2.82,6.05,13.68),E(4.33,5.36,13.13)],
      [.01,.095,.086,.01],0x967771,head)
  }
}

function hair(a:SamPattern) {
  a.mesh.finishType='hair'
  // Receding temple line under a brushed-back wave. The nape is clipped
  // close while the sideburns and the tips of the wave are going silver.
  const cap:Point[][]=[]
  const count=36
  for(let j=0;j<=9;j++){
    const ring:Point[]=[]
    for(let i=0;i<count;i++){
      const theta=i*Math.PI*2/count
      const z=Math.cos(theta), x=Math.sin(theta)
      const lower=3.9+clamp(.78+z*1.09)*7.91+clamp(z*1.94)*9.68-.66*Math.sin(theta*4+.18)
      const lat=MathUtils.lerp(Math.asin((lower-15)/13.4),1.57,j/9)
      const r=Math.cos(lat)
      ring.push(here([x*13.05*r,15+Math.sin(lat)*13.4,z*(z>0?14.47:14.62)*r-.26]))
    }
    cap.push(ring)
  }
  a.surface(cap,(i,j)=>{
    const side=Math.abs(Math.sin(i*Math.PI*2/count))>.72
    if(side&&j<3)return [0x887975,0x746563,0x615050][j]
    return (j===0?0x483434:j>6?0x574547:0x443638)
  },head,true)
  // Round each bend in the swept locks without rounding off the points.
  function wave(guide:Point[],width:number[],depth:number[],tint:number) {
    const path=[here(guide[0])],w=[width[0]],d=[depth[0]]
    for(let i=1;i<guide.length-1;i++)for(const j of [i-1,i+1]) {
      path.push(here(guide[i].map((val,q)=>MathUtils.lerp(val,guide[j][q],.235)) as Point))
      w.push(MathUtils.lerp(width[i],width[j],.186))
      d.push(MathUtils.lerp(depth[i],depth[j],.186))
    }
    path.push(here(guide[guide.length-1]))
    w.push(.05)
    d.push(.05)
    a.sweep(path,w,d,(i,j)=>{
      const ridge=(i+Math.round(j*.15))%12
      return ridge===6?tint-0x0e0d0c:ridge===1||ridge===11?tint+0x130f0c:tint
    },head,[0,1,0],12)
  }
  for(const s of sides){
    const E=(x:number,y:number,z:number):Point=>[s*x,y,z]
    a.sweep([E(10.65,9.09,4.19),E(11.46,10.38,4.39),E(11.98,13.78,4.59),
      E(11.99,16.78,4.44),E(11.82,19.92,3.6),E(10.82,21.69,2.41)].map(here),
      [.06,1.13,1.46,1.79,1.79,.04],[.07,.66,.77,.82,.78,.03],0x726363,head,[0,0,1])
    wave([E(11.4,13.25,4.5),E(12.2,15.8,4.6),E(12.46,17.2,1.64),E(12.2,18,-2.56),E(11.3,17.65,-6.33),E(8.6,16.45,-9.2)],
      [.04,1.29,1.87,1.86,1.77,.06],[.04,.79,.91,.87,.58,.05],0x796b69)
    wave([E(11.7,10.58,5.74),E(12.36,13.57,5.2),E(12.87,15.21,3.55),E(13.1,16.03,1.09),
      E(13.01,16.35,-2.99),E(11.74,15.14,-6.24),E(9.76,13.87,-8.77)],
      [.02,.51,.85,.89,.72,.49,.03],[.04,.37,.58,.43,.38,.26,.04],smoke)
    wave([E(12.67,14.54,4.8),E(13.16,15.17,3.28),E(13.28,15.34,1.37),
      E(13.11,15.49,-1.8),E(12,14.6,-4.3)],
      [.03,.27,.29,.22,.01],[.04,.23,.17,.13,.05],silver)
  }
  wave([[-8.32,21.24,8.44],[-5.61,21.91,11.61],[-2.13,22.33,12.21],
    [2.76,24.39,10.96],[7.57,24.51,8.68],[10.79,22.32,5.35],[12.12,19.81,1.72],[10.85,16.18,-4.76]],
    [.02,1.63,2.73,3.42,3.25,2.37,1.42,.05],[.02,1.49,2.82,3.79,3.54,2.43,1.52,.05],0x564544)
  wave([[-9.14,21.26,5.44],[-6.44,23.74,8.69],[-2.48,25.75,9.91],
    [2.68,27.25,8.27],[7.54,25.84,5.08],[10.93,22.68,.29],[10.02,18.72,-6.83]],
    [.02,1.99,2.77,3.11,2.57,2.17,.01],[.03,2.38,3.12,3.21,3.11,2.64,.04],0x685450)
  wave([[-9.72,20.33,2.99],[-6.72,23.96,5.61],[-2.82,27.01,5.63],
    [2.28,28.08,3.87],[7.51,25.56,.11],[10.33,21.38,-4.29],[8.45,17.3,-9.83]],
    [.02,2.13,2.59,2.16,2.41,2.29,.01],[.01,2.11,2.44,2.66,2.67,2.19,.01],0x594949)
  wave([[-7.43,20.84,8.95],[-8.57,21.99,9.02],[-10.69,21.31,6.96],
    [-11.87,20.32,3.07],[-11.84,19.06,-1.54],[-10.24,16.78,-6.63]],
    [.03,1.74,2.19,1.94,1.71,.01],[.03,1.37,1.8,1.78,1.31,.01],0x635050)
  wave([[-7.44,21.81,6.66],[-8.87,23.34,5.41],[-10.61,22.85,3.94],
    [-11.3,21.61,.37],[-11.3,19.51,-2.96],[-8.41,16.78,-7.11]],
    [.01,1.91,2.28,2.02,1.73,.01],[.03,1.91,2.1,1.83,1.71,.01],ash)
  wave([[-5.92,21,12.16],[-3.02,21.49,14.42],[.33,22.24,14.99],[4.02,23.79,14.24],
    [7.15,24.11,12.12],[9.38,23.33,8.94]],[.04,.25,.31,.22,.15,.01],[.03,.27,.25,.23,.14,.02],0x7d6259)
}

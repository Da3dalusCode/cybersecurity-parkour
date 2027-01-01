import { MathUtils } from 'three'
import { blend, type Point, type Ring } from '../character/modelMesh'
import { SamPattern, sides, standingLift, handPoint, elbowArc, creaseSteps, shoulderX, m } from './samMesh'
import { skin, shadow, blush } from './samFace'

const seat='seat', chest='chest'
const jacket=0x293b54, cuff=0x324766, fold=0x1b263b, lapel=0x456486, silk=0x6984a5
const white=0xfff5e9, linen=0xdcd9dc, brass=0xd79d4e, gleam=0xfbdd9a
const cherry=0xac3340, claret=0x6d1e32, red=0xd45142
const bodyWeight=(y:number)=>blend(seat,chest,(y-71)/13)

export function dressSam(a:SamPattern) {
  legs(a)
  a.mesh.finishType='face'
  a.loft([[102,9.77,8.2,5.15],[109,7.83,7.6,6.35],[115,7.49,7.52,7],
    [120,8.37,8.73,7],[125,8.06,9,7]],20,(_,j)=>[skin,blush,shadow,0x9b5a47,0x854a3d][j],
    (_,j)=>blend(chest,'head',[0,0,.19,.55,.94][j]))
  a.mesh.finishType='twill'
  const cut:Ring[]=[
    [55,18,11.9,1],[58,21,14.85,1.44],[63,21.21,15.26,1.68],[69,19.83,15.13,1.88],
    [72.33,20.11,15.14,2.25],[74.11,20.55,15.41,2.26],[76.7,20.14,15.62,2.48],
    [82,20.78,15.81,2.83],[89,22.19,15.98,3.34],[96,23.76,15.89,4.14],
    [100.25,25.08,15.18,4.52],[104,25.74,13.86,4.81],[106.42,25.34,12.18,5.2],
    [108.17,21.91,10.13,5.45],[110.18,14.61,8.69,5.8],[110.91,7.1,4.78,5.37],
  ]
  a.loft(cut,32,(i,j)=>{
    const edge=Math.min(32-i,i)
    if(j===4||j===6)return 0x25344d
    if(j>7&&edge>=5&&edge<=9)return fold
    if(j>=10&&edge<=5)return 0x364e6c
    if(j<7&&edge===3)return 0x233149
    if(j===0)return fold
    return jacket
  },(i,j)=>{
    const edge=Math.abs(Math.sin(i*Math.PI/16))
    const sleeve=MathUtils.smoothstep(edge,.76,.995)*MathUtils.smoothstep(cut[j][0],93,104)
    return sleeve===0?bodyWeight(cut[j][0]):blend(chest,'cap'+(i<16?1:-1),sleeve*.8)
  },(p,t,j)=>{
    p[1]-=Math.abs(Math.sin(t))**2*(j>11?.47:0)+Math.max(0,Math.cos(t))**3*(j>13?3.2:0)
    const ruffle=Math.sin(t*5)-.6*Math.cos(4*t)
    if(j>=3&&j<=6)p[1]+=1.24*ruffle
  })
  // Build the shirtfront and lapel patterns over the same cut as the jacket.
  function front(x:number,y:number,rise=0):Point {
    const i=Math.max(1,cut.findIndex(([h])=>h>=y))
    const [h0,w0,d0,z0=0]=cut[i-1],[h1,w1,d1,z1=0]=cut[i]
    const k=(y-h0)/(h1-h0)
    const w=MathUtils.lerp(w0,w1,k)
    const z=MathUtils.lerp(z0,z1,k)+MathUtils.lerp(d0,d1,k)*Math.sqrt(Math.max(0,1-(x/w)**2))
    return [x,y,z+rise]
  }
  const shirt=[[81.9,.37],[87.56,3.11],[94,5.86],[98,7.9],[102.8,8.68],[106.7,8.71],[109,7.66]]
  a.surface(shirt.map(([y,w])=>[-1,-.72,-.3,0,.3,.72,1].map(u=>front(w*u,y,.54))),
    (i,j)=>i===0||i===6||j===6?0xb7b6c1:i===3?linen:0xede9e3,chest)
  // Turned collar and two pointed tips above the Windsor knot.
  a.loft([[105.66,8.6,7.7,6.14],[108.71,9.48,8.49,6.32],
    [111.14,8.93,8.29,6.13],[112.98,8.13,8.04,6.36],[112.99,7.39,7.4,6.38]],
    24,(_,j)=>[linen,white,white,0xf1e5d9,0xcdbbb4][j],chest,(p,t)=>{
      p[1]-=Math.max(Math.cos(t),0)**4*3.15
    })
  for(const s of sides) {
    const F=(x:number,y:number,h:number)=>front(x*s,y,h)
    const E=(x:number,y:number,z:number):Point=>[x*s,y,z]
    // A slanted pocket flap turns over the side seam. Keep the dark
    // underside just proud of the fabric, following its exact waist curve.
    const pocket=[[64.52,.38],[65.02,.81],[67.63,.89],[67.88,.83],[68.13,.44]]
    a.surface(pocket.map(([y,z],row)=>[7.7,8.3,11,14,16.5,17.95].map((x,i)=>
      F(x,y+.15*(x-8)+(row<2&&(i===0||i===5)?.48:0),z))),
      (_i,j)=>[fold,0x293d5b,0x37506f,0x516988,fold][j],seat,false,s<0)
    a.surface([
      [E(5.02,101.78,20.96),E(5.5,102.01,20.67),E(5.75,102.21,20.37)],
      [E(2.36,106.91,19.49),E(4.86,106.87,19.62),E(8.99,107.05,16.01)],
      [E(.73,109.66,16.29),E(4.52,109.99,15.43),E(8.51,110.65,12.65)],
      [E(.21,109.86,14.6),E(4.38,110.7,13.46),E(7.77,111.56,10.49)],
    ],(i,j)=>i===2?linen:j===3?0xdccbc4:white,chest,false,s<0)
    const cutLapel=[
      [0,79.2,.53,.46],[.48,81.47,2.12,.78],[2.15,87.48,5.31,1.24],[4.72,94,9.57,1.42],
      [6.56,98.44,13.18,1.41],[7.51,101.38,15.31,1.61],[8.01,103.29,16.52,1.63],
      [8.33,103.49,12.97,1.81],
    ]
    a.surface(cutLapel.map(([x,y,q,h],j)=>[F(x,y,h),F(x+.52,y,h+.29),
      F((x+q)/2,y,h-.06),F(q,j===6?104.19:y,.67)]),
      i=>[fold,silk,lapel,0x293e5e][i],(_,j)=>bodyWeight(cutLapel[j][1]),false,s<0)
    a.surface([
      [F(7.96,103.15,1.74),F(10,103.33,1.49),F(12.84,103.34,1.07)],
      [F(8.42,105.43,1.95),F(11.4,105.63,1.53),F(15.53,105.72,1.11)],
      [E(8.88,109.14,14.31),E(10.31,108.97,12.37),E(11.68,108.87,11.07)],
      [E(8.14,111.82,9.93),E(9.07,111.1,7.93),E(10.47,109.95,4.85)],
    ],i=>[silk,lapel,cuff][i],chest,false,s<0)
    a.cord([F(8.3,103.8,1.8),F(10.36,103.94,1.51),F(12.92,103.54,1.1)],
      [.03,.18,.08],fold,chest)
    a.cord([F(2.52,87.72,1.67),F(5.11,94,1.74),F(6.89,98.43,1.86),F(7.86,101.43,1.97),F(8.41,103.44,1.95)],
      [.04,.08,.085,.081,.04],0x617087,chest)
  }
  // Folded brass paper plane, pinned directly to the left lapel.
  const pin=(x:number,y:number)=>front(x,y,2.26)
  a.surface([[pin(-8.22,99.39),pin(-7.73,99.76),pin(-7.41,99.09)],
    [pin(-11.58,101.09),pin(-10.19,100.54),pin(-9.85,98.76)]],
    i=>[gleam,brass,0xb87432][i],chest)
  a.surface([[pin(-11.58,101.09),pin(-8.22,99.39)],
    [pin(-9.86,98.76),pin(-8.04,98.27)]],gleam,chest,false,true)
  // Merlot silk tie with two slanted gold repp stripes and a gold tie clip.
  const tie=[[82.2,.12],[86.72,1.9],[90.2,2.54],[95.26,2.42],[100.17,2.01],[104.93,1.62],[106.67,1.81]]
  a.surface(tie.map(([y,w])=>[-1,-.69,-.24,.22,.67,1].map(u=>front(w*u,y,1.43-.54*u*u))),
    i=>[claret,cherry,red,0xaa3c49,cherry,claret][i],chest)
  for(const [y,w] of [[95.24,2.29],[96.4,2.23],[101.73,1.71]]) {
    a.surface([0,.57].map(d=>[-w,-1,0,1,w].map(x=>front(x,y+d+x*.4,1.64-.085*x*x))),
      y<96?0xe69a44:0xf6d6ae,chest)
  }
  a.loft([[104.27,1.28,.7,19.71],[104.83,1.85,1.21,19.62],[107.94,3.27,1.99,17.81],
    [109.36,3.12,1.55,16.4],[109.78,1.87,.66,15.73]],
    12,(i,j)=>j===0?claret:i===0?red:cherry,chest)
  a.cord([front(-2.67,91.89,1.7),front(-.76,91.9,1.73),front(2.37,91.94,1.69)],.33,brass,chest,7)
  a.cord([front(-2.62,92.03,1.98),front(2.25,92.09,1.94)],.085,gleam,chest)
  a.oval(front(.66,79.69,.45),[1.46,1.35,.36],0x1a2231,bodyWeight(79.69))
  a.oval(front(.66,79.69,.71),[1.12,1.07,.19],0x97724c,bodyWeight(79.69))
  const opening=[[.66,79.6],[.68,75.41],[1.13,71.75],[2.24,66.84],[3.74,62.37],[6.95,58.14],[9.02,56.2]]
  a.surface(opening.map(([x,y])=>[front(x-.12,y,.41),front(x+.31,y,.54),front(x+.5,y,.38)]),
    i=>i===2?0x3c5373:fold,(_,j)=>bodyWeight(opening[j][1]))
  a.oval(front(1.59,69.94,.54),[1.21,1.17,.38],fold,seat)
  a.oval(front(1.59,69.94,.83),[.97,.92,.21],brass,seat)
  // Asymmetrical three-peak pocket square, left breast.
  for (const [x,y,w] of [[12.85,97.93,2.05],[15.46,99.35,1.96],[17.44,98.82,1.41]]) {
    a.surface([[front(x-w,95.15,.45),front(x-.34,95.65,1.11),front(x+w,95.98,.44)],
      [front(x-.64,y-.44,.65),front(x-.4,y,1.1),front(x+.25,y-.17,.74)]],
      i=>[0xc8c6cf,white,linen][i],chest)
  }
  a.surface([94.28,95.64,95.93].map(y=>[10.53,13.44,16.8,19.29].map(x=>front(x,y+(x-11)*.14,1.19))),
    (_,j)=>[fold,lapel,silk][j],chest)
  for(const s of sides) sleeve(a,s)
}

function sleeve(a:SamPattern,s:number) {
  const shoulder='shoulder'+s,cap='cap'+s,elbow='elbow'+s,cuffBone='cuff'+s
  const belly='biceps'+s
  const near='near'+s,far='far'+s
  const E=(x:number,y:number,z:number):Point=>[s*(x+shoulderX-24),y,z]
  a.mesh.finishType='twill'
  // Pad the shoulder. The sleeve hangs from the clavicle and rounds the
  // elbow before the lighter folds spiral gently into the French cuff.
  const path=[E(24,107.69,4.8),E(24,106.91,4.8),E(24,104.99,4.8),
    E(24,101.91,4.8),E(24,98.66,4.8),E(24,94.31,4.8),E(24,88.74,4.8),
    E(24,84.66,4.8),E(24,82.85,4.8),E(24,81.21,4.8)]
  const weights=[
    blend(chest,cap,.46),blend(chest,cap,.71),cap,blend(cap,belly,.26),blend(cap,belly,.78),
    belly,blend(belly,shoulder,.58),shoulder,shoulder,shoulder,
  ]
  for(let j=0;j<=creaseSteps;j++) {
    const [y,z]=elbowArc(Math.PI*.5,j)
    path.push(E(24,69+y,4.8+z))
    weights.push('fold'+s+'_'+j)
  }
  path.push(E(24,69,17.16),E(24,69,18.88),E(24,69,20.43),E(24,69,21.87),
    E(24,69,24.21),E(24,69,25.88),E(24,69,27.28),E(24,69,27.66),E(24,69,27.7))
  weights.push(blend(elbow,near,.47),near,blend(near,far,.5),far,blend(far,cuffBone,.61),
    cuffBone,cuffBone,cuffBone,cuffBone)
  a.sweep(path,[.06,4.23,6.53,7.76,7.86,7.83,7.57,7.31,7.39,7.16,
    7.37,7.17,7,6.9,6.94,6.82,6.83,6.51,6.64,6.11,5.99,5.59,5.29,5.38,5.21,3.66],
    [.08,6.32,8.19,9.1,9.18,8.69,8.17,7.91,7.83,7.4,
    7.46,7.25,7.14,7.33,7.28,6.91,6.82,6.34,6.54,5.98,5.87,5.36,4.9,4.94,4.84,3.98],
    (i,j)=>j===9||j===17?0x2a3244:j===25?fold:j===23?lapel:i===4?cuff:jacket,
    (_,j)=>weights[j],[s,0,0],20)
  for(let j=0;j<3;j++){
    const x=29.31+j*.21
    a.oval(E(x,69.09,25.81-j*2.23),[.41,.77,.76],0x1c222c,cuffBone,8,4)
    a.oval(E(x+.26,69.11,25.86-j*2.23),[.27,.44,.46],0x7e6042,cuffBone,8,4)
  }
  a.sweep([E(24,69,26.52),E(24,69,28.52),E(24,69,29.43),E(24,69,29.61)],
    [4.76,4.56,4.53,2.74],[4.22,4.05,4,2.75],(_,j)=>j<2?white:linen,cuffBone,[s,0,0])
  a.oval(E(28.38,69.7,28.73),[.53,.84,.77],brass,cuffBone,8,5)
  hand(a,s)
}

function hand(a:SamPattern,s:number) {
  const elbow='cuff'+s,wrist='wrist'+s
  const E=(x:number,y:number,z:number)=>handPoint(s,x,y,z)
  a.mesh.finishType='face'
  a.sweep([E(21,87.7,39),E(20.01,87.5,43.86),E(19.61,87.16,45.27),
    E(19.12,86.91,47.84),E(18.69,87.13,50.77),E(18.52,87.06,52.49),E(18.49,86.85,53.59)],
    [3.58,3.18,3.32,4.16,4.39,4.16,3.42],[3.19,2.61,2.4,2.46,2.13,1.56,.45],
    (i,j)=>j===0?shadow:i>6?blush:skin,(_,j)=>blend(elbow,wrist,[0,.33,.72,1,1,1,1][j]),[1,0,0],14)
  for(let i=0;i<4;i++){
    const x=15.25+i*2.14,k=(i-1.5)*.45,tip=[59.37,60.21,59.18,57.92][i],r=[.99,.98,.93,.81][i]
    const id='digit'+s+'_'+i
    a.sweep([E(x+.13,87.33,50.52),E(x,87.19,52.59),E(x+k*.21,86.76,54.31),
      E(x+k*.52,85.82,tip-2.97),E(x+k*.91,84.63,tip-1.28),E(x+k,83.98,tip-.5),E(x+k,83.76,tip)],
      [1.08,1.13,1.01,.97,.85,.76,.08].map(t=>t*r),[1.36,1.28,1.06,.99,.94,.73,.1].map(t=>t*r),
      (_,j)=>j===1||j===4?blush:skin,(_,j)=>j<3?blend(wrist,id,[0,.5,1][j]):blend(id,id+'Tip',j===3?.4:1),[1,0,0],8)
    a.sweep([E(x+k*.69,85.85,tip-1.79),E(x+k*.91,85.66,tip-1.21),E(x+k,84.96,tip-.53)],
      [.07,.48,.38],[.02,.14,.09],0xedb292,id+'Tip',[1,0,0],6)
  }
  a.sweep([E(18.01,86.78,46.47),E(16.21,86.29,47.34),E(14.36,85.51,48.38),E(12.87,84.91,50.44),
    E(11.88,84.25,52.12),E(11.73,84.16,52.96),E(11.8,84.25,53.41)],
    [.41,1.95,1.68,1.27,1.1,.86,.07],[.34,1.62,1.59,1.35,1.09,.85,.12],(_,j)=>j<3?blush:skin,(_,j)=>blend(wrist,'thumb'+s,[0,.13,.71,1,1,1,1][j]),[0,1,0],9)
  if(s>0){
    a.mesh.finishType='leather'
    a.sweep([E(20.7,87.56,40.8),E(20.42,87.51,42.12),E(20.28,87.46,43.17)],
      [4.08,4.15,3.85],[3.63,3.58,3.23],0x56352b,elbow)
    a.oval(E(20.3,90.92,42.1),[1.96,.59,1.91],brass,elbow,14,5)
    a.oval(E(20.3,91.32,42.1),[1.67,.23,1.62],0x172538,elbow,14,5)
    a.cord([E(19.32,91.55,42.57),E(20.28,91.58,42.12),E(20.5,91.55,40.73)],.087,gleam,elbow)
  }
}

function legs(a:SamPattern) {
  for (const s of sides) {
    // Stagger his shoes and turn the toes out from the heels.
    const stagger=s>0?4:-5
    const ground=(x:number,y:number,z:number):Point=>[s*(x+.14*z),y-standingLift,z+stagger]
    const leg=(x:number,y:number,z:number):Point=>[x*s,y-standingLift,z]
    a.mesh.finishType='twill'
    const cut=[
      [9.4,101,0,9,10],[9.9,94,0,10.6,11.9],[10.5,87,1,10.1,11.1],
      [11.1,78,1.5,9.4,10.7],[12.6,64,2,8.8,9.3],[13.4,55,3,8,8.7],
      [13.6,51,3.5,7.8,8.8],[13.8,48,3,7.4,8.5],[14.1,44,1.4,7.7,8],
      [14.4,36,.4,7.6,8.4],[15.1,20,.2,6.6,7.3],[15.1,16,.6,7.1,7.5],
      [15.2,14,0,6.6,7.1],[15.2,11.2,1,7.1,7.7],[15.2,9.8,1.2,7.2,7.9],
    ]
    const shift=(y:number)=>stagger*MathUtils.clamp((96-y)/62,0,1)
    const hip='hip'+s,knee='knee'+s,shoeBone='ankle'+s
    // Keep the trouser crease on the cloth across both sides of the knee.
    const seam=(j:number)=>j<4?blend(seat,hip,(101-cut[j][1])/21):
      blend(hip,knee,(58-cut[j][1])/15)
    a.sweep(cut.map(([x,y,z])=>leg(x,y,z+shift(y))),cut.map(r=>r[3]),cut.map(r=>r[4]),
      (i,j)=>j===7||j===11||j===13?fold:i===4?0x323c51:0x283145,(_,j)=>seam(j),[1,0,0],16)
    a.mesh.cord(cut.slice(3,13).map(([x,y,z,,d])=>m(leg(x,y,z+d+shift(y)))),.00125,0x404a5f,
      (_p,_theta,j)=>seam(j+3),6)
    a.oval(ground(15,11,0),[4.6,7.5,4.9],0x202334,knee)
    a.mesh.finishType='leather'
    const shoe:Ring[]=[
      [.18,5.3,13.1,6.7],[.59,6.06,14.41,6.7],[2.19,6.09,14.54,6.7],
      [2.72,6.08,14.42,6.7],[3.11,5.94,14.21,6.7],[5.68,5.76,13.8,6.4],
      [6.98,5.33,10.47,4.18],[9.08,5.2,7.37,1.22],[11.33,4.85,5.76,.15],
    ]
    a.loft(shoe,18,(_,j)=>j<2?0x211b1f:j===2?0x996543:j<5?0x452820:0x603b2e,
      shoeBone,p=>{const q=ground(15,p[1],p[2]);p[0]+=q[0];p[1]=q[1];p[2]=q[2]})
    for (let i=0;i<4;i++) {
      const y=9.27-i*.61,z=5.56+1.38*i
      a.cord([ground(12.22,y-.28,z-.47),ground(15,y+.37,z),ground(17.93,y-.28,z+.42)],.22,0x241b1b,shoeBone)
    }
    a.cord([ground(10.85,5.33,13),ground(12,6.26,13.3),ground(15,6.53,13.61),
      ground(18,6.26,13.3),ground(19.15,5.33,13)],.12,0x87583d,shoeBone)
  }
}

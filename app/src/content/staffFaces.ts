import {fadiPortrait} from './fadi'
import type {Point} from '../game/types'
import {Figure, dye, mix, type Sweep, type Ring, type Pigment} from './staffSculpt'

// Wardrobe colours are deliberately quieter than Andrew's strong navy silhouette.
type Haircut='short'|'part'|'bob'|'sweep'|'pony'|'curls'
type Wardrobe={skin:string;hair:string;shirt:string;accent:string;style:Haircut}
export const team:Record<number,Wardrobe> = {
  2: { skin: '#ae7253', hair: '#362d2b', shirt: '#91badc', accent: '#24405e', style: 'short' },
  3: { skin: '#efc2a0', hair: '#c58a46', shirt: '#90375c', accent: '#ffd9bf', style: 'bob' },
  4: { skin: '#d69e79', hair: '#bdb7af', shirt: '#e8e2d3', accent: '#18766c', style: 'short' },
  5: { skin: '#a6674c', hair: '#40292a', shirt: '#278782', accent: '#f9daad', style: 'curls' },
  6: { skin: '#dfad82', hair: '#79543e', shirt: '#689cbd', accent: '#9f4132', style: 'part' },
  7: { skin: '#e5b28a', hair: '#6d3a31', shirt: '#cc5b38', accent: '#ffe3bd', style: 'sweep' },
  8: { skin: '#d3a37a', hair: '#bab4ab', shirt: '#397475', accent: '#e4b967', style: 'short' },
  9: { skin: '#b2785b', hair: '#543528', shirt: '#e5a855', accent: '#513654', style: 'pony' },
  10: { skin: '#dbaf8f', hair: '#593727', shirt: '#963f54', accent: '#ffe8b9', style: 'bob' },
  11: { skin: '#c98c69', hair: '#3e3430', shirt: '#889fba', accent: '#393751', style: 'short' },
  12: { skin: '#e4ac85', hair: '#9d5943', shirt: '#397a88', accent: '#ffcf9d', style: 'pony' },
  13: { skin: '#eecea9', hair: '#53493c', shirt: '#b3bdca', accent: '#416264', style: 'part' },
  14: { skin: '#ffc297', hair: '#392a23', shirt: '#383940', accent: '#20212a', style: 'short' },
}
const ink='#302a30'
export function feminine(id:number){ return !['short','part'].includes(team[id].style) }

// The front half of each ring puts more samples around the bridge of the nose.
const columns=[0,.068,.137,.214,.315,.435,.58,.721,.84,.94,1]
const bell=(x:number)=>Math.exp(-x*x)
export function portrait(f:Figure,id:number) {
  const {skin,hair}=team[id]
  if(id===14)return fadiPortrait(f,skin,hair)
  const female=feminine(id), young=id!==8&&id!==4
  const jaw=female?(id===5?85:id===9?81:74):[2,6,8].includes(id)?103:92
  const temple=female?106:114
  const snub=female?31:id===2?33:39
  // y, half width, front plane, back plane, bridge projection, occlusion
  const shape:Ring[]=[
    [-15,2,91,88,0,.55],[-11,24,108,49,0,.68],[-3,jaw*.586,115,-4,0,.83],
    [10,jaw*.755,117,-38,0,.94],[25,jaw*.924,118,-65,0,.99],[40,jaw,119,-83],
    [52,jaw+(temple-jaw)*.36,119,-94],[62,jaw+(temple-jaw)*.594,118,-100,2,.98],
    [68,jaw+(temple-jaw)*.73,118,-104,snub*.51,.965],[72,jaw+(temple-jaw)*.8,118,-106,snub*.93],
    [79,temple-3,119,-109,snub],[89,temple,118,-112,snub*.72],
    [102,temple+2,115,-115,snub*.46],[115,temple,113,-117,snub*.24,.98],
    [127,temple-1,116,-117,snub*.13,.95],[140,temple,121,-116,1,.99],
    [159,temple,119,-114,0,.96],[182,temple-2,115,-111,0,.92],
    [211,temple-12,103,-103,0,.78],[238,temple-37,74,-72,0,.62],
    [256,31,36,-38],[261,2,1,-2],
  ]
  function contour(row:number,x:number) {
    const [y,width,front,back=0,tip=0]=shape[row]
    const q=Math.abs(x)
    const c=Math.pow(Math.max(0,1-(x/width)**2),.36)
    const socket=bell((q-44)/23)*bell((y-114)/22)
    const nose=tip*(q>24?0:bell(q/(y<82?14.4:11.6)))
    const cheek=bell((q-58)/25)*bell((y-90)/17)
    return (front+back)*.5+(front-back)*.5*c +nose+cheek*3.3-socket*5
  }
  function depth(x:number,y:number) {
    const hi=Math.max(1,shape.findIndex(r=>r[0]>=y))
    const t=(y-shape[hi-1][0])/(shape[hi][0]-shape[hi-1][0])
    return (1-t)*contour(hi-1,x)+t*contour(hi,x)
  }
  const pink=mix(skin,'#cc574b',female?.63:.37)
  const line=mix(skin,'#993c31',.57)
  const socket=mix(skin,'#6b3326',.34)
  const beard=id===6 || id===11?mix(skin,hair,.83):null
  f.joint=1
  f.scale.set(female?.971:.986,female?.979:1.018,.985)
  f.loft(shape,skin,30,(v,c,theta,row)=>{
    const [y,width,front,back=0]=shape[row]
    const i=Math.round(theta*15/Math.PI),j=Math.min(i,30-i)
    if(j>10) {
      const a=Math.PI*.5+Math.PI*(i-10)*.1
      v.x=width*Math.sin(a)
      v.z=(front+back)*.5+(front-back)*.5*Math.cos(a)
      c.multiplyScalar(.84)
    } else {
      const x=(i>15?-1:1)*width*columns[j]
      v.x=x
      v.z=contour(row,x)
      const ax=Math.abs(x)
      c.lerp(pink,.92*bell((ax-65)/27)*bell((y-89)/21))
      c.multiplyScalar(1.025+.18*bell((y-116)/90)+.038*Math.cos(x/29))
      c.lerp(socket,bell((ax-48)/30)*bell((y-117)/17))
      if(ax<25){
        c.lerp(pink,.5*bell((y-73)/18))
        if(y===68)c.lerp(line,.4)
      }
      if(beard) {
        const beardLine=(id===6?30:39)+Math.max(0,(ax-42)*.86)
        c.lerp(beard,Math.max(0,Math.min(1,(beardLine+6-y)/12)))
      }
      if(!female&&y<32)c.multiplyScalar(.91)
      if(ax>temple*.69)c.multiplyScalar(1-(ax/temple-.69)*.39)
    }
  })
  for(const side of [-1,1]) {
    const sx=side*temple, ear=dye(skin,.90)
    f.sweep([[sx*.94,68,4,3,4],[sx,79,4,12,12],[sx+side*8,108,-1,15,17],
      [sx+side*11,122,-6,10,11],[sx+side*10,126,-6,2]],ear)
    f.oval(sx+side*18,103,2,5,14,10,line,6)
    if(female) {
      f.oval(sx+side*12,80,11,6,6,6,'#f6ca62',6)
      if(id===9) f.loft([[52,2,2,12,sx+side*14],[54,11,7,12,sx+side*14],
        [73,9,6,11,sx+side*13],[77,2,2,11,sx+side*13]],'#f9c24e',4)
    }
    const x=side*15,z=depth(x,71)
    f.oval(x,72,z-.8,female?5:7,4,4,mix(pink,skin,.54))
    f.oval(x,69,z+3,3.6,1.6,2.5,mix(line,'#591f21',.46),6)
  }
  const halfWidth=female?31:29
  const rise=female?16.8:15.1
  const visual=(x:number,y:number)=>{
    const pupil=Math.abs(x)-46
    return depth(x,y)+1.5+9*Math.max(0,1-(pupil/halfWidth)**2-((y-114)/rise)**2)
  }
  for(const side of [-1,1]) {
    const high=id%2===0?side:-side
    const x=side*46
    const lids:Sweep[]=[], lower:Sweep[]=[]
    const whites:Point[]=[], bottom:Point[]=[]
    for(let i=-4;i<=4;i++){
      const t=i/4,round=(1-t*t)**.66,dx=t*halfWidth
      const py=114+side*t*(female?2:1.2)
      const tired=[2,4,6,8,12].includes(id)
      const top=py+rise*round*(tired?.57:.69),lo=py-rise*round*.86
      const z=visual(x+dx,top),back=visual(x+dx,lo)
      whites.push([x+dx,top,z])
      bottom.push([x+dx,lo,back])
      lids.push([x+dx,top,z+1.6,1.25+1.78*round])
      lower.push([x+dx,lo,back+.7,.58+.69*round])
    }
    const center=whites.map(([px])=>[px,114,visual(px,114)] as Point)
    f.joint=4
    f.sclera=true
    f.strip(whites,center,'#f5e6dc')
    f.strip(center,bottom,'#fff8ed')
    f.sclera=false
    f.sweep(lids,female?'#432521':'#67382d',5,[0,1,0])
    f.sweep(lower,mix(line,skin,.12),5,[0,1,0])
    if(female){
      const [px,py,pz]=lids[side===1?7:1]
      f.sweep([[px,py,pz+2,2],[px+side*11,py+1,pz-4,1.65],[px+side*17,py+4,pz-6,.2]],ink,5,[0,1,0])
    }
    f.joint=1
    const crease=whites.map(([px,py,pz],i)=>{
      const arc=Math.sin(i*Math.PI/8)
      return [px,py+2+arc*9,Math.max(depth(px,py+9)+2,pz-2)] as Point
    })
    const ridge=crease.map(([px,py])=>[px,py+8,depth(px,py+8)+.6] as Point)
    f.strip(whites,crease,mix(socket,skin,.6))
    f.strip(crease,ridge,mix(socket,skin,.27))
    const brow=mix(hair,ink,young?.49:.64)
    const points:Sweep[]=[]
    for(let i=0;i<6;i++){
      const u=i/5,bx=side*(17+67*u),by=(female?144:141)+(female?9:6)*Math.sin(3.9*u)+high*5*(1-u)
      points.push([bx,by,depth(bx,by)+2.2,[2,5,5,4,3,.6][i]*(female?1.09:1.36),3.5])
    }
    f.sweep(points,brow,6,[0,1,0])
    if(!young||id===11) f.sweep(lower.map(([x,y,z])=>[x,y-6,z-.3,1.4]),dye(skin,.76),5,[0,1,0])
  }
  const upper:Sweep[]=[],lower:Sweep[]=[],middle:Sweep[]=[]
  for(let i=-4;i<=4;i++){
    const u=i/4,x=u*(female?34:36),r=1-u*u,y=39+u*(id%2?2.6:-1.8)+u*u*(id===7?-.7:id===2?.97:7.2)
    const z=depth(x,y)
    middle.push([x,y,z+4,.6+r*(female?.95:.69),1.8])
    lower.push([x,y-3*r,z+.7,.2+r*(female?4:3),4.7*r])
    upper.push([x,y+r*(2.8+1.9*bell((Math.abs(x)-8)/6)),z+.6,.2+r*(female?2.8:2.1),4.1*r])
  }
  f.sweep(lower,mix(skin,'#c05150',female?.56:.125),6,[0,1,0])
  f.sweep(upper,female?mix(line,'#9c353a',.43):dye(skin,.81),6,[0,1,0])
  f.sweep(middle,'#6c3430',5,[0,1,0])
  f.gasp()
  if(beard) for(const s of [-1,1]) {
    f.sweep([[2*s,57,121,1],[13*s,57,122,6,4],[27*s,53,119,7,4],[41*s,42,111,2]],hair,6,[0,1,0])
  }
  if([3,4,8,9,13].includes(id)) spectacles(f,id)
  hairstyle(f,id)
  if(id===4 || id===13) headset(f)
  f.joint=0
}

function spectacles(f:Figure,id:number) {
  const upsweep=id===3||id===9
  const rim=id===3?'#5a2130':id===8?'#684631':ink
  for(const side of [-1,1]){
    const arc:Sweep[]=[]
    for(let i=0;i<=16;i++){
      const a=i*Math.PI/8
      const x=side*(52+43*Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.6))
      const curve=upsweep?.26*Math.max(0,Math.abs(x)-50):0
      const y=113+27*Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),id===8?.9:.63)+curve
      arc.push([x,y,148-.36*Math.abs(x),y>128?4.5:2.5])
    }
    f.sweep(arc,rim,5,[0,0,1],(_v,c,_a,j)=>{
      if(j>=8&&j<15)c.multiplyScalar(1.85)
    })
    f.sweep([[side*93,126,114,4],[side*108,126,105,4],[side*118,121,12,3],
      [side*114,109,-7,2]],ink,5,[0,1,0])
  }
  f.sweep([[-12,119,144,3.5],[0,124,145,4],[12,119,144,3.5]],ink,6,[0,1,0])
}

function headset(f:Figure) {
  const band:Sweep[]=[]
  for(let i=0;i<=12;i++){
    const a=i*Math.PI/12
    band.push([132*Math.cos(a),110+176*Math.sin(a),-5,7,12])
  }
  f.sweep(band,ink,6,[1,0,0])
  for(const side of [-1,1])f.oval(side*133,109,-5,25,44,40,ink,10)
  f.sweep([[-142,102,14,5],[-131,76,64,4],[-91,53,122,4],[-45,43,144,4]],ink,6)
  f.oval(-45,43,144,16,8,9,ink)
}

// Follow the scalp with a variable hairline, then sculpt locks from crown to tip.
// Each lock gets a dark root, a broad midtone and a narrow highlight.
function hairstyle(f:Figure,id:number) {
  const {hair,style}=team[id]
  const short=style==='short',bob=style==='bob'||style==='sweep'
  const low=dye(hair,.52),light=dye(hair,1.36)
  const cap:Ring[]=[]
  for(let i=0;i<9;i++)cap.push([i,1,1,0,0,.78+i*.034])
  f.loft(cap,hair,20,(v,c,a,j)=>{
    const u=j/8,front=Math.cos(a),side=Math.sin(a)
    const start=front>.37?116+71*front+7*Math.sin(a*4+.5):63+front*145
    const h=Math.max(52,Math.min(212,start))
    const theta=Math.acos((h-145)/134)*(1-u*.998)
    const r=Math.sin(theta)*(j===0?.82:1)
    v.x=side*r*(short?128:131)
    v.y=145+Math.cos(theta)*134-(j===0?13:0)
    v.z=front*r*(short?144:bob&&front<0?116:145)-6
    c.multiplyScalar(.95+.065*Math.sin(a*7-j*.2))
  })
  const lock=(points:Sweep[],tone:Pigment,axis:Point=[0,1,0])=>{
    const round:Sweep[]=[points[0]]
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i]
      for(const t of [.22,.78])round.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,
        a[3]+(b[3]-a[3])*t,(a[4]??a[3])+((b[4]??b[3])-(a[4]??a[3]))*t])
    }
    round.push(points[points.length-1])
    f.sweep(round,tone,7,axis,(_v,c,a,j)=>{
      c.multiplyScalar((.95+.32*Math.cos(a-.52)+.16*Math.cos(a*3-.4))*(j?.95+.24*Math.sin(j*.46):.69))
    })
  }
  if(short) {
    if(id===4){
      // Parted silver hair follows the crown without crossing the headset.
      lock([[-76,217,46,3],[-48,227,86,18,14],[6,227,107,24,16],
        [62,214,89,22,15],[95,188,46,16,13],[109,157,25,3]],light)
      lock([[-81,214,43,3],[-59,235,69,18,17],[1,249,76,24,14],
        [58,228,73,18,14],[89,207,45,2]],hair)
      for(const side of [-1,1])lock([[side*87,196,49,1],[side*106,175,31,16,12],
        [side*119,154,-18,16,12],[side*91,134,-71,4]],light)
      return
    }
    if(id===8){
      for(const s of [-1,1]) lock([[s*82,188,55,1],[s*108,172,29,21,19],
        [s*105,158,-50,29,21],[s*84,123,-90,21,17],[s*58,90,-109,3]],light)
      return
    }
    for(let i=0;i<6;i++){
      const x=34*i-85, bend=1-Math.pow(x/105,2)
      lock([[x,178+23*bend,73*bend,1],[x,206+22*bend,83*bend,24,22],
        [x-4,217+43*bend,42*bend,24,20],[x-10,216+44*bend,-21,19,15],
        [x-13,186+46*bend,-53,1]],i%2?hair:light,[1,0,0])
    }
    return
  }
  if(style==='curls'){
    for(let i=0;i<12;i++){
      const a=i*2*Math.PI/12,x=Math.sin(a),z=Math.cos(a),long=z<.5
      const r=112+8*Math.sin(a*6.5),y=long?66+12*Math.sin(a*7):194
      lock([[x*38,250,z*46,12],[x*85,246,z*86,48,45],[x*r,217,z*r,50,46],
        [x*(r+9),y,z*(r+11),42,44],[x*r,y-32,z*r,7]],
        i%2===0?light:hair,[z,0,-x])
    }
    return
  }
  if(style==='pony'){
    f.oval(0,159,-148,56,46,42,team[id].accent,10)
    for(let i=-1;i<=1;i++)lock([[i*16,167,-149,8],[i*22,178,-182,23,26],
      [i*27,135,-208,27,25],[i*26,43,-208,29,24],[i*25,-14,-231,21,13],
      [18*i-19,-54+i*13,-221,1]],i===0?light:hair,[1,0,0])
  }
  if(bob){
    // A broad bell silhouette under the sweeping temple locks gives a bob a
    // continuous back. Offset the part and ends so the two cuts read differently.
    const deep=style==='sweep'?45:0
    f.loft([
      [8-deep,69,34,-66,-4,.68],[5-deep,103,51,-73,-2,.68],
      [13-deep,133,71,-77,2,.77],[50-deep*.6,143,79,-76,2,.86],
      [104,141,88,-64,0,.98],[153,138,98,-53,0,1],
      [199,126,95,-41,-3,1.06],[241,90,76,-29,-5],
      [262,49,44,-18,-1],[265,2,2,0,-1],
    ],hair,20,(v,c,a,row)=>{
      const wave=Math.sin(a*5.2+.45*row)
      const fall=Math.max(0,1-row/9)
      v.x+=fall*(wave*6+.043*v.y-4)
      v.z+=fall*wave*6.8
      v.y+=fall*(6*wave+8*Math.sin(a+.71))
      c.multiplyScalar(.98+.115*Math.sin(a*8+.23*row)+.09*Math.cos(a*5-.31*row))
    })
    for(const side of [-1,1]){
      const flare=side>0?6:0
      lock([[side*68,232,41,5],[side*106,189,25,44,29],
        [side*113,134,21,56,29],[side*117,63-deep*.56,16,49,28],
        [side*(113+flare),22-deep,29,35,22],[side*94,9-deep,45,8]],hair,[0,0,1])
      lock([[side*95,211,61,2],[side*116,175,57,23,16],[side*115,125,62,26,16],
        [side*118,51-deep*.7,57,18,14],[side*102,18-deep,70,2]],light,[0,0,1])
      lock([[side*91,228,-19,2],[side*114,205,-53,20,14],[side*129,153,-78,21,15],
        [side*129,97,-91,19,14],[side*116,24-deep,-93,2]],hair,[0,0,1])
    }
  }
  if(style==='part'){
    const s=id===6?1:-1
    for(const side of [-1,1])lock([[side*81,202,38,11],[side*111,193,23,28,19],
      [side*115,166,-28,28,20],[side*81,136,-85,27,14],[side*11,108,-114,4]],low)
    lock([[-s*78,211,55,3],[-s*35,215,102,42,42],[s*35,230,107,48,45],
      [s*78,246,80,47,42],[s*98,235,26,41,31],[s*106,186,-36,25,19],
      [s*80,128,-66,2]],hair)
    lock([[-s*51,198,97,3],[-s*27,212,130,18,12],[s*32,226,140,25,19],
      [s*78,242,113,28,24],[s*95,246,63,17,20],[s*89,223,19,2]],light)
    lock([[s*4,247,74,6],[-s*32,241,85,33,29],[-s*77,224,72,33,32],
      [-s*103,186,47,20,15],[-s*103,146,7,1]],hair)
    lock([[-s*31,216,113,2],[-s*66,217,112,15],[-s*92,200,88,18,13],
      [-s*110,174,53,10,12],[-s*110,127,32,2]],hair)
    return
  }
  const flip=id===10?-1:1
  for(const side of [-1,1]){
    const s=side*flip
    const long=side<0
    const height=long?0:-7
    lock([[35*flip,215,97,7],[s*(long?32:67),225+height,105,40,38],
      [s*96,202+height,74,44,35],[s*117,175,23,39,25],
      [s*119,159,-43,32,22],[s*87,154,-101,31,21],[s*22,156,-136,6]],hair)
    lock([[30*flip,227,90,2],[s*(long?39:71),239+height,84,28,25],
      [s*84,220+height,66,25,27],[s*114,205,13,24,22],
      [s*113,180,-48,21,17],[s*65,171,-120,2]],light)
    lock([[34*flip,219,113,1],[s*(long?26:69),206+height,124,14,15],
      [s*87,186+height,103,17,16],[s*118,161,60,15,12],
      [s*116,141,29,3]],hair)
    if(!bob)lock([[s*113,178,56,5],[s*118,152,37,18,12],
      [s*109,124,32,10,8],[s*110,105,36,1]],low)
  }
}

import {Group,Vector3,type Mesh} from 'three'
import type {Art} from './finishes'
import {OFFICE_SEATS} from './officeSeats'
import {deskActor} from './colleagues'
import type {Point} from '../game/types'
import {Figure,dye,type Ring,type Sweep} from './staffSculpt'
import {fadiSuit} from './fadiSuit'
import {portrait,team,feminine} from './staffFaces'
import {reactionTrack,type Reaction,type Seat} from './staffReactions'
import {surpriseMarks} from './staffMark'
export type {Reaction,Seat} from './staffReactions'

function clothes(f:Figure,id:number,lean:number,width:number,head:Point) {
  const {skin,shirt,accent}=team[id]
  const open=feminine(id)
  const edge=dye(shirt,.81),light=dye(shirt,1.09)
  const cinch=open?136:width-15
  const chest=open?122:118
  const rows:Ring[]=[
    [550,25,17,-32,0,.56],[567,167,122,-23,0,.74],[594,184,148,-25,0,.77],
    [616,180,147,-23,0,.86],[639,174,140,-20,0,.8],[660,179,138,-19,0,.97],
    [681,168,130,-19,0,.89],[704,cinch+11,128,-19,0,.98],
    [744,cinch,123,-15],[811,cinch+11,123,-5],[857,width-13,131,5],
    [906,width-9,chest+16,11],[945,width-7,chest+4,14],
    [990,width-11,112,16],[1024,width-18,97,11],
    [1049,width-34,82,9],[1073,80,62,11],[1084,49,44,13],[1088,1,1,12],
  ]
  for(const row of rows) row[3]=(row[3]??0)+lean*(row[0]-640)/460
  f.loft(rows,shirt,18,(v,c,a,j)=>{
    // Cloth folds terminate near the underarm and small of the back.
    const s=Math.sin(a),t=Math.cos(a)
    if(j>=4 && j<=8) {
      v.y+=s*11*Math.sin(j*2.4)+t*7*Math.cos(j*1.8)
      v.z+=6*Math.sin(5*a+j)
    }
    if(j>=9&&j<=14) {
      v.z+=t*(3*Math.sin(9*a+j*.74))
      c.multiplyScalar(1-.21*Math.pow(Math.abs(s),6)*Math.max(0,(13-j)/4))
    }
  })
  f.joint=1
  const neck=open?43:id===14?63:49
  f.loft([[1018,71,51,lean+17,0,.92],[1054,63,id===14?72:46,lean+21,0,.86],
    [1080,neck,id===14?54:45,head[2]-19,0,.79],[1107,neck+2,48,head[2]-17,0,.68],
    [head[1]+21,neck+6,63,head[2]-9,0,.59],[head[1]+61,neck+14,73,head[2]+10,0,.52]],
  skin,id===14?24:12,(_v,_c,_a,j)=>{f.influence=[0,0,.16,.56,.9,1][j]})
  f.joint=0
  f.influence=1
  // Fitted front pieces follow the same contour as the tailored torso.
  const seam=(j:number,x:number,extra=0):Point=>{
    const [y,w,d,z=0]=rows[j]
    return [x,y,z+d*Math.sqrt(Math.max(0,1-(x/w)**2))+extra]
  }
  const sizes=[38,40,42,43,46,49,51,56,62,70,77,71,53,49]
  const sidePanel=(side:number,k:number,offset:number)=>sizes.map((w,i)=>seam(3+i,side*w*k,offset))
  const slate='#363140'
  if(open){
    for(const side of [-1,1]){
      f.strip(sidePanel(0,0,13),sidePanel(side,1.12,10),accent)
      f.strip(sidePanel(side,.99,15),sidePanel(side,1.16,16),edge)
      f.strip(sidePanel(side,1.11,16),sidePanel(side,1.32,8),light)
      // Fold each jacket's pointed lapel back over the shoulder seam.
      const collar=[[8,39,53],[9,51,82],[10,58,102],[11,65,119],[12,70,103],[13,74,94]]
      f.panel(collar.map(([j,x,w])=>{
        const row=[seam(j,side*x,20),seam(j,side*(x+7),22),seam(j,side*w,13)]
        return side>0?row:row.reverse()
      }),shirt,(c,_row,i)=>c.multiplyScalar(i===1 ? 1.57 : i===1-side ? .64 : 1.11))
      f.strip([seam(16,side*50,14),seam(15,side*86,16),seam(14,side*92,17),
          seam(13,side*98,14),seam(12,side*91,19),seam(9,side*59,12)],
        [seam(16,side*65,14),seam(15,side*101,12),seam(14,side*117,18),
          seam(13,side*121,22),seam(12,side*121,20),seam(9,side*61,12)],light)
      f.strip([[0,1094,head[2]+27],seam(16,0,25),seam(15,0,23),seam(14,0,21),seam(13,0,19)],
        [[side*27,1084,head[2]+15],seam(16,side*58,21),seam(15,side*48,20),seam(14,side*29,19),seam(13,0,19)],skin)
      if(id===7||id===10){
        const chain:Sweep[]=[[side*49,1081,lean+37,2.5]]
        for(let i=16;i>=12;i--) chain.push([...seam(i,side*(i-12)*15,i>13?24:20),2.1])
        f.sweep(chain,'#d7ae65',5)
      }
    }
    if(id===7||id===10)f.oval(...seam(12,0,20),9,13,4,'#dcb661')
    for(let i=5;i<=10;i+=2) f.oval(...seam(i,1.23*sizes[i-3],14),7,7,3,'#bf926b')
  }else if(id===14){
    fadiSuit(f,seam,shirt,accent)
  }else{
    const collar=head[2]-23
    const cotton=light
    f.loft([[1033,88,78,collar],[1061,82,75,collar],[1094,69,61,collar],
      [1097,62,58,collar],[1094,48,46,collar],[1077,50,46,collar]],cotton,16)
    const placket:Point[]=[],right:Point[]=[]
    for(let i=3;i<16;i++){placket.push(seam(i,-9,8));right.push(seam(i,10,8))}
    f.strip(placket,right,edge)
    for(const side of [-1,1]){
      f.strip([[side*6,1093,collar+61],[side*19,1061,collar+79],[side*46,1024,collar+91],[side*72,994,collar+101]],
        [[side*64,1085,collar+27],[side*84,1063,collar+46],[side*89,1031,collar+74],[side*72,994,collar+101]],cotton)
      f.sweep([[side*6,1094,collar+61,1],[side*19,1060,collar+80,2],[side*47,1023,collar+92,2],
        [side*72,994,collar+101,1]],edge,5)
    }
    const tie:Sweep[]=[]
    for(let i=5;i<=15;i++){
      const w=i===5?1:i===15?21:i===14?28:35-1.7*(i-5)
      tie.push([...seam(i,(15-i)*(id%2?1:-1)*1.4,i<9?23:19),w,i===14?14:6,i===13?.72:1])
    }
    f.sweep(tie,accent,6)
    f.loft([[1020,14,9,collar+100],[1060,27,17,collar+77],[1070,23,14,collar+74],[1074,8,4,collar+65]],accent,8)
    // Tie bar and pen pocket follow the chest through work and surprise poses.
    if(id===4||id===6||id===8){
      const y=tie[5][1],z=tie[5][2]
      f.sweep([[-32,y,z+6,2],[-16,y,z+14,4],[13,y,z+14,4],[26,y,z+9,2]],'#e6b460',5,[0,1,0])
    }
    if(id===2||id===4||id===13){
      f.panel([8,9,10].map(j=>[59,85,105,126].map(x=>seam(j,x,9))),shirt,
        (c,j)=>c.multiplyScalar(j===2?1.12:.84))
      const p=seam(10,86,12)
      f.sweep([[p[0],p[1]-26,p[2],4],[p[0],p[1]+31,p[2],5],[p[0],p[1]+36,p[2],3]],'#274263',6)
      f.sweep([[p[0],p[1]-7,p[2]+5,2],[p[0],p[1]+21,p[2]+5,2]],'#e8ba70',5)
    }
    if(id===11){
      for(const side of [-1,1]){
        const cord:Sweep[]=[[side*85,1074,lean+26,5]]
        for(let i=15;i>=10;i--)cord.push([...seam(i,side*(i-10)*15-13,32),4,2])
        f.sweep(cord,slate,5)
      }
      f.strip([[-58,857,194],[-58,806,182]],[[29,857,194],[29,806,182]],'#f3ebdf')
      f.strip([[-58,856,196],[-58,844,194]],[[29,856,196],[29,844,194]],'#43617c')
      f.strip([[-49,839,193],[-49,815,187]],[[-26,839,193],[-26,815,187]],'#948676')
    }
  }
}

function legs(f:Figure,id:number,standing:boolean) {
  const trouser=id%2===0 ? '#393846' : '#665346'
  const shoe=id%3===1?'#5e3d35':'#352f35'
  const floor=standing?-371:0
  for(const s of [-1,1]) {
    const x=s*(feminine(id)?86:106)
    const ankle=x*1.08
    const z=standing?s*61:438+s*42
    const leg:Sweep[]=standing?
      [[x,631,0,36,47],[x,573,-6,86,95],[x,446,13,84,86],[x,228,41,68,68],
        [x,118,48,66,63],[x,92,41,59,58,.85],[x,43,32,64,67],
        [ankle,-55,z*.65,67,72],[ankle,-208,z,54,52],[ankle,-261,z,61,63],
        [ankle,-294,z,60,65],[ankle,-319,z,36,41]]:
      [[x,585,-80,60,54],[x,595,19,88,86],[x,602,181,86,84],
        [x,600,332,81,76],[x,596,393,74,70],[x,572,439,71,75],
        [x,525,446,69,66],[x,481,431,64,63,.88],[x,382,z,66,69],
        [ankle,192,z,58,53],[ankle,142,z,60,58],[ankle,116,z,65,62,.86],
        [ankle,97,z,64,66],[ankle,61,z,48,48]]
    f.sweep(leg,trouser,10)
    f.sweep([[ankle,floor+25,z-68,2,2],[ankle,floor+53,z-37,53,46],
      [ankle,floor+61,z+16,57,57],[ankle+s*6,floor+43,z+93,61,39],
      [ankle+s*14,floor+34,z+173,54,31],[ankle+s*15,floor+31,z+202,34,21],
      [ankle+s*15,floor+28,z+214,2]],shoe)
    f.loft([[floor+1,54,141,z+73,ankle+7*s],[floor+15,61,145,z+73,ankle+7*s],
      [floor+24,58,139,z+73,ankle+7*s]],'#28242c',10)
  }
}

function sleeve(f:Figure,id:number,arm:number,shoulder:Point,elbow:Point,wrist:Point) {
  const {shirt}=team[id]
  const high=id===14?'#bcd5f2':dye(shirt,1.12),low=dye(shirt,.85)
  const s=arm===2?-1:1
  const [x,y,z]=shoulder
  const lerp=(a:Point,b:Point,t:number,w:number,d:number,k=1):Sweep=>
    [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2]),w,d,k]
  const fore=(t:number,w:number,d:number,k=1)=>lerp(elbow,wrist,t,w,d,k)
  const upper=(t:number,w:number,d:number,k=1)=>lerp(shoulder,elbow,t,w,d,k)
  const taper=feminine(id)?0:6
  const rows:Sweep[]=[
    [x-s*86,y+8,z-4,46,56],[x-s*46,y+2,z-2,71,59],
    [x-s*13,y-11,z,73,58+taper],upper(.133,71+taper,55+taper),upper(.31,61+taper,56+taper),
    upper(.63,50+taper,54+taper,.95),upper(.76,54+taper,56+taper),upper(.83,49+taper,50+taper,.87),
    upper(.92,52+taper,52+taper),upper(.985,50+taper,51+taper,.9),fore(.08,50+taper,50+taper),
    fore(.19,51+taper,51+taper,.96),fore(.24,49,47,.85),fore(.33,49+taper,48+taper),
    fore(.60,47+taper,48+taper),fore(.75,42+taper,43+taper,.97),fore(.79,43,43,.84),
    fore(.82,40,40,.77),fore(.99,35,34,.74),
  ]
  f.joint=arm
  const rolled=[2,5,7,12].includes(id)
  const length=id===7?.51:.39
  const fabric=rolled?[...rows.slice(0,14),fore(length,48+taper,49+taper)]:rows
  f.sweep(fabric,shirt,12,[0,0,1],(v,c,a,j)=>{
    f.influence=Math.max(0,Math.min(1,(j-6)/6))
    if(j>3&&j<18){
      v.x+=3.3*Math.sin(a*4+j*2.1)
      v.y+=4*Math.cos(a*3-j*2.33)
      if(j>6&&j<13) c.multiplyScalar(1-.12*Math.pow(Math.abs(Math.sin(a*2+j)),3))
    }
  })
  if(rolled){
    f.sweep([fore(length-.14,52+taper,53+taper),fore(length-.09,54+taper,54+taper),
      fore(length+.054,52+taper,53+taper),fore(length+.071,48+taper,49+taper),
      fore(length+.052,39,40,.72)],high,12)
    f.sweep([fore(length-.104,55+taper,56+taper),fore(length-.069,54+taper,56+taper)],low,12)
    f.sweep([fore(length-.06,39,36,.76),fore(length+.06,41+taper,38+taper,.84),
      fore(.795,32+taper,31+taper),fore(.94,29,26),fore(.998,28,24),fore(1.03,24,21)],team[id].skin,10)
    return
  }
  f.sweep([fore(.796,44+taper,45),fore(.823,45+taper,45),fore(.983,39+taper,39),fore(1.016,36,37,.9)],high,10)
  f.sweep([fore(.966,40+taper,40),fore(.985,40+taper,40)],low,10)
}

function hands(f:Figure,id:number,s:number,wrist:Point,head:Point,standing:boolean) {
  const {skin}=team[id]
  const shadow=dye(skin,.88)
  const [x,y,z]=wrist
  if(id===2&&s<0){
    const h=head[1]+93,d=head[2]
    f.sweep([[-136,h-97,d+48,12,22],[-136,h-88,d+43,12,39],
      [-133,h+65,d-7,12,39],[-133,h+73,d-10,12,25]],'#242830',8)
    f.sweep([[x-3,y-16,z,23,24],[x+3,y+9,z-5,27,26],[-165,h-50,d+33,24,40],
      [-163,h-26,d+32,19,43],[-161,h-19,d+31,11,34],[-158,h-16,d+29,5,28]],skin,10)
    for(let i=0;i<4;i++){
      const a=d+7+i*17,len=h+47-4*Math.abs(i-2)-9*(i===0?1:0)
      f.sweep([[-165,h-33,a,9.5],[-167,h-12,a-3,9.2],[-164,h+14,a-11,8.5],
        [-155,len-11,a-16,7.5],[-147,len-3,a-18,6.3],[-142,len,a-18,2]],skin,7)
    }
    f.sweep([[-170,h-76,d+53,14],[-156,h-57,d+72,14],[-140,h-46,d+76,12],
      [-127,h-29,d+68,9],[-127,h-22,d+61,4]],skin,7)
    return
  }
  if(standing&&id===9){
    f.sweep([[x,y+16,z,28,27],[x,y-23,z,24,39],[x,y-66,z+4,18,37],
      [x-s*7,y-102,z+3,12,30],[x-s*14,y-118,z,5,15]],skin,10)
    f.sweep([[x,y-15,z+23,14],[x-s*9,y-39,z+45,12],[x-s*14,y-62,z+41,6]],skin,8)
    return
  }
  if(standing&&id===5){
    // One colleague holds a phone in landscape orientation.
    if(s<0){
      f.sweep([[-79,1040,353,34,5],[-74,1040,353,39,6],[74,1040,353,39,6],
        [79,1040,353,34,5]],'#232832',12,[0,1,0])
      f.oval(55,1060,360,10,10,4,'#647184')
    }
    f.sweep([[x,y-16,z-8,26,22],[s*97,1011,341,23,27],[s*85,1035,353,19,21],
      [s*62,1036,365,10,18],[s*57,1036,365,3,15]],skin,10)
    return
  }
  if(standing){
    const h=724,cz=265
    if(s<0){
      f.loft([[h-49,1,1,cz],[h-48,43,43,cz],[h+51,49,49,cz],
        [h+52,44,44,cz],[h+41,43,43,cz]],id===10?'#356675':'#eee3ce',16)
      f.loft([[h+42,44,44,cz],[h+43,1,1,cz]],'#442d28',14)
    }
    f.sweep([[x,y,z-13,30,25],[x-s*8,y+9,z+5,28,32],
      [s*65,h,cz-5,21,37],[s*58,h+3,cz+11,17,37],[s*54,h+7,cz+22,13,32],
      [s*53,h+9,cz+27,5,29]],skin,10)
    for(let i=0;i<4;i++){
      const py=h-22+i*15
      f.sweep([[s*65,py,cz-6,9],[s*57,py+4,cz+21,9],[s*45,py+7,cz+39,8],
        [s*(19+4*Math.abs(i-2)),py+8,cz+49,7],[s*(14+4*Math.abs(i-2)),py+8,cz+51,2]],skin,6,[0,1,0])
    }
    f.sweep([[s*69,h+3,cz-23,11],[s*57,h+29,cz-22,12],[s*42,h+46,cz-31,7]],skin,6)
    return
  }
  if(id>=6 && id<=9){
    if(s>0 && id===7){
      // The tip of the pencil meets the page between the thumb and index finger.
      f.sweep([[29,782,573,1.6],[37,791,561,4.6],[109,878,465,5],[113,882,460,4]],'#273847')
      f.sweep([[x,y,z-15,31,26],[x-15,y+4,z+32,35,26],
        [59,829,501,38,23],[42,820,525,28,15],[39,817,533,11,6]],skin)
      f.sweep([[48,825,488,11],[32,818,511,11],[28,809,539,9],[35,804,553,3]],skin,6)
      for(let k=0;k<4;k++){
        const h=829-6*k,px=56+12*k,d=521-9*k
        f.sweep([[px,h,d-21,10],[px+5,h+3,d,9],[px,h-7,d+24,9],
          [px-16,h-24,d+23,7],[px-22,h-28,d+13,3]],k===3?shadow:skin,6)
      }
    }else{
      f.sweep([[x,y,z-18,24,20],[x,y-7,z+23,32,21],[x-s*9,804,z+58,42,24],
        [x-s*15,797,z+83,38,15],[x-s*13,796,z+91,9,9]],skin)
      f.sweep([[x-s*23,802,z+37,13],[x-s*45,795,z+69,12],[x-s*70,788,z+78,7]],skin,6)
      for(let k=0;k<4;k++){
        const px=x+s*(k*18-43),d=z+136-7*Math.abs(k-1)
        f.sweep([[px,801,z+65,10],[px,799,z+94,10],[px-s*9,790,d,9],
          [px-s*13,787,d+14,3]],k===3?shadow:skin,6)
      }
    }
    return
  }
  const mouse=x< -240, target=mouse?803:782
  f.sweep([[x,y,z-19,24,21],[x,y,z+14,32,23],[x-s*4,y+5,z+50,41,24],
    [x-s*5,y+6,z+76,41,20],[x-s*5,y+2,z+89,32,12],[x-s*7,y+1,z+92,20,6]],skin,10)
  f.sweep([[x-s*20,y+4,z+27,13],[x-s*38,y,z+49,14],
    [x-s*46,target+18,z+70,11],[x-s*42,target+11,z+82,8],[x-s*39,target+10,z+87,3]],shadow,7)
  for(let k=0;k<4;k++){
    const u=x+s*(k*18-34),length=143-9*Math.abs(k-1)
    const height=(k+id)%3*2
    if(!mouse)f.finger(s<0?2:3,[u,y+5,z+75])
    f.sweep([[u,y+6,z+65,9],[u,y+9+height,z+87,10],
      [u+s*(k-1)*2,y+5,z+length-31,9],[u+s*(k-1)*3,target+19,z+length-14,8.5],
      [u+s*(k-1)*4,target+8,z+length-5,7.6],[u+s*(k-1)*4,target+3,z+length,3]],k===3?shadow:skin,7)
  }
}

export function employee(id:number,art:Art,standing=id===10){
  const f=new Figure()
  const relaxed=standing&&id===9,filming=standing&&id===5
  const phone=id===2
  const meeting=id>=6&&id<=9
  const width=feminine(id)?148:id===14?211:id===2||id===6?189:174
  const lean=standing?0:[4,6,9].includes(id)?-4:51
  const head:Point=id===14?[0,1146,62+lean]:[0,1124+(id%3-1)*9,65+lean]
  clothes(f,id,lean,width,head)
  legs(f,id,standing)
  const elbows:[Point,Point]=[[-222,752,119],[222,752,119]]
  for(const s of [-1,1]){
    const shoulder:Point=[s*(width-2),990+(s*5),lean+14+s*4]
    const held=phone&&s<0
    const mouse=!meeting&&id%2===0&&s<0
    const elbow:Point=held?[-293,958,159]:relaxed?[s*204,728,11]:filming?[s*206,802,195]:standing?[s*216,720,46]:
      [s*(width+42),768+6*s,127+(meeting?31:0)]
    const wrist:Point=held?[-182,1131,159]:relaxed?[s*211,494,42]:filming?[s*108,979,318]:standing?[s*93,704,224]:
      [mouse?-302:s*(id%3===0?93:119),mouse?827:811,meeting?442:389]
    elbows[s<0?0:1]=elbow
    sleeve(f,id,s<0?2:3,shoulder,elbow,wrist)
    hands(f,id,s,wrist,head,standing)
    f.joint=0
  }
  f.offset.set(...head)
  const finishPortrait=portrait(f,id)
  const actor=f.finish(art.materials.body,head,elbows,id)
  finishPortrait?.(actor)
  return {...actor,id}
}

export function coworkers(scene:Group,art:Art) {
  return seatedTeam(scene,art,OFFICE_SEATS)
}

// Small groups on either side of Sam turn to follow the robot.
export function commonsGuests(scene:Group,art:Art,locations:Point[],home:Point){
  const people=locations.map(([x,y,z],i)=>{
    const actor=employee([6,9,10,5][i],art,true)
    const scale=[1.025,.987,.965,1.013][i]
    const facing=Math.atan2(home[0]-x,home[2]-z)
    actor.mesh.position.set(x,y+.371*scale,z)
    actor.mesh.scale.setScalar(scale)
    actor.mesh.rotation.y=facing
    actor.mesh.name='Commons guest '+(i+1)
    scene.add(actor.mesh)
    return {...actor,facing}
  })
  return (player:Vector3,robot:{x:number;z:number},clock:number,reduced:boolean)=>{
    for(const {mesh,id,look,lids,glance,spine,right,left,facing,detail} of people){
      detail(mesh.position.distanceToSquared(player))
      const t=reduced?0:clock+id
      const distance=Math.hypot(robot.x-mesh.position.x,robot.z-mesh.position.z)
      const pan=Math.atan2(robot.x-mesh.position.x,robot.z-mesh.position.z)-facing
      const focus=Math.min(1,Math.max(0,(17-distance)/7))
      const turn=focus*Math.max(-1,Math.min(1,Math.atan2(Math.sin(pan),Math.cos(pan))))
      const breath=Math.sin(t*1.84)
      spine.rotation.set(.012*breath,.22*turn,.009*Math.sin(.87*t),'YXZ')
      look.rotation.set(.092*focus+.019*breath,.64*turn+.031*Math.sin(1.26*t),-.039*Math.cos(.78*t),'YXZ')
      glance.set(.31*turn+.063*Math.sin(2*t),-.084*focus)
      lids.scale.y=1-.94*Math.max(0,1-Math.abs(t%3.61-1.47)*11)
      left.rotation.x=right.rotation.x=-.055*Math.sin(.93*t)
    }
  }
}

type Actor=ReturnType<typeof employee>&{
  facing:number;react:ReturnType<typeof reactionTrack>;mark:Mesh
}
const sides=[-1,1]
export function seatedTeam(scene:Group,art:Art,seats:Seat[]) {
  const actors:Actor[]=[]
  const foreground:ReturnType<typeof deskActor>[]=[]
  const markForSeat=surpriseMarks()
  for(const seat of seats){
    const {x,y,z,facing,id}=seat
    const mark=markForSeat()
    if(id<2){
      foreground.push(deskActor(scene,x,y,z,facing,id,mark))
      continue
    }
    const actor=employee(id,art)
    actor.mesh.position.set(x,y,z)
    actor.mesh.rotation.y=facing
    actor.look.rotation.order='YXZ'
    actor.mesh.add(mark)
    scene.add(actor.mesh)
    actors.push({...actor,facing,mark,react:reactionTrack(seat,seats)})
  }
  const update=(target:Vector3,clock:number,dt:number,reaction?:Reaction,reduced=false)=>{
    for(const react of foreground)react(target,clock,dt,reaction,reduced)
    const time=reduced?0:clock
    const ease=1-Math.exp(-Math.min(dt,.06)*5)
    for(const {mesh,look,lids,glance,right,left,facing,id,detail,spine,fingers,react,gasp,mark} of actors){
      const dx=target.x-mesh.position.x,dz=target.z-mesh.position.z
      const dist=dx*dx+dz*dz
      detail(dist)
      const a=Math.atan2(dx,dz)-facing
      const angle=Math.atan2(Math.sin(a),Math.cos(a))
      const pose=react(angle,clock,reaction,reduced)
      mark.visible=!!pose?.mark
      if(mark.visible)mark.scale.setScalar(pose!.mark)
      if(gasp){
        const opening=.001+(pose?.gasp??0),width=Math.min(1,opening*6)
        gasp.scale.set(width,opening,width)
      }
      const focus=pose?.focus??0,jolt=pose?.jolt??0,yaw=pose?.yaw??0
      const near=Math.max(0,1-dist/37)
      const interest=near*Math.max(0,Math.min(1,2.4-Math.abs(angle)))*(id===7?.34:id===2?.64:1)
      const meeting=id>=6&&id<=9,phone=id===2,coffee=id===10
      const down=id===7?.44:meeting?.12:coffee?.02:.17
      const work=id===7?.06:facing===Math.PI&&meeting?.19:meeting?-Math.sign(facing)*.49:phone||coffee?0:.29
      const follow=Math.min(.73,Math.max(-.73,angle))*interest
      const watch=work*(1-interest)+follow*(phone?.06:.79)
      const breath=Math.sin(1.53*time+id*1.7)
      const lean=(pose?.lean??0)*(phone?.17:coffee?.63:1)
      const alert=focus>0?1-Math.exp(-Math.min(dt,.06)*(5+focus*25)):ease
      const tilt=(pose?.tilt??0)*(phone?.11:1)
      spine.rotation.x=.011*breath+(meeting?.031:.012)-lean
      spine.rotation.z=.018*Math.sin(id)+.008*Math.sin(.93*time+id)+tilt*.37
      const rotate=(phone?.012:.021*Math.cos(id))+follow*.049+(phone?0:.36)*focus*yaw
      spine.rotation.y+=(rotate-spine.rotation.y)*alert
      const pitch=down-(down+.061)*interest+.018*Math.sin(time*1.65+1.7*id)
      const aim=focus*(phone?.12:1)
      look.rotation.y+=((watch+.02*Math.sin(.92*time+id))*(1-aim)+aim*yaw*.86-look.rotation.y)*alert
      look.rotation.x+=(pitch*(1-aim)+aim*(pose?.pitch??0)+lean*.72-look.rotation.x)*alert
      look.rotation.z+=(.032*Math.sin(time*1.3+1.1*id)+interest*.047*Math.sign(angle)+tilt-look.rotation.z)*alert
      const beat=(time+id*1.39)%(3.75+.1*(id%5))
      lids.scale.y=1+.09*focus+.46*(pose?.gasp??0)-.94*Math.max(0,1-Math.abs(beat-1.68)*11,pose?.blink??0)
      const scan=.145*Math.sin(time*2.8+id)
      const glanceTo=interest*Math.max(-.88,Math.min(.88,angle-look.rotation.y))+(1-interest)*scan
      const glanceAt=Math.max(-.81,Math.min(.81,yaw-look.rotation.y))
      glance.x+=(glanceTo*(1-focus)+glanceAt*focus-glance.x)*Math.min(1,alert*1.7)
      glance.y+=((interest*.35-.11)*(1-focus)-focus*(pose?.pitch??0)-glance.y)*alert
      if(coffee){
        // Equal rotations keep both hands on the mug.
        left.rotation.x=right.rotation.x=-.06*Math.sin(time*.78)-jolt*.19
      }else{
        const action=meeting?.0015:.007
        for(const side of sides){
          if(phone&&side<0)continue
          const arm=side<0?right:left
          const writing=id===7&&side>0
          const tap=side<0?(meeting?2:19)*time+id:(meeting?1.6:15)*time+id*3
          const lift=pose&&(pose.spread||side===pose.side)?pose.raise:0
          // Keep each elbow planted. Lift the hand clear of the desk before
          // fanning outward, away from the chin and nearby monitor.
          arm.rotation.set(-action*(.5+.5*Math.sin(tap))-lift-jolt*(writing?.06:.11),
            writing?.035+.047*Math.sin(time*6+id):side*lift*.09,
            -side*(pose?.spread??0)+(lift&&pose?pose.wave:0),'ZXY')
        }
        if(dist<60)for(let k=0;k<fingers.length;k++){
          fingers[k].rotation.x=-.104*(1-focus)*(1+Math.sin(time*(13+k%2)+k*2.2+id))
        }
      }
    }
  }
  update(new Vector3(0,0,12.5),0,.05)
  return update
}

import {furnish} from './departmentArt'
import {plant} from './departments'
import { Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import type { Art } from './finishes'
import { SetBuilder } from './geometry'
import { DATA_BOXES } from './dataLayout'
import { DATA_LIFT } from './liftLayout'
import { enclosedLift } from './elevator'
import { hallArt, raisedFloor, rackLights } from './dataHallArt'
import type { Box } from '../game/types'

type Atlas=ReturnType<typeof hallArt>
const pi=Math.PI
const shell='#212935', metal='#5a6973', enamel='#c7d0d0'
const marker=['#207594','#348574','#b86c30']
const wireColors=['#e8a333','#408abd','#197c9d','#d56846']

function cabinetRow(frame:SetBuilder,banks:SetBuilder,led:SetBuilder,beacons:SetBuilder,art:Atlas,box:Box,index:number){
  const {x,z,w,h,d}=box
  const section=x<203?0:x<213?1:2
  const row=String.fromCharCode(65+section)
  const pair=Math.floor(index/5)
  const band=marker[section]
  const f=frame.at(x,0,z)
  const cases=banks.at(x,0,z)
  // A single steel carcass carries both faces. Plinth, top channels and
  // door frames remain dimensional when approached on the oblique.
  f.block(0,h*.5,0,w-.053,h-.125,d-.026,shell)
  f.block(0,.048,0,w-.12,.096,d-.093,'#0d1622')
  f.block(0,h-.047,0,w,.094,d,'#303b47')
  f.block(0,h+.011,0,.933,.022,d-.15,'#141c26','trim')
  const count=Math.round(d/.78)
  const wide=d/count
  for(const side of [-1,1]){
    const beacon=beacons.at(x,2.467,z+side*(d/2-.117))
    f.block(0,2.502,side*(d/2-.117),.53,.11,.15,shell,'trim')
    beacon.block(0,.105,0,.453,.059,.122,'#ffedbb','light')
    f.block(0,2.607,side*(d/2-.117),.477,.025,.14,metal,'trim')
    const front=cases.at(side*(w/2-.025),0,0,side*pi/2)
    const indicators=led.at(x+side*(w/2-.024),0,z,side*pi/2)
    front.block(0,.132,0,d,.092,.027,'#333f4e','trim')
    indicators.plane(0,.14,.018,d-.11,.026,rackLights[section],'light')
    front.block(0,2.298,0,d,.105,.027,'#17232e','trim')
    front.block(0,2.357,.014,d,.018,.009,band,'trim')
    for(let i=0;i<count;i++){
      const center=-d/2+(i+.5)*wide
      const id=i+index*13+(side===1?3:0)
      const panel=id%5===0?1:id%3===0?0:id%7===3?2:3+(id%3)
      front.label(center,1.213,.006,wide-.042,2.059,art.panels[panel])
      front.block(center-wide*.5+.021,1.23,.01,.046,2.265,.043,'#293543','trim')
      front.plane(center-.25,2.293,.015,.152,.041,'#bdc7cd','trim')
      front.plane(center-.275,2.293,.016,.072,.023,'#354351','trim')
      front.block(center+wide*.424,1.23,.023,.033,.282,.042,'#52606e','trim')
      indicators.plane(center+.224,2.299,.016,.054,.021,id%9===4?'#f3b65a':'#6dffb0','light')
      indicators.plane(center+.292,2.299,.016,.021,.021,'#64c2ff','light')
      if(panel===1){
        // Loose patch leads drape forward from selected open cabinets.
        for(let k=0;k<3;k++){
          const bx=center-.24+k*.023, y=2.16-.025*k
          front.wire([[bx,y,.01],[bx-.012,y-.12,.08],[bx+.08,y-.27,.105],
            [center+.195-k*.024,y-.18,.08],[center+.196-k*.024,y-.08,.01]],
            .008,wireColors[(k+index)%4],6,4,'trim')
        }
      }
    }
    const end=cases.at(0,0,side*(d*.5-.011),side===1?0:pi)
    end.label(0,1.232,.009,w-.096,2.19,art.flank)
    const cell=1+index%5
    const label=row+' • BAY '+cell
    end.label(0,1.703,.014,.79,.267,art.sign(label,band))
    end.label(0,1.471,.015,.702,.118,art.sign('RACK '+String(pair+1).padStart(2,'0')))
    end.plane(0,.29,.016,.816,.032,band,'trim')
    for(const col of [-.56,.56])end.block(col,1.23,.024,.04,2.21,.045,'#384350','trim')
  }
  // Cable drops and cross-braced ladder trays.
  for(const u of [-.375,.375])f.block(u,3.35,0,.047,.158,d,metal,'trim')
  for(let u=-d/2+.04;u<d/2;u+=.54)f.block(0,3.288,u,.736,.036,.05,'#61717c','trim')
  for(const side of [-1,1])for(const i of [-1,1]){
    const end=side*(d/2-.53)
    f.block(.377*i,4.8,end,.028,2.8,.029,metal,'trim')
  }
  for(let k=0;k<4;k++){
    const shift=k*.094-.14
    f.block(shift,3.388,0,.081,.096,d-.84,wireColors[k],'trim')
    for(const side of [-1,1]){
      const lead=f.at(side*shift,0,side*(d/2-.45),side===1?0:pi)
      lead.wire([[0,3.38,-.08],[0,3.38,.1],[0,3.16,.21],[.03,2.77,-.088],
        [.026,2.44,-.1]],.028,wireColors[k],7,5,'trim')
    }
  }
}

function services(b:SetBuilder,lights:SetBuilder,art:Atlas){
  const white='#dbe5e8'
  b.block(208,6.3,28,36,.2,72,'#818d98','trim')
  for(let z=-6;z<65;z+=6) {
    b.block(208,5.984,z,36,.41,.127,'#606f79','trim')
    b.block(208,5.811,z,36,.048,.325,'#929ea7','trim')
    for(const x of [190,226]){
      b.block(x+(x===190?.1:-.1),3,z,.23,6,.32,'#73828f','trim')
    }
  }
  for(const x of [198,208,218]){
    const aisle=b.at(x,0,0)
    // Ribbed, insulated HVAC trunk with a flush grille above each bay.
    aisle.block(0,5.292,28,1.34,.618,72,'#8c9ba5','trim')
    aisle.block(0,4.984,28,1.39,.042,72,'#b6c3c9','trim')
    for(let z=-7.1;z<64;z+=2.4)aisle.block(0,5.27,z,1.405,.693,.061,metal,'trim')
    for(const side of [-1,1]){
      aisle.block(side*1.82,5.32,28,.097,.096,72,'#ae463e','trim')
      aisle.block(side*2.16,5.27,28,.16,.15,72,metal,'trim')
      for(let z=-4.8;z<64;z+=4.8){
        const unit=aisle.at(side*1.04,4.08,z)
        const back=lights.at(x+side*1.04,4.08,z)
        for(const v of [-.98,.98]){
          unit.block(0,1,v,.019,2,.019,metal,'trim')
          unit.block(side*1.12,1.17,v,.202,.211,.044,'#9cabb3','trim')
          unit.block(side*.78,1.247,v,.14,.14,.035,'#713d40','trim')
        }
        unit.block(0,.061,0,.302,.122,2.51,'#52626b','trim')
        unit.block(0,.006,0,.295,.052,2.459,white,'trim')
        back.block(0,-.027,0,.26,.037,2.425,side===1?'#fff2d0':'#e4f8ff','light')
        if(side===1)aisle.at(0,4.96,z,0,pi/2).label(0,0,0,1.02,1.21,art.vent)
      }
    }
  }
  for(const x of [193,203,213,223]){
    b.block(x,4.58,28,.77,.22,72,'#485865','trim')
    for(let i=0;i<5;i++)b.block(x-.28+i*.141,4.725,28,.105,.106,72,i===2?'#d48236':'#455f78','trim')
    for(let z=-4;z<64;z+=2.4)b.block(x,4.562,z,.897,.056,.106,'#90a3af','trim')
  }
  for(const z of [1.42,8.7,16.6,31.3,38.64,58.43]){
    for(let k=0;k<4;k++){
      const rail=b.at(208,3.86,z+k*.143)
      rail.block(0,0,0,36,.121,.121,k===2?'#d69442':k===0?'#495e73':'#365675','trim')
    }
    for(const side of [-.1,.525])b.block(208,3.839,z+side,36,.206,.052,'#8596a0','trim')
    for(let x=190;x<226;x+=1.5){
      b.block(x,3.76,z+.215,.077,.054,.667,metal,'trim')
      if(x%3===1)b.block(x,4.965,z+.212,.02,2.46,.02,metal,'trim')
    }
  }
}

function envelope(b:SetBuilder,lights:SetBuilder,beacons:SetBuilder,art:Atlas){
  for(const box of DATA_BOXES){
    if(box.label!=='wall')continue
    const {x,y,z,w,h,d}=box
    b.block(x,y,z,w,h,d,'#b6c1c6','trim')
    for(const [elev,ht,color] of [[.58,1.16,'#556676'],[.12,.24,'#344452'],[1.216,.08,'#dba445'],[5.52,.21,'#617580']] as const)
      b.block(x,elev,z,w+.009*elev,h>ht?ht:h,d+.009*elev,color,'trim')
  }
  for(const x of [198,208,218]){
    for(const z of [-8,64]){
      if(z===64&&x!==208)continue
      const end=b.at(x,0,z,z===64?pi:0)
      for(const side of [-3.54,3.54]){
        end.block(side,1.31,.152,1.89,2.614,.292,'#5c707c','trim')
        end.label(side,2.03,.309,1.62,.818,art.vent)
        for(const k of [-.408,.408])end.label(side+k,.874,.308,.762,.762,art.fan)
      }
      if(x===DATA_LIFT.shaft.x&&z===-8)continue
      end.block(0,1.31,.035,2.63,2.623,.154,'#384652','trim')
      for(const side of [-1,1]){
        end.block(side*.603,1.268,.096,1.186,2.536,.069,'#768792','trim')
        end.block(side*.601,.202,.141,1.147,.397,.033,'#586873','trim')
        end.block(side*.602,1.694,.148,.375,.774,.033,'#25323d','trim')
        end.block(side*.6,1.696,.169,.304,.707,.026,'#95acbb','trim')
        end.block(side*.56,.986,.202,1.04,.065,.095,'#c4cdd0','trim')
      }
      end.label(0,2.841,.047,.668,.203,art.sign('EXIT','#23764d'))
    }
  }
  // The camera passes between the two outward-open fire doors.
  const entry=b.at(198,0,0,pi)
  entry.block(0,5.114,0,8.32,2.172,.23,'#a8b6bd','trim')
  for(const side of [-1,1]){
    entry.block(side*3.50,2.02,0,1.3,4.04,.248,enamel,'trim')
    entry.block(side*2.897,1.995,.133,.155,3.98,.14,'#38444b','trim')
    const door=entry.at(2.925*side,0,1.12,pi*side*.516)
    door.block(0,1.925,0,2.26,3.85,.123,'#536878','trim')
    for(const sign of [-1,1]){
      const face=door.at(0,0,sign*.064,sign===1?0:pi)
      face.block(0,.304,0,2.16,.56,.031,'#344858','trim')
      face.block(0,2.42,0,.72,1.261,.042,'#2a3947','trim')
      face.block(0,2.42,.036,.645,1.17,.042,'#90aab8','trim')
      face.block(0,1.083,.059,1.97,.11,.084,'#bbcbd0','trim')
      face.label(0,1.443,.013,1.05,.235,art.sign('SERVER HALL','#8c4129'))
      face.block(0,1.119,.108,1.84,.024,.032,'#d4e2e4','trim')
      for(const s of [-1,1]){
        face.block(.933*s,1.088,.052,.185,.144,.11,'#52636b','trim')
        face.block(.933*s,1.089,.09,.088,.088,.087,'#d0d0c2','trim')
      }
      face.label(0,.469,.026,.855,.085,art.warning)
    }
  }
  entry.block(0,4.06,.104,5.821,.228,.266,'#334552','trim')
  entry.block(0,4.503,.146,4.916,.788,.114,'#273944','trim')
  entry.label(0,4.504,.211,3.487,.728,art.sign('SERVER HALL','#273944'))
  for(const side of [-1,1]){
    const lamp=beacons.at(198+side*2.096,4.50,-.234)
    lamp.block(0,0,0,.442,.223,.067,'#ffffff','light')
  }
  lights.block(198,3.984,-.18,5.267,.084,.146,'#f9f6db','light')
}

function equipment(b:SetBuilder,emissive:SetBuilder,art:Atlas,item:Box){
  const {x,z,w,h,d,label}=item
  if(label==='post'){
    b.block(x,h/2,z,w,h,d,metal)
    b.block(x,.121,z,w+.096,.242,d+.062,shell)
    for(const side of [-1,1])b.block(x,h-.105,z+side*.289,w+.009,.138,.041,'#d48928','trim')
    return
  }
  if(label==='conduit'){
    const support=b.at(x,item.y,z)
    support.block(0,0,0,w,h,d,shell)
    for(const face of [-1,1]){
      const front=support.at(0,0,face*d*.5,face===1?0:pi)
      for(const dir of [-1,1])front.label(dir*1.238,.013,.007,1.275,h-.079,art.warning)
      front.block(0,0,.021,1.241,.249,.045,shell,'trim')
      front.label(0,0,.055,1.205,.208,art.sign('LOW CLEARANCE'))
    }
    return
  }
  const len=Math.max(w,d),depth=Math.min(w,d)
  const yaw=w<d?pi/2:0
  const cart=b.at(x,0,z,yaw)
  if(label==='cart'){
    const paint='#2d6374'
    for(const side of [-1,1]){
      for(const end of [-1,1]){
        const wheel=cart.at(side*(len*.5-.132),.084,end*(depth*.5-.112))
        wheel.block(0,.108,0,.052,.15,.059,metal)
        const axle=wheel.at(0,0,0,0,pi/2)
        axle.can(0,0,0,.083,.062,shell,1,16)
        axle.can(0,0,0,.051,.075,'#889ba8',1,14)
        axle.can(0,0,0,.033,.079,'#344451',1,12)
        axle.can(0,0,0,.014,.1,'#b2bec1',1,10)
        wheel.contact(0,-.084,0,.43,.31)
        wheel.block(0,.048,end*.041,.051,.107,.012,'#85949f')
        wheel.block(0,.408,0,.063,.62,.065,'#8a9ca5')
      }
      const y=h-.05
      cart.block(0,y,side*(depth*.5-.021),len,.098,.055,paint)
      cart.block(0,y+.04,side*(depth*.5-.014),len,.01,.057,'#7698a7')
      cart.block(0,.231,side*(depth*.5-.018),len,.01,.055,'#5994a2')
      const top=cart.at(side*(len*.5-.126),h-.041,0)
      top.wire([[0,-.128,.288],[.107*side,-.038,.285],[.11*side,.024,.212],
        [.11*side,.024,-.211],[.107*side,-.038,-.283],[0,-.128,-.288]],.019,'#abbcc5',11,6)
      cart.at(0,y,side*depth/2,side===1?0:pi).label(.616,0,.012,.62,.057,art.warning)
      const rail=cart.at(0,y,side*depth/2,side===1?0:pi)
      rail.label(-.578,.001,.014,.437,.069,art.sign('FACILITIES','#d0d5cc','#172e3b'))
      for(const x of [-.969,-.276,.276,.969])rail.block(x,0,.011,.018,.018,.017,'#94a4ae')
      cart.block(0,.241,side*(depth*.5-.021),len,.09,.055,paint)
      cart.at(0,.528,side*.303,side===1?0:pi).label(0,0,.021,.47,.411,art.fan)
      cart.block(side*(len*.5-.101),h-.037,0,.028,.06,depth+.038,'#99aab0')
    }
    cart.block(0,h-.067,0,len-.076,.11,depth-.04,'#345463')
    cart.block(0,h-.011,0,len-.138,.02,depth-.097,'#637584','trim')
    cart.block(0,.217,0,len-.023,.066,depth-.05,'#425461')
    cart.block(0,.503,0,.665,.5,.609,'#323d45')
    for(const side of [-1,1]){
      cart.bevel(side*.663,.481,0,.532,.444,.624,.012,side===1?'#b18b60':'#ac845c')
      cart.block(side*.663,.707,0,.532,.014,.622,'#c4a06c','trim')
      cart.block(side*.663,.493,0,.128,.447,.633,'#d1b48a','trim')
      for(const front of [-1,1]){
        const pack=cart.at(side*.663,.432,front*.314,front===1?0:pi)
        pack.plane(-.109,0,.009,.203,.135,'#e7e3d6','trim')
        for(let i=0;i<6;i++)pack.plane(-.17+i*.017,.015,.012,i%2?.012:.006,.055,shell,'trim')
        pack.plane(-.109,-.037,.013,.153,.007,metal,'trim')
        pack.plane(.151,.151,.013,.088,.012,'#73553b','trim')
        for(const a of [.118,.18])pack.plane(a,.186,.013,.008,.047,'#73553b','trim')
      }
    }
    return
  }
  const low=label==='switches'
  const height=h-.13
  const units=low?3:2
  const width=(len-.07)/units
  cart.block(0,.102,0,len,.058,depth,'#8c714d')
  for(let i=0;i<5;i++)cart.block(len*(i*.23-.46),.042,0,.131,.083,depth,'#766044')
  for(let i=0;i<units;i++){
    const pos=(i+.5-units*.5)*width
    const box=cart.at(pos,.13,0)
    box.block(0,(height-.046)*.5,0,width-.025,height-.046,depth-.05,'#343e4b')
    box.block(0,height-.024,0,width-.03,.044,depth-.036,'#6b7a84','trim')
    for(const edge of [-1,1]){
      box.block(edge*(width*.5-.071),height-.007,0,.04,.014,depth-.031,shell,'trim')
      const side=box.at(0,0,edge*(depth*.5-.022),edge===1?0:pi)
      const [u,v,du,dv]=art.panels[low?1:0]
      side.label(0,height*.5,.002,width-.11,height-.12,[u,v+dv*.06,du,dv*.293])
      side.label(0,height-.043,.017,width*.45,.051,art.warning)
      for(const s of [-1,1])side.block(s*(width/2-.036),height*.5,.008,.039,height,.025,metal,'trim')
    }
  }
  for(const edge of [-1,1]){
    const side=cart.at(edge*len*.5,height*.5+.13,0,edge*pi/2)
    side.label(0,0,.002,depth-.104,height-.055,art.vent)
  }
  emissive.at(x,h-.045,z,yaw).block(0,0,0,.153,.012,depth+.013,'#82f8bd','light')
}

function wayfinding(b:SetBuilder,glow:SetBuilder,art:Atlas){
  for(let i=0;i<3;i++){
    const x=198+10*i
    for(const z of [7.76,29.93,54.42]){
      const title=i===0?'A   NETWORK':i===1?(z<20?'B   COMPUTE':'B   CORE'):(z<20?'C   COMPUTE':'C   STORAGE')
      const seat=b.at(x,3.445,z)
      seat.block(0,0,0,2.686,.58,.096,'#192735','trim')
      for(const side of [-1,1]){
        seat.block(side*.71,.93,0,.022,1.48,.024,'#64707a','trim')
        seat.at(0,0,side*.05,side===1?0:pi).label(0,0,.004,2.496,.463,art.sign(title,marker[i]))
        const alarm=glow.at(x+side*1.211,3.445,z)
        alarm.block(0,-.305,0,.199,.056,.094,'#ffffff','light')
      }
    }
  }
}

export function createDataHall(art:Art){
  const room=new Group()
  room.name='Server hall'
  const atlas=hallArt()
  const sets=new SetBuilder(), lamps=new SetBuilder(), warning=new SetBuilder()
  const face=new MeshBasicMaterial({map:atlas.map})
  const signal=new MeshBasicMaterial({vertexColors:true})
  const clock={value:0}
  face.customProgramCacheKey=()=> 'server-fronts'
  face.onBeforeCompile=shader=>{
    shader.uniforms.hallClock=clock
    shader.vertexShader='varying vec3 vPanel;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vPanel=(modelMatrix*vec4(transformed,1.)).xyz;
    `)
    shader.fragmentShader='varying vec3 vPanel; uniform float hallClock;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(vMapUv.y>.5) {
        vec3 p=vPanel;
        vec3 eye=normalize(cameraPosition-p);
        float side=pow(1.-abs(eye.x),3.);
        float pulse=sin(hallClock*7.7+floor(p.y*39.)*26.+floor(p.z*20.)*3.);
        float led=smoothstep(.026,.22,outgoingLight.g-max(outgoingLight.r,outgoingLight.b));
        float reflection=cos((p.z+eye.z*.1)*1.309);
        outgoingLight*=.75+.38*smoothstep(.03,1.95,p.y);
        outgoingLight+=vec3(.017,.026,.037)*(.16+side)*(.66+reflection*.49);
        outgoingLight+=vec3(.318,1.35,.58)*led*(.72+.62*pulse);
      }
      #include <opaque_fragment>
    `)
  }
  const materials={...art.materials,signage:face}
  // The directory uses the building signage atlas, separate from the racks.
  const lift=new SetBuilder()
  enclosedLift(lift,art,DATA_LIFT,4,'#526c80','#e3ab4a')
  room.add(lift.finish('Server hall elevator',art.materials))
  envelope(sets,lamps,warning,atlas)
  services(sets,lamps,atlas)
  wayfinding(sets,warning,atlas)
  let index=0
  let row=sets.part({shareDetails:false})
  for(const box of DATA_BOXES){
    if(box.label==='rackRow'){
      cabinetRow(sets,row,lamps,warning,atlas,box,index++)
      if(index%5===0){
        room.add(row.finish('Row '+index/5,materials))
        row=sets.part({shareDetails:false})
      }
    }else if(['cart','switches','servers','post','conduit'].includes(box.label??'')){
      equipment(sets,lamps,atlas,box)
    }
  }
  if(index%5)room.add(row.finish('Spare rack',materials))
  furnish(room,art,plant)
  const floor=new Mesh(new PlaneGeometry(36,72).rotateX(-pi/2),raisedFloor())
  floor.position.set(208,0,28)
  floor.receiveShadow=true
  room.add(floor,sets.finish('Hall services',materials),lamps.finish('Work lights',materials),
    warning.finish('Fault lights',{...materials,light:signal}))
  function update(time:number,stop:number,reduced:boolean,won:boolean){
    clock.value=reduced?0:time
    const done=won||stop>=5
    signal.color.set(done?'#53eb97':'#ffa338')
    if(!done&&!reduced)signal.color.multiplyScalar(1.46+.63*Math.sin(time*4.3))
  }
  update(0,0,false,false)
  return {room,update}
}

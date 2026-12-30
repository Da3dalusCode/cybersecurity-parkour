import {Group} from 'three'
import {clock, noticeboard, poster, whiteboard, windows} from './architecture'
import type {Art} from './finishes'
import {SetBuilder} from './geometry'
import {FRONT_BOXES} from './frontLayout'
import {STUDIO_ROOMS, studioCarpet, studioSigns} from './frontArt'
import {studioFixture, studioStations, studioWorkstations} from './frontFixtures'

const half=Math.PI/2, graphite='#2a3940', timber='#aa7a58'

function directory(m:SetBuilder,art:Art,front:string,back:string,width:number,height:number){
  m.block(0,0,0,width+.084,height+.083,.086,graphite,'trim')
  for(const side of [-1,1]){
    m.at(0,0,0,side>0?0:Math.PI).label(0,0,.044,width,height,art.signs[side>0?front:back])
  }
}

function partition(m:SetBuilder,width:number,room:number,art:Art){
  const bays=Math.round(width/2.8),span=width/bays
  m.block(0,3.944,0,width,.612,.161,graphite,'trim')
  m.block(0,3.68,0,width,.043,.171,STUDIO_ROOMS[room].accent,'trim')
  m.block(0,.402,0,width,.804,.101,'#58686a','trim')
  m.block(0,.064,0,width,.128,.125,graphite,'trim')
  m.block(0,.809,0,width,.047,.157,'#997652','trim')
  for(let i=0;i<=bays;i++){
    const post=(i-bays/2)*span
    m.block(post,1.835,0,.072,3.67,.141,graphite,'trim')
    if(i===bays)break
    const bay=m.at(post+span/2,2.219,0)
    if(bays>2&&i%4===1){
      bay.block(0,0,0,span-.069,2.81,.122,'#d7d0bd','trim')
      for(const side of [-1,1]){
        const wall=bay.at(0,-.245,side*.093,side<0?Math.PI:0)
        const panel=(i/4-.25+room+(side<0?1:0))%4
        if(panel===0)noticeboard(wall,art,2.06)
        else if(panel===1)whiteboard(wall,art)
        else if(panel===2){
          for(let j=-1;j<=1;j++)poster(wall.at(j*.759,0,0),art,(j+room)%4)
        }else{
          wall.block(0,0,0,1.876,1.177,.044,timber,'trim')
          wall.block(0,0,.024,1.779,1.084,.022,'#f4efe2','trim')
          wall.print(0,0,.037,1.524,.914,art.map.postcard)
        }
      }
    }else{
      bay.plane(0,0,0,span-.061,2.81,'#b3d1d8','glass')
      for(const y of [-.969,-.874])bay.plane(0,y,.002,span-.061,.037,'#e6eeed','glass')
    }
  }
}

function canopy(s:SetBuilder,art:Art){
  // The long ceiling rafts and their illuminated edges pick out four
  // differently coloured workshops, readable from either end of the floor.
  s.block(-37,4.3,2.2,56,.1,31.6,'#48545a','trim')
  for(const {z,accent,name} of STUDIO_ROOMS){
    const m=s.at(-38,0,z)
    for(const x of [-17,17]){
      const blade=m.at(x,3.566,0,half)
      directory(blade,art,name,name,2.097,.521)
      for(const side of [-1,1])blade.block(side*.854,.466,0,.024,.422,.021,graphite,'trim')
    }
    for(const side of [-1,1]){
      m.block(0,4.096,side*1.551,33.97,.118,.178,graphite,'trim')
      m.block(0,4.031,side*1.551,33.97,.019,.132,accent,'light')
    }
    for(let i=0;i<6;i++){
      const raft=m.at((i-2.5)*5.5,4.203,0)
      raft.block(0,0,0,5.36,.078,2.816,'#ddd7ce','trim')
      for(const side of [-1,1]){
        raft.block(0,-.073,side*.883,3.655,.075,.258,'#748388','trim')
        raft.block(0,-.115,side*.883,3.574,.018,.193,'#fff7e9','light')
      }
      for(let j=0;j<5;j++){
        raft.block(0,-.079,(j-2)*.169,5.28,.091,.095,j%2?timber:'#bb8c65','trim')
      }
    }
    for(const x of [-59,-17]){
      const pendant=s.at(x,3.803,z)
      for(let n=0;n<16;n++){
        const arc=pendant.at(0,0,0,n*Math.PI/8)
        arc.block(0,0,1.443,.63,.148,.147,graphite,'trim')
        arc.block(0,-.079,1.443,.607,.019,.123,'#fff4d6','light')
        if(n%4===0)arc.block(0,.267,1.443,.024,.441,.024,graphite,'trim')
      }
    }
  }
  for(const z of [-7.94,-1.06,6.1,9.21,17.42]){
    s.block(-37,4.115,z,55.97,.248,.385,'#3b484c','trim')
    s.block(-37,3.987,z,55.97,.018,.097,'#f8dcb8','light')
  }
}

function frontWall(s:SetBuilder,art:Art){
  for(const [z,name] of [[-11.21,'Build room'],[2.31,'SUPPORT']] as const){
    const entry=s.at(-9.07,0,z,half)
    entry.block(0,3.862,0,3.908,.776,.166,'#dcd4c7','trim')
    entry.block(0,3.446,0,3.961,.094,.203,graphite,'trim')
    for(const side of [-1,1])entry.block(1.952*side,1.713,0,.079,3.426,.201,graphite,'trim')
    const left=entry.at(0,3.87,.097)
    left.block(0,0,0,2.486,.506,.041,graphite,'trim')
    left.label(0,0,.022,2.434,.46,art.signs['DEMO STUDIO'])
    const back=entry.at(0,3.87,-.097,Math.PI)
    back.block(0,0,0,2.486,.506,.041,graphite,'trim')
    if(name==='SUPPORT')back.label(0,0,.022,2.434,.46,art.signs.SUPPORT)
    else back.print(0,0,.022,1.87,.46,art.map['COPY ROOM'])
  }
  const clip=s.at(-5.176,1.491,.683,half)
  clip.block(0,0,0,.372,.491,.035,timber,'trim')
  clip.print(0,0,.019,.307,.409,art.map.sheet)
  clip.block(.057,-.056,.022,.114,.077,.009,'#ffde59','trim')
  clip.block(0,.206,.038,.176,.052,.035,graphite,'trim')
}

function studioBackdrops(s:SetBuilder,art:Art){
  const north=s.at(-37,0,-13.67)
  north.block(0,2.125,0,56,4.25,.14,'#29505a','trim')
  north.block(0,.063,.078,56,.126,.044,'#5b5144','trim')
  for(const [i,tint] of ['#66cabe','#fff5d8','#ffbb57','#e8583b'].entries()){
    north.plane(0,3.83-i*.178,.076,56,.178,tint,'trim')
  }
  for(const x of [-18,-4.4,6.8,14.14]){
    const wall=north.at(x,2.064,.105)
    if(x<0)whiteboard(wall,art)
    else noticeboard(wall,art,2.56)
  }
  clock(north.at(17.94,2.439,.136))
  const south=s.at(-37,0,18.07,Math.PI)
  south.block(0,2.125,0,56,4.25,.14,'#294954','trim')
  south.block(0,.083,.089,56,.166,.064,graphite,'trim')
  for(let i=-10;i<=10;i++){
    const bay=south.at(i*2.64,2.05,.088)
    bay.block(0,0,0,2.44,3.782,.064,i%2?'#315965':'#385c64','trim')
    for(const side of [-1,1])bay.block(side*1.262,0,.013,.04,3.991,.063,timber,'trim')
  }
  for(const x of [-20,0,22]){
    const wall=south.at(x,2.181,.18)
    for(let k=-21;k<=21;k++){
      wall.block(k*.193,0,0,.156,3.949,.089,k%2?timber:'#91614a','trim')
    }
    const w=x===0?5.36:3.693
    wall.block(0,.182,.084,w+.183,w/2+.183,.103,graphite,'trim')
    wall.label(0,.182,.139,w,w/2,art.signs.screen)
    for(const side of [-1,1]){
      const speaker=wall.at(side*(w*.5+.517),.284,.1)
      speaker.block(0,0,0,.37,1.024,.249,'#222e36','trim')
      for(const y of [-.226,.171]){
        const cone=speaker.at(0,y,.13,0,half)
        cone.can(0,0,0,.142,.036,'#111c22',1,12,'trim')
        cone.can(0,.026,0,.094,.018,'#354048',1,12,'trim')
      }
    }
  }
}

export function frontStudio(scene:Group,base:Art){
  const group=new Group()
  group.name='Demo studio'
  const art=studioSigns(base), s=new SetBuilder()
  group.add(studioCarpet(art))
  canopy(s,art)
  frontWall(s,art)
  studioBackdrops(s,art)
  const west=s.part()
  windows(west.at(-65.07,0,2.2,half),31.8,base,false,group)
  group.add(west.finish('Studio windows',art.materials))
  // Split the large furniture streams by room for frustum culling, but
  // share the lights and labels so a desk sticker never adds a draw.
  const areas=STUDIO_ROOMS.map(()=>s.part({shareDetails:true}))
  for(const b of FRONT_BOXES){
    const index=b.z< -8.01?0:b.z< -1.06?1:b.z<6.1?2:3
    if(b.label==='studioGlass'){
      partition(s.at(b.x,0,b.z),b.w,index,art)
    }else studioFixture(areas[index],b,art)
  }
  const desks=s.part({shareDetails:true})
  studioWorkstations(desks,art)
  scene.userData.demoDay=studioStations(group,s,art)
  group.add(desks.finish('Studio workstations',art.materials))
  group.add(s.finish('Studio shell',art.materials))
  areas.forEach((area,i)=>group.add(area.finish(STUDIO_ROOMS[i].name,art.materials)))
  scene.add(group)
  return group
}

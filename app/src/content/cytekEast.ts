import {Group,Mesh,MeshLambertMaterial,PlaneGeometry} from 'three'
import {SetBuilder,type UV} from './geometry'
import {CYTEK_BOXES,CYTEK_SEATS,EAST_DOORS} from './cytekLayout'
import {cytekFacade} from './cytekShell'
import {eastArt,eastFloor} from './cytekEastArt'
import {fadeShadows} from './lighting'
import {keyboard,monitor,mug,phone,pencils,stack,worktop,taskChair} from './furniture'
import type {Art} from './finishes'
import type {Box,Point} from '../game/types'

const pi=Math.PI,half=pi*.5
const ink='#20383d',pine='#235f56',ash='#959c99',linen='#ece8dd',paper='#fbf5dc'
const oak='#c99763',walnut='#8b583c',brass='#d3aa67',red='#9d5034',metal='#535e63'

// The archive and response teams share the long wall with the original
// office. The two openings align with the kitchen aisle and the print room.
function shell(m:SetBuilder,sign:SetBuilder,uv:Record<string,UV>){
  m.block(319,5.9,19,60,.2,50,'#d3d4d0','trim')
  for(let x=289;x<349;x+=2)m.block(x,5.785,19,.018,.03,50,'#acb3b1','trim')
  for(let z=-6;z<=44;z+=2)m.block(319,5.785,z,60,.03,.018,'#acb3b1','trim')
  for(let z=-4;z<44;z+=4)for(let x=291;x<349;x+=5){
    if(Math.hypot(x-324.83,z-14.45)<5)continue
    m.block(x,5.721,z,2.81,.105,.46,'#adb2ae','trim')
    m.block(x,5.663,z,2.68,.02,.357,'#fffaee','light')
  }
  for(const [start,end] of EAST_DOORS){
    const d=end-start,pass=m.at(289,0,(start+end)/2,half)
    pass.block(0,4.79,0,d,2.02,.2,linen,'trim')
    pass.block(0,3.73,0,d+.18,.12,.45,oak,'oak')
    for(const s of [-1,1]){
      pass.block(s*d/2,1.88,0,.117,3.76,.44,oak,'oak')
      pass.block(s*d/2,1.88,.226,.076,3.76,.012,brass)
    }
  }
  for(const box of CYTEK_BOXES){
    const {x,z,w,d,h,label}=box
    if(label!=='partition'&&label!=='eastWall'&&label!=='eastGlass')continue
    const a=m.at(x,0,z,w>d?0:half),span=Math.max(w,d)
    const glass=label==='eastGlass',dark=z>30||x===311.6
    const color=dark?ink:label==='partition'?'#dbd0ba':'#e4dbce'
    if(glass){
      a.plane(0,h*.5,0,span,h,'#a1c7ce','glass')
      for(const level of [.07,3.1,h-.07])a.block(0,level,0,span,.123,.145,ink,'trim')
      for(const level of [1.12,1.21])a.block(0,level,0,span,.03,.009,'#c6ded8','trim')
    }else{
      a.block(0,h*.5,0,span,h,Math.min(w,d),color,'trim')
      a.block(0,.092,0,span,.184,.234,metal,'trim')
      a.block(0,h-.17,0,span,.107,.212,oak,'oak')
    }
    const count=Math.ceil(span/(glass?2.1:2.75))
    for(let i=0;i<=count;i++){
      const edge=i===0||i===count
      a.block((i/count-.5)*span,h*.5,0,edge?.11:glass?.069:.014,h,edge?.21:glass?.127:.187,
        edge?oak:glass?ink:dark?'#39515a':'#b3a78e',edge?'oak':'trim')
    }
  }
  const review=new SetBuilder(),resolved=new SetBuilder()
  function picture(x:number,y:number,z:number,angle:number,w:number,art='mural'){
    const backing=m.at(x,y,z,angle)
    const h=w*472/1024
    backing.block(0,0,0,w+.141,h+.141,.076,walnut,'oak')
    backing.block(0,0,.041,w+.092,h+.092,.018,linen)
    if(art==='status'){
      review.at(x,y,z,angle).label(0,0,.054,w,h,uv.review)
      resolved.at(x,y,z,angle).label(0,0,.054,w,h,uv.resolved)
    }else sign.at(x,y,z,angle).label(0,0,.054,w,h,uv[art])
  }
  picture(288.853,2.44,9.2,-half,5.62)
  picture(288.853,2.29,39.81,-half,4.84)
  picture(289.153,2.42,5.1,half,6.84)
  picture(289.153,2.41,31.82,half,6.72,'status')
  picture(297.6,2.42,21.887,pi,5.34)
  picture(298,2.25,22.18,0,6.78,'status')
  picture(311.75,2.43,16.64,half,6.76)
  picture(301.62,2.41,42.24,pi,7.57,'status')
  picture(337.84,2.37,32.15,-half,5.79)
  // Conventional hanging directories and wall-mounted department plaques.
  function plaque(x:number,y:number,z:number,angle:number,id:number,width:number,suspended=false){
    const a=m.at(x,y,z,angle),h=width*.234
    a.block(0,0,0,width+.066,h+.066,.079,brass)
    sign.at(x,y,z,angle).label(0,0,.043,width,h,uv['sign'+id])
    if(suspended){
      for(const side of [-1,1])a.block(width*.412*side,(5.8-y)*.5,0,.022,5.8-y,.022,metal,'trim')
      a.block(0,0,-.041,width,h,.012,ink,'trim')
    }
  }
  plaque(288.82,4.24,18.455,-half,0,3.23)
  plaque(289.18,4.19,24.805,half,6,2.53)
  plaque(311.43,2.35,18.55,-half,0,4.31)
  plaque(307,3.44,-4.3,0,1,4.47,true)
  plaque(345.52,3.31,-2,-half,2,4.19,true)
  plaque(343,3.36,42.4,pi,3,4.45,true)
  plaque(314.16,2.36,39,half,4,4.18)
  plaque(292,3.5,28.91,pi,5,4.08,true)
  plaque(338.12,2.11,6.35,half,9,2.76)
  plaque(324.53,2.01,34.63,-half,8,2.08)
  plaque(310.82,3.74,-2,-half,10,3.92,true)
  plaque(307,3.69,13.89,0,11,3.38,true)
  plaque(301.09,3.33,15.25,0,7,2.54)
  sign.at(289.112,1.68,14.22,half).label(0,0,0,2.68,.77,uv.notice)
  for(const z of [3.6,6.78])m.block(324.08,.003,z,22.86,.006,.059,metal,'trim')
  // Baffles and pendant strips follow the desk rows, not the running line.
  for(const [x,z,y,w,d,angle] of [[297.4,18.55,4.47,11.9,4.11,0],[332.6,32.16,4.16,9.7,3.51,0],
    [343,9,4.29,11.37,4.3,half],[302.5,35.92,4.44,14.6,5.3,0]]){
    const a=m.at(x,y,z,angle)
    a.block(0,.18,0,w,.08,d,ink,'trim')
    for(let i=.07;i<d;i+=.197)a.block(0,.075,i-d/2,w,.16,.096,oak,'oak')
    for(const s of [-1,1]){
      a.block(0,-.031,d*s*.302,w*.87,.06,.097,'#ffedc4','light')
      for(const t of [-1,1])a.block(w*s*.424,(5.8-y)*.5,d*t*.402,.026,5.8-y,.026,metal)
    }
  }
  return {review,resolved}
}

// A mature indoor tree under a circular clerestory, with an oak seat
// around the planter. The clustered leaves are faceted for distant views.
function garden(a:SetBuilder){
  a.can(0,5.545,0,5.19,.36,oak,1,48,'oak')
  a.can(0,5.327,0,4.97,.14,ink,1,48,'trim')
  a.can(0,5.242,0,4.78,.06,'#eef8f3',1,48,'light')
  for(let i=0;i<12;i++)a.at(0,0,0,i*pi/6).block(0,5.19,2.43,.076,.105,4.86,'#839e9c','trim')
  a.can(0,5.16,0,.65,.129,oak,1,24)
  a.can(0,.214,0,1.96,.428,ink,1,32,'trim')
  a.can(0,.446,0,2.18,.121,oak,1,32,'oak')
  a.can(0,.63,0,1.68,.32,'#d8c9af',1,32,'trim')
  a.can(0,.789,0,1.54,.04,'#4f5030',1,32)
  for(let i=0;i<32;i++){
    const stem=a.at(0,0,0,i*pi/16)
    stem.block(0,.51,1.92,.013,.006,.502,'#a3734b','oak')
    stem.ball(0,.841,1.2,.61,.49+.19*Math.cos(i*1.7),.62,i%2?'#89a659':'#688243')
  }
  a.limb([0,.74,0],[-.142,2.1,0],.302,.193,'#77513b')
  a.limb([-.142,2.1,0],[.33,3.61,.22],.193,.066,'#815d42')
  for(let i=0;i<12;i++){
    const limb=a.at(0,0,0,i*2.399)
    const high=2.73+.33*(i%4),spread=2.33-(i%4)*.44
    limb.limb([0,1.56+.09*i,0],[.12,high-.32,spread*.69],.101,.051,'#865f40')
    for(const s of [-1,1]){
      limb.limb([.12,high-.36,spread*.69],[s*.34,high,spread],.055,.023,'#8f6745')
      for(let j=0;j<5;j++)limb.ball(s*(.34+.49*Math.cos(j*2.1)),high+.194*j,spread+.57*Math.sin(j*2.1),1.31,.96,1.11,
        ['#52753a','#749544','#82a14d','#8fae56','#a4b967'][j])
    }
  }
}

function palm(a:SetBuilder){
  a.can(0,.231,0,.195,.462,'#d4b794',1.28,12)
  a.can(0,.467,0,.232,.026,'#594c36',1,12)
  for(let i=0;i<13;i++){
    const s=a.at(0,0,0,2.396*i)
    const h=.895+i*.058,r=.53-.026*i
    s.rod([0,.45,0],[0,h,r*.41],.011,'#496432')
    const leaf=s.at(0,h-.106,r*.34)
    leaf.fold([0,0,0],[.122,.237,r*.42],[0,.318,r*.96],i%2?'#8eaa52':'#688345')
    leaf.fold([0,.318,r*.96],[-.122,.237,r*.42],[0,0,0],i%2?'#789045':'#567a3c')
  }
}

function archiveBox(a:SetBuilder,color:string){
  a.block(0,.121,0,.418,.241,.348,color)
  a.block(0,.248,0,.441,.034,.367,paper)
  a.block(0,.153,.178,.157,.081,.012,linen)
  a.block(0,.181,.186,.097,.019,.012,ink)
  for(let i=0;i<2;i++)a.block(0,.125+i*.015,.185,.106,.006,.006,ash)
}

function cart(a:SetBuilder,art:Art){
  for(const x of [-1.032,1.032])for(const z of [-.313,.313]){
    a.block(x,.456,z,.039,.734,.039,ash)
    a.at(x,.072,z,0,half).can(0,0,0,.072,.049,ink,1,12)
    a.block(x,.119,z,.119,.073,.065,metal)
  }
  for(const y of [.194,.825]){
    a.block(0,y,0,2.34,.066,.83,'#7c8787')
    a.block(0,y+.037,0,2.313,.014,.783,'#c4c7bf')
    for(const z of [-.377,.377])a.block(0,y-.049,z,2.29,.037,.018,red)
  }
  for(let i=0;i<4;i++)archiveBox(a.at((i-1.5)*.516,.238,0,i%2?pi:0),i%2?'#c9b390':'#b59a73')
  for(const sign of [-1,1])a.block(sign*1.034,.505,0,.025,.044,.601,ash)
  stack(a.at(.82,.87,.031,.213),art,.057)
  const tray=a.at(-.853,.87,.066)
  tray.block(0,.026,0,.41,.049,.34,pine)
  tray.at(0,.052,0,0,-half).print(0,0,0,.289,.294,art.map.sheet)
}

function highBench(a:SetBuilder,art:Art){
  for(const s of [-1,1]){
    a.block(1.71*s,.051,0,.113,.102,.79,metal)
    a.block(1.71*s,.413,0,.109,.739,.127,ash)
    a.block(1.71*s,.873,0,.085,.41,.112,metal)
    a.block(1.71*s,1.051,0,.119,.052,.788,metal)
  }
  a.block(0,1.107,0,3.87,.054,.936,ink)
  a.block(0,1.155,0,3.88,.042,.96,oak,'oak')
  for(let i=0;i<3;i++){
    const tray=a.at(1.522,1.176+i*.102,-.019)
    tray.block(0,.016,0,.518,.026,.363,i%2?pine:ink)
    tray.block(0,.039,.016,.418,.024,.303,paper)
    for(const x of [-.24,.24])tray.block(x,.057,0,.024,.093,.361,metal)
  }
  archiveBox(a.at(-1.56,1.176,.076), '#e3cc9e')
  stack(a.at(-1.105,1.176,.013,.195),art,.058)
  a.at(.86,1.176,.19,-.16,-half).print(0,.002,0,.22,.281,art.map.sheet)
}

function filingUnits(a:SetBuilder,l:SetBuilder,uv:Record<string,UV>,w:number,h:number,d:number){
  const rowCount=h>1.48?4:3,cols=Math.round(w/.722)
  a.block(0,.065,0,w-.13,.13,d-.082,ink)
  a.block(0,h/2+.024,0,w-.02,h-.12,d-.064,'#798483')
  a.block(0,h-.024,0,w,.048,d,oak,'oak')
  for(let j=0;j<cols;j++){
    for(let i=0;i<rowCount;i++){
      const size=(h-.167)/rowCount
      const x=w*((j+.5)/cols-.5),y=.113+(i+.5)*size
      a.block(x,y,d*.5-.026,w/cols-.018,size-.014,.052,i%2?'#c6c8bf':'#ced0c9')
      a.block(x,y+.013,d*.5+.011,.237,.056,.026,metal)
      a.plane(x,y+.021,d*.5+.026,.18,.018,ash,'body')
      l.label(x,y-.086,d*.5+.004,.176,.062,uv['drawer'+((i+2*j)%4)])
    }
  }
}

function archiveRow(a:SetBuilder,l:SetBuilder,uv:Record<string,UV>,i:number){
  a.block(0,.112,0,.92,.224,4.94,metal)
  a.block(0,1.08,0,.05,2.12,4.93,ink)
  for(const y of [.275,.74,1.205,1.67,2.134])a.block(0,y,0,.93,.052,4.94,ash)
  for(const sign of [-1,1]){
    const cap=a.at(0,0,sign*2.42,sign<0?pi:0)
    cap.block(0,1.093,0,.931,2.13,.094,'#ccc2ac')
    cap.block(0,1.75,.052,.721,.282,.022,ink)
    l.at(0,0,sign*2.42,sign<0?pi:0).label(0,1.75,.069,.683,.242,uv['index'+i%4])
    // The three-armed wheel moves the shelving along the floor tracks.
    const wheel=cap.at(0,.96,.082,0,half)
    wheel.can(0,.01,0,.097,.062,ink,1,12)
    for(let j=0;j<3;j++){
      const bar=wheel.at(0,0,0,j*pi*2/3)
      bar.block(0,.047,.167,.035,.046,.275,metal)
      bar.can(0,.101,.288,.038,.139,red)
    }
    const side=a.at(.211*sign,0,0,sign*half)
    for(let j=0;j<4;j++){
      for(let k=0;k<9;k++){
        const c=side.at((k-4)*.491,.303+j*.465,0)
        const tone=[oak,'#e3d6be','#adad9c','#82999b','#d3c0a2'][(j*3+k+i)%5]
        c.block(0,.137,0,.453,.274,.341,tone)
        c.block(0,.281,0,.463,.031,.356,paper)
        c.plane(0,.182,.174,.113,.036,ink,'body')
      }
    }
  }
}

function longTable(a:SetBuilder,art:Art,w:number,d:number,h:number){
  a.block(0,h-.039,0,w,.078,d,oak,'oak')
  for(const side of [-1,1]){
    a.block(side*(w*.5-.47),h*.5,0,.282,h-.083,d-.38,walnut,'oak')
    a.block(side*(w*.5-.47),.051,0,.412,.102,d-.264,ink)
    const edge=a.at(0,h,side*(d/2-.221),side<0?pi:0)
    edge.block(.291,.008,0,.86,.016,.386,pine)
    edge.at(.219,.017,0,.061,-half).print(0,.001,0,.258,.304,art.map.sheet)
    edge.rod([.534,.022,.123],[.576,.022,-.089],.013,brass)
    stack(edge.at(-1.02,0,0,.124),art,.063)
    mug(edge.at(1.175,0,.016,-.212),paper)
  }
}

function eastWorkstation(a:SetBuilder,b:Box,art:Art,off=0){
  const w=Math.max(b.w,b.d)
  worktop(a,w,.88,b.h,off>0?1:-1,1)
  const top=a.at(off,b.h,0),index=Math.floor(b.x+b.z)
  // Face the keyboards toward seated employees. The aisle-facing end
  // doubles as a place to pass invoices across the counter.
  const screens=off?[-.327,.327]:[-.417]
  for(const x of screens)monitor(top.at(x,0,-.147,-x*.37),art,(index+(x>0?1:0))%4)
  keyboard(top.at(-.048,0,.209),art)
  mug(top.at(-.536,0,.221,.132),index%2?paper:pine)
  if(off){
    const far=a.at(-off,b.h,0)
    archiveBox(far.at(.055,0,-.084), '#d1b48f')
    stack(far.at(-.296,0,.025,.19),art)
    pencils(far.at(.398,0,.213))
    top.block(0,.174,-.401,1.36,.333,.056,'#6f978d','fabric')
  }else{
    phone(top.at(1.033,0,-.071,.26))
    stack(top.at(-.978,0,.073,-.12),art,.064)
    pencils(top.at(1.14,0,.235))
  }
}

// Unoccupied work bays have paired flat panels, docked keyboards, power
// channels and short acoustic dividers. These stay in a single room batch.
function officePod(a:SetBuilder,b:Box,art:Art){
  const {w}=b
  a.block(0,.735,0,w,.065,1.68,'#d4a479','oak')
  a.block(0,.93,0,w-.095,.784,.106,b.z>31?'#42616e':'#647a68','fabric')
  for(const end of [-1,1]){
    a.block(end*(w*.5-.09),.356,0,.095,.712,1.593,metal)
    const side=a.at(0,.767,0,end>0?0:pi)
    for(const s of [-1,1]){
      const place=side.at(w*.25*s,0,0)
      place.block(0,.159,.154,.063,.318,.096,metal)
      for(const k of [-1,1]){
        const screen=place.at(.307*k,.349,.239,-.175*k)
        screen.block(0,0,0,.579,.341,.046,ink)
        screen.print(0,0,.024,.554,.314,art.map['screen'+(s+k+Math.floor(b.x))%4])
      }
      place.block(0,.017,.57,.447,.032,.158,ink)
      place.at(0,.034,.57,0,-half).print(0,0,0,.435,.151,art.map.keyboard)
      place.ball(.322,.025,.567,.065,.053,.114,ash)
      // Tucked-in chairs leave the full aisle open.
      place.block(0,-.31,.56,.502,.108,.44,metal)
      place.at(0,-.03,.814,0,.076).block(0,0,0,.518,.56,.074,'#3c514e')
      for(const x of [-.218,.218])place.block(x,-.558,.587,.039,.419,.327,ink)
    }
  }
}

function lounge(a:SetBuilder){
  a.block(0,.143,0,2.54,.19,.78,walnut,'oak')
  a.bevel(0,.313,0,2.71,.265,.889,.086,'#748a76','fabric')
  for(const s of [-1,1]){
    a.at(s*.618,.614,-.269,0,-.155).bevel(0,0,0,1.225,.555,.266,.062,'#8b9a7a','fabric')
    a.bevel(s*1.293,.425,0,.123,.325,.854,.058,'#6d8667','fabric')
    a.block(s*.613,.452,.096,1.208,.052,.672,'#9fa581','fabric')
  }
}

function bookcase(a:SetBuilder,h:number,w:number,art:Art){
  a.block(0,.094,0,w-.12,.17,.73,ink)
  a.block(0,h*.54,0,w-.062,h-.154,.806,oak,'oak')
  a.block(0,h-.022,0,w,.044,.87,linen)
  const count=Math.round(w/.66)
  for(let i=0;i<count;i++){
    const x=((i+.5)/count-.5)*w
    a.block(x,h*.54,.407,w/count-.018,h-.207,.026,'#b2794e','oak')
    a.block(x,h*.7,.437,.162,.02,.028,metal)
  }
  stack(a.at(-w*.31,h,.06,.17),art,.089)
  archiveBox(a.at(w*.298,h,-.074,-.08),'#c7b899')
}

function noticeBoard(a:SetBuilder,art:Art){
  a.block(0,1.81,0,5.44,2.13,.186,ink)
  a.block(0,1.81,.093,5.32,2,.033,'#cc9e76','oak')
  for(let i=0;i<8;i++)for(const s of [-1,1]){
    const clip=a.at((i-3.5)*.62,1.81+s*.452,.114,0,0,.156*Math.sin(2.1*i+s))
    if(i===1&&s<0)continue
    clip.print(0,0,0,.462,.606,art.map[i%3?'sheet':'calendar'])
    clip.block(0,.276,.008,.042,.042,.015,i%2?pine:red)
  }
}

export function addEastWing(room:Group,art:Art,city:Record<string,UV>,display:ReturnType<typeof eastArt>['material'],
  furniture:Group[]){
  const {uv,material}=eastArt(),m=new SetBuilder(),labels=new SetBuilder(),views=new SetBuilder()
  const finish={...art.materials,signage:material}
  const overlay=new MeshLambertMaterial({map:eastFloor()})
  fadeShadows(overlay)
  const floor=new Mesh(new PlaneGeometry(60,50).rotateX(-half),overlay)
  floor.position.set(319,0,19)
  floor.receiveShadow=true
  room.add(floor)
  cytekFacade(m,views,city,true)
  const status=shell(m,labels,uv)
  const areas=Array.from({length:6},()=>m.part({shareDetails:true}))
  const zone=(x:number,z:number)=>areas[(x<311.5?0:x<338?1:2)+(z<22?0:3)]
  for(const b of CYTEK_BOXES){
    const {x,z,w,d,h,label}=b
    if(x<=289)continue
    const section=zone(x,z)
    const a=section.at(x,0,z),l=labels.at(x,0,z)
    const yaw=w>d?0:half
    switch(label){
      case 'eastCart':cart(a.at(0,0,0,yaw),art);break
      case 'sortingBench':highBench(a.at(0,0,0,yaw),art);break
      case 'accounts':
        eastWorkstation(a.at(0,0,0,yaw),b,art,z===12.3||z===32.7?-1.64:1.64)
        break
      case 'finance':case 'security':case 'response':case 'purchasing':
        eastWorkstation(a.at(0,0,0,label==='security'?-half:yaw),b,art)
        break
      case 'register':
        bookcase(a,h,w,art)
        a.block(0,.943,.06,.692,.028,.448,red)
        for(const s of [-1,1])a.at(s*.156,.959,.06,0,-half).print(0,0,0,.297,.383,art.map.sheet)
        a.rod([-.06,.963,.133],[.157,.963,.176],.018,ink)
        break
      case 'filing':
        for(const s of [-1,1]){
          const angle=s*half
          filingUnits(a.at(.65*s,0,0,angle),l.at(.65*s,0,0,angle),uv,d,h,1.3)
        }
        break
      case 'fileBank':case 'wallCabinet':filingUnits(a,l,uv,w,h,d);break
      case 'stacks':archiveRow(a,l,uv,Math.round((x-313.88)/5.1));break
      case 'original':{
        const unit=a.at(0,0,0,-half)
        filingUnits(unit,l.at(0,0,0,-half),uv,d,h,w)
        unit.block(0,.957,.506,.582,.042,.181,ink)
        unit.block(0,.986,.486,.411,.019,.249,paper)
        break
      }
      case 'recordsTable':case 'projectTable':case 'sampleTable':
        longTable(a,art,w,d,h)
        if(label==='sampleTable'){
          archiveBox(a.at(-2.18,h,-.189),'#97795e')
          archiveBox(a.at(-2.18,h,.199),'#c4a683')
        }
        break
      case 'store':bookcase(a.at(0,0,0,-half),h,d,art);break
      case 'officePod':officePod(a,b,art);break
      case 'conservatory':garden(a);break
      case 'noticeBoard':noticeBoard(a.at(0,0,0,half),art);break
      case 'eastPalm':palm(a);break
      case 'eastCouch':lounge(a.at(0,0,0,z===12.03?0:pi));break
      case 'eastSeat':{
        const chair=a.at(0,0,0,z<32?0:pi)
        chair.block(0,.483,0,.574,.135,.552,'#596e6b','fabric')
        chair.at(0,.746,-.262,0,-.116).block(0,0,0,.567,.596,.095,'#718b88','fabric')
        for(const dx of [-.24,.24])for(const dz of [-.24,.24])chair.block(dx,.212,dz,.044,.424,.044,metal)
        break
      }
      case 'magazines':
        a.block(0,h-.037,0,w,.074,d,walnut,'oak')
        for(const s of [-1,1])a.block(s*.52,.183,0,.099,.371,.712,ink)
        stack(a.at(.23,h,.147,-.145),art,.057)
        mug(a.at(-.43,h,-.205),paper)
        break
    }
  }
  for(const {x,y,z,id,facing} of CYTEK_SEATS){
    if(x>289)taskChair(zone(x,z).at(x,y,z,facing),id)
  }
  room.add(m.finish('East wing · architecture',art.materials),
    labels.finish('East wing · room signs',finish),views.finish('East wing · windows',{...art.materials,signage:display}))
  const review=status.review.finish('Invoice review',finish),resolved=status.resolved.finish('Containment',finish)
  room.add(review,resolved)
  for(const [i,area] of areas.entries())furniture.push(area.finish('East wing · furniture '+i,art.materials))
  // These are the same two invoice copies throughout the errand. Move them
  // between the source desks, the comparison and the handoff for CCTV too.
  const copies=[0,1].map(i=>{
    labels.at(0,0,0,0,-half).label(0,0,0,.227,.304,uv['invoice'+i])
    const document=labels.finish(i?'Original invoice':'Flagged invoice',finish)
    room.add(document)
    return document
  })
  const flagged:Point=[308.72,.765,18.12],original:Point=[344.55,1,-2]
  return (task:number)=>{
    resolved.visible=task===35||task>=26&&task<=29
    review.visible=!resolved.visible
    for(const [i,copy] of copies.entries()){
      copy.visible=(i===0?(task===25||task===30):(task===25||task>=30&&task<=32))||task===33||task===34
      copy.rotation.y=task===33?pi:task===34?half:-half
      if(task===33)copy.position.set(342.88+i*.301,.765,40.68)
      else if(task===34)copy.position.set(316.34,.765,39.122-i*.301)
      else copy.position.set(...(i?original:flagged))
    }
  }
}

import type { Box } from '../game/types'
import { SetBuilder } from './geometry'
import type { Art } from './finishes'
import { BOXES, DAIS, partitionHeight, STAFF, WING_START } from './layout'

const half = Math.PI / 2
const plastic = '#37373d', iron = '#55565c', metal = '#a7a8a9'
const paper = '#faf8ed', wood = '#eac08f', walnut = '#ab7754', oak = '#cba073'
const sea = '#527a76'

export function mug(s: SetBuilder, colour: string) {
  s.contact(0,0,0,.19,.155)
  s.can(0,.053,0,.042,.096,colour,1.095,16)
  s.can(0,.004,0,.036,.008,'#b9a994',1.16,14)
  s.can(0,.099,0,.046,.005,'#f7f1de',1,16)
  s.can(0,.101,0,.041,.003,'#64381c',1,16)
  s.wire([[.04,.078,0],[.061,.084,0],[.073,.074,0],[.068,.047,0],[.04,.026,0]],.007,colour,9,5)
}

export function stack(s: SetBuilder, art: Art, h = .064) {
  s.contact(0,0,0,.48,.49)
  for (let i=0; i<5; i++) {
    const m = s.at(0,h * (i+.5) / 5,0,(i%3-1)*.073)
    m.block(0,0,0,.216,h / 5,.279,i%2===0 ? paper : '#e0dcd2')
  }
  s.at(0,h+.0007,0,0,-half).print(0,0,0,.216,.279,art.map.sheet)
}

export function monitor(s: SetBuilder, art: Art, id: number) {
  if (id===0 || id===3 || id===4 || id===12) {
    const sign = id%2 ? -1 : 1
    const x = sign*.205
    s.contact(x,0,-.127,.229,.178)
    s.can(x,.01,-.127,.065,.022,plastic,.884,12)
    s.can(x,.20,-.127,.022,.392,iron)
    s.can(x,.392,-.127,.024,.031,plastic)
    s.can(x,.228,-.127,.036,.073,plastic)
    s.rod([x,.228,-.127],[x*.556,.208,-.177],.047,iron)
    s.can(x*.556,.208,-.177,.037,.071,plastic)
    s.rod([x*.556,.208,-.177],[0,.308,-.078],.046,iron)
    s.block(0,.313,-.085,.097,.095,.031,plastic)
    s.wire([[.055,.222,-.051],[sign*.099,.163,-.145],[x,.19,-.156],[x,.02,-.156],[x,.006,-.143]],.004,plastic)
  } else {
    s.contact(0,0,0,.57,.32)
    s.bevel(0,.011,0,.313,.021,.198,.009,plastic)
    s.block(0,.021,-.011,.294,.008,.169,'#44464d')
    s.block(0,.157,-.067,.079,.296,.041,iron)
    s.block(0,.148,-.09,.065,.25,.009,plastic)
    s.wire([[.031,.218,-.067],[.058,.122,-.081],[.05,.035,-.088],[.085,.007,-.143],[.127,.005,-.147]],.004,plastic)
    s.can(.127,.002,-.147,.026,.005,iron)
  }
  s.bevel(0,.312,.001,.622,.361,.044,.009,plastic)
  s.print(0,.317,.024,.591,.328,art.map['screen'+id%4])
  s.bevel(0,.31,-.041,.32,.17,.047,.017,'#2d2e35')
  s.block(0,.302,-.066,.062,.028,.006,'#989899')
  for(let j=0; j<5; j++) s.block(0,.354+j*.008,-.066,.186,.004,.004,'#1c1c21')
  s.block(.215,.174,-.023,.084,.021,.003,'#b0ac9f')
  s.block(.213,.176,-.025,.064,.009,.002,'#454549')
  s.block(.283,.144,.024,.014,.004,.004,'#c8f4a5','light')
  if (id%2===0) {
    const note = s.at(-.208,.14,.032,0,-.175,-.076)
    note.block(0,0,0,.076,.072,.003,'#ffe795')
    for(let i=0; i<3; i++) note.block(-.003,.018-i*.011,.002,.045-i*.008,.002,.001,'#8b754e')
  }
}

export function keyboard(s: SetBuilder, art: Art) {
  s.contact(0,0,0,.75,.30)
  s.bevel(0,.01,0,.427,.02,.152,.007,plastic)
  s.at(0,.021,0,0,-half).print(0,0,0,.42,.146,art.map.keyboard)
  s.orb(.31,.017,0,.073,.051,.113,'#46474e')
  s.orb(.31,.042,-.023,.01,.009,.025,plastic)
}

export function phone(s: SetBuilder) {
  s.contact(0,0,0,.49,.36)
  s.bevel(0,.028,0,.225,.056,.20,.009,iron)
  const top = s.at(0,.067,0,0,.26)
  top.block(0,0,0,.225,.043,.176,plastic)
  top.block(.033,.022,-.045,.126,.008,.059,'#92aba9')
  for (let i=0; i<3; i++) for(let j=0; j<4; j++) {
    top.block(-.01+i*.041,.027,j*.019,.033,.012,.013,'#8b8c90')
  }
  top.wire([[-.068,.054,-.096],[-.068,.067,-.067],[-.068,.073,.021],[-.068,.06,.094]],.022,'#2e2f36',8,7)
  for(const z of [-.093,.093]) {
    top.bevel(-.068,.047,z,.063,.059,.064,.018,'#2c2d33')
    top.block(-.068,.034,z,.064,.009,.065,'#212027')
  }
  s.wire([[-.072,.065,.107],[-.119,.018,.14],[-.145,.012,.138],[-.16,.01,.108]],.004,plastic,5)
  for (let i=0;i<14;i++) s.at(-.16,.011,.099-i*.011,0,half).can(0,0,0,.009,.008,plastic,1,5)
  s.wire([[-.16,.011,-.043],[-.153,.011,-.069],[-.103,.018,-.068]],.004,plastic,4)
}

export function pencils(s: SetBuilder) {
  s.can(0,.056,0,.043,.112,iron)
  for (let i=0; i<5; i++) {
    const x = (i-2)*.011
    s.rod([x,.086,.004],[2*x,.192-.013*(i%3),.012*(i%3-1)],.009,i%2 ? '#ebad35' : '#20344a')
  }
}

// A suspended modesty panel with an open leg well, a drawer pedestal and a
// cable trough. The hardware is recessed so the top has a clean vault edge.
function pedestal(s: SetBuilder, height: number, depth: number, veneer: string, edge: string) {
  s.block(0,.031,0,.421,.062,depth-.094,'#56514f')
  s.block(0,.074,0,.475,.024,depth-.05,edge,'oak')
  s.block(0,height/2+.038,-.021,.479,height-.076,depth-.049,veneer,'oak')
  s.block(0,height/2+.037,depth/2-.031,.435,height-.08,.021,'#665446')
  for (const x of [-.23,.23]) {
    s.block(x,height/2+.037,depth/2-.019,.019,height-.077,.023,edge,'oak')
    s.block(x*1.045,height/2+.036,-.03,.007,height-.15,depth-.13,edge,'oak')
    s.block(x*1.066,height/2+.036,-.03,.008,height-.165,depth-.15,veneer,'oak')
  }
  let y=.086
  for(const fraction of [.475,.26,.265]) {
    const h = (height-.092)*fraction
    const m = s.at(0,y+h*.5,depth/2-.009)
    m.bevel(0,0,0,.432,h-.007,.031,.004,veneer,'oak')
    m.block(0,h*.5-.009,.016,.417,.004,.003,'#e9cfaa')
    for (const x of [-.076,.076]) m.block(x,h/2-.044,.026,.012,.019,.029,iron)
    m.block(0,h/2-.044,.043,.171,.018,.011,'#a8a4a0')
    m.block(0,h/2-.05,.05,.163,.005,.003,'#736f6b')
    if (fraction===.475) {
      m.block(0,-.008,.019,.108,.052,.012,iron)
      m.block(0,-.008,.026,.097,.041,.003,paper)
      m.block(-.009,-.005,.029,.059,.004,.003,'#716962')
    }
    y+=h
  }
}

export function worktop(s: SetBuilder, width: number, depth: number, height: number, side: number, finish=0) {
  const frame = ['#6e7275','#7c7571','#53575c'][finish%3]
  const top = ['#edc799','#e3bc8c','#efd0a3'][finish%3]
  const veneer = ['#ce9f72','#b8855f','#d2ab84'][finish%3]
  const edge = ['#986b4d','#7f5b44','#aa7f5a'][finish%3]
  const steel = finish%3!==1
  const h = height-.054
  s.bevel(0,height-.022,0,width,.044,depth,.011,top,'oak')
  s.block(0,height-.046,0,width-.019,.009,depth-.019,edge,'oak')
  s.block(0,height-.055,0,width-.091,.015,depth-.094,frame)
  const xb=(width*.5-.31)*-side
  const end=(width*.5-.117)*side
  pedestal(s.at(xb,0,0),h,depth-.126,veneer,edge)
  const apron = s.at(.202*side,h-.187,-depth*.363)
  const span = width-.669
  apron.block(0,.134,0,span,.09,.125,frame)
  apron.block(0,-.02,0,span,.285,.024,steel ? '#99918a' : veneer,steel ? 'body' : 'oak')
  apron.block(0,-.16,0,span,.017,.029,frame)
  if (steel) {
    for(const y of [-.054,-.087]) for (let j=0; j<6; j++) {
      apron.block((j-2.5)*.19,y,-.013,.146,.009,.005,'#79736b')
    }
    const leg = s.at(end,0,-depth*.184)
    leg.bevel(0,.039,depth*.184,.101,.054,depth-.108,.012,frame)
    for (const z of [-.206*depth,.569*depth]) leg.can(0,.014,z,.042,.028,plastic,1,8)
    leg.block(0,h-.045,depth*.148,.117,.088,depth-.149,frame)
    leg.bevel(0,h/2,0,.076,h-.068,.163,.014,frame)
    leg.block(.04*side,h/2,0,.009,h-.148,.084,'#a5a39e')
    leg.block(.044*side,h-.126,0,.009,.034,.061,'#454348')
    leg.rod([0,.39,.036],[0,h-.075,.228],.061,frame)
  } else {
    s.block(end,.042,0,.084,.084,depth-.177,frame)
    s.block(end,(h+.066)*.5,0,.063,h-.066,depth-.112,veneer,'oak')
    s.block(end+.035*side,h*.53,0,.008,h-.143,depth-.19,edge,'oak')
    s.block(end+.039*side,h*.53,0,.009,h-.163,depth-.205,veneer,'oak')
  }
}

// The same three stripes identify clear, straight vaults across the building.
// Keep every mark flush with the existing worktop and its collision surface.
export function vaultMat(top:SetBuilder,depth:number){
  const face=top.at(0,.005,0,0,-half)
  face.plane(0,0,0,.85,depth,'#174559','body')
  // Folded paper badge, shared by the low, clear hand plants on each shift.
  const h=Math.min(depth,.9)*.31
  face.fold([-.304,.02,.002],[.24,h,.002],[-.103,-.046,.002],'#fff2c2')
  // The wing and tail meet on the crease, a quarter of the way to the tip.
  face.fold([-.103,-.046,.002],[.24,h,.002],[-.051,-.066,.002],'#7eb8b1')
  face.fold([-.103,-.046,.002],[-.051,-.066,.002],[-.101,-.164,.002],'#7eb8b1')
  face.fold([-.101,-.164,.002],[-.051,-.066,.002],[-.051+.207*.25,-.066-(h-.066)*.25,.002],'#407b83')
  face.fold([-.051,-.066,.002],[.24,h,.002],[.156,-h,.002],'#f5cf8a')
  for(const sign of [-1,1]){
    const edge=top.at(0,-.025,sign*(depth*.5+.005),sign<0?Math.PI:0)
    edge.plane(0,0,0,.85,.06,'#174559','body')
    for(const [i,tint] of ['#f06444','#ffba56','#faf0bb'].entries()){
      face.plane(sign*(.5625-.055*i),0,0,.055,depth,tint,'body')
      for(const side of [-1,1])edge.plane(side*(.5625-.055*i),0,0,.055,.06,tint,'body')
    }
  }
}

function centralDesk(s: SetBuilder, b: Box, art: Art) {
  const side = Math.sign(b.x) || -1
  worktop(s.at(0,0,0,b.z>7 && b.label!=='shared' ? 0 : Math.PI),b.w,b.d,b.h,side,b.z>7 ? 0 : b.z>0 ? 1 : 2)
  const top = s.at(-b.x,b.h,0)
  if(b.label==='desk')vaultMat(top,b.d)
  if (b.label==='shared') {
    const x = -.65
    top.block(.702,.008,.126,.085,.016,.078,'#ffe790')
    monitor(top.at(x,0,.20,Math.PI),art,1)
    keyboard(top.at(x,0,-.16,Math.PI),art)
    mug(top.at(.30,0,-.125),'#4f708d')
    stack(top.at(.84,0,.035),art,.094)
    phone(top.at(-.05,0,.20))
    const id=top.at(.131,0,-.361,Math.PI)
    id.block(0,.013,0,.372,.026,.095,'#785639','oak')
    id.block(0,.081,0,.335,.116,.019,'#b69865')
    id.print(0,.081,.011,.317,.107,art.map.mail)
  } else if (b.z>7) {
    monitor(top.at(1.477,0,-.163,-.61),art,2)
    keyboard(top.at(1.297,0,.177,-.385),art)
    mug(top.at(1.618,0,.113,-.93),'#e1d0b6')
    top.block(-.812,.008,.066,.085,.016,.078,'#ffe790')
    stack(top.at(-.822,0,-.214,.127),art,.046)
    top.at(-.83,0,.260,-.084).block(0,.009,0,.191,.018,.132,'#cca169')
    top.block(-.814,.02,.258,.172,.007,.113,paper)
  } else if (b.z>0) {
    // A sorter and out-tray keep the second desktop low for either vault direction.
    const tray = top.at(-1.137,0,-.168,-.163)
    for (const y of [.019,.105]) {
      tray.block(0,y,0,.276,.012,.315,iron)
      for (const x of [-.133,.133]) tray.block(x,y+.037,0,.009,.074,.315,plastic)
      tray.block(0,y+.037,-.154,.264,.074,.009,plastic)
      stack(tray.at(0,y+.006,.02),art,y<.02 ? .051 : .036)
    }
    phone(top.at(-1.193,0,.242,-.407))
    top.at(.811,0,.14,-.24).block(0,.006,0,.217,.012,.263,paper)
  } else {
    stack(top.at(1.171,0,.104,.182),art,.095)
    stack(top.at(1.128,0,-.24,-.149),art,.034)
    top.block(.941,.008,-.088,.085,.016,.078,'#f3b380')
    pencils(top.at(1.258,0,.356))
  }
}

function leaf(s: SetBuilder, length: number, width: number, tint: string) {
  const taper=[.06,.91,1,.57,.009]
  s.shell(6,taper.length,(a,j)=>{
    const t=j/4
    const widthAt=taper[j]*width
    return [Math.sin(a)*widthAt,length*t,widthAt*(.125*Math.cos(a)-.32*Math.abs(Math.sin(a)))+.24*length*t*t]
  },tint,'body',(_,j)=>.76+.081*j)
}

export function potted(s: SetBuilder, small = false, vine = false) {
  const h = small ? .132 : .405
  const r = small ? .076 : .213
  s.contact(0,0,0,r*3.6,r*3.6)
  s.can(0,h*.5,0,r*.74,h,small ? '#ede4cb' : '#bc795a',1.34,16)
  s.can(0,h*.951,0,r*1.05,h*.135,small ? '#e9ded3' : '#a95b3f',1,16)
  s.can(0,h*1.026,0,r*.915,.009,'#503f32',1,14)
  const palette = ['#718139','#94a448','#728732','#576b2c','#738b45']
  for (let i=0; i<(small ? 13 : 23); i++) {
    const root = s.at(0,h,0,i*2.4)
    const reach = r * (.67 + (i*5%7) / 6)
    const rise = h * (small ? .27+i*.052 : .66+i*.083)
    root.rod([0,0,0],[0,rise,reach*.69],r*.053,'#52632e')
    const tip = root.at(0,rise,reach*.66,.13*(i%4-1),2.19-(i%5)*.31,.31*(i%3-1))
    leaf(tip,r*(1.24+(i%3)*.13),r*.49,palette[i%5])
  }
  if (!vine) return
  // A pothos on the aisle end of the receptionist's desk.
  for (let j=0; j<4; j++) {
    const x=.064*(j-1.33),z=-.195-.016*(j%3)
    const len=[.331,.56,.478,.254][j]
    s.wire([[0,.117,0],[x*.65,.164,-.123],[x,.086,-.184],[x,.01,z],[x,-len*.59,z],[x+.013,-len,z]],.003,'#5a6b36',10)
    leaf(s.at(x,.125,-.129,Math.PI,2.04),.1,.045,palette[j])
    const count=Math.round(len/.067)
    for (let i=0;i<count;i++) {
      const m=s.at(x,.021-len*i/count,z,Math.PI+.56*Math.sin(3*i+2*j),2.68+.23*Math.cos(i),(i%2 ? 1 : -1)*.48)
      leaf(m,.118+.021*Math.sin(i+j),.049+.009*Math.sin(j*i),palette[(i+j)%5])
    }
  }
}
export function plant(s: SetBuilder) { potted(s,true) }

function round(x: number) { return Math.sign(x)*Math.pow(Math.abs(x),.48) }

export function officeChair(s: SetBuilder, colour: string, office: boolean) {
  s.contact(0,0,0,.88,.88)
  for (let i=0; i<5; i++) {
    const m = s.at(0,0,0,2*Math.PI*i/5)
    m.rod([0,.153,0],[.293,.083,0],.041,iron)
    m.block(.295,.083,0,.054,.037,.045,plastic)
    const wheel = m.at(.306,.037,0,.261,half)
    wheel.can(0,0,0,.039,.059,plastic,1,9)
    wheel.can(0,0,0,.018,.062,iron,1,7)
  }
  s.can(0,.195,0,.053,.172,plastic,1,12)
  s.can(0,.252,0,.041,.119,iron)
  s.can(0,.351,0,.025,.14,'#cbccc9')
  s.can(0,.4,0,.12,.036,plastic,1.6)
  // Contoured seat and a curved lumbar shell, with a slightly raised seam
  // around the back. All surfaces meet at the rim of each upholstered part.
  const seat = [[.409,.07],[.412,.7],[.43,.972],[.465,1],[.493,.971],[.508,.828],[.51,.002]]
  s.shell(16,seat.length,(angle,row)=>{
    const [y,size]=seat[row]
    const x=round(Math.sin(angle))*size,z=round(Math.cos(angle))*size
    return [x*.26, y+.017*x*x-.015*Math.max(0,z)**2,z*.238]
  },colour,'body',(_,row)=>row<2 ? .43 : row===2 ? .7 : 1)
  s.rod([0,.4,-.17],[0,.50,-.282],.059,plastic)
  s.rod([0,.487,-.27],[0,.72,-.283],.051,plastic)
  const back = [
    [.542,.003,.002],[.55,.174,.027],[.591,.218,.049],[.663,.227,.05],
    [.803,.216,.041],[.966,.239,.043],[1.047,.231,.041],[1.091,.201,.037],
    [1.115,.16,.031],[1.124,.051,.012],[1.125,.002,.001],
  ]
  const recline = s.at(0,0,0)
  recline.shell(20,back.length,(angle,row)=>{
    const [y,w,d]=back[row]
    const x=round(Math.sin(angle)), z=round(Math.cos(angle))
    const lumbar=.042*Math.exp(-((y-.667)**2)/.016)
    return [x*w,office ? y : y*.956, -.278 + lumbar - (y-.619)*.10 + z*d + x*x*w*.225]
  },colour,'body',(angle,row)=>Math.cos(angle)<-.4 ? .75 : row<3 ? .81 : 1)
  for (const side of [-1,1]) {
    s.wire([[0,.472,-.277],[side*.052,.609,-.288],[side*.125,.708,-.276],[side*.149,.838,-.294]],.018,plastic,5,5)
    s.rod([side*.121,.757,-.309],[side*.147,.843,-.298],.041,plastic)
  }
  for (const x of [-.285,.285]) {
    s.wire([[x*.44,.416,-.043],[x*.9,.422,-.06],[x,.476,-.065],[x,.643,-.078]],.021,iron,5,5)
    s.rod([x,.549,-.069],[x,.646,-.075],.042,plastic)
    s.bevel(x,.652,-.031,.064,.039,.277,.019,plastic)
    s.block(x,.637,-.029,.042,.021,.206,iron)
  }
  s.rod([.15,.42,.01],[.275,.385,.072],.014,iron)
  s.orb(.273,.389,.071,.092,.024,.055,plastic)
}
export function taskChair(s: SetBuilder, id=0) {
  officeChair(s,['#747f73','#596963','#535862','#64706b','#526877'][id%5],true)
}

function partition(m: SetBuilder, id: number, art: Art) {
  const h = partitionHeight(id)
  const felt = ['#458f90','#477c87','#476b79','#4f7b85','#4a7883'][id%5]
  const rail = '#314951'
  m.block(0,h/2,0,1.847,h-.043,.059,felt,'fabric')
  m.block(0,h-.021,0,1.89,.026,.067,rail)
  m.block(0,h-.004,.002,1.89,.008,.068,'#cfcbc3')
  m.block(0,.05,0,1.876,.10,.069,'#69635e')
  m.block(0,.091,0,1.876,.012,.071,rail)
  for(const side of [-1,1]) {
    m.block(.926*side,h/2,0,.037,h-.004,.069,rail)
    m.block(.921*side,h/2,.035,.006,h-.039,.004,'#b9b4ad')
  }
  const pinned = m.at(-.32,h-.199,.031,0,0,(id%2 ? 1 : -1)*.052)
  // Two woven bands and a row of coloured tabs along the top rail.
  for(const side of [-1,1]){
    const face=m.at(0,0,.031*side,side<0?Math.PI:0)
    face.plane(0,h-.061,0,1.812,.043,'#234454','body')
    face.plane(0,h-.091,0,1.812,.012,'#8ab8ad','body')
    for(const [i,color] of ['#f26945','#f8b858','#fff0c3'].entries())
      face.at(.675+i*.075,h-.06,.003,0,0,.39).plane(0,0,0,.052,.061,color,'body')
  }
  if(id===0){
    const photo=m.at(-.104,h-.215,.036,0,0,-.114)
    photo.plane(0,0,0,.275,.191,paper,'body')
    photo.print(0,.012,.002,.253,.146,art.map.postcard)
    photo.plane(0,.092,.003,.094,.032,'#d4c1a1','body')
    const card=m.at(-.397,h-.204,.036,0,0,.09)
    card.plane(0,0,0,.197,.156,'#f0a272','body')
    for(let i=0;i<4;i++)card.plane(-i*.009,.039-i*.02,.002,.149-i*.018,.006,'#8c5646','body')
  }
  if(id===1 || id===4 || id===11) {
    pinned.block(0,0,0,.262,.174,.005,paper)
    pinned.print(0,0,.004,.246,.149,art.map.postcard)
  } else if(id===2 || id===5 || id===12) {
    pinned.print(0,0,.004,.193,.253,art.map.sheet)
  } else if(id!==0) {
    pinned.print(0,0,.004,.298,.173,art.map.calendar)
  }
  if(id!==0) pinned.ball(.012,.074,.008,.016,.016,.014,'#b24c38')
  const sticky=m.at(.41,h-.155,.034,0,0,.037)
  sticky.block(0,0,0,.113,.113,.005,'#ffe698')
  for(let i=0;i<3;i++) sticky.block(-.01,.027-i*.014,.003,.061-i*.009,.003,.002,'#8b7550')
  if(id!==0) sticky.at(.146,-.049,.002,0,0,-.093).block(0,0,0,.124,.117,.005,'#efc490')
  if(id%3===1) sticky.block(-.146,-.017,0,.126,.123,.005,'#8bb3bd')
}

// Small personal objects on the desks by the starting aisle.
function trophy(o:SetBuilder) {
  const gold='#e3ab44'
  o.contact(0,0,0,.295,.232)
  o.bevel(0,.016,0,.146,.032,.129,.006,'#413931')
  o.block(0,.035,0,.132,.022,.111,'#65513a','oak')
  o.block(0,.025,.065,.098,.029,.004,'#d2b06c')
  o.block(0,.024,.068,.064,.004,.002,'#6b5033')
  const cup = [[.046,.04],[.056,.04],[.061,.023],[.083,.012],[.105,.013],
    [.112,.024],[.122,.027],[.138,.049],[.164,.068],[.205,.078],
    [.209,.082],[.217,.082],[.217,.075],[.209,.074],[.164,.059],[.139,.041],[.126,.001]]
  o.shell(16,cup.length,(a,j)=>[Math.sin(a)*cup[j][1],cup[j][0],Math.cos(a)*cup[j][1]],
    gold,'body',(a,j)=>(j>=13?.643:1)*(1.03+.44*Math.sin(a*4+.1)+.25*Math.cos(a*6)))
  for(const dir of [-1,1]) {
    o.wire([[.071*dir,.189,0],[.104*dir,.204,0],[.111*dir,.174,0],
      [.092*dir,.142,0],[.043*dir,.131,0]],.008,gold,9,6)
  }
}

function desktopDiary(m:SetBuilder,art:Art) {
  m.contact(0,0,0,.373,.214)
  m.block(0,.005,0,.231,.01,.119,'#67503c','oak')
  for(const side of [-1,1]){
    const card=m.at(0,.073,.026*side,side<0?Math.PI:0,-.323)
    card.block(0,0,0,.219,.145,.009,'#334c4d')
    card.print(0,0,.005,.21,.121,art.map.calendar)
  }
  for(let i=-3;i<=3;i++)m.at(i*.032,.145,0,0,half).can(0,0,0,.009,.009,'#63605e',1,6)
}

function workstation(m: SetBuilder, sign: number, id: number, art: Art) {
  taskChair(m,id)
  worktop(m.at(0,0,.77,Math.PI),2.06,.92,.76,sign,id)
  partition(m.at(sign*1.06,0,.35,-sign*half),id,art)
  const surface=m.at(0,.76,.77,Math.PI)
  if (id===0) {
    monitor(surface.at(-.645,0,-.21,.2),art,id)
    potted(surface.at(.811,0,-.275),true,true)
    stack(surface.at(.148,0,-.209,-.034),art,.125)
    keyboard(surface.at(0,0,.205),art)
    phone(surface.at(-.757,0,.177,-.296))
    mug(surface.at(.491,0,.214,-.65),'#c6704b')
    const file=surface.at(.78,0,.199,.036)
    file.block(0,.017,0,.235,.034,.294,'#436572')
    file.block(0,.016,.006,.225,.025,.294,'#e8dfcf')
    file.print(0,.016,.154,.164,.02,art.map.A4)
    file.block(.022,.035,.067,.109,.003,.063,'#f0d977')
    file.rod([-.041,.041,-.087],[.08,.041,-.037],.009,'#644434')
  } else if (id===1) {
    monitor(surface.at(.3,0,-.21,-.163),art,id)
    keyboard(surface.at(0,0,.267),art)
    stack(surface.at(-.749,0,.172,.026),art,.089)
    mug(surface.at(-.486,0,.244),'#e8d4ae')
    pencils(surface.at(.662,0,-.237))
    trophy(surface.at(-.762,0,-.242,-1.01))
    desktopDiary(surface.at(.738,0,.213,-.227),art)
  } else {
    monitor(surface.at(-.46,0,-.21,.273),art,id)
    keyboard(surface.at(0,0,.267),art)
    phone(surface.at(.593,0,.103,-.296))
    stack(surface.at(-.749,0,.172,.026),art,id%2===0 ? .093 : .056)
    mug(surface.at(-.494,0,.329),id%2===0 ? '#e2cc9d' : '#758ea3')
    if (id%2===0) plant(surface.at(.817,0,-.145))
    else pencils(surface.at(.791,0,-.142))
    if(id===3 || id===12)desktopDiary(surface.at(.157,0,-.245,-.212),art)
  }
  surface.at(id===1 ? -.286 : .463,.008,-.104,.206).block(0,0,0,.108,.016,.095,'#ffe675')
}

function copier(m: SetBuilder, art: Art) {
  const shell = '#e9e4d6'
  m.block(0,.102,0,1.21,.20,.788,iron)
  m.bevel(0,.445,0,1.29,.747,.924,.017,shell)
  for (let i=0; i<3; i++) {
    const y = .201+.223*i
    m.block(0,y,.465,1.21,.211,.038,'#d5d2c9')
    m.block(0,y+.057,.487,.39,.052,.009,'#626261')
    m.block(-.538,y+.03,.488,.073,.038,.01,paper)
  }
  m.block(0,.907,0,1.29,.206,.904,'#43444a')
  m.block(-.46,.91,0,.378,.239,.92,shell)
  m.block(.594,.912,0,.10,.242,.92,shell)
  m.block(.124,.83,.37,.35,.036,.382,paper)
  m.bevel(0,1.045,0,1.357,.121,.968,.026,shell)
  m.block(.074,1.169,-.07,1.02,.128,.676,iron)
  m.bevel(.153,1.233,-.065,.772,.093,.559,.019,'#cccbbd')
  m.at(.235,1.295,-.03,0,0,.13).block(0,0,0,.597,.037,.418,paper)
  const panel = m.at(-.453,1.059,.506,0,-.67)
  panel.block(0,0,0,.432,.205,.089,'#39383d')
  panel.block(-.04,0,.046,.284,.159,.005,'#91bdc5','light')
  panel.block(.156,0,.051,.049,.045,.014,'#8bdc71','light')
  panel.block(-.04,.039,.05,.218,.022,.006,'#396a81','light')
  for(let i=0; i<3; i++) panel.block(-.119+.077*i,-.032,.05,.064,.042,.007,'#e0eeee','light')
  m.block(.721,.821,0,.202,.069,.57,iron)
  m.block(-.424,.882,.465,.164,.123,.012,'#f7da77')
  for(let j=0; j<4; j++) m.block(-.424,.913-j*.018,.473,.106-j*.008,.005,.006,'#a38b55')
}

function cartons(s: SetBuilder, b: Box, art: Art) {
  for (let i=0;i<Math.round(b.h/.32);i++) {
    const m = s.at(0,i*.32,0,.022*(i%2))
    m.block(0,.158,0,.529,.309,.429,'#e7e4dd')
    m.block(0,.272,0,.55,.078,.44,'#586d96')
    m.block(0,.087,0,.531,.048,.431,'#778eac')
    for (const angle of [0,half,-half,Math.PI]) {
      const face = m.at(0,.17,0,angle)
      const d = Math.abs(angle)===half ? .266 : .216
      face.block(-.115,0,d,.106,.034,.005,iron)
      face.print(.109,0,d+.001,.12,.066,art.map.A4)
    }
  }
}

function cupboards(s: SetBuilder, upper: boolean) {
  const veneer=upper ? '#bc935f' : '#b88856'
  const z=upper ? .161 : .362
  if(upper) {
    s.block(0,.435,-.017,4.16,.87,.336,'#8b6848','oak')
    s.block(0,.874,0,4.197,.032,.406,'#977252','oak')
    s.block(0,.012,.059,4.17,.036,.179,'#835f40','oak')
    s.block(0,-.007,.033,3.94,.008,.024,'#fff0ce','light')
  } else {
    s.block(0,.048,-.056,4.103,.096,.641,'#625044')
    s.block(0,.47,-.031,4.15,.79,.739,walnut,'oak')
  }
  for (let i=0; i<8; i++) {
    const x = (i-3.5)*.516
    const door=s.at(x,upper ? .442 : .378,z)
    const h=upper ? .833 : .569
    door.block(0,0,0,.506,h,.056,veneer,'oak')
    door.block(0,0,.029,.414,h-.084,.005,'#906a48','oak')
    door.block(0,0,.033,.395,h-.104,.004,'#c49663','oak')
    door.block(0,0,.036,.368,h-.131,.007,veneer,'oak')
    const grip=door.at(i%2 ? -.196 : .196,upper ? -.293 : .168,.028)
    grip.wire([[0,-.069,0],[0,-.065,.026],[0,-.039,.034],[0,.039,.034],[0,.065,.026],[0,.069,0]],.009,'#bec0be',7,5)
    if(!upper){
      const drawer=s.at(x,.766,.362)
      drawer.block(0,0,0,.506,.179,.056,veneer,'oak')
      drawer.block(0,.077,.029,.481,.006,.004,'#e6c592','oak')
      drawer.wire([[-.077,0,.022],[-.066,0,.061],[0,0,.065],[.066,0,.061],[.077,0,.022]],.009,'#bcbbb6',7,5)
    }
  }
}

function coffee(m: SetBuilder, art: Art) {
  m.contact(0,0,0,.82,.77)
  m.bevel(0,.043,0,.508,.081,.456,.027,plastic)
  m.block(0,.057,.231,.424,.024,.008,'#989ca1')
  m.can(0,.087,.103,.141,.016,iron)
  m.can(0,.095,.103,.12,.012,'#1e1d22')
  m.bevel(0,.282,-.127,.481,.535,.19,.032,'#29282c')
  m.bevel(0,.505,.006,.523,.164,.476,.039,'#39373a')
  m.bevel(0,.522,.244,.461,.109,.024,.011,'#b2aea9')
  m.print(0,.523,.257,.207,.072,art.map.brew)
  for(const x of [-.177,-.137,.137,.177]){
    m.at(x,.521,.255,0,half).can(0,0,0,.016,.012,plastic,1,10)
  }
  m.block(.174,.557,.258,.022,.008,.006,'#ffe7a4','light')
  m.can(0,.412,.093,.106,.057,'#252426',1.24,16)
  m.can(0,.375,.093,.016,.026,iron)
  m.can(0,.364,.093,.014,.003,'#b3b5b6')
  m.can(0,.361,.093,.011,.003,'#372419')
  for(const side of [-1,1]) {
    m.block(.192*side,.22,-.029,.031,.346,.018,'#6d6e70')
  }
}

function kitchenette(s: SetBuilder, art: Art) {
  cupboards(s,false)
  s.bevel(0,.891,0,4.164,.068,.82,.015,'#e1d6ca')
  s.block(0,.953,-.374,4.16,.073,.054,'#cec1b0')
  s.block(0,1.314,-.402,4.144,.651,.011,'#c6c2ad')
  for(let row=0;row<4;row++) for(let i=0;i<13;i++) {
    const glaze=['#54827e','#548b88','#67918a','#558989','#4a7878'][(i+row*3)%5]
    s.block((i-6)*.318,1.066+.161*row,-.393,.313,.155,.01,glaze)
  }
  s.block(0,1.633,-.043,4.08,.023,.019,'#ffe3a5','light')
  for(const x of [-1.48,.932]){
    s.block(x,1.168,-.379,.108,.159,.022,paper)
    for(const y of [1.131,1.204]) {
      for(const dx of [-.014,.014]) s.block(x+dx,y,-.366,.006,.023,.002,iron)
    }
  }
  s.wire([[-1.48,1.131,-.358],[-1.48,1.105,-.316],[-1.328,.973,-.317],[-1.13,.961,-.115]],.007,plastic)
  coffee(s.at(-.92,.927,.031),art)
  for (const x of [-1.814,-1.598,-.401]) mug(s.at(x,.927,.211,x*1.47),x===-1.598 ? sea : paper)
  const tea=s.at(-1.698,.927,-.192)
  tea.block(0,.048,0,.356,.094,.176,'#a37b5f','oak')
  tea.block(0,.093,0,.361,.016,.185,'#cea57b','oak')
  for (let i=0;i<6;i++) tea.at((i-2.5)*.05,.125,0,0,.26,i*.04).block(0,0,0,.048,.083,.075,i%3 ? '#fbede1' : '#809e86')
  const microwave = s.at(1.55,.929,.023)
  microwave.bevel(0,.206,0,.813,.409,.535,.022,'#dadbd4')
  microwave.block(-.076,.216,.274,.602,.333,.013,iron)
  microwave.block(-.076,.216,.282,.541,.269,.012,'#363238')
  microwave.block(.308,.217,.274,.126,.332,.013,metal)
  microwave.print(.31,.32,.285,.106,.061,art.map.countdown)
  for(let i=0;i<12;i++) microwave.block(-.074,.115+i*.018,.289,.496,.003,.002,'#434048')
  for (let i=0; i<3; i++) for(let j=0; j<4; j++) {
    microwave.block(.271+i*.034,.243-j*.044,.284,.026,.023,.008,'#eeeeec')
  }
  microwave.wire([[.168,.088,.273],[.168,.105,.319],[.168,.309,.319],[.168,.341,.273]],.018,metal,8,6)
  s.bevel(.439,.928,.037,.812,.024,.483,.011,metal)
  s.bevel(.439,.939,.037,.736,.023,.409,.011,'#73757a')
  s.bevel(.439,.949,.037,.677,.016,.359,.007,'#515358')
  s.can(.439,.959,.037,.065,.005,metal)
  s.can(.439,.964,.037,.036,.007,plastic)
  s.can(.439,1.028,-.259,.032,.215,'#a3a9b2')
  s.wire([[.439,1.061,-.259],[.439,1.207,-.254],[.439,1.274,-.137],[.439,1.236,-.029],[.439,1.186,-.024]],.021,'#c3c5c6',14,7)
  s.can(.439,1.177,-.024,.024,.038,metal)
  s.can(.166,1.021,-.252,.041,.191,sea,.8)
  s.block(.166,1.125,-.252,.096,.019,.029,paper)
  s.can(-.093,1.068,-.034,.064,.28,paper,1,16)
  s.can(-.093,1.218,-.034,.023,.022,oak)
  plant(s.at(1.075,.934,-.136))
}

function cabinet(s: SetBuilder, w: number, h: number, d: number, n: number) {
  s.block(0,.045,0,w-.084,.09,d-.107,'#655e59')
  s.block(0,h-.026,0,w,.052,d,'#aaa79d')
  const row=(h-.122)/3
  const unit=w/n
  for(let i=0;i<n;i++) {
    const x=(i+.5)*unit-w/2
    const m=s.at(x,.078,0)
    m.block(0,(h-.126)/2,-.022,unit-.006,h-.122,d-.049,'#99978e')
    m.block(0,(h-.126)/2,-d*.5,unit-.029,h-.146,.008,'#aaa69e')
    m.block(0,h-.135,-d*.5-.009,unit-.032,.015,.013,'#817e77')
    for(const dx of [-1,1]){
      for(const y of [.044,h-.185]) m.block(dx*(unit/2-.046),y,-d*.5-.006,.012,.013,.007,'#837f78')
    }
    if(i===0){
      const label=m.at(-.17,h-.235,-d*.5-.008,Math.PI)
      label.block(0,0,0,.113,.06,.006,'#e9e5df')
      for(let j=0;j<14;j++) label.block((j-6.5)*.006,0,.005,j%2 ? .004 : .002,.034,.003,'#5b5a59')
    }
  }
  for(let i=0; i<n; i++) for(let j=0; j<3; j++) {
    const x=(i+.5)*unit-w/2, y=.076+(j+.5)*row
    const m=s.at(x,y,d/2-.029)
    m.block(0,0,0,unit-.021,row-.011,.04,'#c3c0b6')
    m.block(0,.039,.02,.224,.066,.012,'#67655e')
    m.block(0,.06,.034,.231,.021,.023,'#a7a49e')
    m.block(0,-.048,.022,.122,.052,.008,'#868582')
    m.block(0,-.048,.028,.108,.044,.005,paper)
    m.block(-.009,-.045,.032,.065,.006,.004,iron)
  }
}

function conference(o: SetBuilder, art: Art) {
  o.bevel(0,.697,0,1.868,.079,4.262,.031,'#8d5a40','oak')
  o.block(0,.716,0,1.879,.007,4.271,'#755545')
  o.bevel(0,.739,0,1.881,.042,4.281,.018,'#c99972','oak')
  const top=o.at(0,.762,0,0,-half)
  for(const side of [-1,1]){
    top.plane(side*.502,0,0,.009,4.183,'#89603f','body')
    top.plane(side*.491,0,0,.009,4.183,'#e7be89','body')
  }
  for (const z of [-1.41,1.41]){
    o.bevel(0,.044,z,1.097,.087,.351,.026,iron)
    o.bevel(0,.355,z,1.04,.588,.282,.042,walnut,'oak')
    o.block(0,.636,z,1.302,.064,.417,iron)
    const face=o.at(0,.367,z, z>0 ? 0 : Math.PI)
    face.block(0,0,.143,.856,.392,.007,'#916043','oak')
    face.block(0,0,.148,.839,.377,.011,'#ab7553','oak')
  }
  for(const z of [-.849,.849]){
    o.block(0,.761,z,.334,.003,.154,'#634637')
    o.block(0,.763,z,.322,.003,.143,'#a7724f','oak')
    o.block(0,.765,z-.044,.114,.002,.016,iron)
  }
  for (const z of [-1.5,-.5,.5,1.5]) {
    for (const side of [-1,1]) {
      top.plane(side*.706,-z,0,.354,.654,'#224754','body')
      top.plane(side*.541,-z,.001,.012,.641,'#d6a467','body')
      const m = o.at(side*.752,.764,z,side*half)
      m.block(0,.004,0,.253,.009,.301,(z<0 ? side<0 : side>0) ? '#567479' : '#767278')
      m.block(0,.011,0,.235,.005,.294,paper)
      m.at(0,.014,0,0,-half).print(0,0,0,.225,.282,art.map.sheet)
      if (!(side===-1 && z===.5)) {
        const pen=m.at(-.135,.009,.032,.067,half)
        pen.can(0,0,0,.007,.147,plastic,1,6)
        pen.can(0,.078,0,.007,.017,metal,.29,6)
        pen.block(.008,-.049,0,.003,.052,.005,metal)
      }
      if ((z>.1 ? 1 : -1)===side) mug(m.at(.273,0,.01),paper)
    }
  }
}

export function softSeat(s: SetBuilder) {
  s.bevel(0,.236,0,2.732,.251,.869,.064,sea)
  s.block(0,.119,0,2.525,.061,.756,'#474b4c')
  for (const x of [-.609,.609]) {
    const cushion=s.at(x,.408,.091)
    cushion.bevel(0,0,0,1.203,.153,.728,.074,'#84a69d','fabric')
    cushion.block(0,.011,.364,1.064,.006,.006,'#67877d')
    const back=s.at(x,.587,-.281,0,-.185)
    back.bevel(0,0,0,1.209,.491,.257,.087,'#779993','fabric')
    for(const px of [-.285,.285]) back.orb(px,.061,.127,.035,.035,.018,'#43685e')
  }
  for (const x of [-1.307,1.307]) s.bevel(x,.415,0,.201,.427,.926,.064,'#6e9188','fabric')
  for(const x of [-1.229,1.229]) for(const z of [-.32,.32]) s.can(x,.062,z,.038,.124,metal,1.22)
}

function recycle(s: SetBuilder, i: number, art: Art) {
  const colour=['#466598','#42775f','#858078'][i]
  const hull=[[.009,.003,.003],[.01,.176,.139],[.032,.19,.15],[.678,.222,.184],[.694,.23,.193]]
  s.shell(16,hull.length,(a,row)=>{
    const [y,w,d]=hull[row]
    return [round(Math.sin(a))*w,y,round(Math.cos(a))*d]
  },colour,'body',(_,row)=>row<2 ? .54 : 1)
  const liner=[[.638,.225,.185],[.694,.236,.198],[.739,.226,.194],[.74,.208,.175],[.715,.205,.171],[.55,.172,.15],[.54,.001,.001]]
  s.shell(20,liner.length,(a,row)=>{
    const [y,w,d]=liner[row]
    const ripple=Math.sin(a*7+i*3)+Math.cos(a*5+i)
    return [round(Math.sin(a))*(w+.002*ripple),y+(row===0 ? .026 : .004)*ripple,round(Math.cos(a))*(d+.002*ripple)]
  },'#a4a7a4','body',(a,row)=>row<4 ? .88+.17*Math.sin(a*9+i) : row===4 ? .49 : .064)
  s.at(0,.401,.179,0,.052).print(0,0,0,.265,.142,art.map[['PAPER','CANS','PLASTIC'][i]])
  if(i===0) for(let j=0;j<3;j++) s.at(.04*j-.052,.563+.035*j,.02,j*.62,.135).ball(0,0,0,.135,.084,.122,paper)
  if(i===1) s.at(.072,.609,.021,-.361,.818).can(0,0,0,.046,.144,'#a27657')
}

function cafeChair(s: SetBuilder) {
  const vinyl='#814f50'
  s.contact(0,0,0,.67,.63)
  for(const sign of [-1,1]) {
    const x=sign*.2
    s.wire([[x,.022,.223],[x,.38,.178],[x,.418,.143],[x,.418,-.152],[x,.388,-.198],[x,.022,-.254]],.017,'#a3a3a3',10,6)
    s.wire([[x,.362,-.194],[x,.482,-.2],[x,.646,-.222],[x,.841,-.258]],.015,'#a9a9aa',5,6)
    for(const z of [.224,-.254]) s.can(x,.022,z,.022,.044,plastic,1,7)
  }
  s.rod([-.202,.241,-.22],[.202,.241,-.22],.024,metal)
  s.bevel(0,.455,0,.493,.071,.472,.033,vinyl)
  const back=[[.58,.004,.002],[.59,.17,.027],[.626,.213,.032],[.86,.236,.035],[.917,.223,.029],[.931,.166,.014],[.937,.001,.001]]
  s.shell(16,back.length,(a,row)=>{
    const [y,w,d]=back[row],x=w*round(Math.sin(a))
    return [x,y,-.228 + d*round(Math.cos(a)) + x*x*.73 - (y-.65)*.174]
  },vinyl)
}

function cafeTable(m: SetBuilder) {
  for (const x of [-.674,.674]) {
    m.can(x,.025,0,.268,.05,iron,.856,15)
    m.can(x,.383,0,.061,.698,metal)
    m.can(x,.694,0,.085,.056,iron,2.22)
  }
  m.bevel(0,.742,0,2.295,.086,1.156,.041,'#817975')
  m.bevel(0,.775,0,2.29,.03,1.151,.014,'#ded3c3')
  mug(m.at(-.754,.791,.196),paper)
  mug(m.at(.768,.791,-.28,.483),'#5b7373')
  const napkin=m.at(-.758,.79,-.164,.267)
  napkin.contact(0,0,0,.34,.28)
  napkin.bevel(0,.083,0,.157,.166,.121,.015,metal)
  napkin.block(0,.081,.061,.137,.143,.009,iron)
  napkin.block(0,.098,.067,.106,.074,.007,paper)
  napkin.at(0,.118,.066,0,-.353).block(0,.003,0,.088,.042,.002,'#ebe3d5')
  const basket=m.at(.793,.79,.174,-.26)
  basket.contact(0,0,0,.391,.316)
  basket.can(0,.045,0,.114,.09,'#c49361',1.164,12)
  basket.can(0,.086,0,.14,.026,'#926342',1,12)
  for(let i=0;i<6;i++){
    const pack=basket.at(Math.sin(i)*.081,.11,Math.cos(i)*.081,i)
    pack.can(0,0,0,.024,.052,'#e9e6dc',1.2)
    pack.can(0,.027,0,.03,.007,i%3 ? '#8d989b' : '#8e6b53')
  }
}

function mailCart(m: SetBuilder, art: Art) {
  for(const x of [-.699,.699]) for(const z of [-.313,.313]) {
    m.can(x,.475,z,.028,.77,metal,1,8)
    const wheel=m.at(x,.062,z,x*z>0 ? .37 : -.279)
    wheel.at(0,0,0,0,half).can(0,0,0,.063,.047,plastic,1,12)
    wheel.at(0,0,0,0,half).can(0,0,0,.024,.058,metal,1,10)
    for(const dz of [-.03,.03]) wheel.block(0,.047,dz,.029,.104,.009,iron)
  }
  for(const [i,y] of [.158,.483,.799].entries()){
    const rack=m.at(0,y,0)
    const colour=i===2 ? '#5c8788' : '#516e75'
    rack.bevel(0,0,0,1.595,.063,.786,.022,colour)
    for(const sign of [-1,1]){
      rack.block(sign*.78,.046,0,.028,.071,.753,colour)
      rack.block(0,.046,sign*.377,1.569,.069,.021,colour)
      rack.block(0,.076,sign*.39,1.51,.011,.006,'#86a4a7')
    }
  }
  m.block(0,.854,0,1.528,.05,.724,'#759999')
  const tag=m.at(0,.775,-.395,Math.PI)
  tag.block(0,0,0,.347,.141,.016,iron)
  tag.print(0,0,.009,.322,.124,art.map.mail)
  for (const x of [-.464,.008,.464]) {
    const slot=m.at(x,.191,0,(x+.5)*.047)
    slot.block(0,.112,0,.393,.224,.577,'#d5c8aa')
    slot.block(0,.19,0,.404,.069,.594,'#b29774')
    slot.block(0,.105,-.29,.139,.044,.008,'#5d5148')
    slot.block(0,.112,-.296,.122,.021,.009,paper)
  }
  for(let j=0;j<6;j++) {
    const x=(j-2.5)*.207
    const slot=m.at(x,.513,.094,.014*(j-2.5))
    slot.block(0,.041,0,.199,.081,.446,['#8a9788','#a0977e','#6e838e'][j%3])
    for(let k=0;k<4;k++) {
      slot.at(0,.077+k*.01,0,k*.037,-.01*k).block(0,0,0,.168,.015,.332,(j+k)%3 ? '#d7b87b' : paper)
    }
  }
}

function standingDesk(m: SetBuilder, b: Box, art: Art) {
  const {w,h,d}=b
  m.bevel(0,.028,0,w-.045,.056,d-.076,.012,iron)
  m.bevel(0,h-.028,0,w,.056,d,.012,wood,'oak')
  m.block(0,.048,0,w-.011,.01,d-.029,walnut,'oak')
  const keypad=m.at(.456,.029,-.884,half)
  keypad.block(0,0,0,.179,.052,.042,plastic)
  keypad.block(-.033,0,.022,.071,.024,.004,'#80b1b7','light')
  for(let i=0;i<3;i++) keypad.block(.024+.022*i,0,.023,.017,.014,.003,'#d0d1cc')
  const laptop=m.at(-.008,h+.001,-1.033,half+.11)
  laptop.contact(0,0,0,.677,.406)
  laptop.bevel(0,.008,0,.376,.016,.246,.007,'#7f868a')
  laptop.bevel(0,.019,0,.375,.008,.243,.004,'#abadb1')
  laptop.block(0,.024,0,.052,.003,.046,'#899393')
  laptop.block(.139,.024,-.082,.063,.002,.023,'#ddd8c8')
  mug(m.at(-.236,h+.001,-1.142,.288),sea)
  m.block(.263,h+.008,-1.146,.079,.016,.084,'#ebcd6e')
  m.block(.27,h+.005,-1.036,.156,.009,.011,iron)
  plant(m.at(-.215,h+.001,1.133))
  stack(m.at(.121,h+.001,1.079,half-.205),art,.052)
}

export function fixture(s: SetBuilder, b: Box, art: Art) {
  const m = s.at(b.x,b.y-b.h/2,b.z)
  const {w,h,d} = b
  switch (b.label) {
    case 'desk':
    case 'shared': centralDesk(m,b,art); break
    case 'files': cabinet(m.at(0,0,0,b.x<0 ? half : -half),d,h,w,3); break
    case 'supply': cabinet(m,w,h,d,6); break
    case 'planter': potted(m); break
    case 'printer': copier(m,art); break
    case 'cartons': cartons(m,b,art); break
    case 'sorter':
      worktop(m,w,d,h,1)
      stack(m.at(-.93,h,.219),art,.226)
      stack(m.at(1.16,h,-.137),art,.13)
      break
    case 'counter': kitchenette(m,art); break
    case 'uppers': cupboards(m,true); break
    case 'fridge':
      m.bevel(0,h/2,0,w,h,d-.088,.035,'#bcbeb2')
      m.bevel(0,.703,.413,w-.014,1.346,.105,.041,'#ebebe3')
      m.bevel(0,1.725,.413,w-.014,.638,.105,.036,'#ebebe3')
      for(const y of [1.087,1.655]){
        m.wire([[-.374,y-.167,.46],[-.374,y-.141,.529],[-.374,y,.535],[-.374,y+.141,.529],[-.374,y+.167,.46]],.02,'#858989',9,7)
      }
      m.at(-.145,1.235,.467,0,0,.09).print(0,0,0,.226,.29,art.map.sheet)
      m.at(.159,1.65,.472,0,0,-.115).print(0,0,0,.176,.155,art.map.leftovers)
      m.at(.126,1.702,.482,0,half).can(0,0,0,.021,.019,'#b35547')
      m.at(.154,1.057,.472,0,0,-.035).print(0,0,0,.27,.156,art.map.calendar)
      m.at(.216,1.124,.482,0,half).can(0,0,0,.017,.013,'#6989a4')
      m.block(-.145,1.345,.474,.039,.049,.017,sea)
      break
    case 'bin': recycle(m,Math.round((b.x-8.5)*2),art); break
    case 'seat': cafeChair(m.at(0,0,0,(b.z < -8.42 ? 0 : Math.PI)+Math.sin(b.x*b.z)*.097)); break
    case 'lunch': cafeTable(m); break
    case 'pallet':
      for(let i=0; i<Math.round(h/.155); i++) {
        const pallet = m.at(0,.155*i,0)
        for(const x of [-.691,0,.691]) pallet.block(x,.062,0,.132,.124,1.075,'#bc8e63','oak')
        for(let j=0; j<8; j++) pallet.block(0,.139,(j-3.5)*.135,w,.032,.124,'#dbac7a','oak')
      }
      break
    case 'cart': mailCart(m,art); break
    case 'table': conference(m,art); break
    case 'boardSeat':
      officeChair(m.at(0,0,0,b.x<16.5 ? half : -half),'#464c51',true)
      break
    case 'screen': {
      const front=m.at(0,0,0,Math.PI)
      for (const x of [-1.169,1.169]) {
        front.block(x,.48,-.032,.084,.896,.071,iron)
        front.bevel(x,.041,0,.32,.082,.367,.032,plastic)
        front.block(x,.085,0,.23,.014,.287,iron)
        front.block(x,.32,.009,.048,.456,.014,metal)
      }
      front.bevel(0,1.533,0,3.66,2.074,.126,.044,plastic)
      front.print(0,1.534,.064,3.55,1.997,art.map.meeting)
      front.block(1.694,.512,.064,.039,.008,.006,'#a5eeb0','light')
      front.block(0,1.497,-.083,1.59,.833,.061,'#2f3036')
      for (const x of [-.519,.519]) front.block(x,1.53,-.117,.082,1.24,.051,iron)
      for (let j=0;j<8;j++) front.block(0,1.793+j*.011,-.119,.697,.006,.014,'#191a21')
      front.wire([[-.73,1.176,-.116],[-1.016,.629,-.11],[-1.154,.583,-.101],[-1.15,.086,-.088]],.009,plastic)
      break
    }
    case 'standing': standingDesk(m,b,art); break
    case 'leg':
      m.bevel(0,.309,0,.109,.529,.109,.009,iron)
      m.block(0,.719,0,.091,.528,.094,metal)
      m.block(0,.815,0,.084,.454,.088,'#bcc3c7')
      m.block(0,.566,0,.114,.019,.116,plastic)
      m.bevel(0,.037,0,w,.055,d,.019,plastic)
      m.block(0,h-.034,0,w-.098,.068,d,iron)
      for(const side of [-1,1]){
        m.can(.352*side,.012,0,.037,.024,iron)
        m.rod([.038*side,.898,0],[.158*side,.991,0],.046,iron)
      }
      break
    case 'sofa': softSeat(m.at(0,0,0,b.z<15 ? 0 : Math.PI)); break
    case 'sideTable':
      m.block(0,.419,0,w,.082,d,oak,'oak')
      for(const x of [-.709,.709]) m.block(x,.20,0,.104,.398,d-.063,walnut,'oak')
      plant(m.at(.432,.462,0))
      stack(m.at(-.471,.462,-.032,.153),art,.048)
      break
  }
}

export function furniture(art: Art) {
  const s = new SetBuilder()
  const section=()=>s.part({shareDetails:true})
  const meeting=section(), kitchen=section(), print=section(), lounge=section()
  // A single building-wide batch has to draw the kitchen even when looking
  // away from it through reception. Keep those buffers local to each room.
  for (const b of BOXES.slice(0,WING_START)) {
    const area = b.z < -6 ? (b.x<6.6 ? print : kitchen)
      : b.x>10 && b.z>3 ? meeting
      : b.z>11 ? lounge : s
    fixture(area,b,art)
  }
  // Metal trim at the exposed edge of the raised floor.
  s.block(12.3,DAIS-.053,3.02,2.59,.13,.079,iron)
  // Keep the intricate office furniture out of the draw list behind the
  // character. Desks sharing a row still share their buffers and draw calls.
  const stations = Array.from({length:3},section)
  for (const [x,z,sign,id] of STAFF) {
    const row = z>8 ? 0 : z>2 ? 1 : 2
    workstation(stations[row].at(x,0,z,sign*half),sign,id,art)
  }
  const room = s.finish('Office furniture',art.materials)
  room.add(meeting.finish('Board room',art.materials),kitchen.finish('Break room',art.materials),
    print.finish('Copy room',art.materials),lounge.finish('Front lounge',art.materials))
  stations.forEach((batch,i)=>room.add(batch.finish('Workstations '+(i+1),art.materials)))
  return room
}

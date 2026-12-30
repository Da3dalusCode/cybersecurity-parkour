import type {SetBuilder} from './geometry'
import type {Art} from './finishes'
import {vaultMat} from './furniture'

const half=Math.PI/2,navy='#213543',steel='#687885',aluminum='#bfc8cd'
const black='#101921',safety='#ffab31',green='#67edaf',blue='#55aff0'

export function desktop(m:SetBuilder,art:Art){
  m.block(0,.211,0,.196,.422,.394,navy)
  m.block(0,.21,.198,.188,.412,.018,black)
  for(let i=0;i<9;i++)m.plane(0,.044+i*.021,.2085,.157,.009,steel,'body')
  m.block(0,.376,.207,.154,.028,.01,steel)
  m.plane(-.025,.375,.2145,.081,.007,black,'body')
  m.plane(.064,.302,.2125,.018,.018,green,'light')
  for(let i=0;i<3;i++)m.plane(i*.034-.067,.303,.21,.022,.01,blue,'body')
  m.label(0,.248,.21,.113,.028,art.signs['CLIENT PCs'])
  m.at(0,.424,0,0,-half).label(0,0,0,.105,.107,art.signs.barcode)
  const ports=m.at(0,0,-.199,Math.PI)
  ports.block(0,.207,0,.166,.388,.006,steel)
  ports.block(-.049,.242,.004,.054,.159,.006,black)
  for(let i=0;i<4;i++){
    ports.plane(-.05,.18+i*.04,.0115,.029,.017,i%2?blue:aluminum,'body')
    ports.plane(.038,.19+i*.036,.009,.076,.024,navy,'body')
    ports.plane(0,.045+i*.023,.0085,.138,.012,navy,'body')
  }
  ports.plane(0,.362,.0085,.142,.036,black,'body')
}

// Front-facing patch panel with two rows of RJ45 sockets.
export function networkSwitch(m:SetBuilder,art:Art){
  m.block(0,0,0,.583,.086,.386,'#738a98')
  m.block(0,0,.188,.598,.082,.022,aluminum)
  m.label(.032,.003,.201,.503,.048,art.signs.ports)
  m.block(-.252,.01,.201,.028,.014,.005,green,'light')
  m.block(-.25,-.015,.201,.036,.008,.004,black)
}
export function networkRack(m:SetBuilder,art:Art){
  m.contact(0,.002,0,1.42,1.65)
  m.block(0,1.04,0,.944,2.08,.77,navy)
  for(const side of [-1,1]){
    const front=m.at(0,0,.37*side,side===1?0:Math.PI)
    front.block(0,.176,.064,.944,.35,.146,black)
    front.block(0,1.982,.063,.944,.19,.133,black)
    front.label(0,1.985,.133,.596,.149,art.signs['RACK TEST'])
    for(const dx of [-.408,.408]){
      front.block(dx,1.046,.071,.121,1.89,.148,steel)
      front.block(dx,.175,.153,.12,.32,.024,safety)
    }
    front.block(0,.34,.063,.577,.05,.13,steel)
    for(let j=0;j<4;j++){
      const row=front.at(0,.448+j*.172,.015)
      row.block(0,0,0,.637,.161,.261,black)
      row.block(-.099,0,.133,.365,.112,.024,steel)
      for(let k=0;k<6;k++)row.plane(-.246+k*.059,0,.149,.027,.083,navy,'body')
      row.block(.269,0,.134,.021,.056,.011,green,'light')
    }
    for(let j=0;j<6;j++){
      const panel=front.at(0,1.12+j*.126,-.043)
      networkSwitch(panel,art)
      if(j%2)continue
      for(let k=0;k<5;k++){
        const x=-.17+k*.087
        panel.wire([[x,.008,.2],[x,.004,.259],[x+.04,-.044,.289],[x+.068,.102,.26],
          [x+.068,.125,.2]],.01,[blue,safety,'#37c59b'][k%3],7,4)
      }
    }
  }
}

// Use the same conveyor deck at the height of the actual collision surface.
// Slide obstacles only get a bed, their two posts are separate world boxes.
export function conveyor(m:SetBuilder,w:number,d:number,h:number,legs=false){
  const top=m.at(0,h,0)
  top.block(0,-.078,0,w,.05,d-.056,navy)
  const count=Math.floor(w/.119)
  for(let i=0;i<count;i++){
    const roller=top.at((i+.5)*w/count-w/2,-.049,0,0,half)
    roller.can(0,0,0,.049,d-.068,i%3===0?'#909fa8':aluminum,1,8)
  }
  for(const k of [-1,1]){
    const edge=top.at(0,-.055,k*(d/2-.017),k>0?0:Math.PI)
    edge.block(0,0,0,w,.102,.041,safety)
    edge.block(0,-.051,0,w,.016,.045,black)
    for(const side of [-1,1]){
      for(let j=0;j<4;j++){
        edge.at(side*(w/2-.086-j*.112),0,.024,0,0,.47).plane(0,0,0,.056,.097,black,'body')
      }
      if(legs){
        const line=m.at(side*(w/2-.149),0,k*(d/2-.117))
        line.block(0,h/2-.051,0,.097,h-.102,.097,steel)
        line.block(0,.07,0,.159,.14,.142,navy)
      }
    }
    if(legs)m.block(0,.19,k*(d/2-.117),w-.128,.062,.081,navy)
  }
}

const orders=['DESKTOP PC','SWITCH  48','PATCH PANEL','CYTEK   /   IT']
// Wrapped boxes strapped to a wooden skid. Keep the takeoff edge flush.
export function shipment(m:SetBuilder,art:Art,w:number,d:number,h:number,seed:number){
  m.contact(0,0,0,w+.62,d+.56)
  for(const dx of [-1,0,1])m.block((w*.5-.076)*dx,.052,0,.13,.104,d,'#a17047','oak')
  m.block(0,.119,0,w,.047,d,'#d4a26a','oak')
  const count=Math.max(1,Math.round(w/.83)),width=(w-.039)/count
  const rows=h>1.2?2:1,height=(h-.143)/rows
  for(let i=0;i<count;i++)for(let j=0;j<rows;j++){
    const box=m.at((i-(count-1)/2)*width,.143+j*height,0)
    const id=(i+j+seed)%4
    box.block(0,height/2,0,width-.015,height-.005,d-.028,['#be905f','#ab7755','#d3a270','#ca8f5c'][id])
    box.block(0,height-.003,0,.066,.005,d-.015,'#e9bd87')
    for(const k of [-1,1]){
      const face=box.at(0,0,k*(d/2-.013),k===1?0:Math.PI)
      face.block(0,height-.047,.002,.063,.084,.006,'#e9bd87')
      const size=Math.min(width*.49,height*.82)
      face.label(0,height*.48,.006,size,size*.625,art.signs[orders[id]])
      box.block(width*.376*k,height/2,0,.028,height,d-.011,navy)
    }
  }
  if(h<1&&w>1.75)vaultMat(m.at(0,h,0),d)
}

// A small blade sign catches the eye from quality control. The side door
// is an open portal on both sides, never a fake wall or a forced diversion.
export function shortcut(m:SetBuilder,art:Art){
  const frame=m.at(-8,0,53.25,half)
  const magenta='#ff4a95',gold='#ffcb77',plum='#301c2b'
  for(const dx of [-1,1]){
    const post=frame.at(dx*1.423,0,0)
    post.block(0,1.51,0,.145,3.02,.301,plum)
    post.block(.025*dx,1.51,0,.034,3,.314,gold,'light')
    post.block(-.061*dx,1.51,0,.033,3,.321,magenta,'light')
    post.block(0,.17,0,.154,.34,.34,navy)
  }
  frame.block(0,3.464,0,2.992,.95,.265,plum)
  frame.block(0,4.373,0,2.996,.86,.167,navy)
  for(const side of [-1,1]){
    const sign=frame.at(0,3.46,.137*side,side===1?0:Math.PI)
    sign.label(0,0,0,2.82,.91,art.signs.casino)
    for(const k of [-1,1])for(let i=-8;i<=8;i++){
      sign.ball(i*.162,k*.43,.013,.052,.052,.033,gold,'light')
    }
  }
  const blade=m.at(-7.322,2.53,54.751)
  blade.block(0,0,0,1.233,1.19,.087,plum)
  for(const side of [-1,1])blade.at(0,0,side*.049,side===1?0:Math.PI).label(0,0,0,1.14,1.14,art.signs.diamond)
  for(const y of [-.46,.46])blade.block(-.612,y,0,.144,.079,.144,gold)
  for(let j=0;j<4;j++){
    const pip=m.at(-4.3-j*.965,.009,55.88-j*.75,Math.PI/4)
    pip.block(0,0,0,.294,.005,.294,plum,'trim')
    pip.block(0,.003,0,.191,.005,.191,magenta,'light')
  }
}

// Dock markings stay on walls and floor, outside the traversable lane.
export function dockSigns(m:SetBuilder,art:Art){
  const wall=m.at(-33.811,0,76,half)
  for(let i=0;i<3;i++){
    const door=wall.at((i-1)*5.84,0,0)
    door.block(0,1.832,0,4.737,3.664,.13,black)
    for(let j=0;j<18;j++){
      door.block(0,.144+j*.19,.087,4.523,.176,.067,j%2?'#5d7888':'#56707f')
    }
    for(const side of [-1,1]){
      door.block(side*2.311,1.832,.13,.154,3.664,.153,safety)
      door.block(side*2.312,1.81,.216,.084,.47,.02,'#ffe799','light')
    }
    door.label(0,2.16,.132,1.867,.466,art.signs['LOADING  BAY'])
  }
  // The bridge already uses most of the headroom. Keep this sign beyond
  // its rear railing so it stays clear of both Andrew and the chase camera.
  const gantry=m.at(-31.06,3.69,105.77,Math.PI)
  gantry.block(0,0,0,4.78,.905,.098,navy)
  gantry.label(-1.81,0,.053,.854,.854,art.signs.bay)
  gantry.label(.421,0,.053,3.01,.754,art.signs.DISPATCH)
  for(const k of [-1,1])gantry.block(k*1.94,1.122,0,.036,1.57,.035,steel)
}

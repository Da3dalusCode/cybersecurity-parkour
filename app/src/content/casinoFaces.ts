import {MathUtils,type BufferGeometry,type Material} from 'three'
import {Figure,dye,mix,type Ring,type Sweep} from './staffSculpt'
import type {Point} from '../game/types'

const soft=(x:number)=>Math.exp(-x*x)
const smooth=MathUtils.smoothstep
const dark='#201a1e'
const tau=Math.PI*2
const headSides=80

// The dealer's beard uses the angle around his face and the height along
// the jaw. Interpolate those coordinates instead of a coarse painted edge.
// Negative UVs keep the beard independent of the iris and blinking lids.
function dealerBeard(geometry:BufferGeometry,material:Material,first:number,rows:Ring[]){
  const uv=geometry.getAttribute('uv')
  for(const [row,[y]] of rows.entries()){
    for(let i=0;i<headSides;i++){
      const angle=Math.min(i,headSides-i)*tau/headSides
      uv.setXY(first+row*headSides+i,angle,-320-y)
    }
  }
  const shade=material.onBeforeCompile.bind(material),key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+'-dealer'
  material.onBeforeCompile=(shader,renderer)=>{
    shade(shader,renderer)
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(vLook.y < -1.0){
        float a=vLook.x, y=-320.0-vLook.y;
        float line=-19.+48.*smoothstep(.15,.72,a)+19.*smoothstep(.65,1.3,a)
          +54.*smoothstep(1.,1.5,a);
        float cover=1.-smoothstep(line-28.,line+9.,y);
        float underLip=(1.-smoothstep(.02,.26,a))*(1.-smoothstep(-8.,7.,y));
        float chin=1.-smoothstep(-26.,5.,y);
        float growth=max(cover,min(1.,.9*chin+.54*underLip));
        // Anchor the flecks to the head. Fade them out below pixel scale.
        vec2 p=vec2(72.*a,y*.86);
        float fine=1.-smoothstep(.75,2.5,length(fwidth(p)));
        float grain=fract(52.982*fract(dot(floor(p),vec2(.06711,.00584))))-.5;
        float density=(.97-.135*smoothstep(-27.,29.,y))+.28*grain*fine;
        vec3 hair=vec3(.031,.020,.019)*(.80+.46*grain*fine);
        diffuseColor.rgb=mix(diffuseColor.rgb,hair,growth*min(1.,density));
      }
    `)
  }
}

// Portraits share the eye shader and blink joint. Keep the head surface
// continuous so the eyelids, beard and cheekbones follow the same curvature.
function head(f:Figure,boss:boolean,skin:string){
  const blush=mix(skin,'#bb523a',.47)
  const shadow=dye(dark,1)
  const skull:Ring[]=boss?[
    [-40,3,4,34],[-36,43,51,43],[-31,62,77,33],[-24,76,91,28],[-17,84,101,19],
    [-11,89,105,14],[-6,92,108,13],[2,95,109,14],[13,100,110,13],[24,104,110,11],
    [37,109,112,9],[48,111,113,7],[59,112,116,4],[68,111,116,3],[75,110,116,2],
    [84,109,116,0],[94,108,115,-1],[106,106,113,-2],[115,106,113,-2],
    [124,107,114,-2],[132,108,116,-2],[142,109,118,-2],[152,111,119,-2],
    [163,111,119,-3],[175,110,118,-4],[189,107,114,-5],[201,102,108,-6],
    [215,94,101,-7],[228,82,90,-8],[239,68,76,-8],[248,50,58,-8],
    [254,32,38,-8],[257,15,17,-8],[258,1,1,-8],
  ]:[
    [-53,1,2,78],[-50,18,21,76],[-44,33,36,72],[-37,45,52,62],[-32,51,65,52],
    [-26,58,73,46],[-21,64,78,43],[-15,71,84,38],[-8,79,92,29],[-1,84,96,24],
    [7,88,99,20],[13,92,102,16],[21,96,105,12],[28,97,107,10],[38,99,109,8],
    [46,99,110,7],[54,100,110,6],[62,102,111,5],[71,104,112,4],[81,106,113,3],
    [90,106,114,2],[100,106,115,1],[114,106,114,0],[126,107,114,0],[137,108,116,0],
    [151,108,117,-1],[176,107,117,-3],[199,102,112,-4],[222,91,102,-4],
    [241,68,78,-5],[254,35,39,-4],[257,1,1,-4],
  ]
  f.joint=1
  const first=f.count
  f.loft(skull,skin,headSides,(v,c,a,row)=>{
    const x=Math.abs(v.x),y=v.y,front=Math.cos(a)
    if(!boss){
      // Keep the mouth, eye centres and brow in place. Widen the temples
      // behind the hinge of the glasses and keep the cheek below it full.
      v.x*=1+.097*smooth(x,43,100)+.11*soft((y-4)/41)*smooth(x,28,69)
      v.z+=6*soft((y+25)/23)
      v.y+=10*smooth(y,147,239)-10*(1-smooth(y,-51,22))
      v.x*=1-.075*soft((y-130)/36)*smooth(x,70,108)-.115*smooth(y,173,242)
      v.z-=8*smooth(y,175,236)*front
      const grain=Math.sin(a*73+row*2.43)*Math.cos(row*1.7-a*5)
      // At the near temple the side part turns sharply up above the hinge.
      const edge=84+65*smooth(front,.28,.62)+61*smooth(front,.55,.71)-9*v.x/115
      const roots=smooth(y+4*grain,edge-12,edge+9)
      c.lerp(shadow,roots*Math.min(.994,.74+.26*smooth(y,94,172)+.043*grain))
    }
    if(front<=0){c.multiplyScalar(.83);return}
    const cheek=soft((x-71)/28)*soft((y-79)/24)
    v.z+=10*cheek+20*soft(x/14)*soft((y-96)/34)-6*soft((x-46)/25)*soft((y-115)/12)
    if(boss){
      const brow=soft((x-42)/35)*soft((y-127-.35*x)/14)
      const frown=soft((x-10)/5)*soft((y-151)/18)
      const fold=soft((x-53+.48*(y-42))/6)*soft((y-47)/27)
      const jowl=soft((x-76)/23)*soft((y-33)/40)
      const chin=soft(x/41)*soft((y-6)/18)
      const crease=soft(x/65)*soft((y+14-16*(x/75)**2)/5)
      v.x*=1+.076*soft((y-13)/45)*smooth(x,48,90)
      v.z+=14*brow-6*frown-5*fold+13*jowl+19*chin-5*crease
      const dome=soft((v.x+34)/52)*soft((y-208)/37)
      c.multiplyScalar(1+.26*dome-.18*frown-.13*fold-.27*crease-.075*soft((y-110)/16))
    }else{
      const smile=soft((x-64)/23)*soft((y-57)/21)
      v.z+=8*smile+7*soft(x/48)*soft((y-24)/30)-4*soft((x-51)/10)*soft((y-26)/18)
      c.lerp(blush,.32*smile)
    }
    c.lerp(blush,.42*cheek+.38*soft((x-46)/28)*soft((y-115)/16))
  })
  f.sweep([[0,55,116,8,7],[0,60,130,16,14],[0,67,137,boss?19:18,16],
    [0,75,135,17,15],[0,93,126,11,12],[0,121,115,9,10],[0,135,106,1]],mix(skin,blush,.19),20)
  for(const s of [-1,1]){
    const ear=s*(boss?116:119)
    f.oval(ear,86,-2,17,33,19,skin,12)
    f.oval(ear+s*6,88,12,8,17,5,blush,12)
    f.oval(ear+s*7,89,16,5,9,3,dye(blush,.6))
    f.oval(15*s,64,127,11,7,11,mix(skin,blush,.24),16)
    f.oval(15*s,60,135,5,2,3,'#733631')
  }
  return (geometry:BufferGeometry,material:Material)=>{
    if(!boss)dealerBeard(geometry,material,first,skull)
  }
}

function eyes(f:Figure,boss:boolean,skin:string){
  const tone=dye(skin,.62)
  for(const s of [-1,1]){
    const upper:Point[]=[],lower:Point[]=[],middle:Point[]=[]
    for(let i=-6;i<=6;i++){
      const u=i/6,x=s*(46+u*(boss?24:23)),z=(boss?120:123)-.0043*x*x,curve=(1-u*u)**.67
      const y=114+(boss?u*3.8:-1.3*u)
      upper.push([x,y+(boss?7.3:8.2)*curve,z]);lower.push([x,y-(boss?8:6.1)*curve,z])
      middle.push([x,y,z+1])
    }
    f.sclera=true;f.joint=4
    f.strip(upper,middle,'#f9e6d5');f.strip(middle,lower,'#fff4e7')
    f.sclera=false;f.joint=1
    f.sweep(upper.map(([x,y,z])=>[x,y,z+1,boss?2.6:2]),'#552e27',6,[0,1,0])
    f.sweep(lower.map(([x,y,z])=>[x,y-1,z-1,1.6]),tone,6,[0,1,0])
    if(boss){
      const brow:Sweep[]=[[7*s,127,131,1],[15*s,130,133,6],[30*s,139,134,7],
        [48*s,146,125,7],[62*s,148,115,5],[75*s,144,98,3],[89*s,135,76,.5]]
      f.sweep(brow.map(([x,y,z,r])=>[x,y+4,z-10,r*1.82]),dye(skin,.87),12,[0,1,0])
      f.sweep(brow,'#49312d',10,[0,1,0])
      // Lids, the crease over the bridge of the nose and the cheek folds.
      f.sweep([[23*s,100,112,.4],[33*s,96,112,1.3],[45*s,95,110,1.7],[56*s,97,105,1.5],
        [67*s,101,97,1.1],[77*s,109,87,.2]],tone,7,[0,1,0])
      f.sweep([[10*s,127,132,1.2],[9*s,146,123,2],[18*s,161,120,1],[23*s,175,113,.3]],tone,6)
      f.sweep([[26*s,64,126,.8],[43*s,55,120,2],[54*s,36,110,2.5],[57*s,12,109,.3]],tone,7)
      f.sweep([[38*s,70,115,.5],[53*s,56,108,3],[65*s,29,100,4],[69*s,12,91,.4]],skin,9)
    }else{
      const brow:Sweep[]=[[12*s,140,120,2],[23*s,144,120,5],[42*s,148,114,5.6],
        [57*s,148,107,5],[72*s,144,97,3.4],[88*s,136,76,.5]]
      f.sweep(brow,'#362323',9,[0,1,0])
      f.sweep([[34*s,103,116,.4],[48*s,101,113,1.2],[62*s,102,105,.6]],tone,6)
    }
  }
}

function glasses(f:Figure){
  // Flat black acetate across the brow, fine lower rims and silver hinges.
  const ink='#14141d',silver='#decfbc'
  for(const s of [-1,1]){
    const rim:Sweep[]=[]
    const corner=(x:number)=>Math.sign(x)*Math.pow(Math.abs(x),.5)
    for(let i=0;i<=32;i++){
      const a=tau*i/32,dy=corner(Math.sin(a))
      const x=s*(51+(40+4*dy)*corner(Math.cos(a))+2*dy)
      rim.push([x,108+25*dy,141-.0031*x*x,3+.97*dy])
    }
    f.sweep(rim,ink,8,[0,0,1])
    f.sweep([[87*s,128,123,4],[95*s,127,116,5],[115*s,125,89,6],[116*s,123,48,5],[115*s,112,-16,3]],ink,8)
    f.sweep([[96*s,129,120,2],[108*s,128,108,3],[119*s,125,90,3],[121*s,124,66,2]],silver,8)
    f.sweep([[118*s,128,88,1],[119*s,126,52,1],[119*s,121,41,1],[118*s,120,84,1]],silver,5)
  }
  f.sweep([[-24,132,139,4],[-12,127,143,5],[0,126,144,5],[12,127,143,5],[24,132,139,4]],ink,8,[0,1,0])
}

function smile(f:Figure,skin:string){
  const top:Point[]=[],bottom:Point[]=[]
  const arc=(u:number):Point=>[48*u,26+7*u*u,131-14*u*u]
  for(let j=-16;j<=16;j++){
    const u=j/16,[x,y,z]=arc(u)
    top.push([x,y+5*(1-u*u),z]);bottom.push([x,y-18*(1-u*u),z])
  }
  f.strip(top,bottom,'#5b241f')
  const lip=mix(skin,'#9e1b29',.63)
  f.sweep(top.map(([x,y,z])=>[x,y+2,z,1+3.6*(1-(x/48)**2)]),lip,7,[0,1,0])
  f.sweep(bottom.map(([x,y,z])=>[x,y-2,z,1+4.5*(1-(x/48)**2)]),mix(lip,skin,.21),8,[0,1,0])
  for(const s of [-1,1]){
    const edges=[0,.23,.44,.64,.8,.89]
    for(let i=0;i<edges.length-1;i++){
      const gum:Point[]=[],tooth:Point[]=[]
      for(let n=0;n<=4;n++){
        const u=edges[i]+(edges[i+1]-edges[i])*(.016+n*.242)
        const [x,y,z]=arc(s*u),tip=(n-2)**2/4
        gum.push([x,y+1,z+.7])
        tooth.push([x,y-14*(1-u*u)+2*tip,z+1.2-.6*tip])
      }
      f.strip(gum,tooth,dye('#fff4d9',1-.065*i))
    }
    f.sweep([[-2*s,42,132,3],[12*s,46,131,6],[23*s,47,128,6.2],[32*s,46,124,6],
      [42*s,41,118,5.4],[50*s,34,113,5],[54*s,25,108,4.8],[55*s,14,103,2]],'#412925',11,[0,1,0])
    f.sweep([[24*s,61,125,.5],[44*s,51,114,2],[55*s,37,106,1.2],[58*s,25,101,.5]],dye(skin,.58),7)
  }
}

function hair(f:Figure){
  const sheen=dye('#817580',1)
  // The short cut is coloured into the scalp. Only the longer crest and the
  // swept groups need separate volume. Sink the rim inside the skull.
  f.loft([[126,102,100,-6],[153,113,109,-6],[179,118,113,-6],[199,114,111,-6],
    [216,104,108,-6],[234,95,104,-6],[251,82,92,-6],[261,65,77,-9],
    [267,44,54,-11],[271,24,28,-11],[272,1,1,-11]],'#2a2221',72,(v,c,a,j)=>{
    const front=smooth(Math.cos(a),.53,.96),s=v.x/119
    const raise=[84,65,51,38,27,11,4][j]??0
    v.y+=raise*front-8*s*smooth(v.y,158,238)
    v.x-=5*smooth(v.y,216,270)
    if(v.x<0)v.x+=7*smooth(-v.x,41,101)*smooth(v.y,177,223)
    v.y-=9*smooth(v.y,199,269)
    c.multiplyScalar(1+.18*Math.cos(a*43+j*.83)+1.85*soft((v.y-161)/22)*soft((v.x+104)/22))
  })
  // Arc from the part into a heavier wave at the far temple. The fine
  // highlights follow the bend of each lock instead of forming a flat cap.
  for(let i=0;i<8;i++){
    const h=i/7
    const guide:[number,number,number,number,number][]=[
      [-81-h*9,190+20*h,68-51*h,1,1],
      [-78-h*12,217+10*h,81-60*h,13,10],
      [-53-h*21,239+16*h,99-66*h,16,15],
      [-26-h*28,241+36*h,110-78*h,16,14],
      [3-h*21,235+42*h,115-73*h,16,14],
      [28-h*18,223+53*h,115-70*h,14,14],
      [54-h*8,215+52*h,105-69*h,15,13],
      [78-h*6,209+42*h,88-71*h,16,13],
      [99-h*4,193+36*h,65-73*h,15,11],
      [111,171+28*h,42-76*h,11,9],[113,145+22*h,21-74*h,2,2],
    ]
    for(const k of guide){
      k[0]+=10*smooth(k[1],167,246)*smooth(k[0],-62,50)
      k[1]+=6*smooth(k[0],-42,31)-23*smooth(k[1],166,278)
      k[1]+=9*soft((k[0]+21)/39)*smooth(k[1],198,245)-6*soft((k[0]-39)/31)
    }
    // Subdivide the guide, including its width, so the wave turns smoothly
    // into the side part even when the host turns to follow the ball.
    const wave:Sweep[]=[guide[0]]
    for(let j=1;j<guide.length-1;j++){
      const p=guide[j-1],q=guide[j],r=guide[j+1]
      wave.push(q.map((v,k)=>.75*v+.25*p[k]) as Sweep,
        q.map((v,k)=>.75*v+.25*r[k]) as Sweep)
    }
    wave.push(guide[guide.length-1])
    f.sweep(wave,dye('#312a2d',.95+.22*(i%3)),14,[0,1,0],(v,c,a,j)=>{
      // A painted ribbon of cool light follows the sweep of the quiff.
      const glint=soft((v.x+36-8*h)/32)+.72*soft((v.x-81+9*h)/22)
      const ridge=.5+.5*Math.sin(a*5+j*.32)
      c.multiplyScalar(.69+.39*ridge)
      c.lerp(sheen,(.11+.49*ridge)*glint*smooth(v.y,196,242))
    })
  }
}

function scowl(f:Figure,skin:string){
  const seam:Sweep[]=[],lip:Sweep[]=[]
  for(let j=-10;j<=10;j++){
    const u=j/10,x=u*43,y=40-13*u*u,z=129-11*u*u
    seam.push([x,y,z+1,2.7-1.2*u*u])
    lip.push([x,y-5,z+.4,4*(1-u*u)+.5])
  }
  f.sweep(lip,mix(skin,'#af5147',.51),9,[0,1,0])
  f.sweep(seam,'#5e2b24',8,[0,1,0])
  f.sweep([[-30,21,130,.1],[0,22,136,2],[30,21,130,.1]],dye(skin,.56),6,[0,1,0])
}

export function casinoFace(f:Figure,boss:boolean,skin:string){
  const finishSkin=head(f,boss,skin)
  eyes(f,boss,skin)
  if(boss)scowl(f,skin)
  else{
    glasses(f)
    smile(f,skin)
    hair(f)
  }
  return finishSkin
}

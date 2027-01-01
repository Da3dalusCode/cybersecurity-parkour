import { Vector3 } from 'three';
import type { Side } from './model';
import { Tailor, blend, chain, type Point, type Sample, type Skin } from './modelMesh';

const wool = 0x8793d1, chino = 0x2f385c;
const skin = 0xf9b08a;
const leather = 0x844733, welt = 0x9e6540, coffee = 0x37241e;

export function addWardrobe(m: Tailor) {
  sweater(m);
  for (const side of ['left', 'right'] as const) {
    const s = side === 'left' ? 1 : -1;
    m.finishType = 'twill';
    trousers(m, side, s);
    m.finishType = 'leather';
    brogues(m, side, s * .098);
  }
  m.finishType = 'twill';
  waistband(m);
}

// Hand-painted bend strength on the outside of each joint. The inside of
// a bend can compress while the knuckle, elbow or knee keeps its volume.
function roundJoint(weights: Skin, parent: string, child: string, strength: number): Skin {
  if (typeof weights === 'string' || !weights[child] || !weights[parent]) return weights;
  const share=Math.min(weights[parent],weights[child])*strength;
  return {
    ...weights, [parent]:weights[parent]-share, [child]:weights[child]-share,
    [child+'Bend']:2*share,
  };
}

type Turn = [y:number, rx:number, rz:number, color:number];

// The waistband and pushed-up cuffs are folded back on themselves. Model the
// rounded edges and shadow under the returns, then shade ribs along the wales.
function ribbing(m: Tailor, rows: Turn[], x: number, z: number, skin: Sample) {
  m.finishType='rib';
  const n=x?24:48, count=x?36:116;
  let prev:number[]=[];
  rows.forEach(([y,rx,rz,tint],j)=>{
    const row:number[]=[];
    for(let i=0;i<=n;i++){
      const t=i*Math.PI*2/n;
      const tension=x ? .004*Math.sin(t+.82*x) : .009*Math.sin(t*2+.57)+.003*Math.sin(t);
      const p:Point=[x+rx*Math.sin(t),y+tension,z+rz*Math.cos(t)];
      row.push(m.point(p,tint,skin(p,t,j),i*count/n,y*80));
    }
    if(j) m.strip(prev,row,'skin');
    prev=row;
  });
  m.finishType='knit';
}

function sweater(m: Tailor) {
  // The sleeve head shares an armhole with the front and back panels. A separate
  // UV seam follows this curve, but positions and weights agree at every vertex.
  const centre = chain([[.957,'hips'], [1.07,'spine'], [1.23,'spine','chest',.68], [1.31,'chest']]);
  const follow: Sample = ([x,y]) => {
    if (y <= 1.275 || Math.abs(x) <= .065) return centre(y);
    const side = x > 0 ? 'left' : 'right';
    const k = Math.min(1,(Math.abs(x)-.065)*9.4);
    const clavicle = k*Math.min(.81,(y-1.275)*6.6);
    return blend('chest',side+'Shoulder',clavicle);
  };
  // Pullover pattern in the bind pose. Each row is centre height, half-width,
  // front depth, cutout half-depth, side height and longitudinal offset.
  const pattern = [
    [.997,.168,.119,0,.999,.001],[1.007,.183,.138,0,1.009,-.004],
    [1.034,.202,.153,0,1.034,-.004],[1.068,.184,.133,0,1.067,-.002],
    [1.107,.194,.147,0,1.118,.001],[1.191,.177,.13,0,1.206,.003],
    [1.27,.188,.127,0,1.262,-.003], [1.315,.183,.13,.053,1.308,-.004],
    [1.345,.182,.13,.077,1.344,-.005], [1.381,.181,.124,.084,1.379,-.006],
    [1.415,.188,.113,.075,1.41,-.008], [1.449,.19,.095,.048,1.437,-.01],
    [1.506,.184,0,0,1.449,-.011],
  ];
  const cutout:Point[]=[];
  for (const dir of [1,-1]) {
    let last: number[] = [];
    pattern.forEach(([y,rx,rz,hole,outer,offset], j) => {
      const row: number[] = [];
      for(let i=-6;i<=6;i++){
        const t=i*Math.PI/12;
        const normalized = Math.cos(t);
        const halfAngle = j<7 || !rz ? Math.PI/2 : Math.acos(hole/rz);
        const dx = Math.sin(i*halfAngle/6) / Math.sin(halfAngle);
        const p: Point = [rx*dx,outer+(y-outer)*normalized,offset+dir*rz*Math.cos(i*halfAngle/6)];
        if (j===12) p[1]=outer+(y-outer)*(1-Math.abs(dx))**1.17;
        if (j>=1 && j<=5) {
          // The fabric gathers where it meets the elastic waistband. Phase the
          // crests together so opposed folds don't invert during a twist.
          const bias = Math.sin(t*1.96+dir*.92);
          p[1]+=normalized * [0,.006,.017,.029,.04,.016][j]*bias;
          p[2]+=dir*normalized*(j===3 ? -.016 : .009)*Math.cos(4*t+dir*.3);
          p[0]+=.008*normalized*Math.sin(1.7*j+dir);
          if(dir<0) {
            const compression=Math.sin(4.2*t+.87*j);
            p[2]-=normalized*.011*compression;
            p[1]+=normalized*.01*compression;
          }
        }
        // The shoulder blades sit either side of a shallow central groove.
        if(dir<0 && j>=6 && j<=11) {
          const arc = Math.sin((j-6)*Math.PI/5);
          p[2]+=normalized*arc*(.011-.037*Math.sin(t*2.1)**2);
          p[1]-=arc*.008*Math.sin(t*3)*normalized;
        }
        if (dir<0 && j>1 && j<9) {
          // Asymmetric bias lines from the edge of each shoulder blade toward
          // the lower back. Keep the seam fixed on both sides of the shirt.
          const stress = Math.sin(t*5.7 + .63*j) * normalized;
          p[2] += .017*stress;
          p[1] += .016*stress;
        }
        if(i===6 && j>=6) cutout[dir===1 ? j-6 : 18-j] = p;
        const v=(y+.35*(p[1]-y)+Math.max(0,j-10)*.026)*72;
        let tint = j===1 ? 0x465282 : j===2 ? 0x9ea8e7 :
          j===3 && Math.cos(4*t+dir*.3)>.15 ? 0x41518b : j>=10 ? 0x929fdc : wool;
        if((j===11 && Math.abs(i)<4) || j===12 && Math.abs(i)<3) tint=0x445284;
        if(j>5 && j<9 && Math.abs(i)>=5) tint=0x35477a;
        if (dir<0 && j>6 && j<10 && Math.abs(i)===2) tint=0x8698d8;
        if (dir<0 && j===8 && i===0) tint=0x5e709e;
        if (j<6 && j>1 && Math.sin(t*6+.63*j)>.72) tint=0x5b6a9f;
        row.push(m.point(p,tint,follow(p,0,j),i*3.14,v));
      }
      if(last.length) m.strip(last,row,'knit');
      last=row;
    });
  }
  for (const side of ['left','right'] as const) sleeve(m,side,cutout,follow);
  ribbing(m,[
    [.97,.16,.12,0x131c34],[.965,.179,.132,0x131d34],
    [.968,.182,.139,0x27345b],[.974,.183,.139,0x293758],
    [.998,.184,.14,0x263458],[1.006,.186,.142,0x151f3b],
    [1.018,.179,.137,0x121b31],
  ],0,-.006,follow);

  // Neck flares into both trapezius muscles. Darker vertices under the jaw and
  // within the collar give the head a contact shadow in the wide follow camera.
  m.finishType='face';
  // Front and back depths are independent. Continue the throat into the chest
  // through the open polo, with one surface and the same normals all the way up.
  const neck = [
    [1.396,.082,.067,.103,0xb16b52], [1.421,.077,.065,.114,0xca825f],
    [1.437,.071,.064,.108,0xd9906e], [1.457,.064,.064,.092,0xe19875],
    [1.477,.060,.065,.071,0xe59979], [1.499,.056,.067,.061,0xe59b7e],
    [1.522,.054,.068,.058,0xe59679], [1.546,.056,.069,.059,0xdb896c],
    [1.565,.058,.068,.061,0xc87a60], [1.604,.056,.06,.059,0xbd7057],
  ];
  const throat=chain([[1.438,'chest'],[1.47,'chest','neck',.39],
    [1.504,'neck'],[1.555,'neck','head',.62],[1.601,'head']]);
  let last: number[]=[];
  for(const [y,rx,back,front,tint] of neck) {
    const row: number[]=[];
    for(let i=0;i<=32;i++){
      const a=i*Math.PI/16;
      const f=Math.cos(a);
      const tendon=Math.exp(-((Math.abs(f)-.83)**2)/.019);
      const lift=tendon*.0025*Math.max(0,1-Math.abs(y-1.475)/.061);
      const p:Point=[rx*Math.sin(a),y,f*(f>0?front+lift:back)];
      row.push(m.point(p,tint,throat(y)));
    }
    if(last.length) m.strip(last,row,'skin');
    last=row;
  }

  // Open quarter zip, with the pink polo visible between two standing collar points.
  m.finishType='knit';
  const collarBind: Sample = ([,y,z]) => {
    const nape = Math.min(1,Math.max(0,(.047-z)/.11));
    return blend('chest','neck',Math.min(.74,Math.max(0,(y-1.452)/.13))*nape);
  };
  const zip: Point[] = [[0,1.221,.132],[0,1.265,.13],[0,1.315,.13],[0,1.357,.127]];
  m.cord(zip, .005, 0x101b31, follow);
  m.cord([[.008,1.316,.138],[.005,1.329,.138],[0,1.351,.134]],
    [.006,.0075,.0045],0xb26738,follow,4);
  m.oval([0,1.356,.134],[.007,.007,.006],0xddbc86,'chest',8,4);
  for (const s of [1, -1]) {
    const ordered: Point[] = [
      [0,1.351,.128], [s*.038,1.4,.12], [s*.087,1.452,.09],
      [s*.091,1.503,.06], [s*.093,1.517,.031],
      [s*.1,1.525,-.019], [s*.081,1.533,-.073],
      [s*.041,1.539,-.097], [0,1.542,-.107],
    ];
    const bottom: Point[] = [
      [0,1.343,.124], [s*.03,1.391,.1], [s*.07,1.411,.097],
      [s*.094,1.435,.055], [s*.103,1.431,.021],
      [s*.103,1.433,-.016], [s*.086,1.439,-.064],
      [s*.043,1.445,-.094], [0,1.446,-.106],
    ];
    const collar = (path: Point[], tint: number) => path.map((p,i) =>
      m.point(p,tint,collarBind(p,0,i),i*3.6,p[1]*68));
    const fold: Point[] = ordered.map(([x,y,z],i)=>[
      (x+bottom[i][0])*(i<4?.51:.502),(y+bottom[i][1])*.5,
      (z+bottom[i][2])*(i<4?.515:.48),
    ]);
    const edge=collar(fold,0x425388);
    const rolled=ordered.map(([x,y,z],i):Point=>[
      i<4 ? x : x*1.03, y-(i<4?.002:.013), i<4 ? z : z*1.05,
    ]);
    const turn=collar(rolled,0x929fd6);
    m.strip(collar(bottom,0x2d3860),edge,'knit');
    m.strip(edge,turn,'knit');
    m.strip(turn,collar(ordered,0x7683bf),'knit');
    m.cord(ordered,[.003,.003,.004,.004,.003,.003,.003,.003,.003],0x182744,collarBind);
    const weltLine:Point[] = ordered.slice(2).map(([x,y,z])=>[1.017*x,y-.007,1.023*z]);
    m.cord(weltLine,.00185,0x7a88a9,collarBind,5);
    // The exposed brass chain stops where the zipper tape folds under
    // the collar. Bind each tooth to its own point on the curved edge.
    m.finishType='frames';
    for(let i=0;i<19;i++){
      const segment=i<8?0:i<16?1:2;
      const t=(i%8+.5)/8;
      const [x,y,z]=ordered[segment].map((a,j)=>a+(ordered[segment+1][j]-a)*t)
      m.cord([[x-s*.0009,y+.001,z+.0027],[x+s*.0026,y-.0014,z+.0032]],
        .00158,0xbca98f,collarBind,4);
    }
    // Each half of the open polo rolls out from behind the neck and back
    // beneath the sweater. The dark outside edge is the shadow under the zip.
    m.finishType='leather';
    const rows = [
      // height, opening, outer, inside depth, outside depth
      [1.347,0,.004,.127,.124],
      [1.373,0,.019,.128,.124],
      [1.395,0,.037,.126,.12],
      [1.414,0,.054,.121,.112],
      [1.431,.009,.067,.117,.105],
      [1.45,.019,.085,.109,.094],
      [1.471,.03,.088,.091,.077],
      [1.49,.045,.082,.068,.049],
      [1.499,.057,.071,.038,.023],
    ];
    let previous:number[]=[];
    for(const [y,inner,outer,inside,outside] of rows){
      const strip:number[]=[];
      for(let j=0;j<=6;j++) {
        const t=j/6;
        const roll=Math.sin(t*Math.PI);
        const x=inner+(outer-inner)*t;
        const raised=.003*roll+.002*Math.sin(t*Math.PI*2);
        const z=inside+(outside-inside)*t+raised;
        const shade=[0xbf8d88,0xe9b9ae,0xdcaaa4,0xd19b9a,0xc49390,0xb7817d,0x9e696d][j];
        strip.push(m.point([s*x,y,z],shade,'chest'));
      }
      if(previous.length) m.strip(previous,strip,'skin');
      previous=strip;
    }
    // A thick curved return gives the folded collar a rounded edge, shaded
    // underside and two slightly different tips.
    const points:Point[][]=[
      [[.056,1.501,.019],[.066,1.502,.022],[.078,1.494,.017]],
      [[.042,1.494,.058],[.062,1.501,.063],[.079,1.491,.051]],
      [[.031,1.478,.088],[.052,1.486,.092],[.081,1.477,.081]],
      [[.034,1.461,.109],[.052,1.465,.114],[.076,1.459,.098]],
      [[.04,1.442,.12],[.051,1.445,.122],[.064,1.444,.115]],
      [[.046,1.429+s*.004,.121],[.048,1.429+s*.004,.122],[.051,1.429+s*.004,.12]],
    ];
    previous=[];
    for(const [a,b,c] of points) {
      const row:number[]=[];
      for(let i=0;i<=6;i++){
        const t=i/6;
        const value=(k:number)=>(1-t)**2*a[k]+2*t*(1-t)*b[k]+t*t*c[k];
        const color=[0xba827e,0xe0aaa2,0xe4b1a7,0xe1afa8,0xdaa09e,0xcf9791,0xbc8382][i];
        row.push(m.point([s*value(0),value(1),value(2)+.003],color,'chest'));
      }
      if(previous.length) m.strip(previous,row,'skin');
      previous=row;
    }
    m.finishType='knit';
  }
  m.oval([0,1.398,.128],[.004,.004,.003],0xffeee4,'chest',8,5);
}

function sleeve(m: Tailor, side: Side, cutout: Point[], follow: Sample) {
  const s = side==='left' ? 1 : -1;
  const fore = side+'Forearm', upper = side+'UpperArm', shoulder = side+'Shoulder';
  const x=.223*s;
  const ease = chain([
    [1.015,fore], [1.068,fore,upper,.19], [1.10,fore,upper,.50],
    [1.135,fore,upper,.8], [1.176,upper],
  ]);
  ribbing(m,[
    [.945,.032,.036,0x101935],[.941,.042,.046,0x172443],
    [.944,.045,.048,0x283658],[.962,.047,.05,0x2a385d],
    [.984,.051,.055,0x1d2a49],[.992,.048,.051,0x111a34],
  ],x,.001,()=>fore);
  const shape = [
    [.977,.044,.047,0],[.986,.054,.055,0],[1.003,.058,.06,.001],
    [1.023,.052,.057,.003],[1.037,.062,.065,.002],[1.054,.062,.066,.001],
    [1.079,.056,.061,-.003],[1.103,.059,.067,-.005],[1.135,.056,.061,-.002],
    [1.18,.062,.067,.002],[1.226,.065,.072,.003],[1.249,.064,.072,0],
  ];
  let last:number[]=[];
  shape.forEach(([y,rx,rz,z],j)=>{
    const row:number[]=[];
    for(let i=0;i<=12;i++){
      const t=i*Math.PI/6;
      const x = j>8 ? .223-(j-8)*.002 : .223;
      const p:Point=[s*(x-rx*Math.cos(t)),y,z+rz*Math.sin(t)];
      if(j>=2 && j<=9) {
        // Spiral compression wrinkles fade from the inner elbow to the
        // stretched outside of the joint. The cuff bunches independently.
        const inside=.52+.48*Math.sin(t);
        const bias=Math.sin(t+s*.86+j*.52);
        const ridge=j===2 || j===5 || j===7 || j===9;
        const amplitude=j<4 ? .006 : .004+.008*inside;
        const depth=(ridge ? .93 : -.68)*amplitude;
        p[1]+=(j<5 ? .011 : .018)*bias+.006*Math.sin(2*t+j*.65);
        p[2]+=depth*Math.sin(t)+.004*Math.sin(3*t+j*.47);
        p[0]-=s*depth*Math.cos(t)+s*.004*Math.sin(3*t+j*1.2);
      }
      const color = j===3 || j===6 || j===8 ? 0x566a9f :
        j===2 || j===5 || j===7 ? 0x8899d4 : wool;
      const radial=roundJoint(ease(p[1]),upper,fore,.61-.35*Math.sin(t));
      row.push(m.point(p,color,radial,128+i*2.26,(.65*y+.35*p[1])*73));
    }
    if(last.length) m.strip(last,row,'knit');
    last=row;
  });

  const top = [
    [.16,1.254,0], [.167,1.277,.043], [.188,1.302,.067], [.223,1.32,.076],
    [.257,1.335,.067], [.279,1.348,.043], [.287,1.36,0],
  ];
  const ridge = [
    [.167,1.258,0], [.175,1.291,.047], [.192,1.319,.074], [.217,1.366,.086],
    [.248,1.383,.074], [.268,1.397,.045], [.276,1.409,0],
  ];
  const cap = [
    [.178,1.26,0], [.17,1.299,.049], [.183,1.334,.075], [.202,1.379,.088],
    [.214,1.406,.076], [.231,1.426,.045], [.237,1.438,0],
  ];
  for(const rowAt of [top,ridge,cap,cutout]) {
    const row:number[]=[];
    for(let i=0;i<=12;i++){
      const u = Math.min(i,12-i);
      const final = rowAt===cutout;
      const [x,y,z] = final ? cutout[i] : rowAt[u];
      const p:Point = [s*x,y,final ? z : z*Math.sign(6-i)-.005];
      const w = rowAt===top ? .065 : rowAt===cap ? .76 : .42;
      const bind = final ? follow(p,0,0) : roundJoint(blend(upper,shoulder,w),shoulder,upper,.89);
      const tone = u<2 ? 0x293960 : rowAt===cap ? 0x6b79a9 : wool;
      const slack=final ? .06 : rowAt===cap ? .029 : rowAt===ridge ? .01 : 0;
      row.push(m.point(p,tone,bind,128+i*2.26,(y+slack)*73));
    }
    m.strip(last,row,'knit');
    last=row;
  }
}

export function addHand(m: Tailor, side: Side, at: Record<string, Point>) {
  const s = side === 'left' ? 1 : -1;
  const x = s * .223;
  m.finishType = 'face';
  const hand = side + 'Hand', fore = side + 'Forearm';
  m.loft([
    [.742,.012,.029,.002,x], [.751,.018,.043,.001,x],
    [.765,.021,.046,.001,x],[.784,.021,.043,.003,x],
    [.808,.022,.038,.005,x],[.829,.022,.03,0,x],
    [.848,.026,.032,0,x],[.871,.029,.034,0,x],
    [.901,.033,.0385,.001,x],[.929,.036,.041,.002,x],
    [.948,.039,.043,.002,x],[.976,.042,.044,.002,x],
  ], 16, skin, ([,y])=>blend(hand,fore,(y-.817)/.039), (p,t,j)=>{
    // The thenar pad faces the thumb. Round the leading edge into the curled
    // fingers and taper the opposite side to meet the little finger.
    const pad=Math.max(0,-s*Math.sin(t))*Math.max(0,Math.cos(t));
    p[0]-=s*.023*pad*(1-Math.min(1,Math.abs(j-3)/3));
    if (j<3) p[1]+=(j===0 ? .009 : .006)*Math.max(0,-Math.cos(t));
    if (j>=6) {
      const relief=Math.sin(t*3+1.5*s)*Math.min(1,(j-6)/3);
      p[0]+=.002*relief;
      p[2]-=.0025*relief;
    }
  },true);
  for (const name of ['Index','Middle','Ring','Pinky','Thumb']) {
    const thumb = name === 'Thumb';
    const a = side + name + '1', b = side + name + '2', c = side + name + '3';
    const [px,py,pz] = at[a];
    const [tx,ty,tz] = at[c];
    const end: Point = thumb ? [s*.19, .742, .061] : [tx,ty - (py - ty)/3,tz];
    const mid = (v: Point, w: Point): Point => [(v[0]+w[0])/2,(v[1]+w[1])/2,(v[2]+w[2])/2];
    const rad = thumb ? .014 : name === 'Pinky' ? .0092 : .0105;
    const tip=mid(at[c],end);
    const round=mid(tip,end);
    const paths: Point[] = [[px,py+.015,pz], at[a], mid(at[a],at[b]), at[b],
      mid(at[b],at[c]), at[c], tip, round, mid(round,end), end];
    const weight=[hand, blend(hand,a,.55), a, blend(a,b,.5), b, blend(b,c,.5), c,c,c,c];
    const forward=new Vector3(), dorsal=new Vector3(), tangent=new Vector3();
    let previous:number[]=[];
    for(let j=0;j<paths.length;j++) {
      const base=new Vector3(...paths[j]);
      const before=new Vector3(...paths[Math.max(0,j-1)]);
      const after=new Vector3(...paths[Math.min(paths.length-1,j+1)]);
      forward.copy(after).sub(before).normalize();
      dorsal.set(s,0,thumb ? 1.4 : 0);
      tangent.crossVectors(forward,dorsal).normalize();
      dorsal.crossVectors(tangent,forward).normalize();
      const r=rad*[1.08,1.14,.99,1.06,.9,.93,.88,.8,.6,.1][j];
      const row:number[]=[];
      for(let i=-5;i<=5;i++) {
        const t=i*Math.PI/5;
        const nail=j>=6 && j<9 && Math.abs(i)<2;
        const p=base.clone().addScaledVector(tangent,Math.sin(t)*r*.98)
          .addScaledVector(dorsal,Math.cos(t)*r+(nail ? .00045 : 0)).toArray() as Point;
        const color=nail ? 0xffc7a8 : j===3 && Math.abs(i)>3 ? 0xe1906d :
          j===1 || j>=7 ? 0xffac85 : skin;
        row.push(m.point(p,color,weight[j]));
      }
      if(j) m.strip(previous,row,'skin');
      previous=row;
    }
    for(let i=1;i<previous.length-2;i++)m.triangle(previous[0],previous[i],previous[i+1]);
  }
}

function trousers(m: Tailor, side: Side, s: number) {
  const leg=side+'Shin', thigh=side+'Thigh';
  const bend=chain([
    [.427,leg], [.472,leg,thigh,.16], [.51,leg,thigh,.5],
    [.548,thigh,leg,.16], [.593,thigh], [.76,thigh], [.815,thigh,'hips',.14],
    [.878,thigh,'hips',.37], [.927,thigh,'hips',.66], [.973,'hips'],
  ]);
  // Use identical weights down the centre seam. Each half of the seat then
  // follows the nearest hip, gradually decoupling from the other leg.
  const bind: Sample = ([x,y,z]) => {
    if(y<=.76) return roundJoint(bend(y),thigh,leg,Math.min(.96,Math.max(.18,.58+z*5.9)));
    const local = bend(y);
    const weight = typeof local==='string' ? 0 : local[thigh] ?? 0;
    // Looser seat fabric drapes from the waistband, not the lifting knee.
    const taper = Math.max(0,1-Math.abs(y-.882)/.122);
    const t = weight*(1-Math.max(0,-z)*3.4*taper);
    const k = Math.min(1,Math.abs(x)/.071);
    const follow = Math.max(.38,Math.min(1,2.5-2.4*y));
    const other = t*(1-k)*.5*follow;
    const contribution = k*t+other;
    return roundJoint({[thigh]:contribution,hips:1-other-contribution,
      [s===1 ? 'rightThigh' : 'leftThigh']:other},'hips',thigh,
      k*Math.min(.43,Math.max(.09,.33-2*z)));
  };
  const pattern = [
    // centre height, offset, width, depth, forward displacement
    [.112,.098,.058,.065,.004], [.127,.098,.062,.066,.002],
    [.151,.098,.057,.064,.002], [.179,.097,.067,.074,-.004],
    [.221,.097,.06,.067,-.004], [.317,.097,.067,.077,-.011],
    [.397,.097,.069,.076,-.009], [.443,.097,.064,.069,-.003],
    [.478,.097,.06,.067,.001], [.51,.096,.062,.069,.005],
    [.54,.095,.063,.071,.003], [.567,.094,.069,.074,.003],
    [.639,.092,.076,.085,.005], [.7,.09,.08,.092,.005],
    [.743,.089,.082,.095,.004],[.768,.088,.08,.096,.004],
    [.794,.087,.085,.098,.004],[.818,.087,.086,.103,.003],
  ];
  let last:number[]=[];
  pattern.forEach(([y,offset,rx,rz,z], j)=>{
    const row:number[]=[];
    for(let i=0;i<=16;i++){
      const a=i*Math.PI/8;
      const p:Point = [s*(offset-rx*Math.cos(a)), y, z+rz*Math.sin(a)];
      if(j<=2) p[1]+=(.007-.002*j)*Math.sin(a);
      if (j>=2 && j<=4 || j>=7 && j<=11 || j>=13) {
        const phase=(j<5 ? 1.4 : j<12 ? 2 : -.67)+s*.52;
        p[1]+= .017*Math.sin(a+phase)+.008*Math.cos(a*2+j*.91);
        const amount = Math.sin(2*a+phase+.64*j);
        const slack = j>=13 ? .48 : j>=7 ? .75 : 1;
        const fold=slack*amount*([3,7,9,11,14,16].includes(j) ? .011 : -.007);
        p[0]-= s*fold*Math.cos(a);
        p[2]+= fold*Math.sin(a);
      }
      // Pressed seams run along the grain. Cloth stacks in the hollow behind
      // the knee and just below the seat. Keep the kneecap itself smooth.
      if(j>3 && j<16 && i===4) p[2]+=.01;
      if(j>2 && j<14 && i===12) p[2]-=.007;
      const rear=Math.max(0,-Math.sin(a));
      const groove=j===8 || j===10 || j===15;
      if(j>=7 && j<12 || j>=14 && j<17) p[2]+=rear*(groove ? .01 : -.007);
      const crease = j>=13 && j<=16 && i>=4 && i<11;
      if (crease) {
        const t=(i-4)/6;
        const ridge=Math.sin(t*Math.PI);
        p[0]+=s*ridge*(j%2 ? -.004 : .005);
        p[1]-=ridge*(j===14 ? .022 : .012);
        p[2]+=ridge*(j%2 ? -.004 : .006);
      }
      const color = j===0 || i===0 || i===16 ? 0x182237 :
        (j===2 || j===4 || groove && rear>.23 || crease && j===15) ? 0x1c2741 :
        (j===3 || j===9 && rear>.5 || i===4 || i===12 || crease && j===14) ? 0x34456a : chino;
      // Side seam and pressed crease follow the cutting pattern through the bend.
      row.push(m.point(p,color,bind(p,0,0),i*3.5,y*107));
    }
    if(last.length)m.strip(last,row,'drape');
    last=row;
  });
  const inseam:Point[]=[
    [0,.84,0],[0,.847,.041],[0,.872,.089],
    [.041,.862,.102],[.086,.848,.103],[.125,.852,.087],
    [.154,.865,.06],[.172,.864,.034],[.177,.87,-.004],
    [.173,.877,-.043],[.156,.875,-.08],[.126,.871,-.105],
    [.084,.871,-.119],[.041,.865,-.116],[0,.882,-.102],
    [0,.85,-.055],[0,.84,0],
  ];
  const join = inseam.map(([x,y,z])=>{
    const p:Point=[x*s,y,z];
    return m.point(p,chino,bind(p,0,0));
  });
  m.strip(last,join,'drape');
  last=join.slice(2,15);
  for(const [y,rx,front,back] of [
    [.911,.18,.114,.139],[.95,.175,.117,.134],[.984,.17,.114,.126],[1.03,.158,.107,.113],
  ]){
    const row:number[]=[];
    for(let i=0;i<=12;i++) {
      const a=i*Math.PI/12;
      const x=rx*Math.sin(a);
      const z=Math.cos(a)*(i>6 ? back : front);
      const p:Point=[s*x, y+(i===4 ? .006 : 0), z];
      if(i>=10 && y<.95) p[2]-=.005*Math.sin((12-i)*Math.PI/3);
      if(i===12 && y<.967) p[2]+=.005;
      row.push(m.point(p,i===12 ? 0x212c44 : chino,bind(p,0,0)));
    }
    m.strip(last,row,'drape');
    last=row;
  }
  m.cord([[s*.043,.969,-.129],[s*.085,.967,-.122],[s*.119,.964,-.101],[s*.142,.961,-.078]],
    [.002,.004,.004,.002],0x192339,bind);
  m.cord([[s*.136,.988,.073],[s*.161,.959,.053],[s*.175,.919,.032],
    [s*.178,.9,.019]],.0028,0x1b263f,bind);
}

function waistband(m:Tailor) {
  // Only the lower part of the belt is visible until the shirt lifts in a turn.
  m.loft([[.979,.173,.126,-.005],[.984,.176,.128,-.005],
    [1.004,.174,.128,-.005],[1.009,.17,.124,-.005]],24,0x1a2132,'hips');
  for(const s of [-1,1]) {
    for(const a of [.56,1.8,2.66]) {
      const x=.174*Math.sin(a)*s, z=.128*Math.cos(a)-.005;
      m.cord([[x*.98,.974,z*.98],[x*1.025,.986,z*1.025],[x*1.01,1.003,z*1.01]],
        .0072,chino,'hips',4);
    }
  }
  m.cord([[-.02,1.002,.124],[-.02,.983,.125],[.02,.983,.125],[.02,1.002,.124]],
    .0021,0x8b8481,'hips',4);
}

function brogues(m: Tailor, side: Side, x: number) {
  const foot=side+'Foot', toe=side+'Toe', shin=side+'Shin';
  const flex: Sample = ([,,z]) => blend(foot,toe,(z-.099)/.058);
  m.loft([
    [.044,.03,.038,0,x], [.076,.038,.042,0,x], [.181,.043,.044,0,x],
  ], 16,0xd5cfc2,([,y])=>blend(foot,shin,(y-.058)/.06),undefined,true);

  // Transverse sections down the last (mm). The medial waist, broader ball,
  // toe spring and raised arch are visible from below on the follow camera.
  // Z, width from centre, lateral offset, sole lift, top of welt, instep.
  const last = [
    [-90,  4, 0, 3,29, 48],[-87, 21, 0, 0,29, 78],
    [-79, 37, 0, 0,29, 95],[-64, 46, 0, 0,29,103],
    [-42, 49, 0, 0,29,107],[-21, 49, 1, 0,29,108],
    [-14, 48, 1, 0,29,108],[ -9, 47, 2,11,29,109],
    [  9, 46, 4,12,29,110],[ 32, 47, 4, 7,26,110],
    [ 53, 49, 3, 2,22,107],[ 68, 52, 2, 0,20,100],
    [ 83, 55, 2, 0,19, 91],[ 99, 57, 1, 0,19, 81],
    [114, 59, 1, 0,19, 72],[124, 59, 1, 0,19, 68],
    [136, 59, 1, 0,19, 64],[153, 56, 0, 1,20, 61],
    [172, 50,-3, 4,23, 58],[184, 40,-5, 7,26, 55],
    [192, 27,-7,10,29, 50],[196, 13,-8,12,31, 44],
    [197,  4,-8,13,32, 36],
  ];
  const point=(j:number,dx:number,y:number): Point =>
    [x+(.001*(dx+Math.sign(x)*last[j][2])),.001*y,.001*last[j][0]];
  let prevTop: number[]=[],prevSole: number[]=[];
  const trim: Point[][]=[[],[]];
  const vamp=(j:number,t:number,rise=0): Point => {
    const [,width,,,bottom,height]=last[j];
    const dx=(width-2)*Math.sin(t)*(1+.17*Math.cos(t));
    const y=bottom+(height-bottom)*Math.cos(t)**.74;
    return point(j,dx,y+rise);
  };
  for (let j=0;j<last.length;j++) {
    const [z,w,,,weltY]=last[j], ground=last[j][3]+1;
    const solid=[
      [-w+2,weltY,welt],[-w,weltY-3,welt],[-w,weltY-6,0x603c2b],
      [-w,ground+2,coffee],[-w+2,ground,coffee],[-w*.53,ground,0x412e24],
      [0,ground,0x412e24],[w*.53,ground,0x412e24],[w-2,ground,coffee],
      [w,ground+2,coffee],[w,weltY-6,0x603c2b],[w,weltY-3,welt],[w-2,weltY,welt],
    ];
    const sole=solid.map(([u,y,c])=>{
      const p=point(j,u,y);
      return m.point(p,c,flex(p,0,j));
    });
    const top:number[]=[];
    for(let i=-7;i<=7;i++) {
      const p=vamp(j,i*Math.PI/14);
      const color = (i===0 && z>50 && z<114) ? 0x663321 :
        j<3 || j===last.length-1 || Math.abs(i)>=6 ? 0x6e3827 :
        j>15 && Math.abs(i)<3 ? 0x965039 : leather;
      top.push(m.point(p,color,flex(p,0,j)));
    }
    if (j) {
      m.strip(prevSole,sole);
      m.strip(prevTop,top,'drape');
    }
    if (j===0 || j===last.length-1) {
      const contour=[...sole,...top.slice().reverse()];
      for(let i=1;i<contour.length-1;i++) m.triangle(contour[0],contour[i],contour[i+1]);
    }
    prevTop=top;
    prevSole=sole;
    if(j<13) for(const sign of [-1,1]) {
      const edge=[.5,.83,1.06,1.21,1.27,1.23,1.21,1.19,1.14,1.04,.88,.66,.39][j];
      const p=vamp(j,edge*sign,1);
      trim[sign<0?0:1].push(p);
    }
  }
  for (const path of trim) m.cord(path,.00135,0x572b20,flex,4);

  // Four pairs of cream laces follow the curved upper.
  for (let i=10;i<=13;i++) {
    for (const s of [1,-1]) {
      const a=vamp(i,.49*s,1.2),b=vamp(i+1,-.49*s,1.3);
      const c=vamp(i,0,s<0?2:4.5),d=vamp(i+1,0,s<0?2:4.5);
      m.cord([a,vamp(i,.24*s,2),[c[0],(c[1]+d[1])*.5,(c[2]+d[2])*.5],
        vamp(i+1,-.24*s,2.1),b],.0022,0xf3cba6,flex);
    }
  }
  // Tread is flush with the support plane. Use inset stripes so an animated
  // toe can hinge without changing the heel's measured point of contact.
  for(const j of [2,3,4,5,11,12,13,14,15,16,17,18]) {
    const [z,w]=last[j];
    const y=last[j][3];
    const left=point(j,-w+4,y),right=point(j,w-4,y);
    const bar: Point[]=[left,[x,y*.001,(z+3)*.001],right];
    const row=bar.map(p=>m.point(p,0x2b1e18,flex(p,0,0)));
    const next=bar.map(([u,v,w])=>m.point([u,v,w+.002],0x2b1e18,flex([u,v,w],0,0)));
    m.strip(row,next);
  }
}

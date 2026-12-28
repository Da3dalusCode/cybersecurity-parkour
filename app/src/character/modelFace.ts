import { Shout } from './modelExpression';
import { blend, Tailor, type Point, type Skin, TAU } from './modelMesh';

// Measurements in millimetres. Each sculpted row follows a facial landmark from
// the centre line out to the ear. Shared vertices allow the cheek to follow the
// hinge under the lower lip without moving the glasses, ears or upper teeth.
const mm = (x: number, y: number, z: number): Point => [x/1000, y/1000, z/1000];
const skin = 0xffb299;
const hair = 0x62402e;
const black = 0x201c23;
const head = 'head';

type Section = [contour: number[], rearY: number, rearZ: number];
const sections: Section[] = [
  // Chin and mandibular angle
  [[0,1533,69, 5,1533,69, 10,1533,68, 17,1534,65, 24,1535,58, 32,1538,46,
    37,1542,37, 40,1545,29, 43,1548,22, 46,1551,15, 48,1554,9, 49,1558,5],1554,-26],
  [[0,1528,98, 8,1528,98, 16,1529,96, 23,1531,91, 30,1534,84, 37,1538,74,
    45,1541,63, 51,1544,49, 57,1548,36, 62,1553,23, 66,1559,14, 67,1562,5],1562,-38],
  [[0,1536,111, 9,1536,111, 18,1537,109, 26,1541,105, 34,1543,97, 42,1546,87,
    52,1550,75, 60,1553,61, 67,1557,45, 72,1562,27, 74,1566,16, 75,1571,5],1571,-52],
  [[0,1550,116, 10,1550,115, 20,1551,113, 27,1553,110, 35,1556,104, 43,1558,96,
    52,1562,85, 62,1568,72, 73,1569,54, 78,1572,34, 80,1576,17, 81,1580,5],1580,-62],
  // Labial fold and vermilion
  [[0,1564,114, 9,1564,114, 19,1565,113, 28,1567,111, 34,1570,108, 41,1573,103,
    51,1573,95, 65,1578,82, 75,1579,63, 81,1581,46, 84,1584,23, 85,1587,5],1586,-68],
  [[0,1578,122, 8,1578,122, 16,1579,120, 24,1580,118, 32,1583,115, 39,1587,110,
    48,1582,104, 66,1587,88, 78,1591,66, 84,1591,46, 87,1594,26, 88,1596,5],1592,-74],
  // Lower and upper edges of the mouth. Their margins converge at column 5.
  [[0,1584,124, 8,1584,124, 16,1585,122, 24,1586,120, 32,1588,116, 39,1591,111,
    46,1591,108, 64,1595,96, 80,1599,70, 86,1598,50, 89,1601,26, 90,1602,5],1599,-80],
  [[0,1585,124, 8,1585,124, 16,1586,122, 24,1587,120, 32,1589,116, 39,1591,111,
    44,1596,109, 63,1603,99, 79,1608,77, 88,1607,53, 91,1607,25, 92,1608,5],1606,-84],
  [[0,1590,125, 8,1591,125, 16,1591,123, 24,1591,121, 31,1593,116, 38,1597,111,
    45,1604,110, 60,1612,101, 80,1617,78, 90,1617,54, 94,1616,26, 95,1617,5],1617,-88],
  // Philtrum, nose base, wings and tip
  [[0,1604,124, 7,1603,125, 14,1601,122, 21,1601,120, 28,1602,116, 34,1608,114,
    43,1615,112, 59,1624,104, 81,1627,80, 92,1626,55, 96,1626,28, 97,1627,5],1627,-92],
  [[0,1609,134, 7,1611,132, 13,1611,126, 20,1612,124, 24,1613,119, 31,1616,116,
    39,1623,112, 58,1630,105, 79,1635,81, 92,1635,54, 97,1634,28, 98,1635,5],1635,-95],
  [[0,1614,144, 8,1614,141, 14,1614,134, 20,1616,132, 24,1618,125, 29,1621,117,
    39,1630,112, 55,1636,104, 75,1640,83, 91,1641,54, 97,1641,28, 98,1642,5],1641,-97],
  [[0,1624,146, 8,1623,143, 13,1621,138, 19,1623,133, 23,1624,125, 29,1630,117,
    39,1637,112, 56,1641,103, 73,1646,85, 90,1647,56, 96,1647,28, 97,1648,5],1648,-98],
  // Tear trough, eye sockets and brow ridge
  [[0,1634,141, 7,1634,139, 12,1632,131, 17,1633,123, 21,1637,118, 28,1640,114,
    40,1643,110, 54,1646,101, 70,1651,86, 89,1652,56, 96,1652,28, 97,1653,5],1653,-99],
  [[0,1647,133, 6,1647,130, 11,1645,125, 16,1645,118, 22,1646,114, 29,1647,111,
    39,1648,108, 52,1650,101, 64,1656,90, 86,1658,58, 95,1658,29, 96,1659,5],1659,-99],
  [[0,1658,126, 6,1659,124, 12,1657,118, 18,1656,115, 23,1656,110, 29,1655,108,
    40,1655,106, 51,1656,99, 63,1659,91, 84,1665,61, 94,1667,32, 96,1667,5],1667,-99],
  [[0,1670,121, 7,1669,120, 13,1667,117, 19,1665,115, 26,1666,111, 34,1668,108,
    43,1668,105, 55,1667,99, 68,1666,90, 86,1672,61, 94,1673,32, 96,1674,5],1674,-98],
  [[0,1678,119, 9,1677,119, 16,1676,118, 23,1677,116, 31,1679,114, 40,1680,112,
    50,1681,109, 63,1679,101, 75,1676,85, 88,1681,58, 95,1681,31, 96,1682,5],1682,-97],
  // Forehead and crown under the haircut
  [[0,1696,117, 10,1696,117, 19,1696,116, 29,1696,114, 38,1696,112, 47,1697,109,
    58,1697,104, 68,1696,96, 79,1694,81, 89,1696,58, 96,1697,30, 97,1698,5],1698,-94],
  [[0,1721,113, 10,1721,113, 19,1722,112, 29,1722,110, 38,1722,108, 47,1722,104,
    58,1721,97, 68,1720,90, 79,1719,76, 89,1718,55, 95,1718,30, 96,1719,5],1719,-85],
  [[0,1746,96, 10,1746,96, 19,1746,95, 29,1746,92, 38,1746,89, 47,1746,84,
    58,1746,78, 67,1746,70, 75,1746,58, 81,1746,44, 85,1746,30, 87,1746,5],1746,-70],
  [[0,1768,56, 6,1768,55, 11,1768,54, 16,1768,52, 20,1768,50, 24,1768,48,
    29,1768,44, 36,1768,39, 41,1768,33, 45,1768,26, 49,1768,17, 50,1768,5],1768,-43],
];

function bindFace(row: number, col: number, x: number): Skin {
  if (row === 6) return blend(head,'jaw',[.95,.95,.89,.7,.44,.10,0][col] ?? 0);
  if (row === 7 && col===5) return blend(head,'jaw',.1);
  if (row > 5) return head;
  const ease = Math.min(1,Math.max(0,(x-34)/55));
  const jaw = row === 5 ? [.94,.93,.9,.82,.62,.32,.14,.05][col] ?? 0 :
    [1,1,.96,.94,.91][row] * (1-ease);
  return blend(head, 'jaw', jaw);
}

// Local colour separates the glasses shadow, cheeks, folds and throat, even from
// the wide camera under diffuse office light.
function complexion(j: number, i: number) {
  if (j<2) return j===0 ? 0xb3684d : 0xe79770;
  if (j===4 && i<4) return 0xf4a074;
  if (j===5 && i<5) return 0xf6987b;
  if (j===6 && i<6) return 0xe78a6e;
  if (j===7 && i<6) return 0xd4795e;
  if (j===8 && i<5) return 0xec9271;
  if (j===10 && i<=3) return 0xe39373;
  if (j===11 && i<=2) return 0xf7a588;
  if (j===12 && i<=1) return 0xffb69a;
  if (j>=14 && j<=16 && i>=3 && i<9) return 0xf2a387;
  if (j>=19) return 0xe69a7e;
  if (i>=10) return 0xf4a789;
  return skin;
}

function face(m: Tailor, shape: Shout) {
  const centre: number[] = [];
  for (const s of [-1,1]) {
    const rows: number[][] = [];
    sections.forEach(([line, backY, backZ], j) => {
      const row: number[] = [];
      for (let i=0; i<line.length; i+=3) {
        const [x,y,z] = line.slice(i,i+3);
        const bind = bindFace(j,i/3,x);
        if(i===0 && s===1) row.push(centre[j]);
        else {
          const id=m.point(mm(x*s,y,z),complexion(j,i/3),bind);
          row.push(shape.face(id,s,j,i/3,x));
          if(!i) centre[j]=row[0];
        }
      }
      const [rx,ry,rz] = line.slice(-3);
      for (let i=1; i<=8; i++) {
        const a=i*Math.PI/16;
        // Ease the skull under the swept haircut from the exposed nape upward.
        // At ear height the tapered skull is hidden entirely inside the cut.
        const width=Math.cos(a), depth=Math.sin(a);
        const h=ry+(backY-ry)*depth;
        const under=Math.min(1,Math.max(0,(h-1564)/24))*depth;
        const v=mm(s*(rx-12*under)*width,h,rz+(backZ-rz)*depth+13*under);
        row.push(m.point(v, j<8 ? 0xd18a68 : 0xe69975, head));
      }
      if (j) {
        const from = j===7 ? 5 : 0;
        const lower = rows[j-1].slice(from), upper = row.slice(from);
        if (s<0) {lower.reverse();upper.reverse();}
        m.strip(lower,upper,'skin');
      }
      rows.push(row);
    });
    for (const row of [rows[0],rows[rows.length-1]]) {
      for (let i=1; i<row.length-1; i++) m.triangle(row[0],row[i],row[i+1]);
    }
    mouth(m,s,shape);
    ear(m, s);
    eyes(m,s,shape);
    m.cord([mm(s*9,1611,135),mm(s*14,1612,131.5),mm(s*18,1613,128.5)],
      [.0003,.0011,.0004],0xa05943,head);
  }
}

function mouth(m: Tailor,s: number,shape: Shout) {
  // The tooth arch is fixed to the skull and occluded by the lower lip at rest.
  // The reveal is mechanical. No texture swaps or face sprites.
  const upper: number[] = [], lower: number[] = [], tongue: number[] = [], palate: number[] = [];
  const throat: number[]=[],edgeShade: number[]=[];
  for (let i=0; i<=5; i++) {
    const edge = (row: number, col=i) => sections[row][0].slice(col*3,col*3+3);
    const [x,y,z]=edge(7);
    const [,ly,lz]=edge(6);
    const bind = bindFace(6,i,x);
    if(i===5) {
      const corner=shape.margin(m.point(mm(s*x,y,z),0x57211d,bind),s,i,1);
      m.triangle(lower[4],corner,tongue[4]);
      m.triangle(tongue[4],corner,throat[4]);
      m.triangle(throat[4],corner,palate[4]);
      m.triangle(upper[4],corner,edgeShade[4]);
      m.triangle(palate[4],corner,upper[4]);
      break;
    }
    upper.push(shape.margin(m.point(mm(x*s,y,z),0x5e2019,bindFace(7,i,x)),s,i,1));
    lower.push(shape.margin(m.point(mm(x*s,ly,lz),0x862f28,bind),s,i,0));
    edgeShade.push(shape.margin(m.point(mm(x*s,y-1.35,z-.48),0x6c271f,head),s,i,1));
    const recession = [19,18,16,13,10][i];
    const pull = [.95,.95,.89,.7,.44,.1][i];
    palate.push(shape.margin(m.point(mm(x*s,y,z-recession),0x351216,blend(head,'jaw',pull*.20)),s,i,2));
    throat.push(shape.margin(m.point(mm(x*s,ly+1,lz-recession),0x531518,blend(head,'jaw',pull*.60)),s,i,4));
    tongue.push(shape.margin(m.point(mm(x*s,ly,lz-recession*.56),0xc45d5e,blend(head,'jaw',pull*.89)),s,i,3));
    const [nx,ny,nz] = edge(7,i+1);
    const tint = [0xfff8ed,0xfff4e5,0xffedda,0xfad9bc,0xd3987f][i];
    const y1 = y-[5.7,5.4,4.7,4.2,3][i], y2 = ny-[5.4,4.7,4.2,3,1.7][i];
    const base = [[x,y1+1.1,z-6.1],[x+1.2,y1,z-5.9],
      [nx-1.2,y2,nz-5.9],[nx,y2+1.1,nz-6.1]];
    const bottom = base.map(([px,py,pz])=>m.point(mm(s*px,py,pz),tint,head));
    const top = base.map(([px],k)=>m.point(mm(s*px,k<2 ? y+9 : ny+9,
      k<2 ? z-4.3 : nz-4.3),tint,head));
    m.strip(bottom,top);
  }
  m.strip(lower,tongue);
  m.strip(tongue,throat);
  m.strip(throat,palate);
  m.strip(palate,upper);
  m.strip(upper,edgeShade);
}

function ear(m: Tailor, s: number) {
  const rim = [[96,1659,17],[106,1666,7],[113,1663,-4],[116,1656,-9],
    [116,1646,-10],[114,1634,-7],[110,1617,0],[107,1610,7],
    [100,1609,13],[95,1616,16],[93,1629,15],[94,1648,16],[96,1659,17]];
  const rings = [
    [1,.002,0xf9ad82],[.8,.008,0xffbd91],[.56,.005,0xdb7a5b],[.24,.001,0xbd664c],
  ];
  let previous: number[]=[];
  for(const [r,lift,color] of rings) {
    const row = rim.map(([x,y,z]) => m.point(mm(s*(100+(x-100)*r+lift*700),
      1637+(y-1637)*r,5+(z-5)*r+lift*850),color,head));
    if(previous.length) m.strip(previous,row);
    previous=row;
  }
  const centre=m.point(mm(103*s,1637,7),0xb35c42,head);
  for(let i=1;i<previous.length;i++)m.triangle(previous[i-1],previous[i],centre);
  const back=m.point(mm(99*s,1638,-6),0xd9845f,head);
  const outside=rim.map(([x,y,z])=>m.point(mm(s*x,y,z),0xe59470,head));
  for(let i=1;i<outside.length;i++)m.triangle(outside[i-1],outside[i],back);
}

function eyes(m: Tailor,s: number,shape: Shout){
  m.finishType='frames';
  const lid = (s>0 ? 'left' : 'right') + 'Lid';
  // Almond rim, recessed whites, blue irises and an angular catch-light.
  const lens = (x: number, y: number, lift=0) =>
    mm(s*x,1657+y,120-x*x*.00585-(x-38)**2*.005-y*y*.013+lift);
  const lower: Point[]=[], mid: Point[]=[], upper: Point[]=[];
  for(let i=0;i<=10;i++){
    const u=i/5-1, x=38+u*20.5;
    const high=6.5*(1-u*u)-u*.6+.4;
    const low=-5.3*(1-u*u)-u*.6-.4;
    upper.push(lens(x,high,.3));
    mid.push(lens(x,-u*.6));
    lower.push(lens(x,low));
  }
  const eyeStart=m.count;
  const white=[lower,mid,upper].map((row,i)=>row.map((p,j)=>m.point(
    p, (j<2 || j>8 || i===2) ? 0xe7c9ab : 0xffedda, lid)));
  m.strip(white[0],white[1]);
  m.strip(white[1],white[2]);
  for (const [radius,offset,top,bottom] of [
    [7,.65,0x131d30,0x28344b],[6.15,1,0x253651,0x72a5c4],[3.65,1.45,0x151522,0x171e2d],
  ]){
    const centre = m.point(lens(37.4,.6,offset),top,lid);
    const ring:number[]=[];
    for(let i=0;i<=24;i++){
      const a=TAU*i/24;
      const x=37.4+radius*Math.cos(a), u=(x-38)/20.5;
      const high=6.45*(1-u*u)-u*.6+.34;
      const low=-5.25*(1-u*u)-u*.6-.32;
      const dy=Math.min(high,Math.max(low,.6+radius*Math.sin(a)));
      const tint=radius===6.15 && i%3===1 && dy<1 ? 0x496e8e : dy>0 ? top : bottom;
      ring.push(m.point(lens(x,dy,offset),tint,lid));
      if(i)m.triangle(centre,ring[i-1],ring[i]);
    }
  }
  m.oval(lens(37.4-2*s,3,1.95),mm(1.55,1.41,.8),0xfffce9,lid,8,4);
  m.oval(lens(37.4+3*s,-2,2.1),mm(.67,.52,.43),0x9ec6ed,lid,6,4);
  m.cord(upper,[.25,.6,.95,1,1.1,1.15,1.2,1.3,1.3,1.2,.45].map(k=>k*.001),0x5d3327,lid);
  m.cord(lower,[.3,.43,.53,.6,.74,.75,.69,.68,.66,.52,.3].map(v=>v*.001),0xbd6f54,lid);
  const fold=upper.slice(1,10).map(([x,y,z],i):Point=>[x,
    y+.0025+.0018*Math.sin(Math.PI*i/8),z+.0003]);
  m.cord(fold,[.18,.35,.47,.51,.55,.54,.48,.33,.2].map(v=>v*.001),0xac664e,lid,4);
  // A deliberately small eye change keeps the pupil seated while the lower
  // lids lift against the cheek pads and the eyebrows separate.
  shape.eye(eyeStart,m.count,s);
  const eyebrow: Point[] = [
    mm(12*s,1676+s*1.7,119),mm(21*s,1679+s*1.8,119),mm(36*s,1684+s,115),
    mm(51*s,1685+s*1.2,111),mm(62*s,1683+s,104),mm(71*s,1678,94),
  ];
  const start=m.count;
  m.cord(eyebrow,[.0013,.0029,.0031,.0027,.0018,.0003],0x714937,head,5);
  for (let i=start;i<m.count;i++) {
    const k=Math.floor((i-start)/5);
    shape.mark(i,s,[0,.4,.8,1,1,.8][k],[3.4,4.2,4.25,3.6,2.2,1.2][k]+s*1.3,1.4);
  }
  const accent=eyebrow.slice(0,5).map(([x,y,z],i):Point=>[x+.002*s,
    y+.0014+.0006*Math.sin(i*1.4),z+.00095]);
  const hairStart=m.count;
  m.cord(accent,[.00037,.0012,.00165,.0011,.00032],0x94603f,head,5);
  for(let i=hairStart;i<m.count;i++) {
    const k=Math.floor((i-hairStart)/5);
    shape.mark(i,s,[0,.4,.8,1,1][k],[3.4,4.2,4.25,3.6,2.2][k]+s*1.3,1.4);
  }
  const rim=[
    mm(s*9,1654,128),mm(s*11,1667,129),mm(s*17,1671,129),
    mm(s*39,1673,125),mm(s*66,1673,116),mm(s*77,1671,110),
    mm(s*79,1667,109),mm(s*77,1650,109),mm(s*73,1642,110),
    mm(s*68,1639,111),mm(s*44,1637,119),mm(s*24,1638,125),
    mm(s*15,1642,128),mm(s*9,1654,128),
  ];
  m.cord(rim.slice(0,7),[.0019,.003,.003,.0034,.0036,.004,.003],black,head,6);
  m.cord(rim.slice(6),.001,0xc5aca1,head,5);
  m.cord([mm(s*78,1669,110),mm(s*89,1669,99),mm(s*103,1666,46),
    mm(s*106,1664,5),mm(s*104,1654,-10)],[.0038,.0038,.0032,.003,.002],black,head);
  m.cord([mm(s*91,1668,92),mm(s*93,1668,84)],.0034,0x9e8e84,head,4);
  m.finishType='face';
}

export function addPortrait(m:Tailor) {
  m.finishType='face';
  const shape=new Shout();
  face(m,shape);
  m.finishType='frames';
  m.cord([mm(-12,1667,129),mm(0,1669,130),mm(12,1667,129)],.0032,black,head,6);
  m.finishType='hair';
  haircut(m);
  return shape;
}

function haircut(m: Tailor) {
  // The haircut follows the actual skull sections rather than an ellipsoid:
  // there must be room above the flatter temples, then a tight taper at the nape.
  const bands = [
    [1560,73,124,-58],[1577,85,124,-71], [1598,95,130,-83], [1640,103,127,-99],
    [1682,107,124,-108], [1716,109,123,-103], [1745,99,107,-91],
    [1768,81,90,-73], [1787,54,59,-43], [1798,16,23,-8],
  ];
  const edge = [1736,1737,1737,1718,1695,1644,1667,1624,1601,1584,1572,
    1565,1563,1566,1572,1585,1600,1624,1667,1641,1685,1708,1727,1732,1736];
  const cap = (sector: number, h: number, lift = 0) => {
    const t=sector*TAU/24;
    h = Math.min(1798, h);
    const k = Math.max(1, bands.findIndex(b=>b[0]>=h));
    const a=bands[k-1], b=bands[k], alpha=(h-a[0])/(b[0]-a[0]);
    const mix = (i:number) => a[i]+(b[i]-a[i])*alpha;
    const radius = mix(1), front=mix(2), back=mix(3);
    const crown = Math.max(0,Math.min(1,(h-1700)/95));
    return mm((radius+lift)*Math.sin(t)-9*crown*crown,
      Math.min(1799,h+lift*crown*.42), (front+back)/2+((front-back)/2+lift)*Math.cos(t));
  };
  const lines: number[][] = [];
  const roots: number[] = [];
  const levels = [0,.17,.39,.63,.83,.95,1];
  const shades = [0x4e3328,0x624131,hair,0x734d38,0x7c533b,0x885c40,0x93634a];
  for (let j=0; j<levels.length; j++) {
    const row: number[] = [];
    for (let i=0; i<=24; i++) {
      const v = levels[j], lock = Math.sin((i%24)*3.71+j);
      const h = edge[i]+v*(1798-edge[i]) + 33*v*(1-v)*lock;
      const p = cap(i + .45*(j%2) + v*.9, h, j===0 ? -2 : 1.7*lock);
      row.push(m.point(p,shades[j],head,i*6.97,h*.72));
      if (j===0) roots.push(m.point([p[0]*.74, p[1]+.006, p[2]*.73], 0x412b24, head));
    }
    if (j) m.strip(lines[j-1],row);
    lines.push(row);
  }
  m.strip(roots,lines[0]);
  const top = lines[lines.length-1];
  for (let i=1; i<23; i++) m.triangle(top[0],top[i],top[i+1]);
  // Broad locks with raised ridges carry the sweep of the part around the back.
  // Their sides sink into the volume while the tips follow the cut line.
  function sweep(start: number, y: number, end: number, drop: number,
                 width: number, lift: number, tint: number) {
    let last: number[] = [];
    const turn = Math.sin(end*.78);
    for (let j=0; j<5; j++) {
      const v=j/4;
      const s=start+(end-start)*v+.46*turn*Math.sin(Math.PI*v);
      const h=y+(drop-y)*v;
      const r=width*[.52,.95,1,.76,.27][j];
      const bend=lift*[-.5,.78,1.06,.65,-.71][j];
      const row = [
        cap(s-r,h+11*turn,-4),cap(s-.54*r,h+7*turn,bend*.62),
        cap(s+r*turn*.17,h,bend),cap(s+.67*r,h-7*turn,bend*.43),
        cap(s+r,h-12*turn,-3),
      ].map((p,k)=>m.point(p,k===0 || k===4 ? 0x4c3024 : tint,head,
        start*11+width*(k-2)*3.15,h));
      if (j) m.strip(last,row,'skin');
      last=row;
    }
  }
  // Break up the rim with smaller tapered locks that flow tangentially from
  // the crown. Their valleys sink back into the original volume.
  for(let i=0;i<18;i++) {
    const start=6.18+i*.68;
    const turn=Math.sin(i*2.44);
    const end=start+.93*turn;
    const y=1774+14*Math.cos(i*1.12), drop=1693+32*turn;
    const tint=[0x724c36,0x67422e,0x76513b,0x6a4430,0x7b543d][i%5];
    sweep(start,y,end,drop,.38+(i%3)*.1,9+turn*1.8,tint);
  }
  // A close taper behind the ears and a short, broken hairline across the nape.
  sweep(8.5,1681,7.3,1618,.86,4,0x573a2c);
  sweep(8.8,1685,8.36,1604,1.13,6,0x603d29);
  sweep(10.1,1699,9.68,1592,1.22,6,0x67422f);
  sweep(11.3,1690,10.66,1577,.86,5,0x5c3c2a);
  sweep(12.2,1677,11.32,1564,.92,5,0x593829);
  sweep(12.8,1679,12.4,1568,.99,6,0x5e3d2b);
  sweep(13.7,1703,13.64,1572,1.29,6,0x63402e);
  sweep(15.3,1684,14.78,1592,1.02,6,0x613c2a);
  sweep(16,1682,15.95,1607,1,4,0x5d3927);
  sweep(16.1,1677,16.94,1628,1.10,5,0x65402b);

  // Longer locks turn round the parietal ridge, following the asymmetric part.
  sweep(4.9,1741,5.13,1647,.8,5,0x5a3829);
  sweep(4.8,1765,6.44,1678,.98,9,0x764a33);
  sweep(6.3,1769,6.92,1652,1.27,7,0x68422f);
  sweep(8.37,1758,7.32,1651,1.04,10,0x6d4935);
  sweep(8.81,1754,8.61,1622,1.22,9,0x68432e);
  sweep(9.3,1756,10.59,1641,1.46,9,0x744a34);
  sweep(10.21,1757,11.26,1632,1.06,7,0x674332);
  sweep(10.95,1754,12.69,1642,1.26,10,0x754b33);
  sweep(12.33,1746,13.39,1629,1.15,8,0x694532);
  sweep(13.7,1753,15.31,1646,1.43,9,0x714733);
  sweep(15.4,1756,16.05,1651,1.2,10,0x6d4834);
  sweep(17.23,1752,17.08,1652,1.03,9,0x6c4732);
  sweep(19.56,1751,17.86,1665,1.32,8,0x714830);
  sweep(20.14,1735,18.83,1645,.78,6,0x65442f);
  sweep(5.1,1791,7.1,1692,1.26,12,0x805337);
  sweep(7,1794,8.71,1691,1.45,12,0x784c32);
  sweep(8.64,1792,10.22,1711,1.76,10,0x825537);
  sweep(10.15,1796,11.59,1688,1.43,13,0x845639);
  sweep(11.46,1797,13.3,1709,1.82,13,0x785039);
  sweep(13,1795,14.66,1696,1.6,13,0x855739);
  sweep(14.74,1794,15.88,1711,1.32,11,0x8b5a39);
  sweep(15.72,1786,17.42,1696,1.26,12,0x865539);
  sweep(17.43,1790,19.05,1680,1.27,11,0x794c31);
  sweep(20.1,1783,20,1712,1.18,9,0x86563a);
  fringe(m);
}

function fringe(m: Tailor) {
  // Irregular section curves give each lock a high side, a shadowed overlap,
  // and a swept tip. Coordinates are the exposed ridges in millimetres.
  function lock(color: number, rows: [x:number,y:number,z:number,width:number][]) {
    let prev: number[]=[];
    for (const [x,y,z,w] of rows) {
      const turn=Math.min(1,Math.abs(x)/110);
      const dx=Math.sign(x)*turn*.62;
      const dz=Math.sqrt(1-dx*dx);
      const section=[
        [-.52,-.64,0x472c20],[-.49,-.15,0x573624],[-.22,-.04,color],
        [.07,0,color],[.4,-.17,color],[.56,-.54,0x714630],[.19,-1,0x4b3126],[-.52,-.64,0x472c20],
      ];
      const next = section.map(([v,r,tint])=>m.point(
        mm(x+dx*r*w,Math.min(1800,y+v*w),z+dz*r*w),tint,head,9*v,x));
      if (prev.length) m.strip(prev,next,'skin');
      prev=next;
    }
  }
  lock(0x80523a,[[66,1753,65,11],[53,1765,73,24],[19,1777,79,35],
    [-13,1779,75,36],[-52,1768,70,34],[-87,1747,59,22],[-102,1709,40,.4]]);
  lock(0x784a35,[[59,1752,81,17],[38,1761,92,32],[14,1764,99,42],
    [-26,1756,110,39],[-54,1735,104,30],[-84,1703,72,13],[-99,1684,45,.4]]);
  lock(0x805137,[[62,1740,85,14],[36,1751,108,29],[15,1750,117,33],
    [-23,1731,119,22],[-59,1719,105,18],[-81,1707,80,.4]]);
  lock(0x694330,[[63,1739,87,14],[47,1741,108,22],[18,1736,122,21],
    [-9,1726,124,19],[-39,1709,113,9],[-49,1696,110,.5]]);
  lock(0x774c34,[[59,1734,95,10],[35,1732,116,22],[19,1723,125,16],
    [-2,1718,124,10],[-29,1708,116,.5]]);
  lock(0x724831,[[62,1734,95,10],[51,1727,107,13],[35,1719,119,10],[8,1702,118,.3]]);
  lock(0x7c503a,[[54,1756,75,16],[77,1750,73,26],[93,1738,63,32],
    [103,1714,42,26],[109,1694,19,16],[102,1671,11,.5]]);
  lock(0x68412f,[[62,1748,85,12],[78,1733,83,25],[92,1712,67,25],[99,1688,46,17],[96,1661,36,.4]]);
  lock(0x724834,[[61,1734,91,10],[77,1721,86,14],[87,1701,71,16],[90,1680,57,.3]]);
}

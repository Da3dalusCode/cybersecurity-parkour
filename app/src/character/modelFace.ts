import { Shout } from './modelExpression';
import { blend, Tailor, type Point, type Skin, TAU } from './modelMesh';

// Measurements in millimetres. Each sculpted row follows a facial landmark from
// the centre line out to the ear. Shared vertices allow the cheek to follow the
// hinge under the lower lip without moving the glasses, ears or upper teeth.
const mm = (x: number, y: number, z: number): Point => [x/1000, y/1000, z/1000];
const skin = 0xffb38f;
const hair = 0x62402e;
const black = 0x18131a;
const head = 'head';

type Section = [contour: number[], rearY: number, rearZ: number];
const sections: Section[] = [
  // Chin and mandibular angle
  [[0,1533,69, 5,1533,69, 10,1533,68, 17,1534,65, 24,1535,58, 32,1538,46,
    37,1542,37, 40,1545,29, 43,1548,22, 46,1551,15, 48,1554,9, 49,1558,5],1554,-26],
  [[0,1526,99, 8,1526,99, 16,1527,97, 23,1529,93, 30,1533,85, 37,1538,74,
    45,1541,63, 51,1544,49, 57,1548,36, 62,1553,23, 66,1559,14, 67,1562,5],1562,-38],
  [[0,1536,114, 9,1536,114, 18,1537,112, 26,1541,106, 34,1543,97, 42,1546,87,
    52,1550,75, 60,1553,61, 67,1557,45, 72,1562,27, 74,1566,16, 75,1571,5],1571,-52],
  [[0,1550,118, 10,1550,117, 20,1551,115, 27,1553,110, 35,1556,104, 43,1558,96,
    52,1562,85, 62,1568,72, 73,1569,54, 78,1572,34, 80,1576,17, 81,1580,5],1580,-62],
  // Labial fold and vermilion
  [[0,1564,116, 9,1564,116, 19,1565,115, 28,1567,111, 34,1570,108, 41,1573,103,
    51,1573,95, 65,1578,82, 75,1579,63, 81,1581,46, 84,1584,23, 85,1587,5],1586,-68],
  [[0,1578,122, 8,1578,121, 16,1579,120, 24,1580,118, 32,1583,115, 39,1587,109,
    48,1583,105, 66,1587,88, 78,1591,66, 84,1591,46, 87,1594,26, 88,1596,5],1592,-74],
  // Lower and upper edges of the mouth. Their margins converge at column 5.
  [[0,1584,124, 8,1584,124, 16,1585,122, 24,1586,120, 32,1588,116, 39,1591,111,
    46,1591,109, 64,1595,96, 80,1599,70, 86,1598,50, 89,1601,26, 90,1602,5],1599,-80],
  [[0,1585,124, 8,1585,124, 16,1586,122, 24,1587,120, 32,1589,116, 39,1591,111,
    44,1596,109, 63,1603,100, 79,1608,77, 88,1607,53, 91,1607,25, 92,1608,5],1606,-84],
  [[0,1590,125, 8,1591,125, 16,1591,123, 24,1591,121, 31,1593,116, 38,1597,111,
    45,1604,110, 60,1612,101, 80,1617,78, 90,1617,54, 94,1616,26, 95,1617,5],1617,-88],
  // Philtrum, nose base, wings and tip
  [[0,1604,124, 7,1603,125, 14,1601,122, 21,1601,120, 28,1602,115, 34,1608,112,
    43,1615,114, 59,1624,104, 81,1627,80, 92,1626,55, 96,1626,28, 97,1627,5],1627,-92],
  [[0,1608,133, 7,1610,131, 13,1610,127, 20,1612,126, 24,1614,121, 31,1616,113,
    39,1623,114, 58,1630,107, 79,1635,81, 92,1635,54, 97,1634,28, 98,1635,5],1635,-95],
  [[0,1613,141, 8,1613,140, 14,1614,134, 20,1616,133, 24,1618,128, 29,1621,116,
    39,1630,113, 55,1636,106, 75,1640,83, 91,1641,54, 97,1641,28, 98,1642,5],1641,-97],
  [[0,1621,142, 8,1620,141, 14,1620,138, 20,1623,133, 24,1624,126, 29,1630,116,
    39,1637,112, 56,1641,103, 73,1646,85, 90,1647,56, 96,1647,28, 97,1648,5],1648,-98],
  // Tear trough, eye sockets and brow ridge
  [[0,1634,138, 7,1634,137, 13,1632,131, 17,1633,123, 21,1637,118, 28,1640,114,
    40,1643,110, 54,1646,101, 70,1651,86, 89,1652,56, 96,1652,28, 97,1653,5],1653,-99],
  [[0,1647,132, 6,1647,130, 12,1645,125, 16,1645,118, 22,1646,114, 29,1647,111,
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

// Bake small contact shadows and capillary colour into the landmarks. Shade
// the nose wing, smile line and cheek pad separately so their contrast holds
// when the jaw lifts the cheek toward the glasses.
function complexion(j: number, i: number) {
  if (j<2) return j===0 ? 0xad6148 : 0xec9670;
  if (j<4 && i<=3) return 0xffb795;
  if (j===4 && i<4) return 0xf99e74;
  if (j===5 && i<5) return 0xfe9876;
  if (j===6 && i<6) return 0xe16c54;
  if (j===7 && i<6) return 0xb85141;
  if (j===8 && i<5) return 0xf4886b;
  if (j>=6 && j<=12 && i===5) return j<=8 ? 0xda7956 : 0xe88761;
  if (j>=8 && j<=12 && i===6) return 0xffaa7d;
  if (j===9 && i<3) return 0xf09068;
  if (j===10 && i<=3) return i===2 ? 0xb45338 : 0xd67855;
  if (j===11 && i<=4) return i===2 ? 0xd06849 : 0xfc986f;
  if (j===12 && i<=1) return 0xffb389;
  if (j>=14 && j<=16 && i>=3 && i<9) return j===14 ? 0xf59a74 : 0xdc8666;
  if (j===17 && i>1 && i<9) return 0xe89c77;
  if (j>=19) return 0xe59376;
  if (i>=10) return 0xe99670;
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
    m.cord([mm(s*8,1610,135),mm(s*13,1611.7,133),mm(s*16,1612.3,132.7),mm(s*19,1611.8,128.1)],
      [.0003,.0017,.0016,.0005],0x793525,head);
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
    tongue.push(shape.margin(m.point(mm(x*s,ly,lz-recession*.56),0xce6655,blend(head,'jaw',pull*.89)),s,i,3));
    const [nx,ny,nz] = edge(7,i+1);
    const tint = [0xfffef3,0xfffbed,0xfff6e6,0xfff0da,0xdba981][i];
    // Round the bottom edges and recess the joins between adjacent teeth.
    const length=[5.1,4.9,4.4,4,3.7,2.9];
    const y1=y-length[i], y2=ny-length[i+1];
    const base = [[x,y1+1.9,z-7],[x+.7,y1+.42,z-6.65],[x+2.3,y1,z-6.3],
      [nx-2.3,y2,nz-6.3],[nx-.7,y2+.42,nz-6.65],[nx,y2+1.9,nz-7]];
    const bottom = base.map(([px,py,pz],k)=>m.point(mm(s*px,py,pz),k===0 || k===5 ? 0xce8663 : tint,head));
    const enamel = base.map(([px,py,pz])=>m.point(mm(s*px,py+3,pz+.9),tint,head));
    const top = base.map(([px],k)=>m.point(mm(s*px,k<3 ? y+9 : ny+9,
      k<3 ? z-4.3 : nz-4.3),0xf9ba94,head));
    m.strip(bottom,enamel,'skin');
    m.strip(enamel,top,'skin');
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
    [1,.002,0xf9ad82],[.8,.008,0xffbd91],[.56,.005,0xd76d4c],[.24,.001,0xbd664c],
  ];
  let previous: number[]=[];
  for(const [r,lift,color] of rings) {
    const row = rim.map(([x,y,z]) => m.point(mm(s*(100+(x-100)*r+lift*700),
      1637+(y-1637)*r,5+(z-5)*r+lift*850),color,head));
    if(previous.length) m.strip(previous,row,'skin');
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
    const u=i/5-1, x=38+u*18.8;
    const high=6.8*(1-u*u)-u*1.1+.4;
    const low=-4.8*(1-u*u)-u*1.1-.4;
    upper.push(lens(x,high,.3));
    mid.push(lens(x,-u*1.1));
    lower.push(lens(x,low));
  }
  const eyeStart=m.count;
  const white=[lower,mid,upper].map((row,i)=>row.map((p,j)=>m.point(
    p, (j<2 || j>8 || i===2) ? 0xd4a186 : 0xffe6d0, lid)));
  m.strip(white[0],white[1]);
  m.strip(white[1],white[2]);
  for (const [radius,offset,top,bottom] of [
    [7,.65,0x131d30,0x28344b],[6.15,1,0x244775,0x8cc5eb],[3.65,1.45,0x100f19,0x131323],
  ]){
    const centre = m.point(lens(37.4,.6,offset),top,lid);
    const ring:number[]=[];
    for(let i=0;i<=24;i++){
      const a=TAU*i/24;
      const x=37.4+radius*Math.cos(a), u=(x-38)/18.8;
      const high=6.75*(1-u*u)-u*1.1+.34;
      const low=-4.75*(1-u*u)-u*1.1-.32;
      const dy=Math.min(high,Math.max(low,.6+radius*Math.sin(a)));
      const tint=radius===6.15 && i%3===1 && dy<1 ? 0x6494ba : dy>0 ? top : bottom;
      ring.push(m.point(lens(x,dy,offset),tint,lid));
      if(i)m.triangle(centre,ring[i-1],ring[i]);
    }
  }
  m.oval(lens(37.4-2.35*s,3,1.95),mm(1.68,1.48,.8),0xfffce9,lid,8,4);
  m.oval(lens(37.4+3*s,-2,2.1),mm(.67,.52,.43),0x9ec6ed,lid,6,4);
  m.cord(upper,[.25,.6,.95,1,1.1,1.15,1.2,1.3,1.3,1.2,.45].map(k=>k*.001),0x4d2c1d,lid);
  m.cord(lower,[.3,.43,.53,.6,.74,.75,.69,.68,.66,.52,.3].map(v=>v*.001),0xab5c43,lid);
  const fold=upper.slice(1,10).map(([x,y,z],i):Point=>[x,
    y+.0025+.0018*Math.sin(Math.PI*i/8),z+.0003]);
  m.cord(fold,[.18,.35,.47,.51,.55,.54,.48,.33,.2].map(v=>v*.001),0xac664e,lid,4);
  // A deliberately small eye change keeps the pupil seated while the lower
  // lids lift against the cheek pads and the eyebrows separate.
  shape.eye(eyeStart,m.count,s);
  const eyebrow: Point[] = [
    mm(12*s,1670+s*1.4,120),mm(21*s,1673+s*1.6,119),mm(36*s,1678+s,116),
    mm(51*s,1679+s*1.2,112),mm(62*s,1677+s,105),mm(71*s,1673,97),
  ];
  // Lift the arch clear of the frames on a yell. The highlight follows
  // the same points as the brow, including the slightly higher left side.
  function raiseBrow(start:number) {
    const lift=[3.5,5.3,6.4,5.4,3.2,1.8];
    for(let i=start;i<m.count;i++){
      const k=Math.floor((i-start)/5);
      shape.mark(i,s,[0,.4,.8,1,1,.8][k],lift[k]+s*1.55,1.4);
    }
  }
  const start=m.count;
  m.cord(eyebrow,[.0013,.00315,.00342,.00275,.0019,.0003],0x704737,head,5);
  raiseBrow(start);
  const accent=eyebrow.slice(0,5).map(([x,y,z],i):Point=>[x+.002*s,
    y+.0014+.0006*Math.sin(i*1.4),z+.00095]);
  const hairStart=m.count;
  m.cord(accent,[.00037,.001,.0014,.0009,.00032],0x865336,head,5);
  raiseBrow(hairStart);
  const rim=[
    mm(s*9,1653,128),mm(s*11,1667,129),mm(s*17,1671,129),
    mm(s*39,1673,125),mm(s*66,1673,116),mm(s*78,1671,110),
    mm(s*80,1667,109),mm(s*77,1649,109),mm(s*73,1639,110),
    mm(s*68,1636,111),mm(s*44,1634,119),mm(s*24,1635,125),
    mm(s*15,1640,128),mm(s*9,1653,128),
  ];
  m.cord(rim.slice(0,7),[.00165,.0029,.00265,.00215,.00215,.00365,.00285],black,head,6);
  m.cord(rim.slice(6),[.0016,.0012,.001,.0011,.00108,.00135,.0013,.0016],0xc49e87,head,5);
  m.cord([mm(s*78,1669,110),mm(s*89,1669,99),mm(s*103,1666,46),
    mm(s*106,1664,5),mm(s*104,1654,-10)],[.0038,.0038,.0032,.003,.002],black,head);
  m.cord([mm(s*93.3,1668,97),mm(s*95.5,1668,87)],.0012,0xe8d3c3,head,4);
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
    [1560,70,124,-56],[1577,81,124,-70], [1598,90,130,-82], [1640,99,127,-99],
    [1682,104,124,-107], [1716,105,122,-104], [1745,97,115,-94],
    [1768,83,103,-76], [1787,56,76,-44], [1798,16,34,2],
  ];
  // The front hairline, temples and nape determine the roots of each section.
  const edge = [1738,1736,1734,1716,1695,1646,1667,1624,1601,1584,1572,
    1565,1563,1566,1572,1585,1600,1624,1667,1645,1685,1721,1740,1742,1738];
  const levels=[0,.13,.27,.42,.56,.68,.79,.89,.955,1];
  const ridges=[0x653b25,0x804c30,0x7a442e,0x8e5136,0x70402a,0x8b5135];
  const shadows=[0x573725,0x512d1e,0x653921,0x60331e,0x56311f];
  let previous:number[]=[];
  const roots:number[]=[];
  for(let j=0; j<levels.length; j++){
    const row:number[]=[];
    const v=levels[j], bulge=Math.sin(v*Math.PI);
    // Three columns per lock let the lifted ridge lean across the root.
    const columns=(edge.length-1)*3;
    for(let i=0;i<=columns;i++){
      const sector=(i%columns)/3;
      const k=Math.floor(sector);
      const t=sector-k;
      const root=edge[k]+(edge[k+1]-edge[k])*t;
      const wave=Math.cos(sector*4.7+j*1.73);
      const h=root+(1798-root)*v+v*(1-v)*20*wave;
      const b=Math.max(1,bands.findIndex(band=>band[0]>=h));
      const l=bands[b-1], r=bands[b];
      const mix=(n:number)=>l[n]+(r[n]-l[n])*(h-l[0])/(r[0]-l[0]);
      const radius=mix(1), front=mix(2), back=mix(3);
      const crown=Math.max(0,Math.min(1,(h-1680)/119));
      // Lean the ridges into the part. The highlight and the valley share
      // edges so no skin shows through on the rotating head.
      const turn=.6*Math.sin(sector*Math.PI/12)+.18*Math.cos(sector*Math.PI/4);
      const arc=turn+.062*wave+.17*Math.sin(j*1.92+sector*.72);
      const angle=(sector+v*v*1.62+bulge*arc)*TAU/(edge.length-1);
      const height=i%3===1 ? .84+.22*wave : i%3===2 ? .33 : -.08;
      const lift=bulge*height*(1.8+6.8*crown+wave);
      const point=mm((radius+lift)*Math.sin(angle)-13*crown*crown,
        h+lift*crown*.68,(front+back)/2+((front-back)/2+lift)*Math.cos(angle));
      const strand=(i+Math.floor(v*5)+Math.round(wave*.61)+3)%3;
      const color=strand===0 ? shadows[(k+j)%shadows.length] :
        strand===1 ? ridges[(k+j)%ridges.length] : hair;
      row.push(m.point(point,j===0 ? 0x45281a : color,head,sector*7.8,h*.43));
      if(j===0)roots.push(m.point([point[0]*.74,point[1]+.006,point[2]*.73],0x39241a,head));
    }
    m.strip(j===0 ? roots : previous,row,'skin');
    previous=row;
  }
  const centre=m.point(mm(-13,1799,19),0x824f34,head);
  for(let i=1;i<previous.length;i++)m.triangle(previous[i-1],previous[i],centre);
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
        [-.68,-.85,0x352017],[-.51,-.18,0x3a2114],[-.28,-.04,0x57301f],
        [.04,0,color],[.37,-.15,0x915534],[.52,-.46,0x673a25],[-.68,-.85,0x352017],
      ];
      const next = section.map(([v,r,tint])=>m.point(
        mm(x+dx*r*w,Math.min(1800,y+v*w),z+dz*r*w),tint,head,7*v,x));
      if (prev.length) m.strip(prev,next);
      prev=next;
    }
  }
  lock(0x865238,[[-93,1720,44,1],[-80,1744,66,24],[-48,1768,86,30],
    [-9,1783,94,30],[31,1779,86,23],[58,1767,70,25],[92,1730,60,.6]]);
  lock(0x77442c,[[-99,1700,43,.7],[-81,1736,72,22],[-48,1758,97,32],
    [-16,1767,115,36],[21,1764,115,32],[53,1748,104,24],[83,1733,78,.4]]);
  lock(0x895134,[[-80,1722,74,.4],[-54,1748,103,23],[-27,1756,118,32],
    [2,1756,121,31],[31,1752,115,21],[66,1736,94,.4]]);
  lock(0x70432b,[[-64,1729,88,.5],[-22,1748,118,21],[7,1744,125,29],
    [38,1737,119,20],[71,1734,89,.4]]);
  lock(0x77482e,[[-46,1726,103,.7],[-11,1741,122,19],[16,1739,127,21],
    [39,1734,119,17],[56,1723,104,.5]]);
  lock(0x67412e,[[-34,1728,108,1],[1,1738,124,12],[19,1737,128,17],[50,1726,105,.4]]);
  lock(0x7c503a,[[21,1774,74,5],[53,1765,80,15],[82,1742,75,23],
    [96,1718,54,20],[99,1687,32,.7]]);
  lock(0x68412f,[[45,1754,83,.6],[72,1743,89,18],[90,1714,70,21],[98,1688,46,15],[96,1663,36,.4]]);
  lock(0x724834,[[61,1734,91,10],[77,1721,86,14],[87,1701,71,16],[90,1680,57,.3]]);
  lock(0x805030,[[-24,1775,71,.5],[-48,1760,92,16],[-66,1746,98,24],
    [-78,1724,84,17],[-91,1694,58,.7]]);
  lock(0x72402a,[[-37,1765,84,.5],[-60,1754,92,17],[-81,1734,77,14],
    [-93,1711,65,9],[-98,1680,39,.6]]);
  lock(0x895134,[[-48,1736,105,.5],[-22,1756,120,9],[5,1755,122,13],[43,1743,113,.5]]);
  lock(0x60331d,[[-28,1733,115,.5],[2,1748,125,12],[33,1735,126,9],[54,1726,107,.7]]);
  lock(0x764327,[[12,1712,113,.6],[30,1728,125,18],[47,1731,115,13],[68,1724,95,.5]]);
}

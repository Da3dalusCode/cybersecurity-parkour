// One pass of Catmull-Clark on the clothing patterns at build time. The pattern
// has split UVs along the side seams, crotch and armholes. Stitch by position for
// shaping, then subdivide per panel so the texture never crosses a UV seam.
import type { Point } from './modelMesh';

type Quad = [number, number, number, number];
type Vertex = { p: Point; ids: number[]; edges: Set<Edge>; faces: Point[] };
type Edge = { midpoint: Point; faces: Point[] };
type Panel = { quad: Quad; woven: boolean };

function average(points: Point[]): Point {
  const p: Point = [0,0,0];
  for (const a of points) {
    for (let i=0;i<3;i++) p[i] += a[i]/points.length;
  }
  return p;
}

function lerp(a: Point, b: Point, k: number): Point {
  return [a[0]+(b[0]-a[0])*k, a[1]+(b[1]-a[1])*k, a[2]+(b[2]-a[2])*k];
}

export function drape(panels: Panel[], positions: number[],
  derive: (ids: number[], pos: Point)=>number,
  output: (p: Quad, woven: boolean)=>void) {
  const vertices = new Map<string,Vertex>();
  const edges = new Map<number, Edge>();
  function vertex(id: number) {
    const p = positions.slice(id*3,id*3+3) as Point;
    const tag = p.map(x=>Math.round(x*1e6)).join('/');
    if (!vertices.has(tag)) vertices.set(tag,{ p, ids:[], edges:new Set(), faces:[] });
    const v = vertices.get(tag)!;
    if (!v.ids.includes(id)) v.ids.push(id);
    return v;
  }
  const key = (a: number,b: number) => Math.min(a,b)*65536 + Math.max(a,b);
  const faces = panels.map(({quad, woven})=>{
    const points = quad.map(vertex);
    const center = average(points.map(v=>v.p));
    const sides = points.map((v,i)=>{
      const next = points[(i+1)%4];
      const id=key(v.ids[0],next.ids[0]);
      if (!edges.has(id)) edges.set(id,{midpoint:average([v.p,next.p]), faces:[]});
      const edge=edges.get(id)!;
      edge.faces.push(center);
      v.edges.add(edge);
      next.edges.add(edge);
      v.faces.push(center);
      return edge;
    });
    return {quad,woven,center,sides};
  });
  for (const v of vertices.values()) {
    const n = v.edges.size;
    if (v.faces.length!==n || n<3) continue;
    const F = average(v.faces);
    const R = average(Array.from(v.edges,e=>e.midpoint));
    // Blend back some of the authored creases at trouser cuffs and elbows.
    const p = lerp(v.p,average([F,R,R]),2.35/n);
    for (const id of v.ids) {
      for (let i=0; i<3; i++) positions[3*id+i] = p[i];
    }
  }
  const newIds = new Map<number,number>();
  for (const {quad,woven,center,sides} of faces) {
    const p = derive(quad,center);
    const m = sides.map(({midpoint,faces},i)=>{
      const a=quad[i],b=quad[(i+1)%4],id=key(a,b);
      const point = faces.length===2 ? lerp(midpoint,average(faces),.39) : midpoint;
      if (!newIds.has(id)) newIds.set(id,derive([a,b],point));
      return newIds.get(id)!;
    });
    for (let i=0; i<4; i++) output([quad[i],m[i],p,m[(i+3)%4]], woven);
  }
}

export type { Panel };

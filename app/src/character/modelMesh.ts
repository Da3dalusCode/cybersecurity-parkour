import * as THREE from 'three';
import { drape, type Panel } from './modelDrape';

export type Point = [number, number, number];
export type Skin = string | Record<string, number>;
export type Ring = [height: number, halfWidth: number, halfDepth: number, z?: number, x?: number];
export type Sample = (p: Point, t: number, row: number) => Skin;
export type Form = (p: Point, t: number, row: number) => void;
export const TAU = Math.PI * 2;

export function blend(a: string, b: string, t: number): Skin {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return { [a]: 1 - t, [b]: t };
}

/** Piecewise linear weights with explicit control over the transitions at each joint. */
export function chain(stops: [number, string, string?, number?][]) {
  const weights = stops.map(([, a, b, t]) => b ? { [a]: 1 - t!, [b]: t! } : { [a]: 1 });
  return (n: number): Skin => {
    const i = stops.findIndex(([at]) => n <= at);
    if (i < 1) return weights[i === 0 ? 0 : weights.length - 1];
    const t = (n - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]);
    const result: Record<string, number> = {};
    for (const [k, v] of Object.entries(weights[i - 1])) result[k] = v * (1 - t);
    for (const [k, v] of Object.entries(weights[i])) result[k] = (result[k] || 0) + v * t;
    return result;
  };
}

/** Small repeating weave. This is the only image in the model, generated once at load. */
function sweaterTexture() {
  const size = 32;
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < data.length; i += 4) {
    const x = (i / 4) % size, y = Math.floor(i / 4 / size);
    const r = Math.min(Math.hypot(x - 8, y - 8), Math.hypot(x - 24, y - 24));
    const v = 26 + Math.max(0, Math.min(1, 2.85 - r)) * 205;
    data.set([v, v, v, 255], i);
  }
  const map = new THREE.DataTexture(data, size, size);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

// Tints are linear, like the light accumulated by Three's standard shader.
// One extra vertex attribute avoids separate material passes for each finish.
const sheen = {
  knit: [.094,.102,.125], twill: [.081,.086,.101], leather: [.158,.102,.065],
  face: [.211,.136,.097], hair: [.28,.169,.108], frames: [.058,.052,.045],
  rib: [.079,.082,.125],
};

function softenKey(material: THREE.MeshStandardMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = 'attribute vec3 edgeTint; varying vec3 vEdgeTint;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vEdgeTint = edgeTint;');
    shader.fragmentShader = 'varying vec3 vEdgeTint;\n' + shader.fragmentShader
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        #ifndef FLAT_SHADED
          // Retain a little of the polygonal character in the tailored cloth
          // and even less on skin.
          vec3 plane = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
          normal = normalize(mix(normal,plane,vEdgeTint.r>.18 && vEdgeTint.r<.24 ? .15 : .51));
        #endif`)
      .replace('#include <opaque_fragment>', `
        // Broad window on camera left with a small bounce from the opposite wall.
        vec3 eye = normalize(vViewPosition);
        float edge = pow(1. - saturate(dot(eye,normal)), 2.2);
        float windowLight = smoothstep(-.12,.89,dot(normal,vec3(-.61,.72,-.32)));
        float bounce = saturate(dot(normal,vec3(.9,.35,-.25)));
        float key = dot(normal,vec3(-.66,.66,.36));
        outgoingLight *= clamp(.96 + .26 * key,.74,1.22);
        outgoingLight += vEdgeTint * windowLight *
          (vec3(.22,.20,.18)*windowLight + vec3(.92,.74,.58)*edge);
        outgoingLight += vEdgeTint * vec3(.16,.21,.29) * bounce * edge;
        #include <opaque_fragment>
      `);
  };
}

/** The staff use the three-component material tints. Andrew's custom shader
 * takes a fourth component to distinguish twill, skin, rib and leather. */
export type SurfaceTreatment = {
  sheen: Record<keyof typeof sheen, number[]>;
  texture: () => THREE.Texture;
  lighting: (material: THREE.MeshStandardMaterial)=>void;
  press?: (positions:number[],colors:number[],tints:number[])=>void;
};
const standard: SurfaceTreatment = { sheen, texture:sweaterTexture, lighting:softenKey };

/** A single indexed skinned surface, batched by fabric. Points are authored directly
 * in the bind pose, in metres. Each piece shares the same armature and bind matrix. */
export class Tailor {
  finishType: keyof typeof sheen = 'knit';
  private readonly glints: number[] = [];
  private readonly pos: number[] = [];
  private readonly rgb: number[] = [];
  private readonly uv: number[] = [];
  private readonly joints: number[] = [];
  private readonly weights: number[] = [];
  private readonly solid: number[] = [];
  private readonly knit: number[] = [];
  private readonly skin: number[] = [];
  private readonly palette = new Map<number, THREE.Color>();
  private readonly index: Map<string, number>;
  private panels: Panel[] = [];

  private readonly channels: number;
  constructor(bones: THREE.Bone[], private treatment: SurfaceTreatment=standard) {
    this.channels=treatment.sheen.knit.length;
    this.index = new Map(bones.map((bone, i) => [bone.name, i]));
  }

  get count() { return this.pos.length / 3; }

  point(p: Point, color: number, skin: Skin, u = 0, v = 0): number {
    if (!this.palette.has(color)) this.palette.set(color, new THREE.Color(color));
    const c = this.palette.get(color)!;
    const id = this.pos.length / 3;
    this.pos.push(...p);
    this.rgb.push(c.r, c.g, c.b);
    this.glints.push(...this.treatment.sheen[this.finishType]);
    this.uv.push(u, v);
    const influences = (typeof skin === 'string' ? [[skin, 1]] as [string, number][] : Object.entries(skin))
      .filter(([, value]) => value > 0);
    const total = influences.reduce((s, [, n]) => s + n, 0);
    if (!total || influences.length > 4) throw new Error('Invalid weights on Andrew');
    for (const [name, n] of influences) {
      const joint = this.index.get(name);
      if (joint === undefined) throw new Error('Missing bone ' + name);
      this.joints.push(joint);
      this.weights.push(n / total);
    }
    for (let i = influences.length; i < 4; i++) {
      this.joints.push(0);
      this.weights.push(0);
    }
    return id;
  }

  triangle(a: number, b: number, c: number) { this.solid.push(a, b, c); }

  strip(a: number[], b: number[], surface: 'skin' | 'knit' | 'flat' | 'drape' = 'flat') {
    const index = surface==='skin' ? this.skin : this.solid;
    for (let i = 1; i < a.length; i++) {
      if (surface==='knit' || surface==='drape') {
        this.panels.push({quad: [a[i-1],a[i],b[i],b[i-1]],woven:surface==='knit'});
      }
      else if (i % 2) index.push(a[i-1], a[i], b[i-1], a[i], b[i], b[i-1]);
      else index.push(a[i-1], a[i], b[i], a[i-1], b[i], b[i-1]);
    }
  }

  // Interpolate all four attributes at an edge midpoint or panel centre.
  private derive(ids: number[], p: Point) {
    const weights = new Map<number,number>();
    let r=0,g=0,b=0,u=0,v=0;
    for (const id of ids) {
      r+=this.rgb[id*3];g+=this.rgb[id*3+1];b+=this.rgb[id*3+2];
      u+=this.uv[id*2];v+=this.uv[id*2+1];
      for (let j=id*4;j<id*4+4;j++) {
        if (this.weights[j]===0) continue;
        const joint=this.joints[j];
        weights.set(joint,(weights.get(joint)??0)+this.weights[j]);
      }
    }
    const entries=Array.from(weights).sort((a,b)=>b[1]-a[1] || a[0]-b[0]).slice(0,4);
    const total=entries.reduce((sum,entry)=>sum+entry[1],0);
    for (let i=0;i<4;i++) {
      this.joints.push(entries[i]?.[0]??0);
      this.weights.push((entries[i]?.[1]??0)/total);
    }
    const id=this.pos.length/3, n=ids.length;
    this.pos.push(...p);
    const begin=ids[0]*this.channels;
    this.glints.push(...this.glints.slice(begin,begin+this.channels));
    this.rgb.push(r/n,g/n,b/n);
    this.uv.push(u/n,v/n);
    return id;
  }

  /** Closed tailored cross sections ordered vertically. Front centre lies on +Z. */
  loft(rings: Ring[], n: number, color: number, skin: Skin | Sample,
       shape?: Form, soft = false) {
    const rows: number[][] = [];
    rings.forEach(([y, rx, rz, z = 0, x = 0], j) => {
      const row: number[] = [];
      for (let i = 0; i <= n; i++) {
        const t = (i % n) / n * TAU;
        const p: Point = [x + rx * Math.sin(t), y, z + rz * Math.cos(t)];
        shape?.(p, t, j);
        row.push(this.point(p, color, typeof skin === 'function' ? skin(p, t, j) : skin));
      }
      if (j) this.strip(rows[j - 1], row, soft ? 'drape' : 'flat');
      rows.push(row);
    });
    for (let i = 1; i < n - 1; i++) {
      this.triangle(rows[0][0], rows[0][i + 1], rows[0][i]);
      const top = rows[rows.length - 1];
      this.triangle(top[0], top[i], top[i + 1]);
    }
  }

  oval([x, y, z]: Point, [rx, ry, rz]: Point, color: number, skin: Skin,
       sides = 10, bands = 6) {
    const rings: Ring[] = [];
    for (let i = 0; i <= bands; i++) {
      const a = (i / bands - .5) * Math.PI;
      const scale = Math.max(.08, Math.cos(a));
      rings.push([y + Math.sin(a) * ry, rx * scale, rz * scale, z, x]);
    }
    this.loft(rings, sides, color, skin);
  }

  /** Tapered path with parallel transported frames for laces, rims and seams. */
  cord(path: Point[], radius: number | number[], color: number, skin: Skin | Sample, n = 5) {
    let last: number[] = [];
    const axis = new THREE.Vector3(), normal = new THREE.Vector3(), binormal = new THREE.Vector3();
    path.forEach((p, j) => {
      const prev = path[Math.max(0, j - 1)], next = path[Math.min(path.length - 1, j + 1)];
      axis.set(next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]).normalize();
      if (j === 0) normal.set(0, Math.abs(axis.y) > .85 ? 0 : 1, Math.abs(axis.y) > .85 ? 1 : 0);
      binormal.crossVectors(axis, normal).normalize();
      normal.crossVectors(binormal, axis).normalize();
      const row: number[] = [];
      const r = typeof radius === 'number' ? radius : radius[j];
      for (let i = 0; i < n; i++) {
        const a = i * TAU / n;
        const point = new THREE.Vector3(...p).addScaledVector(normal, Math.cos(a) * r)
          .addScaledVector(binormal, Math.sin(a) * r).toArray() as Point;
        row.push(this.point(point, color, typeof skin === 'function' ? skin(point, a, j) : skin));
      }
      row.push(row[0]);
      if (j) this.strip(last, row);
      if (!j || j === path.length - 1) {
        for (let i = 1; i < n - 1; i++) {
          if (j) this.triangle(row[0], row[i], row[i+1]);
          else this.triangle(row[0], row[i+1], row[i]);
        }
      }
      last = row;
    });
  }

  finish() {
    drape(this.panels,this.pos,this.derive.bind(this),([a,b,c,d],woven)=>{
      const out=woven ? this.knit : this.skin;
      out.push(a,b,c,a,c,d);
    });
    this.treatment.press?.(this.pos,this.rgb,this.glints);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.rgb, 3));
    geo.setAttribute('edgeTint', new THREE.Float32BufferAttribute(this.glints, this.channels));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.joints, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.weights, 4));
    geo.setIndex(this.solid.concat(this.knit, this.skin));
    geo.addGroup(0, this.solid.length, 0);
    if (this.knit.length) geo.addGroup(this.solid.length, this.knit.length, 1);
    if (this.skin.length) geo.addGroup(this.solid.length+this.knit.length, this.skin.length, 2);
    geo.computeVertexNormals();
    this.joinSeams(geo);
    const plain = new THREE.MeshStandardMaterial({
      vertexColors: true, flatShading: true, side: THREE.DoubleSide, roughness: .85,
    });
    const cloth = plain.clone();
    cloth.flatShading = false;
    const skin = plain.clone();
    skin.flatShading = false;
    skin.name = 'Skin and soft tailoring';
    skin.roughness = .79;
    cloth.map = this.treatment.texture();
    cloth.name = 'Microdot quarter zip';
    plain.name = 'Faceted color';
    [plain,cloth,skin].forEach(this.treatment.lighting);
    const mesh = new THREE.SkinnedMesh(geo, [plain, cloth, skin]);
    mesh.name = 'Andrew • skin';
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    // Include the full reach of the limbs in dynamic poses without CPU skinning every frame.
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 2.5);
    return mesh;
  }

  private joinSeams(geometry: THREE.BufferGeometry) {
    // Mirrored sewing patterns can wind in opposite directions. Align the
    // normals at duplicate seam vertices without mirroring the UVs as well.
    const seams=new Map<string, number[]>();
    const normal=geometry.getAttribute('normal');
    const group=new Set(this.skin.concat(this.knit));
    for (const i of group) {
      const key=this.pos.slice(i*3,i*3+3).map(n=>Math.round(n*1e6)).join('/');
      if (!seams.has(key)) seams.set(key,[]);
      seams.get(key)!.push(i);
    }
    for (const seam of seams.values()) {
      if (seam.length<2) continue;
      const unit=seam.map(i=>new THREE.Vector3().fromBufferAttribute(normal,i));
      const sum=unit[0].clone();
      for (const n of unit.slice(1)) sum.addScaledVector(n,n.dot(unit[0])<0?-1:1);
      sum.normalize();
      seam.forEach((id,j)=>{
        const sign = unit[j].dot(sum)<0?-1:1;
        normal.setXYZ(id,sign*sum.x,sign*sum.y,sign*sum.z);
      });
    }
  }
}

import { Bone, BufferGeometry, type SkinnedMesh } from 'three';
import type { Point } from './modelMesh';

// The jaw is also the signal available during tape playback. Drive the soft
// tissue correction here, after the animator writes the pose, so IK, preview,
// replay and shadow passes all see the same expression.
export class Jaw extends Bone {
  weights?: number[];
  override updateMatrix() {
    super.updateMatrix();
    if (!this.weights) return;
    const t = Math.max(0,Math.min(1,(this.rotation.x-.018)/.19));
    this.weights[0] = 1-(1-t)**2;
  }
}

// One expression sculpt in bind space. Vertex corrections (mm) precede jaw
// skinning. The tooth row is rigid. The cheeks and mouth margins move around it.
export class Shout {
  private changes = new Map<number,Point>();
  private eyes: [number,number,number][] = [];

  eye(first: number, end: number, side: number) {
    this.eyes.push([first,end,side]);
  }

  mark(id: number, side: number, x: number, y: number, z: number) {
    this.changes.set(id,[side*x,y,z]);
    return id;
  }

  margin(id: number, side: number, col: number, row: number) {
    const dx = [0,1.4,2.7,4.4,5.4,6.1][col];
    const dy = [
      [-10,-9.5,-8.5,-6.5,-1.5,9], // lower lip
      [8,8.4,8.7,8.5,8.7,9],           // upper lip
      [4,4,5,6,7,9],               // roof
      [-8,-7,-6,-4,1,9],           // tongue
      [-4,-4.5,-5,-4,1,9],         // throat
    ][row][col];
    return this.mark(id,side,dx,dy,[1.5,1.5,1,.4,-.6,-1.5][col]);
  }

  face(id: number, side: number, row: number, col: number, x: number) {
    if ((row===6 || row===7) && col<=5) return this.margin(id,side,col,row-6);
    if (row<5) {
      const extent = Math.max(0,1-(x/77)**2);
      return this.mark(id,side,extent*x*.089,-extent*(7+row*.5),extent);
    }
    if (row===5 && col<=5) {
      return this.mark(id,side,[0,1.4,2.7,4.4,5.4,6.1][col],[-10,-10,-9,-7,-2,7][col],.7);
    }
    if (row===8 && col<=5) {
      return this.mark(id,side,[0,1,2.7,4.4,5.4,6.1][col],[7,7,8,8,8,8][col],.75);
    }
    if (row>=5 && row<=14) {
      // Raise the cheek pad and gather the smile line to the side of the nose.
      const pad=Math.max(0,1-Math.abs(x-48)/40);
      const pull=Math.max(0,1-Math.abs(row-7)/9);
      return this.mark(id,side,pad*pull*6,pad*pull*7,pad*(row>8?2.5:-.9));
    }
    if (row===17 || row===18) {
      const arch=Math.max(0,1-Math.abs(x-37)/43);
      return this.mark(id,side,0,arch*(5+side*1.25),arch*.45);
    }
    return id;
  }

  install(mesh: SkinnedMesh, jaw: Jaw) {
    const geometry=mesh.geometry;
    const base=geometry.getAttribute('position');
    const position=base.clone();
    // A slight squint and uneven cheek lift. Keep it in lid space so the
    // independent blink still closes all the way over the iris.
    for (const [first,end,side] of this.eyes) {
      for (let i=first; i<end; i++) {
        const dy=base.getY(i)*1000-1657;
        this.mark(i,side,0,1.18+.45*side-.18*dy,.4);
      }
    }
    for (const [id,[dx,dy,dz]] of this.changes) {
      position.setXYZ(id,base.getX(id)+dx*.001,base.getY(id)+dy*.001,base.getZ(id)+dz*.001);
    }
    position.name='Cybersecurity';
    const posed=new BufferGeometry();
    posed.setIndex(geometry.getIndex());
    posed.setAttribute('position',position);
    posed.computeVertexNormals();
    // Preserve the joined normals of the clothing and the hair beneath the brow.
    const normal=geometry.getAttribute('normal').clone();
    const raised=posed.getAttribute('normal');
    for (const id of this.changes.keys()) {
      normal.setXYZ(id,raised.getX(id),raised.getY(id),raised.getZ(id));
    }
    geometry.morphAttributes.position=[position];
    geometry.morphAttributes.normal=[normal];
    mesh.updateMorphTargets();
    jaw.weights=mesh.morphTargetInfluences;
  }
}

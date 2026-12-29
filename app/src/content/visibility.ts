import { Box3, Frustum, Matrix4, Mesh, Vector3, type Camera, type Group, type Object3D } from 'three'
import { CEILING, WING_CEILING, WING_ENTRIES } from './layout'

// The room boundary has a few large openings. Intersect the camera frustum
// with that wall once per frame, then project each batch onto the visible part
// of the openings. A partial overlap always retains the whole batch.
class Portals {
  private left = -Infinity
  private right = Infinity
  constructor(private z:number,private openings:readonly (readonly [number,number])[],private height=CEILING) {}

  update(view:Frustum) {
    this.left=-Infinity
    this.right=Infinity
    for (const {normal:n,constant} of view.planes) {
      const edge = -constant-n.z*this.z-Math.max(0,n.y*this.height)
      if(n.x>1e-6) this.left=Math.max(this.left,edge/n.x-.12)
      if(n.x< -1e-6) this.right=Math.min(this.right,edge/n.x+.12)
    }
  }

  visible(camera:Vector3,b:Box3) {
    const {min,max}=b
    if((camera.z-this.z)*(min.z-this.z)>=0 || (camera.z-this.z)*(max.z-this.z)>=0) return true
    const u=(this.z-camera.z)/(min.z-camera.z), v=(this.z-camera.z)/(max.z-camera.z)
    const low=Math.max(this.left,camera.x+Math.min(u*(min.x-camera.x),v*(min.x-camera.x)))
    const high=Math.min(this.right,camera.x+Math.max(u*(max.x-camera.x),v*(max.x-camera.x)))
    if(high<low)return false
    for(const [left,right] of this.openings) if(high>left-.14 && low<right+.14)return true
    return false
  }
}

function visibleByTrainingRoom(camera: Vector3,b: Box3) {
  const {min,max}=b
  if ((camera.x<10.8 && min.x>11.2) || (camera.x>11.2 && max.x<10.8)) {
    const u=(11-camera.x)/(min.x-camera.x), v=(11-camera.x)/(max.x-camera.x)
    const low=camera.z+Math.min(u*(min.z-camera.z),v*(min.z-camera.z))
    const high=camera.z+Math.max(u*(max.z-camera.z),v*(max.z-camera.z))
    if(low>25.42 && high<32.98)return false
  }
  return true
}

export function officeVisibility(room:Group, workers:Group, studio:Group) {
  const sections:Array<{part:Object3D,bounds:Box3}>=[]
  const view=new Frustum(),vp=new Matrix4()
  const south=new Portals(18,WING_ENTRIES)
  // The copy-room wall ends at the studio, but the two walls across
  // reception and the production bays extend all the way west.
  const north=new Portals(-6,[[-Infinity,-9],[-1.75,1.75],[13.6,19.4]])
  const production=new Portals(42,[[-8.5,-4.5],[11,14.75]],WING_CEILING)
  const west=new Set<Object3D>()
  studio.traverse(part=>west.add(part))
  room.updateMatrixWorld(true)
  room.traverse(part=>{
    if(!(part instanceof Mesh))return
    const data=part.geometry
    if(!data.boundingBox)data.computeBoundingBox()
    const bounds=data.boundingBox!.clone().applyMatrix4(part.matrixWorld)
    // Snapshot moving shutters in their closed position. As they roll
    // upwards the whole travel remains inside this original envelope.
    const inProduction=bounds.min.z>=41.99&&bounds.max.z>43
    // Include offscreen casters up-sun of the shot. The shadow direction is
    // the opposite of lighting()'s (-.59, 1, .355) directional light.
    if(part.castShadow) {
      bounds.max.x+=.61*bounds.max.y
      bounds.min.z-=.38*bounds.max.y
      bounds.min.y=Math.min(0,bounds.min.y)
    }
    bounds.expandByScalar(.13)
    // Backdrops, skirting and shadow margins can straddle a portal even
    // though the room can only be seen through one side of that portal.
    if(west.has(part))bounds.max.z=Math.min(bounds.max.z,17.99)
    if(inProduction)bounds.min.z=Math.max(bounds.min.z,42.01)
    sections.push({part,bounds})
  })
  // Stationary actors can lean and gesture within this envelope. Their local
  // skinned bounds do not need to be re-evaluated to skip a distant room.
  for(const part of workers.children) {
    const bounds=new Box3().setFromCenterAndSize(part.position,new Vector3(2.23,4.1,2.23))
    bounds.max.x+=.7
    sections.push({part,bounds})
  }
  return (camera:Camera)=>{
    view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    north.update(view)
    south.update(view)
    production.update(view)
    for(const section of sections){
      const {part,bounds}=section, p=camera.position
      const dx=Math.max(0,bounds.min.x-p.x,p.x-bounds.max.x)
      const dz=Math.max(0,bounds.min.z-p.z,p.z-bounds.max.z)
      // The ground-floor fog is fully opaque at 65 m. The east courtyard
      // is visible through exterior windows, independently of the doors.
      part.visible=dx*dx+dz*dz<=65*65 && view.intersectsBox(bounds) && (bounds.min.x>21 ||
        (south.visible(p,bounds)&&north.visible(p,bounds)&&production.visible(p,bounds)&&visibleByTrainingRoom(p,bounds)))
    }
  }
}

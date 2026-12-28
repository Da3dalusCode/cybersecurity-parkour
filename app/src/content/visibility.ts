import { Box3, Frustum, Matrix4, Mesh, Vector3, type Camera, type Group, type Object3D } from 'three'
import { CEILING, WING_ENTRIES } from './layout'

// The room boundary has a few large openings. Intersect the camera frustum
// with that wall once per frame, then project each batch onto the visible part
// of the openings. A partial overlap always retains the whole batch.
class Portals {
  private left = -Infinity
  private right = Infinity
  constructor(private z:number,private openings:readonly (readonly [number,number])[]) {}

  update(view:Frustum) {
    this.left=-Infinity
    this.right=Infinity
    for (const {normal:n,constant} of view.planes) {
      const edge = -constant-n.z*this.z-Math.max(0,n.y*CEILING)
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

export function officeVisibility(room:Group, workers:Group) {
  const sections:Array<{part:Object3D,bounds:Box3}>=[]
  const view=new Frustum(),vp=new Matrix4()
  const south=new Portals(18,WING_ENTRIES)
  const north=new Portals(-6,[[-1.75,1.75],[13.6,19.4]])
  room.updateMatrixWorld(true)
  room.traverse(part=>{
    if(!(part instanceof Mesh))return
    const data=part.geometry
    if(!data.boundingBox)data.computeBoundingBox()
    const bounds=data.boundingBox!.clone().applyMatrix4(part.matrixWorld)
    // Include offscreen casters up-sun of the shot. The shadow direction is
    // the opposite of lighting()'s (-.59, 1, .355) directional light.
    if(part.castShadow) {
      bounds.max.x+=.61*bounds.max.y
      bounds.min.z-=.38*bounds.max.y
      bounds.min.y=Math.min(0,bounds.min.y)
    }
    bounds.expandByScalar(.13)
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
    for(const section of sections){
      const {part,bounds}=section, p=camera.position
      const exterior=bounds.max.x< -9 || bounds.min.x>21
      part.visible=view.intersectsBox(bounds) && (exterior ||
        (south.visible(p,bounds)&&north.visible(p,bounds)&&visibleByTrainingRoom(p,bounds)))
    }
  }
}

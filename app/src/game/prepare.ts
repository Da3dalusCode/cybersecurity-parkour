import {
  Box3, Frustum, Matrix4, Mesh, SRGBColorSpace, StaticDrawUsage, Vector3, Vector4, WebGLRenderTarget,
  type Camera, type Object3D, type PerspectiveCamera, type Scene, type WebGLRenderer
} from 'three'

// Furniture is batched by material. Its bounding sphere can cover an entire
// room, even when the camera sees just one row. Keep the original index order
// and single draw call, trimming invisible runs from either end of each pass.
const chunk=128*3
export function trimBatches(root:Object3D){
  const view=new Frustum(),matrix=new Matrix4(),point=new Vector3()
  root.traverse(mesh=>{
    if(!(mesh instanceof Mesh)||mesh.type!=='Mesh'||!mesh.frustumCulled)return
    // Only plain, static, indexed batches. Leave existing render hooks
    // intact, including those already installed on a previous quality preset.
    const defaults=Mesh.prototype
    if(mesh.onBeforeRender!==defaults.onBeforeRender||mesh.onAfterRender!==defaults.onAfterRender||
      mesh.onBeforeShadow!==defaults.onBeforeShadow||mesh.onAfterShadow!==defaults.onAfterShadow)return
    const g=mesh.geometry,index=g.index,positions=g.attributes.position
    if(!index||index.count<12000||g.groups.length||g.drawRange.start||g.drawRange.count!==Infinity||
      !g.attributes.color||!g.attributes.uv||g.morphAttributes.position||positions.usage!==StaticDrawUsage||
      index.usage!==StaticDrawUsage||Array.isArray(mesh.material)||mesh.material.transparent||
      mesh.material.displacementMap||mesh.material.isShaderMaterial)return
    const bounds:Box3[]=[]
    for(let i=0;i<index.count;i+=chunk){
      const box=new Box3(),end=Math.min(i+chunk,index.count)
      for(let j=i;j<end;j++)box.expandByPoint(point.fromBufferAttribute(positions,index.getX(j)))
      bounds.push(box.expandByScalar(.03))
    }
    // Transform the planes to local space so even a moving parent group
    // needs only one matrix update. Shadow and color cameras see different runs.
    function select(camera:Camera){
      if(!mesh.frustumCulled)return // include the entire mesh in shader preparation
      matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld)
      view.setFromProjectionMatrix(matrix)
      let a=0,b=bounds.length
      while(a<b&&!view.intersectsBox(bounds[a]))a++
      while(b>a&&!view.intersectsBox(bounds[b-1]))b--
      if(a===b)g.setDrawRange(0,0)
      else g.setDrawRange(a*chunk,Math.min(index.count,b*chunk)-a*chunk)
    }
    const restore=()=>g.setDrawRange(0,Infinity)
    mesh.onBeforeRender=(_gl,_scene,camera)=>select(camera)
    mesh.onBeforeShadow=(_gl,_scene,_camera,shadowCamera)=>select(shadowCamera)
    mesh.onAfterRender=mesh.onAfterShadow=restore
  })
}

// The renderer links programs on first use. Queue color programs together,
// then draw a tiny frame so shadow casters and out-of-view props are ready
// before a sprint can bring them on screen. Keep the normal shader checks.
export function prepareFloor(gl:WebGLRenderer,scene:Scene,camera:PerspectiveCamera,post:boolean){
  trimBatches(scene)
  const hidden:Object3D[]=[],culled:Object3D[]=[]
  const previous=gl.getRenderTarget()
  const viewport=gl.getViewport(new Vector4())
  const scratch=post?new WebGLRenderTarget(2,2):null
  if(scratch)scratch.texture.colorSpace=SRGBColorSpace
  try{
    if(scratch)gl.setRenderTarget(scratch)
    else gl.setViewport(0,0,2,2)
    scene.traverse(node=>{
      if(!node.visible){hidden.push(node);node.visible=true}
      if(node.frustumCulled){culled.push(node);node.frustumCulled=false}
    })
    gl.compile(scene,camera)
    gl.render(scene,camera)
  }finally{
    for(const node of hidden)node.visible=false
    for(const node of culled)node.frustumCulled=true
    gl.setRenderTarget(previous)
    gl.setViewport(viewport)
    scratch?.dispose()
  }
}

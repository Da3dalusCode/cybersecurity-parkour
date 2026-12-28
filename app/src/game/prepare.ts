import {SRGBColorSpace, Vector4, WebGLRenderTarget, type Object3D, type PerspectiveCamera, type Scene, type WebGLRenderer} from 'three'

// The renderer links programs on first use. Queue color programs together,
// then draw a tiny frame so shadow casters and out-of-view props are ready
// before a sprint can bring them on screen. Keep the normal shader checks.
export function prepareFloor(gl:WebGLRenderer,scene:Scene,camera:PerspectiveCamera,post:boolean){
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

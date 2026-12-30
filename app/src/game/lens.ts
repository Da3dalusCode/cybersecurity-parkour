import {
  BufferGeometry, DepthTexture, Float32BufferAttribute, Mesh, NoBlending, OrthographicCamera,
  ShaderMaterial, SRGBColorSpace, UnsignedIntType, Vector2, WebGLRenderTarget, type Scene,
  type PerspectiveCamera, type WebGLRenderer
} from 'three'

// A single pass for contact shadows, gentle focus falloff and the warm window light.
// Work in linear RGB. Depth comparisons use view-space metres, never a screen mask.
const fragmentShader = `
varying vec2 uv0;
uniform sampler2D frame;
uniform sampler2D depth;
uniform vec2 texel;
uniform vec2 extent;
vec2 inside(vec2 uv) {
  return clamp(uv,.5*texel,1.-.5*texel)*extent;
}
uniform vec2 clipPlane;
uniform float strength;
uniform vec2 rush;
float meters(vec2 uv) {
  float z=texture2D(depth,inside(uv)).r;
  return clipPlane.x*clipPlane.y / (clipPlane.y-z*(clipPlane.y-clipPlane.x));
}
float relief(float dz) {
  return clamp(dz*18.,-1.,1.) * (1.-smoothstep(.086,.31,abs(dz)));
}
float pairOfSamples(float z,vec2 delta) {
  return max(0.,relief(z-meters(uv0+delta)) + relief(z-meters(uv0-delta)));
}
// Draw tapered strokes only in the outside quarter on either side of the
// runner. Each ray has a different phase and speed, driven by simulation time.
vec3 slipstream(vec2 uv,vec3 color){
  float radius=abs(uv.x-.5);
  float y=(uv.y-.66)/radius;
  float ray=y*11.;
  float id=floor(ray)+step(.5,uv.x)*37.;
  float seed=fract(.3761*id+.198*id*id);
  float t=fract(rush.y*(1.3+1.4*seed)+fract(6.12*seed));
  float end=.28+.34*t;
  float along=(end-radius)/(.08+.14*seed);
  float across=abs(fract(ray)-.25-.5*fract(18.6*seed))*radius/11.;
  float width=(.0008+.003*seed)*(1.-along);
  float mark=(1.-smoothstep(width-texel.y,width+texel.y,across))
    *smoothstep(0.,.055,along)*(1.-smoothstep(.72,1.,along));
  float fade=smoothstep(.28,.45,radius)*(1.-smoothstep(.68,.91,uv.y));
  vec3 tone=mix(vec3(1.,.92,.67),vec3(1.,.59,.12),step(.68,seed));
  return mix(color,tone,.74*rush.x*fade*mark);
}
void main(){
  float z=meters(uv0);
  vec3 c=texture2D(frame,inside(uv0)).rgb;
  vec2 r=vec2(texel.x/texel.y,1.)*(.036/max(1.,z));
  float occ=pairOfSamples(z,vec2(.39,.0)*r)+pairOfSamples(z,vec2(.0,.49)*r)
           +pairOfSamples(z,vec2(.76,.67)*r)+pairOfSamples(z,vec2(-.62,.8)*r);
  // Use the in-focus samples for local contrast. Only the distant office
  // and near-field obstructions move outside the circle of confusion.
  float blur = max(smoothstep(7.,23.,z),1.-smoothstep(.14,.74,z));
  vec2 circle=texel*(1.06+blur*.42);
  vec3 nearby=texture2D(frame,inside(uv0+vec2(.87,.51)*circle)).rgb
            +texture2D(frame,inside(uv0-vec2(.87,.51)*circle)).rgb
            +texture2D(frame,inside(uv0+vec2(-.51,.87)*circle)).rgb
            +texture2D(frame,inside(uv0-vec2(-.51,.87)*circle)).rgb;
  vec3 detail=c-nearby*.25;
  vec3 b=mix(c+.38*clamp(detail,-.014,.022),c-.46*detail,blur);
  b*=1.-min(.48,occ*.16);
  float light=dot(b,vec3(.2126,.7152,.0722));
  // Split the shadows and highlights like the teal and gold inks on the
  // copy-room wall. Keep the midtones neutral for faces and printed signs.
  b=mix(vec3(light),b,1.12);
  b*=mix(vec3(.83,1.,1.10),vec3(1.17,1.07,.99),smoothstep(.01,.42,light));
  b=pow(max(b,vec3(0.)),vec3(1.105))*1.14;
  b+=vec3(.0035,.0075,.015)*(1.-smoothstep(.02,.17,light));
  vec3 top=max(vec3(0.),b-.702);
  b+=top/(vec3(1.)+1.72*top)-top;
  // Put a key line on one edge of near silhouettes, an ink line on the
  // other. Use the same two depth taps at every resolution and distance.
  vec2 stroke=vec2(-1.18,1.32)*texel;
  float rim = smoothstep(.07,.24,(meters(uv0+stroke)-z)/z);
  float ink = smoothstep(.06,.19,(meters(uv0-stroke)-z)/z);
  float nearField=1.-smoothstep(4.,11.,z);
  b = mix(b,vec3(.005,.014,.024),.77*ink*nearField);
  b += vec3(.20,.145,.082)*rim*nearField;
  vec2 at=uv0-.5;
  b*=1.-.28*smoothstep(.096,.58,dot(at,at));
  if(rush.x>0. && abs(at.x)>.28)b=slipstream(uv0,b);
  gl_FragColor=vec4(mix(c,b,strength),1.);
  #include <colorspace_fragment>
}
`

export function createLens(gl:WebGLRenderer) {
  const size=new Vector2(),output=new Vector2(),minSize=new Vector2(1,1)
  const target=new WebGLRenderTarget(1,1,{samples:Math.min(gl.capabilities.maxSamples,4)})
  target.texture.colorSpace=SRGBColorSpace
  target.depthTexture=new DepthTexture(1,1,UnsignedIntType)
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const uniforms={
    frame:{value:target.texture},depth:{value:target.depthTexture},texel:{value:new Vector2()},
    extent:{value:new Vector2(1,1)},clipPlane:{value:new Vector2()},strength:{value:1},rush:{value:new Vector2()}
  }
  const shader=new ShaderMaterial({
    uniforms,blending:NoBlending,depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 uv0;
      void main(){ uv0=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader
  })
  const triangle=new Mesh(geometry,shader)
  triangle.frustumCulled=false
  const flat=new OrthographicCamera()
  const canvas=gl.domElement
  const displayed=new Vector2(1,1)
  const restoreSurface=()=>{
    if(displayed.x===1&&displayed.y===1)return
    displayed.set(1,1)
    canvas.style.transform=''
    canvas.style.transformOrigin=''
  }
  function draw(scene:Scene,camera:PerspectiveCamera,strength:number,scale:number,rush=0,time=0){
    if(!strength){restoreSurface();gl.render(scene,camera);return}
    gl.getDrawingBufferSize(output).max(minSize)
    gl.getSize(size).multiplyScalar(scale).floor().max(minSize).min(output)
    target.setSize(output.x,output.y)
    target.viewport.set(0,0,size.x,size.y)
    target.scissor.copy(target.viewport)
    target.scissorTest=true
    uniforms.extent.value.copy(size).divide(output)
    uniforms.texel.value.set(1/size.x,1/size.y)
    uniforms.clipPlane.value.set(camera.near,camera.far)
    uniforms.rush.value.set(rush,time)
    uniforms.strength.value=strength
    const reset=gl.info.autoReset
    gl.info.autoReset=false
    gl.info.reset()
    gl.setRenderTarget(target)
    gl.render(scene,camera)
    gl.setRenderTarget(null)
    if(size.equals(output)){
      restoreSurface()
      gl.render(triangle,flat)
    }else{
      const dpr=gl.getPixelRatio()
      // Limit both the scene and the lens to the same active rectangle.
      // The browser scales that rectangle like a lower-resolution canvas.
      if(!displayed.equals(uniforms.extent.value)){
        displayed.copy(uniforms.extent.value)
        canvas.style.transformOrigin='left bottom'
        canvas.style.transform='scale('+output.x/size.x+','+output.y/size.y+')'
      }
      gl.setViewport(0,0,size.x/dpr,size.y/dpr)
      gl.render(triangle,flat)
      gl.setViewport(0,0,output.x/dpr,output.y/dpr)
    }
    gl.info.autoReset=reset
  }
  function dispose(){
    restoreSurface()
    target.dispose();shader.dispose();geometry.dispose()
  }
  return {draw,dispose}
}

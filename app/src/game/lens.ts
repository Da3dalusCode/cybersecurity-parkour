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
uniform vec2 clipPlane;
uniform float strength;
float meters(vec2 uv) {
  float z=texture2D(depth,uv).r;
  return clipPlane.x*clipPlane.y / (clipPlane.y-z*(clipPlane.y-clipPlane.x));
}
float relief(float dz) {
  return clamp(dz*18.,-1.,1.) * (1.-smoothstep(.086,.31,abs(dz)));
}
float pairOfSamples(float z,vec2 delta) {
  return max(0.,relief(z-meters(uv0+delta)) + relief(z-meters(uv0-delta)));
}
void main(){
  float z=meters(uv0);
  vec3 c=texture2D(frame,uv0).rgb;
  vec2 r=vec2(texel.x/texel.y,1.)*(.036/max(1.,z));
  float occ=pairOfSamples(z,vec2(.39,.0)*r)+pairOfSamples(z,vec2(.0,.49)*r)
           +pairOfSamples(z,vec2(.76,.67)*r)+pairOfSamples(z,vec2(-.62,.8)*r);
  // Use the in-focus samples for local contrast. Only the distant office
  // and near-field obstructions move outside the circle of confusion.
  float blur = max(smoothstep(5.3,17.,z),1.-smoothstep(.14,.74,z));
  vec2 circle=texel*(1.06+blur*.42);
  vec3 nearby=texture2D(frame,uv0+vec2(.87,.51)*circle).rgb
            +texture2D(frame,uv0-vec2(.87,.51)*circle).rgb
            +texture2D(frame,uv0+vec2(-.51,.87)*circle).rgb
            +texture2D(frame,uv0-vec2(-.51,.87)*circle).rgb;
  vec3 detail=c-nearby*.25;
  vec3 b=mix(c+.32*clamp(detail,-.014,.022),c-.546*detail,blur);
  b*=1.-min(.41,occ*.142);
  float light=dot(b,vec3(.2126,.7152,.0722));
  // A broad amber key, muted blue-black shadows and a soft shoulder.
  b=mix(vec3(light),b,1.017);
  b*=mix(vec3(1.023,.987,1.033),vec3(1.043,1.04,1.027),smoothstep(.06,.47,light));
  b=pow(max(b,vec3(0.)),vec3(1.058))*1.092;
  b+=vec3(.007,.0053,.0091)*(1.-smoothstep(.02,.21,light));
  vec3 top=max(vec3(0.),b-.702);
  b+=top/(vec3(1.)+1.72*top)-top;
  // Directional rim from the nearest ceiling panels. Depth rejection
  // keeps it off flat paint, paper and lines printed on a screen.
  float rim = smoothstep(.08,.48,meters(uv0+vec2(-1.31,1.6)*texel)-z);
  float key = smoothstep(.04,.34,meters(uv0+vec2(.36,1.24)*texel)-z);
  b += vec3(.059,.051,.049)*(rim+.96*key)*(1.-smoothstep(3.2,7.2,z));
  vec2 at=uv0-.5;
  b*=1.-.176*smoothstep(.096,.63,dot(at,at));
  gl_FragColor=vec4(mix(c,b,strength),1.);
  #include <colorspace_fragment>
}
`

export function createLens(gl:WebGLRenderer) {
  const size=new Vector2()
  const target=new WebGLRenderTarget(1,1,{samples:Math.min(gl.capabilities.maxSamples,4)})
  target.texture.colorSpace=SRGBColorSpace
  target.depthTexture=new DepthTexture(1,1,UnsignedIntType)
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const uniforms={
    frame:{value:target.texture},depth:{value:target.depthTexture},texel:{value:new Vector2()},
    clipPlane:{value:new Vector2()},strength:{value:1}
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
  function draw(scene:Scene,camera:PerspectiveCamera,strength:number){
    if(!strength){gl.render(scene,camera);return}
    gl.getDrawingBufferSize(size)
    target.setSize(size.x,size.y)
    uniforms.texel.value.set(1/size.x,1/size.y)
    uniforms.clipPlane.value.set(camera.near,camera.far)
    uniforms.strength.value=strength
    const reset=gl.info.autoReset
    gl.info.autoReset=false
    gl.info.reset()
    gl.setRenderTarget(target)
    gl.render(scene,camera)
    gl.setRenderTarget(null)
    gl.render(triangle,flat)
    gl.info.autoReset=reset
  }
  function dispose(){
    target.dispose();shader.dispose();geometry.dispose()
  }
  return {draw,dispose}
}

import {BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial} from 'three'

// A small inked exclamation mark in the world, occluded by partitions.
// Share a single mesh design between seats, with no texture or DOM work.
export function surpriseMarks(){
  const positions:number[]=[],colors:number[]=[]
  const ink=new Color('#13233e'),gold=new Color('#ffcc35'),paper=new Color('#fff5d2')
  function shape(points:number[][],tint:Color,layer:number){
    for(let j=2;j<points.length;j++){
      for(const i of [0,j-1,j]){
        const [x,y]=points[i]
        positions.push(x+.17*y,y,layer*.003)
        colors.push(tint.r,tint.g,tint.b)
      }
    }
  }
  // The two rim colours keep the gesture readable against sunlit glass
  // as well as the darker cubicle screens.
  for(const [layer,tint] of [paper,ink,gold].entries()){
    const r=.020-layer*.010
    shape([[-.031-r,-.068-r],[.031+r,-.068-r],[.055+r,.18+r],[-.055-r,.18+r]],tint,layer)
    shape([[-.036-r,-.178-r],[.036+r,-.178-r],[.036+r,-.108+r],[-.036-r,-.108+r]],tint,layer)
  }
  for(const s of [-1,1]){
    const points=[[.092*s,.044],[.172*s,.105],[.18*s,.055]]
    shape(s>0?points.reverse():points,paper,0)
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  const material=new MeshBasicMaterial({vertexColors:true,toneMapped:false})
  material.onBeforeCompile=shader=>{
    // Preserve size in world units while facing both chase and CCTV cameras.
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
      vec4 mvPosition=modelViewMatrix[3];
      mvPosition.xyz+=position*length(modelViewMatrix[0].xyz);
      gl_Position=projectionMatrix*mvPosition;
    `)
  }
  return ()=>{
    const mark=new Mesh(geometry,material)
    mark.name='Startled'
    mark.position.y=1.77
    mark.visible=false
    return mark
  }
}

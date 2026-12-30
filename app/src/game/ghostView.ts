import {Bone, DoubleSide, Group, MathUtils, ShaderMaterial, Skeleton, SkinnedMesh, Vector3, type PerspectiveCamera} from 'three'
import type {Andrew} from '../character/model'
import type {Engine} from './engine'
import {clearance} from './camera'

// Share the tailored mesh but never the live skeleton. In particular a
// ghost cannot move Andrew's hands or change a pose on the CCTV tape.
export function createGhostView(avatar:Andrew){
  const root=new Group(),bones:Record<string,Bone>={}
  root.name='Race ghost'
  root.visible=false
  const bends:[Bone,Bone][]=[]
  const source=avatar.skeleton
  const rig=source.bones.map(original=>{
    const bone=new Bone()
    bone.name=original.name
    bone.position.copy(original.position)
    bones[bone.name]=bone
    if(bone.name.endsWith('Bend'))bends.push([bone,bones[bone.name.slice(0,-4)]])
    const parent=bones[original.parent!.name]??root
    parent.add(bone)
    return bone
  })
  const skeleton=new Skeleton(rig,source.boneInverses)
  const uniforms={fade:{value:0},scan:{value:0}}
  const material=new ShaderMaterial({
    transparent:true,depthWrite:false,side:DoubleSide,forceSinglePass:true,uniforms,
    vertexShader:`
      #include <common>
      #include <skinning_pars_vertex>
      varying vec3 face, eye;
      void main(){
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        #include <project_vertex>
        face=normalMatrix*objectNormal;
        eye=-mvPosition.xyz;
      }`,
    fragmentShader:`
      uniform float fade,scan;
      varying vec3 face, eye;
      void main(){
        float edge=1.-abs(dot(normalize(face),normalize(eye)));
        float line=.5+.5*cos(gl_FragCoord.y*1.57+scan);
        vec3 ink=mix(vec3(.005,.52,.82),vec3(.50,1.,1.),edge*edge);
        gl_FragColor=vec4(ink,fade*(.14+.29*edge+.12*line));
        #include <colorspace_fragment>
      }`
  })
  const mesh=new SkinnedMesh(avatar.mesh.geometry,material)
  mesh.bind(skeleton,avatar.mesh.bindMatrix)
  mesh.boundingSphere=avatar.mesh.boundingSphere!.clone()
  root.add(mesh)
  const rigView={root,bones}
  const view=new Vector3(),offset=new Vector3(),head=new Vector3()
  function positionTag(tag:HTMLElement,cam:PerspectiveCamera){
    bones.head.getWorldPosition(head)
    offset.subVectors(head,cam.position)
    const distance=offset.length()
    if(clearance(cam.position,offset)<distance-.15)return
    head.y+=.32
    head.project(cam)
    if(Math.abs(head.z)>=1||Math.abs(head.x)>.8||head.y<-.55||head.y>.82)return
    // The destination marker occupies the top centre of the chase view.
    // Keep the name clear of it when following directly down the same aisle.
    const side=(1-MathUtils.smoothstep(Math.abs(head.x),.03,.24))*MathUtils.smoothstep(head.y,.25,.5)
    const width=cam.aspect<1?28:14
    const left=(1+head.x)*50+side*width*.66
    if(left<width||left>100-width||head.y>.48&&Math.abs(head.x)>.48)return
    tag.style.left=left+'%'
    tag.style.top=(1-head.y)*50+'%'
    tag.hidden=false
  }
  function update(game:Engine,cam:PerspectiveCamera,show:boolean,reduced:boolean){
    root.visible=false
    const tag=typeof document!=='undefined'?document.getElementById('rival-tag'):null
    if(tag)tag.hidden=true
    const s=game.shift
    if(!show||s.outcome||s.stopped||s.cutaway||s.interaction||s.hurt||s.migrating||game.performing||!game.ghost.play(rigView))return
    // Leave the player and their landing visible while passing. Also fade
    // when a slower ghost would fill the space between camera and runner.
    const runner=avatar.root.position
    offset.subVectors(root.position,runner).setY(0)
    const d=offset.length()
    view.subVectors(cam.position,runner).setY(0).normalize()
    const behind=Math.max(0,view.dot(offset))
    const separation=offset.addScaledVector(view,-behind).length()
    const fade=MathUtils.smoothstep(separation,.62,1.65)*(1-MathUtils.smoothstep(d,16,24))
    if(fade<.01)return
    for(const [bend,joint] of bends)bend.quaternion.identity().slerp(joint.quaternion,.5)
    uniforms.fade.value=fade
    uniforms.scan.value=reduced?0:s.elapsed*3
    root.visible=true
    if(tag&&game.ghost.rival&&fade>.35)positionTag(tag,cam)
  }
  function dispose(){skeleton.dispose();material.dispose()}
  return {root,update,dispose}
}

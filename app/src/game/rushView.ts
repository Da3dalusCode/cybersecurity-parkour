import {BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial, Vector3} from 'three'
import type {Engine} from './engine'
import {VAULT_RANGE} from './rush'

// The timing mark needs every rendered frame, including those between HUD updates.
export function updateVaultCue(distance?:number){
  const el=document.getElementById('vault-cue')
  if(!el)return
  el.hidden=distance===undefined
  if(distance!==undefined)el.style.setProperty('--at',(1-distance/VAULT_RANGE)*100+'%')
}

// Tapered streamers follow the actual hands, including the planted hand in
// a vault. Anchor history in world space and interpolate by simulation time
// so the trail length doesn't depend on how often the GPU draws a frame.
export function createRushView(){
  const count=12, rows=4, lifetime=.21
  const coords=new BufferAttribute(new Float32Array(count*rows*2*3),3)
  const tint=new BufferAttribute(new Float32Array(count*rows*2*4),4)
  const geometry=new BufferGeometry()
  const indices:number[]=[]
  const colors=['#ff6423','#ffae33','#ffde51','#fffbcc'].map(c=>new Color(c))
  const trail=[0,1].map(()=>Array.from({length:count},()=>new Vector3()))
  for(let side=0;side<2;side++){
    for(let i=0;i<count;i++)for(let j=0;j<rows;j++){
      const k=(side*count+i)*rows+j, c=colors[j]
      tint.setXYZW(k,c.r,c.g,c.b,.97*(1-i/count))
      if(i&&j)indices.push(k-rows-1,k-rows,k,k-rows-1,k,k-1)
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position',coords)
  geometry.setAttribute('color',tint)
  const material=new MeshBasicMaterial({vertexColors:true,transparent:true,side:DoubleSide,depthWrite:false,forceSinglePass:true})
  const mesh=new Mesh(geometry,material)
  mesh.frustumCulled=mesh.visible=false
  const hand=new Vector3()
  let last=-1
  function update(game:Engine,enabled:boolean){
    const {avatar,shift:s,frame:f}=game
    const time=s.elapsed, left=s.rush.remaining(time)
    const dt=time-last
    if(!enabled||!left||s.hurt||s.stopped||s.cutaway||s.interaction||s.migrating||s.outcome||game.performing){
      mesh.visible=false
      last=-1
      return 0
    }
    const speed=Math.min(1,Math.hypot(f.velocity.x,f.velocity.z)/8.4)
    const opacity=Math.min(1,left*4)*speed
    for(let side=0;side<2;side++){
      const line=trail[side]
      avatar.bones[side?'rightHand':'leftHand'].getWorldPosition(hand)
      if(last<0||dt<0||dt>.2||line[0].distanceToSquared(hand)>4)for(const v of line)v.copy(hand)
      const step=Math.max(0,dt)*(count-1)/lifetime
      for(let i=count-1;i>0;i--){
        if(i<=step)line[i].lerpVectors(hand,line[0],i/step)
        else {
          const a=i-step, k=Math.floor(a)
          line[i].lerpVectors(line[k],line[Math.min(k+1,count-1)],a-k)
        }
      }
      line[0].copy(hand)
      for(let i=0;i<count;i++){
        const p=line[i], u=i/(count-1)
        const width=.105*(1-u)*Math.min(1,i*.65)
        for(let j=0;j<rows;j++)coords.setXYZ((side*count+i)*rows+j,p.x,p.y+width*(j/(rows-1)-.5),p.z)
      }
    }
    last=time
    mesh.visible=opacity>.12
    material.opacity=opacity
    coords.needsUpdate=true
    return opacity
  }
  return {mesh,update,dispose(){geometry.dispose();material.dispose()}}
}

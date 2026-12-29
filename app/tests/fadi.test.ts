import assert from 'node:assert/strict'
import test from 'node:test'
import {DataTexture, MeshLambertMaterial} from 'three'
import type {Art} from '../src/content/finishes'
import {employee} from '../src/content/staff'

test("Fadi's face texture is local to his mesh and keeps the eye shader coordinates separate", t => {
  const body=new MeshLambertMaterial({vertexColors:true})
  const {mesh,detail}=employee(14,{materials:{body}} as Art)
  const {geometry,material}=mesh
  t.after(()=>{
    geometry.dispose()
    body.dispose()
  })
  assert.ok(material instanceof MeshLambertMaterial)
  assert.equal(body.map,null)
  assert.ok(material.map instanceof DataTexture)
  const uv=geometry.getAttribute('uv'),joints=geometry.getAttribute('skinIndex')
  let face=0,eyes=0
  for(let i=0;i<uv.count;i++){
    const v=uv.getY(i)
    if(v>2){
      assert.equal(joints.getX(i),4)
      eyes++
    }else if(v>0){
      assert.equal(joints.getX(i),1)
      face++
    }
  }
  assert.ok(eyes>0 && face>0)
  const close=geometry.drawRange.count
  detail(64)
  assert.ok(geometry.drawRange.count<close)
  detail(1)
  assert.equal(geometry.drawRange.count,close)
  let released=false
  material.map.addEventListener('dispose',()=>{released=true})
  material.dispose()
  assert.ok(released)
})

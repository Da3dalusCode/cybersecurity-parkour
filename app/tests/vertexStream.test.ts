import test from 'node:test'
import assert from 'node:assert/strict'
import {BoxGeometry,Mesh,MeshBasicMaterial} from 'three'
import {SetBuilder,type Finishes} from '../src/content/geometry'

test('large furniture batches preserve positions, normals, colours, UVs and indices across page boundaries',()=>{
  const model=new SetBuilder(),unit=new BoxGeometry()
  const materials={body:new MeshBasicMaterial()} as Finishes
  const count=142
  for(let i=0;i<count;i++)model.block(i,1,0,1,1,1,'#ffffff')
  const mesh=model.finish('shelves',materials).children[0]
  assert.ok(mesh instanceof Mesh)
  const {position,normal,color,uv}=mesh.geometry.attributes
  const corners=unit.attributes.position.count
  for(const a of [position,normal,color,uv]){
    assert.equal(a.count,corners*count)
    assert.ok(a.array instanceof Float32Array)
    assert.equal(a.array.buffer.byteLength,a.array.byteLength)
  }
  for(let i=0;i<count*corners;i++){
    const j=i%corners
    assert.equal(position.getX(i),Math.floor(i/corners)+unit.attributes.position.getX(j))
    assert.equal(normal.getY(i),unit.attributes.normal.getY(j))
    assert.equal(color.getZ(i),normal.getY(i)<-.6?Math.fround(.84):1)
    assert.equal(uv.getX(i),unit.attributes.uv.getX(j))
    assert.equal(uv.getY(i),unit.attributes.uv.getY(j))
  }
  const ids=unit.index!
  assert.equal(mesh.geometry.index.count,ids.count*count)
  for(let i=0;i<count*ids.count;i++){
    assert.equal(mesh.geometry.index.getX(i),Math.floor(i/ids.count)*corners+ids.getX(i%ids.count))
  }
})

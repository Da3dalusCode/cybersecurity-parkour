import test from 'node:test'
import assert from 'node:assert/strict'
import {Mesh,Vector3} from 'three'
import {createAndrew} from '../src/character/model'
import {createSurgery} from '../src/content/surgery'
import {careSeconds} from '../src/game/session'

test('both medics arrive, the dressing builds in view and the live right foot stays untouched',()=>{
  const live=createAndrew()
  const foot=live.bones.rightFoot,children=foot.children.slice()
  const start=foot.getWorldPosition(new Vector3())
  const shot=createSurgery(live)
  try{
    const medics=shot.scene.children.filter(o=>o.name.startsWith('Medic ·'))
    assert.equal(medics.length,2)
    const injured=shot.scene.getObjectByName('rightFoot')!
    assert.ok(injured&&injured!==foot)
    const ribbon=injured.children.flatMap(node=>node.children).find(o=>o instanceof Mesh) as Mesh
    const draw=()=>ribbon.geometry.drawRange.count
    shot.pose(0,16/9,false)
    assert.ok(medics.every(o=>o.position.z < -5))
    assert.equal(draw(),0)
    shot.pose(2.4,16/9,false)
    assert.ok(medics.every(o=>o.position.z>.5&&o.position.y<.56))
    for(const aspect of [16/9,390/844]){
      let last=0
      for(let i=0;i<careSeconds(2)*60;i+=5){
        shot.pose(i/60,aspect,false)
        assert.ok(draw()>=last)
        last=draw()
        const at=injured.localToWorld(new Vector3(0,-.035,.11)).project(shot.camera)
        assert.ok(Math.abs(at.x)<.65&&Math.abs(at.y)<.6&&Math.abs(at.z)<1)
      }
      assert.equal(draw(),ribbon.geometry.getIndex()!.count)
      assert.ok(medics.every(o=>o.position.y>.86&&Math.abs(o.position.x)>1.25))
    }
    shot.pose(.5,1,true)
    const still=shot.camera.matrixWorld.clone()
    shot.pose(4.2,1,true)
    assert.ok(still.equals(shot.camera.matrixWorld))
    assert.deepEqual(foot.children,children)
    assert.deepEqual(foot.getWorldPosition(new Vector3()),start)
    assert.equal(live.root.getObjectByName('Medic · dressing'),undefined)
  }finally{shot.dispose();live.dispose()}
})

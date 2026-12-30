import assert from 'node:assert/strict'
import test from 'node:test'
import {PerspectiveCamera} from 'three'
import {WORLD,ceilingAt} from '../src/content/building'
import {DT,Engine} from '../src/game/engine'
import {clearInput,lift,look,press} from '../src/game/input'
import {home,patch,request,start,state} from '../src/game/session'
import {vaultKey} from './manual'

const arch=WORLD.find(b=>b.label==='arch')!
const roller=WORLD.find(b=>b.label==='avStand'&&b.x>0)!

// Release sprint after the second vault in the slow cases, then react to the slide cue.
for(const [zoom,pitch,delay] of [
  [2.86,.365,0],[2.86,.365,15],[2.86,.365,40],
  [1.5,.365,0],[5.7,.365,0],[5.7,1.1,0],[2.86,1.1,40],[2.86,-.26,0]
]){
  test(`Warehouse camera clears the entrance and roller at zoom ${zoom}, pitch ${pitch}, slide delay ${delay}`,()=>{
    const {profile}=state()
    patch({profile:{...profile,sound:false,reduced:false}})
    start(3,false,false,0,false,'solo')
    const game=new Engine(),cam=new PerspectiveCamera(52,16/9,.038,90)
    patch({phase:'running'})
    try{
      const f=game.frame,p=cam.position,last=p.clone(),rotation=cam.quaternion.clone()
      let goal=game.goal,turn=-1,slide=Infinity,entered=false,crossed=false,slid=false
      look.zoom=zoom-game.chase.distance
      look.y=pitch-game.chase.pitch
      press('KeyW');press('ShiftLeft')
      for(let i=0;i<450&&f.position.z<35.7;i++){
        if(game.goal!==goal){goal=game.goal;turn=i+2}
        if(i===turn)request('center')
        if(delay&&f.position.z>27.65)lift('ShiftLeft')
        if(i%5===0){
          vaultKey(game,game.message.startsWith('Hold Space'))
          if(game.message.startsWith('C now')||game.message.startsWith('C to slide'))slide=Math.min(slide,i+delay)
          if(i>=slide&&f.position.z<32)press('KeyC')
          else lift('KeyC')
        }
        last.copy(p);rotation.copy(cam.quaternion)
        game.render(cam,DT)
        if(i){
          assert.ok(last.distanceTo(p)<.42,'camera cut at frame '+i)
          assert.ok(rotation.angleTo(cam.quaternion)<.125,'camera whip at frame '+i)
        }
        assert.ok(p.y<ceilingAt(p.x,p.z)-.1,'camera above the ceiling at frame '+i)
        if(Math.abs(p.z-arch.z)<arch.d/2+.1){
          assert.ok(p.y<arch.y-arch.h/2-.1,'camera in the lintel')
          entered=true
        }
        if(f.action==='slide')slid=true
        if(Math.abs(p.z-roller.z)<roller.d/2){
          assert.ok(p.y>1.14&&p.y<roller.y-roller.h/2-.1,'camera above the deck and below the rollers')
          crossed=true
        }
      }
      assert.ok(entered&&slid&&crossed)
      assert.equal(game.shift.taskIndex,80)
    }finally{clearInput();game.dispose();home();patch({profile})}
  })
}

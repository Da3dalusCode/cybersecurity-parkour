import {departments,lab} from '../content/departments'
import {FRONT_BOXES,FRONT_TASKS} from '../content/frontLayout'
import {BOXES,TASKS,WING_TASKS} from '../content/layout'
import {ROOF_BOXES,ROOF_TASKS,TERRACE_TASKS} from '../content/roofLayout'
import {EXEC_BOXES,EXEC_TASKS,ROBOT_HOME} from '../content/executiveLayout'
import {DATA_BOXES,DATA_TASKS} from '../content/dataLayout'
import {CYTEK_BOXES,CYTEK_TASKS} from '../content/cytekLayout'
import type {Box,Task} from './types'

type Footprint=Pick<Box,'x'|'z'|'w'|'d'>
type Feet={x:number;y:number;z:number}

// The ring is always a valid approach. Also accept a runner within arm's
// reach of the real fixture, using the same bounds as movement and rendering.
// Resolve once per level so neither the game nor score replay scans the world.
const fixtures=new Map<Task,Footprint[]>()
function attach(tasks:Task[],boxes:Box[]){
  for(const task of tasks){
    if(!task.fixtures)continue
    const [x,,z]=task.point
    const distance=(b:Box)=>(b.x-x)**2+(b.z-z)**2
    const nearby=task.fixtures.map(label=>{
      const b=boxes.filter(box=>box.label===label).sort((a,b)=>distance(a)-distance(b))[0]
      if(!b||distance(b)>25)throw Error('Missing '+label+' for '+task.title)
      return b
    })
    fixtures.set(task,nearby)
  }
}
attach([...TASKS,...WING_TASKS],BOXES)
attach(FRONT_TASKS,[...FRONT_BOXES,...BOXES])
for(const d of departments)attach(d.tasks,d===lab?[...d.boxes,...EXEC_BOXES]:d.boxes)
attach(EXEC_TASKS,EXEC_BOXES)
fixtures.set(EXEC_TASKS[0],[{x:ROBOT_HOME[0],z:ROBOT_HOME[2],w:.6,d:.6}])
attach([...ROOF_TASKS,...TERRACE_TASKS],ROOF_BOXES)
attach(DATA_TASKS,DATA_BOXES)
attach(CYTEK_TASKS,CYTEK_BOXES)

export function arrived(task:Task,p:Feet){
  const [x,y,z]=task.point
  if(Math.abs(p.y-y)>1.65)return false
  if((p.x-x)**2+(p.z-z)**2<=task.radius**2)return true
  const objects=fixtures.get(task)
  if(!objects||p.y<y-.32)return false
  // The projector screen is mounted on the shared conference room wall.
  if(task===WING_TASKS[1]&&p.z<=18.2)return false
  for(const b of objects){
    const dx=Math.max(0,Math.abs(p.x-b.x)-b.w/2)
    const dz=Math.max(0,Math.abs(p.z-b.z)-b.d/2)
    if(dx*dx+dz*dz<=.8**2)return true
  }
  return false
}

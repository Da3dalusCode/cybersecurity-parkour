import type { Box, Point } from '../game/types'
import { LIFT_HEADER, LIFT_OPENING, LIFT_REVEAL } from './layout'

// These doors all face +Z. Keep the structural core behind the door and
// the two piers in front, so both the camera and runner can reach the sill.
function upperLift(x:number,face:number,height:number,landingZ:number) {
  const width=4.28,depth=2.92,jamb=(width-LIFT_OPENING)/2
  const shaft:Box={label:'liftShaft',kind:'wall',x,y:height/2,z:face-depth/2,w:width,h:height,d:depth}
  const boxes=[shaft]
  const z=face+LIFT_REVEAL/2
  for(const side of [-1,1])boxes.push({
    label:'liftJamb',kind:'wall',x:x+side*(LIFT_OPENING+jamb)/2,y:height/2,z,
    w:jamb,h:height,d:LIFT_REVEAL,
  })
  boxes.push({label:'liftHeader',kind:'wall',x,y:(height+LIFT_HEADER)/2,z,
    w:LIFT_OPENING,h:height-LIFT_HEADER,d:LIFT_REVEAL})
  const landing:Point=[x,0,landingZ]
  return {shaft,boxes,face,landing}
}

export type UpperLift=ReturnType<typeof upperLift>
export const EXEC_LIFT=upperLift(374.5,49.95,4.85,51.58)
export const DATA_LIFT=upperLift(198,-7.94,6.2,-6)
export const CYTEK_LIFT=upperLift(259,-5.86,5.8,-4.5)

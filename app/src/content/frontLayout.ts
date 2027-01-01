import type {Box,Point,Task} from '../game/types'
import type {Seat} from './staffReactions'

// A demo goes from the build room through equipment checkout, the
// auditorium and client review. Paper Chase follows the paperwork back.
export const FRONT_TASKS:(Task & {done:string})[]=[
  {title:'File the build sheet',room:'Demo studio',point:[-19,0,-11.6],radius:1.24,fixtures:['buildTray'],
    hint:'Look for the clock over the build desk.',done:'Build sheet filed',camera:[-16,3.5,-8.72]},
  {title:'Pick up the demo kit',room:'Build room',point:[-59,0,-11.6],radius:1.24,fixtures:['kit'],
    hint:'Vault the carts and duck under the standing bench.',done:'Demo kit ready',camera:[-62.7,3.45,-9.2]},
  {title:'Connect the projector',room:'Equipment desk',point:[-59,0,-4.5],radius:1.24,fixtures:['projector'],
    hint:'Look for the projector by the picture windows.',done:'Projector checked',camera:[-62.6,3.5,-6.18]},
  {title:'Scan the serial numbers',room:'Equipment desk',point:[-17,0,-4.5],radius:1.24,fixtures:['reader'],
    hint:'Climb the cases or take the clear aisle beside them.',done:'Equipment logged',camera:[-13.4,3.45,-3.1]},
  {title:'Test the video link',room:'Control booth',point:[-17,0,13.5],radius:1.24,fixtures:['videoDesk'],
    hint:'Look for the control desk beside the ramp.',done:'Video link live',camera:[-12.94,3.79,15.49]},
  {title:'Run the presentation',room:'Auditorium',point:[-59,0,13.5],radius:1.24,fixtures:['rehearsal'],
    hint:'Start the show at the projector by the windows.',done:'Presentation ready',camera:[-55.8,3.69,16.84]},
  {title:'Collect the client notes',room:'Review lounge',point:[-59,0,2.3],radius:1.24,fixtures:['notes'],
    hint:'The notes are on the table next to the windows.',done:'Notes collected',camera:[-62.4,3.42,4.92]},
  {title:'Check the approval',room:'Review lounge',point:[-17,0,2.3],radius:1.15,fixtures:['approval'],
    hint:'Head for the green approval screen.',done:'Demo approved',camera:[-14.81,3.44,5.07]},
  {title:'Print the handouts',room:'Copy room',point:[0,0,-11.6],radius:1.32,fixtures:['printer'],via:[[0,0,1.89]],
    hint:'Cut through Support and turn left at the desks.',done:'Handouts printed',camera:[3.8,3.56,-7.04]},
  {title:'Find the marked copy',room:'Support',point:[-4.21,0,2.3],radius:1.05,via:[[0,0,1.68]],
    hint:'Turn through the glass doors at Support.',done:'Marked copy found',camera:[-1.8,3.53,4.2]},
  {title:'Return the master copy',room:'Copy room',point:[0,0,-11.6],radius:1.32,fixtures:['printer'],
    hint:'Bring the final copy to the printer.',done:'Master copy returned',camera:[3.84,3.56,-7.2]},
]
export const FRONT_ROUTES:number[][]=[
  [0,40,41,42,43,44,45,46,47,48,1,2,3],
  [2,1,0,49,47,46,45,44,43,42,41,40,50,3],
  [0,1,2,3,0,40,41,45,44,43,42,46,47,48,1,2,3],
]
export const FRONT_LAP=3
export const FRONT_MEMOS:Point[]=[
  [-12,.95,-11.6],[-25,1.46,-11.6],[-36,.5,-11.6],[-51,1.51,-11.6],
  [-59,.99,-7.96],[-49,2.25,-4.5],[-37,1.49,-4.5],[-26,.5,-4.5],
  [-17,.96,-1],[-17,1.64,8.25],[-26,1.46,13.5],[-37,1.98,13.5],
  [-51,.5,13.5],[-59,1.44,8.02],[-51,1.43,2.3],[-39,.53,2.3],
  [-26,1.45,2.3],[-11,.95,2.3],
]

export const FRONT_BOXES:Box[]=[]
function box(label:string,kind:Box['kind'],x:number,z:number,w:number,h:number,d:number,y=0,ramp?:Box['ramp']){
  FRONT_BOXES.push({label,kind,x,y:y+h/2,z,w,h,d,ramp})
}
box('studioFloor','floor',-37,2.2,56,.2,31.6,-.2)
box('studioCeiling','prop',-37,2.2,56,.1,31.6,4.25)
box('panorama','wall',-65.07,2.2,.14,4.25,31.8)
box('studioNorth','wall',-37,-13.67,56,4.25,.14)
box('studioSouth','wall',-37,18.07,56,4.25,.14)
for(const z of [-8.01,-1.06,6.1]){
  box('studioGlass','wall',-38,z,34,4.25,.12)
  box('studioGlass','wall',-11.63,z,5,4.25,.12)
}
for(const [label,x,z] of [
  ['buildTray',-19,-13.06],['kit',-60.76,-11.6],['projector',-60.76,-4.5],
  ['reader',-15.26,-4.5],['videoDesk',-15.26,13.5],['rehearsal',-60.76,13.5],
  ['notes',-60.76,2.3],['approval',-18.79,.8],
] as const){
  const wide=label==='buildTray'||label==='approval'
  box(label,'prop',x,z,wide?2:.88,.88,wide?.88:2)
}

// Work surfaces leave space for a bypass. A delivery cart and a
// standing bench look different at sprint speed and use different controls.
function bench(x:number,z:number){
  box('studioBench','low',x,z,.94,.105,2.68,1.06)
  for(const side of [-1,1])box('studioLeg','prop',x,z+side*1.19,.81,1.06,.12)
}
for(const [x,z] of [[-25,-11.6],[-51,-11.6],[-37,-4.5],[-51,2.3],[-26,2.3],[-26,13.5]]){
  box('kitCart','desk',x,z,.86,.83,1.92)
}
bench(-36,-11.6)
bench(-26,-4.5)
bench(-39,2.3)
bench(-51,13.5)
box('avCases','obstacle',-49,-4.5,3.24,1.32,2.4)
box('stageCart','desk',-59,8.02,2.08,.89,.91)

// Slopes are paired so both directions of the relay are runnable.
box('controlRamp','ramp',-17,6.9,3.84,.64,2.8,0,'z')
box('controlDeck','floor',-17,8.7,3.84,.64,.8)
box('controlRamp','ramp',-17,10.5,3.84,.64,2.8,0,'-z')
box('stageRamp','ramp',-43,13.5,4,.96,4.8,0,'x')
box('stageDeck','floor',-37,13.5,8,.96,4.8)
box('stageRamp','ramp',-31,13.5,4,.96,4.8,0,'-x')

export const FRONT_SEATS:Seat[]=[]
// Keep the projector operator by the windows so the aisle between the AV
// cases and the glass stays open all the way to the scanner.
for(const [x,z,id] of [[-28.14,-8.68,13],[-63.1,-3.73,11],[-28.9,5.38,5],[-47.9,16.79,3]]){
  FRONT_SEATS.push({x,y:0,z,facing:Math.PI,id})
  box('studioStaff','prop',x,z,.74,1.45,.7)
  box('studioWorktop','desk',x,z-.77,2.06,.76,.92)
  box('studioDisplay','prop',x-.46,z-.98,.64,.52,.23,.76)
}
for(const x of [-22.86,-30.2,-41.4,-48.4,-55.1])box('partsCabinet','prop',x,-13.29,3.24,1.08,.6)
for(const x of [-22.9,-32.1,-43.3,-53.5])box('equipmentRack','prop',x,-7.49,3.12,2.34,.83)
for(const x of [-24.2,-34.3,-44.1,-52.7])box('reviewSofa','prop',x,5.43,2.84,.87,.96)
for(const x of [-42.46,-37,-31.54]){
  for(const z of [7.6,9.29])box('audience','prop',x,z,4.71,.93,.74)
}
for(const [x,z] of [[-20.9,-8.76],[-40.3,-8.72],[-58.32,-13.2],[-55.6,-7.59],[-13.36,-1.59],
  [-22.09,5.46],[-36.28,5.47],[-42.14,5.46],[-54.78,5.45],[-13.2,16.92],[-55.63,17.16],[-64.47,8.32]]){
  box('studioPlanter','prop',x,z,.53,1.25,.53)
}

import type { Input, Point } from './types'
import { idleInput } from './input'

export interface Test {
  name:string
  start:Point
  direction:number
  duration:number
  script:(time:number,dt:number)=>Input
  impact?:number
}
function walk(x:number,z:number,sprint=false):Input{return {...idleInput(),x,z,sprint}}
const north=(t:number)=>walk(0,-1,t>1)
const idle=()=>idleInput()
export const TRIALS:Test[]=[
  { name:'Walk & sprint',start:[4.9,0,10.55],direction:0,duration:3.6,script:t=>t<2.8?north(t):idle() },
  { name:'Turn',start:[1,0,12.4],direction:0,duration:3.1,script:t=>{
    const a=Math.min(Math.PI*2,t*2.55)
    return t<2.5?walk(Math.sin(a),-Math.cos(a)):idle()
  }},
  { name:'Stairs',start:[16.5,0,-.3],direction:Math.PI,duration:3.4,script:t=>t<2.35?walk(0,1):idle() },
  { name:'Uneven floor',start:[11.1,0,-5.05],direction:Math.PI,duration:4.5,script:t=>t<3.6?walk(0,1):idle() },
  { name:'Fall & recover',start:[3.9,2.25,1.05],direction:0,duration:3.3,script:idle },
  { name:'Desk vault',start:[0,0,12.5],direction:0,duration:2.1,script:(t,dt)=>({
    ...(t<1?walk(0,-1,true):idle()),jump:t>=.46&&t-dt<.46,
  })},
  { name:'Wall run',start:[3.4,0,-12.85],direction:Math.PI/2,duration:2.4,script:(t,dt)=>({
    ...(t<1.55?walk(1,0,true):idle()),jump:t>=.34&&t-dt<.34,held:t>=.34&&t<1.2,
  })},
  { name:'Slide',start:[9,.21333,12.5],direction:-Math.PI/2,duration:2.1,script:t=>({
    ...(t<1.12?walk(-1,0,true):idle()),slide:t>.38&&t<1.05,
  })},
  { name:'Hard hit',start:[2,0,11.8],direction:Math.PI,duration:3.7,script:idle,impact:.45 },
]

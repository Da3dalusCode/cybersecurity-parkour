import {ATTENDEES,DAIS,MEETING,STAFF} from './layout'
import type {Seat} from './staffReactions'

export const OFFICE_SEATS:Seat[]=[]
for(const [x,z,s,id] of MEETING)OFFICE_SEATS.push({x,y:DAIS,z,facing:s*Math.PI/2,id})
for(const [x,y,z,id] of ATTENDEES)OFFICE_SEATS.push({x,y,z,facing:Math.PI,id})
OFFICE_SEATS.push({x:18.97,y:.371,z:-12.14,facing:Math.PI,id:10})
for(const [x,z,s,id] of STAFF)OFFICE_SEATS.push({x,y:0,z,facing:s*Math.PI/2,id})

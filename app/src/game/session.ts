import type {Remark} from './reactions'
import {create} from 'zustand'
import {Shift, readProfile,saveProfile,SHIFTS,SHIFT_ORDER, type Profile} from './shift'
import { sound } from './audio'
import {capture,release} from './mouse'
import type { Action } from './types'
import type {Rival} from './ranked'
import {personalGhostTime} from './personalGhost'
import type {Bet} from './roulette'

export type Phase = 'home'|'loading'|'running'|'paused'|'result'|'replay'|'error'
type Panel = 'scores'|'guide'|'shifts'|'settings'|'lift'|'ghosts'|null
export type Stats = {
  casinoOffer?:boolean
  pickupTurn?:'left'|'right'|'back'
  ghostTime?:number
  speed:number; action:Action; fps:number; calls:number; triangles:number; scale:number
  remark?:Remark; caption:boolean; performing?:boolean; meters:number; message: string; elapsed:number; replayTime:number; duration:number; room:string
}
const blank: Stats = {speed:0,action:'idle',fps:0,calls:0,triangles:0,scale:1,caption:false,meters:0,message:'',elapsed:0,replayTime:0,duration:0,room:''}
type Session = {
  music:'off'|'ready'|'loading'|'on'|'failed'
  raceMode:boolean; opponent?:Rival|null
  phase:Phase; panel:Panel; profile:Profile; saved:boolean
  shift: Shift; lab:boolean; debug:boolean; slow:boolean; frozen:boolean; stats:Stats
  request: {type: string; value?:number}|null; selected:number; touch:boolean; area:number
}
const initial=readProfile()
const resumeAt=SHIFT_ORDER.find(i=>!initial.records[i].stars)??0
export const useSession=create<Session>(()=>({
  phase:'home',panel:null,profile:initial,saved:true,music:initial.music?'ready':'off',
  shift:new Shift(0),lab:false,debug:false,slow:false,frozen:false,stats:blank,
  request:null,selected:resumeAt,area:0,raceMode:false,touch:typeof matchMedia==='function' && matchMedia('(pointer:coarse)').matches
}))
export const state=useSession.getState
// These two sequences replace the entire 3D view. Regular doctor visits
// and in-office interactions still use the floor and its animated props.
export function insertScene({phase,shift}:Session){
  if(phase!=='running'&&phase!=='paused')return
  if(shift.casino)return 'casino'
  if(shift.treatment&&shift.foot===2)return 'surgery'
}
export const patch=useSession.setState
export const request=(type:string,value?:number)=>patch({request:{type,value}})
export const musicEnabled=(s:Session)=>s.music==='ready'||s.music==='on'||s.music==='loading'
let focused=true
function syncMusic(){
  const {phase,music}=state()
  sound.playMusic(focused&&music==='on'&&phase!=='paused'&&phase!=='error')
}
export function audioFocus(active:boolean){
  focused=active
  syncMusic()
}
useSession.subscribe((s,prev)=>{
  if(s.phase!==prev.phase||s.music!==prev.music)syncMusic()
})
let muted:{effects:boolean;music:boolean}|undefined
export function toggleMusic(){
  muted=undefined
  const music=!musicEnabled(state())
  configure({music})
  patch({music:music?'ready':'off'})
  activateMusic()
}
// Browsers allow AudioContext.resume() only after a user gesture.
export function activateMusic(){
  if(state().music!=='ready')return
  patch({music:'loading'})
  void sound.loadMusic().then(()=>{
    if(state().music==='loading')patch({music:'on'})
  },()=>{
    if(state().music==='loading')patch({music:'failed'})
  })
}
export function toggleMute(){
  const s=state(),effects=s.profile.sound,music=musicEnabled(s)
  if(effects||music){
    if(music)toggleMusic()
    configure({sound:false})
    muted={effects,music}
  }else{
    const previous=muted
    configure({sound:previous?.effects??true})
    if(previous?.music)toggleMusic()
  }
}
export function configure(next:Partial<Profile>) {
  const profile={...state().profile,...next}
  if(next.sound!==undefined){muted=undefined;sound.unlock(profile.sound)}
  patch({profile,saved:saveProfile(profile)})
}
export function showRaces(selected=state().selected,raceMode=false){
  patch({selected,raceMode,panel:'ghosts'})
}
export function start(selected=state().selected,lab=false,roam=false,area=0,overtime=false,choice?:Rival|'solo'|'personal') {
  const {profile,phase,shift}=state()
  if(!SHIFTS[selected]||overtime&&(!profile.records[selected].stars||lab||roam))return
  if(phase==='home'&&!choice&&!lab&&!roam&&profile.ghost&&personalGhostTime(selected,overtime)){
    showRaces(selected,overtime)
    return
  }
  // Retry keeps this opponent. Starting a different route never does.
  const retry=(phase==='paused'||phase==='result')&&selected===shift.id&&overtime===shift.overtime
  const opponent=lab||roam||choice==='solo'?null:choice==='personal'?undefined:choice??(retry?state().opponent:undefined)
  if(choice&&choice!=='solo'&&!profile.ghost)configure({ghost:true})
  capture(profile.mouse&&!state().touch&&!lab)
  sound.unlock(profile.sound,selected)
  patch({phase:'loading',shift:new Shift(selected,roam,overtime),selected,area,lab,debug:lab,panel:null,request:null,
    stats:blank,slow:false,frozen:false,opponent})
}
export function pause() {
  const {phase}=state()
  if(phase==='running') {sound.stop();patch({phase:'paused',panel:null})}
  if(phase==='replay') {sound.stop();patch({phase:'result',panel:null})}
  release()
}
export const careSeconds=(foot:number)=>foot===2?8:4
export const speedPenalty=(foot:number)=>foot===2?35:foot===1?20:0
export function decideCare(treat:boolean){
  const {phase,shift,lab}=state()
  if(!shift.foot||lab||shift.treatment||shift.migrating||shift.casino||shift.outcome)return
  if(phase==='running'?!shift.hurt:phase!=='paused'||!treat)return
  shift.hurt=false
  if(treat)shift.treatment=60*careSeconds(shift.foot)
  patch({request:null})
  resume()
}
export function migrationAction(key:0|1|'undo'|'apply'){
  const {shift,phase,profile,touch}=state()
  if(!shift.migrating||phase!=='running')return
  if(key==='apply'){
    if(!shift.applyMigration())return
    capture(profile.mouse&&!touch)
  }else shift.plan(key)
  sound.consoleKey()
  patch({request:null})
}
export function casinoAction(action:Bet|'leave'){
  const {shift,phase,profile,touch}=state()
  const table=shift.casino
  if(!table||phase!=='running')return
  if(action==='leave'){
    if(table.bet&&!shift.wager)return
    shift.declined=!table.bet
    shift.visiting=false
    shift.casino=undefined
    if(shift.outcome){finish();return}
    capture(profile.mouse&&!touch)
  }else{
    if(table.bet)return
    table.play(action)
    sound.consoleKey()
  }
  patch({request:action==='leave'&&shift.shortcutOpen?{type:'sprintOut'}:null,
    stats:{...state().stats,casinoOffer:false}})
}
export function resume(){
  capture(!state().shift.hurt&&!state().shift.migrating&&!state().shift.casino&&state().profile.mouse&&!state().touch&&!state().lab)
  sound.unlock(state().profile.sound,state().selected)
  patch({phase:'running',panel:null})
}
export function showLift(){
  if(state().phase==='running')pause()
  patch({panel:'lift'})
}
export function ride(area:number) {
  if(state().phase==='home')start(0,false,true,area)
  else {patch({area,request:{type:'ride',value:area}});resume()}
}
export function finish() {
  const {profile,shift}=state()
  const next=shift.settle(profile)
  patch({profile:next,saved:saveProfile(next),phase:'result',panel:null})
  release()
}
export function home(){
  sound.stop()
  release()
  patch({phase:'home',panel:null,request:null,lab:false,debug:false,opponent:undefined})
}
export function escapeMenu(){
  const {phase,panel}=state()
  if(panel) patch({panel:null})
  else if(phase==='paused') resume()
  else if(phase==='result') home()
  else pause()
}

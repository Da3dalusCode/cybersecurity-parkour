import { activateMusic, audioFocus, casinoAction, migrationAction, toggleMute, decideCare, escapeMenu, patch, pause, request, resume, start, state } from './session'
import { nextShift } from './shift'
import type { Input } from './types'
import {capture,captured,release} from './mouse'

const pressed = new Set<string>()
const stick = {x:0,y:0}
export const steer = (x:number,y:number)=>{stick.x=x;stick.y=y}
export const look = {x:0,y:0,zoom:0}
let jump=false, roll=false
export const press = (key:string)=>{
  if(!pressed.has(key)){
    if(key==='Space')jump=true
    if(key==='KeyR'||key==='KeyZ'){
      const {lab,shift}=state()
      if(!lab&&!shift.migrating&&!shift.cutaway&&!shift.interaction)roll=true
    }
  }
  pressed.add(key)
}
export const lift = (key:string)=>{pressed.delete(key)}
export const clearInput = ()=>{pressed.clear();steer(0,0);jump=roll=false;look.x=look.y=look.zoom=0}
const down=(...keys:string[])=>keys.some(key=>pressed.has(key))
export const turning=()=>Number(down('KeyE'))-Number(down('KeyQ'))
export const idleInput=():Input=>({x:0,z:0,sprint:false,jump:false,held:false,slide:false,roll:false})
export function readInput(yaw:number):Input {
  const x=Number(down('KeyD','ArrowRight'))-Number(down('KeyA','ArrowLeft'))+stick.x
  const y=Number(down('KeyW','ArrowUp'))-Number(down('KeyS','ArrowDown'))-stick.y
  const mag=Math.max(1,Math.hypot(x,y))
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const input={
    x:(c*x+s*y)/mag,z:(s*x-c*y)/mag, jump,roll,held:down('Space'),
    sprint:down('Shift','ShiftLeft','ShiftRight') || Math.hypot(stick.x,stick.y)>.78,
    slide:down('KeyC','ControlLeft','ControlRight')
  }
  jump=roll=false
  return input
}
export function bindInput() {
  let locked=false
  function changed(){
    const previous=locked
    locked=captured()
    const phase=state().phase
    if(locked&&phase!=='loading'&&phase!=='running')release()
    if(previous&&!locked&&phase==='running'&&!state().shift.migrating&&!state().shift.hurt&&!state().shift.casino)pause()
  }
  function mouse(e:MouseEvent){
    const s=state()
    if(s.phase!=='running'||s.shift.hurt||s.shift.migrating||s.shift.casino||s.shift.cutaway||s.shift.interaction)return
    // An embedded browser can decline pointer lock, particularly on a
    // quick resume. Keep plain mouse look working over the playing field.
    if(!captured()&&(!s.profile.mouse||s.lab||s.touch||e.buttons||
      !(e.target instanceof HTMLCanvasElement)))return
    look.x+=e.movementX*.00285
    look.y+=e.movementY*.0025
  }
  // A fall or restart clears movement, but a held Shift won't fire another
  // keydown. Read the browser's current modifier on the next key instead.
  function syncShift(e:KeyboardEvent){
    if(e.shiftKey)press('Shift')
    else lift('Shift')
  }
  function keyDown(e:KeyboardEvent){
    if(e.altKey || e.metaKey || e.ctrlKey && e.code!=='ControlLeft' && e.code!=='ControlRight' && !pressed.has('ControlLeft') && !pressed.has('ControlRight')) return
    const {phase,panel,lab,debug}=state()
    const k=e.code
    if(k==='Escape'){if(!e.repeat)escapeMenu();return}
    if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return
    if(k==='KeyM'&&!e.repeat){toggleMute();return}
    if(k==='Enter'&&!(e.target instanceof HTMLButtonElement))activateMusic()
    if(panel) return
    syncShift(e)
    if(k==='ShiftLeft'||k==='ShiftRight')return
    if(phase==='loading'){
      if(/^(Key[WASDCRZ]|Arrow(Left|Right|Down|Up)|Space)$/.test(k))press(k)
      return
    }
    if(phase!=='running'){
      // A late roll can land on the first frame of the results dialog.
      // Never give an in-run movement key a destructive second meaning.
      if(phase==='result'&&k==='KeyT'&&!e.repeat){
        start(state().selected,false,false,0,state().shift.overtime)
        return
      }
      if(k==='Enter' && !(e.target instanceof HTMLButtonElement) && !e.repeat) {
        if(phase==='home')start()
        else if(phase==='paused')resume()
        else if(phase==='result'){
          const {shift,selected}=state()
          if(shift.outcome==='success'&&nextShift(selected)!==undefined)start(nextShift(selected))
          else start(selected,false,false,0,shift.overtime)
        }
      }
      return
    }
    if(state().shift.hurt){
      if(k==='Tab'||(k==='Enter'||k==='Space')&&e.target instanceof HTMLButtonElement)return
      e.preventDefault()
      if(!e.repeat&&(k==='Digit1'||k==='Digit2'))decideCare(k==='Digit1')
      return
    }
    if(state().shift.casino){
      if(k==='Tab'||(k==='Enter'||k==='Space')&&e.target instanceof HTMLButtonElement)return
      e.preventDefault()
      if(e.repeat)return
      // Key-up still works at the table. Let a player hold forward and
      // sprint while picking up the payout, without losing the first step.
      if(k==='KeyW'||k==='ArrowUp'){
        press(k)
        if(state().shift.shortcutOpen)casinoAction('leave')
        return
      }
      if(k==='Digit1')casinoAction('red')
      if(k==='Digit2')casinoAction('black')
      if(k==='Enter'||k==='Space'||k==='KeyF')casinoAction('leave')
      if(k==='KeyP')pause()
      return
    }
    if(state().shift.migrating){
      if(k==='Tab'||(k==='Enter'||k==='Space')&&e.target instanceof HTMLButtonElement)return
      e.preventDefault()
      if(e.repeat)return
      if(k==='Digit1'||k==='KeyA')migrationAction(0)
      if(k==='Digit2'||k==='KeyB')migrationAction(1)
      if(k==='Backspace'||k==='KeyZ')migrationAction('undo')
      if(k==='Enter')migrationAction('apply')
      if(k==='KeyP')pause()
      return
    }
    if(k==='Tab')return
    if(k==='Space' && e.target instanceof HTMLButtonElement) e.target.blur()
    if(['Space','Backspace','ArrowRight','ArrowLeft','ArrowUp','ArrowDown','ControlLeft','ControlRight'].includes(k)) e.preventDefault()
    if(e.repeat)return
    if(k==='KeyH'&&state().shift.cytek&&state().shift.cutaway>0){request('high');return}
    if(k==='Space'&&(state().shift.cutaway>0||state().shift.interaction>0)){request('skip');return}
    if(k==='KeyP')pause()
    if(k==='KeyE' && state().shift.roam && state().stats.message.includes('Elevator')){request('lift');return}
    if(k==='KeyB')patch({debug:!debug})
    if(k==='KeyF')request(state().stats.casinoOffer?'casino':'yell')
    if(k==='KeyV')request('perform')
    if(k==='KeyX'&&!lab)request('rush')
    if(k==='Backspace'||(lab&&k==='KeyR')){request('reset');return}
    if(k==='KeyG')request('center')
    if(lab){
      if(k==='KeyT')patch({slow:!state().slow})
      if(k==='KeyK')patch({frozen:!state().frozen})
      if(k==='Period')request('step')
      if(k.startsWith('Digit'))request('test',Number(k[5]))
      if(k==='KeyX')request('hit',1)
      if(k==='KeyZ')request('hit',0)
    }
    press(k)
  }
  function keyUp(e:KeyboardEvent){
    syncShift(e)
    lift(e.code)
  }
  const blur=()=>{audioFocus(false);clearInput();pause()}
  const focus=()=>audioFocus(!document.hidden)
  const hidden=()=>{if(document.hidden)blur();else if(document.hasFocus())focus()}
  // Bubble after the button handler, so muting on the first click stays silent.
  window.addEventListener('click',activateMusic)
  window.addEventListener('keydown',keyDown)
  window.addEventListener('keyup',keyUp)
  window.addEventListener('blur',blur)
  window.addEventListener('focus',focus)
  document.addEventListener('pointerlockchange',changed)
  document.addEventListener('mousemove',mouse)
  document.addEventListener('visibilitychange',hidden)
  return ()=>{
    window.removeEventListener('click',activateMusic)
    window.removeEventListener('keydown',keyDown)
    window.removeEventListener('keyup',keyUp)
    window.removeEventListener('blur',blur)
    window.removeEventListener('focus',focus)
    document.removeEventListener('pointerlockchange',changed)
    document.removeEventListener('mousemove',mouse)
    release()
    document.removeEventListener('visibilitychange',hidden)
    clearInput()
  }
}
export function bindCamera(canvas:HTMLCanvasElement) {
  let id=-1, px=0,py=0
  function startDrag(e:PointerEvent){
    const s=state()
    if(s.phase!=='running'||s.shift.hurt||s.shift.migrating||s.shift.casino||captured()) return
    if(e.pointerType==='mouse'&&s.profile.mouse&&!s.lab&&!s.touch)capture(true)
    canvas.setPointerCapture(e.pointerId)
    id=e.pointerId;px=e.clientX;py=e.clientY
  }
  function drag(e:PointerEvent){
    if(e.pointerId!==id || state().phase!=='running')return
    look.x+=(e.clientX-px)*.005;look.y+=(e.clientY-py)*.004
    px=e.clientX; py=e.clientY
  }
  function release(){id=-1}
  function wheel(e:WheelEvent){if(state().phase==='running')look.zoom+=e.deltaY*.003}
  const block=(e:MouseEvent)=>e.preventDefault()
  canvas.addEventListener('pointerdown',startDrag)
  canvas.addEventListener('pointermove',drag)
  canvas.addEventListener('lostpointercapture',release)
  canvas.addEventListener('contextmenu',block)
  canvas.addEventListener('wheel',wheel)
  return ()=>{
    canvas.removeEventListener('pointerdown',startDrag)
    canvas.removeEventListener('pointermove',drag)
    canvas.removeEventListener('lostpointercapture',release)
    canvas.removeEventListener('contextmenu',block)
    canvas.removeEventListener('wheel',wheel)
  }
}

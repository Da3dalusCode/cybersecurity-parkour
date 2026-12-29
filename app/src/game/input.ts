import { relayAction, migrationAction, configure, decideCare, escapeMenu, patch, pause, request, resume, start, state } from './session'
import { nextShift } from './shift'
import type { Input } from './types'
import {capture,captured,release} from './mouse'

const pressed = new Set<string>()
const stick = {x:0,y:0}
export const steer = (x:number,y:number)=>{stick.x=x;stick.y=y}
export const look = {x:0,y:0,zoom:0}
let jump=false
export const press = (key:string)=>{if(key==='Space'&&!pressed.has(key))jump=true;pressed.add(key)}
export const lift = (key:string)=>{pressed.delete(key)}
export const clearInput = ()=>{pressed.clear();steer(0,0);jump=false;look.x=look.y=look.zoom=0}
const down=(...keys:string[])=>keys.some(key=>pressed.has(key))
export function stickAngle(){
  const x=Number(down('KeyD','ArrowRight'))-Number(down('KeyA','ArrowLeft'))+stick.x
  const y=Number(down('KeyW','ArrowUp'))-Number(down('KeyS','ArrowDown'))-stick.y
  return Math.hypot(x,y)>.12?Math.atan2(x,y):null
}
export const turning=()=>Number(down('KeyE'))-Number(down('KeyQ'))
export const idleInput=():Input=>({x:0,z:0,sprint:false,jump:false,held:false,slide:false})
export function readInput(yaw:number):Input {
  const x=Number(down('KeyD','ArrowRight'))-Number(down('KeyA','ArrowLeft'))+stick.x
  const y=Number(down('KeyW','ArrowUp'))-Number(down('KeyS','ArrowDown'))-stick.y
  const mag=Math.max(1,Math.hypot(x,y))
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const input={
    x:(c*x+s*y)/mag,z:(s*x-c*y)/mag, jump,held:down('Space'),
    sprint:down('ShiftLeft','ShiftRight') || Math.hypot(stick.x,stick.y)>.78,
    slide:down('KeyC','ControlLeft','ControlRight')
  }
  jump=false
  return input
}
export function bindInput() {
  let locked=false
  function changed(){
    const previous=locked
    locked=captured()
    const phase=state().phase
    if(locked&&phase!=='loading'&&phase!=='running')release()
    if(previous&&!locked&&phase==='running'&&!state().shift.migrating&&!state().shift.relay&&!state().shift.hurt)pause()
  }
  function mouse(e:MouseEvent){
    const s=state()
    if(s.phase!=='running'||s.shift.hurt||s.shift.relay||s.shift.migrating||s.shift.cutaway||s.shift.interaction)return
    // An embedded browser can decline pointer lock, particularly on a
    // quick resume. Keep plain mouse look working over the playing field.
    if(!captured()&&(!s.profile.mouse||s.lab||s.touch||e.buttons||
      !(e.target instanceof HTMLCanvasElement)))return
    look.x+=e.movementX*.00285
    look.y+=e.movementY*.0025
  }
  function keyDown(e:KeyboardEvent){
    if(e.altKey || e.metaKey || e.ctrlKey && e.code!=='ControlLeft' && e.code!=='ControlRight' && !pressed.has('ControlLeft') && !pressed.has('ControlRight')) return
    const {phase,panel,lab,debug,profile}=state()
    const k=e.code
    if(k==='Escape'){if(!e.repeat)escapeMenu();return}
    if(panel) return
    if(e.target instanceof HTMLInputElement)return
    if(phase==='loading'){
      if(/^(Key[WASDC]|Arrow(Left|Right|Down|Up)|Shift(Left|Right)|Space)$/.test(k))press(k)
      return
    }
    if(e.target instanceof HTMLSelectElement)return
    if(k==='KeyM' && !e.repeat) {configure({sound:!profile.sound});return}
    if(phase!=='running'){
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
    if(state().shift.relay){
      if(k==='Tab'||(k==='Enter'||k==='Space')&&e.target instanceof HTMLButtonElement)return
      e.preventDefault()
      if(e.repeat)return
      if(/^Digit[1-4]$/.test(k))relayAction(Number(k.slice(-1))-1)
      if(k==='Enter')relayAction('apply')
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
    if(['Space','ArrowRight','ArrowLeft','ArrowUp','ArrowDown','ControlLeft','ControlRight'].includes(k)) e.preventDefault()
    if(e.repeat)return
    if(k==='KeyH'&&state().shift.cytek&&state().shift.cutaway>0){request('high');return}
    if(k==='Space'&&(state().shift.cutaway>0||state().shift.interaction>0)){request('skip');return}
    if(k==='KeyP')pause()
    if(k==='KeyE' && state().shift.roam && state().stats.message.includes('Elevator')){request('lift');return}
    if(k==='KeyB')patch({debug:!debug})
    if(k==='KeyF')request('yell')
    if(k==='KeyV')request('perform')
    if(k==='KeyR')request('reset')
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
  const keyUp=(e:KeyboardEvent)=>lift(e.code)
  const blur=()=>{clearInput();pause()}
  const hidden=()=>{if(document.hidden)blur()}
  window.addEventListener('keydown',keyDown)
  window.addEventListener('keyup',keyUp)
  window.addEventListener('blur',blur)
  document.addEventListener('pointerlockchange',changed)
  document.addEventListener('mousemove',mouse)
  document.addEventListener('visibilitychange',hidden)
  return ()=>{
    window.removeEventListener('keydown',keyDown)
    window.removeEventListener('keyup',keyUp)
    window.removeEventListener('blur',blur)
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
    if(s.phase!=='running'||s.shift.hurt||s.shift.relay||s.shift.migrating||captured()) return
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

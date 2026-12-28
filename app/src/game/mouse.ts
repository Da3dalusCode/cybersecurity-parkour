// Start and Resume are trusted input events. Request capture synchronously
// there, while the canvas may still be loading, using the persistent main node.
export const captured=()=>typeof document!=='undefined' && !!document.pointerLockElement
export function capture(enabled:boolean){
  if(!enabled||typeof document==='undefined'||captured())return
  const host=document.querySelector<HTMLElement>('main.app')
  if(!host?.requestPointerLock)return
  try { host.requestPointerLock()?.catch(()=>{}) } catch { /* automatic follow remains available */ }
}
export function release(){
  if(captured())document.exitPointerLock()
}

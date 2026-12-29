// The jaw follows 50 ms windows of the recorded call, even with sound off.
export const FADI_CALL=8.7
export const syllables='000687644664100016664279944613888646206996997113156436300000000000000000067712378766572688657764035764476666324972366765663443100000000000002458965884200000000002697410000000'
export function fadiLine(t:number){
  if(t<2.95)return 'Andrew, can you grab the client report off the printer?'
  if(t<4.46)return 'Get it signed in the boardroom,'
  if(t<6.8)return 'and bring me a coffee on your way back.'
  return t<7.86?'And Andrew?':'Walk.'
}

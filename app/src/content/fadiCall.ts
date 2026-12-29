// The jaw follows 50 ms windows of the recorded call, even with sound off.
export const FADI_CALL=9.15
export const syllables='000099989995001120089999889679979996976899847309826998898599854432000006999548999987067653100000000000466399989953875415689877779986400000000000057899988998200000000000059996322000000'
export function fadiLine(t:number){
  if(t<3.48)return 'Andrew, I need the incident response report signed in the boardroom.'
  if(t<4.92)return 'Bring it to my office,'
  if(t<7.13)return 'and grab me a cup of tea on the way.'
  return t<8.28?'And Andrew?':'Walk.'
}

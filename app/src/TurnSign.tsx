import './TurnSign.css'

// Keep the same SVG in the objective pin. The camera updates its placement
// and direction at render cadence, independently of the HUD's text refresh.
export function TurnSign(){
  return <svg className="turn-sign" viewBox="0 0 84 66" aria-hidden="true">
    <g className="bend">
      <path d="M10 58V36Q10 17 30 17H44V5L76 28 44 51V38H34Q30 38 30 42V58Z"/>
      <path className="shine" d="M15 36Q15 22 30 22H49V15L64 26"/>
    </g>
    <g className="reverse">
      <path d="M7 57V32C7-2 64-3 64 32H77L54 61 31 32H44C44 20 27 20 27 32V57Z"/>
      <path className="shine" d="M12 33C12 6 53 5 58 27"/>
    </g>
  </svg>
}

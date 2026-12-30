import './TurnSign.css'

// Keep the same SVG in the objective pin. The camera updates its placement
// and direction at render cadence, independently of the HUD's text refresh.
export function TurnSign(){
  return <svg className="turn-sign" viewBox="0 0 84 66" aria-hidden="true">
    <g className="bend">
      <path d="M7 58V38Q7 16 31 16H44V5L78 28 44 51V39H34Q29 39 29 44V58Z"/>
      <path className="shade" d="M7 52H29V58H7ZM44 45L78 28 44 51Z"/>
      <path className="shine" d="M11 37Q11 20 31 20H48V13L61 22"/>
    </g>
    <g className="reverse">
      <path d="M6 57V32C6-3 65-3 65 32H78L54 60 30 32H44C44 20 27 20 27 32V57Z"/>
      <path className="shade" d="M6 51H27V57H6ZM30 32L54 53 78 32 54 60Z"/>
      <path className="shine" d="M10 33C10 5 54 3 60 27"/>
    </g>
  </svg>
}

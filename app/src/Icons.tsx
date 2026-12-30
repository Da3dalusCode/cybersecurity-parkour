const paths={
  music:'M9 17V5l12-2v12M9 9l12-2M9 17a3.5 2.75 0 1 1-7 0 3.5 2.75 0 1 1 7 0M21 15a3.5 2.75 0 1 1-7 0 3.5 2.75 0 1 1 7 0',
  roll:'M21 11a9 9 0 1 0-2 7M21 5v6h-6M15 15a4 4 0 1 1-4-6',
  rush:'M2 12L22 3l-7 18-4-7-9-2zm9 2L22 3',
  ghost:'M4 20V10a8 8 0 1 1 16 0v10l-4-3-4 3-4-3-4 3zM9 9v2m6-2v2',
  coffee:'M3 9h14v6a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM17 10h2a3 3 0 1 1 0 6h-2M6 5V3m4 2V2m4 3V3',
  play:'M6 3l14 9-14 9z',
  pause:'M8 5v14M16 5v14',
  sound:'M3 9v6h4l5 4V5L7 9H3zm13-1c2 2 2 6 0 8m3-11c4 4 4 10 0 14',
  mute:'M3 9v6h4l5 4V5L7 9H3zm13 1 5 5m0-5-5 5',
  close:'M6 6l12 12m0-12L6 18',
  gear:'M2 6h6m4 0h10M2 12h12m4 0h4M2 18h3m4 0h13M8 4h4v4H8zm6 6h4v4h-4zm-9 6h4v4H5z',
  help:'M3 5q4-2 9 1 5-3 9-1v14q-5-2-9 1-5-3-9-1zm9 1v14',
  lab:'M10 4a2 2 0 1 1 4 0 2 2 0 1 1-4 0M3 8l9 2 9-2m-9 2v5l4 7m-4-7-4 7',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zm-9-5v5l3 2',
  replay:'M3 6h13v12H3zm13 4 5-3v10l-5-3',
  reset:'M3 10a9 9 0 1 1 2 8M3 4v6h6',
  list:'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
  lock:'M5 11h14v10H5zM8 11V7a4 4 0 1 1 8 0v4m-4 4v2',
  star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  arrow:'M4 12h15m-6-6 6 6-6 6',
  back:'M20 12H5m6-6-6 6 6 6',
  check:'M4 12l5 5L20 5',
  memo:'M4 3h16v11l-7 7H4zm9 18v-7h7M8 8h8M8 11h6',
  pin:'M5 9l7 7 7-7',
  badge:'M5 4h14v17H5zM10 3h4v3h-4zM9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0M8 18q4-4 8 0',
  jump:'M12 20V4l-7 7m7-7 7 7',
  slide:'M3 19h18M5 8l5 7h9M4 3a1.5 1.5 0 1 1 0 3 1.5 1.5 0 1 1 0-3',
  level:'M3 14l9-6 9 6M3 20l9-6 9 6M3 8l9-6 9 6'
}
export type Glyph=keyof typeof paths
export function Icon({name,fill=false}:{name:Glyph;fill?:boolean}){
  return <svg aria-hidden="true" className="icon" viewBox="0 0 24 24" stroke="currentColor" fill={fill?'currentColor':'none'} strokeWidth={name==='pause'?4:2.1} strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>
}

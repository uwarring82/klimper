// Hermes 3000/58 metric escapement and 1½ DIN line spacing in millimetres.
// https://machineaecrire.ch/wp-content/uploads/2021/11/reglages_3000_58.pdf#page=2
// The margin stops are our own settings for a 165 mm writing line.
const width=210,height=297,side=22.5,top=22
const pitch=2.50,leading=4.24*1.5
export const A4={
  width,height,side,top,pitch,leading,
  columns:Math.floor((width-2*side)/pitch),
  rows:Math.floor((height-2*top)/leading)
} as const

// The contact arc is approximate. At the end of the page the trailing
// edge has already passed behind the platen and is inside the arc.
// Diameter reference https://typewriteratlas.com/machines/hermes-3000
const underPlaten=Math.PI*31.5/2

// Use absolute row indices so reversing the feed cannot accumulate drift.
export function sheetAt(row:number){
  const index=Math.max(0,Math.floor(row))
  const page=1+Math.floor(index/A4.rows),line=index%A4.rows
  const front=top+(line+.5)*leading
  const back=Math.max(0,height-front-underPlaten)
  return {page,line,front,back}
}

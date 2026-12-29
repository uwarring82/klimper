// QWERTZ pairs on the same lever, in physical left-to-right order within a row.
export const faces=[
  ['^1234567890ß´', '°!"§$%&/()=?`'],
  ['qwertzuiopü+', 'QWERTZUIOPÜ*'],
  ['asdfghjklöä#', "ASDFGHJKLÖÄ'"],
  ['yxcvbnm,.-', 'YXCVBNM;:_']
] as const

const byFace=new Map<string,string>([[' ','Space'],['\n','Enter'],['⌫','Backspace']])
for(const [lower,upper] of faces){
  Array.from(lower,(key,i)=>{
    byFace.set(key,key)
    byFace.set(upper[i],key)
  })
}
export function keyFor(glyph:string){
  return byFace.get(glyph)??byFace.get(glyph.normalize('NFD')[0])
}

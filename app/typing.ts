import { editRange } from './composition.ts'
import { nextCell, prevCell } from './overstrike.ts'

const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('de',{granularity:'grapheme'}):null
export function glyphs(value:string){
  const text=value.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/g,'').replace(/\r\n?/g,'\n').normalize('NFC')
  return segmenter?Array.from(segmenter.segment(text),part=>part.segment):Array.from(text)
}

// A selected passage plus the minus key is shorthand for going back to
// its start and striking each occupied cell. Keep hard returns in place.
export function strokes(value:string,selection=''){
  if(selection && (value==='-' || value==='–'))
    return glyphs(selection).map(ch=>/^\s+$/u.test(ch)?ch:value)
  return glyphs(value)
}

export function travelOnly(text:string,start:number,end:number,forward:boolean){
  if(start!==end)return forward?end:start
  return forward?nextCell(text,end):prevCell(text,start)
}

// Prefer the actual edit over InputEvent.data. Dictation and input methods
// can send the whole word again, a changed suffix, or no data at all.
export function committed(before:string,after:string,caret:number,type:string){
  if(type.startsWith('history')||type.startsWith('delete')||before===after)return null
  const {start,end,oldEnd}=editRange(before,after,caret)
  if(start===end)return null
  return {start,oldEnd,text:after.slice(start,end)}
}

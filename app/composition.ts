// Textarea selection and the ink track both count UTF-16 code units.
export type EditRange = {start:number;oldEnd:number;end:number}
type InputInfo = {inputType?:string;isComposing?:boolean;data?:string|null}
type Stroke = {kind:'letter'|'space'|'return'|'backspace';ch:string}

function bisectsPair(s:string,i:number){
  return i>0 && i<s.length && /[\ud800-\udbff]/.test(s[i-1]) && /[\udc00-\udfff]/.test(s[i])
}

// The new caret disambiguates edits in repeated letters. Preserve the suffix
// beyond it first, then minimize the remaining replacement (an IME may keep
// the caret at the end of a word while correcting an earlier letter).
export function editRange(before:string,after:string,caret:number):EditRange{
  let start=0,oldEnd=before.length,end=after.length
  while(end>caret && oldEnd>0 && before[oldEnd-1]===after[end-1]){oldEnd--;end--}
  while(start<oldEnd && start<end && before[start]===after[start])start++
  while(oldEnd>start && end>start && before[oldEnd-1]===after[end-1]){oldEnd--;end--}
  if(bisectsPair(before,start)||bisectsPair(after,start))start--
  if(bisectsPair(before,oldEnd)||bisectsPair(after,end)){oldEnd++;end++}
  return {start,oldEnd,end}
}

const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('de',{granularity:'grapheme'}):null
function oneGlyph(text:string){
  if(!text)return false
  if(text.length===1)return true
  if(segmenter)return segmenter.segment(text).containing(0)?.segment===text
  return Array.from(text.normalize('NFC')).length===1
}
const accent=/^[`´^~¨]$/u
const backspace:Stroke={kind:'backspace',ch:'⌫'}

// Only input changes the manuscript. compositionupdate, compositionend and
// beforeinput must not trigger separate strikes. InputEvent.data may repeat
// the entire preedit word, be null, or arrive once more after commit.
export function inputStroke(before:string,after:string,caret:number,event:InputInfo,
  range=editRange(before,after,caret)):Stroke|null{
  const type=event.inputType||''
  if(before===after || /paste|drop|yank|history|replacement|^deleteBy|^deleteComposition/i.test(type))return null
  const composing=event.isComposing || /composition/i.test(type)
  const {start,oldEnd,end}=range
  const inserted=after.slice(start,end)
  const removed=before.slice(start,oldEnd)
  if(!inserted){
    if(type.startsWith('delete'))return backspace
    // A soft keyboard can shorten the preedit word via insertCompositionText.
    return composing && event.data!=='' && oneGlyph(removed)?backspace:null
  }
  if(!oneGlyph(inserted) || /^[\p{M}\p{Emoji_Modifier}\u200d]/u.test(inserted) || after[start-1]==='\u200d')return null
  // Replacing a candidate is not another physical keystroke. A provisional
  // dead-key accent, however, must give way to a single accented strike.
  if(composing && accent.test(inserted))return null
  if(removed && !accent.test(removed) && (composing || (event.data!=null && event.data!==inserted)))return null
  const ch=inserted.normalize('NFC')
  return {kind:ch==='\n'?'return':/^\s+$/.test(ch)?'space':'letter',ch}
}

// Textarea selection and the ink track both count UTF-16 code units.
export type EditRange = {start:number;oldEnd:number;end:number}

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

// A sheet contains ten visual ink grades, one digit per textarea (UTF-16) offset.
// Never retain a pressure reading, a key timestamp, or an input device identifier.
export function pressureSample(device:string, pressure:number) {
  // For a pressed button without a sensor, Pointer Events reports exactly 0.5.
  if((device!=='touch' && device!=='pen') || !(pressure>0 && pressure<=1) || pressure===.5)return
  return pressure
}
const clamp=(n:number)=>Math.max(0,Math.min(1,n))
export function impact(level:number, sensed:number|undefined, variation=Math.random()){
  const bias=(level-1)*.29
  return clamp(bias+(sensed===undefined?.56+(variation-.5)*.46:sensed))
}

export function amendInk(before:string,ink:string|null|undefined,after:string,caret:number,power?:number){
  const old=ink?.length===before.length?ink:'5'.repeat(before.length)
  // Use the *new* caret as the right boundary. "aa" -> "aaa" is ambiguous
  // if only a left-to-right diff is used. Retain the untouched suffix first.
  let end=after.length, previous=before.length
  while(end>caret && previous>0 && before[previous-1]===after[end-1]){end--;previous--}
  let start=0
  while(start<previous && start<end && before[start]===after[start])start++
  const grade=power===undefined?'5':String(Math.round(clamp(power)*9))
  return old.slice(0,start)+grade.repeat(end-start)+old.slice(previous)
}

// The same slug is always very slightly out of true. The ribbon and escapement
// introduce a second, smaller displacement that changes between impressions.
function noise(n:number){
  n=Math.imul(n^(n>>>16),0x45d9f3b)
  n=Math.imul(n^(n>>>16),0x45d9f3b)
  return ((n^(n>>>16))>>>0)/4294967296-.5
}
export function impression(code:number,offset:number,grade:string|undefined){
  const ink=grade && /[0-9]/.test(grade)?Number(grade)/9:5/9
  const seed=offset*17+code*191
  return {
    x:noise(code+9)*.020+noise(seed+7)*.034,
    y:noise(code+1)*.043+noise(seed+3)*.058,
    opacity:clamp(.65+.335*ink+.135*noise(seed)),
    bleed:.001+.022*ink**1.8
  }
}

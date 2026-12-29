import { editRange } from './composition.ts'
import { keyFor } from './keymap.ts'

const clamp=(n:number)=>Math.max(0,Math.min(1,n))
export function impact(level:number, sensed:number|undefined, variation=Math.random()){
  const bias=(level-1)*.29
  return clamp(bias+(sensed===undefined ? .56+(variation-.5)*.46 : sensed))
}

// Grades and visual variants share the UTF-16 offsets of the text. An optional
// sparse list holds subsequent hits on already inked cells, e.g. 584:2_b:[[1,"-"]].
// The prefix remains readable by 0.3. Never store sensor readings or timings.
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const maxOverlay=200000
export const maxInkLength=2*250000+1+maxOverlay

function readMarks(suffix:string,length:number,body?:string){
  const marks=new Map<number,string>()
  if(!suffix)return marks
  if(suffix.length>maxOverlay || !suffix.startsWith(':['))return null
  try{
    const entries:unknown=JSON.parse(suffix.slice(1))
    if(!Array.isArray(entries) || !entries.length)return null
    for(const entry of entries){
      if(!Array.isArray(entry) || entry.length!==2)return null
      const [i,stack]=entry
      if(!Number.isInteger(i) || i<0 || i>=length || marks.has(i) ||
         typeof stack!=='string' || !stack || /[\s\x00-\x1f\x7f-\x9f\ud800-\udfff]/u.test(stack))return null
      if(body!==undefined && /[\s\udc00-\udfff]/.test(body[i]))return null
      marks.set(i,stack)
    }
    return marks
  }catch{return null}
}

export function validInk(ink:string|null|undefined,length:number,body?:string) {
  if(ink==null)return true
  if(ink.length>maxInkLength)return false
  if(ink.length===length)return /^[0-9]*$/.test(ink)
  const end=length*2+1
  return ink.length>=end && ink[length]===':' &&
    /^[0-9]*$/.test(ink.slice(0,length)) && /^[A-Za-z0-9_-]*$/.test(ink.slice(length+1,end)) &&
    (ink.length===end || readMarks(ink.slice(end),length,body)!==null)
}

export function overstrikes(ink:string|null|undefined,length:number):Map<number,string>{
  const end=length*2+1
  return (ink && ink.length>end && readMarks(ink.slice(end),length)) || new Map<number,string>()
}

export function withMarks(base:string,marks:Map<number,string>){
  if(!marks.size)return base
  const suffix=':'+JSON.stringify([...marks])
  if(suffix.length>maxOverlay)throw new RangeError('Mehrfachanschläge voll')
  return base+suffix
}

// Old sheets without seeds get a repeatable pattern, promoted to stored
// variants on the first edit. Reading an old sheet alone never writes to it.
export function unpackInk(ink:string|null|undefined,n:number) {
  const end=n*2+1
  if(ink && ink.length>=end && ink[n]===':')return {grades:ink.slice(0,n),variants:ink.slice(n+1,end)}
  const grades=ink?.length===n?ink:'5'.repeat(n)
  return {grades,variants:alphabet.repeat(Math.ceil(n/64)).slice(0,n)}
}
export function amendInk(before:string,ink:string|null|undefined,after:string,caret:number,power?:number,
                         range=editRange(before,after,caret),random=Math.random) {
  if(!after.length)return ''
  const {grades,variants}=unpackInk(ink,before.length)
  const {start,end,oldEnd}=range
  const grade=power===undefined?'5':String(Math.round(clamp(power)*9))
  let added=''
  for(let i=start;i<end;i++)added+=alphabet[Math.floor(random()*64)]
  const base=grades.slice(0,start)+grade.repeat(end-start)+grades.slice(oldEnd)+':'+
    variants.slice(0,start)+added+variants.slice(oldEnd)
  const prefix=before.length*2+1
  if(!ink || ink.length<=prefix)return base
  if(start===before.length)return base+ink.slice(prefix)
  const moved=new Map<number,string>()
  for(const [i,stack] of overstrikes(ink,before.length)){
    if(i<start)moved.set(i,stack)
    else if(i>=oldEnd)moved.set(i+end-oldEnd,stack)
  }
  return withMarks(base,moved)
}

function noise(n:number){
  n=Math.imul(n^(n>>>16),0x45d9f3b)
  n=Math.imul(n^(n>>>16),0x45d9f3b)
  return ((n^(n>>>16))>>>0)/4294967296-.5
}
// Fixed alignment dominates. Both faces of a lever share the horizontal bias.
export function impression(code:number,variant:string,grade:string|undefined){
  const ink=grade && /[0-9]/.test(grade)?Number(grade)/9:5/9
  const lever=keyFor(String.fromCodePoint(code))?.codePointAt(0)??code
  const seed=alphabet.indexOf(variant)*17+code*191
  return {
    x:noise(lever+9)*.034+noise(seed+7)*.020,
    y:noise(code+1)*.058+noise(seed+3)*.043,
    opacity:clamp(.65+.335*ink+.135*noise(seed)),
    bleed:.001+.022*ink**1.8
  }
}

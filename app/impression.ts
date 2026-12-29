import { editRange } from './composition.ts'
import { keyFor } from './keymap.ts'

const clamp=(n:number)=>Math.max(0,Math.min(1,n))
export function impact(level:number, sensed:number|undefined, variation=Math.random()){
  const bias=(level-1)*.29
  return clamp(bias+(sensed===undefined ? .56+(variation-.5)*.46 : sensed))
}

// UTF-16 aligned grades and independent visual variants, e.g. "584:2_b".
// The prefix remains readable by 0.3. Never store sensor readings or timings.
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
export function validInk(ink:string|null|undefined,length:number) {
  if(ink==null)return true
  if(ink.length===length)return /^[0-9]*$/.test(ink)
  return ink.length===length*2+1 && ink[length]===':' &&
    /^[0-9]*$/.test(ink.slice(0,length)) && /^[A-Za-z0-9_-]*$/.test(ink.slice(length+1))
}

// Old sheets without seeds get a repeatable pattern, promoted to stored
// variants on the first edit. Reading an old sheet alone never writes to it.
export function unpackInk(ink:string|null|undefined,n:number) {
  if(ink?.length===n*2+1 && ink[n]===':')return {grades:ink.slice(0,n),variants:ink.slice(n+1)}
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
  return grades.slice(0,start)+grade.repeat(end-start)+grades.slice(oldEnd)+':'+
    variants.slice(0,start)+added+variants.slice(oldEnd)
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

import { amendInk, overstrikes, unpackInk, withMarks } from './impression.ts'
export { overstrikes }

type Ink=string|null|undefined
const cells=typeof Intl.Segmenter==='function'?new Intl.Segmenter('de',{granularity:'grapheme'}):null
const clamp=(body:string,pos:number)=>Math.max(0,Math.min(body.length,pos))

// A key advances one grapheme. Browsers without Segmenter still keep pairs intact.
function startAt(body:string,i:number,segments: Intl.Segments | undefined){
  if(i>=body.length)return body.length
  return segments?.containing(i)?.index ??
    (i>0 && /[\udc00-\udfff]/.test(body[i]) && /[\ud800-\udbff]/.test(body[i-1])?i-1:i)
}
function endAt(body:string,i:number,segments: Intl.Segments | undefined){
  if(i>=body.length)return body.length
  const part=segments?.containing(i)
  if(part)return part.index+part.segment.length
  const start=startAt(body,i,segments)
  return start+(body.codePointAt(start)!>0xffff?2:1)
}
// Skip constructing a segmentation of a long text for ordinary Latin letters.
function simpleCell(body:string,i:number){
  return body.charCodeAt(i)>=32 && body.charCodeAt(i)<256 &&
    (i===0 || body.charCodeAt(i-1)<256) && (i===body.length-1 || body.charCodeAt(i+1)<256)
}
export function prevCell(body:string,pos:number){
  const i=clamp(body,pos)
  if(i===0)return 0
  return simpleCell(body,i-1)?i-1:startAt(body,i-1,cells?.segment(body))
}
export function nextCell(body:string,pos:number){
  const i=clamp(body,pos)
  if(i===body.length)return i
  return simpleCell(body,i)?i+1:endAt(body,i,cells?.segment(body))
}

// Commit a pending dictation in one splice when the page is going away.
export function appendRun(body:string,ink:Ink,tail:string,power:number){
  const start=body.length,end=start+tail.length
  if(end>250000)throw new RangeError('Das Blatt ist voll')
  const after=body+tail
  return {body:after,ink:amendInk(body,ink,after,end,power,{start,end,oldEnd:start})}
}

type Result={body:string;ink?:string|null;pos:number;stamp:number}
export function imprint(body:string,ink:Ink,pos:number,ch:string,power:number):Result{
  pos=clamp(body,pos)
  const move=(to:number)=>({body,ink,pos:to,stamp:-1})
  if(!ch || /[\x00-\x08\x0b-\x1f\x7f-\x9f\ud800-\udfff]/u.test(ch))return move(pos)
  if(ch==='\n'){
    const lineEnd=body.indexOf('\n',pos)
    if(lineEnd!==-1)return move(lineEnd+1)
    pos=body.length
  }
  const segments=pos<body.length && !simpleCell(body,pos)?cells?.segment(body):undefined
  pos=startAt(body,pos,segments)
  const free=pos===body.length || body[pos]==='\n'
  const space=/^\s/u.test(ch)
  const next=free?pos:endAt(body,pos,segments)
  if(!free){
    if(space)return move(next)
    if(!/^\s/u.test(body[pos])){
      // The first impression stays on paper. The second does not reflow the line.
      const marks=overstrikes(ink,body.length)
      marks.set(pos,(marks.get(pos)??'')+ch)
      const {grades,variants}=unpackInk(ink,body.length)
      return {body,ink:withMarks(grades+':'+variants,marks),pos:next,stamp:pos}
    }
  }
  // Fill an unused cell or extend the current line before its line break.
  const end=pos+ch.length
  if(body.length+end-next>250000)throw new RangeError('Das Blatt ist voll')
  const after=body.slice(0,pos)+ch+body.slice(next)
  const track=amendInk(body,ink,after,end,power,{start:pos,end,oldEnd:next})
  return {body:after,ink:track,pos:end,stamp:space?-1:pos}
}

// Keep literal hyphens. Only a hyphen typed *over* another character crosses it
// out. Other corrections contribute their last impression to the clean copy.
export function cleanText(body:string,ink?:Ink):string{
  const marks=overstrikes(ink,body.length)
  if(!marks.size)return body
  const segments=cells?.segment(body)
  let result='',cursor=0
  const corrections=[...marks].sort(([a],[b])=>a-b)
  const crossed=(s:string)=>s.endsWith('-') || s.endsWith('–')
  for(let n=0;n<corrections.length;n++){
    const [i,stack]=corrections[n]
    if(i<cursor)continue
    result+=body.slice(cursor,i)
    cursor=endAt(body,i,segments)
    if(!crossed(stack)){
      result+=stack.slice(prevCell(stack,stack.length))
      continue
    }
    while(n+1<corrections.length && corrections[n+1][0]===cursor && crossed(corrections[n+1][1])){
      cursor=endAt(body,cursor,segments)
      n++
    }
    // Trim one separator only when a whole word disappeared. Do not change
    // unrelated whitespace, indentation or explicit paragraph boundaries.
    if(i===0 || /\s/.test(body[i-1])){
      if(body[cursor]===' ')cursor++
      else if(result.endsWith(' ') && (cursor===body.length || /[\n.,!?;:]/.test(body[cursor])))
        result=result.slice(0,-1)
    }
  }
  return result+body.slice(cursor)
}

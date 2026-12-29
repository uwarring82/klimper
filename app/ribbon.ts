import { impression, unpackInk, overstrikes } from './impression'

const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('de',{granularity:'grapheme'}):null
function* characters(text:string){
  if(segmenter){
    for(const entry of segmenter.segment(text))yield entry.segment
  }else yield* text
}

// Plain inline spans preserve the browser's line-breaking algorithm, unlike
// individually rotated inline-blocks. The original editable text remains intact.
export function typeset(target:HTMLElement,text:string,ink?:string|null,start=0,end=text.length,append=false,stamp=-1){
  const layers=overstrikes(ink,text.length)
  let hit:HTMLElement|undefined
  const fragment=document.createDocumentFragment()
  const {grades,variants}=unpackInk(ink,text.length)
  if(start>0 && !append)fragment.append(text.slice(0,start))
  let i=start,space=''
  for(const glyph of characters(text.slice(start,end))){
    if(/^\s+$/u.test(glyph))space+=glyph
    else{
      if(space){fragment.append(space);space=''}
      const mark=document.createElement('span')
      const d=impression(glyph.codePointAt(0)!,variants[i],grades[i])
      mark.style.cssText='left:'+d.x.toFixed(3)+'em;top:'+d.y.toFixed(3)+'em;opacity:'+d.opacity.toFixed(2)+';-webkit-text-stroke:'+d.bleed.toFixed(4)+'em'
      mark.textContent=glyph
      const stack=layers.get(i)
      if(stack){
        for(const extra of characters(stack)){
          const over=document.createElement('i')
          over.textContent=extra
          over.setAttribute('aria-hidden','true')
          if(extra==='-'||extra==='–')over.className='dash'
          mark.appendChild(over)
        }
      }
      if(i===stamp)hit=mark.lastElementChild as HTMLElement|null ?? mark
      fragment.append(mark)
    }
    i+=glyph.length
  }
  if(space)fragment.append(space)
  if(end<text.length)fragment.append(text.slice(end))
  if(append)target.appendChild(fragment)
  else target.replaceChildren(fragment)
  return hit
}

export function attachRibbon(el:HTMLTextAreaElement,contents:Text,readInk:()=>string|null|undefined){
  const cover=document.createElement('div')
  cover.className='ribbonWindow'
  cover.setAttribute('aria-hidden','true')
  const layer=document.createElement('div')
  layer.className='ribbonInk'
  cover.appendChild(layer)
  el.parentNode!.insertBefore(cover,el.nextSibling)
  // Keep the expensive per-glyph DOM bounded even for book-length stories.
  const range=new Range()
  function offsetAt(y:number){
    let lo=0,hi=el.value.length
    while(lo<hi){
      const mid=(lo+hi)>>>1
      range.setStart(contents,mid)
      range.setEnd(contents,mid+1)
      if(range.getBoundingClientRect().bottom<y)lo=mid+1
      else hi=mid
    }
    return lo
  }
  const machine=el.closest('.table')!.querySelector('.machine')!
  let waiting:HTMLElement|undefined,backup=0
  function land(){
    window.clearTimeout(backup)
    if(waiting)waiting.style.removeProperty('visibility')
    waiting=undefined
  }
  machine.addEventListener('klimper-contact',land)
  let first=0,last=0,delay=0,previous='',lastInk=''
  // Append the common single-key case without recreating prior impressions.
  function render(force=false,stamp=-1,flight=0){
    const text=el.value,padding=parseFloat(el.style.paddingTop)||0
    if(text.length>4000 && force){
      const top=contents.parentElement!.getBoundingClientRect().top+el.scrollTop-padding
      first=Math.max(0,offsetAt(top)-180)
      last=Math.min(text.length,offsetAt(top+el.clientHeight)+180)
      if(first && /[\udc00-\udfff]/.test(text[first]))first--
      if(last<text.length && /[\udc00-\udfff]/.test(text[last]))last++
    }else if(text.length<=4000){first=0;last=text.length}
    if(force){
      layer.style.width=el.clientWidth+'px'
      const ink=readInk()
      const old=unpackInk(lastInk,previous.length),current=unpackInk(ink,text.length)
      const append=text.length<=4000 && text.length===previous.length+1 && text.startsWith(previous)
        && (ink?.slice(2*text.length+1)??'')===lastInk.slice(2*previous.length+1)
        && current.grades.slice(0,-1)===old.grades && current.variants.slice(0,-1)===old.variants && /[\x20-\x7eÄÖÜäöüß]/.test(text.at(-1)!)
      const hit=typeset(layer,text,ink,append?text.length-1:first,last,append,stamp)
      previous=text
      lastInk=ink||''
      // Hide just the freshly struck letter until its slug reaches the ribbon.
      land()
      if(flight && hit){
        waiting=hit
        hit.style.visibility='hidden'
        backup=window.setTimeout(land,flight+80)
      }
    }
    layer.style.transform='translateY('+(padding-el.scrollTop)+'px)'
    el.classList.add('inkReady')
  }
  function scroll(){
    if(el.hasAttribute('data-composing'))return
    render()
    if(el.value.length>4000){
      cancelAnimationFrame(delay)
      delay=requestAnimationFrame(()=>render(true))
    }
  }
  function print(){
    const out=document.querySelector<HTMLElement>('.print')
    if(out)typeset(out,el.value,readInk())
  }
  function done(){document.querySelector('.print')?.replaceChildren()}
  window.addEventListener('beforeprint',print)
  window.addEventListener('afterprint',done)
  el.addEventListener('scroll',scroll)
  return {render,cover,dispose(){
    window.removeEventListener('beforeprint',print)
    window.removeEventListener('afterprint',done)
    el.removeEventListener('scroll',scroll)
    cancelAnimationFrame(delay)
    machine.removeEventListener('klimper-contact',land)
    land()
    el.classList.remove('inkReady')
    cover.remove()
  }}
}

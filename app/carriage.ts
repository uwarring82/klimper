import {A4,sheetAt} from './paper'
import {feed,Margin,travel} from './mechanics'
import {attachRibbon} from './ribbon'

export function attachCarriage(el:HTMLTextAreaElement,ring:()=>void,readInk:()=>string|null|undefined) {
  const table=el.closest<HTMLElement>('.table')!
  const writing=el.closest<HTMLElement>('.writing')!
  const paper=el.closest<HTMLElement>('.paper')!
  const machine=table.querySelector<HTMLElement>('.machine')!
  const app=table.closest<HTMLElement>('.app')!
  const rail=machine.querySelector<HTMLElement>('.platen')!
  const front=paper.querySelector<HTMLElement>('.paperFront')!
  const tail=table.querySelector<HTMLElement>('.paperTail')!
  const parts=[paper,tail,...machine.querySelectorAll<HTMLElement>('.back,.lever,.metal,.bail,.knurl')]
  const margin=new Margin()
  const probe=document.createElement('div')
  probe.setAttribute('aria-hidden','true')
  probe.className='probe'
  const text=document.createTextNode('')
  const caret=new Range()
  probe.appendChild(text)
  table.appendChild(probe)
  // Measure the loaded typeface at the current zoom, including fractional
  // advance widths. The *number* of stops is independent of the viewport.
  const gauge=probe.cloneNode(false) as HTMLDivElement
  gauge.classList.add('gauge')
  gauge.textContent='M'.repeat(A4.columns)
  table.appendChild(gauge)
  const ribbon=attachRibbon(el,text,readInk)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let lastBody='',lastWidth=-1,lastPos=-1,lastHeight=-1,lastFont=''
  let lastInk:string|null|undefined
  let previousRow=-1,lastDeskWidth=-1
  let pending=0,stopped=false,held=0
  const motion:Animation[]=[]
  function releaseCarriage(){
    if(!held)return
    window.clearTimeout(held)
    held=0
    for(const animation of motion)animation.play()
  }
  function stopMotion(){
    window.clearTimeout(held)
    held=0
    for(const animation of motion)animation.cancel()
    motion.length=0
  }
  function measure(offset:number){
    caret.setStart(text,offset)
    caret.setEnd(text,offset+1)
    return caret.getBoundingClientRect()
  }
  // An existing visual line may follow without a newline in the manuscript.
  // Locate the first cell on it without scanning the entire paragraph.
  function nextRow(){
    if(stopped || el.hasAttribute('data-composing') || lastBody!==el.value)return
    const pos=el.selectionStart
    const newline=lastBody.indexOf('\n',pos)
    const end=newline===-1?lastBody.length:newline
    if(pos>=end)return
    const here=measure(pos)
    const boundary=here.top+parseFloat(getComputedStyle(el).lineHeight)*.5
    let lo=pos+1,hi=end
    while(lo<hi){
      const mid=(lo+hi)>>>1
      if(measure(mid).top<boundary)lo=mid+1
      else hi=mid
    }
    if(lo<end)return lo
  }
  function move(typing=false,force=false,flight=0,stamp=-1) {
    if(stopped || el.hasAttribute('data-composing'))return
    const ink=readInk()
    force=force||ink!==lastInk
    lastInk=ink
    const focus=app.matches('.focus'),moving=!focus,animate=moving&&!reduced.matches
    const sample=gauge.getBoundingClientRect()
    const pitch=sample.width/A4.columns
    if(!pitch)return
    table.classList.toggle('idle',!el.value)
    // A small fraction of a cell absorbs browser subpixel rounding.
    table.style.setProperty('--write',(pitch*(A4.columns+.12))+'px')
    table.style.setProperty('--sheet',pitch*A4.width/A4.pitch+'px')
    table.style.setProperty('--pitch',pitch+'px')
    if(moving && table.scrollLeft)table.scrollLeft=0
    const width=writing.getBoundingClientRect().width
    if(width<=0)return
    const pos=el.selectionDirection==='backward'?el.selectionStart:el.selectionEnd
    const css=getComputedStyle(el)
    const font=css.fontSize
    if(!force && !typing && pos===lastPos && lastBody===el.value && lastWidth===width && font===lastFont)return
    const body=el.value
    const repaint=force || lastBody!==body || lastWidth!==width || lastFont!==font
    lastPos=pos;lastWidth=width;lastBody=body;lastFont=font
    const lh=sample.height
    probe.style.width=width+'px'
    // Include a full-width next cell so the escapement can return as soon as
    // the last available column is struck. It never enters the manuscript.
    if(repaint)text.data=body+'M'
    const rect=probe.getBoundingClientRect()
    function cell(offset:number){
      const hit=measure(offset)
      const x=hit.left-rect.left
      const centre=x+(hit.width && body[offset]!=='\t'?hit.width:pitch)/2
      const y=hit.top-rect.top+hit.height/2
      return {x,y,row:Math.max(0,Math.floor(y/lh)),shift:travel(centre,width)}
    }
    const next=cell(pos)
    const {row,x}=next
    const {bell,advance,near,columns}=margin.update({row,x,width,pitch},typing)
    const struck=animate && flight && stamp>=0 && stamp<body.length?cell(stamp):null
    const destination=moving && body?next.shift:0
    const desk=table.getBoundingClientRect(),sheet=paper.getBoundingClientRect()
    lastDeskWidth=desk.width
    const frame=machine.getBoundingClientRect()
    const start=struck?.shift ?? (sheet.left+sheet.width/2-desk.left-desk.width/2)
    const roller=rail.getBoundingClientRect(),edge=desk.left-roller.left
    const page=sheetAt(row),prior=sheetAt(previousRow)
    const feedChanged=previousRow>=0 && row!==previousRow
    previousRow=row
    stopMotion()
    table.style.setProperty('--shift',destination+'px')
    table.style.setProperty('--edge',edge+'px')
    table.dataset.page=String(page.page)
    table.dataset.line=String(page.line+1)
    table.dataset.column=String(Math.round(x/pitch))
    table.dataset.columns=String(columns)
    table.dataset.row=String(row)
    table.classList.toggle('near',near && !!body)
    table.classList.toggle('edgeReturn',destination+roller.width*.025<edge+17)
    if(bell){
      ring()
      const pin=machine.querySelector('.pin')
      if(animate)pin?.animate([{scale:'1'},{scale:'1.55',filter:'brightness(1.7)'},{scale:'1'}],{duration:480})
    }
    // Register the selected line, not the last line, against the slug. Use
    // the same 12% image coordinate as Typebar and account for zoom & insets.
    // The front meets the impact line. The back is seen at an angle
    // behind the platen. Preserve one projection throughout each feed.
    const scale=sheet.width/A4.width
    const projected=Math.min(scale*.84,Math.max(0,frame.top+frame.height*.06-desk.top-24)/sheetAt(0).back)
    const faceHeight=(mm:number)=>mm*scale+frame.height*.058+'px'
    const tailHeight=(mm:number)=>mm*projected+'px'
    front.style.height=faceHeight(page.front)
    tail.style.height=tailHeight(page.back)
    // A story can span several sheets. Never show ink from the preceding
    // page on the rear of the current one. Focus mode reads the whole text.
    ribbon.cover.style.clipPath=moving && page.page>1?
      'inset(max(0px, 100% - '+((page.line+1)*lh+1)+'px) 0 0)':''
    const area=writing.getBoundingClientRect()
    lastHeight=area.height
    const {padding,scroll}=moving?feed(next.y,frame.top+frame.height*.12-area.top):{padding:4,scroll:0}
    el.style.paddingTop=padding+'px'
    // At an exact soft wrap the mirror already contains the empty next row.
    // Leave room to scroll to its baseline even before there is ink there.
    const wrap=moving && pos===body.length && !!pos && measure(pos-1).top+lh*.5<measure(pos).top && body[pos-1]!=='\n'
    el.style.paddingBottom=wrap?lh+'px':'0px'
    table.classList.toggle('wrapped',wrap)
    table.style.setProperty('--first',padding+'px')
    if(moving)el.scrollTop=scroll
    else if(pos===body.length && (typing||force))el.scrollTop=el.scrollHeight
    if(focus && body){
      const offset=sheet.left-desk.left+(sheet.width-width)/2+x
      if(offset<0 || offset+pitch>desk.width)table.scrollLeft+=offset-desk.width/2
    }
    ribbon.render(repaint,stamp,animate?flight:0)
    if(animate){
      const timing={duration:advance?170:typing?29:115,fill:'backwards' as const,easing:'cubic-bezier(.14,.66,.23,1)'}
      if(Math.abs(start-destination)>.05){
        for(const target of parts){
          const min=target.classList.contains('metal')?edge:-Infinity
          motion.push(target.animate([start,destination].map(dx=>({translate:Math.max(min,dx)+'px 0'})),timing))
        }
      }
      if(feedChanged){
        const same=page.page===prior.page
        if(same){
          motion.push(front.animate([{height:faceHeight(prior.front)},{height:front.style.height}],timing))
          motion.push(tail.animate([{height:tailHeight(prior.back)},{height:tail.style.height}],timing))
        }else{
          // At the last cell of a sheet the old face, its ink and the
          // final strike stay together until the bar lifts away.
          if(struck){
            const lift={...timing,duration:55}
            motion.push(front.animate([{height:faceHeight(prior.front),opacity:1},{height:faceHeight(prior.front),opacity:0}],lift))
            motion.push(tail.animate([{opacity:0},{opacity:1}],timing))
            motion.push(ribbon.cover.animate([{clipPath:'inset(0px)',opacity:1},{clipPath:'inset(0px)',opacity:0}],lift))
          }else{
            for(const target of [front,tail])motion.push(target.animate([{opacity:.55},{opacity:1}],timing))
          }
        }
        const distance=struck?next.y-struck.y:same?(page.line-prior.line)*lh:0
        for(const target of [el,ribbon.cover]){
          motion.push(target.animate([{translate:'0 '+distance+'px'},{translate:'0 0'}],timing))
        }
        machine.querySelectorAll('.knurl').forEach(n=>motion.push(n.animate(
          [{backgroundPositionY:'0px'},{backgroundPositionY:(distance<0?-15:15)+'px'}],timing)))
      }
      if(advance){
        const lever=machine.querySelector('.lever')
        if(lever)motion.push(lever.animate([{rotate:'0deg'},{rotate:'-19deg',offset:.27},{rotate:'0deg'}],timing))
      }
      if(struck && motion.length){
        // The animation frame that lifts the slug releases the escapement.
        // This keeps the paper still at contact even on a slow screen.
        for(const animation of motion)animation.pause()
        held=window.setTimeout(releaseCarriage,200) // Fallback for a hidden or skipped bar.
      }
    }
    return advance
  }
  function position(){
    // Native input may change value and selection before its input handler.
    // Wait for that handler to own the stroke and any resulting line return.
    if(el.value===lastBody)move()
  }
  function resized(){
    cancelAnimationFrame(pending)
    // A keyboard resize during flight must not release the carriage early.
    pending=requestAnimationFrame(()=>held?resized():move(false,true))
  }
  const obs=new ResizeObserver(()=>{
    const area=writing.getBoundingClientRect()
    if(lastWidth!==area.width || lastHeight!==area.height || lastDeskWidth!==table.clientWidth)resized()
  })
  obs.observe(writing);obs.observe(table)
  const view=new MutationObserver(resized)
  view.observe(app,{attributes:true,attributeFilter:['class','style']})
  machine.addEventListener('klimper-release',releaseCarriage)
  document.addEventListener('selectionchange',position)
  el.addEventListener('selectionchange',position)
  reduced.addEventListener('change',resized)
  document.fonts.ready.then(()=>{if(!stopped)resized()})
  move(false,true)
  return {move,nextRow,sync(){if(readInk()!==lastInk)move(false,true)},dispose(){
    stopped=true;obs.disconnect();view.disconnect();cancelAnimationFrame(pending);stopMotion()
    machine.removeEventListener('klimper-release',releaseCarriage)
    document.removeEventListener('selectionchange',position)
    el.removeEventListener('selectionchange',position)
    reduced.removeEventListener('change',resized);probe.remove();gauge.remove()
    ribbon.dispose()
  }}
}

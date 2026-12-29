import {feed,Margin,travel} from './mechanics'
import {attachRibbon} from './ribbon'

export function attachCarriage(el:HTMLTextAreaElement,ring:()=>void,readInk:()=>string|null|undefined) {
  const table=el.closest<HTMLElement>('.table')!
  const writing=el.closest<HTMLElement>('.writing')!
  const paper=el.closest<HTMLElement>('.paper')!
  const machine=table.querySelector<HTMLElement>('.machine')!
  const app=table.closest<HTMLElement>('.app')!
  const parts=[paper,...machine.querySelectorAll<HTMLElement>('.back,.lever,.metal,.bail,.knurl')]
  const margin=new Margin()
  const probe=document.createElement('div')
  probe.setAttribute('aria-hidden','true')
  probe.className='probe'
  const text=document.createTextNode('')
  const caret=new Range()
  probe.appendChild(text)
  table.appendChild(probe)
  const ribbon=attachRibbon(el,text,readInk)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let lastBody='',lastWidth=-1,lastPos=-1,lastHeight=-1,lastFont=''
  let lastInk:string|null|undefined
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
    const focus=app.matches('.focus'),moving=!reduced.matches && !focus
    const width=focus?el.clientWidth:writing.getBoundingClientRect().width
    if(width<=0)return
    const pos=el.selectionDirection==='backward'?el.selectionStart:el.selectionEnd
    const css=getComputedStyle(el)
    const font=css.fontSize
    if(!force && !typing && pos===lastPos && lastBody===el.value && lastWidth===width && font===lastFont)return
    const body=el.value
    const repaint=force || lastBody!==body || lastWidth!==width || lastFont!==font
    lastPos=pos;lastWidth=width;lastBody=body;lastFont=font
    const lh=parseFloat(css.lineHeight),pitch=parseFloat(font)*.6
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
    const struck=moving && flight && stamp>=0 && stamp<body.length?cell(stamp):null
    const destination=moving && body?next.shift:0
    const desk=table.getBoundingClientRect(),sheet=paper.getBoundingClientRect()
    const frame=machine.getBoundingClientRect()
    const start=struck?.shift ?? (sheet.left+sheet.width/2-desk.left-desk.width/2)
    const edge=desk.left-frame.left
    stopMotion()
    table.style.setProperty('--shift',destination+'px')
    table.style.setProperty('--edge',edge+'px')
    table.style.setProperty('--pitch',pitch+'px')
    table.dataset.column=String(Math.round(x/pitch))
    table.dataset.columns=String(columns)
    table.dataset.row=String(row)
    table.classList.toggle('near',near && !!body)
    table.classList.toggle('edgeReturn',destination+frame.width*.025<edge+17)
    if(bell){
      ring()
      const pin=machine.querySelector('.pin')
      if(moving)pin?.animate([{scale:'1'},{scale:'1.55',filter:'brightness(1.7)'},{scale:'1'}],{duration:480})
    }
    // Register the selected line, not the last line, against the slug. Use
    // the same 12% image coordinate as Typebar and account for zoom & insets.
    const free=table.clientHeight-frame.height*.64
    const initial=app.matches('.soft')?0:Math.max(0,Math.min(lh*5,free*.32))
    const gap=moving?Math.max(0,initial-row*lh):0
    table.style.setProperty('--paper-gap',gap+'px')
    table.style.setProperty('--turned',(-row*lh%220).toFixed(1)+'px')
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
    ribbon.render(repaint,stamp,moving?flight:0)
    if(moving){
      const timing={duration:advance?170:typing?29:115,fill:'backwards' as const,easing:'cubic-bezier(.14,.66,.23,1)'}
      if(Math.abs(start-destination)>.05){
        for(const target of parts){
          const min=target.classList.contains('metal')?edge:-Infinity
          motion.push(target.animate([start,destination].map(dx=>({translate:Math.max(min,dx)+'px 0'})),timing))
        }
      }
      if(advance){
        const distance=struck?next.y-struck.y:lh
        for(const target of [el,ribbon.cover]){
          motion.push(target.animate([{translate:'0 '+distance+'px'},{translate:'0 0'}],timing))
        }
        machine.querySelectorAll('.knurl').forEach(n=>motion.push(n.animate(
          [{backgroundPositionY:'0px'},{backgroundPositionY:'15px'}],timing)))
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
    if(lastWidth!==area.width || lastHeight!==area.height)resized()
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
    reduced.removeEventListener('change',resized);probe.remove()
    ribbon.dispose()
  }}
}

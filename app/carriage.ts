import {Margin, travel} from './mechanics'
import {attachRibbon} from './ribbon'

// Measure one uninterrupted run. A marker inserted into a word can itself
// create a spurious wrap opportunity in an otherwise unbroken word.
export function attachCarriage(el:HTMLTextAreaElement,ring:()=>void,readInk:()=>string|null|undefined) {
  const table=el.closest<HTMLElement>('.table')!
  const paper=el.closest<HTMLElement>('.paper')!
  const machine=table.querySelector<HTMLElement>('.machine')!
  const app=table.closest<HTMLElement>('.app')!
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
  let lastBody='',lastWidth=-1,lastPos=-1,previousRows=0,lastFont=''
  let pending=0,stopped=false,lastStroke=-Infinity
  function move(typing=false,force=false,flight=0) {
    if(stopped)return
    const width=el.clientWidth
    if(width<=0)return
    const pos=el.selectionDirection==='backward'?el.selectionStart:el.selectionEnd
    const css=getComputedStyle(el)
    const font=css.fontSize
    if(!force && !typing && pos===lastPos && lastBody===el.value && lastWidth===width && font===lastFont)return
    const body=el.value
    const firstStrike=!lastBody && !!body && typing
    const repaint=force || lastBody!==body || lastWidth!==width || lastFont!==font
    lastPos=pos;lastWidth=width;lastBody=body;lastFont=font
    const lh=parseFloat(css.lineHeight),pitch=parseFloat(css.fontSize)*.6
    probe.style.width=width+'px'
    if(repaint)text.data=body+'\u200b'
    caret.setStart(text,pos)
    caret.setEnd(text,pos+1)
    const rect=probe.getBoundingClientRect()
    const hit=caret.getBoundingClientRect()
    const x=Math.min(width,Math.max(0,hit.left-rect.left))
    const row=Math.max(0,Math.floor((hit.top-rect.top+.2)/lh))
    const rows=Math.max(1,Math.round(rect.height/lh))
    const {bell,advance,near,columns}=margin.update({row,x,width,pitch},typing)
    const moving=!reduced.matches && !app.matches('.focus')
    const displacement=body&&moving?travel(x+pitch/2,width,table.clientWidth-paper.offsetWidth-18):0
    if(firstStrike && moving && !advance){
      // Seat the blank sheet at the first printable column before the slug lands.
      table.style.setProperty('--stroke','0ms')
      table.style.setProperty('--delay','0ms')
      table.style.setProperty('--shift',travel(pitch/2,width,table.clientWidth-paper.offsetWidth-18)+'px')
      paper.getBoundingClientRect()
    }
    const now=performance.now()
    const lead=now-lastStroke<85?0:flight
    if(typing)lastStroke=now
    table.style.setProperty('--shift',displacement.toFixed(2)+'px')
    table.style.setProperty('--pitch',pitch+'px')
    table.style.setProperty('--delay',(moving && !advance?lead:0)+'ms')
    table.style.setProperty('--stroke',advance?'235ms':typing?'55ms':'150ms')
    table.dataset.column=String(Math.round(x/pitch))
    table.dataset.columns=String(columns)
    table.dataset.row=String(row)
    table.classList.toggle('near',near && !!body)
    if(bell){
      ring()
      const pin=machine.querySelector('.pin')
      if(moving)pin?.animate([{scale:'1'},{scale:'1.55',filter:'brightness(1.7)'},{scale:'1'}],{duration:480})
    }
    const free=table.clientHeight-machine.clientHeight*.64
    const initial=app.matches('.soft')?0:Math.max(0,Math.min(lh*5,free*.32))
    const gap=moving?Math.max(0,initial-(rows-1)*lh):0
    table.style.setProperty('--paper-gap',gap.toFixed(2)+'px')
    table.style.setProperty('--turned',(-rows*lh%220).toFixed(1)+'px')
    const pad=moving?Math.max(3,el.clientHeight-rows*lh-1):4
    el.style.paddingTop=pad+'px'
    table.style.setProperty('--first',pad+'px')
    if(pos===body.length && (typing||force))el.scrollTop=el.scrollHeight
    ribbon.render(repaint,pos-1,moving?flight:0)
    if(advance && moving){
      if(previousRows!==rows){
        for(const target of [el,ribbon.cover]){
          target.getAnimations().forEach(a=>a.cancel())
          target.animate([{translate:'0 '+lh+'px'},{translate:'0 0'}],{duration:165,easing:'ease-out'})
        }
      }
      machine.querySelectorAll('.knurl').forEach(n=>n.animate([{backgroundPositionY:'0px'},{backgroundPositionY:'15px'}],{duration:180}))
    }
    previousRows=rows
    return advance
  }
  function position(){move()}
  function resized(){
    cancelAnimationFrame(pending)
    pending=requestAnimationFrame(()=>move(false,true))
  }
  const obs=new ResizeObserver(resized)
  obs.observe(el);obs.observe(table)
  const view=new MutationObserver(resized)
  view.observe(app,{attributes:true,attributeFilter:['class','style']})
  document.addEventListener('selectionchange',position)
  el.addEventListener('selectionchange',position)
  reduced.addEventListener('change',resized)
  document.fonts.ready.then(()=>{if(!stopped)resized()})
  move(false,true)
  return {move,dispose(){
    stopped=true;obs.disconnect();view.disconnect();cancelAnimationFrame(pending)
    document.removeEventListener('selectionchange',position)
    el.removeEventListener('selectionchange',position)
    reduced.removeEventListener('change',resized);probe.remove()
    ribbon.dispose()
  }}
}

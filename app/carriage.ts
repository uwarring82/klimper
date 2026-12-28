import {Margin, travel} from './mechanics'

// Mirror the browser's real layout, including word wrap, umlauts and proportional fallback glyphs.
export function attachCarriage(el:HTMLTextAreaElement,ring:()=>void) {
  const table=el.closest<HTMLElement>('.table')!
  const paper=el.closest<HTMLElement>('.paper')!
  const machine=table.querySelector<HTMLElement>('.machine')!
  const app=table.closest<HTMLElement>('.app')!
  const margin=new Margin()
  const probe=document.createElement('div')
  probe.setAttribute('aria-hidden','true')
  probe.className='probe'
  const head=document.createTextNode(''),tail=document.createTextNode('')
  const caret=document.createElement('span')
  caret.textContent='\u200b'
  probe.appendChild(head);probe.appendChild(caret);probe.appendChild(tail)
  table.appendChild(probe)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let lastBody='',lastWidth=-1,lastPos=-1,previousRows=0,lastFont=''
  let pending=0,stopped=false
  function move(typing=false,force=false) {
    if(stopped)return
    const width=el.clientWidth
    if(width<=0)return
    const pos=el.selectionDirection==='backward'?el.selectionStart:el.selectionEnd
    const css=getComputedStyle(el)
    const font=css.fontSize
    if(!force && !typing && pos===lastPos && lastBody===el.value && lastWidth===width && font===lastFont)return
    const body=el.value
    lastPos=pos;lastWidth=width;lastBody=body;lastFont=font
    const lh=parseFloat(css.lineHeight),pitch=parseFloat(css.fontSize)*.6
    probe.style.width=width+'px'
    const start=body.length>40000?Math.max(0,body.lastIndexOf('\n',Math.max(0,pos-20000))+1):0
    head.data=body.slice(start,pos)
    tail.data=body.slice(pos,pos+20000)+'\u200b'
    const rect=probe.getBoundingClientRect()
    const hit=caret.getBoundingClientRect()
    const x=Math.min(width,Math.max(0,hit.left-rect.left))
    const row=Math.max(0,Math.floor((hit.top-rect.top+.2)/lh))
    const rows=start>0?100:Math.max(1,Math.round(rect.height/lh))
    const {bell,advance,near,columns}=margin.update({row,x,width,pitch},typing)
    const moving=!reduced.matches && !app.matches('.focus,.soft')
    const displacement=body&&moving?travel(x,width,table.clientWidth-paper.offsetWidth-18):0
    table.style.setProperty('--shift',displacement.toFixed(2)+'px')
    table.style.setProperty('--stroke',advance?'235ms':typing?'65ms':'150ms')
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
    const initial=Math.max(0,Math.min(lh*5,free*.32))
    const gap=moving?Math.max(0,initial-(rows-1)*lh):0
    table.style.setProperty('--paper-gap',gap.toFixed(2)+'px')
    table.style.setProperty('--turned',(-rows*lh%220).toFixed(1)+'px')
    const pad=moving?Math.max(3,el.clientHeight-rows*lh-1):4
    el.style.paddingTop=pad+'px'
    table.style.setProperty('--first',pad+'px')
    if(pos===body.length && (typing||force))el.scrollTop=el.scrollHeight
    if(advance && moving){
      const offset=previousRows===rows?0:lh
      if(offset){
        el.getAnimations().forEach(a=>a.cancel())
        el.animate([{translate:'0 '+offset+'px'},{translate:'0 0'}],{duration:165,easing:'ease-out'})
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
  view.observe(app,{attributes:true,attributeFilter:['class']})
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
  }}
}

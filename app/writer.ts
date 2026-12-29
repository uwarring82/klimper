import type { Shelf } from './shelf'
import type { Stroke } from './Machine'
import { impact } from './impression.ts'
import { appendRun, imprint } from './overstrike.ts'
import { committed, strokes, travelOnly } from './typing.ts'

type Controls={
  move:(typing:boolean,force:boolean,flight:number,stamp:number)=>boolean|undefined
  tap:(kind:Stroke,ch:string,power:number)=>void
  nextRow:()=>number|undefined
  strength:()=>number
  notify:(text:string)=>void
  pending:(playing:boolean)=>void
}
const limit=250000
const full='Das Blatt ist voll. Öffne ein neues Blatt zum Weiterschreiben.'

// The textarea supplies the platform keyboard, selection and accessibility.
// Only an actual strike changes the sheet. No native editing operation,
// including a non-cancellable mobile input event, can erase an impression.
export function attachWriter(el:HTMLTextAreaElement,book:Shelf,controls:Controls){
  const id=book.active.id
  let queue:{ch:string;sensed?:number}[]=[],head=0
  let due=0,timer=0,compositionTimer=0,composing=false,showing=false
  let selection:{start:number;end:number}|null=null
  let tipShown=false
  function select(pos:number){
    if(el.value!==book.active.body)el.value=book.active.body
    if(el.selectionStart!==pos||el.selectionEnd!==pos)el.setSelectionRange(pos,pos)
  }
  function announce(){
    const busy=queue.length-head>8 || (showing && queue.length>head)
    if(busy!==showing){showing=busy;controls.pending(busy)}
  }
  function reset(){
    window.clearTimeout(timer)
    timer=0;head=0;queue=[];announce()
  }
  function apply(){
    timer=0
    if(book.active.id!==id){reset();return}
    const {ch,sensed}=queue[head++]
    const power=impact(controls.strength(),sensed)
    const sheet=book.active
    const kind=ch==='\n'?'return':/^\s+$/u.test(ch)?'space':'letter'
    let result
    try{
      const row=kind==='return'?controls.nextRow():undefined
      result=row===undefined?imprint(sheet.body,sheet.ink,el.selectionStart,ch,power):
        {body:sheet.body,ink:sheet.ink,pos:row,stamp:-1}
    }
    catch(e){
      reset()
      if(!(e instanceof RangeError))throw e
      controls.notify(full);return
    }
    const {body,ink,pos,stamp}=result
    if(body!==sheet.body || ink!==sheet.ink)book.change({body,ink})
    select(pos)
    const advance=controls.move(true,body===sheet.body,kind==='letter'?56-14*power:0,stamp)
    controls.tap(kind,ch,power)
    if(advance && kind!=='return')controls.tap('return','\n',power)
    const gap=advance||kind==='return'?272:kind==='space'?82:109
    due=performance.now()+gap
    if(head<queue.length)timer=window.setTimeout(apply,gap)
    else reset()
  }
  // Finish before the sheet changes, is exported, or leaves the foreground.
  // Batch the unprinted tail so a long dictated passage needs one save.
  function finish(){
    if(head>=queue.length || book.active.id!==id){reset();return}
    let {body,ink}=book.active,pos=el.selectionStart
    const power=impact(controls.strength(),undefined)
    try{
      while(head<queue.length && pos<body.length){
        const next=imprint(body,ink,pos,queue[head].ch,power)
        body=next.body;ink=next.ink;pos=next.pos;head++
      }
      if(head<queue.length){
        let tail=''
        for(;head<queue.length;head++){
          if(body.length+tail.length+queue[head].ch.length>limit){controls.notify(full);break}
          tail+=queue[head].ch
        }
        if(tail){
          const next=appendRun(body,ink,tail,power)
          body=next.body;ink=next.ink;pos=body.length
        }
      }
    }catch(e){
      if(!(e instanceof RangeError))throw e
      controls.notify(full)
    }
    reset();due=0
    book.change({body,ink})
    select(pos)
    controls.move(false,true,0,-1)
  }
  function submit(text:string,start:number,end:number,sensed?:number){
    if(!text)return
    const selected=book.active.body.slice(start,end)
    const keys=strokes(text,selected)
    if(start!==el.selectionStart || end>start){
      select(start)
      controls.move(false,false,0,-1)
    }
    for(const ch of keys)queue.push({ch,sensed})
    announce()
    if(timer||!keys.length)return
    const wait=due-performance.now()
    if(wait>1)timer=window.setTimeout(apply,wait)
    else apply()
  }
  function step(forward:boolean){
    finish()
    const pos=travelOnly(book.active.body,el.selectionStart,el.selectionEnd,forward)
    select(pos)
    controls.move(false,false,0,-1)
    controls.tap('backspace','⌫',.5)
    if(!tipShown){
      controls.notify('Die Tinte bleibt. Mit der Minustaste kannst du durchstreichen.')
      tipShown=true
    }
  }
  function key(ch:string,sensed?:number){
    if(ch==='⌫'){step(false);return}
    submit(ch,el.selectionStart,el.selectionEnd,sensed)
  }
  function before(e:InputEvent){
    if(e.isComposing || composing || el.hasAttribute('data-composing'))return
    const type=e.inputType||''
    selection={start:el.selectionStart,end:el.selectionEnd}
    if(!e.cancelable)return
    if(type.startsWith('delete')||type.startsWith('history')){
      e.preventDefault();selection=null
      if(/Backward|Forward/.test(type))step(type.endsWith('Forward'))
    }else if(type==='insertParagraph'||type==='insertLineBreak'){
      e.preventDefault();selection=null;key('\n')
    }else if(type==='insertText' && e.data && el.selectionStart!==el.selectionEnd){
      e.preventDefault();selection=null;key(e.data)
    }
  }
  function receive(type:string){
    const value=el.value,caret=el.selectionStart,body=book.active.body
    const prior=selection
    selection=null
    if(type.startsWith('delete')||type.startsWith('history')){
      select(prior?.start??Math.min(body.length,caret))
      if(prior && /Backward|Forward/.test(type)){
        el.setSelectionRange(prior.start,prior.end)
        step(type.endsWith('Forward'))
      }else controls.move(false,true,0,-1)
      return
    }
    const edit=committed(body,value,caret,type)
    if(!edit){select(prior?.start??caret);return}
    let {text}=edit
    // Restore the sheet synchronously, before the next paint. A delivered
    // phrase is a sequence of strokes, never a single visible replacement.
    select(edit.start)
    if(head<queue.length && (/dictation|composition|replacement/i.test(type) ||
      (text.length>1 && type==='insertText' && text.length>=queue.length-head))){
      const tail=queue.slice(head).map(k=>k.ch).join('')
      if(text.startsWith(tail) && (type!=='insertText' || tail.length>1))text=text.slice(tail.length)
    }
    submit(text,edit.start,edit.oldEnd)
  }
  function input(e:Event){
    const ev=e as InputEvent
    if(ev.isComposing || composing)return
    window.clearTimeout(compositionTimer)
    el.removeAttribute('data-composing')
    receive(ev.inputType||'insertText')
  }
  function begin(){
    window.clearTimeout(compositionTimer)
    finish()
    selection={start:el.selectionStart,end:el.selectionEnd}
    composing=true
    el.setAttribute('data-composing','')
  }
  function end(){
    composing=false
    // WebKit can deliver the final input directly after compositionend.
    // Use this fallback only when no such input arrives.
    window.clearTimeout(compositionTimer)
    compositionTimer=window.setTimeout(()=>{
      el.removeAttribute('data-composing')
      receive('insertFromComposition')
    },0)
  }
  function down(e:KeyboardEvent){
    if(e.isComposing || composing)return
    if(e.key==='Backspace'||e.key==='Delete'){
      e.preventDefault();step(e.key==='Delete')
    }else if(e.key==='Enter'){
      e.preventDefault();key('\n')
    }else if((e.metaKey||e.ctrlKey)&&/^[zyx]$/i.test(e.key)){
      e.preventDefault()
    }else if(/^(Arrow|Home|End|Page)/.test(e.key)||(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='a')finish()
  }
  function block(e:Event){e.preventDefault()}
  el.addEventListener('keydown',down)
  el.addEventListener('beforeinput',before)
  el.addEventListener('input',input)
  el.addEventListener('compositionstart',begin)
  el.addEventListener('compositionend',end)
  el.addEventListener('cut',block)
  el.addEventListener('dragstart',block)
  el.addEventListener('pointerdown',finish)
  window.addEventListener('beforeprint',finish)
  return {key,finish,dispose(){
    reset();window.clearTimeout(compositionTimer)
    el.removeEventListener('keydown',down)
    el.removeEventListener('beforeinput',before)
    el.removeEventListener('input',input)
    el.removeEventListener('compositionstart',begin)
    el.removeEventListener('compositionend',end)
    el.removeEventListener('cut',block)
    el.removeEventListener('dragstart',block)
    el.removeEventListener('pointerdown',finish)
    window.removeEventListener('beforeprint',finish)
  }}
}

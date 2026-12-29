import { test } from 'node:test'
import assert from 'node:assert/strict'
import { attachWriter } from '../app/writer.ts'
import { cleanText } from '../app/overstrike.ts'
import { validInk } from '../app/impression.ts'

class Field extends EventTarget{
  value=''
  selectionStart=0;selectionEnd=0
  setSelectionRange(start,end){this.selectionStart=start;this.selectionEnd=end}
  attrs=new Set()
  setAttribute(name){this.attrs.add(name)}
  removeAttribute(name){this.attrs.delete(name)}
  hasAttribute(name){return this.attrs.has(name)}
  event(type,props={}){
    const ev=Object.assign(new Event(type,{cancelable:true}),props)
    return this.dispatchEvent(ev)
  }
  input(value,inputType='insertText',isComposing=false){
    this.value=value
    this.setSelectionRange(value.length,value.length)
    this.event('input',{inputType,isComposing})
  }
}
function setup(t,body=''){
  const el=new Field()
  const taps=[],timers=new Map()
  let counter=0
  const win=Object.assign(new EventTarget(),{
    setTimeout(fn){timers.set(++counter,fn);return counter},
    clearTimeout(id){timers.delete(id)}
  })
  globalThis.window=win
  const tick=()=>{
    const [id,fn]=timers.entries().next().value
    timers.delete(id)
    fn()
  }
  const drain=()=>{while(timers.size)tick()}
  const book={active:{id:'probe',body,ink:null},change(fields){
    assert.ok(validInk(fields.ink,fields.body.length,fields.body))
    this.active={...this.active,...fields}
  }}
  el.value=body
  el.setSelectionRange(body.length,body.length)
  const writer=attachWriter(el,book,{tap:(kind,ch)=>taps.push(ch),move(){},nextRow(){},
    notify(){},strength:()=>1,pending(){}})
  t.after(()=>{writer.dispose();delete globalThis.window})
  return {el,taps,tick,drain,book,writer}
}
test('bulk dictation is rendered and played one character at a time',t=>{
  const {el,taps,tick,drain,book}=setup(t,'Es ')
  el.input('Es war einmal.','insertFromDictation')
  assert.equal(book.active.body,'Es w')
  assert.equal(el.value,'Es w')
  assert.deepEqual(taps,['w'])
  tick()
  assert.equal(el.value,'Es wa')
  drain()
  assert.equal(el.value,'Es war einmal.')
  assert.equal(taps.join(''),'war einmal.')
})
test('unconfirmed candidates stay off the ribbon and commit only once',t=>{
  const {el,taps,drain,book}=setup(t)
  el.event('compositionstart')
  el.input('Fux','insertCompositionText',true)
  el.input('Fuchs','insertCompositionText',true)
  assert.equal(book.active.body,'')
  assert.deepEqual(taps,[])
  el.event('compositionend')
  el.input('Fuchs','insertFromComposition')
  drain()
  assert.equal(el.value,'Fuchs')
  assert.equal(taps.join(''),'Fuchs')
})
test('fast real keys, queued return and remaining text finish on the current sheet',t=>{
  const {el,writer,book,drain}=setup(t)
  for(const ch of 'Die Ente')el.input(el.value+ch)
  writer.key('\n')
  el.input(el.value+'fliegt!')
  writer.finish()
  assert.equal(book.active.body,'Die Ente\nfliegt!')
  book.active={body:'',id:'second'}
  drain()
  assert.equal(book.active.body,'')
})
test('native, mobile, virtual and uncancellable deletion have no eraser',t=>{
  const {el,book,writer,drain}=setup(t,'rot')
  assert.equal(el.event('keydown',{key:'Backspace'}),false)
  assert.equal(el.selectionStart,2)
  assert.equal(el.event('beforeinput',{inputType:'deleteContentBackward'}),false)
  assert.equal(el.selectionStart,1)
  writer.key('⌫')
  assert.equal(el.selectionStart,0)
  el.input('ot','deleteContentForward')
  assert.equal(el.value,'rot')
  assert.equal(el.event('cut'),false)
  assert.equal(el.event('keydown',{key:'z',ctrlKey:true}),false)
  el.setSelectionRange(0,3)
  assert.equal(el.event('beforeinput',{inputType:'insertText',data:'-'}),false)
  drain()
  assert.equal(el.value,'rot')
  assert.equal(cleanText(book.active.body,book.active.ink),'')
})
test('a repeated dictation result that extends the pending phrase does not double it',t=>{
  const {el,taps,drain}=setup(t)
  el.input('Die kleine Fee','insertFromDictation')
  el.input('Die kleine Fee tanzt.','insertFromDictation')
  drain()
  assert.equal(el.value,'Die kleine Fee tanzt.')
  assert.equal(taps.join(''),el.value)
})

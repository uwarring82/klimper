import {test} from 'node:test'
import assert from 'node:assert/strict'
import {editRange,inputStroke} from '../app/composition.ts'

const composing=(data,isComposing=true)=>({inputType:'insertCompositionText',data,isComposing})
const letter=ch=>({kind:'letter',ch})
const erased={kind:'backspace',ch:'⌫'}

test('one strike for each new letter of a preedit word, none for repeated final input',()=>{
  let before=''
  for(const [after,ch] of [['B','B'],['Bä','ä'],['Bär','r'],['Bäre','e'],['Bären','n']]){
    assert.deepEqual(inputStroke(before,after,after.length,composing(after)),letter(ch))
    before=after
  }
  for(const type of ['insertText','insertCompositionText','insertFromComposition']){
    assert.equal(inputStroke(before,before,before.length,{inputType:type,isComposing:false,data:before}),null)
  }
  assert.deepEqual(inputStroke(before,before+' ',6,{inputType:'insertText',data:' '}),{kind:'space',ch:' '})
  assert.deepEqual(inputStroke('Bären ','Bären \n',7,{inputType:'insertLineBreak',data:null}),{kind:'return',ch:'\n'})
})

test('actual text growth is authoritative even when the IME flag or data changes',()=>{
  for(const info of [composing('alle'),composing('alle',false),composing(null),{inputType:'insertText',data:'alle'}]){
    assert.deepEqual(inputStroke('Für all hier','Für alle hier',8,info),letter('e'))
  }
  assert.deepEqual(inputStroke('h','hö',2,{inputType:'insertFromComposition',data:'ö'}),letter('ö'))
  assert.deepEqual(inputStroke('abc','axc',2,{inputType:'insertText',data:'x'}),letter('x'))
})

test('preedit corrections and programmatic bulk changes stay silent',()=>{
  for(const [before,after,info] of [
    ['Fux','Fuchs',composing('Fuchs')],['Flug','Pflug',{inputType:'insertReplacementText'}],
    ['Haus','Maus',composing('Maus')],['Haus','Maus',{inputType:'insertText',data:'Maus'}],
    ['にほん','日本',composing('日本')],['a','',composing('')],
    ['a','',{inputType:'deleteCompositionText'}],['a','',{inputType:'deleteByCut'}],
    ['','ab',{inputType:'insertText',data:null}],['','abcdef',composing('abcdef')]
  ])assert.equal(inputStroke(before,after,after.length,info),null)
  for(const inputType of ['insertFromPaste','insertFromDrop','historyUndo','historyRedo','insertFromYank'])
    assert.equal(inputStroke('a','ab',2,{inputType,data:'b'}),null)
  assert.deepEqual(inputStroke('Bär','Bä',2,composing('Bä')),erased)
  assert.deepEqual(inputStroke('Bär','Bä',2,{inputType:'deleteContentBackward'}),erased)
})

test('dead keys, emoji and decomposed accents do not cause duplicate strikes',()=>{
  assert.equal(inputStroke('','´',1,composing('´')),null)
  assert.deepEqual(inputStroke('´','é',1,composing('é')),letter('é'))
  assert.deepEqual(inputStroke('','é',1,{inputType:'insertText',data:'é'}),letter('é'))
  assert.deepEqual(inputStroke('','e\u0301',2,composing('e\u0301')),letter('é'))
  assert.equal(inputStroke('e','e\u0301',2,composing('e\u0301')),null)
  assert.deepEqual(inputStroke('','🚀',2,composing('🚀')),letter('🚀'))
  assert.deepEqual(inputStroke('','👩‍🚀',5,composing('👩‍🚀')),letter('👩‍🚀'))
  assert.equal(inputStroke('👍','👍🏻',4,composing('👍🏻')),null)
})

test('edit ranges preserve repeated glyphs, corrected suffixes and whole surrogate pairs',()=>{
  assert.deepEqual(editRange('aaa','aaaa',1),{start:0,oldEnd:0,end:1})
  assert.deepEqual(editRange('aaa','aa',1),{start:1,oldEnd:2,end:1})
  assert.deepEqual(editRange('Haus','Maus',4),{start:0,oldEnd:1,end:1})
  assert.deepEqual(editRange('x😀a','x😁a',3),{start:1,oldEnd:3,end:3})
  assert.deepEqual(editRange('Wort','Wort',2),{start:2,oldEnd:2,end:2})
})

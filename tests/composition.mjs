import {test} from 'node:test'
import assert from 'node:assert/strict'
import { editRange } from '../app/composition.ts'
import { committed, strokes, travelOnly } from '../app/typing.ts'

test('committed words are divided into individual strokes with no duplicate final input',()=>{
  let before=''
  for(const [after,ch] of [['B','B'],['Bä','ä'],['Bär','r'],['Bäre','e'],['Bären','n']]){
    assert.equal(committed(before,after,after.length,'insertCompositionText').text,ch)
    before=after
  }
  for(const type of ['insertText','insertCompositionText','insertFromComposition']){
    assert.equal(committed(before,before,before.length,type),null)
    assert.equal(committed('Für all hier','Für alle hier',8,type).text,'e')
  }
})

test('dictation, replacements and pasted input give only the changed text',()=>{
  for(const type of ['insertFromDictation','insertReplacementText','insertText','insertFromPaste','']){
    assert.deepEqual(committed('Das ','Das große Haus',14,type),{start:4,oldEnd:4,text:'große Haus'})
    assert.deepEqual(committed('Haus','Maus',4,type),{start:0,oldEnd:1,text:'M'})
  }
})

test('delete, cut and history edits cannot change the manuscript',()=>{
  for(const type of ['deleteByCut','deleteContentBackward','deleteContentForward','historyUndo','historyRedo'])
    assert.equal(committed('Bär','Ba',1,type),null)
  assert.equal(committed('Hallo','Hal',3,'insertText'),null)
})

test('graphemes take one cell and a single minus can strike a selection',()=>{
  assert.deepEqual(strokes('e\u0301 🦊👩🏽‍🚀\r\n'),['é',' ','🦊','👩🏽‍🚀','\n'])
  assert.deepEqual(strokes('-','Fuchs 🦊\nA'),[...('----- -\n-')])
  assert.equal(travelOnly('a👩🏽‍🚀',8,8,false),1)
  assert.equal(travelOnly('a👩🏽‍🚀',1,1,true),8)
  assert.equal(travelOnly('abc',0,3,false),0)
  assert.equal(travelOnly('abc',1,3,true),3)
})

test('edit ranges preserve repeated glyphs, corrected suffixes and whole surrogate pairs',()=>{
  assert.deepEqual(editRange('aaa','aaaa',1),{start:0,oldEnd:0,end:1})
  assert.deepEqual(editRange('aaa','aa',1),{start:1,oldEnd:2,end:1})
  assert.deepEqual(editRange('Haus','Maus',4),{start:0,oldEnd:1,end:1})
  assert.deepEqual(editRange('x😀a','x😁a',3),{start:1,oldEnd:3,end:3})
  assert.deepEqual(editRange('Wort','Wort',2),{start:2,oldEnd:2,end:2})
})

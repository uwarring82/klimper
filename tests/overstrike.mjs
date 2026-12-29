import {test} from 'node:test'
import assert from 'node:assert/strict'
import {appendRun,cleanText,imprint,overstrikes,nextCell,prevCell} from '../app/overstrike.ts'
import {amendInk,maxInkLength,unpackInk,validInk} from '../app/impression.ts'

function type(body,pos,sequence,ink=null){
  let page={body,pos,ink}
  for(const key of sequence){
    page=imprint(page.body,page.ink,page.pos,key,.75)
    assert.ok(validInk(page.ink,page.body.length,page.body))
  }
  return page
}
const read=page=>cleanText(page.body,page.ink)

test('crossing out a word leaves the paper and earlier impressions intact on all legacy sheets',()=>{
  const text='Der Fuchs läuft.'
  for(const ink of [null,'4'.repeat(text.length),amendInk('',null,text,text.length)]){
    const original=unpackInk(ink,text.length)
    const page=type(text,4,'-----',ink)
    assert.equal(page.body,text)
    assert.equal(page.pos,9)
    assert.equal(page.stamp,8)
    assert.deepEqual(unpackInk(page.ink,text.length),original)
    assert.deepEqual([...overstrikes(page.ink,text.length)],[[4,'-'],[5,'-'],[6,'-'],[7,'-'],[8,'-']])
    assert.equal(read(page),'Der läuft.')
    assert.equal(read(JSON.parse(JSON.stringify(page))),'Der läuft.')
  }
})

test('space moves without erasing, repeated hits stay at the same cell and text uses the last correction',()=>{
  const erased=type('Bau',0,'-')
  const twice=type(erased.body,0,'- ',erased.ink)
  assert.equal(twice.stamp,-1)
  assert.equal(twice.pos,2)
  assert.equal(read(twice),'au')
  const fixed=type(twice.body,0,'T',twice.ink)
  assert.equal(fixed.body,'Bau')
  assert.equal(read(fixed),'Tau')
  assert.equal(overstrikes(fixed.ink,3).get(0),'--T')
  const filled=type('a b',1,'-')
  assert.equal(filled.body,'a-b')
  assert.equal(read(filled),'a-b')
})

test('clean copies preserve indentation, line breaks, literal dashes and punctuation',()=>{
  assert.equal(read(type('  Eine böse Fee\n\n  Ein-Wort-Satz.',7,'––––')),'  Eine Fee\n\n  Ein-Wort-Satz.')
  assert.equal(read(type('Das Wort!\nGut.',4,'----')),'Das!\nGut.')
  assert.equal(read(type('Ein Satz\nDanach',4,'----')),'Ein\nDanach')
  assert.equal(read(type('Ein Satz',0,'---')),'Satz')
  assert.equal(read(type('Zehn',1,'-')),'Zhn')
  assert.equal(cleanText('a  b   c\n- d',null),'a  b   c\n- d')
})

test('the return lever advances to the next existing row or feeds a fresh line',()=>{
  const line=type('alt\nNeu',1,'\n')
  assert.deepEqual(line,{body:'alt\nNeu',pos:4,ink:null,stamp:-1})
  assert.equal(type(line.body,line.pos,'\n').body,'alt\nNeu\n')
  const first=type('alt\nNeu',3,'!\n')
  assert.equal(first.body,'alt!\nNeu')
  assert.equal(first.pos,5)
  assert.equal(type('',0,'\n\nW').body,'\n\nW')
})

test('moving and overtyping respect UTF-16 offsets of graphemes, even inside a cluster',()=>{
  const graphemes=['A','ö','a\u0308','🦊','👩🏽‍🚀','🇩🇪','Z']
  const body=graphemes.join('')
  let pos=0
  for(const glyph of graphemes){
    const next=nextCell(body,pos)
    assert.equal(next,pos+glyph.length)
    assert.equal(prevCell(body,next),pos)
    pos=next
  }
  assert.equal(nextCell(body,pos),body.length)
  assert.equal(prevCell(body,0),0)
  const hit=type(body,body.indexOf('👩')+1,['ä','–'])
  assert.equal(hit.body,body)
  assert.equal(hit.pos,body.length-1)
  assert.equal(read(hit),'Aöa\u0308🦊äZ')
  const stack=type('a',0,['👩🏽‍🚀'])
  assert.equal(read(stack),'👩🏽‍🚀')
})

test('inserting before a newline and filling a space rebase subsequent marks',()=>{
  const crossed=type('a\nb c',4,'-')
  const filled=type(crossed.body,3,['🚀'],crossed.ink)
  const page=type(filled.body,1,'!',filled.ink)
  assert.equal(page.body,'a!\nb🚀c')
  assert.deepEqual([...overstrikes(page.ink,page.body.length)],[[6,'-']])
  assert.equal(read(page),'a!\nb🚀')
})

test('the final bulk append preserves earlier marks and grades',()=>{
  const first=type('Alte Idee',0,'----')
  const last=appendRun(first.body,first.ink,'\nNoch eine Idee. 🦊',.5)
  assert.equal(read(last),'Idee\nNoch eine Idee. 🦊')
  assert.ok(validInk(last.ink,last.body.length,last.body))
  assert.equal(unpackInk(last.ink,last.body.length).variants.slice(0,first.body.length),
    unpackInk(first.ink,first.body.length).variants)
})

test('invalid tracks and overfull pages fail without throwing away older imprints',()=>{
  for(const tail of [':',':[]',':[null]',':[[0,"-"],[0,"X"]]',':[[3,"-"]]',':[[-1,"x"]]',
    ':[[0.5,"-"]]',':[[0,88]]',':[[0,""]]',':[[1," "]]',':[[0,"\\n"]]',':[[0,"\\ud800"]]',
    ':[[0,"-",0]]',':[["0","-"]]',':[[0,"x"]']){
    assert.equal(validInk('555:abc'+tail,3),false,tail)
  }
  assert.equal(validInk('555:abc:[[1,"-"]]',3,'A\nB'),false)
  assert.equal(validInk('555:abc:[[1,"-"]]',3,'🦊B'),false)
  assert.equal(validInk('555:abc:[[0,"-"]]',3,'🦊B'),true)
  const full='x'.repeat(250000)
  assert.throws(()=>imprint(full,null,full.length,'?',.5),RangeError)
  assert.throws(()=>appendRun(full,null,'?',.5),RangeError)
  const crossed=type(full,0,'-')
  assert.ok(crossed.ink.length<=maxInkLength)
  assert.equal(read(crossed).length,full.length-1)
  const ink='5:a:[[0,"'+'-'.repeat(maxInkLength-500001-':[[0,""]]'.length)+'"]]'
  assert.ok(validInk(ink,1))
  assert.throws(()=>imprint('X',ink,0,'-',.5),RangeError)
})

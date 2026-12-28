import {test} from 'node:test'
import assert from 'node:assert/strict'
import {amendInk,impression,impact,pressureSample} from '../app/impression.ts'

test('no hardware estimate for the pointer default or untrusted pressure values',()=>{
  for(const p of [0,.5,-1,1.1,NaN])assert.equal(pressureSample('touch',p),undefined)
  assert.equal(pressureSample('mouse',.75),undefined)
  assert.equal(pressureSample('pen',.91),.91)
  assert.equal(pressureSample('touch',.18),.18)
  assert.equal(impact(1,.7),.7)
  assert.equal(impact(0,.01),0)
  assert.equal(impact(2,.83),1)
  assert.ok(impact(2,undefined,0)>impact(0,undefined,1))
})
test('weights follow the correct letters across edits, paste, umlauts and surrogate pairs',()=>{
  assert.equal(amendInk('aaa','123','aaaa',1,1),'9123')
  assert.equal(amendInk('aaa','123','aa',1),'13')
  assert.equal(amendInk('abc','123','aü🚀c',4,0),'10003')
  assert.equal(amendInk('abc',null,'axx\nbc',4),'555555')
  assert.equal(amendInk('abc','123','',0),'')
  assert.equal(amendInk('abc','123','ac',1),'13')
  assert.equal(amendInk('abc','bad-length','abc2',4,1),'5559')
})
test('ink is stable on redraw, varied for equal letters, darker and wider at higher impact',()=>{
  for(let i=0;i<100;i++){
    const a=impression(65,i,'1'),b=impression(65,i,'8')
    assert.deepEqual(a,impression(65,i,'1'))
    assert.notEqual(a.y,impression(65,i+1,'1').y)
    assert.ok(Math.abs(a.y)<.055 && Math.abs(a.x)<.03)
    assert.ok(b.opacity>a.opacity && b.bleed>a.bleed && b.opacity<=1 && a.opacity>.55)
  }
})

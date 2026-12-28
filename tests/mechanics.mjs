import { test } from 'node:test'
import assert from 'node:assert/strict'
import { travel,Margin,warningColumn } from '../app/mechanics.ts'
const point=(x,row=0)=>({row,x:x*12,width:600,pitch:12})
test('one typewriter pitch per step, centered hammer and full carriage return',()=>{
  assert.equal(travel(0,600,700),300)
  assert.equal(travel(12,600,700),288)
  assert.equal(travel(300,600,700),0)
  assert.equal(travel(600,600,700),-300)
  assert.equal(travel(0,600,700)-travel(600,600,700),600)
})
test('travel keeps the paper on a small display',()=>{
  assert.equal(travel(0,230,62),31)
  assert.equal(travel(238,230,62),-31)
  assert.equal(travel(0,230,-3),0)
})
test('one warning on entry into the right margin, no retrigger on same-line corrections',()=>{
  const m=new Margin()
  for(let i=0;i<45;i++)assert.equal(m.update(point(i),true).bell,false)
  assert.equal(m.update(point(45),true).bell,true)
  for(const x of [46,47,44,45,46])assert.equal(m.update(point(x),true).bell,false)
  const ret=m.update(point(0,1),true)
  assert.equal(ret.bell,false)
  assert.equal(ret.advance,true)
  assert.equal(m.update(point(45,1),true).bell,true)
})
test('soft wraps advance, pasting and navigating are silent',()=>{
  const m=new Margin()
  assert.equal(m.update(point(47),false).bell,false)
  assert.equal(m.update(point(48),true).bell,false)
  assert.equal(m.update(point(4,1),true).advance,true)
  assert.equal(m.update(point(15,9),false).advance,false)
  assert.equal(m.update(point(46,8),false).bell,false)
  assert.equal(warningColumn(50),45)
  assert.equal(warningColumn(20),17)
})
test('fractional font metrics still warn five characters before the right margin',()=>{
  const margin=new Margin()
  const at=x=>({row:0,width:550,pitch:12.922,x:x*12.901})
  assert.equal(margin.update(at(36),true).bell,false)
  assert.equal(margin.update(at(37),true).bell,true)
  assert.equal(margin.update(at(38),true).bell,false)
})

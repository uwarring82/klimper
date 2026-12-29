import { test } from 'node:test'
import assert from 'node:assert/strict'
import { travel,feed,Margin,warningColumn } from '../app/mechanics.ts'
const point=(x,row=0)=>({row,x:x*12,width:600,pitch:12})
test('one typewriter pitch per step, centered hammer and full carriage return',()=>{
  assert.equal(travel(0,600),300)
  assert.equal(travel(12,600),288)
  assert.equal(travel(300,600),0)
  assert.equal(travel(600,600),-300)
  assert.equal(travel(0,600)-travel(600,600),600)
})
test('every printable cell meets the guide, even on a narrow phone',()=>{
  for(const [desk,width,pitch] of [[320,216,9.6],[390,312,9.59375],[1536,607.5,12.48]]){
    const count=Math.floor(width/pitch)
    for(let i=0;i<count;i++){
      const centre=(i+.5)*pitch
      const x=(desk-width)/2+travel(centre,width)+centre
      assert.ok(Math.abs(x-desk/2)<1e-8)
    }
    const distance=travel(pitch/2,width)-travel((count-.5)*pitch,width)
    assert.ok(Math.abs(distance-(count-1)*pitch)<1e-8)
  }
})
test('an earlier row meets the same print line as the end of a long story',()=>{
  for(const centre of [12,36,4167.125,120.75,12]){
    const target=213.375
    const {padding,scroll}=feed(centre,target)
    assert.equal(centre+padding-scroll,target)
    assert.equal(padding*scroll,0)
  }
})
test('one warning on entry into the right margin, no retrigger on same-line corrections',()=>{
  const m=new Margin()
  for(let i=0;i<43;i++)assert.equal(m.update(point(i),true).bell,false)
  assert.equal(m.update(point(43),true).bell,true)
  for(const x of [44,45,42,43,44])assert.equal(m.update(point(x),true).bell,false)
  const ret=m.update(point(0,1),true)
  assert.equal(ret.bell,false)
  assert.equal(ret.advance,true)
  assert.equal(m.update(point(43,1),true).bell,true)
})
test('soft wraps advance, pasting and navigating are silent',()=>{
  const m=new Margin()
  assert.equal(m.update(point(47),false).bell,false)
  assert.equal(m.update(point(48),true).bell,false)
  assert.equal(m.update(point(4,1),true).advance,true)
  assert.equal(m.update(point(15,9),false).advance,false)
  assert.equal(m.update(point(46,8),false).bell,false)
  assert.equal(warningColumn(66),59)
  assert.equal(warningColumn(50),43)
  assert.equal(warningColumn(20),13)
})
test('fractional font metrics still warn seven characters before the right margin',()=>{
  const margin=new Margin()
  const at=x=>({row:0,width:550,pitch:12.922,x:x*12.901})
  assert.equal(margin.update(at(34),true).bell,false)
  assert.equal(margin.update(at(35),true).bell,true)
  assert.equal(margin.update(at(36),true).bell,false)
})

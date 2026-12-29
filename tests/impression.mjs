import {test} from 'node:test'
import assert from 'node:assert/strict'
import {amendInk,impression,impact,unpackInk,validInk} from '../app/impression.ts'
import {PressureWindow,pressureSample} from '../app/pressure.ts'
import {faces,keyFor} from '../app/keymap.ts'

test('pressure needs variation across strokes of one pointer type, including fallback after sensor loss',()=>{
  for(const p of [0,-1,1.1,NaN])assert.equal(pressureSample('touch',p),undefined)
  assert.equal(pressureSample('mouse',.75),undefined)
  for(const value of [.005,.5,1,.75]){
    const sensor=new PressureWindow()
    for(let i=0;i<32;i++)assert.equal(sensor.observe('touch',value),undefined)
  }
  const sensor=new PressureWindow()
  for(const p of [.004,.005,.006,.003,.8,.006])assert.equal(sensor.observe('touch',p),undefined)
  for(const p of [.15,.3,.75])assert.equal(sensor.observe('pen',p),undefined)
  assert.equal(sensor.observe('pen',.5),.5)
  assert.equal(sensor.observe('touch',.005),undefined)
  assert.equal(sensor.observe('pen',.95),.95)
  for(let i=0;i<8;i++)sensor.observe('pen',1)
  assert.equal(sensor.observe('pen',1),undefined)
  assert.equal(impact(1,.7),.7)
  assert.equal(impact(0,.01),0)
  assert.equal(impact(2,.83),1)
  assert.ok(impact(2,undefined,0)>impact(0,undefined,1))
})
test('weights follow the correct letters across edits, paste, umlauts and surrogate pairs',()=>{
  const grades=(before,ink,after,caret,power)=>unpackInk(amendInk(before,ink,after,caret,power),after.length).grades
  assert.equal(grades('aaa','123','aaaa',1,1),'9123')
  assert.equal(grades('aaa','123','aa',1),'13')
  assert.equal(grades('abc','123','aü🚀c',4,0),'10003')
  assert.equal(grades('abc',null,'axx\nbc',4),'555555')
  assert.equal(grades('abc','123','',0),'')
  assert.equal(grades('abc','123','ac',1),'13')
  assert.equal(grades('abc','bad-length','abc2',4,1),'5559')
})
function rendered(text,ink){
  const {grades,variants}=unpackInk(ink,text.length)
  return text.split('').map((ch,i)=>impression(ch.charCodeAt(0),variants[i],grades[i]))
}
test('inserting X before Der Fuchs leaves all impressions unchanged, including legacy sheets',()=>{
  const a='Der Fuchs tippt leise im Mondlicht.'
  for(const ink of [null,'4'.repeat(a.length),amendInk('',null,a,a.length)]){
    const original=rendered(a,ink)
    const b='X'+a, next=amendInk(a,ink,b,1,.7)
    assert.deepEqual(rendered(b,next).slice(1),original)
    const restore=amendInk(b,next,a,0)
    assert.deepEqual(rendered(a,restore),original)
    const c=a.slice(0,4)+'ü🦊'+a.slice(4)
    const mixed=amendInk(a,ink,c,7)
    assert.deepEqual(rendered(c,mixed).slice(7),original.slice(4))
  }
})
test('legacy grades, new ink track and validation at the full sheet limit',()=>{
  for(const ink of [null,undefined,'850','850:e_D','850:A-z'])assert.ok(validInk(ink,3))
  for(const ink of ['550:AB','850:abcde','530:aaa:','9999','111:aæz','29a:aaa','000:x«y'])assert.equal(validInk(ink,3),false)
  const limit='x'.repeat(250000)
  const ink=amendInk('',null,limit,limit.length)
  assert.equal(ink.length,500001)
  assert.ok(validInk(ink,limit.length))
})
test('all 47 physical levers map both shifted faces to the correct key cap',()=>{
  let count=0
  for(const [lower,upper] of faces){
    assert.equal(lower.length,upper.length)
    for(let i=0;i<lower.length;i++){
      count++
      assert.equal(keyFor(lower[i]),lower[i])
      assert.equal(keyFor(upper[i]),lower[i])
    }
  }
  assert.equal(count,47)
  assert.equal(keyFor('🦊'),undefined)
  assert.equal(keyFor('é'),'e')
})
test('variance of fixed alignment exceeds per-strike variance on both axes',()=>{
  const variants=unpackInk(null,64).variants.split('')
  const keys=faces.flatMap(([lower])=>[...lower])
  const mean=v=>v.reduce((sum,n)=>sum+n,0)/v.length
  const variance=v=>{const m=mean(v);return mean(v.map(n=>(n-m)**2))}
  for(const axis of ['x','y']){
    const series=keys.map(ch=>variants.map(v=>impression(ch.charCodeAt(0),v,'5')[axis]))
    assert.ok(variance(series.map(mean))>mean(series.map(variance)))
  }
  for(const [lower,upper] of faces){
    for(let i=0;i<lower.length;i++){
      const avgX=ch=>mean(variants.map(v=>impression(ch.charCodeAt(0),v,'5').x))
      assert.ok(Math.abs(avgX(lower[i])-avgX(upper[i]))<.004)
    }
  }
})
test('ink is stable on redraw, varied for equal letters, darker and wider at higher impact',()=>{
  for(const v of unpackInk(null,64).variants){
    const a=impression(65,v,'1'),b=impression(65,v,'8')
    assert.deepEqual(a,impression(65,v,'1'))
    assert.ok(Math.abs(a.y)<.055 && Math.abs(a.x)<.03)
    assert.ok(b.opacity>a.opacity && b.bleed>a.bleed && b.opacity<=1 && a.opacity>.55)
  }
})

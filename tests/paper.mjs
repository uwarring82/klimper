import { test } from 'node:test'
import assert from 'node:assert/strict'
import { A4, sheetAt } from '../app/paper.ts'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} vs ${b}`)

test('Hermes metric spacing fits 66 cells in 165 mm with 1½ DIN line spacing',()=>{
  assert.deepEqual(A4,{width:210,height:297,side:22.5,top:22,pitch:2.50,leading:6.36,columns:66,rows:39})
  near(66*A4.pitch,165)
  near(A4.leading/1.5,4.24)
  const right=A4.width-A4.side-A4.columns*A4.pitch
  const bottom=A4.height-sheetAt(A4.rows-1).front-A4.leading/2
  near(right,22.5)
  near(bottom,26.96)
  assert.ok(right>=A4.side && right-A4.pitch<A4.side)
  assert.ok(bottom>=A4.top && bottom-A4.leading<A4.top)
})

test('forward and reverse paper travel conserve the same sheet around the platen',()=>{
  const first=sheetAt(0)
  near(first.front,25.18)
  const arc=Math.PI*15.75
  near(first.back,A4.height-first.front-arc)
  for(let i=A4.rows-1;i>0;i--){
    const a=sheetAt(i),b=sheetAt(i-1)
    near(a.front+a.back+Math.min(arc,A4.height-a.front),A4.height)
    near(a.front-b.front,A4.leading)
    if(a.back>0)near(b.back-a.back,A4.leading)
    else assert.ok(b.back<A4.leading)
    assert.ok(a.back>=0)
  }
  near(sheetAt(38).front,266.86)
  near(sheetAt(38).back,0)
  assert.ok(sheetAt(34).back>0)
  near(sheetAt(35).back,0)
  assert.deepEqual(sheetAt(-1),first)
})

test('the 40th row begins sheet two and the preceding row still belongs to sheet one',()=>{
  assert.deepEqual(sheetAt(39),{...sheetAt(0),page:2})
  assert.equal(sheetAt(38).page,1)
  assert.equal(sheetAt(38).line,38)
  assert.deepEqual(sheetAt(78),{...sheetAt(0),page:3})
})

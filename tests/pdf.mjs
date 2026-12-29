import { test } from 'node:test'
import assert from 'node:assert/strict'
import { paperPdf, tileWidth, tileHeight } from '../app/pdf.ts'
import { imprint, overstrikes } from '../app/overstrike.ts'
import { A4 } from '../app/paper.ts'
import { impression } from '../app/impression.ts'

const white=()=>new Uint8Array(tileWidth*tileHeight).fill(255)
const pt=mm=>mm*72/25.4
const near=(a,b)=>assert.ok(Math.abs(a-b)<.002,`${a} vs ${b}`)
async function print(body,ink=null,raster=white){
  const blob=paperPdf(body,ink,overstrikes(ink,body.length),raster)
  assert.equal(blob.type,'application/pdf')
  const pdf=Buffer.from(await blob.arrayBuffer()).toString('latin1')
  const marks=Array.from(pdf.matchAll(/q \/A(\d+) gs ([\d.]+) 0 0 ([\d.]+) ([\d.]+) ([\d.]+) cm \/G(\d+) Do Q/g),
    ([,tone,width,height,x,y,id])=>({tone:Number(tone),center:Number(x)+Number(width)/2,
      y:Number(y)+Number(height)/2,id,width:Number(width),height:Number(height)}))
  return {pdf,marks}
}
test('A4 PDF cross references and binary image stream lengths agree byte for byte',async()=>{
  const {pdf}=await print('Gute Nacht.')
  assert.ok(pdf.startsWith('%PDF-1.4\n'))
  assert.match(pdf,/\/MediaBox \[0 0 595\.276 841\.89\]/)
  const start=Number(pdf.match(/startxref\n(\d+)\n%%EOF\n$/)[1])
  const [xref,size,free,...lines]=pdf.slice(start).split('\n')
  assert.equal(xref,'xref')
  assert.equal(free,'0000000000 65535 f\r')
  const count=Number(size.slice(2))
  for(let id=1;id<count;id++){
    const offset=Number(lines[id-1].slice(0,10))
    assert.ok(pdf.startsWith(id+' 0 obj\n',offset))
    const dict=pdf.slice(offset,pdf.indexOf('\nendobj',offset)).split('\nstream\n')[0]
    assert.equal(dict.match(/<</g).length,dict.match(/>>/g).length)
    const length=dict.match(/\/Length (\d+)/)
    if(length)assert.ok(pdf.startsWith('\nendstream\nendobj',offset+dict.length+8+Number(length[1])))
  }
  assert.equal(lines[count-1],'trailer')
})

test('12 pt tiles remain centred in the first and last cells of the metric grid',async()=>{
  const text='M'.repeat(66*39)
  const {marks}=await print(text,'5'.repeat(text.length)+':'+'A'.repeat(text.length))
  const d=impression('M'.codePointAt(0),'A','5')
  for(const [index,x,y] of [[0,23.75,25.18],[marks.length-1,186.25,266.86]]){
    const mark=marks[index]
    near(mark.width,12*120/100)
    near(mark.height,12*150/100)
    near(mark.center-12*d.x,pt(x))
    near(mark.y+12*d.y,pt(297-y))
  }
})

test('fixed pitch, tabs, explicit returns and page breaks preserve intact cells',async()=>{
  const text='ä\tö\r\nÜ\n'+'a'.repeat(67)
  const {marks}=await print(text,'5'.repeat(text.length)+':'+'A'.repeat(text.length))
  assert.equal(marks.length,70)
  near(marks[4].center-marks[3].center,pt(A4.pitch))
  near(marks[69].center,marks[3].center)
  near(marks[69].y,marks[3].y-pt(A4.leading))
  near(marks[68].center-marks[3].center,65*pt(A4.pitch))
  assert.ok(Math.abs(marks[1].center-marks[0].center-4*pt(A4.pitch))<.7)
  assert.ok(Math.abs(marks[2].y-marks[0].y+pt(A4.leading))<1.3)
  assert.match((await print('X\n'.repeat(39))).pdf,/\/Count 1 /)
  assert.match((await print('X\n'.repeat(39)+'Y')).pdf,/\/Count 2 /)
})

test('a hard return immediately after column 66 consumes no extra line or sheet',async()=>{
  const full='M'.repeat(A4.columns)
  const sample=body=>print(body,'5'.repeat(body.length)+':'+'A'.repeat(body.length))
  for(const newline of ['','\n','\r\n']){
    const {marks}=await sample(full+newline+'M')
    assert.equal(marks[66].center,marks[0].center)
    near(marks[0].y-marks[66].y,pt(A4.leading))
    const sheet=(full+newline).repeat(A4.rows)
    assert.match((await sample(sheet)).pdf,/\/Count 1 /)
    const two=await sample(sheet+'M')
    assert.match(two.pdf,/\/Count 2 /)
    assert.deepEqual(two.marks.at(-1),two.marks[0])
  }
})

test('overstrikes retain the original glyph, position and weight without advancing a cell',async()=>{
  const samples=[]
  const {body,ink}=imprint('a🚀aa','05509',1,'-',.5)
  const {marks}=await print(body,ink,(glyph,bleed)=>{samples.push([glyph,bleed]);return white()})
  assert.deepEqual(samples.map(([letter])=>letter),['a','🚀','-','a'])
  assert.ok(samples.at(-1)[1]>samples[0][1])
  assert.equal(marks.length,5)
  assert.equal(marks[0].id,marks[3].id)
  assert.ok(Math.abs(marks[2].center-marks[1].center)<.7)
  assert.ok(Math.abs(marks[3].center-marks[0].center-2*pt(A4.pitch))<.7)
  assert.ok(marks[2].tone>=95 && marks[2].width>marks[1].width)
})

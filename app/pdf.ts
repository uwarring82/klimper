import { impression, unpackInk } from './impression.ts'
import { A4, sheetAt } from './paper.ts'

const points=(mm:number)=>mm*72/25.4
const width=+points(A4.width).toFixed(3),height=+points(A4.height).toFixed(3)
const left=points(A4.side),pitch=points(A4.pitch)
// Each reusable character tile includes room for diacritics and bold strikes.
export const em=100, tileWidth=120, tileHeight=150 // 12 pt at 600 dpi
const typeSize=12, tilePoints=typeSize*tileHeight/em
type Raster=(glyph:string,bleed:number)=>Uint8Array

// PDF RunLengthDecode. A type face consists mostly of uniform white runs.
function pack(pixels:Uint8Array){
  const out:number[]=[]
  const run=(i:number)=>pixels[i]===pixels[i+1] && pixels[i]===pixels[i+2]
  for(let i=0;i<pixels.length;){
    const start=i, limit=Math.min(start+128,pixels.length)
    if(run(i)){
      while(i<limit && pixels[i]===pixels[start])i++
      out.push(257-(i-start),pixels[start])
    }else{
      do{i++}while(i<limit && !run(i))
      out.push(i-start-1)
      for(let j=start;j<i;j++)out.push(pixels[j])
    }
  }
  out.push(128)
  return Uint8Array.from(out)
}

// All PDF syntax is ASCII. User input reaches the rasterizer only.
function stream(dict:string,data:string|Uint8Array<ArrayBuffer>){
  return new Blob(['<< '+dict+' /Length '+data.length+' >>\nstream\n',data,'\nendstream'])
}
function documentBlob(objects:BlobPart[]){
  const header=new Blob(['%PDF-1.4\n%',new Uint8Array([226,227,207,211,10])])
  const chunks:BlobPart[]=[header]
  let offset=header.size, xref='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f\r\n'
  objects.forEach((value,i)=>{
    const object=new Blob([(i+1)+' 0 obj\n',value,'\nendobj\n'])
    chunks.push(object)
    xref+=String(offset).padStart(10,'0')+' 00000 n\r\n'
    offset+=object.size
  })
  chunks.push(xref+'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+offset+'\n%%EOF\n')
  return new Blob(chunks,{type:'application/pdf'})
}

// Light, fine-grained stock. All pages share a single small tile.
function stock(){
  const grain=new Uint8Array(128*128*3)
  let seed=97
  for(let i=0;i<grain.length;i+=3){
    seed=Math.imul(seed,1664525)+1013904223
    const n=seed>>>29
    grain[i]=Math.min(255,259-n)
    grain[i+1]=255-n
    grain[i+2]=248-n
  }
  return stream('/Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /Width 128 /Height 128 /BitsPerComponent 8',grain)
}
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('de',{granularity:'grapheme'}):null
function* characters(text:string){
  if(segmenter){
    for(const entry of segmenter.segment(text))yield entry.segment
  }else yield* text
}

// Use the same ink as the desk, independent of screen zoom. Only a glyph-sized
// canvas is needed on mobile, even for long stories or very high print quality.
export function paperPdf(body:string,ink:string|null|undefined,over:Map<number,string>,raster:Raster){
  const objects:BlobPart[]=[
    '<< /Type /Catalog /Pages 2 0 R >>','','',stock(),
    stream('/Type /Pattern /PatternType 1 /PaintType 1 /TilingType 1 /BBox [0 0 64 64] /XStep 64 /YStep 64 /Resources << /XObject << /Tile 4 0 R >> >>','64 0 0 64 0 0 cm /Tile Do')
  ]
  const pages:string[]=[],tiles=new Map<string,number>(),tones=new Set<number>()
  const {grades,variants}=unpackInk(ink,body.length)
  let content='',column=0,row=0,i=0
  function page(){
    const paper='q /Pattern cs /Paper scn 0 0 '+width+' '+height+' re f Q\n'
    const id=objects.push(stream('',paper+content))
    pages.push(objects.push('<< /Type /Page /Parent 2 0 R /Contents '+id+' 0 R >>')+' 0 R')
    content=''
  }
  function stamp(glyph:string,overlay=false){
    if(/^\s+$/u.test(glyph))return
    const sheet=sheetAt(row)
    while(pages.length+1<sheet.page)page()
    const d=impression(glyph.codePointAt(0)!,variants[i],grades[i])
    const dash=overlay && (glyph==='-' || glyph==='–')
    const bleed=dash ? .026 : d.bleed
    const key=bleed+'|'+glyph
    let id=tiles.get(key)
    if(!id){
      const pixels=pack(raster(glyph,bleed))
      id=objects.push(stream('/Type /XObject /Subtype /Image /ColorSpace /DeviceGray /Width '+tileWidth+' /Height '+tileHeight+' /BitsPerComponent 8 /Interpolate true /Filter /RunLengthDecode',pixels))
      tiles.set(key,id)
    }
    const tone=Math.round(Math.max(dash ? .95 : 0,d.opacity)*100)
    tones.add(tone)
    // Centre each unscaled 12 pt tile on its metric cell. Paper movement
    // determines the centres independently of the size of the typeface.
    const w=typeSize*tileWidth/em*(dash?1.17:1)
    const x=left+(column+.5)*pitch+typeSize*d.x-w/2
    const y=height-points(sheet.front)-typeSize*d.y-tilePoints/2
    content+='q /A'+tone+' gs '+w.toFixed(3)+' 0 0 '+tilePoints+' '+x.toFixed(3)+' '+y.toFixed(3)+' cm /G'+id+' Do Q\n'
  }
  for(const glyph of characters(body)){
    if(glyph==='\n' || glyph==='\r\n' || glyph==='\r'){
      if(glyph!=='\r' || body[i+1]!=='\n')row++
      column=0
    }else{
      // Defer a soft return until the next cell. An explicit newline
      // immediately after a full row already advances the paper once.
      if(column>=A4.columns){row++;column=0}
      stamp(glyph)
      const extra=over.get(i)
      if(extra)for(const strike of characters(extra))stamp(strike,true)
      column+=glyph==='\t'?4-column%4:1
    }
    i+=glyph.length
  }
  page()
  const images=Array.from(tiles.values(),id=>'/G'+id+' '+id+' 0 R').join(' ')
  const alpha=Array.from(tones,n=>'/A'+n+' << /ca '+n/100+' /BM /Multiply >>').join(' ')
  objects[1]='<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.join(' ')+'] /MediaBox [0 0 '+width+' '+height+'] /Resources 3 0 R >>'
  objects[2]='<< /Pattern << /Paper 5 0 R >> /XObject << '+images+' >> /ExtGState << '+alpha+' >> >>'
  return documentBlob(objects)
}

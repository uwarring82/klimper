import { em, paperPdf, tileHeight, tileWidth } from './pdf.ts'
import { overstrikes } from './overstrike.ts'

export function downloadFile(title:string,extension:'txt'|'pdf',file:Blob){
  const link=document.createElement('a')
  link.download=(title.replace(/[<>:"/\\|?*\x00-\x1f]/g,'-').trim()||'Mein Text')+'.'+extension
  const url=URL.createObjectURL(file)
  link.href=url
  document.body.appendChild(link)
  try{link.click()}
  finally{
    link.remove()
    setTimeout(()=>URL.revokeObjectURL(url),60000)
  }
}

export async function createPdf(body:string,ink?:string|null):Promise<Blob>{
  const font=em+'px Courier, "Courier New", monospace'
  // Load both local Courier Prime ranges before the canvas measures any type.
  await document.fonts.load(font,'MÄßŁč')
  const canvas=document.createElement('canvas')
  canvas.width=tileWidth
  canvas.height=tileHeight
  const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
  if(!ctx)throw new Error('Druckfläche nicht verfügbar')
  ctx.font=font
  ctx.textAlign='center'
  ctx.textBaseline='alphabetic'
  ctx.lineJoin='round'
  return paperPdf(body,ink,overstrikes(ink,body.length),(glyph,bleed)=>{
    ctx.fillStyle='white'
    ctx.fillRect(0,0,tileWidth,tileHeight)
    ctx.fillStyle=ctx.strokeStyle='#1f1f1f'
    ctx.lineWidth=bleed*em
    const x=tileWidth/2,y=tileHeight/2+.3*em
    ctx.fillText(glyph,x,y,em)
    ctx.strokeText(glyph,x,y,em)
    const pixels=ctx.getImageData(0,0,tileWidth,tileHeight).data
    const gray=new Uint8Array(tileWidth*tileHeight)
    for(let i=0;i<gray.length;i++)gray[i]=pixels[4*i+1]
    return gray
  })
}

export async function savePages(title:string,body:string,ink?:string|null):Promise<void>{
  downloadFile(title,'pdf',await createPdf(body,ink))
}

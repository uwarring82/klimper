import { cleanText } from './overstrike.ts'
// The public edition keeps each open desk entirely in memory.
import type { Sheet, Shelf as PersistentShelf } from './shelf'

const blank = (): Sheet => ({id:crypto.randomUUID(),rev:0,body:'',title:'',archived:false,updated:Date.now()})
export const nameOf = (s:Sheet) => s.title || cleanText(s.body,s.ink).trim().split('\n')[0].trim().slice(0,68) || 'Ohne Titel'
export function readPref(_name:string){return null}
export function pref(_name:string,_value:string){}

export class Shelf {
  docs=new Map<string,Sheet>()
  active=blank()
  readonly cloud=false
  readonly connected=false
  readonly state='local'
  readonly problems:Sheet[]=[]
  message=''
  update:()=>void

  constructor(_scope:string,_cloud:boolean,update:()=>void){
    this.update=update
  }
  init(){this.update()}
  stop(){
    this.docs.clear()
    this.active=blank()
  }
  async refresh(){}
  async flush(_leaving=false){}

  list(archived=false){
    return [...this.docs.values()].filter(s=>s.archived===archived).sort((a,b)=>b.updated-a.updated)
  }
  pick(s?:Sheet){
    this.active=(s && this.docs.get(s.id))||blank()
    this.update()
  }
  change(fields:Parameters<PersistentShelf['change']>[0],sheet=this.active){
    const base=this.docs.get(sheet.id)??sheet
    const next={...base,...fields,rev:base.rev+1,updated:Date.now()}
    if(next.body!==base.body && fields.ink===undefined)next.ink=null
    this.docs.set(next.id,next)
    if(this.active.id===base.id)this.active=next.archived?(this.list()[0]||blank()):next
    this.update()
  }
}

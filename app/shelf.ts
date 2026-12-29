import { cleanText } from './overstrike.ts'
export type Cover = {author:string;tone:number;motif:number;typeface:number;frame:number}
export function sameCover(a?:Cover|null,b?:Cover|null) {
  if(!a || !b)return !a && !b
  return a.author===b.author && a.motif===b.motif && a.tone===b.tone && a.typeface===b.typeface && a.frame===b.frame
}
export type Sheet = {
  id:string
  rev:number
  body:string
  ink?:string|null
  cover?:Cover|null
  title:string
  archived:boolean
  updated:number
  dirty?:boolean
  failed?:boolean
  rejected?:boolean
  draft?:string
}

export const blank = (): Sheet => ({id:crypto.randomUUID(),rev:0,body:'',title:'',archived:false,updated:Date.now()})
export const nameOf = (s:Sheet) => s.title || cleanText(s.body,s.ink).trim().split('\n')[0].trim().slice(0,68) || 'Ohne Titel'
export const byTime = (a:Sheet,b:Sheet)=> b.updated-a.updated
const same = (a:Sheet,b:Sheet)=>a.body===b.body && (a.ink??null)===(b.ink??null) &&
  a.title===b.title && a.archived===b.archived && sameCover(a.cover,b.cover)
export function readPref(name:string) { try{return localStorage.getItem('klimper:'+name)}catch{return null} }
export function pref(name:string,value:string){try{localStorage.setItem('klimper:'+name,value)}catch{}}

export class Shelf {
  docs=new Map<string,Sheet>()
  active=blank()
  private prefix:string
  private timer?: ReturnType<typeof setTimeout>
  private retry?: ReturnType<typeof setTimeout>
  private sending=false
  private pulling=false
  private edited=false
  private stopped=false
  private seen=false
  private pendingAt=0
  private loading=true
  private authRequired=false
  connected=false
  message=''
  cloud:boolean
  update:()=>void
  constructor(scope:string,cloud:boolean,update:()=>void) {
    this.cloud=cloud
    this.update=update
    this.prefix='klimper-v1:'+scope+':'
  }

  init(){
    // Pending edits have independent keys so two open windows never share a draft.
    const all:Sheet[]=[]
    try {
      for(let i=0;i<localStorage.length;i++){
        const key=localStorage.key(i)
        if(key?.startsWith(this.prefix)){
          try{
            const value=JSON.parse(localStorage.getItem(key) || 'null')
            if(value?.id && typeof value.body==='string') all.push(value)
          }catch{}
        }
      }
    }catch{}
    for(const s of all.filter(s=>!s.dirty)) this.docs.set(s.id,s)
    for(const s of all.filter(s=>s.dirty).sort((a,b)=>a.updated-b.updated)){
      const prev=this.docs.get(s.id)
      if(prev?.dirty && !same(prev,s)) this.fork(prev)
      this.docs.set(s.id,s)
    }
    const last=this.list()[0]
    if(last)this.active=last
    this.loading=this.cloud
    this.update()
    if(this.cloud) void this.refresh()
  }
  stop(){this.stopped=true; clearTimeout(this.timer);clearTimeout(this.retry)}
  list(archived=false){return [...this.docs.values()].filter(s=>s.archived===archived).sort(byTime)}
  get problems(){
    return [...this.docs.values()].filter(s=>s.rejected || (s.failed && (!this.cloud || s.dirty)))
  }
  get state(){
    if(this.problems.length) return 'error'
    if(!this.cloud) return 'local'
    if(this.authRequired) return 'auth'
    if([...this.docs.values()].some(s=>s.dirty)) return this.connected?'saving':'local'
    if(!this.connected) return this.loading?'loading':'local'
    return 'saved'
  }
  private persist(s:Sheet,base?:Sheet) {
    try {
      let key=this.prefix+(s.dirty?'draft:'+s.draft:'sheet:'+s.id)
      const previous=JSON.parse(localStorage.getItem(key)||'null')
      if(previous && !s.dirty && previous.rev>s.rev) return
      if(previous && s.dirty && (previous.id!==s.id || !same(previous,s)) &&
        !(base && previous.id===base.id && same(base,previous))){
        s.draft=crypto.randomUUID()
        key=this.prefix+'draft:'+s.draft
      }
      localStorage.setItem(key,JSON.stringify({...s,failed:false}))
      s.failed=false
    }catch{s.failed=true}
  }
  private forgetPending(s:Sheet){
    if(!s.draft)return
    try {
      const key=this.prefix+'draft:'+s.draft
      const old=JSON.parse(localStorage.getItem(key)||'null')
      if(old && old.id===s.id && same(s,old)) localStorage.removeItem(key)
    }catch{}
  }
  pick(s?:Sheet) {
    this.edited=true
    this.active=(s && this.docs.get(s.id))||blank()
    this.update()
  }
  change(fields: Partial<Pick<Sheet,'body'|'ink'|'title'|'archived'|'cover'>>, sheet=this.active){
    this.edited=true
    const base=this.docs.get(sheet.id)??sheet
    const next={...base,...fields,updated:Date.now(),rejected:false,dirty:this.cloud,draft:base.draft||crypto.randomUUID()}
    // A replacement manuscript without a new ribbon track must not inherit unrelated marks.
    if(next.body!==base.body && fields.ink===undefined)next.ink=null
    if(!this.cloud){
      // A second offline window may have saved the same file while this one was idle.
      try {
        const previous=JSON.parse(localStorage.getItem(this.prefix+'sheet:'+base.id)||'null')
        if(previous && previous.rev>base.rev && !same(previous,next)){
          this.docs.set(previous.id,previous)
          next.id=crypto.randomUUID()
          next.title=('Kopie · '+nameOf(next)).slice(0,120)
          this.message='Zwei Fassungen gefunden. Beide liegen unter „Meine Texte“.'
        }
      }catch{}
      next.rev++
    }
    this.docs.set(next.id,next)
    if(this.active.id===base.id) this.active=next.archived?(this.list()[0]||blank()):next
    this.persist(next,base)
    this.update()
    if(this.cloud && !this.authRequired){
      if(!this.pendingAt) this.pendingAt=Date.now()
      clearTimeout(this.timer)
      this.timer=setTimeout(()=>void this.flush(),Math.max(0,Math.min(650,this.pendingAt+3000-Date.now())))
    }
  }
  private fork(doc:Sheet){
    const copy={...doc,title:('Kopie · '+nameOf(doc)).slice(0,120),id:crypto.randomUUID(),rev:0,dirty:true,updated:Date.now(),archived:false}
    this.docs.set(copy.id,copy)
    this.persist(copy,doc)
    if(this.active.id===doc.id)this.active=copy
    this.message='Zwei Fassungen gefunden. Beide liegen unter „Meine Texte“.'
  }
  // A new sign-in can select a different account. Only a fresh page load
  // should establish the next owner scope and resume its pending edits.
  private checkAccess(response:Response){
    if(response.status===401 || response.status===403){
      this.authRequired=true
      this.connected=false
      clearTimeout(this.timer)
      clearTimeout(this.retry)
    }
    return !this.authRequired && !this.stopped
  }
  private offline(){
    if(this.authRequired || this.stopped)return
    this.connected=false
    clearTimeout(this.retry)
    this.retry=setTimeout(()=>void this.refresh(),12000)
  }
  async refresh(){
    if(!this.cloud || this.stopped || this.pulling || this.authRequired) return
    this.pulling=true
    try{
      const response=await fetch('/api/texte',{cache:'no-store',signal:AbortSignal.timeout(10000)})
      if(!this.checkAccess(response))return
      if(!response.ok) throw Error()
      const rows:Sheet[]=await response.json()
      if(this.stopped || this.authRequired)return
      this.connected=true
      for(const row of rows){
        const old=this.docs.get(row.id)
        if(old && (old.dirty || old.rev>=row.rev))continue
        this.docs.set(row.id,row)
        this.persist(row)
        if(this.active.id===row.id)this.active=row
      }
      if(this.active.archived)this.active=this.list()[0]||blank()
      if(!this.seen && !this.edited)this.active=this.list()[0]||this.active
      this.seen=true
      clearTimeout(this.retry)
      void this.flush()
    }catch{this.offline()}
    finally{this.pulling=false;this.loading=false;this.update()}
  }
  async flush(leaving=false){
    if(this.sending || !this.cloud || this.stopped || this.authRequired)return
    this.sending=true
    this.pendingAt=0
    clearTimeout(this.timer)
    try{
      // Send each pending sheet at most once per pass so long typing bursts
      // don't generate one network request per key.
      const ids=[...this.docs.values()].filter(d=>d.dirty&&!d.rejected).map(d=>d.id)
      for(const id of ids){
        const sent=this.docs.get(id)!
        if(!sent?.dirty || this.stopped)continue
        const data=JSON.stringify(sent)
        const res=await fetch('/api/texte',{method:'POST',headers:{'Content-Type':'application/json'},body:data,
          keepalive:leaving && new Blob([data]).size<58000,signal:AbortSignal.timeout(12000)})
        if(!this.checkAccess(res))break
        if(res.status===400 || res.status===413){
          if(this.docs.get(id)===sent)sent.rejected=true
          continue
        }
        if(!res.ok && res.status!==409)throw Error()
        const saved:Sheet|null=await res.json()
        if(this.stopped || this.authRequired)break
        const current=this.docs.get(id)!
        this.connected=true
        if(res.status===409){
          // A stale device keeps its own edits under a new ID.
          this.fork(current)
          if(saved){this.docs.set(id,saved);this.persist(saved)}else this.docs.delete(id)
        }else if(saved){
          const final=same(current,sent)
          const next=final?saved:{...current,rev:saved.rev}
          this.docs.set(id,next)
          if(this.active.id===id) this.active=next
          this.persist(next)
          if(final)this.forgetPending(sent)
        }
      }
    }catch{this.offline()}
    finally{
      this.sending=false
      if(this.connected && !this.stopped && [...this.docs.values()].some(d=>d.dirty&&!d.rejected)){
        clearTimeout(this.timer)
        this.timer=setTimeout(()=>void this.flush(),550)
      }
      this.update()
    }
  }
}

import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { Shelf } from '../app/shelf.ts'

let files, online, reject, active
class BrowserStorage {
  data=new Map()
  get length(){return this.data.size}
  key(index){return [...this.data.keys()][index]}
  getItem(key){return this.data.get(key)??null}
  setItem(key,value){this.data.set(key,value)}
  removeItem(key){this.data.delete(key)}
}
function shelf(cloud=true){
  const desk=new Shelf('test',cloud,()=>{})
  desk.init()
  active.push(desk)
  return desk
}
function tick(){return new Promise(done=>setImmediate(done))}
beforeEach((t)=>{
  active=[]
  global.localStorage=new BrowserStorage()
  files=new Map()
  online=true
  reject=false
  global.fetch=async (url,init)=>{
    assert.equal(url,'/api/texte')
    if(!online)throw Error('offline')
    if(!init.body)return Response.json(Array.from(files.values()))
    const {id,body,ink=null,rev,title,archived,cover}=JSON.parse(init.body)
    if(reject&&body==='too big')return Response.json({},{status:413})
    const old=files.get(id)
    if(old && old.rev!==rev)return Response.json(old,{status:409})
    const saved={id,body,ink,title,cover,rev:rev+1,archived,updated:Date.now()}
    files.set(id,saved)
    return Response.json(saved)
  }
  t.after(()=>active.forEach(s=>s.stop()))
})
test('unwritten paper leaves no blank story',async()=>{
  const desk=shelf()
  await tick()
  desk.pick()
  await desk.flush()
  assert.equal(files.size,0)
})
test('status covers earlier sheets until save is acknowledged',async()=>{
  const desk=shelf()
  await tick()
  desk.change({body:'Erste Geschichte'})
  desk.pick()
  assert.equal(desk.state,'saving')
  await desk.flush()
  assert.equal(desk.state,'saved')
  const s=desk.list()[0]
  desk.change({archived:true},s)
  assert.equal(desk.list().length,0)
  assert.equal(desk.state,'saving')
  await desk.flush()
  global.localStorage=new BrowserStorage()
  const other=shelf()
  await tick()
  assert.equal(other.list(true)[0].body,'Erste Geschichte')
})
test('text typed during a write survives its own acknowledgement',async()=>{
  const desk=shelf()
  await tick()
  desk.change({body:'ab'})
  const done=desk.flush()
  desk.change({body:'abc'})
  await done
  assert.equal(desk.active.body,'abc')
  assert.equal(desk.active.rev,1)
  await desk.flush()
  assert.equal(files.get(desk.active.id).body,'abc')
  assert.equal(desk.active.rev,2)
})
test('edits made on a stale device go into a separate copy',async()=>{
  const a=shelf()
  await tick()
  a.change({body:'A'})
  await a.flush()
  global.localStorage=new BrowserStorage()
  const b=shelf()
  await tick()
  assert.equal(b.active.body,'A')
  a.change({body:'Apfel'})
  await a.flush()
  b.change({body:'Ananas'})
  await b.flush()
  await b.flush()
  assert.equal(b.state,'saved')
  assert.deepEqual([...files.values()].map(s=>s.body).sort(),['Ananas','Apfel'])
})
test('two windows inherit a pending draft and edit it offline',async()=>{
  online=false
  const a=shelf()
  await tick()
  a.change({body:'X'})
  const b=shelf()
  await tick()
  a.change({body:'Xa'})
  b.change({body:'Xb'})
  a.stop()
  b.stop()
  const reopen=shelf()
  await tick()
  assert.deepEqual(reopen.list().map(s=>s.body).sort(),['Xa','Xb'])
  assert.equal(reopen.state,'local')
  online=true
  await reopen.refresh()
  await tick()
  assert.equal(files.size,2)
  assert.equal(reopen.state,'saved')
})
test('one rejected entry does not block the rest',async()=>{
  reject=true
  const desk=shelf()
  await tick()
  desk.change({body:'too big'})
  desk.pick()
  desk.change({body:'Hallo'})
  await desk.flush()
  assert.equal(desk.state,'error')
  assert.equal(desk.problems.length,1)
  assert.equal(files.get(desk.active.id).body,'Hallo')
})
test('the offline edition never needs a server and detects unavailable storage',async()=>{
  global.fetch=()=>assert.fail('network used')
  const a=shelf(false)
  const text='„Öl!“\nÄä ß … 🚀'
  a.change({body:text})
  const b=shelf(false)
  assert.equal(b.active.body,text)
  global.localStorage.setItem=()=>{throw Error('full')}
  b.change({body:'Ende'})
  b.pick()
  assert.equal(b.state,'error')
  assert.equal(b.problems[0].body,'Ende')
})
test('two offline windows preserve both versions',()=>{
  const a=shelf(false)
  a.change({body:'Kapitel 1'})
  const b=shelf(false)
  a.change({body:'Die Maus'})
  b.change({body:'Der Fuchs'})
  const c=shelf(false)
  assert.deepEqual(c.list().map(s=>s.body).sort(),['Der Fuchs','Die Maus'])
})
const design={author:'K.',tone:1,motif:3,typeface:2,frame:1}
test('legacy sheets get a cover without changing the manuscript and can be unbound',async()=>{
  const a=shelf()
  await tick()
  const body='Der Wind\n\nÜber den Wolken.'
  a.change({body})
  await a.flush()
  a.change({title:'Der Wind',cover:design})
  await a.flush()
  global.localStorage=new BrowserStorage()
  const b=shelf()
  await tick()
  assert.deepEqual(b.active.cover,design)
  assert.equal(b.active.body,body)
  b.change({cover:null})
  await b.flush()
  assert.equal(files.get(a.active.id).cover,null)
  assert.equal(files.get(a.active.id).body,body)
})
test('concurrent cover changes with identical text fork safely',async()=>{
  const a=shelf(false)
  a.change({body:'Mond'})
  const b=shelf(false)
  a.change({cover:design})
  b.change({cover:{...design,tone:2}})
  const c=shelf(false)
  assert.deepEqual(c.list().map(d=>d.cover.tone).sort(),[1,2])
})
test('an edit to just the binding stays pending until its acknowledgement',async()=>{
  const a=shelf()
  await tick()
  a.change({body:'Geschichte',cover:design})
  const pending=a.flush()
  a.change({cover:{...design,frame:2}})
  await pending
  assert.equal(a.active.cover.frame,2)
  assert.equal(a.state,'saving')
  await a.flush()
  assert.equal(files.get(a.active.id).cover.frame,2)
})

test('ink follows UTF-16 offsets through offline restarts, covers and cloud sync',async()=>{
  online=false
  const desk=shelf()
  await tick()
  const body='Ä 🚀\nß'
  const ink='049918'
  assert.equal(ink.length,body.length)
  desk.change({body,ink})
  desk.change({cover:design})
  desk.stop()
  const reopened=shelf()
  await tick()
  assert.equal(reopened.active.ink,ink)
  online=true
  await reopened.refresh()
  await tick()
  assert.equal(files.get(desk.active.id).ink,ink)
  global.localStorage=new BrowserStorage()
  const other=shelf()
  await tick()
  assert.equal(other.active.ink,ink)
  assert.equal(other.active.body,body)
  other.change({ink:null})
  await other.flush()
  assert.equal(files.get(desk.active.id).ink,null)
  assert.equal(other.active.body,body)
})

test('an ink-only edit stays pending when an earlier write finishes',async()=>{
  const desk=shelf()
  await tick()
  desk.change({body:'Hallo',ink:'12345'})
  const saved=desk.flush()
  desk.change({ink:'12349'})
  await saved
  assert.equal(desk.active.ink,'12349')
  assert.equal(desk.state,'saving')
  await desk.flush()
  assert.equal(files.get(desk.active.id).ink,'12349')
  assert.equal(desk.state,'saved')
})

test('offline changes with identical text and different ink are preserved separately',()=>{
  const a=shelf(false)
  a.change({body:'ABC',ink:'444'})
  const b=shelf(false)
  a.change({ink:'149'})
  b.change({ink:'853'})
  assert.deepEqual(shelf(false).list().map(s=>s.ink).sort(),['149','853'])
})

test('old sheets and sheets with null ink compare equal',()=>{
  const a=shelf(false)
  a.change({title:'Alt'})
  const b=shelf(false)
  a.change({ink:null})
  b.change({title:'Alt'})
  assert.equal(shelf(false).list().length,1)
})

test('replacing text without density data clears outdated ink',()=>{
  const desk=shelf(false)
  desk.change({body:'Tag',ink:'149'})
  desk.change({body:'Tau'})
  assert.equal(shelf(false).active.ink,null)
})

test('a sign-in failure stops retries, including a queued offline timer',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  let requests=0
  global.fetch=async()=>{
    requests++
    if(requests===1)throw Error('offline')
    return new Response(null,{status:401})
  }
  const desk=shelf()
  await tick()
  assert.equal(desk.state,'local')
  desk.change({body:'Entwurf'})
  await desk.refresh()
  assert.equal(desk.state,'auth')
  desk.change({body:'Weitergeschrieben'})
  t.mock.timers.tick(13000)
  await tick()
  await desk.flush(true)
  await desk.refresh()
  assert.equal(requests,2)
  assert.equal(desk.active.dirty,true)
  assert.equal(desk.state,'auth')
  global.localStorage.setItem=()=>{throw Error('full')}
  desk.change({body:'Bitte als Datei sichern'})
  assert.equal(desk.state,'error')
  assert.equal(desk.problems[0].body,'Bitte als Datei sichern')
})

test('forbidden POST pauses all writes and preserves drafts for the same account',async()=>{
  const send=global.fetch
  const desk=shelf()
  await tick()
  let calls=0
  global.fetch=async()=>{calls++;return new Response(null,{status:403})}
  desk.change({body:'ABC',ink:'127'})
  const first=desk.active.id
  desk.pick()
  desk.change({body:'Zweite Geschichte'})
  await desk.flush()
  assert.equal(desk.state,'auth')
  assert.equal(calls,1)
  desk.change({body:'Noch mehr Text'})
  global.fetch=send
  await desk.refresh()
  await desk.flush()
  assert.equal(files.size,0)
  desk.stop()
  const other=new Shelf('different-owner',true,()=>{})
  active.push(other)
  other.init()
  await tick()
  assert.equal(other.list().length,0)
  const reopened=shelf()
  await tick()
  assert.equal(reopened.state,'saved')
  assert.equal(files.size,2)
  assert.equal(files.get(first).ink,'127')
  assert.equal(files.get(desk.active.id).body,'Noch mehr Text')
})

test('a late successful read cannot restart writes after a denied POST',async()=>{
  const desk=shelf()
  await tick()
  const late=Promise.withResolvers()
  global.fetch=async(_url,init)=>init.body?new Response(null,{status:401}):late.promise
  const pull=desk.refresh()
  desk.change({body:'Privat'})
  await desk.flush()
  late.resolve(Response.json([{...desk.active,id:'other',body:'Other'}]))
  await pull
  assert.equal(desk.state,'auth')
  assert.equal(desk.connected,false)
  assert.equal(desk.list().length,1)
  assert.equal(desk.active.body,'Privat')
})

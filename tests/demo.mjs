import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Shelf, nameOf, pref, readPref } from '../app/volatile.ts'

test('demo keeps stories and covers only in the open desk',async()=>{
  let updates=0
  const desk=new Shelf('demo',false,()=>updates++)
  desk.init()
  assert.equal(desk.list().length,0)
  const body='Erste Geschichte\nEinmal …'
  const ink='7'.repeat(body.length)
  desk.change({body,ink})
  const first=desk.active
  assert.equal(nameOf(first),'Erste Geschichte')
  desk.pick()
  desk.change({body:'Zweite Geschichte'})
  const cover={author:'Anna',tone:2,motif:1,typeface:0,frame:1}
  desk.change({title:'Mein Buch',cover},first)
  assert.equal(desk.active.body,'Zweite Geschichte')
  desk.pick(first)
  assert.equal(nameOf(desk.active),'Mein Buch')
  assert.deepEqual(desk.active.cover,cover)
  assert.equal(desk.active.ink,ink)
  desk.change({body:'Eine neue Fassung'})
  assert.equal(desk.active.ink,null)
  desk.change({archived:true})
  assert.equal(desk.active.body,'Zweite Geschichte')
  assert.equal(desk.list().length,1)
  assert.equal(desk.list(true)[0].id,first.id)
  assert.ok(updates>1)

  pref('klang','nein')
  assert.equal(readPref('klang'),null)
  await desk.flush(true)
  const other=new Shelf('demo',false,()=>{})
  other.init()
  await other.refresh()
  assert.equal(other.docs.size,0)
  assert.equal(other.active.body,'')
  assert.equal(desk.docs.size,2)
  desk.stop()
  assert.equal(desk.docs.size,0)
  assert.equal(desk.active.body,'')
})

test('both editions are self-contained and demo contains no storage or network clients',t=>{
  const dir=mkdtempSync(join(tmpdir(),'klimper-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const local=join(dir,'Klimper.html')
  const demo=join(dir,'docs','index.html')
  execFileSync(process.execPath,['scripts/offline.mjs',local,demo])
  const offline=readFileSync(local,'utf8')
  const page=readFileSync(demo,'utf8')
  const license=readFileSync('LICENSE','utf8')
  const {version}=JSON.parse(readFileSync('package.json','utf8'))
  for(const html of [offline,page]){
    assert.ok(html.includes(`<meta name="application-version" content="${version}">`))
    assert.ok(html.includes(license))
    assert.ok(html.includes('.machine .typebar'))
    const csp=html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1]
    assert.ok(csp)
    for(const rule of ["default-src 'none'","connect-src 'none'","form-action 'none'"]){
      assert.ok(csp.split(/;\s*/).includes(rule),rule)
    }
    const markup=html.replace(/<script>[^]*?<\/script>/g,'')
    assert.ok(!/\b(?:src|href)\s*=\s*["'](?!data:)/i.test(markup))
    assert.ok(!/@import|url\((?!["']?(?:data:|#))/i.test(markup))
  }
  assert.ok(offline.includes('localStorage'))
  assert.ok(page.includes('scope:"demo"'))
  const forbidden=/localStorage|sessionStorage|indexedDB|document\.cookie|caches\.|serviceWorker|\/api\/texte|\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource/
  assert.equal(page.match(forbidden)?.[0],undefined)
})

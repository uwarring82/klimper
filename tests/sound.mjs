import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
test('the sound switch mutes the bell and the carriage return has its own sound',()=>{
  let recordings=[]
  const gain={gain:{value:1,setValueAtTime(){},linearRampToValueAtTime(){}},connect(){},disconnect(){}}
  const out={AudioContext:class {
    state='running';currentTime=0;sampleRate=32000
    createGain(){return gain}
    createBufferSource(){return {playbackRate:{},connect(g){return g},disconnect(){},stop(){},start(){recordings.push(this.buffer.getChannelData(0))}}}
    createBuffer(c,n){const wave=new Float32Array(n);return{getChannelData:()=>wave}}
  }}
  runInNewContext(readFileSync(new URL('../public/klang.js', import.meta.url),'utf8'),{window:out})
  out.Klang.unlock()
  recordings=[]
  out.Klang.key('return')
  out.Klang.bell()
  out.Klang.stop()
  out.Klang.bell()
  assert.equal(recordings.length,2)
  const [reset,ring]=recordings
  assert.ok(reset.slice(0,480).every(x=>x===0))
  assert.ok(reset.slice(650,2400).some(x=>Math.abs(x)>.01))
  assert.ok(ring.slice(0,480).some(x=>Math.abs(x)>.01))
})

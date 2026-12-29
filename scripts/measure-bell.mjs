// Offline measurement only. Peak and total energy are not perceived loudness.
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
let samples=[],level=1
const gain={gain:{value:1,setValueAtTime(x){level=x},linearRampToValueAtTime(){}},connect(){},disconnect(){}}
const out={AudioContext:class {
 state='running';currentTime=0;sampleRate=32000
 createGain(){return gain}
 createBufferSource(){return {playbackRate:{},connect(g){return g},disconnect(){},stop(){},start(){samples.push(this.buffer.getChannelData(0).map(x=>x*level))}}}
 createBuffer(c,n){const wave=new Float32Array(n);return{getChannelData:()=>wave}}
}}
const math=Object.create(Math)
let seed=5423
math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
runInNewContext(readFileSync('public/klang.js','utf8'),{window:out,Math:math})
out.Klang.unlock()
samples=[]
for(const key of 'qwertzuiopüasdfghjklöäyxcvbnm')out.Klang.key('letter',.56,key)
out.Klang.bell()
const bell=samples.pop()
const peak=a=>Math.max(...a.map(Math.abs))
const energy=a=>a.reduce((n,x)=>n+x*x,0)/32000
const average=metric=>samples.reduce((n,x)=>n+metric(x),0)/samples.length
console.log({
  peakBell:peak(bell),meanPeakKey:average(peak),
  peakDifferenceDb:20*Math.log10(peak(bell)/average(peak)),
  energyDifferenceDb:10*Math.log10(energy(bell)/average(energy))
})

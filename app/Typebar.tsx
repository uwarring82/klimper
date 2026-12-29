import {faces} from './keymap'
import { memo, useEffect, useRef } from 'react'

type Vec = [number, number, number]
const add = (a: Vec, b: Vec): Vec => [a[0]+b[0], a[1]+b[1], a[2]+b[2]]
const mul = (a: Vec, n: number): Vec => [a[0]*n, a[1]*n, a[2]*n]
const dot = (a: Vec, b: Vec) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross = (a: Vec, b: Vec): Vec => [
  a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]
]
const unit = (v: Vec) => mul(v, 1/Math.hypot(...v))
const X: Vec = [1,0,0], Y: Vec = [0,1,0], Z: Vec = [0,0,1]

// Orthographic calibration against the two arcs of the basket in maschine.webp.
// Each slug sits 158 units from its pivot, both at rest and against the platen.
// The ink line is 12% of the image height. This clears both paper rollers.
const length = 158
const depth = (x: number, y: number) => Math.sqrt(length*length-x*x-y*y)
function geometry(angle: number) {
  const s = Math.sin(angle), c = Math.cos(angle)
  const pivot: Vec = [513.5+87*s, 185+47*c, 0]
  const atRest: Vec = [124*s, 56+19*c, depth(124*s,56+19*c)]
  const contact: Vec = [-87*s, 80-pivot[1], depth(-87*s,80-pivot[1])]
  const axis = unit(cross(contact, atRest))
  const arc = Math.acos(dot(contact,atRest)/(length*length))
  return {pivot, atRest, contact, axis, arc}
}

// Interleave the physical QWERTZ rows. Both faces of a key share one lever.
const keys = faces.flatMap(([lower,upper],row) =>
  Array.from(lower, (key,i) => ({key, shift:upper[i], x:i+[0,1.52,1.71,2.25][row]}))
).sort((a,b) => a.x-b.x)
const bars = new Map<string, ReturnType<typeof geometry>>()
keys.forEach(({key,shift},i) => {
  const bar = geometry(Math.asin((i/(keys.length-1)-.5)*2)*.94)
  bars.set(key,bar)
  bars.set(shift,bar)
})

function drawBar(paths: SVGPathElement[], bar: ReturnType<typeof geometry>, phase: number) {
  const {pivot, contact, axis, arc} = bar
  const angle = (1-phase)*arc
  const c = Math.cos(angle), s = Math.sin(angle)
  // Rotate every corner as a rigid body around the segment wire (Rodrigues).
  const rotate = (v: Vec) => add(add(mul(v,c),mul(cross(axis,v),s)),mul(axis,dot(axis,v)*(1-c)))
  const head = rotate(contact)
  const shaft = unit(head)
  const side = unit(cross(shaft,rotate(Z)))
  const front = cross(side,shaft)
  let index = 0

  // From each pair of opposing faces draw the one facing the observer.
  function block(center: Vec, axes: Vec[], shine: number) {
    for(let i=0;i<3;i++) {
      const n = mul(axes[i],axes[i][2]<0 ? -1 : 1)
      const a = axes[(i+1)%3], b = axes[(i+2)%3]
      const middle = add(center,n)
      const project = (v: Vec) => {
        const [x,y] = add(middle,v)
        return x.toFixed(2)+' '+y.toFixed(2)
      }
      const p = add(a,b), q = add(a,mul(b,-1))
      const face = paths[index++]
      face.setAttribute('d','M'+project(p)+'L'+project(q)+'L'+project(mul(p,-1))+'L'+project(mul(q,-1))+'Z')
      const light = dot(unit(n),[-.46,-.57,.68])
      const value = Math.round(68+shine+112*light+43*Math.max(0,light)**8)
      face.setAttribute('fill',`rgb(${value+11},${value},${value-16})`)
    }
  }
  block(mul(head,.5),[mul(side,2.75),mul(shaft,length/2),mul(front,2.1)],0)
  block(add(mul(head,.49),add(mul(front,2.45),mul(side,1.3))),
    [mul(side,.65),mul(shaft,length*.44),mul(front,.36)],58)
  const x = rotate(X), y = rotate(Y), z = rotate(Z)
  block(add(head,mul(z,4)),[mul(x,6),mul(y,10),mul(z,4)],13)
  block(add(head,mul(z,8.5)),[mul(x,4.6),mul(y,8.3),mul(z,.6)],41)
}

let play: ((character: string, power: number) => void) | undefined
export function strikeBar(character: string, power: number) {
  if(character && !/^[\s⌫⇧⇥⇪↵]$/u.test(character))
    play?.(character, Number.isFinite(power) ? Math.min(1,Math.max(0,power)) : .5)
}

function Typebar() {
  const ref = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const svg = ref.current!
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const [slot, backing, black, red, seam] = svg.querySelectorAll<SVGPathElement>('[data-ribbon]')
    const fork = svg.querySelector<SVGGElement>('[data-fork]')!
    const lever = svg.querySelector<SVGGElement>('[data-lever]')!
    const faces = Array.from(lever.querySelectorAll('path'))
    let frame=0,contactTimer=0,releaseTimer=0
    function cancel(){
      cancelAnimationFrame(frame)
      window.clearTimeout(contactTimer)
      window.clearTimeout(releaseTimer)
    }
    play = (character, power) => {
      if(reduced.matches || !svg.getClientRects().length) return
      cancel()
      svg.removeAttribute('data-contact')
      const bar = bars.get(character) ?? bars.get(character.normalize('NFD')[0]) ?? bars.get('g')!
      const [x,y] = bar.pivot
      const [dx,dy] = bar.atRest
      lever.setAttribute('transform',`translate(${x} ${y})`)
      slot.setAttribute('d',`M${x} ${y}l${dx} ${dy}`)
      const start = performance.now(), flight = 56-14*power
      function draw(phase:number){
        // The fork leads the type, carrying the black half over the print point.
        const lift = Math.min(1,phase*1.52)
        const top = 145-73*lift
        fork.setAttribute('transform',`translate(0 ${top-145})`)
        backing.setAttribute('opacity',String(lift))
        slot.setAttribute('opacity',String(Math.min(.85,phase*4)))
        const band = (dy: number) => `M377 ${150+dy}L491 ${top+dy}H536L648 ${150+dy}`
        black.setAttribute('d',band(8))
        red.setAttribute('d',band(24))
        seam.setAttribute('d',band(16))
        drawBar(faces,bar,phase)
        svg.style.visibility = 'visible'
      }
      function approach(){
        const phase=Math.min(1,(Math.max(0,performance.now()-start)/flight)**1.55)
        if(phase<1){draw(phase);frame=requestAnimationFrame(approach)}
      }
      // A slow display may skip the entire contact interval between two
      // frames. Schedule both mechanical events even when no frame arrives.
      frame=requestAnimationFrame(approach)
      contactTimer=window.setTimeout(()=>{
        cancelAnimationFrame(frame)
        draw(1)
        svg.setAttribute('data-contact','')
        svg.dispatchEvent(new Event('klimper-contact',{bubbles:true}))
        releaseTimer=window.setTimeout(()=>{
          svg.removeAttribute('data-contact')
          svg.dispatchEvent(new Event('klimper-release',{bubbles:true}))
          const released=performance.now()
          function withdraw(){
            const elapsed=performance.now()-released
            if(elapsed>=112 || reduced.matches){
              svg.style.visibility='hidden'
              return
            }
            draw(elapsed<75 ? 1-Math.sin(elapsed/75*Math.PI/2) :
              (.035+.035*power)*Math.sin((elapsed-75)/37*Math.PI))
            frame=requestAnimationFrame(withdraw)
          }
          frame=requestAnimationFrame(withdraw)
        },19)
      },flight)
    }
    return () => {cancel();play=undefined}
  },[])
  return <svg ref={ref} className="typebar" aria-hidden="true" focusable="false"
    viewBox="264 70 500 260" preserveAspectRatio="none">
    <defs>
      <linearGradient id="fork-steel">
        <stop stopColor="#38302b"/><stop offset=".18" stopColor="#e9dcc7"/>
        <stop offset=".5" stopColor="#928878"/><stop offset=".9" stopColor="#5c5144"/>
        <stop offset="1" stopColor="#eee4ce"/>
      </linearGradient>
    </defs>
    <path data-ribbon="" stroke="#100c0a" strokeWidth="5" strokeLinecap="round"/>
    <path data-ribbon="" fill="#1e1713" d="M377 150L488 143H540L648 150V182L540 178H488L377 184Z"/>
    <g fill="none" strokeLinejoin="round">
      <path data-ribbon="" stroke="#1b1617" strokeWidth="17"/>
      <path data-ribbon="" stroke="#9e271a" strokeWidth="16"/>
      <path data-ribbon="" stroke="#470f0c" strokeWidth="1.5"/>
    </g>
    <g data-fork="" fill="url(#fork-steel)" stroke="#40382e" strokeWidth=".8">
      <rect x="484" y="141" width="7" height="43" rx="2"/>
      <rect x="536" y="141" width="7" height="43" rx="2"/>
    </g>
    <g data-lever="" stroke="#332c24" strokeWidth=".48" strokeLinejoin="round">
      {Array.from({length:12},(_,i)=><path key={i}/>)}
      <circle r="4.3" fill="url(#fork-steel)"/>
      <circle r="1.8" fill="#443828"/>
    </g>
  </svg>
}
export default memo(Typebar)

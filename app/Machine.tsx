import { memo, useRef, type PointerEvent } from 'react'
import Typebar from './Typebar'
import { PressureWindow, pressureSample } from './pressure'
import { faces, keyFor } from './keymap'
export type Stroke='letter'|'space'|'return'|'backspace'
declare global {
  interface Window {Klang?: {unlock:()=>void,key:(s:Stroke,power?:number,char?:string)=>void,stop:()=>void,bell:()=>void}}
}
const rows=[
  {x:146,y:372,w:42,h:45,step:52.92,letters:faces[0][0]+'⌫',caps:faces[0][1]+'⌫'},
  {x:174,y:425,w:43,h:46,step:52.75,letters:'⇥'+faces[1][0],caps:'⇥'+faces[1][1]},
  {x:182,y:480,w:43,h:45,step:53.8,letters:'⇪'+faces[2][0],caps:'⇪'+faces[2][1]},
  {x:211,y:534,w:44,h:46,step:53.4,letters:'⇧'+faces[3][0]+'↵',caps:'⇧'+faces[3][1]+'↵'},
  {x:240,y:587,w:528,h:45,step:0,letters:' ',caps:' '}
]
const labels:Record<string,string>={'⇧':'Umschalt','⇥':'Einzug','⇪':'Feststelltaste','↵':'Neue Zeile','⌫':'Rücktaste',' ':'Leertaste'}
export function strike(char:string){
  const label=keyFor(char)
  if(!label)return
  const key=document.querySelector<HTMLElement>('[data-key="'+CSS.escape(label)+'"]')
  if(key && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    key.querySelector('.legend')?.animate([{filter:'sepia(.4) saturate(2) brightness(.93)'},{filter:'none'}],{duration:190})
    key.animate([{background:'rgba(241,145,73,.66)',boxShadow:'inset 0 5px 10px #50261196',transform:'translateY(3%)'},{background:'transparent',boxShadow:'none',transform:'none'}],{duration:190})
  }
}
function Machine({press,changeView,open,shift,locked}:{press:(key:string,pressure?:number)=>void,changeView:()=>void,open:boolean,shift:boolean,locked:boolean}){
  const pressure=useRef<PressureWindow|null>(null)
  if(!pressure.current)pressure.current=new PressureWindow()
  const device=useRef('')
  const start=useRef<number|null>(null)
  const moved=useRef(false)
  const pull=useRef<number|null>(null)
  function release(e:PointerEvent<HTMLButtonElement>){
    e.stopPropagation()
    if(pull.current===null || !e.currentTarget.hasPointerCapture(e.pointerId))return
    pull.current=null
    e.currentTarget.parentElement?.style.removeProperty('--pull')
    if(e.type==='pointerup')press('↵')
  }
  const force=useRef<number|undefined>(undefined)
  function sample(e:PointerEvent<HTMLDivElement>){
    const value=pressureSample(e.pointerType,e.pressure)
    if(value!==undefined)force.current=Math.max(force.current||0,value)
  }
  return <div className="machine" onPointerDown={e=>{e.preventDefault();start.current=e.clientY;device.current=e.pointerType;moved.current=false;force.current=undefined;sample(e)}}
    onPointerMove={e=>{if(start.current!==null)sample(e)}}
    onPointerCancel={()=>{start.current=null;force.current=undefined}}
    onClickCapture={e=>{if(moved.current){e.preventDefault();e.stopPropagation();moved.current=false}}}
    onPointerUp={e=>{if(start.current!==null && Math.abs(e.clientY-start.current)>28){moved.current=true;if((e.clientY<start.current)!==open)changeView()}start.current=null}}>
    <div className="track" aria-hidden="true"/>
    <div className="platen">
      <div className="back" aria-hidden="true"/>
      <div className="bail" aria-hidden="true"><div className="scale">
        {Array.from({length:11},(_,i)=><span key={i}>{i*10}</span>)}
      </div></div>
      <div className="lever" aria-hidden="true"/>
      <div className="knurl leftKnob" aria-hidden="true"/><div className="knurl rightKnob" aria-hidden="true"/>
      <button className="metal" aria-label="Wagenrücklauf und neue Zeile" title="Absatzhebel · Neue Zeile"
        onPointerDown={e=>{
          e.stopPropagation()
          if(!e.isPrimary || e.button!==0)return
          e.preventDefault()
          moved.current=false
          pull.current=e.clientX
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={e=>{
          if(pull.current===null || !e.currentTarget.hasPointerCapture(e.pointerId))return
          const angle=Math.min(24,Math.max(0,(e.clientX-pull.current)*.45))
          e.currentTarget.parentElement?.style.setProperty('--pull',-angle+'deg')
        }}
        onPointerUp={release} onPointerCancel={release}
        onClick={e=>{if(e.detail===0)press('↵')}}/>
    </div>
    <div className="face" aria-hidden="true"/>
    <div className="pin" aria-hidden="true"/>
    <Typebar/>
    <button className="case" title={open?'Tastatur absenken':'Alle Tasten zeigen'} tabIndex={-1} aria-label={open?'Tastatur absenken':'Alle Tasten zeigen'} onClick={changeView}/>
    <div aria-label="Schreibmaschinentasten" className="keybed">
      {rows.map(({letters,caps,x,y,w,h,step})=>Array.from(letters).map((normal,i)=>{
        const char=(shift!==locked)?caps[i]:normal
        let cx=x+i*step
        let ww=w
        if(y===425 && i===0){cx=166; ww=52}
        if(y===480 && i===0){cx=164; ww=54}
        if(y===534 && i===0){cx=164; ww=79}
        if(y===534 && i===11){cx=804; ww=70}
        const data=normal===' '?'Space':normal==='↵'?'Enter':normal==='⌫'?'Backspace':normal
        return <button key={normal} className={'physical'+((normal==='⇧'&&shift)||(normal==='⇪'&&locked)?' latched':'')}
          style={{left:cx/10+'%',top:y*.15+'%',width:ww/10+'%',height:h*.15+'%'}}
          aria-label={labels[normal]||char} title={labels[normal]} tabIndex={-1} data-key={data}
          onClick={()=>{
            const measured=labels[normal]?undefined:pressure.current?.observe(device.current,force.current)
            force.current=undefined
            press(char,measured)
          }}>
          {'⇧⇪↵⇥'.includes(normal)?normal:null}
          {'ß+#'.includes(normal)&&<span className="legend" aria-hidden="true"><small>{caps[i]}</small>{normal}</span>}
        </button>
      }))}
    </div>
  </div>
}
export default memo(Machine)

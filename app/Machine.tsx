import { memo, useRef, type PointerEvent } from 'react'
import Typebar from './Typebar'
import { pressureSample } from './impression'
export type Stroke='letter'|'space'|'return'|'backspace'
declare global {
  interface Window {Klang?: {unlock:()=>void,key:(s:Stroke,power?:number,char?:string)=>void,stop:()=>void,bell:()=>void}}
}
const rows=[
  {x:146,y:372,w:42,h:45,step:52.92,letters:'^1234567890ß´⌫',caps:'°!"§$%&/()=?`⌫'},
  {x:174,y:425,w:43,h:46,step:52.75,letters:'⇥qwertzuiopü+',caps:'⇥QWERTZUIOPÜ*'},
  {x:182,y:480,w:43,h:45,step:53.8,letters:'⇪asdfghjklöä#',caps:"⇪ASDFGHJKLÖÄ'"},
  {x:211,y:534,w:44,h:46,step:53.4,letters:'⇧yxcvbnm,.-↵',caps:'⇧YXCVBNM;:_↵'},
  {x:240,y:587,w:528,h:45,step:0,letters:' ',caps:' '}
]
const labels:Record<string,string>={'⇧':'Umschalt','⇥':'Einzug','⇪':'Feststelltaste','↵':'Neue Zeile','⌫':'Rücktaste',' ':'Leertaste'}
export function strike(char:string){
  const key=document.querySelector<HTMLElement>('[data-key="'+({ ' ':'Space','\n':'Enter','⌫':'Backspace'}[char]||char.toLowerCase().replace(/[^a-zäöüß0-9.,+-]/g,'none'))+'"]')
  if(key && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    key.animate([{background:'rgba(241,145,73,.66)',boxShadow:'inset 0 5px 10px #50261196',transform:'translateY(3%)'},{background:'transparent',boxShadow:'none',transform:'none'}],{duration:190})
  }
}
function Machine({press,changeView,open,shift,locked}:{press:(key:string,pressure?:number)=>void,changeView:()=>void,open:boolean,shift:boolean,locked:boolean}){
  const start=useRef<number|null>(null)
  const moved=useRef(false)
  const force=useRef<number|undefined>(undefined)
  function sample(e:PointerEvent<HTMLDivElement>){
    const value=pressureSample(e.pointerType,e.pressure)
    if(value!==undefined)force.current=Math.max(force.current||0,value)
  }
  return <div className="machine" onPointerDown={e=>{e.preventDefault();start.current=e.clientY;moved.current=false;force.current=undefined;sample(e)}}
    onPointerMove={e=>{if(start.current!==null)sample(e)}}
    onPointerCancel={()=>{start.current=null;force.current=undefined}}
    onClickCapture={e=>{if(moved.current){e.preventDefault();e.stopPropagation();moved.current=false}}}
    onPointerUp={e=>{if(start.current!==null && Math.abs(e.clientY-start.current)>28){moved.current=true;if((e.clientY<start.current)!==open)changeView()}start.current=null}}>
    <div className="track" aria-hidden="true"/>
    <div className="back" aria-hidden="true"/>
    <div className="bail" aria-hidden="true"><div className="scale">
      {Array.from({length:11},(_,i)=><span key={i}>{i*10}</span>)}
    </div></div>
    <div className="lever" aria-hidden="true"/>
    <div className="knurl leftKnob" aria-hidden="true"/><div className="knurl rightKnob" aria-hidden="true"/>
    <div className="face" aria-hidden="true"/>
    <div className="pin" aria-hidden="true"/>
    <Typebar/>
    <button className="metal" aria-label="Wagenrücklauf und neue Zeile" title="Neue Zeile" tabIndex={-1} onClick={()=>press('↵')}/>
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
          onClick={()=>{press(char,force.current);force.current=undefined}}>{'⇧⇪↵⇥'.includes(normal)?(normal==='⇧'?'⇧':normal==='↵'?'↵':normal==='⇪'?'⇪':'⇥'):''}</button>
      }))}
    </div>
  </div>
}
export default memo(Machine)

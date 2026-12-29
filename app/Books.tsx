import { cleanText } from './overstrike.ts'
import { useState, useLayoutEffect, useRef } from 'react'
import { Check, BookOpen, BookPlus, ChevronLeft, ChevronRight, LibraryBig, Palette, PenLine, X, BookMinus } from 'lucide-react'
import { nameOf, type Cover, type Sheet, type Shelf } from './shelf'
import Motif, { motifs } from './Motif'

const tones=[
  ['Tannengrün','#145246'],['Mitternachtsblau','#203e69'],['Pflaume','#663b66'],['Kirschrot','#96384a'],
  ['Zimt','#a04a28'],['Petrol','#176677'],['Moosgrün','#4c622f'],['Lavendel','#65558b']
]
const fonts=['Buchschrift','Handschrift','Schreibmaschine']
const frames=['Goldlinie','Sterne','Schlicht']
const first:Cover={tone:1,motif:0,author:'',frame:0,typeface:0}
function Jacket({title,cover:c}:{title:string,cover:Cover}){
  const len=title.length
  return <div className={'jacket font'+c.typeface+' frame'+c.frame} style={{'--cloth':tones[c.tone]?.[1]||tones[1][1]} as React.CSSProperties}>
    <div className="goldFrame">
      <div className="ornament" aria-hidden="true">{c.frame===1?'✦  ✶  ✦':c.frame===0?'❖':''}</div>
      <span className="bookTitle" style={{fontSize:(len<12?12.3:len<23?10.3:len<37?8.5:len<55?7:len<80?6:5)+'cqw'}}>{title}</span>
      <div className="coverArt"><Motif index={c.motif}/></div>
      <span className="byline" style={{fontSize:(c.author.length>26?5.1:6.5)+'cqw'}}>{c.author||'✦'}</span>
    </div>
  </div>
}
function Reading({book}:{book:Sheet}){
  const page=useRef<HTMLDivElement>(null)
  const [index,setIndex]=useState(0)
  const [count,setCount]=useState(1)
  const touch=useRef(0)
  useLayoutEffect(()=>{
    const view=page.current!
    function measure(){
      if(!view.clientWidth)return
      const pages=Math.max(1,Math.round((view.scrollWidth+40)/(view.clientWidth+40)))
      setCount(pages)
      setIndex(n=>Math.min(n,pages-1))
      view.scrollLeft=index*(view.clientWidth+40)
    }
    const observer=new ResizeObserver(measure)
    observer.observe(view);measure()
    return ()=>observer.disconnect()
  },[book.body,book.ink,index])
  function turn(direction:number){
    setIndex(v=>Math.max(0,Math.min(count-1,v+direction)))
  }
  return <div className="spread" onKeyDown={e=>{if(e.key==='ArrowRight')turn(1);if(e.key==='ArrowLeft')turn(-1)}}>
    <div className="front"><Jacket title={nameOf(book)} cover={book.cover||first}/></div>
    <div className="leaf">
      <div className="pageText" tabIndex={0} aria-label="Buchseiten" ref={page}
        onTouchStart={e=>touch.current=e.touches[0].clientX} onTouchEnd={e=>{const diff=touch.current-e.changedTouches[0].clientX;if(Math.abs(diff)>36)turn(Math.sign(diff))}}>
        {cleanText(book.body,book.ink)||'Auf dieser Seite ist Platz für deine Geschichte. Mit „Weiterschreiben“ geht es zur Schreibmaschine.'}
      </div>
      <div className="pagination">
        <button className="round" disabled={index===0} aria-label="Vorige Seite" onClick={()=>turn(-1)}><ChevronLeft/></button>
        <span aria-live="polite">Seite {index+1} von {count}</span>
        <button className="round" disabled={index===count-1} aria-label="Nächste Seite" onClick={()=>turn(1)}><ChevronRight/></button>
      </div>
    </div>
  </div>
}
export default function Books({temporary,shelf,direct,close,write}:{temporary:boolean,shelf:Shelf;direct:boolean;close:()=>void;write:(s:Sheet)=>void}){
  const [view,setView]=useState<'shelf'|'design'|'read'>(direct?'design':'shelf')
  const [chosen,setChosen]=useState(shelf.active)
  const [design,setDesign]=useState<Cover>(chosen.cover||first)
  const [title,setTitle]=useState(chosen.title)
  const [note,setNote]=useState('')
  const books=shelf.list().filter(s=>s.cover)
  const current=shelf.docs.get(chosen.id)||chosen
  const others=shelf.list().filter(s=>!s.cover && s.id!==shelf.active.id)
  const drafts=[...(!shelf.active.cover?[shelf.active]:[]),...others]
  const root=useRef<HTMLElement>(null)
  function edit(doc:Sheet){
    setChosen(doc);setDesign(doc.cover||first)
    setTitle(doc.title);setView('design');setNote('')
  }
  function bind(){
    // The same manuscript stays editable in the writer after binding.
    shelf.change({title:title.trim()||defaultTitle,cover:design},current)
    const saved=shelf.docs.get(current.id)
    void shelf.flush()
    if(saved)setChosen(saved)
    setNote('Dein Buch steht im Regal.');setView('shelf')
  }
  function open(doc:Sheet){setNote('');setChosen(doc);setView('read')}
  function select(field:keyof Cover,value:number|string){setDesign(d=>({...d,[field]:value}))}
  const defaultTitle=displayTitle(current)
  const heading=view==='design'?'Einband gestalten':view==='read'?nameOf(current):'Mein Bücherregal'
  useLayoutEffect(()=>{
    const modal=root.current?.closest('dialog')
    if(modal)modal.scrollTop=0
    root.current?.querySelector<HTMLElement>('h2')?.focus({preventScroll:true})
  },[view])
  return <section ref={root} className={'books '+(view==='shelf'?'libraryView':view)}>
    <header className="heading">
      {view!=='shelf'&&<button aria-label="Zum Bücherregal" className="round toShelf" onClick={()=>setView('shelf')}><LibraryBig/></button>}
      <h2 tabIndex={-1} id="dialog-title">{heading}</h2>
      <button className="round" aria-label="Schließen" onClick={close}><X/></button>
    </header>
    {temporary && view!=='read'&&<p className="sessionNote">Beim Neuladen oder Schließen wird das Regal wieder leer.</p>}
    {view==='shelf'&&<>
      <div className="shelfTools">
        <span role="status">{note||(books.length===0?'Hier bekommen deine Geschichten einen Einband.':books.length===1?'Ein Buch zum Aufschlagen':books.length+' Bücher zum Aufschlagen')}</span>
        {drafts.length>0?<button className="pill fresh" onClick={()=>edit(drafts.find(s=>s.body.trim())||drafts[0])}><BookPlus/>Buch gestalten</button>:
        <button className="pill fresh" onClick={()=>edit(shelf.active)}><Palette/>Einband ändern</button>}
      </div>
      <div className="bookcase">
        {!books.length&&<button className="unbound" onClick={()=>edit(drafts.find(s=>s.body.trim())||shelf.active)}>
          <div className="dummyCover"><BookOpen/><strong>Dein erstes Buch</strong><span>✦</span></div>
        </button>}
        {books.map(s=><button type="button" className="volume" key={s.id} aria-label={'Lesen – '+nameOf(s)} onClick={()=>open(s)}>
          <Jacket title={nameOf(s)} cover={s.cover!}/>
        </button>)}
      </div>
    </>}
    {view==='design'&&<form autoComplete="off" className="bindForm" onSubmit={e=>{e.preventDefault();bind()}}>
      <div className="previewJacket"><Jacket title={title.trim()||defaultTitle} cover={design}/></div>
      <div className="bindings">
        {!current.cover&&drafts.length>1&&<label>Geschichte<select value={current.id} onChange={e=>edit(drafts.find(s=>s.id===e.target.value)!)}>
          {drafts.map(s=><option key={s.id} value={s.id}>{s.body||s.title?nameOf(s):'Neues Blatt'}</option>)}
        </select></label>}
        <div className="by"><label>Buchtitel<input maxLength={120} placeholder={defaultTitle} value={title} onChange={e=>setTitle(e.target.value)}/></label>
        <label>Von <small>(freiwillig)</small><input placeholder="Dein Name" maxLength={48} value={design.author} onChange={e=>select('author',e.target.value)}/></label></div>
        <fieldset><legend>Farbe</legend><div className="tones">
          {tones.map(([name,color],i)=><button type="button" key={name} title={name} aria-label={name} aria-pressed={i===design.tone} style={{background:color}} onClick={()=>select('tone',i)}>{i===design.tone&&<Check/>}</button>)}
        </div></fieldset>
        <fieldset><legend>Bild</legend><div className="motifs">
          {motifs.map((name,i)=><button type="button" key={name} title={name} aria-label={name} aria-pressed={design.motif===i} style={{background:tones[design.tone][1]}} onClick={()=>select('motif',i)}><Motif index={i}/></button>)}
        </div></fieldset>
        <div className="by"><label>Schrift<select value={design.typeface} onChange={e=>select('typeface',+e.target.value)}>{fonts.map((f,i)=><option value={i} key={f}>{f}</option>)}</select></label>
        <label>Rahmen<select value={design.frame} onChange={e=>select('frame',+e.target.value)}>{frames.map((f,i)=><option value={i} key={f}>{f}</option>)}</select></label></div>
        <div className="bookActions">
          <button type="button" className="link" onClick={()=>setView('shelf')}>Abbrechen</button>
          <button type="submit" className="pill fresh"><Check/>{current.cover?'Übernehmen':'Ins Regal stellen'}</button>
        </div>
      </div>
    </form>}
    {view==='read'&&<>
      <Reading key={current.id} book={current}/>
      <div className="bookActions">
        <button className="link remove" onClick={()=>{shelf.change({cover:null},current);void shelf.flush();setNote('Der Text bleibt unter „Meine Texte“ erhalten.');setView('shelf')}}><BookMinus/>Aus dem Regal nehmen</button>
        <button className="link" onClick={()=>edit(current)}><Palette/>Einband ändern</button>
        <button className="pill fresh" onClick={()=>write(current)}><PenLine/>Weiterschreiben</button>
      </div>
    </>}
  </section>
}
function displayTitle(s:Sheet){
  const firstLine=cleanText(s.body,s.ink).trim().split('\n',1)[0]
  if(!firstLine)return 'Mein erstes Buch'
  if(firstLine.length<=68)return firstLine
  const head=Array.from(firstLine.slice(0,66)).join('').replace(/[\ud800-\udbff]$/,'')
  return (head.replace(/\s+\S*$/,'')||head)+'…'
}

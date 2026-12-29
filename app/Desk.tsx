'use client'
import { useCallback, useState, useEffect, useRef, useReducer, useLayoutEffect, type FormEvent } from 'react'
import { LibraryBig, Palette, Plus, Volume2, VolumeX, FolderOpen, Ellipsis, Maximize, Minimize, CloudCheck, CloudUpload, CloudOff, Check, X, FileText, Download, Printer, Archive, ArchiveRestore, Minus, Keyboard, CircleAlert, HardDrive, Folder, LoaderCircle, PencilLine } from 'lucide-react'
import { Shelf, nameOf, pref, readPref, type Sheet } from './shelf'
import Machine, { strike, type Stroke } from './Machine'
import Books from './Books'
import { version } from './version'
import Plane from './Plane'
import { attachCarriage } from './carriage'
import { editRange, inputStroke } from './composition'
import { impact, amendInk } from './impression'
import { strikeBar } from './Typebar'

const empty:Sheet={id:'start',body:'',title:'',updated:0,rev:0,archived:false}
const formatTime=new Intl.DateTimeFormat('de-DE',{day:'numeric', month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})
type Panel='list'|'more'|'status'|'name'|'books'|'design'|null
const maxChars=250000
const status={
  temporary:{icon:CloudOff,label:'Ohne Speichern'},
  loading:{icon:LoaderCircle,label:'Lade Texte …'},
  auth:{icon:CloudOff,label:'Anmeldung prüfen'},
  error:{icon:CircleAlert,label:'Nicht gespeichert'},
  local:{icon:HardDrive,label:'Auf diesem Gerät'},
  saving:{icon:CloudUpload,label:'Speichere …'},
  saved:{icon:CloudCheck,label:'Gespeichert'}
}
function desktop(){return matchMedia('(hover: hover) and (pointer: fine)').matches}
function exportTxt(s:Sheet){
  const link=document.createElement('a')
  link.download=(nameOf(s).replace(/[<>:"/\\|?*\x00-\x1f]/g,'-')||'Mein Text')+'.txt'
  link.href=URL.createObjectURL(new Blob(['\uFEFF',s.body],{type:'text/plain;charset=utf-8'}))
  document.body.appendChild(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
export default function Desk({scope,cloud,temporary=false}:{scope:string,cloud:boolean,temporary?:boolean}) {
  const storage=useRef<Shelf|null>(null)
  const editor=useRef<HTMLTextAreaElement>(null)
  const dialog=useRef<HTMLDialogElement>(null)
  const paper=useRef<HTMLElement>(null)
  const carriage=useRef<ReturnType<typeof attachCarriage>|null>(null)
  const audible=useRef(true)
  const [,redraw]=useReducer(v=>v+1,0)
  const [sound,setSound]=useState(true)
  const [panel,setPanel]=useState<Panel>(null)
  const [archive,setArchive]=useState(false)
  const [zoom,setZoom]=useState(0)
  const [strength,setStrength]=useState(1)
  const sensor=useRef<number|undefined>(undefined)
  const [mode,setMode]=useState<'normal'|'keys'|'focus'>('normal')
  const [soft,setSoft]=useState(false)
  const [shift,setShift]=useState(false)
  const [locked,setLocked]=useState(false)
  const [message,setMessage]=useState('')
  const [newName,setNewName]=useState('')
  const [feed,setFeed]=useState(false)
  const shelf=storage.current
  const story=shelf?.active||empty
  const state=temporary?'temporary':shelf?.state||'loading'
  const {icon:StatusIcon,label}=status[state]
  const words=panel==='more'?(story.body.match(/\S+/gu)||[]).length:0
  const openKeys=mode==='keys'

  useEffect(()=>{
    const book=new Shelf(scope,cloud,()=>{
      if(book.message){setMessage(book.message);book.message=''}
      redraw()
    })
    storage.current=book
    book.init()
    audible.current=readPref('klang')!=='nein'
    setSound(audible.current)
    setZoom(Math.min(3,Math.max(-1,Number(readPref('groesse'))||0)))
    const setting=readPref('anschlag')
    if(setting==='0'||setting==='2')setStrength(Number(setting))
    // A history navigation can restore an entire DOM and JS heap from bfcache.
    function restored(e:PageTransitionEvent){
      if(temporary && e.persisted)window.location.reload()
    }
    const flush=()=>void book.flush(true)
    const refresh=()=>void book.refresh()
    const visible=()=>document.hidden?flush():refresh()
    window.addEventListener('online',refresh)
    window.addEventListener('focus',refresh)
    document.addEventListener('visibilitychange',visible)
    window.addEventListener('pagehide',flush)
    window.addEventListener('pageshow',restored)
    return ()=>{
      book.stop()
      window.removeEventListener('online',refresh)
      window.removeEventListener('focus',refresh)
      document.removeEventListener('visibilitychange',visible)
      window.removeEventListener('pagehide',flush)
      window.removeEventListener('pageshow',restored)
    }
  },[scope,cloud,temporary])
  useEffect(()=>{
    const viewport=window.visualViewport
    let largest=window.innerHeight
    function resize(){
      const height=viewport?.height||window.innerHeight
      if(viewport && viewport.scale!==1)return
      largest=Math.max(largest,window.innerHeight)
      const typing=(!desktop()||!!(viewport&&height<window.innerHeight-135)) && height<largest-135 && (document.activeElement===editor.current || document.activeElement?.tagName==='INPUT')
      setSoft(typing)
      document.documentElement.style.setProperty('--view',height+'px')
      document.documentElement.style.setProperty('--offset',(viewport?.offsetTop||0)+'px')
    }
    const changed=()=>{largest=window.innerHeight;resize()}
    resize()
    viewport?.addEventListener('resize',resize)
    viewport?.addEventListener('scroll',resize)
    window.addEventListener('resize',resize)
    window.addEventListener('orientationchange',changed)
    document.addEventListener('focusin',resize)
    document.addEventListener('focusout',resize)
    return ()=>{
      viewport?.removeEventListener('resize',resize)
      viewport?.removeEventListener('scroll',resize)
      window.removeEventListener('resize',resize)
      window.removeEventListener('orientationchange',changed)
      document.removeEventListener('focusin',resize)
      document.removeEventListener('focusout',resize)
    }
  },[])
  useEffect(()=>{
    if(!message)return
    const t=setTimeout(()=>setMessage(''),4600)
    return ()=>clearTimeout(t)
  },[message])
  useLayoutEffect(()=>{
    const field=editor.current
    if(!field||!storage.current)return
    if(field.value!==story.body){
      field.value=story.body
      carriage.current?.move(false,true)
    }
  },[story.id,story.body])
  useLayoutEffect(()=>{
    const field=editor.current
    if(!field||story.id==='start')return
    if(desktop()&&!dialog.current?.open)field.focus({preventScroll:true})
    field.setSelectionRange(field.value.length,field.value.length)
    field.scrollTop=field.scrollHeight
    const action=attachCarriage(field,()=>{if(audible.current)window.Klang?.bell()},()=>storage.current?.active.ink)
    carriage.current=action
    return ()=>{action.dispose();carriage.current=null}
  },[story.id])
  useEffect(()=>{
    const dlg=dialog.current
    if(panel){
      if(!dlg?.open)dlg?.showModal()
      if(dlg)dlg.scrollTop=0
    }else if(dlg?.open)dlg?.close()
  },[panel])
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(dialog.current?.open || e.isComposing)return
      if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='s'){
        e.preventDefault();void storage.current?.flush()
        if(temporary||storage.current?.state==='error'||storage.current?.state==='auth')setPanel('status')
        return
      }
      if(e.key==='Escape'){setMode('normal');return}
      if(e.metaKey||e.ctrlKey||e.altKey||e.key.length!==1||document.activeElement===editor.current)return
      if(e.key===' ' && document.activeElement?.tagName==='BUTTON')return
      editor.current?.focus({preventScroll:true})
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[])
  function openPanel(which:Panel){
    if(which==='list'||which==='books'){setArchive(false);void shelf?.refresh()}
    if(which==='name')setNewName(story.title)
    setPanel(which)
  }
  const focusPaper=useCallback(()=>{
    if(desktop())editor.current?.focus({preventScroll:true})
  },[])
  function closePanel(){
    dialog.current?.close();setPanel(null);focusPaper()
  }
  function switchTo(s?:Sheet) {
    if(!s && !story.body&&!story.title&&!story.rev){
      if(editor.current)nativeMode(editor.current)
      editor.current?.focus({preventScroll:true})
      return
    }
    if(sound)window.Klang?.unlock()
    void shelf?.flush()
    closePanel()
    setFeed(true)
    setTimeout(()=>setFeed(false),440)
    shelf?.pick(s)
    setShift(false);setLocked(false)
    if(sound)window.Klang?.key('return')
  }
  function changeZoom(n:number){
    const value=Math.min(3,Math.max(-1,zoom+n))
    pref('groesse',String(value));setZoom(value)
  }
  function toggleSound(){
    const next=!sound
    audible.current=next
    setSound(next);pref('klang',next?'ja':'nein')
    if(next){window.Klang?.unlock();window.Klang?.key('letter')}else window.Klang?.stop()
    focusPaper()
  }
  function tap(kind:Stroke,char:string,power=.55){
    if(sound)window.Klang?.key(kind,power,char)
    strike(char)
    if(kind==='letter')strikeBar(char,power)
  }
  function onWrite(e:FormEvent<HTMLTextAreaElement>){
    const el=e.currentTarget, native=e.nativeEvent as InputEvent
    const body=el.value, book=storage.current
    if(!book || book.active.body===body)return
    if(body.length>=maxChars)setMessage('Das Blatt ist voll. Öffne ein neues Blatt zum Weiterschreiben.')
    const before=book.active.body
    const range=editRange(before,body,el.selectionStart)
    const stroke=inputStroke(before,body,el.selectionStart,native,range)
    const power=impact(strength,sensor.current)
    const stamp=stroke?.kind==='letter'
    const ink=amendInk(before,book.active.ink,body,el.selectionStart,stamp?power:undefined,range)
    book.change({body,ink})
    const typing=!!stroke && stroke.kind!=='backspace'
    const advance=carriage.current?.move(typing,false,stamp?56-14*power:0)
    if(!stroke)return
    tap(stroke.kind,stroke.ch,power)
    if(advance && stroke.kind!=='return' && sound)window.Klang?.key('return')
    if(el.selectionStart===body.length)el.scrollTop=el.scrollHeight
  }
  const keyPress=useCallback((key:string,pressure?:number)=>{
    const el=editor.current
    if(!el || !shelf)return
    if(sound)window.Klang?.unlock()
    if(key==='⇧'){setShift(!shift);return}
    if(key==='⇪'){setLocked(!locked);return}
    if(key!=='↵' && !openKeys && !matchMedia('(max-width:605px) and (min-height:685px)').matches)setMode('keys')
    const val=key==='↵'?'\n':key==='⇥'?'    ':key
    if(val!=='⌫' && el.value.length-(el.selectionEnd-el.selectionStart)+val.length>maxChars){
      setMessage('Das Blatt ist voll. Du kannst ein neues Blatt einlegen.');return
    }
    if(!desktop() && !soft)el.inputMode='none'
    el.focus({preventScroll:true})
    // Native editing keeps the physical keyboard's undo stack and selection.
    const before=el.value
    const range=[el.selectionStart,el.selectionEnd]
    if(key==='⌫' && el.selectionEnd===0){if(sound)window.Klang?.key('backspace');strike('⌫');return}
    sensor.current=pressure
    try{document.execCommand(key==='⌫'?'delete':'insertText',false,key==='⌫'?'':val)}catch{}
    if(el.value===before && el.selectionStart===range[0] && el.selectionEnd===range[1] && before===shelf.active.body){
      const a=el.selectionStart,b=el.selectionEnd
      const start=key==='⌫' && a===b ? a-(Array.from(el.value.slice(0,a)).pop()?.length||0):a
      el.setRangeText(key==='⌫'?'':val,Math.max(0,start),b,'end')
      el.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:key==='⌫'?'deleteContentBackward':'insertText'}))
    }
    sensor.current=undefined
    if(el.selectionStart===el.value.length)el.scrollTop=el.scrollHeight
    setShift(false)
  },[shelf,sound,soft,openKeys,shift,locked])
  function nativeMode(el:HTMLTextAreaElement){
    if(el.inputMode==='none'){
      el.blur()
      el.inputMode='text'
    }
    if(sound)window.Klang?.unlock()
  }
  const keys=useCallback(()=>{setMode(m=>m==='keys'?'normal':'keys');focusPaper()},[focusPaper])
  function toggleFocus(){setMode(mode==='focus'?'normal':'focus');focusPaper()}
  function print(){closePanel();setTimeout(()=>window.print(),120)}
  const hint=temporary?'Hier kannst du ausprobieren, schreiben und Bücher gestalten. Beim Neuladen oder Schließen verschwinden deine Texte und Einbände. Klimper überträgt deine Eingaben nicht. Wenn du etwas behalten möchtest, kannst du es vorher kopieren oder drucken.':
    state==='auth'?'Der Abgleich ist angehalten. Deine Änderungen bleiben in diesem Browser. Lade die Seite neu und melde dich bei Bedarf wieder mit demselben Konto an. Du kannst deinen Text vorher als Datei sichern.':
    state==='error'?'Mindestens ein Text konnte nicht vollständig gesichert werden. Lade die betroffenen Texte als Datei herunter, bevor du dieses Fenster schließt.':
    state==='local'?(cloud?'Dein Text ist in diesem Browser gesichert. Wenn die Verbindung wieder da ist, gleichen wir ihn automatisch ab.':'Diese Ausgabe speichert in diesem Browser auf diesem Gerät. Wenn du Browserdaten löschst oder die Programmdatei verschiebst, können Texte verloren gehen. Sichere wichtige Texte zusätzlich als Datei.'):
    state==='saved'?'Deine Texte werden beim Schreiben automatisch gesichert. Auf einem anderen Gerät findest du sie mit demselben Konto unter „Meine Texte“.':
    state==='saving'?'Dein Text wird gerade gesichert. Warte vor dem Gerätewechsel auf das Häkchen.':'Deine Texte werden geladen.'
  const dateText=(s:Sheet)=>formatTime.format(new Date(s.updated))
  const list=shelf?.list(archive)??[]
  const inBooks=panel==='books'||panel==='design'
  const title=panel==='list'?(archive?'Archiv':'Meine Texte'):panel==='more'?'Mein Blatt':panel==='name'?'Titel ändern':label
  return <>
    <main className={['app',mode,soft?'soft':'',temporary?'demo':''].join(' ')} style={{'--magnification':1+zoom*.1} as React.CSSProperties}>
      <header className="top">
        <h1 className="logo" title="Klimper – Meine Schreibmaschine">
          <span className="mark" aria-hidden="true"/>Klimper
          <svg width="20" height="22" viewBox="0 0 20 22" fill="none" stroke="#dc8152" strokeWidth="2.7" strokeLinecap="round" aria-hidden="true"><path d="M3 9 5 2m4 10 7-6m-5 12 7-1"/></svg>
          {temporary&&<small>Ohne Speichern</small>}
        </h1>
        <div className="actions">
          <button className="pill library" onClick={()=>openPanel('list')} aria-label="Meine Texte"><FolderOpen/><span>Meine Texte</span></button>
          <button className="pill library booksButton" onClick={()=>openPanel('books')} aria-label="Bücherregal" title="Bücherregal"><LibraryBig/><span>Bücherregal</span></button>
          <button className="pill fresh" onClick={()=>switchTo()} aria-label="Neues Blatt"><Plus/><span>Neues Blatt</span></button>
        </div>
        <div className="tools">
          <button className={'save '+state} onClick={()=>openPanel('status')} title={label} aria-label={label}><StatusIcon/><span>{label}</span></button>
          <i/>
          <button className="round sound" title={sound?'Ton ausschalten':'Ton einschalten'} aria-label={sound?'Ton ausschalten':'Ton einschalten'} aria-pressed={sound} onClick={toggleSound}>{sound?<Volume2/>:<VolumeX/>}</button>
          <button className="round expand" title={mode==='focus'?'Schreibmaschine zeigen':'Blatt vergrößern'} aria-label={mode==='focus'?'Schreibmaschine zeigen':'Blatt vergrößern'} aria-pressed={mode==='focus'} onClick={toggleFocus}>{mode==='focus'?<Minimize/>:<Maximize/>}</button>
          <button className="round more" aria-label="Mehr" title="Mehr" onClick={()=>openPanel('more')}><Ellipsis/></button>
        </div>
      </header>
      <section className="table" aria-label="Schreibtisch">
        <article className={'paper '+(feed?'feed':'')} ref={paper}
          onClick={e=>{if(e.target!==editor.current){if(editor.current)nativeMode(editor.current);editor.current?.focus({preventScroll:true})}}}>
          {!story.body&&<Plane/>}
          <div className={'writing '+(!story.body?'empty':'')}>
            {!story.body&&<div aria-hidden="true" className="prompt">Es war einmal …</div>}
            <textarea aria-label="Dein Text" key={story.id} ref={editor} defaultValue={story.body} spellCheck={false} autoCorrect="off" autoCapitalize="sentences" autoComplete="off" maxLength={maxChars} readOnly={!shelf}
              onPointerDown={e=>nativeMode(e.currentTarget)} onKeyDown={()=>{if(sound)window.Klang?.unlock()}} onInput={onWrite} onBlur={()=>{void storage.current?.flush()}}/>
          </div>
          <div className="bend" aria-hidden="true"/>
        </article>
        <Machine press={keyPress} open={openKeys} changeView={keys} shift={shift} locked={locked}/>
        {state==='auth'&&!message&&<div className="notice" role="status"><button onClick={()=>openPanel('status')}>Abgleich pausiert · Anmeldung prüfen</button></div>}
        {(message || state==='error')&&<div className="notice" role="status">{state==='error'?<button onClick={()=>openPanel('status')}>Speichern fehlgeschlagen · Text retten</button>:message}</div>}
      </section>
      <dialog className={inBooks?'bookDialog':''} ref={dialog} aria-labelledby="dialog-title" onCancel={()=>setPanel(null)}
        onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel()}}}>
        {inBooks&&shelf?<Books temporary={temporary} shelf={shelf} direct={panel==='design'} close={closePanel} write={switchTo}/>:<div className="heading"><h2 id="dialog-title">{title}</h2><button className="round" onClick={closePanel} aria-label="Schließen"><X/></button></div>}
        {panel==='list'&&<>
          {temporary&&<p className="sessionNote">Deine Texte bleiben bis zum Neuladen oder Schließen hier.</p>}
          <div className="shelf">
            {list.length===0&&<div className="nothing"><Folder size={40}/><p>{archive?'Hier liegen noch keine Texte.':'Sobald du schreibst, findest du deinen Text hier.'}</p></div>}
            {list.map(s=><div key={s.id} className={'doc '+(s.id===story.id?'selected':'')}>
              <button className="pick" onClick={()=>{if(archive)shelf?.change({archived:false},s);switchTo({...s,archived:false})}}>
                <FileText/><span><strong>{nameOf(s)}</strong><small>{dateText(s)}{s.id===story.id?' · geöffnet':''}</small></span>
              </button>
              <button className="round" title={archive?'Zurückholen':'Ins Archiv legen'} aria-label={(archive?'Zurückholen – ':'Ins Archiv legen – ')+nameOf(s)} onClick={()=>shelf?.change({archived:!archive},s)}>{archive?<ArchiveRestore/>:<Archive/>}</button>
            </div>)}
          </div>
          <div className="row foot"><button className="link" onClick={()=>setArchive(!archive)}>{archive?<FolderOpen/>:<Archive/>}{archive?'Meine Texte':'Archiv'}</button>
          <button className="pill fresh" onClick={()=>{closePanel();switchTo()}}><Plus/>Neues Blatt</button></div>
        </>}
        {panel==='more'&&<>
          <div className="info"><p>{words} {words===1?'Wort':'Wörter'} · {story.body.length} Zeichen</p><p>Klimper {version}</p></div>
          <button className="option" onClick={()=>openPanel('design')}><Palette/>{story.cover?'Einband ändern':'Buch gestalten'}</button>
          <button className="option" onClick={()=>openPanel('name')}><PencilLine/>Titel ändern</button>
          <div className="row size"><span>Ansicht · 12 pt</span><button className="round" aria-label="Kleiner" disabled={zoom<=-1} onClick={()=>changeZoom(-1)}><Minus/></button><span>{100+zoom*10} %</span><button className="round" aria-label="Größer" disabled={zoom>=3} onClick={()=>changeZoom(1)}><Plus/></button></div>
          <div className="strength" role="group" aria-label="Anschlag">
            <span>Anschlag</span><div>{['Sanft','Normal','Kräftig'].map((name,n)=>
              <button key={name} aria-pressed={strength===n} onClick={()=>{setStrength(n);pref('anschlag',String(n))}}>{name}</button>)}</div>
          </div>
          <button className="option smallOnly" onClick={()=>{closePanel();toggleFocus()}}>{mode==='focus'?<Minimize/>:<Maximize/>}{mode==='focus'?'Schreibmaschine zeigen':'Blatt vergrößern'}</button>
          <button className="option showKeys" onClick={()=>{closePanel();keys()}}><Keyboard/>{openKeys?'Tastatur absenken':'Alle Tasten zeigen'}</button>
          {!temporary&&<button className="option" disabled={!story.body} onClick={()=>exportTxt(story)}><Download/>Als Textdatei sichern</button>}
          <button className="option" disabled={!story.body} onClick={print}><Printer/>Drucken</button>
        </>}
        {panel==='name'&&<form autoComplete="off" onSubmit={e=>{e.preventDefault();shelf?.change({title:newName.trim()});closePanel()}}>
          <label htmlFor="titlefield">Titel unter „Meine Texte“</label>
          <input id="titlefield" maxLength={120} value={newName} placeholder="Erste Zeile verwenden" onChange={e=>setNewName(e.target.value)}/>
          <p>Ohne eigenen Titel nehmen wir die erste Zeile.</p>
          <button className="pill fresh" type="submit"><Check/>Fertig</button>
        </form>}
        {panel==='status'&&<div className="statusContent">
          <p>{hint}</p>
          {state==='auth'&&<button className="option" onClick={()=>window.location.reload()}><CloudOff/>Seite neu laden</button>}
          {state==='local' && cloud&&<button className="option" onClick={()=>void shelf?.refresh()}><CloudOff/>Erneut versuchen</button>}
          {temporary?null:state==='error'?shelf?.problems.map(d=><button key={d.id} className="option rescue" onClick={()=>exportTxt(d)}><Download/>{nameOf(d)}</button>):
            <button className="option" disabled={!story.body} onClick={()=>exportTxt(story)}><Download/>Als Textdatei sichern</button>}
        </div>}
      </dialog>
    </main>
    <div className="print" aria-hidden="true"/>
  </>
}

// Bundle two self-contained editions without server app or identity code.
import { readFileSync as read, writeFileSync as write, readdirSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { build } from 'esbuild'
import { version } from '../app/version.ts'

const [offline='Klimper.html',demo]=process.argv.slice(2)
const src=path=>read(path,'utf8')
function data(file){
  const t={webp:'image/webp',woff2:'font/woff2',svg:'image/svg+xml'}[file.split('.').pop()]
  if(!t)throw Error('Missing media type for '+file)
  return 'data:'+t+';base64,'+read('public/'+file).toString('base64')
}
const css=['app/globals.css','app/typebar.css','app/alignment.css','app/paper.css'].map(src).join('\n')
  .replace(/url\(['"]?\/([^'")]+)['"]?\)/g,(_,file)=>'url("'+data(file)+'")')
const copyrights=[src('LICENSE'),
  ...readdirSync('public/fonts').filter(f=>f.endsWith('.txt')).map(f=>src('public/fonts/'+f)),
  ...['lucide-react','react','react-dom','scheduler'].map(f=>src('node_modules/'+f+'/LICENSE'))].join('\n\n')

// Replace the implementation at build time so the demo cannot load saved texts.
const volatileShelf={
  name:'volatile-shelf',
  setup(builder){
    builder.onResolve({filter:/^\.\/shelf$/},()=>({path:resolve('app/volatile.ts')}))
  }
}

async function edition(destination,temporary){
  const desk=temporary?'<Desk temporary={true} scope="demo" cloud={false}/>':'<Desk scope="offline" cloud={false}/>'
  const compiled=await build({
    stdin:{contents:`
      import {createRoot} from 'react-dom/client'
      import Desk from './app/Desk'
      createRoot(document.querySelector('#root')).render(${desk})
    `,loader:'tsx',resolveDir:process.cwd()},
    plugins:temporary?[volatileShelf]:[],
    define:{'process.env.NODE_ENV':'"production"'},bundle:true,minify:true,legalComments:'inline',
    write:false,jsx:'automatic',platform:'browser',format:'iife',target:'es2020'
  })
  const script=compiled.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
  const page=`<!DOCTYPE html>
<html lang="de"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,interactive-widget=resizes-content">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; form-action 'none'">
<meta name="application-version" content="${version}">
<title>Klimper ${version} – Meine Schreibmaschine · ${temporary?'Demo ohne automatisches Speichern':'Lokale Ausgabe'}</title><link rel="icon" href="${data('favicon.svg')}">
<style>${css}</style></head>
<body><div id="root"></div><noscript>Bitte öffne diese Datei in einem Browser mit JavaScript.</noscript>
<script>${src('public/klang.js')}</script><script>${script}</script>
<!-- ${copyrights.replaceAll('--','–')} -->
</body></html>`
  mkdirSync(dirname(destination),{recursive:true})
  write(destination,page)
}
await edition(offline,false)
if(demo)await edition(demo,true)

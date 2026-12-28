// Bundle a self-contained, account-free edition. No server app or identity code is used.
import { readFileSync as read, writeFileSync as write, readdirSync } from 'node:fs'
import { build } from 'esbuild'
const destination=process.argv[2]||'Klimper.html'
const src=path=>read(path,'utf8')
function data(file){
  const t={webp:'image/webp',woff2:'font/woff2',svg:'image/svg+xml'}[file.split('.').pop()]
  if(!t)throw Error('Missing media type for '+file)
  return 'data:'+t+';base64,'+read('public/'+file).toString('base64')
}
const css=src('app/globals.css').replace(/url\(['"]?\/([^'")]+)['"]?\)/g,(_,file)=>'url("'+data(file)+'")')
const compiled=await build({stdin:{contents:`
  import {createRoot} from 'react-dom/client'
  import Desk from './app/Desk'
  createRoot(document.querySelector('#root')).render(<Desk scope="offline" cloud={false}/>)
`,loader:'tsx',resolveDir:process.cwd()},define:{'process.env.NODE_ENV':'"production"'},bundle:true,minify:true,legalComments:'inline',write:false,jsx:'automatic',platform:'browser',format:'iife',target:'es2020'})
const script=compiled.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const copyrights=[...readdirSync('public/fonts').filter(f=>f.endsWith('.txt')).map(f=>src('public/fonts/'+f)),
  ...['lucide-react','react','react-dom','scheduler'].map(f=>src('node_modules/'+f+'/LICENSE'))].join('\n\n')
const page=`<!DOCTYPE html>
<html lang="de"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,interactive-widget=resizes-content">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'">
<title>Klimper – Meine Schreibmaschine · Lokale Ausgabe</title><link rel="icon" href="${data('favicon.svg')}">
<style>${css}</style></head>
<body><div id="root"></div><noscript>Bitte öffne diese Datei in einem Browser mit JavaScript.</noscript>
<script>${src('public/klang.js')}</script><script>${script}</script>
<!-- ${copyrights.replaceAll('--','–')} -->
</body></html>`
write(destination,page)

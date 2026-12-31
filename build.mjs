/* Deterministic single-file distribution. No project state or network access. */
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const read=file=>readFileSync(new URL('./docs/'+file,import.meta.url),'utf8').replace(/\r\n?/g,'\n')
const integrity=body=>"'sha256-"+createHash('sha256').update(body).digest('base64')+"'"
const js=['engine','examples','report','ui','local'].map(name=>read(name+'.js')).join('\n;\n')
const css=read('style.css')
if(/<\/script/i.test(js)||/<\/style/i.test(css))throw Error('Unexpected HTML terminator')
const icon='data:image/svg+xml;base64,'+Buffer.from(read('mark.svg')).toString('base64')
const script=js.replace('src="mark.svg"',()=> 'src="'+icon+'"')
const html=read('index.html').replace(/  <script defer .+\n/g,'')
  .replace('href="mark.svg"',()=> 'href="'+icon+'"')
  .replace('  <link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
  .replace("style-src 'self'; script-src 'self'; img-src 'self'",()=>
    'style-src '+integrity(css)+'; script-src '+integrity(script)+'; img-src data:')
  .replace('</body>',()=>'<script>'+script+'</script>\n</body>')
writeFileSync(process.argv[2]||'Session-Memory.html',html,{flag:'wx'})

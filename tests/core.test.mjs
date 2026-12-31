import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import '../docs/engine.js'
import '../docs/examples.js'
import '../docs/report.js'
const M=globalThis.Megamozg, R=globalThis.ReviewReport, E=globalThis.Examples
const example=()=>E.build(false,0,7)
const model=()=>M.analyze(example())
const vote={kind:'reported',source:0,note:'The client said they were not ready.',reason:'Test reviewer checked the wording.'}
for(const ru of [false,true]){
  test('All 24 examples · '+(ru?'RU':'EN'),async()=>{
    const models=await E.create(ru)
    assert.equal(models.length,24)
    assert.equal(models.flatMap(m=>m.rows).length,146)
    assert.equal(models.flatMap(m=>m.pairs).length,75)
    assert.equal(models.flatMap(m=>m.rows).filter(r=>r.flags.length).length,54)
    const entries=payload=>payload.rows.flatMap(r=>r.sources.filter(Boolean)).length
    assert.equal(entries(R.promptData(models[0])),23)
    assert.equal(entries(R.promptData(models[0],3,5)),9)
    for(const m of models){
      const n=m.raw.sources.length
      assert.equal(m.pairs.length,n*(n-1)/2)
      assert.equal(m.rows.length,m.raw.id==='A-8'?8:6)
      assert.equal(m.raw.example,true)
      assert.deepEqual(M.decisions(await M.unpack(await M.pack(m))),M.decisions(m))
      for(const row of m.rows)for(const [i,c] of row.cells.entries())if(c){
        const file=m.raw.sources[i].text.split('\n')
        assert.ok(file.slice(c.first-1,c.last).join(' ').includes(c.body))
      }
    }
    const [m]=models
    assert.deepEqual(m.rows[3].flags,['negation'])
    assert.deepEqual(m.rows[5].flags,['number'])
    assert.deepEqual(m.rows[6].flags,['gap'])
    assert.deepEqual(m.rows[7].flags,['speaker'])
    assert.equal(m.rows[6].cells[0],null)
    assert.equal(m.decisions.has(3),false)
    assert.equal(m.pairs.length,3)
    assert.equal(models[16].pairs.length,6)
    assert.equal(M.search(models,'A',ru?'конверт':'envelope').length,2)
    assert.equal(M.search(models,'B',ru?'конверт':'envelope').length,0)
    const summary=R.markdown(m,ru)
    assert.match(summary,ru?/Все расшифровки вымышлены|вымышлены/:/Fictional/)
    assert.ok(summary.includes('Fathom ↔ Zoom'))
    assert.ok(summary.includes('GPT ↔ Fathom'))
    assert.ok(summary.includes('GPT ↔ Zoom'))
  })
}
for(const n of [1,2,3,4,5,8,12]){
  test(n+' sources · enumerate all unique unordered pairs',async()=>{
    const sources=Array.from({length:n},(_,i)=>({name:'S'+i,text:'00:10 A: Hello '+i}))
    const m=await M.analyze({...example(),sources})
    assert.equal(new Set(m.pairs.map(p=>p.a+'-'+p.b)).size,n*(n-1)/2)
    assert.equal(m.rows[0].cells.length,n)
  })
}
test('Timed speakers, subtitle cues and line numbers',()=>{
  assert.deepEqual(M.parse('1\r\n00:00:03,400 --> 00:00:05,200\r\nA: first\r\nline\r\n')[0],
    {first:3,last:4,at:3.4,end:5.2,role:'A',body:'first line'})
  assert.equal(M.parse('WEBVTT\n\nc2\n00:03.000 --> 00:04.000 align:start\n<v A>One</v>')[0].role,'A')
  assert.equal(M.parse('Client 10:00\nI can.')[0].last,2)
  assert.equal(M.parse('[01:03:20] C: Good.')[0].at,3800)
  assert.equal(M.parse('00:35 Hello')[0].role,'')
})
for(const invalid of ['','WEBVTT\n','random unmarked prose','00:80 T: Hello','00:25 T: A\n00:04 T: B','00:08 --> 00:02\ntext','00:04 --> 00:09\n']){
  test('Reject empty, untimed or malformed input '+JSON.stringify(invalid),()=>assert.throws(()=>M.parse(invalid)))
}
test('Offset alignment, gaps, no priority for first source',async()=>{
  const m=await M.analyze({...example(),sources:[
    {name:'one',text:'00:06 A: Start\n00:16 A: End'},
    {name:'two',text:'00:16 A: Start\n00:20 A: Middle\n00:26 A: End',offset:-10,partial:true}
  ]})
  assert.equal(m.rows.length,3)
  assert.equal(m.rows[1].cells[0],null)
  assert.equal(m.rows[1].cells[1].body,'Middle')
  assert.deepEqual(m.pairs,[{a:0,b:1,overlap:2,differences:0,gaps:1,partial:true}])
})
test('Duplicate text and fragments remain visible',async()=>{
  const m=await M.analyze({...example(),sources:['one','two'].map(name=>({name,text:'00:00 A: Yes',partial:true}))})
  assert.equal(m.duplicate,true)
  assert.equal(m.noFull,true)
  assert.match(R.markdown(m),/Only fragments/)
})
for(const [a,b,flag] of [
  ['It is ready','It is not ready','negation'],['I will go','I might go','modality'],
  ['Два раза','Три раза','number'],['Уже можно','Уже можно?','question'],
  ['Он уже ушёл','Он ушёл','wording'],["I can't","I can",'negation'],['Мы не придём','Мы придём','negation']
])test('Flag '+flag+' · '+a,()=>assert.ok(M.difference({role:'X',body:a},{role:'X',body:b}).includes(flag)))
test('Unknown role and both-sides-missing are distinct',()=>{
  assert.deepEqual(M.difference(null,null),[])
  assert.deepEqual(M.difference({role:'',body:'x'},{role:'P',body:'x'}),['unknown'])
  assert.deepEqual(M.difference({role:'X',body:'Ёлка'},{role:'X',body:'елка.'}),[])
})
test('Different meeting binding and duplicate labels stop comparison',async()=>{
  for(const field of ['client','session','date']){
    const raw=example();raw.sources[2][field]='other'
    await assert.rejects(M.analyze(raw),/identity/)
  }
  const raw=example();raw.sources[2].name=' gPt '
  await assert.rejects(M.analyze(raw),/duplicate/)
  await assert.rejects(M.analyze({...raw,sources:[]}),/sources/)
})
test('Impossible or unsupported evidence cannot be cited',async()=>{
  const m=await model()
  assert.throws(()=>M.decide(m,3,{...vote,reason:''}),/text/)
  assert.throws(()=>M.decide(m,6,vote),/anchor/)
  assert.throws(()=>M.decide(m,3,{...vote,source:8}),/anchor/)
  assert.throws(()=>M.decide(m,3,{...vote,source:null}),/anchor/)
  assert.throws(()=>M.decide(m,3,{...vote,kind:'unresolved'}),/anchor/)
  assert.throws(()=>M.decide(m,3,{...vote,kind:'guess'}),/kind/)
  assert.throws(()=>{m.raw.sources[0].text='invalid'})
})
test('No vote, explicit uncertainty, independent summary reset',async()=>{
  const m=await model()
  assert.equal(m.decisions.size,0)
  assert.throws(()=>M.compareSummary(m,'consistent','checked'))
  M.decide(m,3,{source:null,kind:'unresolved',note:'Check the recording'})
  assert.equal(m.decisions.get(3).evidence,null)
  M.compareSummary(m,'conflict','Summary overstates intent.')
  assert.equal((await M.unpack(await M.pack(m))).summaryCheck.status,'conflict')
  M.decide(m,3,vote)
  assert.equal(m.summaryCheck,null)
  assert.equal(m.decisions.get(3).evidence.first,4)
})
for(const field of ['raw','summary','evidence','note','checksum','identity','offset']){
  test('Reject edited archive · '+field,async()=>{
    const m=await model()
    M.decide(m,3,vote)
    const file=structuredClone(await M.pack(m))
    if(field==='raw')file.raw.sources[0].text+='!'
    if(field==='summary')file.raw.summary+='!'
    if(field==='evidence')file.decisions[0].evidence.body='Yes'
    if(field==='note')file.decisions[0].note='Yes'
    if(field==='checksum')file.checksum='wrong'
    if(field==='identity')file.raw.client='Other'
    if(field==='offset')file.raw.sources[1].offset=30
    await assert.rejects(M.unpack(file),/stale|anchor|checksum/)
  })
}
test('Draft adapter can only add unverified suggestions to its revision',async()=>{
  const m=await model(),data={revision:m.revision,proposals:[{index:3,note:'Check this?',kind:'agreement'}]}
  assert.equal(R.proposals(m,data).get(3),'Check this?')
  assert.equal(m.decisions.size,0)
  assert.throws(()=>R.proposals(m,{...data,revision:'different'}))
  assert.throws(()=>R.proposals(m,{...data,proposals:data.proposals.concat(data.proposals)}))
  assert.ok(!Object.hasOwn(R.promptData(m),'client'))
})
test('CLI refuses proposal upload without explicit option',()=>{
  const r=spawnSync(process.execPath,['cli.mjs','proposals','tests/fixture.sample','en','unused'],{encoding:'utf8'})
  assert.equal(r.status,1)
  assert.match(r.stderr,/consent/)
})
for(const ru of [false,true]){
  test('Manual chat excerpt limits context and omits metadata · '+(ru?'RU':'EN'),async()=>{
    const m=(await E.create(ru))[0]
    const text=R.chatPrompt(m,3,ru)
    assert.ok(text.includes(ru?'ВЫБРАНО':'SELECTED'))
    assert.equal(text.split(ru?'Источник ':'Source ').length-1,9)
    for(const row of m.rows){
      const cue=row.cells.find(Boolean)
      assert.equal(text.includes(cue.body),[2,3,4].includes(row.index))
    }
    for(const field of [m.revision,m.raw.summary,m.raw.title,m.raw.date,'GPT','Fathom','Zoom'])
      assert.ok(!text.includes(field))
    assert.ok(!R.chatPrompt(m,0,ru).includes(m.rows[2].cells[0].body))
    assert.ok(!R.chatPrompt(m,7,ru).includes(m.rows[5].cells[0].body))
    assert.throws(()=>R.chatPrompt(m,8,ru),/range/)
  })
}
test('Preview is local and keeps global indices and no notes',()=>{
  const mock='globalThis.fetch=()=>{throw Error("unexpected")}'
  const args=['--import','data:text/javascript,'+encodeURIComponent(mock),'cli.mjs','preview','tests/fixture.sample','ru','--rows=2-2']
  const r=spawnSync(process.execPath,args,{encoding:'utf8',env:{...process.env,SM_ENDPOINT:'',SM_MODEL:''}})
  assert.equal(r.status,0,r.stderr)
  const {instruction,input}=JSON.parse(r.stdout)
  assert.match(instruction,/Russian/)
  assert.deepEqual(input.rows.map(r=>r.index),[1])
  assert.deepEqual(Object.keys(input).sort(),['revision','rows'])
  assert.ok(!r.stdout.includes('tickets'))
})
test('Invalid subset never falls back to a full request',async()=>{
  const m=await model()
  for(const bad of [[0,1],[2,1],[1,9],[1,1.5]])assert.throws(()=>R.promptData(m,...bad),/range/)
  for(const option of ['--rows=','--rows=0-2','--rows=2-1','--rows=2-3','--row=1-2']){
    const args=['cli.mjs','proposals','tests/fixture.sample','en','unused',option,'--send-text']
    const r=spawnSync(process.execPath,args,{encoding:'utf8',env:{...process.env,SM_ENDPOINT:''}})
    assert.equal(r.status,1)
    assert.match(r.stderr,/range/)
  }
})
test('API responds only for requested rows and will not resend for an existing output',()=>{
  const mock=`globalThis.fetch=async (url,options)=>{
    const data=JSON.parse(JSON.parse(options.body).messages[1].content)
    if(data.rows.length!==1||data.rows[0].index!==1||options.headers.Authorization!=='Bearer test')
      throw Error('payload')
    return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({proposals:[{index:0,note:'Outside range'}]})}}]})}
  }`
  for(const [path,error] of [['unused',/range/],['tests/fixture.sample',/output already exists/]]){
    const args=['--import','data:text/javascript,'+encodeURIComponent(mock),'cli.mjs','proposals','tests/fixture.sample','en',path,'--rows=2-2','--send-text']
    const r=spawnSync(process.execPath,args,{encoding:'utf8',env:{...process.env,SM_ENDPOINT:'http://127.0.0.1:11434/v1/chat/completions',SM_MODEL:'mock',SM_API_KEY:'test'}})
    assert.equal(r.status,1)
    assert.match(r.stderr,error)
  }
})
test('Remote plain HTTP refused before network access',()=>{
  const args=['cli.mjs','proposals','tests/fixture.sample','ru','unused','--send-text']
  const r=spawnSync(process.execPath,args,{encoding:'utf8',env:{...process.env,SM_ENDPOINT:'http://stub.invalid/api',SM_MODEL:'mock',SM_API_KEY:''}})
  assert.equal(r.status,1)
  assert.match(r.stderr,/endpoint/)
})
test('Front end disallows remote connections and loads local scripts',()=>{
  const html=readFileSync('docs/index.html','utf8')
  assert.match(html,/connect-src 'none'/)
  assert.doesNotMatch(html,/https?:\/\//)
  for(const name of ['ui','engine','report','examples','local']){
    const text=readFileSync('docs/'+name+'.js','utf8')
    assert.doesNotMatch(text,/\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage)\b/)
  }
})


test('CLI sends only projected synthetic text to the mock adapter',async()=>{
  const {mkdtempSync}=await import('node:fs')
  const {tmpdir}=await import('node:os')
  const {join}=await import('node:path')
  const dir=mkdtempSync(join(tmpdir(),'session-memory-'))
  const path=join(dir,'questions.json')
  try{
    const mock=`globalThis.fetch=async (url,options)=>{
      const data=JSON.parse(JSON.parse(options.body).messages[1].content)
      if(url.href!=='https://stub.invalid/api'||options.redirect!=='error'||
         Object.keys(data).sort().join(',')!=='revision,rows'||data.rows[0].sources.length!==3)
         throw new Error('payload')
      return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({proposals:[{index:0,note:'Review the negative.'}]})}}]})}
    }`
    const args=['--import','data:text/javascript,'+encodeURIComponent(mock),'cli.mjs','proposals','tests/fixture.sample','en',path,'--send-text']
    const run=spawnSync(process.execPath,args,{encoding:'utf8',env:{...process.env,SM_API_KEY:'',SM_MODEL:'mock',SM_ENDPOINT:'https://stub.invalid/api'}})
    assert.equal(run.status,0,run.stderr)
    const m=await M.analyze(JSON.parse(readFileSync('tests/fixture.sample','utf8')))
    assert.equal(R.proposals(m,JSON.parse(readFileSync(path,'utf8'))).get(0),'Review the negative.')
    assert.equal(m.decisions.size,0)
  }finally{
    const {unlinkSync,rmdirSync,existsSync}=await import('node:fs')
    if(existsSync(path))unlinkSync(path)
    rmdirSync(dir)
  }
})
test('Transcript text stays literal in Markdown exports',async()=>{
  const raw=example()
  raw.sources[0].text=raw.sources[0].text.replace('the letter on Friday','<tag> [a](url) on Friday')
  const m=await M.analyze(raw)
  const md=R.markdown(m)
  assert.ok(!md.includes('<tag>'))
  assert.ok(!md.includes('[a](url)'))
  assert.match(md,/\\<tag\\>/)
})
test('Summary alone cannot stand in for a transcript',async()=>{
  await assert.rejects(M.analyze({...example(),summary:'Only text',sources:[]}),/sources/)
})
test('Hand-edited sources start a fresh review',async()=>{
  const m=await model()
  M.decide(m,3,vote)
  const altered=structuredClone(m.raw)
  altered.sources[1].text+='\n02:00 C: Another line.'
  const v2=await M.analyze(altered)
  assert.notEqual(m.revision,v2.revision)
  assert.equal(v2.decisions.size,0)
  assert.equal(v2.rows.length,9)
  assert.equal(m.decisions.size,1)
})

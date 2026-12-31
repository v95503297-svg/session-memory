/* MEGAMOZG | Shared, local transcript review engine. No UI or transport. */
'use strict'
globalThis.Megamozg = (() => {
  const schema = 'megamozg/1'
  const kinds = ['reported', 'observation', 'agreement', 'hypothesis', 'unresolved']
  const check = (ok, label) => { if (!ok) throw Error(label) }
  const clean = (value, max, empty = false) => {
    check(typeof value === 'string' && value.length <= max && (empty || value.trim()) &&
      !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u202a-\u202e\u2066-\u2069]/u.test(value), 'text')
    return value
  }
  const fold = value => value.normalize('NFKC').toLowerCase().replaceAll('ё','е')
    .replace(/[’‘]/g,"'").replace(/\s+/gu,' ').trim()
  const words = value => fold(value).match(/[\p{L}\p{N}]+(?:['.,:]\p{N}+|'\p{L}+)?/gu) || []
  const negative = /^(?:не|ни|нет|никогда|нельзя|без|никто|нечего|ничего|никак|not|no|never|none|without|cannot|neither|nobody|nothing|[\p{L}]+n't)$/u
  const numbers = /^(?:\p{N}|zero$|one$|two$|three$|four$|five$|six$|seven$|eight$|nine$|ten$|ноль$|один$|одна$|два$|две$|три$|четыре$|пять$|шесть$|семь$|восемь$|девять$|десять$)/u
  const modality = /^(?:maybe|might|perhaps|could|will|promise|possibly|вероятно|может|возможно|обещаю|подумаю|точно|согласен|согласна)$/u
  const hash = async text => {
    check(globalThis.crypto?.subtle, 'crypto')
    const bytes = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
    return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,'0')).join('')
  }
  function clock(seconds) {
    const n = Math.floor(Math.max(0,seconds))
    return [Math.floor(n/3600), Math.floor(n/60)%60, n%60].map(n=>(''+n).padStart(2,'0')).join(':')
  }
  const time = String.raw`(?:\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?`
  const range = new RegExp('^('+time+')\\s+-->\\s+('+time+')(?:\\s.*)?$')
  const plain = new RegExp('^\\[?('+time+')\\]?\\s*(?:[-–—|]\\s*)?(.+)?$')
  const fathom = new RegExp('^(.{1,70}?)\\s+\\[?('+time+')\\]?\\s*[-–—:]?\\s*(.*)$')
  function secs(value) {
    const parts=value.replace(',','.').split(':').map(Number)
    check(parts.at(-1)<60 && parts.at(-2)<60,'time')
    return parts.reduce((a,b)=>a*60+b,0)
  }
  // Retain original one-based line ranges even after stripping subtitle markup.
  function parse(text, offset = 0) {
    const lines=clean(text,1500000).replace(/^\uFEFF/,'').split(/\r\n?|\n/)
    const cues=[]
    function add(first,last,start,end,value) {
      let body=value.trim().replace(/^<v(?:\.[^ >]+)?\s+([^>]+)>/i,'$1: ')
        .replace(/<\/?(?:b|i|u|c|v|lang)(?:[. ][^>]*)?>/ig,'').trim()
      const speaker=/^([^:]{1,70}):\s+(.+)$/u.exec(body)
      const role=speaker?speaker[1].trim():''
      if (speaker) body=speaker[2].trim()
      check(body.length>0 && body.length<=10000 && cues.length<4000,'cue')
      check((!cues.length || start+offset>=cues.at(-1).at) && (end===null || end>start),'time')
      cues.push({first:first+1,last:last+1,at:start+offset,end:end===null?null:end+offset,role,body})
    }
    for(let i=0;i<lines.length;i++){
      const line=lines[i].trim()
      if(!line || /^WEBVTT(\s|$)/.test(line)) continue
      if(/^(NOTE|STYLE|REGION)(\s|$)/.test(line)) {
        while(lines[i+1]?.trim()) i++
        continue
      }
      if(range.test(lines[i+1]?.trim()||'') && !range.test(line) && !plain.test(line)) continue
      const timed=line.match(range)
      if(timed){
        const first=i+1, parts=[]
        while(lines[i+1]?.trim() && !range.test(lines[i+1].trim())) parts.push(lines[++i].trim())
        check(parts.length,'cue')
        add(first,i,secs(timed[1]),secs(timed[2]),parts.join(' '))
        continue
      }
      check(!line.includes('-->'),'time')
      const p=line.match(plain), f=p?null:line.match(fathom)
      check(p||f,'format')
      const first=i, start=secs(p?p[1]:f[2])
      let value=p?p[2]:f[3]
      if(!value){
        check(lines[i+1]?.trim() && !plain.test(lines[i+1].trim()) && !range.test(lines[i+1].trim()),'cue')
        value=lines[++i].trim()
      }
      add(first,i,start,null,f?f[1]+': '+value:value)
    }
    check(cues.length,'empty')
    return cues
  }
  function features(cue) {
    const tokens=words(cue.body)
    return {tokens,bag:new Set(tokens),text:tokens.join(' ')||cue.body,
      negation:tokens.filter(w=>negative.test(w)).join('|'),
      number:tokens.filter(w=>numbers.test(w)).join('|'),
      modality:tokens.filter(w=>modality.test(w)).join('|'),question:/[?？]/.test(cue.body)}
  }
  function difference(a,b) {
    if(!a||!b) return a||b?['gap']:[]
    const flags=[]
    const x=features(a),y=features(b)
    for (const k of ['negation','number','modality','question']) if(x[k]!==y[k]) flags.push(k)
    if(!a.role||!b.role) flags.push('unknown')
    else if(fold(a.role)!==fold(b.role)) flags.push('speaker')
    if(x.text!==y.text && !flags.some(k=>['negation','number','modality'].includes(k))) flags.push('wording')
    return flags
  }
  // Monotone, one-to-one assignment with a bounded time window. The union
  // retains unmatched speech even if the first transcript lacks that passage.
  function align(streams, window) {
    const rows=[]
    streams.forEach((stream,s)=>{
      const extra=[]
      let cursor=0
      for (const cue of stream) {
        const f=features(cue)
        while(cursor<rows.length && rows[cursor].at<cue.at-window) cursor++
        let best=-1, high=-Infinity
        for(let k=cursor;k<rows.length && rows[k].at<=cue.at+window;k++) {
          const row=rows[k],dt=Math.abs(row.at-cue.at)
          let common=0
          for(const word of f.bag) if(row.bag.has(word)) common++
          const overlap=2*common/(row.bag.size+f.bag.size||1)
          if(dt>window/2 && overlap<0.15) continue
          const score=overlap+(1-dt/window)*0.68
          if(score>high){best=k;high=score}
        }
        if(best!==-1){
          rows[best].cells[s]=cue
          cursor=best+1
        } else {
          const cells=Array(streams.length).fill(null)
          cells[s]=cue
          extra.push({at:cue.at,cells,bag:f.bag})
        }
      }
      rows.push(...extra)
      rows.sort((a,b)=>a.at-b.at)
    })
    return rows.map(({at,cells},i)=>({index:i,at,cells,flags:[]}))
  }
  function crossCheck(rows,sources) {
    const pairs=[]
    for(let a=0;a<sources.length;a++) for(let b=a+1;b<sources.length;b++){
      const pair={a,b,overlap:0,differences:0,gaps:0,partial:sources[a].partial||sources[b].partial}
      for(const row of rows){
        const x=row.cells[a],y=row.cells[b]
        if(!x&&!y) continue
        const flags=difference(x,y)
        if(x&&y) {
          pair.overlap++
          if(flags.length) pair.differences++
        } else pair.gaps++
        for(const flag of flags) if(!row.flags.includes(flag)) row.flags.push(flag)
      }
      pairs.push(pair)
    }
    return pairs
  }
  async function analyze(input) {
    check(input && Array.isArray(input.sources) && input.sources.length>=1 && input.sources.length<=12,'sources')
    const id=clean(input.id,80), client=clean(input.client,80), date=clean(input.date,10)
    const title=clean(input.title,160), summary=clean(input.summary??'',30000,true)
    check(/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(+new Date(date)) &&
      new Date(date).toISOString().slice(0,10)===date,'date')
    const window=input.window??4
    check(Number.isFinite(window)&&window>=0.5&&window<=20,'window')
    const names=new Set()
    const sources=input.sources.map(s=>{
      const name=clean(s.name,64).trim()
      check(!names.has(fold(name)) && !name.includes('\n'),'duplicate')
      names.add(fold(name))
      check((s.session===undefined||s.session===id) && (s.client===undefined||s.client===client) &&
            (s.date===undefined||s.date===date),'identity')
      const offset=s.offset??0
      check(Number.isFinite(offset)&&Math.abs(offset)<=86400,'offset')
      check(s.partial===undefined||typeof s.partial==='boolean','partial')
      return {name,text:clean(s.text,1500000),offset,partial:s.partial??false}
    })
    check(sources.reduce((n,s)=>n+s.text.length,0)<=5000000,'size')
    const raw={id,client,date,title,window,sources,summary,example:input.example===true}
    const revision=await hash(JSON.stringify(raw))
    const digests=await Promise.all(sources.map(s=>hash(s.text)))
    const streams=sources.map(s=>parse(s.text,s.offset))
    check(streams.flat().length<=16000,'size')
    const rows=align(streams,window)
    const pairs=crossCheck(rows,sources)
    for(const source of sources)Object.freeze(source)
    Object.freeze(sources); Object.freeze(raw)
    for(const row of rows){
      for(const cue of row.cells)if(cue)Object.freeze(cue)
      Object.freeze(row.flags); Object.freeze(row.cells); Object.freeze(row)
    }
    Object.freeze(rows); Object.freeze(digests)
    return {raw,revision,digests,rows,pairs,decisions:new Map(),summaryCheck:null,
      coverage:streams.map(c=>({from:c[0].at,to:c.at(-1).end??c.at(-1).at,count:c.length})),
      duplicate: new Set(digests).size!==digests.length,
      noFull:sources.every(s=>s.partial)}
  }
  function cite(m,row,source) {
    const cue=m.rows[row]?.cells[source]
    check(cue && Number.isInteger(source),'anchor')
    const {first,last,role,body,at,end}=cue
    return {source,name:m.raw.sources[source].name,sha256:m.digests[source],first,last,role,body,at,end}
  }
  function decide(m,index,decision) {
    check(Number.isInteger(index) && m.rows[index],'index')
    const {kind,source}=decision
    check(kinds.includes(kind),'kind')
    check(kind==='unresolved'?source===null:Number.isInteger(source),'anchor')
    const note=clean(decision.note,1500).trim()
    const reason=clean(decision.reason??'',900,!m.rows[index].flags.length||kind==='unresolved').trim()
    const evidence=source===null ? null : cite(m,index,source)
    m.decisions.set(index,{index,kind,source,note,reason,evidence})
    m.summaryCheck=null
  }
  function compareSummary(m,status,note) {
    check(m.raw.summary.trim() && m.decisions.size && ['consistent','conflict','uncertain'].includes(status),'summary')
    m.summaryCheck={status,note:clean(note,1500).trim()}
  }
  function decisions(m) {return [...m.decisions.values()].sort((a,b)=>a.index-b.index)}
  async function pack(m) {
    const body={schema,raw:m.raw,revision:m.revision,decisions:decisions(m),summaryCheck:m.summaryCheck}
    return {...body,checksum:await hash(JSON.stringify(body))}
  }
  async function unpack(obj) {
    check(obj.schema===schema && Array.isArray(obj.decisions),'schema')
    const m=await analyze(obj.raw)
    check(m.revision===obj.revision,'stale')
    for(const d of obj.decisions){
      check(!m.decisions.has(d.index),'index')
      decide(m,d.index,d)
      check(JSON.stringify(d.evidence)===JSON.stringify(m.decisions.get(d.index).evidence),'anchor')
    }
    if(obj.summaryCheck) compareSummary(m,obj.summaryCheck.status,obj.summaryCheck.note)
    const copy=await pack(m)
    check(copy.checksum===obj.checksum,'checksum')
    return m
  }
  function search(sessions,client,query,notesOnly=false) {
    const q=fold(query),result=[]
    for(const m of sessions){
      if(m.raw.client!==client) continue
      for(const row of m.rows) {
        const d=m.decisions.get(row.index)
        if(notesOnly&&!d) continue
        const found=d&&fold(d.note).includes(q)
        const source=row.cells.findIndex(c=>c&&fold(c.body).includes(q))
        if(found||source>=0) result.push({m,index:row.index,source:found?d.source:source,
          text:found?d.note:row.cells[source].body,kind:d?.kind})
      }
    }
    return result.sort((a,b)=>b.m.raw.date.localeCompare(a.m.raw.date)||a.index-b.index)
  }
  return {schema,kinds,check,fold,words,negative,numbers,modality,clock,hash,parse,difference,
    analyze,cite,decide,compareSummary,decisions,pack,unpack,search}
})()

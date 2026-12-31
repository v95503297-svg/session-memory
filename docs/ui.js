'use strict'
const M=Megamozg, R=ReviewReport
const GITHUB='https://github.com/v95503297-svg/session-memory', ZIP=GITHUB+'/archive/refs/tags/v1.0.0.zip'
const DONATE='https://web.tribute.tg/d/XWT'
const local=location.protocol==='file:' || ['localhost','127.0.0.1','[::1]'].includes(location.hostname)
const $=id=>document.getElementById(id), modal=$('modal')
let ru=location.hash==='#ru'||(!location.hash && navigator.language.startsWith('ru'))
let demo=true, sessions=[], m, pos=3, tab='check', filter='', notesOnly=true
let changes=false, pending=false, pairFilter=null, toastTimer, switchId=0
const demos=new Map(), own=[], aiNotes=new WeakMap(), recordings=new WeakMap()
const t=(en,rus)=>ru?rus:en, l=key=>R.label(key,ru)
const escapeMap={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}
const h=s=>String(s).replace(/[&<>"']/g,x=>escapeMap[x])
const tiny=s=>h(s.slice(0,12))
const fmtDate=s=>new Intl.DateTimeFormat(t('en-GB','ru-RU'),{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(s))
const ts=s=>(s<0?'−':'')+M.clock(Math.abs(s)).replace(/^00:/,'')
const brand=()=>t('Session Memory','Память встреч')
const help=()=>GITHUB+'/blob/main/'+t('GUIDE.md','GUIDE.ru.md')
const aiHelp=()=>GITHUB+'/blob/main/'+t('AI.md','AI.ru.md')
const shapes={
  check:'M3 5h7m4 0h7M3 12h4m10 0h4M3 19h7m4 0h7M8 9l4 3-4 3m8-6-4 3 4 3',
  notes:'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M8 8h8m-8 4h8m-8 4h4',
  memory:'M10 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16m6-2 6 6',
  prev:'m14 6-6 6 6 6',next:'m10 6 6 6-6 6',add:'M12 4v16M4 12h16',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  upload:'M12 16V4M7 9l5-5 5 5M4 15v5h16v-5',
  history:'M3 12a9 9 0 1 0 3-7L3 8m0-5v5h5m4-1v5l4 2',
  trace:'M8 7 6 7a5 5 0 0 0 0 10h2M16 7h2a5 5 0 0 1 0 10h-2M8 12h8',
  close:'M5 5l14 14M19 5 5 19',done:'m4 13 5 5L20 6',jump:'M6 18 18 6H8m10 0v10',
  sound:'M3 10v4m4-8v12m5-16v20m5-15v10m4-7v4',
  heart:'M12 21 3.7 12.7A5.8 5.8 0 0 1 12 4.6a5.8 5.8 0 0 1 8.3 8.1Z',
  menu:'M3 6h18M3 12h18M3 18h18',info:'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M12 11v5M12 7v.5',
  flag:'M5 21V4q4-2 7 0t7 0v10q-4 2-7 0t-7 0'
}
const ico=k=>' <svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+shapes[k]+'"/></svg> '
const btn=(action,body,cls='',title='')=>`<button type="button" data-act="${action}" class="${cls}"${title?' title="'+h(title)+'" aria-label="'+h(title)+'"':''}>${body}</button>`
const link=(url,body,cls='')=>`<a class="${cls}" href="${url}" rel="noreferrer noopener" target="_blank">${body}</a>`
const pill=(key,extra='')=>`<span class="tag ${extra}">${h(l(key))}</span>`
const status=(r)=>m.decisions.get(r.index)?.kind==='unresolved'?'open':m.decisions.has(r.index)?'done':r.flags.length?'open':''
const flags=(r)=>r.flags.length?r.flags.map(k=>pill(k,'amber')).join(' '):pill(m.pairs.length?'match':'single','mint')
function pop(title,html,wide=false){
  modal.className=wide?'wide':''
  modal.innerHTML=`<div class="modal-top"><h2>${h(title)}</h2>${btn('close',ico('close'),'icon',t('Close','Закрыть'))}</div><div class="modal-content">${html}</div>`
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
function notify(msg){
  clearTimeout(toastTimer)
  const node=modal.open?modal.querySelector('.message'):null
  if(node){node.textContent=msg;return}
  $('toast').textContent=msg
  $('toast').hidden=false
  toastTimer=setTimeout(()=>$('toast').hidden=true,4100)
}
function changed(){ if(!demo){changes=true;dirty.add(m)} pending=false }
function leave(){return !pending||confirm(t('Leave without saving this edit?','Выйти без сохранения правок?'))}
function visibleRows(){
  if(!pairFilter)return m.rows
  const {a,b}=pairFilter
  return m.rows.filter(r=>M.difference(r.cells[a],r.cells[b]).length)
}
function startPosition(model){return (model.rows.find(r=>r.flags.length&&!model.decisions.has(r.index))??model.rows[0]).index}
function select(model,index=startPosition(model),view='check'){
  if(model.raw.client!==m?.raw.client){filter='';notesOnly=true}
  if(model!==m)pairFilter=null
  m=model;pos=index;tab=view;pending=false
  if(modal.open)modal.close()
  draw()
}
async function language(next){
  const n=++switchId
  if(demo&&!demos.has(next))demos.set(next,await Examples.create(next))
  if(n!==switchId)return
  ru=next
  document.documentElement.lang=t('en','ru')
  document.title=brand()+' · '+t('Transcript cross-check','Сверка расшифровок')
  if(demo){sessions=demos.get(ru);m=sessions.find(q=>q.raw.id===m?.raw.id)||sessions[0]}
  pairFilter=null;pending=false;filter=''
  draw()
}
function header(){
  const tabs=[['check',t('Cross-check','Сверка')],['notes',t('Session notes','Конспект')],['memory',t('Memory','Память')]]
  $('bar').innerHTML=`<div class="headwrap">
    <div class="identity">${btn('library',ico('menu'),'icon compact',t('Sessions','Встречи'))}<img width="36" height="36" src="mark.svg" alt=""><b>${brand()}</b></div>
    <nav>${tabs.map(([id,title])=>btn('tab:'+id,ico(id)+title,id===tab?'active':'')).join('')}</nav>
    <div class="actions">
      <div class="languages">${['en','ru'].map(id=>btn('lang:'+id,id.toUpperCase(),id===t('en','ru')?'current':'')).join('')}</div>
      ${btn('guide',ico('info'),'icon',t('About this workspace','Как пользоваться'))}
      ${btn('export',ico('download')+'<span>'+t('Export','Экспорт')+'</span>','solid export',t('Export','Экспорт'))}
    </div></div>`
  $('bar').querySelector('.active').setAttribute('aria-current','page')
  $('bar').querySelector('.current').setAttribute('aria-pressed','true')
}
function library(){
  const cases=[...new Set(sessions.map(q=>q.raw.client))]
  const choices=cases.map((c,i)=>`<option value="${i}" ${c===m.raw.client?'selected':''}>${t('Case ','История ')+h(c)}</option>`).join('')
  const list=sessions.map((q,i)=>({q,i})).filter(({q})=>q.raw.client===m.raw.client)
    .sort((a,b)=>b.q.raw.date.localeCompare(a.q.raw.date))
  return `<div class="library-body">
    <div class="between"><span class="cap">${demo?t('Fictional cases','Вымышленные истории'):t('Local files','Свои данные')}</span>${ico('history')}</div>
    <select class="case" aria-label="${t('Choose case','Выберите историю')}">${choices}</select>
    <div class="between heading"><span class="cap">${t('Sessions','Встречи')}</span><small>${list.length}</small></div>
    <div class="sessions">${list.map(({q,i})=>btn('session:'+i,`<span class="row-title">${h(q.raw.title)}</span><small>${h(fmtDate(q.raw.date))} · ${q.raw.sources.length} ${t('sources','ист.')}</small>`,q===m?'selected':'')).join('')}</div>
    <div class="lib-actions">${local?btn('new',ico('add')+t('New session','Новая встреча'),'solid block')+btn('restore',ico('upload')+t('Open review','Открыть архив'),'plain block'):
       link(ZIP,ico('download')+t('Get offline edition','Скачать программу'),'solid block')}
    ${local&&(own.length||!demo)?btn('switch',demo?t('My workspace','Мои встречи'):t('Open examples','Открыть примеры'),'plain block'):''}
    ${link(help(),t('How to use','Инструкция')+ico('jump'),'quiet block')}
    </div>
  </div>`
}
function draw(){
  header()
  $('library').innerHTML=library()
  const {raw,rows,pairs}=m
  const count=rows.filter(r=>r.flags.length).length
  const sub=t('Cross-check transcripts and search session notes','Кросс-сверка расшифровок и поиск по конспектам')
  const name=tab==='memory'?t('Case memory','Память встреч')+' · '+raw.client:raw.title
  const meta=tab==='memory'?t('Only the selected case is included','Поиск только по выбранной истории'):
    [raw.date,t('Sources','Источники')+' '+raw.sources.length,t('Pairs','Пары')+' '+pairs.length,t('Flagged','Расхождения')+' '+count].join('  ·  ')
  $('desk').innerHTML=`<div class="topline"><span class="cap">${demo?t('Synthetic demo','Учебный пример'):t('Local workspace','На устройстве')}</span><span>${sub}</span></div>
    <div class="title-row"><div><h1>${h(name)}</h1><div class="meta">${h(meta)}</div></div>
    ${tab==='check'?btn('sources',ico('notes')+t('Sources','Источники'),'plain'):''}</div>
    ${m.noFull?`<p class="notice">${t('All sources are partial. This record covers excerpts only.','Все источники частичные. Конспект охватывает только фрагменты.')}</p>`:''}
    ${m.duplicate?`<p class="notice">${t('Identical files detected. Do not count them as separate evidence.','Обнаружены одинаковые тексты. Учитывайте дубликаты при проверке.')}</p>`:''}
    ${tab==='check'?desk():tab==='notes'?notes():memory()}
    <footer><span>MEGAMOZG · ${t('Vitaliy Volkov','Виталий Волков')}</span><span>${link(GITHUB,'GitHub '+ico('jump'))} ${link(DONATE,ico('heart')+t('Support','Поддержать'))}</span></footer>`
  if(tab==='memory')results()
  if(tab==='check'){
    const track=$('timeline'),current=track.querySelector('.here')
    if(current)track.scrollLeft=current.offsetLeft-track.offsetLeft-track.clientWidth/2+current.clientWidth/2
  }
}

function markText(cue,row){
  const other=row.cells.filter(c=>c&&c!==cue).map(c=>new Set(M.words(c.body)))
  if(!other.length)return h(cue.body)
  return cue.body.split(/([\p{L}\p{N}]+(?:['’.,:]\p{N}+|['’]\p{L}+)?)/gu).map((part,i)=>
    i%2&&other.some(set=>!set.has(M.fold(part)))?'<mark>'+h(part)+'</mark>':h(part)).join('')
}
function sourceName(i){
  return `<span class="source-name"><b class="chip c${i%4}">${h(m.raw.sources[i].name[0].toUpperCase())}</b>${h(m.raw.sources[i].name)}</span>`
}
function desk(){
  const row=m.rows[pos]
  const relevant=visibleRows()
  const sliceStart=Math.max(0,Math.min(pos-18,m.rows.length-36))
  const slice=m.rows.slice(sliceStart,sliceStart+36)
  const current=m.decisions.get(pos)
  const filtered=pairFilter?`<div class="filter">${h(m.raw.sources[pairFilter.a].name)} ↔ ${h(m.raw.sources[pairFilter.b].name)} · ${relevant.length} ${btn('all',t('Show all','Показать все')+' ×')}</div>`:''
  return `${filtered}<div class="timeline-wrap">
    <div class="between">${btn('findCue',t('Timeline','Хронология')+' <b>'+(pos+1)+' / '+m.rows.length+'</b>','cap',t('Jump to cue','Перейти к реплике'))}
      <div class="hops">${btn('prev',ico('prev'),'icon',t('Previous cue','Предыдущий фрагмент'))}
        ${btn('flag',t('Next difference','К расхождению')+ico('next'),'toflag')}
        ${btn('next',ico('next'),'icon',t('Next cue','Следующий фрагмент'))}</div></div>
    <div id="timeline">${slice.map(r=>btn('cue:'+r.index,`<i></i><span>${ts(r.at)}</span>`,
        status(r)+(pos===r.index?' here':'')+(pairFilter&&!relevant.includes(r)?' muted':''),
        ts(r.at)+' · '+(r.flags.map(l).join(', ')||l(m.pairs.length?'match':'single')))).join('')}</div></div>
    <div class="columns">
      <div class="paper compare">
        <div class="between section"><h2>${t('Transcript cross-check','Сверка расшифровок')}</h2><time>${ts(row.at)}</time></div>
        ${row.cells.map((c,i)=>`<article class="quote ${c?'':'absent'}">
         <div class="between">${sourceName(i)}<div class="cue-meta">${c?h(c.role||'?')+' · '+ts(c.at)+' · '+btn('cite:'+i,R.ref(c)+ico('jump'),'anchor',t('Open original lines','К исходным строкам')+' '+m.raw.sources[i].name):l('gap')}</div></div>
         <p>${c?markText(c,row):t('No matching cue in this time window.','В этом интервале нет подходящей реплики.')}</p>
        </article>`).join('')}
        <div class="between low">${btn('context',ico('history')+t('Surrounding cues','Контекст'),'text')}
          ${btn('ask',t('AI prompt','Запрос для ИИ'),'text')}
          ${local?btn('audio',ico('sound')+t('Check audio','К аудио'),'text'):btn('sources',ico('trace')+t('Source details','Охват источников'),'text')}</div>
      </div>
      <div class="paper decision">
        <div class="between"><h2>${t('Review','Решение')}</h2>${current?pill(current.kind,current.source===null?'amber':'mint'):''}</div>
        <div class="flags">${flags(row)}</div>
        ${review(row,current)}
      </div>
    </div>
    <section class="pairs"><div class="between"><h2>${t('Every source pair','Все пары источников')}</h2>${btn('tab:notes',t('Check summary','Проверить сводку')+ico('next'),'text')}</div>
    ${m.pairs.length?`<div class="pairgrid">${m.pairs.map((p,i)=>pairBox(p,i,row)).join('')}</div>`:`<p>${t('A single source cannot be cross-checked.','Для перекрёстной проверки нужен ещё один источник.')}</p>`}</section>`
}
function pairBox(p,i,row){
  const a=row.cells[p.a], b=row.cells[p.b]
  const diff=M.difference(a,b)
  return btn('pair:'+i,`<strong>${h(m.raw.sources[p.a].name)} ↔ ${h(m.raw.sources[p.b].name)}${ico('next')}</strong>
    <span class="${diff.length?'warn':'ok'}">${ts(row.at)} · ${!a&&!b?'—':diff.map(l).join(', ')||l('match')}</span>
    <small>${p.overlap} ${t('paired','сверено')} · ${t('flags','различий')} ${p.differences} · ${t('gaps','пропусков')} ${p.gaps}${p.partial?' · '+l('partial'):''}</small>`,p===pairFilter?'pair selected':'pair')
}
function review(row,d){
  const suggestion=aiNotes.get(m)?.get(pos)
  const hint=row.flags.includes('negation')?
    t('A missing negative can reverse the meaning. Even two matching transcripts may be wrong.',
      'Пропущенное «не» меняет смысл. Даже две совпавшие расшифровки могут ошибаться.'):
    row.flags.length?t('Check context or audio before choosing a source. Leave the question open if in doubt.',
      'Проверьте контекст или аудио. Если ясности нет, оставьте вопрос открытым.'):
      t('Check the speaker and context before adding a note.','Проверьте говорящего и контекст перед добавлением в конспект.')
  const openNote=demo&&row.flags.includes('negation')?t('Was the client ready to send the letter? Check the audio.','Был ли клиент готов отправить письмо? Проверить аудио.'):''
  return `<p class="hint">${hint}</p>
    ${suggestion?`<details open><summary>${t('AI draft · unverified','Черновик ИИ · не проверен')}</summary><p class="hint">${h(suggestion)}</p></details>`:''}
    ${aiNotes.get(m)?.size&&(!suggestion||aiNotes.get(m).size>1)?btn('nextDraft',t('Go to AI draft','К подсказке ИИ')+' · '+aiNotes.get(m).size+ico('next'),'text'):''}
    <label>${t('Evidence','Основание')}
    <select id="basis"><option value="-1">${t('Leave open','Оставить открытым')}</option>
      ${row.cells.map((c,i)=>c?`<option value="${i}" ${d?.source===i?'selected':''}>${h(m.raw.sources[i].name)} · ${R.ref(c)}</option>`:'').join('')}
    </select></label>
    <div id="verified" ${d?.evidence?'':'hidden'}>
      <label>${t('Type of note','Тип записи')}<select id="kind">${M.kinds.filter(k=>k!=='unresolved').map(k=>`<option value="${k}" ${d?.kind===k?'selected':''}>${l(k)}</option>`).join('')}</select></label>
      ${row.flags.length?`<label>${t('Reason for this choice','Основание выбора')}<input maxlength="900" id="reason" value="${h(d?.reason||'')}" placeholder="${t('What did you check?','Что вы проверили?')}"></label>`:''}
    </div>
    <label>${t('Session note','Текст для конспекта')}<textarea id="note" maxlength="1500" rows="2" placeholder="${t('What needs checking?','Что нужно уточнить?')}">${h(d?.note??openNote)}</textarea></label>
    ${btn('save',ico('done')+t('Save to notes','В конспект'),'solid block')}
    <div class="footnote">${t('In memory until export.','До экспорта хранится во вкладке.')}</div>`
}
function notes(){
  const items=M.decisions(m)
  const unreviewed=m.rows.filter(r=>r.flags.length&&!m.decisions.has(r.index)).length
  const open=items.filter(d=>d.kind==='unresolved').length
  return `<div class="columns notes"><section class="paper panel">
    <div class="between"><h2>${t('Session notes','Конспект')}</h2>${btn('tab:check',ico('check')+t('Cross-check','Сверка'),'text')}</div>
    <p class="hint">${t('Unreviewed differences','Без проверки')} · ${unreviewed}　${t('Open questions','Открытые вопросы')} · ${open}</p>
    ${items.length?items.map(d=>{
      const c=d.evidence
      return `<article class="entry"><div class="between">${pill(d.kind,c?'mint':'amber')}<time>${ts(m.rows[d.index].at)}</time></div>
        <p>${h(d.note)}</p>
        ${c?`<blockquote>${h(c.role||'?')} · “${h(c.body)}”</blockquote>`:''}
        ${d.reason?`<p class="hint">${h(d.reason)}</p>`:''}
        ${btn('locate:'+d.index,ico('trace')+(c?h(c.name)+' · '+R.ref(c):t('View sources','К источникам')),'text')}</article>`
    }).join(''):'<p>'+t('Review a cue to begin.','Начните со сверки реплик.')+'</p>'}
    ${unreviewed?btn('todo',t('Review next difference','К следующему расхождению')+ico('next'),'plain block'):''}
    </section>
    <section class="paper panel">
      <h2>${demo?t('Zoom summary','Сводка Zoom'):t('Meeting summary','Сводка встречи')}</h2>
      <p class="hint">${t('Look for omitted details or stronger claims. A summary does not count as another transcript.','Проверьте пропуски и слишком уверенные выводы. Сводка не входит в число расшифровок.')}</p>
      ${m.raw.summary?`<blockquote>${h(m.raw.summary)}</blockquote>
        <label>${t('Compare with notes','Сверка с конспектом')}<select id="outcome">${['uncertain','consistent','conflict'].map(k=>`<option value="${k}" ${m.summaryCheck?.status===k?'selected':''}>${l(k)}</option>`).join('')}</select></label>
        <label>${t('Review comment','Комментарий')}<textarea id="outcome-note" rows="4" maxlength="1500" placeholder="${t('Which claim needs another look?','Какой вывод стоит перепроверить?')}">${h(m.summaryCheck?.note||'')}</textarea></label>
        ${btn('summary',ico('done')+t('Save summary review','Сохранить сверку'),'solid block')}
        <p class="hint">${t('Status','Статус')} · ${l(m.summaryCheck?.status||'pending')}</p>`:pill('missing')}
    </section></div>`
}
function memory(){
  return `<section class="paper panel"><div class="search">${ico('memory')}<input type="search" id="query" aria-label="${t('Search','Поиск')}" value="${h(filter)}" placeholder="${t('Search this case, e.g. letter','Поиск по истории, например «письмо»')}"></div>
    <div class="between switches">${btn('notesOnly',t('Notes','Конспекты'),notesOnly?'selected':'')}${btn('fullText',t('Include transcripts','Вместе с расшифровками'),notesOnly?'':'selected')}<span id="total"></span></div>
    <div id="results"></div></section>`
}
let page=0
function results(){
  const hits=M.search(sessions,m.raw.client,filter,notesOnly), size=25
  if(page*size>=hits.length)page=0
  $('total').textContent=t('Matches','Найдено')+' · '+hits.length
  $('results').innerHTML=hits.length?hits.slice(page*size,(page+1)*size).map(({m:q,index,text,source,kind})=>
    btn('hit:'+sessions.indexOf(q)+':'+index,`<span class="meta">${q.raw.date} · ${h(q.raw.title)} · ${ts(q.rows[index].at)} · ${source==null?l(kind):h(q.raw.sources[source].name)+' '+R.ref(q.rows[index].cells[source])}</span>
       <span>${h(text)}</span>`,'hit')).join('')+
    `<div class="between">${page?btn('page:'+(page-1),ico('prev')+t('Previous','Назад'),'plain'):''}${(page+1)*size<hits.length?btn('page:'+(page+1),t('Next','Далее')+ico('next'),'plain'):''}</div>`:
    '<p>'+t('No matching passages.','Совпадений нет.')+'</p>'
}

function showSources(){
  pop(t('Transcript coverage','Охват расшифровок'),
    `<p>${demo?t('These passages were written for the demo. The names illustrate formats. No provider processed the examples.','Все реплики придуманы для демо. Названия иллюстрируют разные форматы. Сервисы эти примеры не обрабатывали.'):t('Ranges show cue timestamps. Check the actual recording for missing sections.','Метки показывают диапазон реплик. Полноту проверьте по записи.')}</p>
    ${m.raw.sources.map((s,i)=>`<div class="entry"><div class="between">${sourceName(i)}${s.partial?pill('partial','amber'):''}</div>
    <p>${ts(m.coverage[i].from)} – ${ts(m.coverage[i].to)} · ${m.coverage[i].count} ${t('cues','репл.')} · Δ ${s.offset} s</p>
    <code>SHA-256 · ${h(m.digests[i])}</code></div>`).join('')}
    <div class="hint">${t('Raw text hashes include punctuation and line endings. A second transcript can share the same errors.','Учитываются пунктуация и переносы строк. У разных расшифровок могут быть общие ошибки.')}</div>
    ${local&&!demo?btn('new:revise',ico('history')+t('Revise inputs','Новая версия источников'),'plain block'):''}
    ${local?btn('new',ico('add')+t('Import another session','Импортировать встречу'),'plain block'):link(ZIP,t('Work with your own files offline','Работать со своими файлами локально'),'solid block')}`)
}
function showQuote(s){
  const cue=M.cite(m,pos,s)
  const lines=m.raw.sources[s].text.split(/\r\n?|\n/)
  const start=Math.max(0,cue.first-4)
  pop(cue.name+' · '+R.ref(cue),
    `<code>SHA-256 · ${h(cue.sha256)}</code>
    <div class="original">${lines.slice(start,cue.last+3).map((line,k)=>{
      const n=k+start+1
      return `<div class="${n>=cue.first&&n<=cue.last?'lit':''}"><small>${n}</small><span>${h(line)}</span></div>`
    }).join('')}</div>${btn('context',t('Review surrounding cues','Посмотреть соседние реплики'),'plain block')}`)
}
function context(){
  pop(t('Surrounding cues','Контекст'),m.rows.slice(Math.max(0,pos-2),pos+3).map(r=>
    `<div class="entry ${r.index===pos?'lit':''}">${btn('locate:'+r.index,ts(r.at)+' '+ico('next'),'text')}
    ${r.cells.map((c,i)=>c?`<p><b>${h(m.raw.sources[i].name)} · ${h(c.role||'?')}</b>　${h(c.body)}</p>`:'').join('')}</div>`).join(''),true)
}
function pairDetail(i){
  const p=m.pairs[i]
  const entries=m.rows.filter(r=>M.difference(r.cells[p.a],r.cells[p.b]).length)
  pop(m.raw.sources[p.a].name+' ↔ '+m.raw.sources[p.b].name,`<p>${p.overlap} ${t('matched in time','совпало по времени')} · ${p.gaps} ${t('gaps','пропусков')}</p>
    ${entries.length?btn('pairOnly:'+i,t('Cycle through these differences','Пройти по расхождениям')+ico('next'),'solid block'):'<p>'+t('No differences flagged by these rules.','По этим правилам расхождений нет.')+'</p>'}
    ${entries.slice(0,50).map(r=>btn('locate:'+r.index,`<b>${ts(r.at)} · ${M.difference(r.cells[p.a],r.cells[p.b]).map(l).join(', ')}</b>
      ${[p.a,p.b].map(s=>`<span>${h(m.raw.sources[s].name)} · ${r.cells[s]?h((r.cells[s].role||'?')+' · '+r.cells[s].body):'—'}</span>`).join('')}`,'hit')).join('')}
    ${entries.length>50?t('First 50 shown. Use the filter for all.','Показаны первые 50. Для всех используйте фильтр.'):''}`)
}
function ask(){
  const sample=demo&&m.raw.id==='A-8'&&pos===3
  pop(t('AI prompt','Запрос для ИИ'),`<p>${t('Compare this turn with up to one turn on either side, across all transcripts. The browser sends nothing.','В запрос входят выбранная реплика и до двух соседних во всех расшифровках. Браузер ничего не отправляет.')}</p>
    ${sample?`<p><strong>${t('Example question written for this demo','Пример вопроса, составленный для демо')}</strong><br>${t('The client wants to read the letter again. Did they also promise to send it on Friday?','Клиент хочет перечитать письмо. Прозвучало ли ещё и обещание отправить его в пятницу?')}</p>`:''}
    <label>${t('Review and edit before copying','Проверьте и отредактируйте перед копированием')}<textarea rows="8" id="aiPrompt" spellcheck="false">${h(R.chatPrompt(m,pos,ru))}</textarea></label>
    <p class="notice">${t('Names and identifying details may appear in the text and speaker labels. Use only an approved chat. If in doubt, keep the text here.','В репликах и подписях могут быть личные данные. Используйте только чат, куда вам разрешено передавать эти сведения. При сомнении оставьте текст здесь.')}</p>
    ${btn('selectPrompt',t('Select prompt','Выделить запрос'),'solid block')}
    <p>${t('Copy the selection into your chat. Check the reply against the original. Keep uncertain conclusions open. Edits here only affect this copy.','Скопируйте выделенное в свой чат. Сверьте ответ с оригиналом. Если остались сомнения, оставьте вопрос открытым. Правки здесь касаются только копии.')}</p>
    ${link(aiHelp(),t('Connect your own model','Как подключить свой ИИ')+ico('jump'),'plain block')}`)
}
function guide(){
  pop(brand()+' · MEGAMOZG',`<p>${t('Compare different transcripts of the same recording. Time and word overlap suggest which lines go together. Check each match before drawing a conclusion.','Сопоставьте расшифровки одной записи. Время и общие слова помогают найти близкие строки. Проверьте соответствие реплик до того, как делать выводы.')}</p>
    <ol><li>${t('Pick a timestamp. Amber marks differences. Open a line number for the original text.','Выберите метку времени. Оранжевым отмечены различия. Нажмите номер строки, чтобы открыть оригинал.')}</li>
    <li>${t('Leave the question open or select evidence and explain the choice. Only saved notes enter memory.','Оставьте вопрос открытым или выберите основание и объясните выбор. В память попадут сохранённые записи.')}</li>
    <li>${t('Compare the draft with the summary. Editing any note resets that comparison.','Сверьте черновик со сводкой. После правки записей повторите сверку.')}</li>
    <li>${t('Export each session before closing the tab. Files contain plain text.','Перед закрытием вкладки экспортируйте каждую встречу. Файлы содержат открытый текст.')}</li></ol>
    <p>${t('The EN and RU examples are separate exercises. Local files stay in their original language.','Примеры EN и RU независимы. Язык собственных материалов при переключении сохраняется.')}</p>
    ${link(help(),t('Full guide','Подробная инструкция')+ico('jump'),'plain block')}
    ${link(aiHelp(),t('Chat, local models and API','Чат, локальная модель и API')+ico('jump'),'plain block')}
    ${link(DONATE,ico('heart')+t('Support MEGAMOZG','Поддержать «Мегамозг»'),'text block')}`)
}
function reviewSave(){
  const source=Number($('basis').value), note=$('note').value.trim()
  if(!note){$('note').focus();return notify(t('Add a note or an open question.','Добавьте запись или вопрос.'))}
  const reason=source>=0?$('reason')?.value.trim()||'':''
  if(source>=0&&m.rows[pos].flags.length&&!reason){$('reason').focus();return notify(t('Explain the choice.','Объясните выбор.'))}
  M.decide(m,pos,{source:source<0?null:source,kind:source<0?'unresolved':$('kind').value,note,reason})
  changed();draw();notify(t('Saved in this tab. See Session notes.','Сохранено во вкладке. Откройте «Конспект».'))
}
function navigate(k,a,b){
  if(!leave())return
  if(k==='tab'){pairFilter=null;page=0;select(m,pos,a)}
  if(k==='session')select(sessions[+a])
  if(k==='hit'||k==='locate'||k==='cue'){
    pairFilter=null
    select(k==='hit'?sessions[+a]:m,Number(k==='hit'?b:a))
  }
  if(k==='all'){pairFilter=null;select(m,pos)}
  if(k==='pairOnly'){pairFilter=m.pairs[+a];select(m,visibleRows()[0].index)}
  if(['prev','next','flag','todo'].includes(k)){
    if(k==='todo')pairFilter=null
    const options=visibleRows().filter(r=>k==='flag'?r.flags.length:k==='todo'?r.flags.length&&!m.decisions.has(r.index):true)
    if(!options.length)return notify(t('No differences found.','Расхождений нет.'))
    const r=k==='prev'?options.findLast(r=>r.index<pos)??options.at(-1):options.find(r=>r.index>pos)??options[0]
    select(m,r.index)
  }
  if(k==='lang'&&a!==t('en','ru'))location.hash=a
}
window.addEventListener('hashchange',()=>{if(modal.open)modal.close();language(location.hash==='#ru').catch(showError)})
window.addEventListener('beforeunload',e=>{if(changes||pending){e.preventDefault();e.returnValue=true}})
document.addEventListener('input',e=>{
  if(e.target.id==='query'){filter=e.target.value;page=0;results()}
  if(['note','basis','kind','reason','outcome','outcome-note'].includes(e.target.id))pending=true
})
document.addEventListener('change',e=>{
  if(e.target.classList.contains('case')){
    if(!leave()){e.target.value=[...new Set(sessions.map(q=>q.raw.client))].indexOf(m.raw.client);return}
    const client=[...new Set(sessions.map(q=>q.raw.client))][+e.target.value]
    select(sessions.filter(q=>q.raw.client===client).sort((a,b)=>b.raw.date.localeCompare(a.raw.date))[0])
  }
  if(e.target.id==='basis'){
    $('verified').hidden=+e.target.value<0
    const q=m.rows[pos].cells[+e.target.value]
    if(q&&(!$('note').value||(demo&&!m.decisions.has(pos)&&!$('note').dataset.manual)))$('note').value=q.body.slice(0,1500)
  }
})
document.addEventListener('input',e=>{if(e.target.id==='note')e.target.dataset.manual='true'})
document.addEventListener('click',async e=>{
  const control=e.target.closest('[data-act]')
  if(!control)return
  const [k,a,b]=control.dataset.act.split(':')
  try {
    switch(k){
      case 'close':modal.close();break
      case 'library':pop(t('Sessions','Встречи'),library());break
      case 'sources':showSources();break
      case 'guide':guide();break
      case 'ask':ask();break
      case 'selectPrompt':$('aiPrompt').select();break
      case 'nextDraft':{
        if(!leave())break
        const keys=[...aiNotes.get(m).keys()].sort((a,b)=>a-b)
        pairFilter=null
        select(m,keys.find(i=>i>pos)??keys[0]);break
      }
      case 'pair':pairDetail(+a);break
      case 'cite':showQuote(+a);break
      case 'context':context();break
      case 'findCue':
        pop(t('Jump to cue','Перейти к реплике'),`<label>${t('Cue number','Номер реплики')} · 1–${m.rows.length}<input type="number" id="target" required min="1" max="${m.rows.length}" value="${pos+1}"></label>${btn('goto',t('Go','Перейти'),'solid block')}`)
        break
      case 'goto':if($('target').reportValidity()&&leave()){pairFilter=null;select(m,+$('target').value-1)}break
      case 'save':reviewSave();break
      case 'notesOnly':case 'fullText':notesOnly=k==='notesOnly';page=0;draw();break
      case 'page':page=+a;results();$('query').focus();break
      case 'summary':
        if(!m.decisions.size)return notify(t('Save a note first.','Сначала добавьте запись в конспект.'))
        if(!$('outcome-note').value.trim())return notify(t('Describe what you checked.','Опишите результат сверки.'))
        M.compareSummary(m,$('outcome').value,$('outcome-note').value)
        changed();draw();notify(t('Summary review saved.','Сверка сводки сохранена.'));break
      case 'export':case 'file':case 'new':case 'restore':case 'switch':case 'build':
      case 'addSource':case 'audio':case 'load':case 'dropSource':case 'jumpAudio':
        await fileAction(k,a,control);break
      default:navigate(k,a,b)
    }
  }catch(error){showError(error)}
})

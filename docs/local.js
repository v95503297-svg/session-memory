'use strict'
const dirty=new Set()
const previous=new WeakMap()
function showError(error){
  const errors={
    time:t('Check timestamp order and ranges.','Проверьте порядок и диапазоны времени.'),
    format:t('Use VTT, SRT or one timed utterance per line.','Нужен VTT, SRT или реплики с метками времени.'),
    cue:t('A cue is empty, too long, or above the cue limit.','Реплика пустая, слишком длинная или превышен лимит реплик.'),
    duplicate:t('Give each source a unique name.','Укажите разные названия источников.'),
    stale:t('Different transcript revision. The review cannot be applied.','Версия расшифровок изменилась. Решения не применены.'),
    crypto:t('Use a modern browser with Web Crypto.','Используйте современный браузер с Web Crypto.'),
    exists:t('This session ID is already open.','Встреча с этим кодом уже открыта.'),
    summary:t('Check the summary and comment.','Проверьте сводку и комментарий.'),
    size:t('Input exceeds the documented limits.','Данные превышают ограничения программы.'),
    identity:t('Confirm that all files belong to the same session.','Подтвердите, что все файлы относятся к одной встрече.'),
    text:t('Check required fields, lengths and text encoding.','Проверьте поля, длину и кодировку текста.'),
    archive:t('Choose a review archive or draft suggestions in JSON.','Выберите архив встречи или подсказки в JSON.')
  }
  notify(errors[error.message]||t('Could not verify the data. Check the file format, limits and revision.','Проверка не пройдена. Проверьте формат, ограничения и версию.'))
}
function download(data,name,type){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([data],{type}))
  a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function showExport(){
  const prior=previous.get(m)||[]
  pop(t('Export this session','Экспорт встречи'),`<p>${h(m.raw.title)} · ${m.raw.date} · ${m.decisions.size} ${t('notes','зап.')}</p>
    <p class="notice">${t('Exports are unencrypted. Store them privately. Save every session separately before closing the tab.','Файлы без шифрования. Храните их в закрытой папке. Сохраните каждую встречу отдельно до закрытия вкладки.')}</p>
    ${btn('file:json',ico('download')+t('Review archive · JSON','Архив встречи · JSON'),'solid block')}
    <p class="hint">${t('Includes transcripts, summary, notes and references. Reopen in the offline edition. Audio is excluded.','Расшифровки, сводка, конспект и ссылки. Открывается в локальной версии. Аудио в архив не входит.')}</p>
    ${btn('file:md',ico('download')+t('Notes & cross-check · Markdown','Конспект и сверка · Markdown'),'plain block')}
    ${prior.length?'<h3>'+t('Previous versions','Предыдущие версии')+'</h3>'+prior.map((v,i)=>btn('file:'+i,ico('download')+'JSON · '+tiny(v.revision),'plain block')).join(''):''}
    ${!demo?`<p class="hint">${t('Sessions without a new archive','Встреч без нового архива')} · ${dirty.size}</p>`:''}`)
}
function sourceInput(s={}){
  return `<fieldset class="input-source"><div class="between"><b>${t('Transcript','Расшифровка')}</b>${btn('dropSource',ico('close'),'icon',t('Remove field','Убрать поле'))}</div>
    <div class="inputs"><label>${t('Source label','Источник')}<input class="name" maxlength="64" value="${h(s.name||'')}" placeholder="Zoom" required></label>
    <label>${t('Offset in seconds','Сдвиг, сек.')}<input class="offset" type="number" step="any" min="-86400" max="86400" value="${s.offset??0}"></label></div>
    <label class="tick"><input type="checkbox" class="partial" ${s.partial?'checked':''}>${t('Partial recording','Неполная запись')}</label>
    <input type="file" class="inputFile" accept=".vtt,.srt,.txt" aria-label="${t('Transcript file','Файл расшифровки')}">
    <textarea class="inputText" rows="3" required aria-label="${t('Timed text','Текст с метками времени')}" placeholder="${t('[00:42] Client: I am not ready.','[00:42] Клиент: Я не готов.')}">${h(s.text||'')}</textarea>
    </fieldset>`
}
let revising=null
function newSession(revise){
  if(!leave())return
  revising=revise?m:null
  const raw=revising?.raw
  pop(revise?t('New revision','Новая версия'):t('New session','Новая встреча'),`<form id="make">
    <p>${t('Only use material you have permission to process. Use case codes. Check that dates, speakers and recording identities match.','Используйте материалы, на обработку которых у вас есть разрешение. Указывайте коды. Сверьте дату, участников и идентификаторы записей.')}</p>
    ${revise?`<p class="notice">${t('A change starts a fresh review. Earlier versions remain available for export in this tab.','После изменения начинайте сверку заново. Старые версии доступны для экспорта до закрытия вкладки.')}</p>`:''}
    <div class="inputs">
    <label>${t('Case code','Код истории')}<input id="client" required maxlength="80" value="${h(raw?.client??(demo?'':m.raw.client))}" ${revise?'readonly':''}></label>
    <label>${t('Date','Дата')}<input id="date" type="date" value="${raw?.date||''}" required></label>
    <label>${t('Session title','Название встречи')}<input id="title" maxlength="160" required value="${h(raw?.title||'')}"></label>
    <label>${t('Tolerance · seconds','Допуск, сек.')}<input id="window" type="number" min="0.5" max="20" step=".5" value="${raw?.window??4}" required></label></div>
    <p class="hint">${t('Paste timed text or choose UTF-8 TXT, VTT or SRT for each source. Align clocks with signed offsets. Use the same speaker labels.','Вставьте текст с метками или выберите UTF-8 TXT, VTT или SRT для каждого источника. Устраните разницу часов сдвигом со знаком. Используйте одинаковые обозначения говорящих.')}</p>
    <div id="inputs">${(raw?.sources||[{name:'GPT'},{name:'Fathom'},{name:'Zoom'}]).map(sourceInput).join('')}</div>
    ${btn('addSource',ico('add')+t('Add transcript','Ещё расшифровка'),'plain block')}
    <label>${t('Separate summary · optional','Отдельная сводка · по желанию')}<textarea rows="3" id="summary" maxlength="30000">${h(raw?.summary||'')}</textarea></label>
    <label class="tick"><input id="same" type="checkbox" required>${t('I checked that these sources belong to one session.','Я проверил, что источники относятся к одной встрече.')}</label>
    <p class="message" role="status"></p>
    ${btn('build',ico('check')+t('Compare transcripts','Сверить расшифровки'),'solid block')}</form>`,true)
  $('make').onsubmit=e=>e.preventDefault()
}
async function readSource(item) {
  const file=item.querySelector('.inputFile').files[0]
  if(file)M.check(file.size<=6000000,'size')
  const text=file?new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(await file.arrayBuffer()):item.querySelector('.inputText').value
  return {name:item.querySelector('.name').value.trim(),offset:+item.querySelector('.offset').value,
    partial:item.querySelector('.partial').checked,text}
}
function activate(q){
  sessions=own;demo=false;notesOnly=true;filter=''
  select(q)
}
async function buildSession(){
  const form=$('make')
  if(!form.reportValidity())return
  const base=revising
  const data={id:base?.raw.id||crypto.randomUUID(),example:base?.raw.example??false,client:$('client').value.trim(),date:$('date').value,
    title:$('title').value.trim(),window:+$('window').value,summary:$('summary').value}
  const sources=await Promise.all([...form.querySelectorAll('fieldset')].map(readSource))
  const q=await M.analyze({...data,sources})
  if($('make')!==form||!modal.open)return
  M.check(!own.some(v=>v.raw.client===q.raw.client&&v.raw.example!==q.raw.example),'identity')
  if(base){
    if(base.revision===q.revision){modal.close();return}
    previous.set(q,[base,...(previous.get(base)||[])])
    dirty.delete(base)
    own.splice(own.indexOf(base),1,q)
  }else own.unshift(q)
  dirty.add(q);changes=true;activate(q)
}
async function openArchive(){
  const file=$('archive').files[0]
  M.check(file,'archive')
  M.check(file.size<64000000,'size')
  const data=JSON.parse(await file.text())
  if(!modal.open||!$('archive'))return
  if(data.proposals){
    M.check(!demo,'archive')
    const drafts=R.proposals(m,data)
    if(!drafts.size){modal.close();notify(t('No draft questions in this file.','В файле нет вопросов для проверки.'));return}
    aiNotes.set(m,new Map([...(aiNotes.get(m)||[]),...drafts]))
    const next=drafts.keys().next().value
    pairFilter=null
    select(m,next??pos)
    notify(t('Drafts loaded for review.','Черновики готовы к проверке.'))
    return
  }
  const q=data.schema?await M.unpack(data):await M.analyze(data)
  M.check(!own.some(v=>v.raw.id===q.raw.id),'exists')
  M.check(!own.some(v=>v.raw.client===q.raw.client&&v.raw.example!==q.raw.example),'identity')
  if(!modal.open||!$('archive'))return
  own.unshift(q);activate(q)
}
function setAudio(){
  const url=recordings.get(m)
  const player=$('player')
  if(!url)return
  player.onloadedmetadata=()=>{player.currentTime=Math.max(0,Math.min(player.duration,m.rows[pos].at-3))}
  player.src=url
}
modal.addEventListener('close',()=>{const audio=$('player');if(audio){audio.pause();audio.removeAttribute('src')}})
document.addEventListener('change',e=>{
  if(e.target.matches('.inputFile')){
    const item=e.target.closest('fieldset'),file=e.target.files[0]
    item.querySelector('.inputText').disabled=!!file
    if(!item.querySelector('.name').value&&file)item.querySelector('.name').value=file.name.replace(/\.[^.]+$/,'').slice(0,64)
  }
  if(e.target.id==='sound'&&e.target.files[0]){
    if(recordings.get(m))URL.revokeObjectURL(recordings.get(m))
    recordings.set(m,URL.createObjectURL(e.target.files[0]))
    setAudio()
  }
})
async function fileAction(k,a,control){
  if(k==='export')return showExport()
  if(k==='file'){
    const q=/^\d+$/.test(a)?previous.get(m)[+a]:m
    const name='session-'+q.raw.date+'-'+q.revision.slice(0,8)
    if(a==='md')download(R.markdown(q,ru),name+'.review.md','text/markdown;charset=utf-8')
    else {
      download(JSON.stringify(await M.pack(q),null,2),name+'.json','application/json')
      dirty.delete(q);changes=dirty.size>0
    }
    modal.close();return
  }
  if(!local)return
  if(k==='switch'&&leave()){
    if(demo)activate(own[0])
    else{demo=true;sessions=demos.get(ru)||await Examples.create(ru);demos.set(ru,sessions);select(sessions[0])}
  }
  if(k==='new')newSession(a==='revise'&&!demo)
  if(k==='restore'&&leave())pop(t('Open review','Открыть архив'),`<p>${t('Choose a session, an exported archive or a proposal file for the current session. JSON only.','Выберите встречу, сохранённый архив или подсказки для текущей встречи. Формат JSON.')}</p><input id="archive" type="file" accept=".json"><p class="message" role="status"></p>${btn('load',t('Open','Открыть'),'solid block')}`)
  if(k==='addSource'){
    if($('inputs').children.length>=12)return notify(t('Up to 12 sources.','До 12 источников.'))
    $('inputs').insertAdjacentHTML('beforeend',sourceInput())
    $('inputs').lastElementChild.querySelector('input').focus()
  }
  if(k==='dropSource'&&$('inputs').children.length>1){
    const box=control.closest('fieldset')
    if((!box.querySelector('textarea').value&&!box.querySelector('[type=file]').files.length)||confirm(t('Remove this input?','Убрать этот источник?')))box.remove()
  }
  if(k==='build'||k==='load'){
    control.disabled=true
    try {await (k==='build'?buildSession():openArchive())} finally {control.disabled=false}
  }
  if(k==='audio'){
    pop(t('Listen locally','Проверить по аудио'),`<p>${t('Select the corresponding recording. Playback starts three seconds before the cue when possible. Audio stays in the tab.','Выберите запись этой встречи. Позиция устанавливается за три секунды до реплики, если это возможно. Аудио остаётся во вкладке.')}</p>
      <input id="sound" type="file" accept="audio/*"><audio id="player" controls></audio>
      ${btn('jumpAudio',ico('sound')+ts(m.rows[pos].at),'plain block')}`)
    setAudio()
  }
  if(k==='jumpAudio'&&recordings.has(m))$('player').currentTime=Math.max(0,m.rows[pos].at-3)
}
language(ru).catch(showError)

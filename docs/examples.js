/* Entirely invented teaching examples. No vendor processed these conversations.
   The source labels stand for export formats in a review workflow. */
'use strict'
globalThis.Examples = (() => {
  const topics = [
    [
      ['A blank page','Чистый лист','I opened the document on Tuesday.','Я открыл документ во вторник.','a title','заголовок'],
      ['The first sentence','Первая строчка','The first sentence took most of the morning.','На первую строчку ушло почти всё утро.','an opening line','первую фразу'],
      ['Choosing a reader','Выбор читателя','It helps to picture just one reader.','Мне помогает представить одного читателя.','a reader profile','портрет читателя'],
      ['Writing by hand','От руки','I finished one page in my notebook.','Я дописал страницу в блокноте.','a handwritten page','рукописную страницу'],
      ['A second draft','Второй черновик','I kept the old version beside me.','Я оставил старую версию под рукой.','a second draft','второй черновик'],
      ['Reading aloud','Чтение вслух','The letter sounds different out loud.','Вслух письмо звучит иначе.','an audio note','голосовую заметку'],
      ['The envelope','Конверт','I put the letter in a blue envelope.','Я положил письмо в синий конверт.','a draft of the letter','черновик письма'],
      ['The Friday letter','Письмо в пятницу']
    ],[
      ['Joining a choir','Запись в хор','I found a choir close to home.','Я нашла хор недалеко от дома.','a list of questions','список вопросов'],
      ['A rehearsal room','Репетиционный зал','I liked the small rehearsal room.','Мне понравился маленький зал.','a rehearsal plan','план репетиции'],
      ['The first rehearsal','Первая репетиция','I joined in after the warm-up.','Я присоединилась после разминки.','a practice log','дневник занятий'],
      ['A familiar voice','Знакомый голос','I could hear my friend behind me.','За спиной слышала голос подруги.','a short duet','короткий дуэт'],
      ['Inviting a guest','Приглашение','I invited a friend to the rehearsal.','Я пригласила подругу на репетицию.','an invitation','приглашение'],
      ['A bigger stage','Большая сцена','There were more seats than I imagined.','Мест оказалось больше, чем я думала.','a seating plan','план зала'],
      ['Sharing a microphone','Один микрофон','We shared a microphone at rehearsal.','На репетиции мы делили один микрофон.','a sound check','проверку звука'],
      ['After the concert','После концерта','We went for tea after the concert.','После концерта мы пошли пить чай.','a small celebration','небольшой праздник']
    ],[
      ['A public garden','Общий сад','We saw the empty plot behind the library.','Мы увидели пустой участок за библиотекой.','a map','карту'],
      ['Asking for space','Поиск места','The library offered a sunny corner.','Библиотека предложила солнечный уголок.','a sketch','эскиз'],
      ['Buying seeds','Покупка семян','We chose yellow flowers.','Мы выбрали жёлтые цветы.','a shopping list','список покупок'],
      ['A broken spade','Сломанная лопата','We borrowed a spade from a neighbour.','Мы взяли лопату у соседа.','a list of tools','список инструментов'],
      ['A dry week','Неделя без дождя','I watered the seedlings after work.','После работы я поливал рассаду.','a watering schedule','график полива'],
      ['Sharing the work','Общее дело','Two volunteers took the early shift.','Два волонтёра вышли в утреннюю смену.','a shared schedule','общий график'],
      ['The first flower','Первый цветок','The first flower opened yesterday.','Вчера раскрылся первый цветок.','a photo diary','фотодневник'],
      ['Opening the garden','Открытие сада','We held the opening on Sunday.','Мы провели открытие в воскресенье.','a thank-you card','открытку с благодарностью']
    ]
  ]
  function build(ru,group,n) {
    const t=(a,b)=>ru?b:a
    const [enTitle,ruTitle,en,ruLine,plan,ruPlan]=topics[group][n]
    const main=group===0&&n===7
    const C=t('Client','Клиент'),P=t('Practitioner','Специалист')
    const proposed=t('I could prepare '+plan+' by Monday.','Можно подготовить '+ruPlan+' к понедельнику.')
    const delta=n+group+1
    const dialogue=main?[
      [4,P,t('What happened to the letter?','Что стало с письмом?')],
      [16,C,t('The letter is still in the blue envelope.','Письмо всё ещё в синем конверте.')],
      [28,P,t('How do you feel about Friday?','Что вы думаете о пятнице?')],
      [42,C,t('I am not ready to send the letter on Friday.','Я не готов отправить письмо в пятницу.')],
      [56,C,t('I want to read it one more time.','Хочу ещё раз его прочитать.')],
      [70,P,t('Shall we leave 15 minutes for that?','Оставим на это 15 минут?')],
      [84,C,t('I would like to read it here first.','Я хотел бы сначала прочитать его здесь.')],
      [98,P,t('We can return to the question next time.','Мы можем вернуться к вопросу в следующий раз.')]
    ]:[
      [5,P,t('What stayed with you this week?','Что запомнилось за эту неделю?')],
      [18,C,t(en,ruLine)],
      [33,P,t('What might be a manageable next step?','Какой следующий шаг кажется посильным?')],
      [49,C,proposed],
      [64,C,t('I have '+delta+' hours free.','У меня есть время до '+(10+delta)+':00.')],
      [82,P,t('Let’s come back to this at our next meeting.','Давайте вернёмся к этому на следующей встрече.')]
    ]
    const names=['GPT','Fathom','Zoom']
    if(group===2&&n===7) names.push(t('Local ASR','Локальная ASR'))
    const sources=names.map((name,s)=>{
      const cues=[]
      dialogue.forEach(([at,role,body],i)=>{
        if(main){
          if(s>0&&i===3) body=t('I am ready to send the letter on Friday.','Я готов отправить письмо в пятницу.')
          if(s===1&&i===5) body=body.replace('15','50')
          if(s===0&&i===6) return
          if(s===2&&i===7) role=C
        } else {
          if(s===1&&i===3) body=t('I will prepare '+plan+' by Monday.','Я подготовлю '+ruPlan+' к понедельнику.')
          if(s===2&&i===4) body=body.replace(/\d+/,x=>Number(x)+2)
          if(s===2&&n===2&&i>3) return
          if(s===3&&i===2) role=C
        }
        const time=at+[0,1,-1,2][s], clock=Megamozg.clock
        if(s===2) cues.push(clock(time)+'.000 --> '+clock(time+3)+'.000\n<v '+role+'>'+body+'</v>\n')
        else if(s===1) cues.push(role+' '+clock(time)+'\n'+body)
        else cues.push('['+clock(time)+'] '+role+': '+body)
      })
      return {name,text:(s===2?'WEBVTT\n\n':'')+cues.join('\n'),partial:s===2&&n===2}
    })
    const client=['A','B','C'][group],date=new Date(Date.UTC(2026,8,2+group+n*7)).toISOString().slice(0,10)
    return {client,id:client+'-'+(n+1),date,title:t(enTitle,ruTitle),sources,example:true,
      summary:main?t('The client agreed to send the letter on Friday. They discussed reading it again.',
                      'Клиент согласился отправить письмо в пятницу. Обсудили повторное чтение.'):
        n===2?'':t('The client promised to prepare '+plan+' by Monday.','Клиент обещает подготовить '+ruPlan+' к понедельнику.')}
  }
  async function create(ru) {
    const models=[]
    for(let g=0;g<topics.length;g++) for(let i=7;i>=0;i--){
      const m=await Megamozg.analyze(build(ru,g,i))
      Megamozg.decide(m,1,{source:0,kind:'reported',note:m.rows[1].cells[0].body})
      models.push(m)
    }
    return models
  }
  return {build,create}
})()

const modes={
 simple:{name:'Простое решение',info:'Без таймера. В конце проверим ответы, для которых есть ключ.',symbol:'<path d="M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4"/>'},
 learn:{name:'Обучение',info:'После ответа можно открыть доступные разборы и попробовать снова.',symbol:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>'},
 exam:{name:'Экзамен',info:'Таймер и автоматическая сдача. Результат в конце.',symbol:'<circle cx="12" cy="13" r="8.5"/><path d="M10 1h4m-2 12 4-4M19 6l1-1"/>'}
}
const runId=(type,id=code)=>'attempt:'+id+':'+type
function restoreAttempt(data,id){
 if(!data||data.bankRevision===2||id.length!==6)return data
 const s=keys[+id[0]-1]
 for(const j of official[s]?.replaced?.[+id.slice(1)-86001]||[]){
  if(data.answers)data.answers[j]=''
  for(const field of ['drafts','checked','flags','notes'])if(data[field])delete data[field][j]
 }
 return data
}
function stored(type,id=code){
 const raw=localStorage.getItem(runId(type,id))
 if(raw)return restoreAttempt(JSON.parse(raw),id)
 const old=JSON.parse(localStorage.getItem('run'+id)||'null')
 if(!old||(old.exam?'exam':'learn')!==type)return null
 // Keep answers recorded by the original auto-saving interface.
 old.type=type
 old.drafts={}
 old.started=old.end-minutes()*60000
 return restoreAttempt(old,id)
}
function preview(){
 clearInterval(clock)
 const blocked=ids.map(i=>pool[i]).find(q=>q[12]?.includes('только для просмотра'))
 if(blocked){
  layout(taskSource(blocked),'<p>'+blocked[12]+'</p><div class="problem fipiBody">'+blocked[4]+'</div>'+sourceLink(sub))
  return
 }
 const title=examIndex()>=0?'Вариант '+(examIndex()+1):'Своя работа'
 const cards=Object.entries(modes).map(([type,m])=>{
  const saved=stored(type)
  const expired=saved?.exam&&saved.end<=Date.now()
  const label=expired?'Посмотреть результат':saved?'Продолжить · '+(saved.at+1)+' из '+ids.length:'Начать'
  return `<section class="modePanel ${type}Mode">
   <span class="modeicon">${icon(m.symbol)}</span>
   <strong>${m.name}</strong>
   <span class="description">${type==='exam'?minutes()+' мин. ':''}${m.info}</span>
   <button class="choice begin ${type}" onclick="start('${type}')" aria-label="${label} · ${m.name}">${label} <span>→</span></button></section>`
 }).join('')
 page.innerHTML='<nav>'+action('← К предмету',"go(sub)")+' '+action('Все варианты',"go(sub+'/sets')")+'</nav>'+
 hero(title,subjects[sub][0]+' · '+ids.length+' зад.')+
 overlapNotice()+(ids.some(i=>!pool[i][7])?'<p class="muted note">Без ключа и разбора — '+ids.filter(i=>!pool[i][7]).length+' из '+ids.length+'. Ответы на них сохранятся без оценки.</p>':'')+'<h2>Как будем решать?</h2><div class="choices">'+cards+'</div>'+
 '<div class="row extras">'+action('В конструктор','editVariant()')+action('Поделиться','share()')+action('Печать / PDF','printing()')+
 '<small class="number grow">№ '+code+'</small></div>'+
 '<details class="contents"><summary>Состав работы · '+ids.length+'</summary>'+
 ids.map((i,j)=>'<div class="row"><b class="grow">'+(j+1)+'. '+builderTopic(pool[i])+'</b><small>'+levels[pool[i][2]]+' · '+taskSource(pool[i])+'</small></div>').join('')+'</details>'
 window.scrollTo(0,0)
}
function save(){
 try{
  session.bankRevision=2
  localStorage.setItem(runId(session.type),JSON.stringify(session))
  const old=JSON.parse(localStorage.getItem('run'+code)||'null')
  if(old&&(old.exam?'exam':'learn')===session.type)localStorage.removeItem('run'+code)
 }catch{
  if(!$('#storageError'))page.insertAdjacentHTML('afterbegin','<p role="alert" id="storageError">Не удалось сохранить работу в браузере. До сдачи не закрывайте страницу.</p>')
 }
}
function start(type,repeat=false){
 if(!repeat&&!stored(type)&&unseen(sub,ids).length!==ids.length){
  popup('<h2>В работе есть повторы</h2>'+overlapNotice()+action('Решить исходную работу',"modal.close();start('"+type+"',true)"))
  return
 }
 session=stored(type)??{type,exam:type==='exam',started:Date.now(),end:Date.now()+minutes()*60000,at:0,answers:ids.map(()=>''),drafts:{},checked:{},flags:{},notes:{}}
 save()
 task()
}
function accepted(){return session.answers.filter(Boolean).length}
function stateOf(i){
 if(Object.hasOwn(session.drafts,i))return 'draft'
 if(!session.answers[i])return ''
 if(session.type==='learn'&&correct(i)!==null)return correct(i)?'right':'wrong'
 return 'recorded'
}
function numbers(){
 const strip=$('.numbers')
 const statuses={draft:'черновик',right:'верно',wrong:'ошибка',recorded:'ответ принят'}
 strip.innerHTML=ids.map((_,n)=>{
  const state=stateOf(n),flag=session.flags[n]
  return `<button aria-label="Задание ${n+1}, ${statuses[state]||'без ответа'}${flag?', отмечено':''}" ${n===session.at?'aria-current="step"':''} class="${state}${flag?' flagged':''}" onclick="task(${n})">${n+1}</button>`
 }).join('')
 const selected=strip.querySelector('[aria-current]')
 strip.scrollLeft=selected.offsetLeft-(strip.clientWidth-selected.offsetWidth)/2
 const count=accepted()
 $('#progress').textContent='Принято '+count+' из '+ids.length
 $('#percent').textContent=Math.round(100*count/ids.length)+'%'
 $('.track div').style.width=$('#percent').textContent
 if(selected.offsetTop+selected.offsetHeight>strip.clientHeight||selected.offsetTop<strip.scrollTop)strip.scrollTop=selected.offsetTop-strip.clientHeight/2
}
function showState(){
 const j=session.at,q=pool[ids[j]],state=stateOf(j)
 const info={
  draft:'Черновик сохранён. Нажмите «Готово», чтобы принять изменения.',
  right:'Верно! Ответ принят.',
  wrong:'Ответ принят. Пока неверно — можно попробовать ещё.',
  recorded:!q[7]?'Ответ принят без оценки. Для этого задания пока нет ключа.':session.type==='learn'?'Ответ принят. Откройте решение и сверьте свои шаги.':'Ответ принят. Можно изменить его до сдачи.'
 }
 if(pairs(q))info['']='Введите пять пар и нажмите «Готово».'
 const feedback=$('#feedback')
 feedback.className=state
 feedback.textContent=info[state]||'Подтвердите ответ кнопкой «Готово» или клавишей Enter.'
 $('#confirmAnswer').disabled=!!state&&state!=='draft'
 $('#confirmAnswer').textContent=state&&state!=='draft'?'✓ Принято':'Готово'
 $('#reveal').innerHTML=session.type==='learn'&&session.answers[j]?help(q):''
 $('#undoDraft').hidden=state!=='draft'
 if(state==='draft'&&session.answers[j])feedback.textContent='Изменения не приняты. До подтверждения учитывается предыдущий ответ.'
 numbers()
}
function confirmAnswer(){
 if(session.exam&&Date.now()>=session.end)return finish(true)
 const j=session.at,field=$('#answer'),v=field.value.trim()
 if(!v){$('#feedback').textContent='Введите ответ перед подтверждением.';field.focus();return}
 session.answers[j]=v
 rememberAnswer(sub,ids[j],v,session.type==='learn')
 delete session.drafts[j]
 session.checked[j]=true
 field.value=v
 field.blur()
 save()
 showState()
}
function undoDraft(){
 delete session.drafts[session.at]
 $('#answer').value=session.answers[session.at]
 save()
 showState()
}
function toggleFocus(){
 const btn=$('#focusMode')
 const focused=btn.getAttribute('aria-pressed')!=='true'
 btn.setAttribute('aria-pressed',focused)
 btn.title=focused?'Вернуть навигацию':'Скрыть навигацию'
 $('.practice').classList.toggle('focused',focused)
 session.focused=focused
 save()
 if(!focused)numbers()
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&document.querySelector('.practice.focused')&&!document.querySelector('#theme[aria-expanded=true]'))toggleFocus()
})
function task(j=session.at){
 if(session.exam&&Date.now()>=session.end)return finish(true)
 clearInterval(clock)
 session.at=j
 const q=pool[ids[j]],exam=session.exam,learn=session.type==='learn'
 const hint=pairs(q)?'5 пар чисел, по одной в строке':q[5]===null?'Ответ или ход решения':String(q[5]).includes(' ')?'Числа через пробел':'Ваш ответ'
 const field=q[5]===null||pairs(q)?'<textarea rows="'+(pairs(q)?5:2)+'" id="answer" aria-label="Ответ"></textarea>':'<input id="answer" aria-label="Ответ" autocomplete="off" autocapitalize="off" enterkeyhint="done">'
 const timer=icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')
 const focusIcon=icon('<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>')
 const pencil=icon('<path d="M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4"/>')
 const mode=modes[session.type]
 page.innerHTML=`<section class="practice${session.focused?' focused':''}">
 <div class="toolbar">
 ${action(icon('<path d="M20 12H4m7-7-7 7 7 7"/>')+'<span>Режимы</span>','leave()','backModes')}
 <div class="identity">${icon(mode.symbol)}<b>${mode.name}</b></div>
 ${exam||learn?'<span class="clock">'+timer+'<span id="time"></span></span>':''}
 <button id="focusMode" aria-pressed="${!!session.focused}" aria-label="Режим фокусировки" title="${session.focused?'Вернуть навигацию':'Скрыть навигацию'}" onclick="toggleFocus()">${focusIcon}</button>
 ${action('Завершить','askFinish()','endAttempt')}
 </div>
 <aside class="map">
  <div class="mapTitle"><h3>Задания</h3><span id="percent"></span></div>
  <div id="progress"></div>
  <div class="track"><div></div></div>
  <div class="jumpStrip">
   <div class="numbers" aria-label="Задания"></div>
   <button class="overview" onclick="reviewWork()" aria-label="Обзор заданий" title="Обзор заданий">
    ${icon('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>')}<span>Обзор заданий</span>
   </button>
  </div>
  <div class="legend"><span>Текущее</span><span>Отмечено</span></div>
 </aside>
 <div class="panel question">
 <div class="questionTop">
  <div class="questionNo">Задание ${String(j+1).padStart(2,'0')} <span>из ${ids.length}</span></div>
  <button id="scratch" aria-label="Черновик" aria-controls="pad" aria-expanded="false" onclick="togglePad()">${pencil}<span>Черновик</span></button>
  <button id="flag" aria-pressed="${!!session.flags[j]}" aria-label="Отметить задание" title="Отметить задание" onclick="flag()">${icon('<path d="M5 22V3q4-2 7 0t7 0v11q-4 2-7 0t-7 0"/>')}</button>
 </div>
 <h2>${q[1]}</h2>
 <p class="sourceMeta">${taskSource(q)} · ${levels[q[2]]} · ${sourceLink(sub)}</p>
 ${q[12]?'<p class="sourceMeta">'+q[12]+'</p>':''}
 <p class="sourceMeta">${q[11].replace(/^Задание №\d+\. */,'')}</p>
 <div class="problem fipiBody">${q[4]}</div>
 <div class="pad" id="pad" hidden><div class="row"><input id="ink" type="color" value="#28265c" aria-label="Цвет"><input id="width" type="range" min="2" max="18" value="4" aria-label="Толщина"><button id="eraser" aria-pressed="false">Ластик</button><button id="undo">Отменить</button><button id="redo">Повторить</button></div><canvas width="1000" height="420"></canvas>${action('Очистить','wipe()')}<p><textarea id="notes" placeholder="Заметки" rows="3"></textarea></p></div>
 <div class="entry">${field}<button id="confirmAnswer" onclick="confirmAnswer()">Готово</button></div>
 <div id="feedback" role="status"></div><button hidden id="undoDraft" onclick="undoDraft()">Отменить ввод</button>
 <div id="reveal"></div>
 <div class="navrow"><small>${taskSource(q)}</small>${action('← Назад','task('+(j-1)+')','prev')}${j<ids.length-1?action('Далее →','task('+(j+1)+')','primary'):action('К результатам','askFinish()','primary')}</div>
 </div></section>`
 $('.backModes').setAttribute('aria-label','Вернуться к выбору режима')
 $('.prev').disabled=j===0
 const input=$('#answer')
 if(sub==='physics')$('.problem').insertAdjacentHTML('beforeend','<details class="constants"><summary>Справочные данные</summary><div>g ≈ 10 м/с² · ρ воды = 1000 кг/м³ · c воды = 4200 Дж/(кг·К)<br>R ≈ 8,31 Дж/(моль·К) · k ≈ 1,38 · 10⁻²³ Дж/К · Nₐ ≈ 6,02 · 10²³ моль⁻¹<br>c ≈ 3 · 10⁸ м/с · h ≈ 6,63 · 10⁻³⁴ Дж·с · e ≈ 1,6 · 10⁻¹⁹ Кл · kₑ ≈ 9 · 10⁹ Н·м²/Кл²</div></details>')
 input.placeholder=q[14]?'Ответ в '+q[14]:hint
 if(q[14])input.setAttribute('aria-label',input.placeholder)
 input.value=session.drafts[j]??session.answers[j]
 input.oninput=()=>{
  const wasDraft=Object.hasOwn(session.drafts,j)
  if(input.value===session.answers[j])delete session.drafts[j]
  else session.drafts[j]=input.value
  save()
  if(wasDraft!==Object.hasOwn(session.drafts,j))showState()
 }
 input.onkeydown=e=>{if(e.key==='Enter'&&(!pairs(q)||e.ctrlKey||e.metaKey)&&!e.isComposing&&!e.shiftKey){e.preventDefault();confirmAnswer()}}
 draw(j)
 showState()
 if(exam||learn){clock=setInterval(tick,500);tick()}
 window.scrollTo(0,0)
}
function togglePad(){
 const pad=$('.pad')
 pad.hidden=!pad.hidden
 $('#scratch').setAttribute('aria-expanded',!pad.hidden)
 if(!pad.hidden)pad.scrollIntoView({block:'nearest'})
}
function leave(){clearInterval(clock);preview()}
function flag(){
 const j=session.at
 session.flags[j]=!session.flags[j]
 $('#flag').setAttribute('aria-pressed',session.flags[j])
 numbers()
 save()
}
function tick(){
 const left=Math.ceil((session.end-Date.now())/1000)
 if(session.exam&&left<=0)return finish(true)
 const t=session.exam?left:Math.max(0,Math.floor((Date.now()-session.started)/1000))
 $('#time').textContent=[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(x=>String(x).padStart(2,'0')).join(':')
}
function askFinish(){reviewWork(true)}
function reviewWork(submit=false){
 if(session.exam&&Date.now()>=session.end)return finish(true)
 const pending=Object.keys(session.drafts).length
 const entries=ids.map((i,j)=>{
  const draft=Object.hasOwn(session.drafts,j),blank=!session.answers[j],marked=!!session.flags[j]
  const label=draft?'Черновик':blank?'Без ответа':'Принято'
  return {i,j,draft,blank,marked,label}
 })
 const tabs=[['all','Все'],['blank','Без ответа'],['draft','Черновики'],['marked','Отмечено']]
 const flags=tabs.map(([key,title])=>{
  const n=key==='all'?entries.length:entries.filter(e=>e[key]).length
  return `<button data-filter="${key}" aria-pressed="${key==='all'}" ${n?'':'disabled'}>${title} <b>${n}</b></button>`
 }).join('')
 const warning=submit&&pending?'<p class="draftAlert">Неподтверждённые изменения не попадут в результат. Открой черновик и нажми «Готово», чтобы учесть новый ответ.</p>':''
 const title=submit?'Завершить работу?':'Обзор заданий'
 modal.innerHTML=`<section class="review">
  <div class="reviewHead"><h2>${title}</h2><button aria-label="Закрыть" onclick="modal.close()">×</button></div>
  <div class="reviewStats">Принято ${accepted()} из ${ids.length}</div>
  ${warning}
  <div class="tabs">${flags}</div>
  <div class="jumpList"></div>
  <div class="reviewActions">
   ${action('Вернуться','modal.close()')}
   ${submit?action('Сдать работу','finish()','primary'):''}
  </div>
 </section>`
 const list=modal.querySelector('.jumpList')
 function show(filter){
  for(const btn of modal.querySelectorAll('[data-filter]'))btn.setAttribute('aria-pressed',btn.dataset.filter===filter)
  list.innerHTML=entries.filter(e=>filter==='all'||e[filter]).map(({i,j,draft,blank,marked,label})=>
   `<button data-jump="${j}" ${j===session.at?'aria-current="step"':''}>
    <b>${j+1}</b><span>${builderTopic(pool[i])}${marked?'<i aria-label="Отмечено">⚑</i>':''}</span>
    <small class="${draft?'pending':blank?'blank':'done'}">${label}</small>
   </button>`).join('')
  list.scrollTop=0
 }
 modal.querySelector('.tabs').onclick=e=>{
  const btn=e.target.closest('[data-filter]')
  if(btn)show(btn.dataset.filter)
 }
 list.onclick=e=>{
  const btn=e.target.closest('[data-jump]')
  if(btn){modal.close();task(+btn.dataset.jump)}
 }
 show(submit&&pending?'draft':'all')
 modal.showModal()
}
function finish(expired=false){
 clearInterval(clock)
 modal.close()
 ids.forEach((i,j)=>rememberAnswer(sub,i,session.answers[j],true))
 localStorage.removeItem(runId(session.type))
 const n=ids.filter((_,j)=>correct(j)).length
 const auto=ids.filter(i=>pool[i][5]!==null).length
 const retry=ids.filter(needsRetry)
 const rows=ids.map((i,j)=>{
  const state=!session.answers[j]?'missed':correct(j)===null?'manual':correct(j)?'right':'wrong'
  return {i,j,state}
 })
 const labels={right:'Верно',wrong:'Ошибка',missed:'Без ответа',manual:'Без оценки'}
 const filters=[['all','Все'],['wrong','Ошибки'],['missed','Пропуски'],['manual','Без оценки'],['right','Верно']]
 const tabs=filters.map(([state,title])=>{
  const count=state==='all'?ids.length:rows.filter(r=>r.state===state).length
  return count?`<button aria-pressed="${state==='all'}" onclick="filterResults(this)" data-outcome="${state}">${title} <b>${count}</b></button>`:''
 }).join('')
 const items=rows.map(({i,j,state})=>{
  const q=pool[i]
  return `<details class="resultItem" data-state="${state}">
   <summary><b>${j+1}</b><span>${builderTopic(q)}</span><small>${labels[state]}</small></summary>
   <div class="resultBody">
    <div class="problem fipiBody">${q[4]}</div>
    <div class="answers"><div>Твой ответ <b class="given"></b></div>
    ${q[5]===null?'':'<div>Верный ответ <div class="keyAnswer">'+answerText(q)+'</div></div>'}</div>
    <div class="explain">${q[7]?'<strong>Решение</strong>'+q[7]:'Нет проверенного разбора. '+taskSource(q)+' · '+sourceLink(sub)}</div>
   </div>
  </details>`
 }).join('')
 const manual=rows.filter(row=>row.state==='manual').length
 const heading=auto?'Верно '+n+' из '+auto:'Работа завершена'
 const score=auto?Math.round(100*n/auto):null
 page.innerHTML=`<section class="results">
   <nav>${back()}</nav>
   <div class="resultIntro">
    <div><div class="eyebrow">${modes[session.type].name} · ${subjects[sub][0]}</div>
    <h1>${heading}</h1>
    <p>Принято ответов — ${accepted()} из ${ids.length}.${manual?' Из них без оценки — '+manual+'.':''}</p>
    ${expired?'<p>Время вышло. Учтены подтверждённые ответы.</p>':''}</div>
    ${auto?'<div class="scoreRing" title="Доля верных ответов в заданиях с автоматической проверкой" style="--score:'+score+'%" aria-label="Верно среди автоматически проверяемых заданий"><b>'+score+'%</b></div>':''}
   </div>
   <div class="row resultActions">${unseen(sub).length?action('Новое задание','randomTask()','primary'):'<strong>Все задания предмета пройдены</strong>'}${action('К варианту','preview()')}
    ${retry.length?action('Повторить ошибки и пропуски · '+retry.length,'retryMissed()','primary'):''}
   </div>
   <h2>Разбор заданий</h2>
   <div class="tabs">${tabs}</div>
   <div class="resultList">${items}</div>
  </section>`
 document.querySelectorAll('.given').forEach((el,j)=>el.textContent=session.answers[j]||'—')
 window.scrollTo(0,0)
}
function filterResults(button){
 const filter=button.dataset.outcome
 for(const el of page.querySelectorAll('[data-outcome]'))el.setAttribute('aria-pressed',el===button)
 for(const row of page.querySelectorAll('.resultItem'))row.hidden=filter!=='all'&&row.dataset.state!==filter
}
function needsRetry(i,j){return !session.answers[j]||correct(j)===false}
function retryMissed(){
 const path=sub+'/'+encode(ids.filter(needsRetry))
 if(location.hash==='#'+path)preview()
 else go(path)
}


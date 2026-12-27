let selection=[],heldAnswers=[]
const builderCache=new Map()
const builderKey=()=> 'fipi-builder-v1:'+sub
const contentKey=i=>taskKey(sub,i)
const distinctTasks=list=>[...new Set(list.map(contentKey))].length
function loadBuilder(){
 const key=builderKey()
 if(builderCache.has(key))return builderCache.get(key)
 try{
  const state=JSON.parse(localStorage.getItem(key))
  if(state&&Array.isArray(state.list)&&state.list.length<=16000&&state.list.every(i=>Number.isInteger(i)&&pool[i])){
   return {list:state.list,unique:state.unique!==false&&distinctTasks(state.list)===state.list.length}
  }
 }catch{}
 return {list:[],unique:true}
}
function persistBuilder(list,unique){
 const key=builderKey(),state={list:[...list],unique}
 builderCache.set(key,state)
 try{localStorage.setItem(key,JSON.stringify(state));return true}catch{return false}
}
function editVariant(){
 const old=loadBuilder()
 if(old.list.length&&encode(ordered(old.list))!==encode(ordered(ids))){
  popup('<h2>Заменить подборку?</h2><p>В конструкторе по этому предмету уже есть '+quantity(old.list.length)+'. Текущий вариант заменит их. Ответы в начатых работах сохранятся.</p>'+action('Заменить','useVariant()','primary'))
 }else useVariant()
}
function useVariant(){
 modal.close()
 persistBuilder(ids,distinctTasks(ids)===ids.length)
 go(sub+'/build')
}
function ordered(list){return [...list].sort((a,b)=>pool[a][0]-pool[b][0])}
function build(){
 const state=loadBuilder()
 heldAnswers=state.list.filter(i=>answered(sub,i))
 selection=state.list.filter(i=>!answered(sub,i))
 page.innerHTML=`<section class="builder">
  <div class="buildTitle">
   <nav>${action('← '+subjects[sub][0],"go(sub)")}</nav>
   <h1>Конструктор <em>варианта</em></h1>
  </div>
  <div class="catalogue">
   <label class="freshToggle"><input type="checkbox" id="freshOnly" checked onchange="toggleFresh()"> Только без ответа <span id="freshInfo"></span></label>
   <div class="filterrow">
    <div class="topicSearch">${icon('<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>')}
     <input type="search" id="findTopic" placeholder="Код ФИПИ или тема" aria-label="Номер или тема" oninput="filterBuilder()">
    </div>
    <div id="levels" role="group" aria-label="Проверка">
     ${levels.map((x,i)=>'<button aria-pressed="'+(i===0)+'" onclick="filterLevel('+i+')">'+(i?x:'Все')+'</button>').join('')}
    </div>
   </div>
   <div class="listHead"><span>№</span><span>Тема</span><span>В базе</span><span>Количество</span></div>
   <div id="groups"></div>
  </div>
  <aside class="basket">
   <div class="basketTop">
    <h2>Мой вариант</h2>
    <strong id="total" aria-live="polite"></strong>
    ${artFor(sub)}
   </div>
   <div class="basketOptions">
    <label class="unique">Без повторов<input id="unique" type="checkbox" role="switch" checked onchange="toggleRepeats()"></label>
    <div class="chosen" id="chosen"></div>
    <button class="clearSelection" onclick="resetBuilder()">Сбросить выбор</button>
   </div>
   <div class="saveStatus" role="status"></div>
   <div id="error" role="status"></div>
   <div class="assembleRow">
    <button class="expandBasket" aria-expanded="false" onclick="showBasket(this)"><span>Мой вариант</span><b></b></button>
    ${action('Создать вариант '+icon('<path d="M5 12h14m-6-6 6 6-6 6"/>'),'assemble()','primary')}
   </div>
  </aside>
 </section>`
 $('#unique').checked=state.unique
 groups()
}
function quantity(n){
 const d=n%10
 return n+' '+(n%100>=11&&n%100<=14?'заданий':d===1?'задание':d>1&&d<5?'задания':'заданий')
}
function showBasket(btn){
 const open=btn.getAttribute('aria-expanded')!=='true'
 btn.setAttribute('aria-expanded',open)
 $('.basket').classList.toggle('expanded',open)
}
function removeSelected(n){
 const i=selection.findLastIndex(i=>pool[i][0]===n)
 if(i>=0)selection.splice(i,1)
 total()
 const next=$('.chosen [data-num="'+n+'"]')||$('.chosen button')||$('.assembleRow .primary')
 next.focus({preventScroll:true})
}
function counter(title){
 return `<div class="counter"><button aria-label="Убрать · ${title}" onclick="step(this,-1)">−</button><b>0</b><button aria-label="Добавить · ${title}" onclick="step(this,1)">+</button></div>`
}
function groups(){
 const titleList=topics[sub].split('|')
 $('#groups').innerHTML=titleList.map((title,k)=>{
  const rows=pool.map((q,i)=>({q,i})).filter(({q})=>q[0]===k+1&&!q[12]?.includes('только для просмотра'))
  const names=[...new Set(rows.map(({q})=>builderTopic(q)))]
  const sections=names.map(t=>{
   const checks=rows.filter(({q})=>builderTopic(q)===t).map(({q,i})=>
    `<div class="prototype" data-code="${q[3]}" data-level="${q[2]}">
      <label><input type="checkbox" value="${i}" onchange="pick(this)">
      <span>${levels[q[2]]} · ${taskSource(q)}</span><b></b></label><div class="fipiBody" data-question="${i}"></div>
    </div>`).join('')
   return `<section class="topic" data-topic="${t}">
    <div class="grouphead"><button aria-expanded="false" onclick="expandGroup(this)">${t}</button>${counter(t)}</div>
    <div hidden>${checks}</div></section>`
  }).join('')
  return `<section class="panel group" data-title="${title}" data-index="${k+1}">
    <div class="grouphead"><button aria-expanded="false" onclick="expandGroup(this)"><span class="index">${String(k+1).padStart(2,"0")}</span><span class="topicName">${title}</span><small class="available"></small></button>${counter('№ '+(k+1))}</div>
    <div hidden>${sections}</div>
   </section>`
 }).join('')+'<p id="noRows" hidden>Подходящих заданий пока нет. Измените уровень или запрос.</p>'
 filterBuilder()
}
function expandGroup(button){
 const body=button.parentElement.nextElementSibling
 body.hidden=!body.hidden
 if(!body.hidden&&button.closest('section').classList.contains('topic')){
  for(const el of body.querySelectorAll('[data-question]')){
   el.innerHTML=pool[+el.dataset.question][4]
   el.removeAttribute('data-question')
  }
 }
 button.setAttribute('aria-expanded',!body.hidden)
}
function filterLevel(n){
 document.querySelectorAll('#levels button').forEach((el,i)=>el.setAttribute('aria-pressed',i===n))
 filterBuilder()
}
function normalized(text){return text.toLowerCase().replaceAll('ё','е').trim()}
function toggleFresh(){
 if(!$('#freshOnly').checked){
  selection.push(...heldAnswers)
  heldAnswers=[]
 }
 filterBuilder()
}
function filterBuilder(){
 const fresh=$('#freshOnly').checked
 if(fresh){
  heldAnswers.push(...selection.filter(i=>answered(sub,i)))
  selection=selection.filter(i=>!answered(sub,i))
 }
 $('#freshInfo').textContent=fresh?'Доступно · '+unseen(sub).length+(heldAnswers.length?' · Из подборки скрыто: '+heldAnswers.length:''):'Включены повторы'
 const level=[...document.querySelectorAll('#levels button')].indexOf($('#levels [aria-pressed=true]'))
 const query=normalized($('#findTopic').value).replace(/^№\s*/,'').replace(/^0+(?=\d)/,'')
 const unique=$('#unique').checked
 const chosen=new Map(selection.map(i=>[contentKey(i),i]))
 const displayed=new Set()
 for(const group of document.querySelectorAll('.group')){
  const match=group.dataset.index===query||normalized(group.dataset.title).includes(query)
  for(const topic of group.querySelectorAll('.topic')){
   const visible=match||normalized(topic.dataset.topic).includes(query)
   for(const p of topic.querySelectorAll('.prototype')){
    const i=+p.querySelector('input').value,key=contentKey(i)
    p.hidden=fresh&&answered(sub,i)||(!visible&&!p.dataset.code.toLowerCase().includes(query))||!!level&&+p.dataset.level!==level||unique&&(displayed.has(key)||chosen.has(key)&&chosen.get(key)!==i)
    if(!p.hidden)displayed.add(key)
   }
   topic.hidden=!topic.querySelector('.prototype:not([hidden])')
  }
  group.hidden=!group.querySelector('.topic:not([hidden])')
  group.querySelector('.available').textContent=group.querySelectorAll('.prototype:not([hidden])').length
 }
 $('#noRows').textContent=fresh&&!unseen(sub).length?'Все задания уже пройдены. Чтобы выбрать их для повторения, отключи «Только без ответа».':'Подходящих заданий пока нет. Измени фильтры или запрос.'
 $('#noRows').hidden=!!$('.group:not([hidden])')
 total()
}
function toggleRepeats(){
 const limit=$('#unique')
 if(limit.checked&&distinctTasks(selection)<selection.length){
  limit.checked=false
  popup('<h2>Убрать повторы?</h2><p>Останется по одному экземпляру каждого задания.</p>'+action('Убрать повторы','deduplicate()','primary'))
 }else filterBuilder()
}
function deduplicate(){
 const seen=new Set()
 selection=selection.filter(i=>{
  const key=contentKey(i)
  if(seen.has(key))return false
  seen.add(key)
  return true
 })
 $('#unique').checked=true
 modal.close()
 filterBuilder()
}
function resetBuilder(){
 if(selection.length)popup('<h2>Очистить выбранные задания?</h2>'+action('Сбросить выбор','modal.close();selection=[];heldAnswers=[];filterBuilder()','primary'))
}
function pick(el){
 const i=+el.value
 if(el.checked){
  if(selection.length>=16000){el.checked=false;return}
  selection.push(i)
 }else selection=selection.filter(x=>x!==i)
 total()
}
function step(button,d){
 const parent=button.closest('section')
 const options=[...parent.querySelectorAll('.prototype:not([hidden]) input')].map(el=>+el.value)
 if(d>0){
  const selected=new Set(selection.map(contentKey))
  const remaining=options.filter(i=>!$('#unique').checked||!selected.has(contentKey(i)))
  if(!remaining.length){$('#error').textContent='Все подходящие задания добавлены.';return}
  if(selection.length>=16000){$('#error').textContent='Достигнут предел размера работы.';return}
  selection.push(remaining[Math.floor(Math.random()*remaining.length)])
 }else{
  const k=selection.findLastIndex(i=>options.includes(i))
  if(k>=0)selection.splice(k,1)
  else{$('#error').textContent='В текущем фильтре нет выбранных заданий.';return}
 }
 total()
}
function total(){
 const counts=new Map()
 for(const i of selection)counts.set(i,(counts.get(i)||0)+1)
 for(const el of document.querySelectorAll('.prototype input')){
  const n=counts.get(+el.value)||0
  el.checked=n>0
  el.parentElement.querySelector('b').textContent=n>1?'× '+n:''
 }
 for(const s of document.querySelectorAll('.group,.topic')){
  const list=[...s.querySelectorAll('.prototype:not([hidden]) input')]
  const sum=list.reduce((n,el)=>n+(counts.get(+el.value)||0),0)
  s.querySelector('.counter b').textContent=sum
  s.classList.toggle('picked',sum>0)
  s.querySelector('.counter button').disabled=sum===0
 }
 const hidden=selection.length-[...document.querySelectorAll('.group:not([hidden])>.grouphead .counter b')].reduce((n,b)=>n+Number(b.textContent),0)
 $('#total').textContent=quantity(selection.length)
 $('.expandBasket b').textContent=quantity(selection.length)
 $('.clearSelection').hidden=!selection.length
 const byNumber=new Map()
 for(const i of selection){
  const n=pool[i][0]
  byNumber.set(n,(byNumber.get(n)||0)+1)
 }
 $('#chosen').innerHTML=selection.length?[...byNumber].sort(([a],[b])=>a-b).map(([n,k])=>
  `<div><span>№ ${n}</span><span>${topics[sub].split('|')[n-1]}</span><b>×${k}</b>
  <button data-num="${n}" onclick="removeSelected(${n})" aria-label="Убрать одно задание № ${n}">×</button></div>`).join(''):
  '<p>Нажми «+» рядом с темой или раскрой её, чтобы выбрать конкретное задание.</p>'
 const saved=persistBuilder([...selection,...heldAnswers],$('#unique').checked)
 $('.saveStatus').textContent=saved?'':'Подборка доступна только до перезагрузки страницы.'
 $('#error').textContent=hidden?'Вне фильтра · '+hidden+'. Они тоже войдут в вариант.':''
}
function assemble(){
 if($('#freshOnly').checked)filterBuilder()
 if(!selection.length){$('#error').textContent='Добавьте хотя бы одно задание.';return}
 const list=ordered(selection)
 go(sub+'/'+encode(list))
}

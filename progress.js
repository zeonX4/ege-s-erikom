// Append-only bank positions keep links stable. All aliases share one history entry.
const historyIds={}, progressBySubject={}
let historyVolatile=false
function initProgress(){
 for(const s of keys){
  const first=new Map()
  historyIds[s]=bank[s].map((q,i)=>{
   const key=taskKey(s,i)
   if(!first.has(key))first.set(key,i)
   return first.get(key)
  })
  progressBySubject[s]=new Map()
 }
 try{
  const saved=[]
  for(let j=0;j<localStorage.length;j++){
   const k=localStorage.key(j)
   const hit=/^ege:answered:(math|physics|it|chem):(\d+)$/.exec(k)
   if(hit){const i=official[hit[1]].oldMap[+hit[2]];if(i!=null)progressBySubject[hit[1]].set(historyIds[hit[1]][i],localStorage.getItem(k))}
   const fresh=/^fipi:answered:(math|physics|it|chem):([A-F0-9]{6})$/.exec(k)
   if(fresh&&byCode[fresh[1]].has(fresh[2]))progressBySubject[fresh[1]].set(historyIds[fresh[1]][byCode[fresh[1]].get(fresh[2])],localStorage.getItem(k))
   else if(/^(attempt:|run\d)/.test(k))saved.push(k)
  }
  // Old completed sessions were deleted. Import confirmed answers still on disk.
  for(const k of saved){
   const m=/^(?:attempt:(\d+):(learn|simple|exam)|run(\d+))$/.exec(k)
   if(!m)continue
   const id=m[1]||m[3],s=keys[+id[0]-1],list=decode(id)
   if(!list)continue
   let data
   try{data=restoreAttempt(JSON.parse(localStorage.getItem(k)),id)}catch{continue}
   list.forEach((i,j)=>{
    const value=data?.answers?.[j]
    if(typeof value==='string'&&value.trim()&&!answered(s,i))
     rememberAnswer(s,i,value,m[2]==='learn'||(!m[2]&&!data.exam))
   })
  }
 }catch{historyVolatile=true}
}
function answered(s,i){return progressBySubject[s].has(historyIds[s][i])}
function unseen(s,list=availableIndices(s)){
 const found=new Set()
 return list.filter(i=>{
  const id=historyIds[s][i]
  if(answered(s,i)||found.has(id))return false
  found.add(id)
  return true
 })
}
function rememberAnswer(s,i,value,grade){
 if(!value?.trim())return
 const id=historyIds[s][i],q=bank[s][i],log=progressBySubject[s]
 const outcome=q[5]===null?'manual':!grade?'pending':checkValue(s,q,value)?'right':'wrong'
 if(log.get(id)==='right'||log.get(id)===outcome||outcome==='pending'&&log.has(id))return
 log.set(id,outcome)
 try{localStorage.setItem('fipi:answered:'+s+':'+bank[s][id][3],outcome)}
 catch{historyVolatile=true}
}
function reviewList(s,status){
 return availableIndices(s).filter(i=>progressBySubject[s].get(historyIds[s][i])===status)
}
function progressPanel(s){
 const total=availableIndices(s).length,left=unseen(s).length
 const wrong=reviewList(s,'wrong').length
 return `<section class="studyProgress">
  <div class="row"><strong class="grow">Новых заданий осталось — ${left} из ${total}</strong>
  ${wrong?action('Повторить ошибки · '+wrong,"go(sub+'/'+encode(reviewList(sub,'wrong')))"):''}</div>
  <progress max="${total}" value="${total-left}" aria-label="Заданий с подтверждённым ответом"></progress>
  <small>Ответ дан на ${total-left} из ${total}. После подтверждения ответа задание больше не попадает в новую подборку. ${historyVolatile?'История может не сохраниться после закрытия страницы.':'История хранится в этом браузере.'}</small>
 </section>`
}
function onlyFresh(){
 const list=unseen(sub,ids)
 if(!list.length)return allDone(sub)
 go(sub+'/'+encode(list))
}
function overlapNotice(){
 const left=unseen(sub,ids).length
 if(left===ids.length)return ''
 const repeats=ids.filter(i=>answered(sub,i)).length
 return `<section class="studyProgress"><strong>${repeats?'Уже отвечено — '+repeats+' из '+ids.length:'В работе есть повторяющиеся задания'}</strong>
 <p>Исходный состав сохранён. ${left?'Можно отдельно решить только новые задания.':'Новых заданий в этой работе нет.'}</p>
 ${left?action('Только новые · '+left,'onlyFresh()','primary'):action('К предмету','go(sub)')}</section>`
}
function allDone(s){
 popup('<h2>Новых заданий больше нет</h2><p>Ты уже ответил на все задания по этому предмету. Для повторения открой готовый вариант или выбери задания в конструкторе.</p>'+action('К вариантам',"modal.close();go('"+s+"/sets')"))
}
function randomTask(s=sub,auto=false){
 const fresh=unseen(s).filter(i=>!auto||bank[s][i][5]!=null)
 if(auto&&!fresh.length)return popup('Все доступные задания с автопроверкой уже решены.')
 if(!fresh.length)return allDone(s)
 const bag='bag-fipi2'+s+(auto?'-auto':'')
 let list=[]
 try{list=JSON.parse(localStorage.getItem(bag)||'[]')}catch{}
 const allowed=new Set(fresh)
 list=Array.isArray(list)?list.filter(i=>allowed.has(i)):[]
 if(!list.length)list=fresh
 const pick=list.splice(Math.floor(Math.random()*list.length),1)
 try{localStorage.setItem(bag,JSON.stringify(list))}catch{}
 const path=s+'/'+encode(pick,s)
 if(location.hash==='#'+path)preview()
 else go(path)
}
window.addEventListener('storage',e=>{
 const hit=/^fipi:answered:(math|physics|it|chem):([A-F0-9]{6})$/.exec(e.key||'')
 if(!hit)return
 const [,s,k]=hit,log=progressBySubject[s],id=byCode[s].get(k);if(id==null)return
 if(e.newValue)log.set(+id,e.newValue)
 else log.delete(+id)
 if(!sub)renderDaily()
 else if(s===sub){
  if($('#freshOnly'))filterBuilder()
  else if($('.hub'))subject()
  else if($('.forms'))sets()
  else if($('.choices'))preview()
 }
})


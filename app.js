const $=s=>document.querySelector(s),page=$('#page'),modal=$('dialog')
const icon=d=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>'
const icons=[icon('<rect x="2" y="3" width="20" height="14" rx="3"/><path d="M12 17v4m-5 0h10"/>'),icon('<path d="M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"/>'),icon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>')]
const names=['Системная','Тёмная','Светлая'],system=matchMedia('(prefers-color-scheme:light)'),menu=$('#themes'),toggle=$('#theme')
let mode=0
try{mode=Number(localStorage.ericTheme)||0}catch{}
function paint(){
 document.body.classList.toggle('light',mode===2||(!mode&&system.matches))
 toggle.innerHTML=icons[mode]+'<span>'+names[mode]+'</span>'+icon('<path d="m6 9 6 6 6-6"/>')
 menu.innerHTML='<small>Оформление</small>'+names.map((n,i)=>'<button aria-pressed="'+(mode===i)+'">'+icons[i]+n+(mode===i?icon('<path d="m5 12 5 5L20 6"/>'):'')+'</button>').join('')
 Array.from(menu.children).slice(1).forEach((b,i)=>b.onclick=()=>{mode=i;paint();try{localStorage.ericTheme=i}catch{}showMenu(false);toggle.focus()})
}
function showMenu(open){menu.hidden=!open;toggle.setAttribute('aria-expanded',open)}
toggle.onclick=()=>showMenu(menu.hidden)
document.addEventListener('click',e=>{if(!e.target.closest('.picker'))showMenu(false)})
document.addEventListener('focusin',e=>{if(!e.target.closest('.picker'))showMenu(false)})
document.addEventListener('keydown',e=>{
 if(menu.hidden)return
 if(e.key==='Escape'){showMenu(false);toggle.focus()}
 if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();let list=[...menu.querySelectorAll('button')];list[(list.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:2))%3].focus()}
})
system.onchange=paint
paint()
const keys=Object.keys(subjects),levels=['Все задания','Автопроверка','Самопроверка','Без ключа']
let sub,pool,code,ids,session,clock
const action=(title,fn,cls='')=>'<button class="'+cls+'" onclick="'+fn+'">'+title+'</button>'
const go=path=>{location.hash=path}
const back=()=>action('← Предметы',"go('')")+' '+action(subjects[sub][0],"go(sub)")


function serial(s,i){return String((keys.indexOf(s)+1)*100000+86001+i)}
function encode(list,s=sub){
 const original=i=>official[s].removed.reduce((n,r)=>n>=r?n+1:n,i)
 return (keys.indexOf(s)+1)+'90000'+list.map(i=>String(original(i)+1).padStart(4,'0')).join('')
}
function decode(s){
 if(!/^[1234]\d{5,}$/.test(s)||s.length>64006)return
 const k=keys[+s[0]-1]
 if(s.length===6)return variants[k][+s.slice(1)-86001]
 let list
 if(s.startsWith('90000',1)&&s.length>=10&&(s.length-6)%4===0){
  const removed=official[k].removed
  list=s.slice(6).match(/..../g).map(x=>Number(x)-1).map(i=>removed.includes(i)?null:i-removed.filter(r=>r<i).length)
 }else if(s.startsWith('0000',1)&&s.length>=8&&(s.length-5)%3===0){
  list=s.slice(5).match(/.../g).map(x=>official[k].oldMap[Number(x)-1])
 }
 if(list?.length&&list.every(i=>bank[k][i]))return list
}
function examIndex(){
 if(!/^\d{6}$/.test(code)||+code[0]!==keys.indexOf(sub)+1)return -1
 const i=+code-Number(serial(sub,0))
 return variants[sub][i]?i:-1
}
function minutes(){const max=sub==='chem'?210:235;return examIndex()>=0?max:Math.min(max,ids.length*5)}
function hero(title,caption){
 return '<div class="hero '+sub+'">'+artFor(sub)+'<div><small>'+caption+'</small><h1>'+title+'</h1></div></div>'
}
function layout(title,content){
 page.innerHTML='<nav>'+back()+'</nav>'+hero(title,subjects[sub][0]+' · ЕГЭ 2027')+content
}

function subject(){
 page.innerHTML=action('← Все предметы',"go('')",'back')+hero(subjects[sub][0],'ЕГЭ 2027 · '+quantity(bank[sub].length)+' ФИПИ')+
 progressPanel(sub)+'<section class="hub"><div><h2>Тренировка</h2><p>'+workCount(variants[sub].length)+' · '+quantity(countsBySubject[sub])+' в каждом</p>'+action('Готовые варианты ↗',"go(sub+'/sets')",'tile primary')+'</div>'+
 '<div><h2>По номеру</h2><p>Введи код ФИПИ или номер работы</p>'+workForm()+'</div>'+
 '<div><h2>Конструктор</h2><p>Выбери тему и вид проверки</p>'+action('Собрать вариант ↗',"go(sub+'/build')",'tile')+'</div></section>'+
 '<div class="row extras">'+action('С автопроверкой','randomTask(sub,true)')+action('Случайное задание','randomTask()')+action('Калькулятор баллов','calc()')+'</div><p class="muted note">'+sourceLink(sub)+' · С разбором — '+bank[sub].filter(q=>q[7]).length+', с автопроверкой — '+bank[sub].filter(q=>q[5]!=null).length+'. Решения подготовлены для сайта и не являются официальными ключами ФИПИ. Файлы и рисунки открываются с сайта ФИПИ.</p>'
 lookup(page.querySelector('form'))
}
function popup(html){
 modal.innerHTML=html+'<p>'+action('Закрыть','modal.close()')+'</p>'
 modal.showModal()
}

function calc(){
 popup('<h2>Учебный результат</h2>Количество верных ответов из '+countsBySubject[sub]+'<p><input type="number" min="0" max="'+countsBySubject[sub]+'" value="0" oninput="sum(this)" aria-label="Верных ответов"></p><h2 id="sum">0%</h2>Доля выполненных заданий без перевода в тестовые баллы ЕГЭ.')
}
function sum(el){$('#sum').textContent=el.value&&el.validity.valid?Math.round(el.value/countsBySubject[sub]*100)+'%':'Проверьте число'}
function sets(){
 layout('Готовые варианты','<div class="row"><strong class="grow">'+workCount(variants[sub].length)+' · '+quantity(countsBySubject[sub])+' · '+(sub==='chem'?210:235)+' минут</strong></div><p class="muted">Подборки из открытого банка без повторов. Сначала идут задания с проверкой. Состав отличается от экзаменационного КИМ.</p><div class="forms">'+variants[sub].map((list,i)=>{
 const n=serial(sub,i),left=unseen(sub,list).length
 return action('<small>№ '+n+'</small><strong>Вариант '+(i+1)+'</strong><span>'+((localStorage.getItem('run'+n)||Object.keys(modes).some(t=>localStorage.getItem(runId(t,n))))?'Продолжить':left===list.length?'Открыть':left?'Новых · '+left:'Повторить')+' ↗</span>',"go(sub+'/'+"+n+")",'formcard')
 }).join('')+'</div>')
}

function share(){
 popup('<h2>Ссылка на вариант</h2><p>Для локальной копии передайте номер тому, у кого есть эта версия сайта.</p><input readonly id="url"><p>'+action('Копировать','copyLink(this)')+'</p>')
 $('#url').value=location.protocol==='file:'?code:location.href
}
async function copyLink(b){$('#url').select();try{await navigator.clipboard.writeText($('#url').value);b.textContent='Скопировано'}catch{b.textContent='Нажмите Ctrl+C'}}
function printing(){
 popup('<h2>Печать или сохранение в PDF</h2><p>Отключите колонтитулы в окне печати.</p>'+['Только задания','С ответами','С решениями'].map((x,i)=>action(x,'paper('+i+')')).join(' '))
}
function paper(k){
 modal.close()
 if(!$('#print'))document.body.insertAdjacentHTML('beforeend','<section id="print"></section>')
 $('#print').innerHTML='<h2>'+subjects[sub][0]+' · № '+code+'</h2>'+ids.map((i,j)=>'<article><b>'+(j+1)+'.</b> '+pool[i][4]+'<p>Ответ __________________</p>'+'</article>').join('')+(k?'<h2 class="key">Ответы</h2>'+ids.map((i,j)=>'<article>'+(j+1)+'. '+answerText(pool[i])+' '+(k===2?pool[i][7]:'')+'</article>').join(''):'')
 window.print()
}
function correct(j){return checkValue(sub,pool[ids[j]],session.answers[j])}
function checkValue(sub,q,value){
 if(q[5]===null)return null
 let v=value.trim().toLowerCase().replaceAll(',','.').replace(/[−–]/g,'-')
 const ans=String(q[5])
 if(!v)return false
 if(q[13]==='letter')return v.replace(/\s/g,'').replace(/^a/,'а')===ans.toLowerCase()
 if(q[13]==='set'||q[13]==='sequence'){
  if(!/^\d+(?:[\s,;]+\d+)*$/.test(value.trim()))return false
  const digits=value.replace(/\D/g,'')
  return q[13]==='set'?[...digits].sort().join('')===[...ans].sort().join(''):digits===ans
 }
 if(/^-?\d{16,}$/.test(ans))return /^[+-]?\d+$/.test(v)&&BigInt(v)===BigInt(ans)
 if(sub==='physics'&&[5,14,18,20].includes(q[8]))return v.replace(/\s/g,'').split('').sort().join('')===ans.split('').sort().join('')
 if(sub==='it'&&q[8]===4)return v===ans
 if(!/^[\d. -]+$/.test(ans))return v.replace(/\s/g,'')===ans
 let fields=v.split(/[\s;]+/),target=ans.split(' ')
 return fields.length===target.length&&fields.every((x,i)=>/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(x)&&Number(x)===Number(target[i]))
}
async function copyExample(button){
 const codeBlock=button.closest('.example').querySelector('code')
 try{
  await navigator.clipboard.writeText(codeBlock.textContent)
  button.textContent='Скопировано'
 }catch{
  const range=document.createRange()
  range.selectNodeContents(codeBlock)
  const selection=window.getSelection()
  selection.removeAllRanges()
  selection.addRange(range)
  button.textContent='Код выделен'
 }
 setTimeout(()=>button.textContent='Копировать',2200)
}
function pairs(q){return sub==='it'&&q[8]===25&&String(q[5]).split(' ').length===10}
function answerText(q){
 if(!pairs(q))return q[14] ? q[5]+' '+q[14] : q[5]??(q[7]?'Самопроверка':'Нет ключа')
 const lines=q[5].match(/\d+ \d+/g)
 return '<pre class="pairs">'+lines.join('\n')+'</pre>'
}
function help(q){
 if(!q[7])return '<p>Ответ сохранён без оценки. Для сверки найди задание '+q[3]+' в банке ФИПИ.</p>'+sourceLink(sub)
 const sections=[['Подсказка',q[6]],['Решение',q[7]]]
 if(q[5]!==null)sections.push(['Ответ',answerText(q)])
 return sections.map(([title,html])=>'<details name="lessonHelp"><summary>'+title+'</summary><div class="explain">'+html+'</div></details>').join('')
}
function draw(j){
 let canvas=$('.pad canvas'),ctx=canvas.getContext('2d'),lines=session.notes[j]??=[],line
 function point(e){let r=canvas.getBoundingClientRect();return [Math.round((e.clientX-r.left)*1000/r.width),Math.round((e.clientY-r.top)*420/r.height)]}
 function stroke(l){ctx.globalCompositeOperation=l.erase?"destination-out":"source-over";ctx.beginPath();ctx.lineCap="round";ctx.lineJoin="round";ctx.lineWidth=l.width;ctx.strokeStyle=l.color;l.points.forEach(p=>ctx.lineTo(...p));ctx.stroke()}
 const future=[],erase=$('#eraser')
 function redraw(){ctx.clearRect(0,0,1000,420);lines.forEach(stroke);save()}
 erase.onclick=()=>erase.setAttribute('aria-pressed',erase.getAttribute('aria-pressed')!=='true')
 $('#undo').onclick=()=>{if(lines.length)future.push(lines.pop());redraw()}
 $('#redo').onclick=()=>{if(future.length)lines.push(future.pop());redraw()}
 redraw()
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);future.length=0;let erasing=erase.getAttribute("aria-pressed")==="true";line={points:[point(e)],width:erasing?40:+$("#width").value,color:$("#ink").value,erase:erasing};lines.push(line)}
 canvas.onpointermove=e=>{if(line){line.points.push(point(e));stroke({...line,points:line.points.slice(-2)})}}
 canvas.onlostpointercapture=()=>{line=null;save()}
 $('#notes').value=session['text'+j]||''
 $('#notes').oninput=e=>{session['text'+j]=e.target.value;save()}
}
function wipe(){session.notes[session.at].length=0;$('.pad canvas').getContext('2d').clearRect(0,0,1000,420);save()}
function route(){
 clearInterval(clock);modal.close();showMenu(false)
 let [s,p]=location.hash.slice(1).split('/')
 sub=keys.includes(s)?s:null
 syncNav(sub,p)
 $('#home').hidden=!!sub;page.hidden=!sub
 window.scrollTo(0,0)
 if(!sub){renderDaily();page.replaceChildren();document.body.style.removeProperty('--accent');return}
 pool=bank[sub]
 if(p==='sets')sets()
 else if(p==='build')build()
 else if(p&&+p[0]===keys.indexOf(sub)+1&&(ids=decode(p))){code=p;preview()}
 else if(p)layout('Работа недоступна','<p>Эта ссылка устарела или относится к работе, исключённой при переходе на открытый банк ФИПИ. Состав работы не заменён.</p>'+action('К новым вариантам',"go(sub+'/sets')"))
 else subject()
}
initProgress()
renderHome()
animateArt()
window.onhashchange=route
route()

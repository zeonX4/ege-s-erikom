let currentSlide=0,resetSculpture
function slide(delta){
 resetSculpture()
 const slides=[[1,'Стеклянная петля в форме знака бесконечности'],[0,'Трилистник из стекла'],[2,'Закрученная стеклянная лента']]
 currentSlide=(currentSlide+delta+slides.length)%slides.length
 const [file,alt]=slides[currentSlide]
 const im=$('.model img')
 im.src='assets/shape'+file+'.webp'
 im.alt=alt
 $('#position').innerHTML='0'+(currentSlide+1)+' <i>/ 03</i>'
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)im.animate([{opacity:.1,scale:.92,rotate:'-6deg'},{opacity:1,scale:1,rotate:'0deg'}],{duration:480,easing:'ease-out'})
}
function mobileMenu(){
 popup('<h2>Меню</h2><div class="destinations">'+action('Главная',"modal.close();go('')")+action('Варианты',"modal.close();openArea('sets')")+action('Конструктор',"modal.close();openArea('build')")+'</div>')
}
function openArea(area){
 if(sub&&area!=='random')return go(sub+'/'+area)
 const heading={sets:'Готовые варианты',build:'Конструктор',random:'Случайное задание'}
 popup('<small class="eyebrow">'+heading[area]+'</small><h2>Выбери предмет</h2><div class="destinations">'+keys.map((s,i)=>action('<img src="assets/shape'+(s==='chem'?0:i+3)+'.webp" alt="">'+subjects[s][0]+'<span>↗</span>',"modal.close();"+(area==='random'?"randomTask('"+s+"')":"go('"+s+"/"+area+"')"))).join('')+'</div>')
}
function lookup(form){
 form.onsubmit=e=>{
  e.preventDefault()
  const n=form.querySelector('input').value.trim().replace(/^№\s*/,'')
  if(!decode(n)&&bankLookup(n))return
  if(decode(n)){
   modal.close()
   const dest=keys[+n[0]-1]+'/'+n
   if(location.hash==='#'+dest)route()
   else go(dest)
  }else form.nextElementSibling.textContent='Код не найден. Проверь предмет и номер.'
 }
}
function searchWork(){
 popup('<h2>Найти задание или вариант</h2><p>Введи код задания ФИПИ или номер работы.</p>'+workForm())
 lookup(modal.querySelector('form'))
 modal.querySelector('input').focus()
}
function workForm(){
 return '<form class="row find"><input class="grow" placeholder="Код ФИПИ или работы" aria-label="Код ФИПИ или работы" autocapitalize="characters" required><button>Найти →</button></form><div role="status"></div>'
}
function artFor(s){
 return '<img class="object" src="assets/shape'+(s==='chem'?0:keys.indexOf(s)+3)+'.webp" alt="" draggable="false">'
}
function renderHome(){
 const totalWorks=keys.reduce((sum,s)=>sum+variants[s].length,0)
 $('#totals').textContent=workCount(totalWorks)+' / '+keys.reduce((sum,s)=>sum+bank[s].length,0)+' заданий'
 $('#totals').dataset.total=$('#totals').textContent.split('/')[1].trim()
 $('.grid').innerHTML=keys.map((s,i)=>{
  const title=subjects[s][0].replace(' ','<br>')
  const arrow=icon('<path d="M5 19 19 5M6 5h13v13"/>')
  return '<a href="#'+s+'" class="card '+s+'">'+artFor(s)+'<h3>'+title+'</h3><span class="cardInfo">'+quantity(bank[s].length)+'</span><span class="round">'+arrow+'</span></a>'
 }).join('')
 renderDaily()
}
function renderDaily(){
 const date=new Date(),day=Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000)
 let s,list
 for(let j=0;j<keys.length;j++){
  s=keys[(day+j)%keys.length]
  list=unseen(s)
  if(list.length)break
 }
 if(!list.length){$('#daily').innerHTML='<h2>Все задания пройдены</h2><p>Для повторения выбери предмет.</p>';return}
 const short=list.filter(i=>!bank[s][i][4].includes('<')&&bank[s][i][4].length<250&&bank[s][i][7])
 if(short.length)list=short
 const index=list[Math.floor(day/keys.length)%list.length],q=bank[s][index]
 const dateTitle=date.toLocaleDateString('ru-RU',{day:'numeric',month:'long'})
 $('#daily').innerHTML='<div><div class="eyebrow">'+dateTitle+'</div><h2>Задание дня</h2></div><div><b>'+subjects[s][0]+' · '+q[1]+'</b><p>'+(short.length?q[4]:'Задание ФИПИ · '+q[3])+'</p></div>'+action('Решить ↗',"go('"+s+"/"+encode([index],s)+"')")
}
function animateArt(){
 resetSculpture=mountSculpture()
 for(const box of document.querySelectorAll('.card')){
  box.onpointermove=e=>{
   if(e.pointerType!=='mouse')return
   const r=box.getBoundingClientRect()
   box.style.setProperty('--shift-x',((e.clientX-r.left)/r.width-.5)*18+'px')
   box.style.setProperty('--shift-y',((e.clientY-r.top)/r.height-.5)*16+'px')
  }
  box.onpointerleave=()=>{box.style.removeProperty('--shift-x');box.style.removeProperty('--shift-y')}
 }
}
function syncNav(s,p){
 for(const el of document.querySelectorAll('[data-part]')){
  if(el.dataset.part===(!s?'home':p))el.setAttribute('aria-current','page')
  else el.removeAttribute('aria-current')
 }
}


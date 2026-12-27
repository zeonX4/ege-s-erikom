const dict=fn=>Object.fromEntries(Object.keys(bank).map(s=>[s,fn(s)]))
const topics=dict(s=>official[s].topics),countsBySubject=dict(s=>official[s].size),variants=dict(s=>official[s].works)
const byCode=dict(s=>new Map(bank[s].map((q,i)=>[q[3],i])))
const taskKey=(s,i)=>bank[s][i][10]
const distinctBank=dict(s=>bank[s].flatMap((q,i)=>q[10]===i&&!q[12]?.includes('только для просмотра')?[i]:[]))
const availableIndices=s=>distinctBank[s].slice()
const taskSource=q=>'ФИПИ · '+q[3]
const builderTopic=q=>q[1]
function sourceLink(s){
 return '<a class="sourceLink" href="'+official[s].url+'" target="_blank" rel="noopener noreferrer">Открытый банк ФИПИ ↗</a>'
}
function bankLookup(n){
 if(!/^[A-F0-9]{6}$/i.test(n))return false
 const matches=(sub?[sub]:keys).filter(s=>byCode[s].has(n.toUpperCase()))
 if(!matches.length)return false
 const path=s=>s+'/'+encode([byCode[s].get(n.toUpperCase())],s)
 if(matches.length>1){
  popup('<h2>Выбери предмет</h2>'+matches.map(s=>action(subjects[s][0],"modal.close();go('"+path(s)+"')")).join(''))
  return true
 }
 modal.close()
 if(location.hash==='#'+path(matches[0]))route()
 else go(path(matches[0]))
 return true
}
function workCount(n){
 const d=n%10
 return n+' '+(n%100>=11&&n%100<=14?'вариантов':d===1?'вариант':d>1&&d<5?'варианта':'вариантов')
}
document.addEventListener('error',e=>{
 const im=e.target
 if(im.tagName!=='IMG'||!im.src.startsWith('https://ege.fipi.ru/'))return
 const a=document.createElement('a')
 a.textContent='Открыть рисунок на сайте ФИПИ ↗'
 a.href=im.src
 a.target='_blank'
 a.rel='noopener noreferrer'
 a.className='sourceLink'
 im.replaceWith(a)
},true)


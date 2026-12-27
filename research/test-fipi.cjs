const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url=process.env.SITE_URL||require('url').pathToFileURL(process.cwd()+'/dist/index.html').href
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await b.newPage({viewport:{width:375,height:812}})
 p.setDefaultTimeout(7500)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await p.goto(url)
 await p.waitForSelector('.card.chem')
 console.log(await p.locator('#totals').textContent(),await p.locator('.card').allTextContents())
 const result=await p.evaluate(()=>{
 let all=0
 for(const s of keys){
  const pool=bank[s]
  if(variants[s].flat().concat(availableIndices(s)).some(i=>pool[i][12]?.includes('только для просмотра')))throw Error('damaged')
  if(pool.some(q=>!/^([0-9A-F]{6})$/.test(q[3])||!q[4]||!q[0]))throw Error('invalid '+s)
  if(new Set(pool.map(q=>q[3])).size!==pool.length)throw Error('code')
  for(let i=0;i<pool.length;i++){
   const q=pool[i]
   if(q[5]!==null&&!checkValue(s,q,q[5]))throw Error('answer '+q[3])
   if(decode(encode([i],s))[0]!==i)throw Error('link')
  }
  if(variants[s].flat().length!==new Set(variants[s].flat().map(i=>taskKey(s,i))).size)throw Error('repeat')
  all+=pool.length
 }
 return all
 })
 assert.equal(result,8810)
 for(const s of ['chem','math','physics','it']){
  await p.goto(url+'#'+s)
  await p.waitForSelector('.hub')
  console.log(s,await p.locator('.hub').innerText())
  await p.goto(url+'#'+s+'/build')
  await p.waitForFunction(k=>sub===k&&document.querySelector('.available'),s)
  console.log('builder',await p.locator('.available').allTextContents(),await p.evaluate(()=>document.documentElement.scrollWidth))
  await p.locator('.group:not([hidden])>.grouphead>button').first().click()
  await p.locator('.topic:not([hidden])>.grouphead>button:visible').first().click()
  await p.waitForSelector('.prototype:visible .fipiBody:not([data-question])')
  await p.goto(url+'#'+s+'/sets')
  await p.waitForSelector('.formcard')
  await p.locator('.formcard').first().click()
  await p.click('.choice.learn')
  await p.waitForSelector('#answer')
  const ans=await p.evaluate(()=>pool[ids[0]][5])
  await p.fill('#answer',String(ans||'ответ'))
  await p.click('#confirmAnswer')
  assert(await p.evaluate(()=>answered(sub,ids[0])))
  await p.evaluate(()=>finish())
  await p.waitForSelector('.results')
 }
 await p.goto(url+'#chem')
 await p.locator('.hub input').fill('510009')
 await p.locator('.hub input').press('Enter')
 await p.click('.choice.learn')
 await p.fill('#answer','4,48')
 await p.click('#confirmAnswer')
 assert(await p.evaluate(()=>correct(0)))
 await p.reload()
 assert(await p.evaluate(()=>answered('chem',byCode.chem.get('510009'))))
 for(const s of ['math','chem','physics','it']){
  await p.goto(url+'#'+s)
  await p.waitForFunction(k=>sub===k&&document.querySelector('.hub'),s)
  await p.getByRole('button',{name:'С автопроверкой',exact:true}).click()
  await p.click('.choice.learn')
  await p.waitForSelector('#answer')
  const k=await p.evaluate(()=>pool[ids[0]][5])
  assert(k!=null)
  await p.fill('#answer',String(k))
  await p.click('#confirmAnswer')
  assert(await p.evaluate(()=>correct(0)&&!unseen(sub).includes(ids[0])))
 }
 await p.goto(url+'#math/185001')
 await p.getByText('Работа недоступна').waitFor()
 assert.deepEqual(errors,[])
 console.log('PASS')
 }finally{await b.close()}
})()

const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const hash=t=>require('node:crypto').createHash('sha256').update(t).digest('hex').slice(0,12)
const root=path.join(__dirname,'..'),dist=path.join(root,'dist')
const read=name=>fs.readFileSync(path.join(root,name),'utf8')
const write=(name,body)=>fs.writeFileSync(path.join(dist,name),body)
fs.mkdirSync(dist,{recursive:true})
for(const name of ['assets','materials'])fs.cpSync(path.join(root,name),path.join(dist,name),{recursive:true})
for(const name of fs.readdirSync(root)){
 if(/\.(js|css)$/.test(name)&&!name.startsWith('official-')&&name!=='answers.js')write(name,read(name))
}
const bank={},byCode={}
for(const s of ['math','chem','physics','it']){
 const text=read('official-'+s+'.js').trim()
 const prefix='bank.'+s+'='
 assert(text.startsWith(prefix)&&text.endsWith(';'))
 bank[s]=JSON.parse(text.slice(prefix.length,-1))
 byCode[s]=new Map(bank[s].map((q,i)=>[q[3],i]))
}
eval(read('answers.js'))
const totals=Object.values(bank).flat()
assert.equal(totals.length,8810)
assert.equal(bank.math[byCode.math.get('042F86')][5],'6')
assert.equal(totals.filter(q=>q[7]).length,8810)
assert.equal(totals.filter(q=>q[5]!=null).length,7191)
const ids=new Map(require('./m21-ids.json').map((code,i)=>[code,i]))
let images=0
bank.math.forEach((q,i)=>{
 let j=0
 q[4]=q[4].replace(/src="https:\/\/ege\.fipi\.ru\/docs\/[^"]+"/g,src=>{
   const name=(ids.get(q[3])??(1000+i))+'-'+j++
   const bytes=fs.readFileSync(path.join(__dirname,'m21-images',name+'.png'))
   const mime=({8950:'png',ffd8:'jpeg',4749:'gif'})[bytes.subarray(0,2).toString('hex')]
   assert(mime,name)
   images++
   return 'src="data:image/'+mime+';base64,'+bytes.toString('base64')+'"'
 })
})
assert.equal(images,454)
for(const [s,rows] of Object.entries(bank)){
 const body='bank.'+s+'='+JSON.stringify(rows)+';\n'
 write('official-'+s+'.js',body)
 console.log(s,rows.length,rows.filter(q=>q[7]).length,rows.filter(q=>q[5]!=null).length)
}
const html=read('index.html').replace('<script src="answers.js"></script>','').replace(/<script src="([\w.-]+\.js)"/g,(_,name)=>'<script src="'+name+'?v='+hash(fs.readFileSync(path.join(dist,name)))+'"')
assert(!html.includes('answers.js'))
write('index.html',html)
console.log('release',hash(html))

// Run with node scripts/test_site.cjs before publishing.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const pub=path.resolve(__dirname,'../public')
const read=n=>fs.readFileSync(path.join(pub,n),'utf8')
const html=read('index.html'),app=read('app.js')
const {checkEdition,validRow}=require('../public/edition.js')
const schools=JSON.parse(read('schools.json')),d=JSON.parse(read('data.json'))
checkEdition(schools,d)
for(const name of ['edition.js','app.js','exceljs.min.js','jszip.min.js','style.css']){
 assert(html.includes('"'+name))
 assert(fs.statSync(path.join(pub,name)).size>0)
}
assert(html.indexOf('edition.js')<html.indexOf('app.js'))
assert(!/ratings\.js|#vic1=|window\.localScores\s*=/.test(html),'Private dashboard in public export')
assert(!fs.readdirSync(pub).some(s=>/\.(xlsx|env|csv|pem)$|^(ratings|scores)\./i.test(s)))
for(const file of fs.readdirSync(pub)){
 if(!/\.(html|js|json|css|svg)$/i.test(file))continue
 const body=read(file)
 assert(!/#vic1=[A-Za-z0-9_-]{20,}/.test(body),'Found a personal link in '+file)
 assert(!/window\.localScores\s*=/.test(body),'Found bundled grades in '+file)
}
assert(!schools.some(s=>Object.keys(s).some(k=>/score|grade|overall|academic/i.test(k))))
for(const grade of ['A+','A','A−']){
 assert(html.includes('data-band="'+grade+'"'))
 assert(validRow([grade,'A',85]))
}
assert(!validRow(['A','',80]))
assert(!validRow(['A','A',110]))
assert(!validRow(['<script>','A',70]))
assert.throws(()=>checkEdition(schools.slice(1),d))
assert.throws(()=>checkEdition([...schools.slice(1),schools[1]],d))
assert.throws(()=>checkEdition(schools,{...d,homes:[{}]}))
assert.throws(()=>checkEdition(schools,{...d,web:[{url:'javascript:false'}]}))
assert.throws(()=>checkEdition(schools,{...d,date:'2026-02-31'}))
assert.throws(()=>checkEdition(schools,{...d,source:'Domain',updated:null}))
assert.throws(()=>checkEdition(schools,{...d,homes:null}))
console.log('Site files, school directory, grade validation, privacy checks and property data passed')


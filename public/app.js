const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const bundled=new Map(Object.entries(window.localScores||{}))
const storageKey='schoolsideGrades'
let grades=new Map(bundled),selected=''
function alertUser(message){
 const box=$('dataNotice')
 box.hidden=false;box.textContent=message
}
try{
 for(const [n,row] of new Map(JSON.parse(localStorage.getItem(storageKey)||'[]')))
  if(typeof n==='string'&&validRow(row))grades.set(n,row)
}catch{}
function persistGrades(){
 try{localStorage.setItem(storageKey,JSON.stringify([...grades]))}
 catch{alertUser('This browser cannot save scores. They will stay visible in this tab.')}
}
// The private edition builds a personal bookmark. The fragment never enters the HTTP request.
// Validate the exact directory and edition before applying it, even if a link was edited.
async function loadBookmark(ss){
 if(!location.hash.startsWith('#vic1='))return
 try{
  const code=location.hash.slice(6)
  if(!/^[A-Za-z0-9_-]+$/.test(code)||code.length!==ss.length*2)throw Error()
  const payload=JSON.stringify(ss.map(s=>s.name))+code
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload))
  if(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')!=='f563097d58b754e8b33a982be560b26f990f7a69d5c8e8c4985800aebb63dd8a')throw Error()
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
  const letters=['A+','A','A−','B+','B']
  const updated=new Map(grades)
  for(const [i,s] of ss.entries()){
   const pair=alphabet.indexOf(code[i*2])
   const row=[letters[Math.floor(pair/5)],letters[pair%5],50+alphabet.indexOf(code[i*2+1])]
   if(!validRow(row))throw Error()
   updated.set(s.name,row)
  }
  grades=updated;persistGrades()
  try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 }catch{
  alertUser('This grade link is incomplete or out of date. Open your private Schoolside copy or choose the Excel workbook.')
 }
}
function gradeCell(s){
 const g=grade(s),n=score(s)
 return g?'<strong>'+esc(g)+(n?'<i>'+n+'/100</i>':'')+'</strong>':'<strong class="missing">Unrated</strong>'
}
function profileScores(s){
 const g=grades.get(s.name)
 if(!g)return '<button class="go" id="importNow">Load school grades</button>'
 return '<div class="metrics"><div><small>Overall grade</small><strong>'+esc(grade(s))+'</strong></div>'+
  (score(s)?'<div><small>Overall score</small><strong>'+score(s)+'<i> /100</i></strong></div>':'')+
  '<div><small>Academic</small><strong>'+esc(g[1])+'</strong></div></div>'
}

function score(s){return Number(grades.get(s.name)?.[2])||0}
function choose(name){
 selected=name;$('search').blur();render()
 if(matchMedia('(max-width: 850px)').matches){toggleFilters(false)};if(matchMedia('(max-width: 850px)').matches)$('results').scrollIntoView({block:'start',behavior:'smooth'})
}
$('order').onchange=render
$('choices').onclick=e=>{const b=e.target.closest('button');if(b)choose(shown[Number(b.dataset.idx)].name)}
$('picked').onclick=e=>{
 if(e.target.id==='anywalk'){$('quick').checked=false;render()}
 if(e.target.id==='expand'){ $('budget').value='1500000';render() }
 if(['importNow','importHere'].includes(e.target.id))$('gradefile').click()
 if(e.target.id==='changeSchool')$('directory').scrollIntoView({block:'start'})
 if(e.target.id==='webHere'){let s=schools.find(s=>s.name===selected);$('search').value=s.suburb;tab='web';render()}
}

function note(name){
 const g=grades.get(name)
 return g?'<div class="grade">Overall '+(g[2]?esc(g[2])+'/100 · ':'')+esc(g[0])+' &nbsp; · &nbsp; Academic '+esc(g[1])+'</div>':''
}
let webRows=[],schools=[],data,tab='schools',visible=[],shown=[],saved=new Set()
try{saved=new Set(JSON.parse(localStorage.schoolside||'[]'))}catch{}
const ext=(url,label)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>'
const source=h=>new URL(h.url).hostname.replace(/^www\./,'')
const school=h=>schools.find(s=>s.name===h.school),price=listingPrice,access=s=>s.access==='Zone'?'Government zone':s.access==='Selective'?'Selective · nearby':s.access==='Application'?'Specialist · nearby':'Private · nearby'
const tag=s=>'<span class="tag '+(s.access==='Zone'?'':'near')+'">'+access(s)+'</span>'
const map=(h,to)=>'https://www.google.com/maps/dir/?api=1&travelmode=walking&origin='+encodeURIComponent(h.address+' VIC Australia')+'&destination='+encodeURIComponent(to+' VIC Australia')
const date=d=>new Date(d+'T12:00:00').toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'})
const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
function modal(html){$('content').innerHTML=html;$('details').showModal();$('details').scrollTop=0}
function show(h){
 modal('<span class="eyebrow">'+esc(h.type)+' · '+esc(h.price)+'</span><h2>'+esc(h.address)+'</h2>'+tag(school(h))+'<p>'+esc(h.school)+' · '+h.km+' km<br>'+esc(h.station)+' Station · '+h.rail+' km<br>'+esc(h.beds)+' bed / bath / car · '+(Number(h.land)?h.land+' m²':'Land unknown')+'</p>'+shopBar(h)+'<p><b>Distance basis</b> '+(h.basis==='Walk'?'Estimated walking routes to map points. Check the actual gate.':'Straight-line estimate only. Check the 4 km route limit.')+'</p><p><b>Neighbourhood schools</b><br>'+esc(h.primary)+'<br>'+esc(h.secondary)+'</p><p class="warn">'+esc(h.note)+'</p>'+ext(h.url,'Property listing')+ext(map(h,h.school+' '+school(h).suburb),'School walk')+ext(map(h,h.station+' Station'),'Station walk')+ext('https://www.findmyschool.vic.gov.au/','Verify zones')+'<p class="small">First seen '+date(h.first)+' · '+(data.source==='Snapshot'?'Archived lead. Availability unknown.':'Check the listing for availability.')+'</p>')
}
let band=''
function grade(s){return (grades.get(s.name)?.[0]||'').replace('-','−')}
for(const button of $('band').querySelectorAll('button'))button.onclick=()=>{band=button.dataset.band;selected='';render()}
function render(){
 if(!grades.size)band=''
 $('directory').classList.toggle('unrated',!grades.size)
 $('order').querySelector('[value=score]').disabled=!grades.size
 if(!grades.size&&$('order').value==='score')$('order').value='leads'
 $('band').hidden=!grades.size
 for(const button of $('band').querySelectorAll('button'))button.setAttribute('aria-pressed',button.dataset.band===band)

 if(!data)return
 const walkOK=h=>tab!=='schools'||!$('quick').checked||(h.basis==='Walk'&&h.km<=1)
 const within=data.homes.filter(h=>price(h)<=+$('budget').value&&walkOK(h))
 $('summary').textContent=schools.length+' schools  /  '+new Set(within.map(h=>h.url)).size+(data.source==='Snapshot'?' archived in budget':' homes in budget')
 const q=$('search').value.toLowerCase().trim(),sort=$('sort').value
 const pass=s=>(tab!=='schools'||!band||grade(s)===band)&&(!$('access').value||s.access===$('access').value)&&(!$('stage').value||s.level==='Combined'||s.level===$('stage').value)
 visible=data.homes.filter(h=>pass(school(h))&&price(h)<=+$('budget').value&&(tab!=='saved'||saved.has(h.url))&&[h.school,h.address,h.station,school(h).suburb].join(' ').toLowerCase().includes(q))
 visible.sort((a,b)=>sort==='date'?b.first.localeCompare(a.first):sort==='price'?price(a)-price(b):a[sort]-b[sort])
 shown=schools.filter(s=>pass(s)&&((s.name+' '+s.suburb).toLowerCase().includes(q)||visible.some(h=>h.school===s.name)))
 const dir=tab==='schools'
 $('mobileFilters').textContent=(document.body.classList.contains('filterOpen')?'Close filters':'Search & filters')+'  ·  '+$('budget').selectedOptions[0].textContent
 $('limit').textContent='Up to $'+Number($('budget').value).toLocaleString('en-AU')
 webRows=(data.web||[]).filter(h=>h.upper<=+$('budget').value&&schools.some(s=>s.suburb===h.suburb&&pass(s)&&[s.name,h.address,h.site].join(' ').toLowerCase().includes(q)))
 if(sort==='price')webRows.sort((a,b)=>a.upper-b.upper)
 $('sort').querySelectorAll('option').forEach(o=>o.disabled=tab==='web'&&['km','rail','groceries'].includes(o.value))
 if(tab==='web'&&['km','rail','groceries'].includes(sort))$('sort').value='date'

 $('sort').disabled=false
 $('grades').textContent=grades.size?'School scores ('+grades.size+')':'Import scores'
 $('directory').hidden=!dir
 $('savedN').textContent=new Set(data.homes.filter(h=>saved.has(h.url)).map(h=>h.url)).size
 $('compare').innerHTML=''
 $('tray').hidden=true
 $('workspace').classList.toggle('short',tab==='saved')
 if(tab==='saved')compareHomes()
 else if(+$('savedN').textContent){
  $('tray').hidden=false
  $('tray').innerHTML='<span>'+$('savedN').textContent+' saved</span><button id="openSaved">'+(+$('savedN').textContent>1?'Compare homes →':'View shortlist →')+'</button>'
  $('openSaved').onclick=()=>{document.querySelector('[data-tab=saved]').click();window.scrollTo(0,0)}
 }
 $('workspace').classList.toggle('split',dir)
 $('picked').innerHTML=''
 $('search').placeholder=dir?'Search schools or suburbs':'Search schools, suburbs or streets'
 $('list').hidden=false
 if(dir){
  const counts=s=>within.filter(h=>h.school===s.name).length
  shown=schools.filter(s=>pass(s)&&(!$('hasHomes').checked||counts(s))&&(s.name+' '+s.suburb).toLowerCase().includes(q))
  shown.sort((a,b)=>($('order').value==='score'?score(b)-score(a):$('order').value==='leads'?counts(b)-counts(a):0)||a.name.localeCompare(b.name))
  if(!shown.some(s=>s.name===selected))selected=(shown.find(s=>s.access==='Zone'&&counts(s))||shown.find(counts)||shown[0])?.name||''
  $('total').textContent=shown.length+' schools'
  $('schoolPicker').innerHTML=shown.map((s,i)=>'<option value="'+i+'" '+(s.name===selected?'selected':'')+'>'+esc(s.name)+(grade(s)?' · '+esc(grade(s)):'')+(score(s)?' · '+score(s)+'/100':'')+'</option>').join('')||'<option>No schools found</option>'
  const pos=$('choices').scrollTop
  $('choices').innerHTML=shown.map((s,i)=>'<button class="pick" data-idx="'+i+'" aria-pressed="'+(selected===s.name)+'">' +gradeCell(s)+'<span>'+esc(s.name)+'<small>'+esc(s.suburb)+' · '+esc(s.level)+'</small></span><em>'+ (counts(s)||'–')+'</em></button>').join('')||'<p class="empty">No schools found</p>'
  const menu=$('choices'),active=menu.querySelector('[aria-pressed=true]')
  menu.scrollTop=pos
  if(active&&(active.offsetTop<pos||active.offsetTop+active.offsetHeight>pos+menu.clientHeight))menu.scrollTop=Math.max(0,active.offsetTop-menu.clientHeight/3)
  const cur=shown.find(s=>s.name===selected)
  if(!cur){visible=[];$('list').innerHTML='';$('count').textContent='No schools match. Try another name or reset the filters.';return}
  visible=within.filter(h=>h.school===cur.name)
  visible.sort((a,b)=>sort==='date'?b.first.localeCompare(a.first):sort==='price'?price(a)-price(b):a[sort]-b[sort])
  const g=grades.get(cur.name),extra=data.homes.filter(h=>h.school===cur.name&&walkOK(h)&&price(h)>+$('budget').value).length
  const longer=data.homes.filter(h=>h.school===cur.name&&price(h)<=+$('budget').value&&!walkOK(h)).length
  const nearby=(data.web||[]).filter(h=>h.suburb===cur.suburb&&h.upper<=+$('budget').value).length
  const local=cur.access==='Zone'
  const admission=local?(cur.level==='Primary'?'Primary zone · 2027':'Year 7 zone · 2027'):cur.access==='Selective'?'Selective entry':cur.access==='Application'?'Specialist entry':'School application'
  $('picked').innerHTML='<button class="text mobileBack" id="changeSchool">↑ Change school</button><section class="profile"><div class="eyebrow">'+esc(cur.suburb)+' &nbsp; / &nbsp; '+esc(cur.sector)+' &nbsp; / &nbsp; '+esc(cur.level)+'</div><h1>'+esc(cur.name)+'</h1>'+profileScores(cur)+'</section>'+
   '<div class="admit"><div><b>'+admission+'</b> &nbsp; '+(local?'Check the exact address for the year your child starts.':cur.access==='Selective'?'Admission is competitive. Living nearby gives no priority.':'Check places, fees and enrolment rules with the school.')+'</div>'+ (local?ext('https://www.findmyschool.vic.gov.au/','Check zone'):cur.access==='Selective'?ext('https://www.vic.gov.au/selective-entry-high-schools','Entry guide'):ext('https://www.google.com/search?q='+encodeURIComponent(cur.name+' '+cur.suburb+' enrolment'),'Enrolment'))+'</div>'+
   (!g?'<div class="notice">Grades stay in your browser. Open your personal link or <button class="text" id="importHere">choose Schoolside-Victoria.xlsx</button>. '+ext('https://schoolrank.com.au/schools?states=VIC','Check SchoolRank')+'</div>':'')+

   (longer?'<div class="notice">'+longer+' without a confirmed walk under 15 minutes. <button class="text" id="anywalk">Show all distances</button></div>':'')+
   (extra?'<div class="notice">'+extra+' more above your budget. <button class="text" id="expand">Show up to $1.5m</button></div>':'')+
   '<div class="row title"><b>'+visible.length+(data.source==='Snapshot'?' archived ':local?' matching ':' nearby ')+(visible.length===1?'home':'homes')+'</b><button class="text" data-sites="'+shown.indexOf(cur)+'">Search other sites ↗</button></div>'+
   (nearby?'<button id="webHere" class="text">'+nearby+' unverified suburb leads →</button>':'')
  $('count').textContent=data.source==='Snapshot'?'Archive · Availability unconfirmed. Use Search other sites for current listings.':data.source==='Web only'?'Mapped listings are unavailable. Open Web leads to check other sources.':'Check the listing and school admission requirements.'
 }

 document.querySelectorAll('nav button').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-pressed',b.dataset.tab===tab)})
 if(tab==='web'){
  $('count').textContent=webRows.length+' additional leads · Suburb matches only. Check price, bedrooms, zone, transport and availability.'
  $('list').innerHTML=webRows.map(h=>'<article class="card"><div><span class="tag near">'+esc(h.site)+'</span></div><div class="price">'+esc(h.price)+'</div><div class="address">'+esc(h.address)+'</div><div class="muted">'+(h.beds?esc(h.beds)+' bedrooms':'Bedrooms unverified')+' · '+esc(h.suburb)+'</div><div class="row">'+ext('https://www.findmyschool.vic.gov.au/','Verify zone')+ext(h.url,'Open listing')+'</div></article>').join('')||'<div class="empty">'+(data.web?'No additional web leads for these filters.':'Web scan has not run yet. Use By school to search other sites directly.')+'</div>'
  return
 }
 if(!dir)$('count').textContent=visible.length+' property leads · '+(data.source==='Snapshot'?'Archived listings, availability unconfirmed':'Verify availability and school eligibility')
 $('list').innerHTML=(visible.map((h,i)=>{
 return homeRow(h,i,dir)
 })).join('')||'<p class="empty">'+(dir?'No matching homes in this edition. Choose Search other sites to check current listings in this suburb.':tab==='saved'?'Save homes using the bookmark beside each address, then compare them here.':'No results. Try another school or reset the filters.')+'</p>'
}
$('workspace').onclick=e=>{let d=e.target.closest('button')?.dataset;if(!d)return
 if(d.sites!=null){
  openPortals(shown[d.sites])
 }
 if(d.show!=null)show(visible[d.show])
 if(d.school!=null){$('search').value=shown[d.school].name;tab='homes';render();$('search').scrollIntoView({block:'center'})}
 if(d.save!=null){let u=visible[d.save].url;saved.has(u)?saved.delete(u):saved.add(u);try{localStorage.schoolside=JSON.stringify([...saved])}catch{alertUser('This browser cannot save the shortlist beyond this tab.')}render()}
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;$('search').value='';if(tab==='saved'){$('access').value='';$('stage').value='';const max=Math.max(+$('budget').value,...data.homes.filter(h=>saved.has(h.url)).map(price));$('budget').value=String(Math.ceil(max/50000)*50000)}render()})
for(let id of ['search','access','budget','stage','sort','hasHomes','quick'])$(id).oninput=render
$('clear').onclick=()=>{band='';$('search').value='';for(let id of ['access','budget','sort'])$(id).selectedIndex=0;$('budget').value='900000';$('stage').value='';$('hasHomes').checked=false;$('quick').checked=false;$('order').value='leads';selected='';render()}
document.querySelector('.close').onclick=()=>$('details').close()
$('info').onclick=()=>modal('<h2>How updates work</h2><p>Refresh checks for the latest published results. The daily workflow uses Domain for mapped homes and Brave Search for additional portal and agency leads. The archive stays in place until the owner adds a listing provider key and a search succeeds. Configure both keys for both feeds. The owner can start an extra scan from GitHub Actions, then refresh here after deployment.</p><p>Snapshots are historical. A successful live scan replaces them. The site retains the last published data when a scan fails.</p><p>Government zones use 2027 boundaries. Private, specialist and selective schools are proximity searches only. No listing guarantees admission.</p>')
$('sources').onclick=()=>modal('<h2>Data sources</h2><p>Supermarkets show the nearest mapped store of each chain within 10 km in a straight line. Check entrances, route and opening hours. Walking times assume 4 km/h without stops. Direct distances are not walking routes. Verify each address with Find My School for the enrolment year. Home details link to the original listing.</p>'+ext('https://www.findmyschool.vic.gov.au/','Find My School')+ext('https://discover.data.vic.gov.au/dataset/school-locations-2025','Victoria school locations')+ext('https://discover.data.vic.gov.au/dataset/victorian-government-school-zones-2027','DataVic zones')+ext('https://discover.data.vic.gov.au/dataset/metro-train-stations-with-accessibility-information','Metro stations')+ext('https://www.openstreetmap.org/copyright','© OpenStreetMap contributors')+ext('https://download.geofabrik.de/australia-oceania/australia/victoria.html','Supermarket data via Geofabrik')+ext('https://openrouteservice.org/','OpenRouteService')+'<p>School locations and zones adapted from State of Victoria data. Train locations use City of Melbourne data. Listings are research leads. Verify condition, fees, price and school access.</p>')
async function readEdition(){
 if(location.protocol==='file:'&&window.archive){checkEdition(...window.archive);return window.archive}
 const get=async path=>{
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000)
  try{const r=await fetch(path+'?t='+Date.now(),{cache:'no-store',signal:controller.signal,credentials:'same-origin',referrerPolicy:'no-referrer'})
   if(!r.ok)throw Error()
   return await r.json()
  }finally{clearTimeout(timer)}
 }
 const local=await Promise.all([get('schools.json'),get('data.json')])
 if(window.privateFeed){
  try{
   const d=await get(window.privateFeed)
   checkEdition(local[0],d)
   if(d.date>=local[1].date){
    if($('dataNotice').textContent.startsWith('Could not reach'))$('dataNotice').hidden=true
    return [local[0],d]
   }
   throw Error('Older feed')
  }catch{
   if(data)throw Error()
   alertUser('Could not reach the property feed. Showing the saved edition. Check availability before visiting.')
  }
 }
 checkEdition(...local);return local
}

async function load(manual=false){
 $('refresh').disabled=true;$('stamp').textContent='Checking published data…'
 try{
 const [ss,d]=await readEdition()
 if(data && (d.date<data.date||data.updated&&(!d.updated||Date.parse(d.updated)<Date.parse(data.updated))))throw Error()
 if(!data||location.hash.startsWith('#vic1=')){
  grades=new Map([...grades].filter(([n])=>ss.some(s=>s.name===n)))
  await loadBookmark(ss)
 }
 let changed=JSON.stringify(d)!==JSON.stringify(data);schools=ss;data=d;for(const h of d.homes)Object.defineProperty(h,'groceries',{value:Math.min(999,...Object.values(h.shops||{}).map(v=>v.km)),configurable:true})
 $('summary').innerHTML='<span><b>'+schools.length+'</b> schools</span><span><b>'+new Set(data.homes.map(h=>h.url)).size+'</b> homes</span><span><b>'+new Set(data.homes.map(h=>h.school)).size+'</b> schools with leads</span>'
 $('stamp').textContent=(manual?(location.protocol==='file:'?'Offline copy · ':changed?'Updated · ':'No newer publication · '):'')+(d.source==='Snapshot'?'Archive':d.source==='Web only'?'Web scan':d.web?'Domain + web scan':'Domain scan')+' · '+date(d.date)+(d.source!=='Snapshot'&&Date.now()-Date.parse(d.updated||d.date)>48*3600000?' · Over 48 hours old':'')
 render()
 }catch(e){$('stamp').textContent='Refresh failed. '+(data?'Showing '+date(data.date)+(data.source==='Snapshot'?' archive.':' results.'):'Check your connection and retry.')}
 finally{$('refresh').disabled=false}
}
$('refresh').onclick=()=>load(true)
window.addEventListener('hashchange',async()=>{
 if(!schools.length||!location.hash.startsWith('#vic1='))return
 await loadBookmark(schools);band='';render()
})
if(location.hostname.endsWith('.github.io')&&location.pathname.split('/')[1]){let r=$('run');r.hidden=false;r.textContent='Scan status ↗';r.title='View GitHub Actions. Only repository editors can start a scan.';r.href='https://github.com/'+location.hostname.split('.')[0]+'/'+location.pathname.split('/')[1]+'/actions/workflows/daily.yml'}
$('excel').onclick=async()=>{
 if(!data)return
 $('excel').disabled=true
 try{
 let book=new ExcelJS.Workbook()
 function sheet(n,heads,rows,widths){
 const s=book.addWorksheet(n,{views:[{state:'frozen',ySplit:1,xSplit:1}]});s.addRow(heads);s.addRows(rows);s.autoFilter={from:{row:1,column:1},to:{row:rows.length+1,column:heads.length}}
 widths.forEach((v,i)=>s.getColumn(i+1).width=v)
 s.eachRow((r,i)=>{r.height=i===1?32:47;r.eachCell(c=>{c.alignment={vertical:'middle',wrapText:true};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:i===1?'FF146355':i%2?'FFEAF3F0':'FFFFFFFF'}};c.font={name:'Calibri',size:11,bold:i===1,color:{argb:i===1?'FFFFFFFF':c.hyperlink?'FF1469A6':'FF203931'},underline:!!c.hyperlink}})})
 }
 const link=(text,hyperlink)=>({text,hyperlink})
 sheet('Homes',['Address ↗','School','Overall score','Access','Price AUD','Bed / bath / car','Type','Land m²','School km ↗','Rail station ↗','Rail km','Basis','Primary','Secondary','Check','First seen','Source date','Source','Saved','Woolworths direct km','Woolworths map ↗','Coles direct km','Coles map ↗'],visible.map(h=>[link(h.address,h.url),h.school,score(school(h))||'',access(school(h)),h.price,h.beds,h.type,h.land,link(String(h.km),map(h,h.school+' '+school(h).suburb)),link(h.station,map(h,h.station+' Station')),h.rail,h.basis,h.primary,h.secondary,h.note,h.first,data.date,source(h),saved.has(h.url)?'Yes':'No',...['Woolworths','Coles'].flatMap(k=>h.shops?.[k]?[h.shops[k].km,link(h.shops[k].label,shopURL(h,k))]:['Unknown',''])]),[35,32,15,22,22,16,15,14,16,23,13,15,30,36,47,16,16,16,12,22,27,21,27])
 sheet('Schools',['School','Suburb','Sector','Level','Admission','Filtered leads','Overall','Academic','Overall score'],schools.map(s=>[s.name,s.suburb,s.sector,s.level,access(s),visible.filter(h=>h.school===s.name).length,...(grades.get(s.name)||['','',''])]),[39,24,20,16,25,18,14,14,16])
 sheet('Web leads',['Address ↗','Suburb','Source','Advertised price','Bedrooms','First seen','Checks pending'],webRows.filter(h=>!selected||tab!=='schools'||schools.find(s=>s.name===selected)?.suburb===h.suburb).map(h=>[link(h.address,h.url),h.suburb,h.site,h.price,h.beds||'Unknown',h.first,'Suburb only. Verify availability, bedrooms, zone, route and title.']),[36,23,23,25,15,18,50])
 sheet('Notes',['Topic','Details'],[['School ratings','SchoolRank Victoria, overall grade and academic grade. https://schoolrank.com.au/schools?states=VIC'],['Data',data.source+' · '+data.date+'. Homes reflect the active filters. Verify availability.'],['Zone','Use Find My School for the exact address and year. Private, specialist and selective schools are proximity only.'],['Distances','Direct means straight-line only. Walk is an estimated route. Verify school gate and station access.'],['Supermarkets','Nearest mapped supermarket per chain within 10 km, straight-line. Map data © OpenStreetMap contributors, ODbL. Verify opening hours and route.'],['Eligibility','Confirm title, no shared fees, private outdoor space, price and condition.']],[20,85])
 let blob=new Blob([await book.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Schoolside-'+data.date+'.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch(e){modal('<h2>Export failed</h2><p>Reload and check that ExcelJS is available.</p>')}finally{$('excel').disabled=false}
}
load()

$('grades').onclick=()=>{
 if(grades.size){modal('<h2>School scores</h2><p>'+grades.size+' of '+schools.length+' schools have grades. The overall grade and the academic grade are separate measures. Neither determines admission.</p><p>'+ext('https://schoolrank.com.au/schools?states=VIC','SchoolRank Victoria')+'</p><button class="go" id="replaceGrade">Choose workbook</button> &nbsp; <button class="text" id="removeGrade">'+(bundled.size?'Restore original grades':'Remove scores')+'</button>')
 $('replaceGrade').onclick=()=>{$('details').close();$('gradefile').click()}
 $('removeGrade').onclick=()=>{grades=new Map(bundled);band='';try{localStorage.removeItem('schoolsideGrades')}catch{};$('details').close();render()};return}
 $('gradefile').click()
}
$('gradefile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 try{
  if(file.size>10000000)throw Error()
  const zip=await JSZip.loadAsync(await file.arrayBuffer()),next=new Map()
  async function xml(n){
   const file=zip.file(n)
   if(file._data.uncompressedSize>12000000)throw Error()
   const text=await file.async('string')
   if(text.includes('<!DOCTYPE'))throw Error()
   return new DOMParser().parseFromString(text,'application/xml')
  }
  const strings=zip.file('xl/sharedStrings.xml')?[...(await xml('xl/sharedStrings.xml')).querySelectorAll('si')].map(x=>x.textContent):[]
  for(const key of Object.keys(zip.files).filter(k=>/^xl\/worksheets\/sheet[0-9]+\.xml$/.test(k)).slice(0,10)){
   let idx
   for(const row of (await xml(key)).querySelectorAll('sheetData row')){
    const vals={}
    for(const c of row.querySelectorAll('c')){
     const v=c.querySelector('v')?.textContent||''
     vals[c.getAttribute('r').replace(/[0-9]/g,'')]=(c.getAttribute('t')==='s'?strings[Number(v)]:c.querySelector('is')?.textContent||v).trim()
    }
    const keys=['School','Overall','Academic'].map(t=>Object.keys(vals).find(k=>vals[k]===t))
    if(keys.every(Boolean))idx=[...keys,Object.keys(vals).find(k=>['Score / 100','Overall score','Score'].includes(vals[k]))]
    else if(idx){
     const [n,o,a,sc]=idx.map(i=>vals[i])
     if(schools.some(s=>s.name===n)&&[o,a].every(v=>/^[ABC][+−-]?$/.test(v)))if(!next.has(n)||Number(sc))next.set(n,[o,a,Number(sc)>0&&Number(sc)<=100?Number(sc):null])
    }
   }
  }
  if(!next.size)throw Error()
  for(const [name,row] of next)if(row[2]===null&&grades.get(name)?.[2])row[2]=grades.get(name)[2]
  band='';grades=new Map([...grades,...next]);persistGrades();$('grades').textContent='Remove local grades ('+grades.size+')';render()
 }catch{modal('<h2>Could not read grades</h2><p>Select Schoolside-Victoria.xlsx or a workbook with School, Overall and Academic headers. Files stay in this browser tab.</p>')}
 e.target.value=''
}
if(location.protocol!=='file:'){
 let started=0
 $('run').onclick=()=>{started=Date.now()}
 setInterval(()=>{if(started&&Date.now()-started<1200000&&!document.hidden&&!$('refresh').disabled)load()},60000)
 window.addEventListener('focus',()=>{if(started&&Date.now()-started<1200000&&!$('refresh').disabled)load()})
}
function minutes(km){return Math.max(1,Math.round(km*15))}
function trip(h,k){return (h.basis==='Walk'?'~'+minutes(h[k])+' min':'Direct')+' · '+h[k]+' km'}
function homeRow(h,i,dir){
 const b=h.beds.split(' / '),liked=saved.has(h.url),parts=h.address.split(', '),walk=h.basis==='Walk'
 const zoneField=school(h).level==='Secondary'?h.secondary:h.primary
 const zone=school(h).access==='Zone'?(/estimate|Unverified/i.test(zoneField)?'Zone estimate':'2027 zone'):'Proximity only'
 const route=(k,d,label,shape)=>'<a class="trip" target="_blank" rel="noopener" href="'+esc(map(h,d))+'">'+icon(shape)+'<span>'+esc(label)+'<b>'+trip(h,k)+'</b></span></a>'
 return '<article class="card home"><div class="mainline"><div><button data-show="'+i+'" class="address">'+esc(parts[0])+'</button><div class="tiny">'+esc(parts.slice(1).join(', '))+' · '+esc(h.type)+(Number(h.land)?' · '+Number(h.land)+' m²':'')+'</div></div><div class="price">'+esc(h.price)+'</div><button class="heart" aria-label="'+(liked?'Remove from shortlist':'Save property')+'" aria-pressed="'+liked+'" data-save="'+i+'">'+icon('M5 3H19V21L12 16 5 21Z')+'</button></div>'+
  (dir?'':'<div class="schoolname">'+esc(h.school)+' &nbsp; '+esc(grade(school(h)))+' '+(score(school(h))?score(school(h))+'/100':'')+'</div>')+
  '<div class="journeys"><div class="amenities">'+icon('M2 18V5M2 15H22V19M2 10H9Q12 10 12 14M12 14V9H19Q22 9 22 14')+esc(b[0])+' bed &nbsp; '+esc(b[1])+' bath &nbsp; '+esc(b[2])+' car</div>'+
  route('km',h.school+' '+school(h).suburb,'School'+(walk?' walk':''),'M2 21H22M4 21V10L12 4 20 10V21M9 21V14H15V21M12 4V1H17')+
  route('rail',h.station+' Station',h.station+' Station','M6 18h12V5Q18 2 12 2T6 5ZM6 12h12M6 7h12M9 18l-4 4m10-4 4 4M9 15h1m4 0h1')+'</div>'+
  shopBar(h)+'<div class="row meta"><span>'+zone+' · '+esc(source(h))+(price(h)>850000?' · Stretch':'')+(data.source!=='Snapshot'&&h.first===data.date?' · New':'')+'</span><div><button data-show="'+i+'" class="text">Details</button>'+ext(h.url,'Listing')+'</div></div></article>'
}
function compareHomes(){
 const homes=visible
 if(homes.length<2){$('compare').innerHTML='<h2>Your shortlist</h2><p>Save two or more homes to compare their school access, space and travel times. Filters apply to this view.</p>';return}
 const rows=[['Price guide',h=>h.price],['School',h=>h.school],['Overall grade',h=>grade(school(h))||'Unavailable'],['Overall score',h=>score(school(h))?score(school(h))+'/100':'—'],['Access',h=>school(h).access==='Zone'?'Check 2027 zone':access(school(h))],['Bed / bath / car',h=>h.beds],['Land',h=>Number(h.land)?h.land+' m²':'Unknown'],['School trip',h=>trip(h,'km')],['Station',h=>h.station],['Station trip',h=>trip(h,'rail')],['Woolworths · direct',h=>shopKm(h,'Woolworths')],['Coles · direct',h=>shopKm(h,'Coles')],['Local primary',h=>h.primary],['Local Year 7',h=>h.secondary],['Check before visiting',h=>h.note]]
 $('compare').innerHTML='<h2>Compare your shortlist</h2><div class="matrix"><table><thead><tr><th>Home</th>'+homes.map(h=>'<th>'+ext(h.url,h.address)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(([name,f])=>'<tr><th>'+name+'</th>'+homes.map(h=>'<td>'+esc(f(h))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}

function toggleFilters(state){
 document.body.classList.toggle('filterOpen',state)
 $('mobileFilters').setAttribute('aria-expanded',state)
 $('mobileFilters').textContent=(state?'Close filters':'Search & filters')+'  ·  '+$('budget').selectedOptions[0].textContent
}
$('mobileFilters').onclick=()=>toggleFilters(!document.body.classList.contains('filterOpen'))
$('schoolPicker').onchange=e=>{let n=shown[+e.target.value];if(n){selected=n.name;toggleFilters(false);render()}}

function destinations(s,cap){
 const slug=s.suburb.toLowerCase().trim().split(/\s+/).join('-'),area=slug+'-vic-'+s.postcode
 const rea=encodeURIComponent(slug.replaceAll('-','+')+',+vic+'+s.postcode)
 const params=new URLSearchParams({listing_type:'sale',min_price:'0',max_price:String(cap),min_bed:'3',min_bath:'0',suburb:s.suburb+', '+s.postcode,surrounding:'2000'})
 return [
 ['realestate.com.au','https://www.realestate.com.au/buy/property-house-with-3-bedrooms-between-0-'+cap+'-in-'+rea+'/list-1','Houses · 3+ beds · budget', 'https://www.realestate.com.au/buy/in-'+rea+'/list-1'],
 ['Domain','https://www.domain.com.au/sale/'+area+'/?bedrooms=3-any&price=0-'+cap+'&ssubs=0','3+ beds · budget · all types','https://www.domain.com.au/sale/'+area+'/'],
 ['Jellis Craig','https://www.jelliscraig.com.au/buy/list?'+params,'3+ beds · budget · within 2 km','https://www.jelliscraig.com.au/buy/list'],
 ['Homely','https://www.homely.com.au/for-sale/'+area+'/houses','Suburb houses · set beds and price','https://www.homely.com.au/'],
 ['Barry Plant','https://www.barryplant.com.au/for-sale/'+slug+'-vic/','Suburb listings · set beds and price','https://www.barryplant.com.au/for-sale/'],
 ['Ray White','https://www.raywhite.com/buy/au'],
 ['Buxton','https://buxton.com.au/properties-for-sale/'],
 ['McGrath','https://www.mcgrath.com.au/buy'],
 ['Hockingstuart','https://hockingstuart.com.au/buy']
 ]
}
function openPortals(s){
 const cap=Number($('budget').value),where=s.suburb+', VIC '+s.postcode,sites=destinations(s,cap)
 const row=([name,url,info,backup])=>'<div class="portal"><a class="destination" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(name)+' ↗'+(info?'<small>'+esc(info)+'</small>':'')+'</a>'+(backup?ext(backup,'Broader search'):'')+'</div>'
 modal('<section class="portals"><div class="eyebrow">Search beyond Schoolside</div><h2>'+esc(s.name)+'</h2><div class="where"><span><b>'+esc(where)+'</b><small>3+ bedrooms · Up to $'+cap.toLocaleString('en-AU')+'</small></span><button id="copySub" class="go">Copy suburb</button></div><div id="copyFallback" role="status"></div><h3>Search this suburb</h3>'+sites.slice(0,5).map(row).join('')+'<h3>Agency search pages</h3><p>Paste the suburb and set bedrooms and price on these sites.</p><div class="agencies">'+sites.slice(5).map(row).join('')+'</div><p>Portals may reset filters or include neighbouring streets. Check the address and admission rules before relying on a listing.</p></section>')
 $('copySub').onclick=async()=>{
  try{await navigator.clipboard.writeText(where);$('copySub').textContent='Copied ✓'}
  catch{$('copyFallback').innerHTML='<input readonly aria-label="Suburb and postcode" value="'+esc(where)+'"><small>Copy the selected address.</small>';$('copyFallback').querySelector('input').select()}
 }
}

function shopKm(h,k){let v=h.shops?.[k];return v?v.km.toFixed(2)+' km':'Unknown'}
function shopURL(h,k){
 const v=h.shops[k]
 return 'https://www.google.com/maps/dir/?api=1&travelmode=walking&origin='+encodeURIComponent(h.address+' VIC Australia')+'&destination='+encodeURIComponent(v.lat+','+v.lon)
}
function shopBar(h){
 return '<div class="grocer"><span>'+icon('M2 4h3l3 12h11l3-9H6M10 20a1 1 0 1 1-2 0a1 1 0 1 1 2 0M20 20a1 1 0 1 1-2 0a1 1 0 1 1 2 0')+'Groceries · straight line</span>'+['Woolworths','Coles'].map(k=>h.shops?.[k]?'<a target="_blank" rel="noopener noreferrer" href="'+esc(shopURL(h,k))+'" title="Walking directions to '+esc(h.shops[k].label)+'">'+k+' <b>'+shopKm(h,k)+'</b> ↗</a>':'<span>'+k+' · unknown</span>').join('')+'</div>'
}

function validRow(row){
 return Array.isArray(row)&&row.length===3&&row.slice(0,2).every(v=>typeof v==='string'&&/^[ABC][+−-]?$/.test(v))&&
   (['A+','A','A−'].includes(row[0])&&Number.isFinite(row[2])&&row[2]>0&&row[2]<=100)
}
function checkEdition(ss,d){
 const schoolsOK=Array.isArray(ss)&&ss.length===156&&ss.every(s=>s&&validRow([s.overall,s.academic,s.score])&&['name','suburb','postcode','access','level','sector'].every(k=>typeof s[k]==='string'&&s[k].trim()))
 if(!schoolsOK||new Set(ss.map(s=>s.name)).size!==ss.length)throw Error('Invalid directory')
 if(!d||!['Snapshot','Domain','Web only'].includes(d.source)||!/^\d{4}-\d{2}-\d{2}$/.test(d.date)||!Number.isFinite(Date.parse(d.date))||new Date(d.date).toISOString().slice(0,10)!==d.date||d.source!=='Snapshot'&&(!d.updated||!Number.isFinite(Date.parse(d.updated)))||!Array.isArray(d.homes))throw Error('Invalid publication')
 const names=new Set(ss.map(s=>s.name))
 const numeric=v=>Number.isFinite(v)&&v>=0
 for(const h of d.homes){
  if(!names.has(h.school)||!['address','station','type','price','url','primary','secondary','first','beds','note'].every(k=>typeof h[k]==='string')||!numeric(h.km)||!numeric(h.rail)||!Number.isFinite(listingPrice(h))||listingPrice(h)<=0||listingPrice(h)>1500000)throw Error('Invalid property')
  if(!/^https:\/\/www\.(domain|realestate|barryplant|homely)\.com\.au\//.test(h.url))throw Error('Invalid provider')
  for(const shop of Object.values(h.shops||{}))if(!numeric(shop.km)||!Number.isFinite(shop.lat)||!Number.isFinite(shop.lon))throw Error('Invalid store')
 }
 if(!Array.isArray(d.web||[])||(d.web||[]).some(h=>!/^https:\/\/(www\.)?(domain\.com\.au|realestate\.com\.au|homely\.com\.au|raywhite\.com|barryplant\.com\.au|hockingstuart\.com\.au|jelliscraig\.com\.au|buxton\.com\.au|mcgrath\.com\.au)\//.test(h.url)||!numeric(h.upper)||!['price','suburb','site','address'].every(k=>typeof h[k]==='string')))throw Error('Invalid web result')
}
function listingPrice(h){return h.upper??1000*Math.max(...(h.price.match(/[0-9]+/g)||[0]))}
if(typeof module!=='undefined'&&module.exports)module.exports={validRow,checkEdition}

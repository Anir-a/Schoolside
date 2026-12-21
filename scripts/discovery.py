"""Secondary discovery via search indexes. Never infer attendance rights from the suburb."""
import re,os,json,html,time
import urllib.request as request
from urllib.parse import urlencode,urlsplit,urlunsplit
SITES={'realestate.com.au':'realestate.com.au','homely.com.au':'Homely','raywhite.com':'Ray White','barryplant.com.au':'Barry Plant','hockingstuart.com.au':'Hockingstuart','jelliscraig.com.au':'Jellis Craig','buxton.com.au':'Buxton','mcgrath.com.au':'McGrath','domain.com.au':'Domain'}
GROUPS=[['realestate.com.au'],['homely.com.au','domain.com.au'],['raywhite.com','barryplant.com.au','buxton.com.au'],['hockingstuart.com.au','jelliscraig.com.au','mcgrath.com.au']]
def clean(t):
    return ' '.join(html.unescape(re.sub('<[^>]*>',' ',t)).split())
def norm(s):
    s=re.sub(r'\b(vic|victoria|3\d{3})\b','',s.lower())
    for a,b in [('st','street'),('rd','road'),('ave','avenue'),('dr','drive'),('ct','court'),('pl','place'),('blvd','boulevard')]:s=re.sub(r'\b'+a+r'\b',b,s)
    return re.sub('[^a-z0-9/]','',s)
def parse(item,sub,today):
    u=urlsplit(item.get('url',''))
    host=(u.hostname or '').removeprefix('www.')
    if u.scheme!='https' or host not in SITES or not re.search(r'\d',u.path) or re.search('sold|rent|property-profile|leased',u.path,re.I):return
    title=clean(item.get('title',''))
    body=' '.join([title,clean(item.get('description') or ''),*[clean(x) for x in item.get('extra_snippets',[])]])
    if re.search(r'\b(sold|leased|under offer|under contract|apartment|retirement|leasehold|land only|development only)\b',body,re.I):return
    if not re.search('sale|auction|buy',body+' '+u.path,re.I):return
    m=re.search(r'(?i)(?:^|[|:–-] )((?:unit )?[0-9][\w/ –-]{1,55}?,? +'+re.escape(sub)+r')\b',title)
    if not m:return
    addr=m[1]
    b=re.search(r'\b([1-9])[- ]*(?:bed|br\b)',body,re.I)
    if not b:
        word=re.search(r'\b(one|two|three|four|five|six)[ -]bed',body,re.I)
        beds='one two three four five six'.split().index(word[1].lower())+1 if word else None
    else:beds=int(b[1])
    if beds and beds<3:return
    prices=[]
    for n,k in re.findall(r'\$\s*([\d,]+(?:\.\d+)?)\s*(million|[mk])?',body.lower()):
        try:v=int(float(n.replace(',',''))*({'million':1000000,'m':1000000,'k':1000}.get(k,1)))
        except (ValueError,OverflowError):continue
        if v>=100000:prices.append(v)
    if not prices or max(prices)>1500000:return
    return dict(address=addr,suburb=sub,beds=beds,upper=max(prices),price=' – '.join('$'+format(v,',') for v in sorted(set([min(prices),max(prices)]))),url=urlunsplit(('https',u.hostname,u.path,'','')),site=SITES[host],first=today)
def discover(schools,today,homes,previous):
    key=os.environ['BRAVE_SEARCH_API_KEY']
    seen={norm(h['address']) for h in homes}
    dates={norm(h['address']):h['first'] for h in previous}
    leads={};calls=0
    for sub in sorted({s['suburb'] for s in schools}):
        for group in GROUPS:
            query='('+' OR '.join('site:'+host for host in group)+') "'+sub+'" VIC house for sale 3 bedrooms -sold -rent'
            params=urlencode(dict(q=query,country='AU',search_lang='en',count=20,extra_snippets='true',text_decorations='false'))
            r=request.Request('https://api.search.brave.com/res/v1/web/search?'+params,headers={'X-Subscription-Token':key,'Accept':'application/json'})
            with request.urlopen(r,timeout=40) as res:items=json.load(res).get('web',{}).get('results',[])
            calls+=1
            for item in items:
                h=parse(item,sub,today)
                if not h:continue
                k=norm(h['address'])
                if k in seen:continue
                if k in dates:h['first']=dates[k]
                if k not in leads or (not leads[k]['beds'] and h['beds']):leads[k]=h
            time.sleep(1.1)
    print('Web searches',calls,'unique additional leads',len(leads))
    return sorted(leads.values(),key=lambda h:(h['first'],h['address']),reverse=True)

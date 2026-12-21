import json, os, re, math, time, datetime as dt, urllib.request as req, urllib.error as err
from pathlib import Path
from groceries import nearest
from zoneinfo import ZoneInfo
ROOT=Path(__file__).resolve().parents[1]
def read(f):return json.loads((ROOT/f).read_text(encoding='utf8'))
schools=read('public/schools.json')
zones=dict(read('scripts/zones.json'))
stations=read('scripts/stations.json')
def ring(x,y,r):
    hit=False
    for (a,b),(c,d) in zip(r,r[1:]):
        if (b>y)!=(d>y) and x < (c-a)*(y-b)/(d-b)+a:hit=not hit
    return hit
def inside(x,y,g):
    polys=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
    return any(ring(x,y,p[0]) and not any(ring(x,y,h) for h in p[1:]) for p in polys)
def distance(x,y,a,b):
    return round(math.hypot((x-a)*math.cos(math.radians((b+y)/2)),y-b)*111.195,2)
def amount(s):
    nums=[]
    for n,k in re.findall(r'(?<![\d.])(\d+(?:\.\d+)?)\s*([km]?)',s.lower().replace(',','')):
        v=float(n)*{'k':1000,'m':1000000,'':1}[k]
        if v>=100000:nums.append(int(v))
    return max(nums,default=0)
def post(url,body,headers):
    for attempt in range(4):
        try:
            r=req.Request(url,json.dumps(body).encode(),{'Content-Type':'application/json',**headers})
            with req.urlopen(r,timeout=45) as response:return json.load(response)
        except err.HTTPError as e:
            if e.code not in [429,500,502,503,504] or attempt==3:raise
            time.sleep(3*2**attempt)
def listings():
    key=os.environ.get('DOMAIN_API_KEY')
    if not key:raise RuntimeError('Set DOMAIN_API_KEY in GitHub Actions secrets before scanning.')
    subs=sorted(set(s['suburb'] for s in schools))
    for sub in subs:
        for page in range(1,11):
            body=dict(listingType='Sale',minBedrooms=3,maxPrice=1500000,page=page,pageSize=100,locations=[dict(state='VIC',suburb=sub,includeSurroundingSuburbs=True)])
            data=post('https://api.domain.com.au/v1/listings/residential/_search',body,{'X-Api-Key':key})
            if not isinstance(data,list):raise ValueError('Unexpected Domain response')
            for v in data:
                if v.get('type')=='PropertyListing':yield v['listing']
            if len(data)<100:break
            if page==10:raise RuntimeError('Domain result limit reached for '+sub+'. Narrow the query before publishing.')
            time.sleep(.4)
        time.sleep(.5)
def walk(x,y,a,b):
    key=os.environ.get('ORS_API_KEY')
    if not key:return None
    time.sleep(1.65)
    res=post('https://api.openrouteservice.org/v2/directions/foot-walking',{'coordinates':[[x,y],[a,b]]},{'Authorization':key})
    return round(res['routes'][0]['summary']['distance']/1000,2)
def match(l,today,seen):
    d=l.get('propertyDetails') or {}
    x,y=d.get('longitude'),d.get('latitude')
    address=d.get('displayableAddress','')
    kind=d.get('propertyType','')
    if not x or not y or not address or not d.get('streetNumber') or (d.get('bedrooms') or 0)<3:return
    if kind.lower() not in ['house','townhouse','villa','unit','free standing','freestanding','newhouseandland']:return
    if kind.lower()=='newhouseandland':return
    price=(l.get('priceDetails') or {}).get('displayPrice') or ''
    upper=amount(price)
    if not 0<upper<=1500000:return
    txt=(l.get('headline','')+' '+(l.get('summaryDescription') or '')).lower()
    if re.search(r'under (offer|contract)|retirement living|land only|demolition only|uninhabitable|leasehold|sold prior',txt):return
    if kind.lower() in ('unit','villa','townhouse') and not re.search(r'(no|zero|without) (?:an? )?(?:owners.? corporation|body corp|strata)',txt):return
    matched=[]
    for s in schools:
        km=distance(x,y,s['lon'],s['lat'])
        if inside(x,y,zones[s['name']]) if s['access']=='Zone' else km<=4:matched.append((s,km))
    if not matched:return
    options=sorted((distance(x,y,a,b),name,a,b) for name,a,b in stations)
    for rail,station,a,b in options[:3]:
        if rail>4:return
        trip=walk(x,y,a,b)
        if trip is None or trip<=4:break
    else:return
    slug=l.get('listingSlug') or str(l['id'])
    if not re.fullmatch(r'[\w-]+',slug):return
    url='https://www.domain.com.au/'+slug
    for s,km in matched:
        school=s['name']
        walking=walk(x,y,s['lon'],s['lat']) if trip is not None else None
        note=('Stretch. ' if upper>850000 else '')+('Check rail walking route. ' if trip is None else '')+'Verify availability, title, levies, outdoor space and condition.'
        if s['access']=='Zone':note+=' Check exact address on Find My School.'
        yield dict(shops=nearest(x,y),school=school,address=address,url=url,price=price,upper=upper,beds=' / '.join(str(d.get(k) if d.get(k)!=None else '–') for k in ('bedrooms','bathrooms','carspaces')),km=km if walking is None else walking,station=station,rail=rail if trip is None else trip,note=note,primary=school+' (map estimate)' if s['access']=='Zone' and s['level']=='Primary' else 'Unverified',secondary=school+' (Year 7 map estimate)' if s['access']=='Zone' and s['level']=='Secondary' else 'Unverified',type=kind,land=d.get('landArea') or 'Unknown',basis='Walk' if trip is not None else 'Direct',first=seen.get((address.casefold(),school),today))
def main():
    assert len(schools)==156 and len(zones)==93 and len(stations)>200
    old=read('public/data.json')
    seen={(h['address'].casefold(),h['school']):h['first'] for h in old['homes']}
    today=dt.datetime.now(ZoneInfo('Australia/Melbourne')).date().isoformat()
    from discovery import discover
    domain=bool(os.environ.get('DOMAIN_API_KEY'))
    web=bool(os.environ.get('BRAVE_SEARCH_API_KEY'))
    if not (domain or web):raise RuntimeError('Set DOMAIN_API_KEY and/or BRAVE_SEARCH_API_KEY in GitHub Secrets.')
    items={l['id']:l for l in listings()} if domain else {}
    if domain and not items:raise RuntimeError('Empty feed. Previous snapshot retained.')
    rows={}
    for l in items.values():
        for h in match(l,today,seen):rows[(h['address'].casefold(),h['school'])]=h
    payload=dict(date=today,updated=dt.datetime.now(dt.timezone.utc).isoformat(),source='Domain',homes=sorted(rows.values(),key=lambda h:(h['first'],h['address']),reverse=True))
    if not domain:
        payload['source']='Web only'
        payload['homes']=[]
    if web:
        payload['web']=discover(schools,today,payload['homes'],old.get('web',[]))
        if not domain and not payload['web']:raise RuntimeError('No web results. Previous publication retained.')
    f=ROOT/'public/data.json'
    tmp=f.with_suffix('.tmp')
    tmp.write_text(json.dumps(payload,ensure_ascii=False,indent=1),encoding='utf8')
    tmp.replace(f)
    print('Checked',len(items),'listings across 156 schools.',len(rows),'property and school pairs.')
if __name__=='__main__':main()

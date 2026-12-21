import update as u
import os
os.environ.pop('ORS_API_KEY',None)
assert len(u.schools)==156 and len(u.zones)==93 and len(u.stations)>200
assert u.amount('$750,000 - $800,000')==800000
assert u.amount('$850k - $1.05m')==1050000
def sample(price='$750,000',beds=3):
    return dict(id=123,priceDetails={'displayPrice':price},propertyDetails=dict(propertyType='House',bedrooms=beds,streetNumber='109',displayableAddress='109 Daley Street, Glenroy',longitude=144.9262078,latitude=-37.697011))
def match(l):return list(u.match(l,'2026-12-21',{}))
assert any(h['school']=='Glenroy Central Primary School' for h in match(sample()))
assert not match(sample('$1,500,001')) and not match(sample(beds=2)) and not match(sample('Contact agent'))
assert len(set(s['name'] for s in u.schools))==156
assert all(h['school'] in {s['name'] for s in u.schools} for h in u.read('public/data.json')['homes'])
print('School coverage and property checks passed')

from discovery import parse
assert match(sample('$1,500,000'))
item={'title':'8 Westlands Road, Glen Waverley VIC 3150 - House For Sale','description':'4 Bed $1,150,000 - $1,250,000','url':'https://www.homely.com.au/homes/8-westlands-road-glen-waverley-vic-3150/13752884'}
assert parse(item,'Glen Waverley','2026-12-21')['upper']==1250000
assert not parse(dict(item,description='2 beds $800,000'),'Glen Waverley','2026-12-21')
assert not parse(dict(item,description='Sold $800,000'),'Glen Waverley','2026-12-21')
assert not parse(dict(item,description='4 beds $1.51m'),'Glen Waverley','2026-12-21')


assert {s['name'] for s in u.schools if s['access']=='Zone'}==set(u.zones)
assert sum(s['level']=='Secondary' and s['access']=='Zone' for s in u.schools)==8
for s in u.schools:
    if s['name']=='Box Hill High School':
        listing=sample()
        listing['propertyDetails'].update(longitude=s['lon'],latitude=s['lat'])
        assert any(h['secondary'].startswith(s['name']) and h['primary']=='Unverified' for h in match(listing))

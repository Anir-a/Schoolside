import json,math
from pathlib import Path
markets=json.loads(Path(__file__).with_name('markets.json').read_text(encoding='utf8'))
def nearest(lon,lat):
    best={}
    if not lon or not lat:return best
    for brand,x,y,label in markets:
        km=math.hypot((x-lon)*math.cos(math.radians((y+lat)/2)),y-lat)*111.195
        if km<best.get(brand,{}).get('km',10):
            best[brand]=dict(km=km,lon=x,lat=y,label=label or brand)
    for v in best.values():v['km']=round(v['km'],2)
    return best

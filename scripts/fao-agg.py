# Step 1 of the product ranking: average FAOSTAT figures for 2020-2024.
#   curl -LO "https://bulks-faostat.fao.org/production/Production_Crops_Livestock_E_All_Data_(Normalized).zip" && unzip it
#   python3 scripts/fao-agg.py "Production_Crops_Livestock_E_All_Data_(Normalized).csv"   -> fao/agg.json
#   python3 scripts/crop-rank.py . fao/agg.json                                               -> src/lib/cropRank.ts
import csv, json, collections, sys
M49={'SN':686,'CI':384,'ML':466,'BF':854,'BJ':204,'TG':768,'NE':562,'GN':324,'CM':120,'CD':180,'MG':450,'MA':504,'HT':332,'NG':566,'GH':288,'KE':404,'UG':800,'TZ':834,'RW':646,'ET':231,'ZM':894,'ZA':710,'MZ':508,'AO':24,'IN':356,'BD':50,'PK':586,'NP':524,'PH':608,'ID':360,'VN':704,'KH':116,'MX':484,'GT':320,'HN':340,'NI':558,'CO':170,'PE':604,'BO':68,'EC':218,'PY':600,'BR':76,'FR':250}
inv={v:k for k,v in M49.items()}
want={'Area harvested','Stocks','Milk Animals','Laying','Production'}
agg=collections.defaultdict(list); names={}
f=open(sys.argv[1],encoding='latin-1')
for row in csv.DictReader(f):
    if row['Element'] not in want or int(row['Year'])<2020: continue
    m=int(row['Area Code (M49)'].strip("'"))
    if m not in inv: continue
    names[inv[m]]=row['Area']
    v=float(row['Value'] or 0)
    if row['Unit'].startswith('1000'): v*=1000
    agg[(inv[m],row['Item'],row['Element'])].append(v)
out=collections.defaultdict(dict)
for (c,i,e),vs in agg.items(): out[c][i+'|'+e]=sum(vs)/len(vs)
import os; os.makedirs('fao', exist_ok=True); json.dump({'names':names,'data':out},open('fao/agg.json','w'))
print(len(names), sorted(names.items()))

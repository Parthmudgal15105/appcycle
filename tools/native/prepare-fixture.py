"""Create synthetic local data for a separately compiled APPCYCLE_TESTING app."""
from pathlib import Path
import json,sys
root=Path(sys.argv[1]).resolve();root.mkdir(parents=True,exist_ok=True)
fixture={'version':1,'categories':[['Discover','Research','*']], 'prompts':[{'id':f'p{i}','title':f'Native Test Prompt {i+1}','description':'Synthetic native reliability fixture','body':'A temporary prompt for save and recovery checks.\nUnicode café 日本語.','phase':0,'updated':None} for i in range(19)], 'projects':[{'id':'test-project','name':'Native reliability fixture','idea':'No real user data','completed':['p0','p1']}]}
(root/'workspace.json').write_text(json.dumps(fixture,indent=2))
(root/'fixture-original.json').write_text(json.dumps(fixture,indent=2))
print(root)

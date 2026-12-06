"""Prepare a disposable browser benchmark beside a bundled Mac Web directory."""
from pathlib import Path
import sys
root=Path(sys.argv[1]).resolve()
html=(root/'index.html').read_text()
fixture='''<script>
window.appcycleDesktop={request:async(method,data)=>{
 if(method==='load')return {version:1,categories:[['Discover','Research','*'],['Define','Foundations','*'],['Build','Specialist','*'],['Verify','Quality','*'],['Ship','Release','*'],['Repeat','Orchestrate','*']],prompts:Array.from({length:19},(_,i)=>({id:'perf-'+i,title:['Product Research','Product Functionality','User Experience Transformation','Software Architecture','Visual Design Aesthetics','Visual Assets','Premium Interactions','Accessibility','Content SEO','AI Engineering','Native macOS','SaaS','Application Performance','Security Privacy','Full Application Testing','Reliability Observability','Production Release','Final Product','Orchestrator'][i],description:'Synthetic benchmark prompt',phase:i<3?0:i<9?1:i<12?2:i<15?3:i<18?4:5,body:('Research build verify ship.\\n').repeat(2500),updated:null})),projects:[{id:'perf-project',name:'Benchmark project',platform:'macos',workflow:'build',idea:'Synthetic local workload',completed:[]}]};
 if(method==='save')return true;
 if(method==='copy'){document.body.dataset.copied=String(data.length);return true;}
 return true;
}};
</script>'''
html=html.replace('<head>','<head>'+fixture)
html=html.replace('</body>','<script src="benchmark.js"></script></body>')
(root/'benchmark.html').write_text(html)
(root/'benchmark.js').write_text((Path(__file__).parent/'browser-benchmark.js').read_text())

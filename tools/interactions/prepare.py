"""Prepare isolated native-bridge interaction regression tests in a copied Web bundle."""
from pathlib import Path
import subprocess,sys
root=Path(sys.argv[1]).resolve()
subprocess.run([sys.executable,str(Path(__file__).parents[1]/'performance/prepare.py'),str(root)],check=True)
html=(root/'benchmark.html').read_text().replace('src="benchmark.js"','src="interactions.js"')
fixture='''<script>
window.interactionFixture={hold:false,fail:false,saves:[],copies:[],copyCount:0,errors:[]};
window.addEventListener('error',event=>interactionFixture.errors.push(event.message));
window.addEventListener('unhandledrejection',event=>{interactionFixture.errors.push(String(event.reason));event.preventDefault()});
const fixtureRequest=appcycleDesktop.request;
appcycleDesktop.request=async(method,data)=>{
 if(method==='save'){if(interactionFixture.fail)throw Error('Simulated disk failure');if(interactionFixture.hold)return new Promise(resolve=>interactionFixture.saves.push(resolve));return true;}
 if(method==='copy'){if(interactionFixture.copyFail)throw Error('Simulated clipboard denial');interactionFixture.lastCopy=data;interactionFixture.copyCount++;return new Promise(resolve=>interactionFixture.copies.push(resolve));}
 return fixtureRequest(method,data);
};
</script>'''
html=html.replace('</head>',fixture+'</head>')
(root/'interactions.html').write_text(html)
# Exercise the reduced-motion cascade without changing the user's OS preference.
reduced=((root/'style.css').read_text()+'\n'+(root/'desktop.css').read_text()).replace('@media(prefers-reduced-motion:reduce)','@media all')
(root/'reduced.css').write_text(reduced)
(root/'interactions-reduced.html').write_text(html.replace('<html ', '<html data-test-reduced ').replace('</head>','<link rel="stylesheet" href="reduced.css"></head>'))
(root/'interactions.js').write_text((Path(__file__).parent/'regressions.js').read_text())
print(root/'interactions.html')

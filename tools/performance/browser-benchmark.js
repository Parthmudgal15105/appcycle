'use strict';
// Disposable synthetic workspace. Never loads or saves the user's Mac data.
const perfButton=document.createElement('button');perfButton.id='runBenchmark';perfButton.textContent='Run performance benchmark';
perfButton.style='position:fixed;top:0;right:0;z-index:9999';document.body.append(perfButton);
const perfReport=document.createElement('pre');perfReport.id='benchmarkReport';document.body.append(perfReport);
let presentationCalls=0,presentationMs=0;
const originalPresentation=desktopPresentation;
desktopPresentation=function(...args){presentationCalls++;const start=performance.now();try{return originalPresentation(...args)}finally{presentationMs+=performance.now()-start}};
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
const settle=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
const stats=values=>{const a=[...values].sort((a,b)=>a-b);return {n:a.length,p50_ms:a[Math.floor(a.length*.5)],p95_ms:a[Math.min(a.length-1,Math.floor(a.length*.95))]}};
perfButton.onclick=async()=>{
 perfButton.disabled=true;perfReport.textContent='Running';
 const results={userAgent:navigator.userAgent,prompts:state.prompts.length,wordsPerPrompt:words(state.prompts[0].body),bodyBytes:state.prompts.reduce((n,p)=>n+p.body.length,0)};
 async function sample(action,n=30){const values=[];for(let i=0;i<n+5;i++){const start=performance.now();action(i);await Promise.resolve();if(i>=5)values.push(performance.now()-start);await tick()}return stats(values)}
 currentView='library';query='';filter='all';
 results.library=await sample(()=>render());
 results.search=await sample(i=>{query=i%2?'research':'verify';renderResults()});
 query='';render();await tick();openEditor(state.prompts[0].id);await tick();
 presentationCalls=0;presentationMs=0;
 const editorBase=state.prompts[0].body;
 results.editor=await sample(i=>{$('#promptBody').value=editorBase+String(i);updateEditor();clearTimeout(saveTimer)} ,60);
 results.editorPresentationCalls=presentationCalls;results.editorPresentationMs=presentationMs;
 presentationCalls=0;presentationMs=0;
 results.find=await sample(i=>{$('#findText').value=i%2?'research':'ship';updateFind()},60);
 results.findPresentationCalls=presentationCalls;results.findPresentationMs=presentationMs;
 $('#editor').close();await tick();currentView='project';activeProject=state.projects[0].id;
 results.project=await sample(()=>render());
 presentationCalls=0;await new Promise(resolve=>setTimeout(resolve,500));results.idlePresentationCalls=presentationCalls;
 currentView='library';render();await settle();
 results.nodes=document.querySelectorAll('*').length;
 perfReport.textContent=JSON.stringify(results,null,2);perfReport.setAttribute('data-complete','true');perfButton.disabled=false;
};

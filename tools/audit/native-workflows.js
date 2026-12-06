'use strict';
// Additional regressions on the prepared Mac bundle; never uses the real bridge/files.
const auditRun=document.createElement('button');auditRun.textContent='Run audit checks';document.body.append(auditRun);
const auditOutput=document.createElement('pre');auditOutput.id='auditReport';document.body.append(auditOutput);
auditRun.onclick=async()=>{
 const results=[],check=(name,passed)=>results.push({name,passed}),tick=()=>new Promise(r=>setTimeout(r,20));
 const original=structuredClone(state),request=appcycleDesktop.request;
 try{
  currentView='library';libraryMode='build';render();await tick();
  const target=buildPrompts()[0];target.body='';let finish;
  const importing=$('#fileInput').onchange({target:{files:[{name:'audit.txt',size:10,text:()=>new Promise(r=>finish=r)}],value:'fixture'}});
  $('#acceptConfirm').click();await tick();target.body='Newer edit';target.updated='changed';finish('Delayed import');await importing;
  check('Delayed import preserves newer prompt edits',target.body==='Newer edit');
  const p={id:'audit-improvement',kind:'improve',phase:0,title:'Audit',description:'Test',body:'Approved old text',approval:'approved'};state.prompts.push(p);openEditor(p.id);
  const replacing=$('#singlePromptInput').onchange({target:{files:[{name:'replacement.txt',size:10,text:async()=> 'New unreviewed content'}],value:'fixture'}});
  await tick();$('#acceptConfirm').click();await replacing;
  check('File replacement returns approved prompt to review',p.approval==='pending'&&$('#approvalStatus').textContent==='Awaiting your approval');
  $('#editor').close();await tick();
  const payload='id"><img src=x onerror="window.auditCompromised=true">';
  state.prompts[0].id=payload;state.projects=[{id:payload,name:'Synthetic',idea:'Test',completed:[]}];
  renderLibrary();await tick();check('Prompt identifiers cannot inject HTML',!main.querySelector('img[src="x"]')&&!window.auditCompromised);
  renderProjects();await tick();check('Project identifiers cannot inject HTML',!main.querySelector('img[src="x"]')&&!window.auditCompromised);
  state.summaryLinks={999:payload};check('Unknown summary mapping falls back to saved title',projectDisplayName(state.prompts[0])===state.prompts[0].title);
  renderLibrary();await tick();desktopPresentation();check('Unknown mapping does not break desktop presentation',!!main.querySelector('[data-open]'));
  let exported,copied;appcycleDesktop.request=async(method,data)=>{if(method==='export'){exported=JSON.parse(data.content);return true}if(method==='copy'){copied=data;return true}return request(method,data)};
  await exportBackup();check('Native export captures full workspace',exported.prompts.length===state.prompts.length&&exported.prompts[0].body===state.prompts[0].body&&exported.projects[0].id===payload);
  const text=('Long native prompt 🌱 日本語\n').repeat(2500);await copyText(text);check('Native copy bridge receives the entire Unicode prompt',copied===text);
  check('Malformed summary mapping rejected before restore',!validBackup({...state,summaryLinks:'invalid'}));
 }catch(error){results.push({name:String(error),passed:false})}
 finally{appcycleDesktop.request=request;state=original;groups=state.categories;currentView='library';render();auditOutput.textContent=JSON.stringify({results,passed:results.filter(r=>r.passed).length,total:results.length},null,2);auditOutput.dataset.complete='true'}
};

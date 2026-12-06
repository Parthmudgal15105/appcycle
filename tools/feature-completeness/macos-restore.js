'use strict';
const productRun=document.createElement('button');productRun.id='runProduct';document.body.append(productRun);
const productOutput=document.createElement('pre');productOutput.id='productReport';document.body.append(productOutput);
productRun.onclick=async()=>{
 const results=[],check=(name,passed)=>results.push({name,passed});
 const tick=()=>new Promise(resolve=>setTimeout(resolve,25));
 const until=async(predicate)=>{for(let i=0;i<100;i++){if(predicate())return;await tick()}throw Error('Expected transition timed out')};
 const request=appcycleDesktop.request,initial=structuredClone(state);
 let restores=0,failRestore=false,failSave=false,holdSave=false,releaseSave,holdRestore=false,releaseRestore,events=[],saved,ui;
 const backup=()=>{const data=structuredClone(initial);data.prompts[0].title='Restored fixture';return data};
 const file=data=>({size:100,name:'workspace.json',text:async()=>JSON.stringify(data)});
 const choose=selected=>$('#backupInput').onchange({target:{files:[selected],value:'selected'}});
 const accept=async pending=>{await until(()=>$('#confirmDialog').open);$('#acceptConfirm').click();await pending;await tick()};
 try{
  await writeQueue;
  appcycleDesktop.request=async(method,data)=>{
   if(method==='save'){events.push('save');if(holdSave)await new Promise(resolve=>releaseSave=resolve);if(failSave)throw Error('Synthetic write failure');saved=structuredClone(data);events.push('save-complete');return true}
   if(method==='restoreWorkspace'){restores++;events.push('restore');if(failRestore)throw Error('Synthetic permission failure');if(holdRestore)await new Promise(resolve=>releaseRestore=resolve);saved=structuredClone(data);return true}
   if(method==='uiState'){ui=data;return true}
   return request(method,data);
  };
  let releaseRead;
  let pending=choose({size:100,text:()=>new Promise(resolve=>releaseRead=resolve)});
  openEditor(state.prompts[0].id);releaseRead(JSON.stringify(backup()));await tick();
  check('Delayed restore cannot open confirmation over an editor',!$('#confirmDialog').open);
  if($('#confirmDialog').open)$('#cancelConfirm').click();await pending;
  check('Delayed restore leaves editor and workspace intact',$('#editor').open&&restores===0&&state.prompts[0].title===initial.prompts[0].title);
  $('#editor').close();await tick();await writeQueue;
  failRestore=true;const before=JSON.stringify(state);pending=choose(file(backup()));await accept(pending);
  check('Native restore failure preserves current in-memory workspace',JSON.stringify(state)===before);
  check('Native restore failure is reported as a restore error',/Could not restore/i.test($('#toast').textContent)&&!$('#toast').textContent.includes('not a valid'));
  failRestore=false;holdSave=true;events=[];const oldWrite=save();await until(()=>!!releaseSave);
  pending=choose(file(backup()));await until(()=>$('#confirmDialog').open);$('#acceptConfirm').click();await tick();
  check('Restore waits for existing native writes',events.join(',')==='save');
  holdSave=false;releaseSave();await oldWrite;await pending;await tick();
  check('Restore commits after the older save',events.indexOf('restore')>events.indexOf('save-complete'));
  check('Restored workspace is visible and saved',state.prompts[0].title==='Restored fixture'&&saved.prompts[0].title==='Restored fixture');
  check('Restore returns keyboard focus to the workspace',document.activeElement===main.querySelector('h1'));
  check('Restore does not resave the already committed backup',events.filter(event=>event==='save').length===1);
  const unchanged=JSON.stringify(state),priorRestores=restores;
  pending=choose(file(backup()));await until(()=>$('#confirmDialog').open);$('#cancelConfirm').click();await pending;
  check('Cancel leaves workspace unchanged and skips native replacement',JSON.stringify(state)===unchanged&&restores===priorRestores);
  await choose({size:100,text:async()=>'{broken'});
  check('Malformed backup is rejected before native replacement',restores===priorRestores&&$('#toast').textContent.includes('not a valid'));
  await choose(file({version:1,prompts:[],projects:[]}));
  check('Invalid workspace schema is rejected before replacement',restores===priorRestores);
  await choose({size:101*1024*1024,text:async()=>{throw Error('Must not read oversized file')}});
  check('Oversized backup has an accurate size error',restores===priorRestores&&$('#toast').textContent.includes('100 MB'));
  pending=choose({size:100,text:()=>new Promise(resolve=>releaseRead=resolve)});
  state.projects[0].idea='Edit made while loading';releaseRead(JSON.stringify(backup()));await pending;
  check('Workspace edits during file read stop replacement',restores===priorRestores&&state.projects[0].idea==='Edit made while loading'&&!$('#confirmDialog').open);
  pending=choose(file(backup()));await until(()=>$('#confirmDialog').open);
  state.projects[0].idea='Asynchronous edit during confirmation';$('#acceptConfirm').click();await pending;
  check('Changes during confirmation also stop replacement',restores===priorRestores&&state.projects[0].idea==='Asynchronous edit during confirmation');
  // The replacement phase blocks input, duplicate restores and stale snapshots.
  const originalInert=document.body.inert;holdRestore=true;
  pending=choose(file(backup()));await until(()=>$('#confirmDialog').open);$('#acceptConfirm').click();await until(()=>!!releaseRestore);
  check('Native replacement locks workspace input',document.body.inert&&window.appcycleWorkspaceReplacing);
  check('Native menus are told replacement is modal',ui?.modal===true);
  const whileReplacing=restores;
  await choose(file(backup()));
  check('Repeated restore does not start another replacement',restores===whileReplacing);
  const writes=events.filter(event=>event==='save').length;
  let blocked=false;try{await persist()}catch{blocked=true}
  check('Stale saves cannot cross native replacement',blocked&&events.filter(event=>event==='save').length===writes);
  holdRestore=false;releaseRestore();await pending;await tick();releaseRestore=null;
  check('Successful replacement releases input and native menus',document.body.inert===originalInert&&!window.appcycleWorkspaceReplacing&&ui?.modal===false);
  // Failed pending saves and failed replacement must both remain recoverable.
  holdSave=true;failSave=true;failRestore=true;releaseSave=null;
  const failedWrite=save();await until(()=>!!releaseSave);
  pending=choose(file(backup()));await until(()=>$('#confirmDialog').open);$('#acceptConfirm').click();await tick();
  check('Pending saves cannot replace restoring status', $('#workspaceSaveStatus').textContent==='Restoring backup…');
  holdSave=false;releaseSave();await failedWrite;await pending;await tick();
  check('Failed write plus failed restore releases input without losing edits',!document.body.inert&&!window.appcycleWorkspaceReplacing&&lastSaveError&&!$('#retrySave').hidden&&$('#workspaceSaveStatus').textContent.includes('Not saved'));
  failSave=false;failRestore=false;await save();
  // Recover through the same restore control used after a failed initial load.
  window.appcycleWorkspaceLoaded=false;document.documentElement.dataset.workspaceUnavailable='true';
  document.querySelectorAll('.sidebar nav button,#exportBtn').forEach(button=>button.disabled=true);
  libraryMode='improve';query='unmatched old search';improvementQuery='old';summaryQuery='old';filter='empty';
  pending=choose(file(backup()));await accept(pending);
  check('Restore recovers a failed-load workspace',window.appcycleWorkspaceLoaded&&document.documentElement.dataset.workspaceUnavailable==='false'&&!$('#exportBtn').disabled&&!$('#libraryNav').disabled);
  check('Restored prompts are not hidden by previous view filters',libraryMode==='build'&&query===''&&improvementQuery===''&&summaryQuery===''&&filter==='all'&&!!main.querySelector('.prompt-card'));
  // Accepted legacy backups still receive the existing Visual Assets migration.
  const legacy=backup();legacy.prompts.splice(5,1);
  pending=choose(file(legacy));await accept(pending);await writeQueue;await tick();
  check('Legacy eighteen-stage backup migrates into the native save payload',buildPrompts().length===19&&saved.prompts.filter(prompt=>(prompt.platform||'macos')==='macos'&&prompt.kind!=='improve').length===19&&saved.prompts.length===57&&saved.prompts.some(prompt=>prompt.title==='Visual Assets'));
  const oldBackup=backup();oldBackup.prompts=oldBackup.prompts.filter(prompt=>!prompt.platform);delete oldBackup.platformWorkflows;
  pending=choose(file(oldBackup));await accept(pending);await writeQueue;
  check('Pre-platform backup restores and persists both Chrome workflows',saved.platformWorkflows===1&&saved.prompts.filter(prompt=>prompt.platform==='chrome').length===38&&validBackup(saved));
  check('No unhandled runtime failures',interactionFixture.errors.length===0);
 }catch(error){check(String(error),false)}
 finally{clearTimeout(saveTimer);if(releaseSave)releaseSave();if(releaseRestore)releaseRestore();appcycleDesktop.request=request;productOutput.textContent=JSON.stringify({results,passed:results.filter(r=>r.passed).length,total:results.length},null,2);productOutput.dataset.complete='true'}
};

'use strict';
const productRun=document.createElement('button');productRun.id='runProduct';document.body.append(productRun);
const productOutput=document.createElement('pre');productOutput.id='productReport';document.body.append(productOutput);
productRun.onclick=async()=>{
 const results=[],check=(name,passed)=>results.push({name,passed});
 const tick=()=>new Promise(resolve=>setTimeout(resolve,25));
 const until=async(predicate)=>{for(let i=0;i<100;i++){if(predicate())return;await tick()}throw Error('Expected state transition timed out')};
 const original=structuredClone(state),request=appcycleDesktop.request;
 let fail=false,hold=false,release,saveCount=0,lastSaved,ui;
 try{
  appcycleDesktop.request=async(method,data)=>{
   if(method==='save'){saveCount++;if(fail)throw Error('Synthetic save failure');if(hold)await new Promise(resolve=>release=resolve);lastSaved=structuredClone(data);return true}
   if(method==='uiState'){ui=data;return true}
   return request(method,data);
  };
  const build=buildPrompts();const make=id=>({id,kind:'improve',approval:'pending',phase:0,title:id,description:'Original description',body:'Exact original prompt\n🌱'});
  const a=make('Improvement A'),b=make('Improvement B');state.prompts=[a,...build,b];
  check('Interleaved collections are accepted existing data',validBackup(state));
  currentView='library';libraryMode='improve';improvementQuery='';render();await tick();
  let button=main.querySelector(`[data-improve-move="${b.id}"][data-dir="-1"]`);button.focus();button.click();await tick();
  check('Improvement earlier moves relative to its own collection',improvementPrompts()[0]===b&&improvementPrompts()[1]===a);
  check('Improvement move leaves build order intact',buildPrompts().every((p,i)=>p===build[i]));
  check('Improvement reorder preserves keyboard location',document.activeElement.dataset.improveMove===b.id||document.activeElement.dataset.open===b.id);
  libraryMode='build';query='';filter='all';render();await tick();
  const firstCard=main.querySelector('.prompt-card');
  check('First build stage has collection-relative number and boundary',firstCard.querySelector('.stage-num').textContent==='01'&&firstCard.querySelector('[data-dir="-1"]').disabled);
  const first=buildPrompts()[0],second=buildPrompts()[1];
  state.prompts=[b,first,a,second,...build.slice(2)];render();await tick();
  main.querySelector(`[data-move="${second.id}"][data-dir="-1"]`).click();await tick();
  check('Build move works across an interleaved improvement',buildPrompts()[0]===second&&buildPrompts()[1]===first);
  check('Build move cannot move improvement entries',improvementPrompts().map(p=>p.id).join('|')===[b.id,a.id].join('|'));
  const boundary=buildPrompts()[3],priorPhases=state.prompts.filter(p=>p.kind!=='improve').map(p=>p.phase);main.querySelector(`[data-move="${boundary.id}"][data-dir="-1"]`).click();await tick();
  check('Build category slots survive reorder',buildPrompts().every((p,i)=>p.phase===priorPhases[i]));
  currentView='projects';render();await tick();currentView='library';libraryMode='improve';render();await tick();
  document.dispatchEvent(new KeyboardEvent('keydown',{key:'f',metaKey:true,bubbles:true,cancelable:true}));await tick();
  check('Mac Find shortcut reaches improvement search',document.activeElement===$('#improvementSearch'));
  check('Native menu capabilities include improvement search',ui?.search===true);
  openEditor(a.id);await tick();
  const priorSave=saveCount;fail=true;$('#promptDescription').value='Changed description';$('#promptDescription').dispatchEvent(new Event('input'));
  check('Description edit immediately reports pending save',$('#saveState').textContent==='Saving…');
  await until(()=>saveCount>priorSave);await tick();
  check('Description autosave failure is visible in the active editor',$('#saveState').textContent.includes('failed')&&!!$('#editorRetrySave')&&!$('#editorRetrySave').hidden&&a.description==='Changed description');
  if($('#editorRetrySave')){
   const beforeRetry=saveCount;$('#editorRetrySave').click();await until(()=>saveCount>beforeRetry);await tick();
   check('Failed explicit retry preserves work and retry action',a.description==='Changed description'&&!$('#editorRetrySave').hidden&&$('#saveState').textContent.includes('failed'));
   fail=false;hold=true;const beforeHeld=saveCount;$('#editorRetrySave').focus();$('#editorRetrySave').click();$('#editorRetrySave').click();await until(()=>saveCount>beforeHeld);
   check('Repeated retry submits one pending save',saveCount===beforeHeld+1&&$('#editorRetrySave').disabled&&$('#editorRetrySave').getAttribute('aria-busy')==='true');
   hold=false;release();await until(()=>!$('#editorRetrySave').hasAttribute('aria-busy'));await tick();
   check('Successful retry saves exact metadata and clears errors',lastSaved.prompts.find(p=>p.id===a.id).description==='Changed description'&&$('#editorRetrySave').hidden&&$('#retrySave').hidden&&$('#saveState').textContent==='Saved on this device');
   check('Settled retry is visually hidden with useful keyboard focus',getComputedStyle($('#editorRetrySave')).display==='none'&&document.activeElement===$('#promptBody'));
  }
  fail=true;const approvalSave=saveCount;$('#approvalButton').click();await until(()=>saveCount>approvalSave);await tick();
  check('Approval save failure is visible without losing local review state',a.approval==='approved'&&$('#saveState').textContent.includes('failed'));
  fail=false;await save();$('#editor .editor-fields').scrollTop=9999;$('#editor').close();await tick();
  const project=state.projects[0];project.completed=Array(25).fill(buildPrompts()[0].id);currentView='projects';render();await tick();
  check('Duplicate legacy completion IDs remain accepted',validBackup(state));
  check('Project overview counts unique completed stages',main.querySelector('.project-card .eyebrow').textContent.trim().startsWith('1 /'));
  activeProject=project.id;currentView='project';render();await tick();
  check('Project heading agrees with actual unique progress',main.querySelector('.page-heading .eyebrow').textContent.trim().startsWith('1 OF')&&main.querySelector('.project-progress span').textContent.startsWith('1 of'));
  check('No unhandled runtime failures',interactionFixture.errors.length===0);
  // Capture the repaired failure/retry UI with synthetic data, in each theme.
  libraryMode='improve';currentView='library';render();await tick();openEditor(a.id);await tick();check('Reopened editor starts at the title', $('#editor .editor-fields').scrollTop===0);fail=true;await save();window.dispatchEvent(new CustomEvent('appcycle-appearance-changed',{detail:document.documentElement.hasAttribute('data-test-reduced')?'dark':'light'}));await Promise.all($('#editor').getAnimations().map(animation=>animation.finished));await tick();const footer=$('#editor .editor-foot').getBoundingClientRect(),dialog=$('#editor').getBoundingClientRect();check('Save recovery controls stay inside the visible dialog',footer.bottom<=dialog.bottom&&footer.top>=dialog.top);
 }catch(error){check(String(error),false)}
 finally{clearTimeout(saveTimer);if(release)release();appcycleDesktop.request=request;productOutput.textContent=JSON.stringify({results,passed:results.filter(r=>r.passed).length,total:results.length},null,2);productOutput.dataset.complete='true'}
};

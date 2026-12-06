'use strict';
// Disposable native WebKit fixture. Only synthetic projects and clipboard data.
const productRun=document.createElement('button');productRun.id='runProduct';document.body.append(productRun);
const productOutput=document.createElement('pre');productOutput.id='productReport';document.body.append(productOutput);
productRun.onclick=async()=>{
 const results=[],check=(name,passed)=>results.push({name,passed});
 const tick=()=>new Promise(resolve=>setTimeout(resolve,30));
 const original=structuredClone(state),request=appcycleDesktop.request;
 let copied;
 try{
  appcycleDesktop.request=async(method,data)=>{if(method==='copy'){copied=data;return true}if(method==='save')return true;return request(method,data)};
  state.prompts.forEach((p,i)=>{p.title=`Stage ${i+1}`;p.body=`Full prompt ${i+1}\n日本語 🌱\nKeep every line.`});state.summaryLinks={};
  const prompts=buildPrompts(),project=state.projects[0];project.name='Resume a project';project.idea='A local project with reusable context';project.completed=[prompts[0].id,prompts[2].id];
  currentView='project';activeProject=project.id;render();await tick();
  check('First unfinished stage is visible without scanning',main.querySelector('#projectNext [data-open]')?.dataset.open===prompts[1].id);
  if(!main.querySelector('#projectNext'))return;
  const before=JSON.stringify(project.completed);
  await withPending($('#projectNext [data-copy]'),()=>copyPrompt(prompts[1].id));
  check('Next copy includes exact Unicode prompt and project context',copied===`PROJECT: ${project.name}\n\nPROJECT CONTEXT\n${project.idea}\n\n---\n\n${AppcycleGovernance.compose(prompts[1],{project})}`);
  check('Copy does not complete a stage',JSON.stringify(project.completed)===before);
  $('#includeContext').checked=false;$('#includeContext').dispatchEvent(new Event('change'));
  $('#projectNext [data-copy]').click();await tick();
  check('Next copy respects the context opt-out',copied===AppcycleGovernance.compose(prompts[1]));
  const checkbox=[...main.querySelectorAll('[data-complete]')].find(b=>b.dataset.complete===prompts[1].id);checkbox.focus();checkbox.checked=true;checkbox.dispatchEvent(new Event('change'));await tick();
  check('Completing a stage advances past already completed stages',$('#projectNext [data-open]')?.dataset.open===prompts[3].id);
  check('Advancing preserves checkbox identity and focus',checkbox.isConnected&&document.activeElement===checkbox);
  check('Advancing preserves context choice',!$('#includeContext').checked);
  checkbox.checked=false;checkbox.dispatchEvent(new Event('change'));await tick();
  check('Unchecking an earlier stage brings it back',$('#projectNext [data-open]')?.dataset.open===prompts[1].id);
  prompts[1].body=' \n ';render();await tick();
  check('Empty stage is surfaced instead of silently skipped',$('#projectNext [data-open]')?.dataset.open===prompts[1].id&&!$('#projectNext [data-copy]')&&$('#projectNext').textContent.includes('Add prompt'));
  $('#projectNext [data-open]').click();await tick();
  check('Add prompt opens the correct empty editor',editing===prompts[1].id&&$('#editor').open);
  $('#promptBody').value='New prompt\nExact text';$('#promptBody').dispatchEvent(new Event('input'));$('#editor').close();await tick();
  check('Closing editor refreshes readiness and restores a useful opener',!!$('#projectNext [data-copy]')&&document.activeElement.dataset.open===prompts[1].id);
  const rowOpener=[...main.querySelectorAll('.project-step [data-open]')].find(b=>b.dataset.open===prompts[1].id);rowOpener.focus();rowOpener.click();await tick();$('#editor').close();await tick();
  check('Checklist editor returns focus to the checklist',document.activeElement.dataset.open===prompts[1].id&&!document.activeElement.closest('#projectNext'));
  const pending=buildPrompts().filter(p=>!project.completed.includes(p.id));const i=state.prompts.indexOf(pending[0]),j=state.prompts.indexOf(pending[1]);[state.prompts[i],state.prompts[j]]=[state.prompts[j],state.prompts[i]];render();await tick();
  check('Resume follows current saved library order',$('#projectNext [data-open]')?.dataset.open===pending[1].id);
  state.prompts.unshift({id:'improve-first',kind:'improve',approval:'pending',title:'Do not resume here',description:'',phase:0,body:'Improvement'});render();await tick();
  check('Improvement collection never enters build resume',$('#projectNext [data-open]')?.dataset.open===pending[1].id);
  project.completed=buildPrompts().map(p=>p.id);render();await tick();
  check('All-complete state makes no claim about product readiness',$('#projectNext').textContent.includes('All stages marked complete')&&!$('#projectNext [data-copy]')&&!$('#projectNext [data-open]'));
  project.completed=[];const first=buildPrompts()[0];first.id='unsafe"><img src=x onerror="window.productInjected=true">';first.title='<img src=x onerror="window.productInjected=true">';render();await tick();
  check('Resume escapes restored title and identifier',!$('#projectNext img[src="x"]')&&!window.productInjected&&$('#projectNext [data-open]')?.dataset.open===first.id);
  project.completed=[first.id];const snapshot=structuredClone(state);state=snapshot;groups=state.categories;render();await tick();
  check('Resume reconstructs from restored completion data',$('#projectNext [data-open]')?.dataset.open===buildPrompts()[1].id);
  state.projects.push({id:'other-product-project',name:'Another project',platform:'macos',workflow:'build',idea:'Different context',completed:[]});activeProject='other-product-project';render();await tick();
  check('Switching projects recomputes the next stage',$('#projectNext [data-open]')?.dataset.open===buildPrompts()[0].id);
  // Leave a representative synthetic state visible for the runner's screenshot.
  state=original;groups=state.categories;state.projects[0].completed=buildPrompts().slice(0,5).map(p=>p.id);currentView='project';activeProject=state.projects[0].id;render();window.dispatchEvent(new CustomEvent('appcycle-appearance-changed',{detail:document.documentElement.hasAttribute('data-test-reduced')?'dark':'light'}));window.scrollTo(0,0);$('#toast').classList.remove('show');await tick();
 }catch(error){check(String(error),false)}
 finally{appcycleDesktop.request=request;productOutput.textContent=JSON.stringify({results,passed:results.filter(r=>r.passed).length,total:results.length},null,2);productOutput.dataset.complete='true'}
};

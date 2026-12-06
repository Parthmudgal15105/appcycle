'use strict';
const productRun=document.createElement('button');productRun.id='runProduct';document.body.append(productRun);
const productOutput=document.createElement('pre');productOutput.id='productReport';document.body.append(productOutput);
productRun.onclick=async()=>{
 const results=[],check=(name,passed)=>results.push({name,passed});
 const tick=()=>new Promise(resolve=>setTimeout(resolve,40));
 try{
  check('Legacy workspace migrated without losing macOS prompts',collectionPrompts('macos','build').length===19&&collectionPrompts('macos','build')[0].id==='perf-0');
  check('Both Chrome workflows contain 19 stages',collectionPrompts('chrome','build').length===19&&collectionPrompts('chrome','improve').length===19);
  const before=JSON.stringify(state);ensurePlatformWorkflows();check('Migration is idempotent',before===JSON.stringify(state));
  const system=globalThis.AppcyclePromptSystem;
  for(const mode of ['build','improve']){const prompts=collectionPrompts('chrome',mode),growth=prompts.findIndex(p=>p.systemNumber===18),release=prompts.findIndex(p=>system.roleOf(p)==='release');check('Prompt 18 precedes release verification in '+mode,growth>=0&&growth<prompts.length-1&&(release<0||growth<release));}
  check('Migrated workspace validates',validBackup(state));
  $('#chromeBuildNav').click();await tick();
  check('Chrome navigation selects independent build workflow',libraryPlatform==='chrome'&&libraryMode==='build'&&$('#chromeBuildNav').getAttribute('aria-current')==='page'&&!$('#libraryNav').classList.contains('active'));
  const chrome=buildPrompts();
  check('New extension order starts with orchestrator and Prompt 16',chrome[0].title==='Master Orchestrator'&&chrome[1].title==='Prompt 16 — Chrome Extension Development'&&chrome.at(-1).title==='Chrome-specific Final Verification');
  check('Chrome shared text is preserved in an independent copy',chrome[2].body===collectionPrompts('macos','build')[0].body&&chrome[2].id!==collectionPrompts('macos','build')[0].id);
  const macBody=collectionPrompts('macos','build')[0].body;chrome[2].body='Chrome-only edit';check('Chrome edit cannot overwrite macOS text',collectionPrompts('macos','build')[0].body===macBody);
  const macOrder=collectionPrompts('macos','build').map(p=>p.id).join();moveCollectionPrompt(chrome[3].id,-1);check('Chrome reorder stays inside Chrome',collectionPrompts('macos','build').map(p=>p.id).join()===macOrder);
  $('#chromeImproveNav').click();await tick();const improve=improvementPrompts();
  check('Published extension order matches requested workflow',improve[0].title==='Master Orchestrator'&&improve[1].title==='Prompt 1 — Audit & Gap Discovery'&&improve[2].title==='Prompt 17 — Chrome Extension Improvement'&&improve.at(-1).title==='Prompt 17 — Final Update Verification');
  check('Chrome improvement collection is ready for review',improve.every(p=>p.approval==='pending')&&$('#addImprovement').disabled);
  openEditor(improve[2].id);await tick();check('Extension prompt can be opened and reviewed',$('#promptBody').value.includes('# PROMPT 17')&&!$('#approvalButton').hidden);$('#editor').close();await tick();
  newProject();$('#projectPlatform').value='chrome';$('#projectWorkflow').value='improve';$('#projectName').value='Published extension';$('#projectForm').requestSubmit();await tick();
  const project=state.projects[0];check('New project captures selected platform and workflow',project.platform==='chrome'&&project.workflow==='improve'&&buildPrompts().length===19);
  check('Adaptive plan visible with all prompts available',!!$('#improvementScope')&&$('#improvementScope').value==='full'&&main.querySelectorAll('[data-complete]').length===19);
  $('#improvementScope').value='metadata';$('#improvementScope').dispatchEvent(new Event('change'));await tick();
  check('Scope saved and planner defers unrelated implementation',project.improvementScope==='metadata'&&$('#improvementPlanSummary').textContent.includes('deferred')&&!improvementPlanText(project).split('Deferred:')[0].includes('Software Architecture'));
  const invalidScope=structuredClone(state);invalidScope.projects[0].improvementScope='invalid';check('Malformed adaptive scope rejected',!validBackup(invalidScope));
  const copiedBefore=interactionFixture.copyCount;copyPrompt(buildPrompts()[0].id);await tick();check('Context-aware copy includes selected scope',interactionFixture.copyCount===copiedBefore+1&&interactionFixture.lastCopy.includes('CHROME IMPROVEMENT SCOPE: Store metadata only'));
  interactionFixture.copies.splice(0).forEach(resolve=>resolve());

  main.querySelector('[data-complete]').click();await tick();check('Chrome improvement progress is recorded',project.completed[0]===improve[0].id&&validBackup(state)&&main.querySelector('.project-progress span').textContent==='1 of 19 stages complete');
  navigate('projects');await tick();check('Each project uses its own stage total',[...main.querySelectorAll('.project-card .eyebrow')].some(e=>e.textContent.includes('1 / 19'))&&[...main.querySelectorAll('.project-card .eyebrow')].some(e=>e.textContent.includes('0 / 19')));
  const backup=JSON.parse(JSON.stringify(state));check('All platform data survives backup roundtrip',validBackup(backup)&&backup.prompts.length===57);
  backup.projects[0].completed=['perf-0'];check('Cross-platform completion rejected',!validBackup(backup));
  $('#libraryNav').click();await tick();check('macOS navigation restores original build collection',buildPrompts().length===19&&main.querySelector('h1').textContent.includes('macOS'));
  navigate('projects');newProject();await tick();
  check('Projects requires explicit platform and workflow selection',$('#projectPlatform').value===''&&$('#projectWorkflow').value==='');
  $('#projectPlatform').value='chrome';$('#projectWorkflow').value='build';$('#projectWorkflow').dispatchEvent(new Event('change'));await tick();
  check('Project creation previews selected checklist',$('#projectChecklistPreview').textContent.includes('19 stages')&&$('#projectChecklistPreview').textContent.includes('Prompt 16'));
  $('#projectDialog').close();
  navigate('project',project.id);await tick();$('#editIdea').click();await tick();
  check('Existing projects expose platform and workflow controls',$('#editPlatform').value==='chrome'&&$('#editWorkflow').value==='improve');
  $('#editWorkflow').value='build';$('#saveIdea').click();await tick();
  check('Editing project type immediately changes checklist',main.querySelectorAll('[data-complete]').length===19&&main.querySelector('#projectNext h2').textContent==='Master Orchestrator'&&main.textContent.includes('Chrome Web Extension · Building from Scratch')&&project.completed.length===0);
  main.querySelector('[data-complete]').click();await tick();const completedBuild=project.completed[0];
  $('#editIdea').click();await tick();$('#editWorkflow').value='improve';$('#saveIdea').click();await tick();
  check('Switching back restores improvement progress',project.completed.length===1&&project.completed[0]===improve[0].id&&main.querySelector('#projectNext h2').textContent==='Prompt 1 — Audit & Gap Discovery');
  $('#editIdea').click();await tick();$('#editWorkflow').value='build';$('#saveIdea').click();await tick();
  check('Build progress is retained separately',project.completed[0]===completedBuild&&validBackup(JSON.parse(JSON.stringify(state))));
  $('#editIdea').click();await tick();$('#editPlatform').value='macos';$('#saveIdea').click();await tick();
  check('macOS build project uses nineteen stages',main.querySelectorAll('[data-complete]').length===19&&main.textContent.includes('macOS App · Building from Scratch'));
  if(!collectionPrompts('macos','improve').length)for(let i=0;i<15;i++)state.prompts.push({id:'mac-improve-'+i,title:'Mac improvement '+(i+1),description:'Improve the Mac app',kind:'improve',approval:'pending',body:'Audit and improve.',phase:0});
  $('#editIdea').click();await tick();$('#editWorkflow').value='improve';$('#saveIdea').click();await tick();
  check('macOS improvement uses its fifteen prompts',main.querySelectorAll('[data-complete]').length===15&&main.textContent.includes('macOS App · Improvement')&&main.querySelector('#projectNext h2').textContent==='Mac improvement 1');
  const legacy={id:'unclassified-project',name:'Older project',idea:'Choose the actual type',completed:['perf-0']};state.projects.push(legacy);navigate('project',legacy.id);await tick();
  check('Older projects request their type before showing a checklist',!!$('#editPlatform')&&$('#editPlatform').value===''&&!main.querySelector('[data-complete]')&&!main.querySelector('.project-progress'));
  $('#editPlatform').value='chrome';$('#editWorkflow').value='improve';$('#saveIdea').click();await tick();
  check('Older project can select extension improvement',legacy.platform==='chrome'&&legacy.workflow==='improve'&&main.querySelectorAll('[data-complete]').length===19&&legacy.completionByWorkflow['macos:build'][0]==='perf-0'&&validBackup(state));
  const malformed=structuredClone(state);malformed.projects[0].completionByWorkflow={'chrome:improve':['perf-0']};check('Invalid saved workflow progress rejected',!validBackup(malformed));
  check('No runtime errors',interactionFixture.errors.length===0);
  changeProjectType(project,'chrome','improve');navigate('project',project.id);await tick();
 }catch(error){check(String(error),false)}
 finally{clearTimeout(saveTimer);productOutput.textContent=JSON.stringify({results,passed:results.filter(r=>r.passed).length,total:results.length},null,2);productOutput.dataset.complete='true'}
};

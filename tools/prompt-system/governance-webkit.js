'use strict';
const productRun=document.createElement('button');productRun.id='runProduct';document.body.append(productRun);
const productOutput=document.createElement('pre');productOutput.id='productReport';document.body.append(productOutput);
productRun.onclick=async()=>{
 const results=[],check=(name,passed)=>results.push({name,passed:!!passed}),tick=()=>new Promise(r=>setTimeout(r,50));
 const original=structuredClone(state),request=appcycleDesktop.request;let copied='',exported;
 try{
  appcycleDesktop.request=async(method,data)=>{if(method==='copy'){copied=data;return true;}if(method==='export'){exported=data;return true;}if(method==='save')return true;return request(method,data);};
  const p=state.prompts[0];p.title='Product Research & Competitor Intelligence';p.body='Deep competitor methods.\nImplement the first attractive feature autonomously.\n日本語';
  navigate('library');openEditor(p.id);await tick();
  check('Research default and supported mode are visible',$('#executionMode').value==='RESEARCH_ONLY'&&$('#executionMode').options.length===1);
  $('#editorCopy').click();await tick();
  check('Copy preserves complete legacy body behind research boundaries',copied.includes('OPERATING MODE: RESEARCH_ONLY')&&copied.includes('No product source edits')&&copied.endsWith(p.body));
  $('#exportGovernedPrompt').click();await tick();
  check('Standalone markdown export includes complete governed instructions',exported?.name==='appcycle-research.md'&&exported.content===AppcycleGovernance.compose(p));
  $('#specialistRole').value='features';$('#specialistRole').dispatchEvent(new Event('change'));await tick();
  $('#executionMode').value='VALIDATION';$('#executionMode').dispatchEvent(new Event('change'));await tick();
  $('#editorCopy').click();await tick();
  check('Mode selector changes copied behavior without editing original text',copied.includes('OPERATING MODE: VALIDATION')&&copied.includes('No corrective code edits')&&p.body.includes('Implement the first attractive'));
  $('#editor').close();await tick();
  const project=state.projects[0];project.platform='macos';project.workflow='build';project.intelligence=undefined;
  navigate('project',project.id);$('#projectIntelligence').click();await tick();
  check('Project knowledge dialog has labelled search and input',$('#intelligenceDialog').open&&$('#knowledgeSearch')&&$('#knowledgeBody'));
  const record=JSON.parse($('#knowledgeBody').value);Object.assign(record,{id:'research-search',title:'Search opportunity',description:'Competitor evidence',evidence:['Research report page 2'],sources:['https://example.test/report'],status:'RESEARCHED'});
  $('#knowledgeBody').value=JSON.stringify(record);$('#saveKnowledge').click();await tick();
  check('Finding saves with provenance and canonical revision',project.intelligence?.records[0].revision===1&&$('#knowledgeError').textContent==='Finding saved.');
  $('#knowledgeBody').value=JSON.stringify({...record,description:'Updated competitor evidence'});$('#saveKnowledge').click();await tick();
  check('Updating stable finding preserves history',project.intelligence.records.length===1&&project.intelligence.records[0].revision===2&&project.intelligence.records[0].history.length===1);
  $('#exportKnowledge').click();await tick();
  check('Knowledge export retains structured records and history',JSON.parse(exported.content).records[0].history.length===1);
  const saved=JSON.parse(JSON.stringify(state));check('Backup accepts persisted knowledge',validBackup(saved));
  saved.projects[0].intelligence.records[0].verification='PASSED';check('Backup rejects unsubstantiated passing verification',!validBackup(saved));
  $('#intelligenceDialog').close();await tick();
  $('#includeContext').checked=true;await copyPrompt(p.id);
  check('Downstream project copy retrieves research findings',copied.includes('Search opportunity')&&copied.includes('PROJECT INTELLIGENCE SNAPSHOT'));
  $('#includeContext').checked=false;await copyPrompt(p.id);
  check('Context opt-out excludes project knowledge but keeps governance',!copied.includes('Search opportunity')&&copied.includes('SPECIALIST: features'));
  const restored=JSON.parse(JSON.stringify(project));check('Restarted project retains discoverable canonical records',AppcycleGovernance.retrieve(restored,{owner:'features'})[0].revision===2);
 }catch(e){check('Suite exception: '+e.stack,false);}
 finally{document.querySelectorAll('dialog[open]').forEach(d=>d.close());appcycleDesktop.request=request;state=original;render();}
 // Capture the newly added controls, using only the disposable synthetic data.
 openEditor(state.prompts[0].id);await tick();
 const passed=results.filter(r=>r.passed).length;productOutput.textContent=JSON.stringify({passed,total:results.length,results},null,2);productOutput.dataset.complete='true';document.body.dataset.productResult=passed===results.length?'pass':'fail';
};

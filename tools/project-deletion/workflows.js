'use strict';
const productRun=document.createElement('button');productRun.id='runProduct';document.body.append(productRun);
const productOutput=document.createElement('pre');productOutput.id='productReport';document.body.append(productOutput);
productRun.onclick=async()=>{
 const results=[],check=(name,passed)=>results.push({name,passed});
 const tick=()=>new Promise(resolve=>setTimeout(resolve,35));
 const request=appcycleDesktop.request;let fail=false,saved;
 try{
  await writeQueue;appcycleDesktop.request=async(method,data)=>{if(method==='save'){if(fail)throw Error('Synthetic save failure');saved=structuredClone(data);return true}return request(method,data)};
  const original=state.projects[0],promptSnapshot=JSON.stringify(state.prompts);
  const legacy={id:'delete-legacy',name:'Old project',idea:'',completed:[]};state.projects.push(legacy);
  navigate('projects');await tick();
  check('Project cards expose delete actions',main.querySelectorAll('[data-delete-project]').length===2);
  main.querySelector(`[data-delete-project="${original.id}"]`).click();await tick();
  check('Deletion asks for confirmation naming the project',$('#confirmDialog').open&&$('#confirmText').textContent.includes(original.name)&&state.projects.includes(original));
  $('#cancelConfirm').click();await tick();check('Cancel keeps project and progress',state.projects.includes(original)&&saved===undefined);
  navigate('project',legacy.id);await tick();check('Unclassified projects can be deleted',!!main.querySelector('[data-delete-project]'));
  main.querySelector('[data-delete-project]').click();await tick();$('#acceptConfirm').click();await writeQueue;await tick();
  check('Deleting active project returns to project list',currentView==='projects'&&activeProject===null&&!state.projects.includes(legacy));
  check('Deletion persists without touching prompts',saved.projects.length===1&&saved.projects[0].id===original.id&&JSON.stringify(saved.prompts)===promptSnapshot);
  navigate('project',original.id);await tick();check('Configured projects expose delete in header',!!main.querySelector('.page-heading [data-delete-project]'));
  main.querySelector('[data-delete-project]').click();await tick();fail=true;$('#acceptConfirm').click();await writeQueue;await tick();
  check('Save failure restores project instead of losing it',state.projects.includes(original)&&$('#toast').textContent.includes('project has been kept'));
  fail=false;await save();main.querySelector('[data-delete-project]').click();await tick();$('#acceptConfirm').click();await writeQueue;await tick();
  check('Deleting last project displays empty state',state.projects.length===0&&!!$('#firstProject')&&$('#projectCount').textContent==='0'&&saved.projects.length===0);
  check('Prompt collections remain identical after deletions',JSON.stringify(state.prompts)===promptSnapshot);
  check('No runtime errors: '+interactionFixture.errors.join('; '),interactionFixture.errors.length===0);
 }catch(error){check(String(error),false)}
 finally{appcycleDesktop.request=request;clearTimeout(saveTimer);productOutput.textContent=JSON.stringify({results,passed:results.filter(r=>r.passed).length,total:results.length},null,2);productOutput.dataset.complete='true'}
};

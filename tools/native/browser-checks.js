'use strict';
const nativeRun=document.createElement('button');nativeRun.textContent='Run native bridge checks';nativeRun.style='position:fixed;top:36px;right:0;z-index:9999';document.body.append(nativeRun);
const nativeOutput=document.createElement('pre');nativeOutput.id='nativeBridgeReport';document.body.append(nativeOutput);
nativeRun.onclick=async()=>{
 nativeRun.disabled=true;const results=[];const check=(name,passed)=>results.push({name,passed});const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
 const requests=[];const original=appcycleDesktop.request;appcycleDesktop.request=async(method,data)=>{requests.push({method,data});return original(method,data)};
 try{
 window.appcycleWorkspaceLoaded=false;let blocked=false;try{await persist()}catch{blocked=true}check('Unavailable workspace never submits a default save',blocked&&!requests.some(r=>r.method==='save'));window.appcycleWorkspaceLoaded=true;
 interactionFixture.fail=true;await appcycleNative.prepareToQuit('failed');let finish=requests.find(r=>r.method==='finishQuit');check('Failed save reports cancellation with matching attempt',finish?.data.attempt==='failed'&&finish.data.saved===false);check('No unconditional quit request',!requests.some(r=>r.method==='quit'));
 interactionFixture.fail=false;requests.length=0;await appcycleNative.prepareToQuit('retry');finish=requests.find(r=>r.method==='finishQuit');check('Successful save confirms matching retry',finish?.data.attempt==='retry'&&finish.data.saved===true);
 main.querySelector('[data-open]').click();await tick();let stateRequest=requests.filter(r=>r.method==='uiState').at(-1);check('Editor capabilities reported without prompt text',stateRequest?.data.editor===true&&stateRequest.data.modal===true&&Object.values(stateRequest.data).every(value=>typeof value==='boolean'));
 $('#findText').value='Research';$('#findText').dispatchEvent(new Event('input'));await tick();stateRequest=requests.filter(r=>r.method==='uiState').at(-1);check('Find-next availability follows matches',stateRequest?.data.matches===true);
 appcycleNative.closeDialog();await tick();check('Native close dismisses editor and restores focus',!$('#editor').open&&!!document.activeElement.dataset.open);
 const confirmation=confirmAction('Test','A synthetic confirmation.');appcycleNative.closeDialog();check('Native close resolves confirmation as cancelled',await confirmation===false);
 const previous=$('#appearance').value;dispatchEvent(new CustomEvent('appcycle-appearance-changed',{detail:'light'}));check('Native appearance change updates sidebar and theme',$('#appearance').value==='light'&&document.documentElement.dataset.theme==='light');dispatchEvent(new CustomEvent('appcycle-appearance-changed',{detail:previous}));
 window.appcycleAccessibility={reduceTransparency:true,increaseContrast:true};dispatchEvent(new Event('appcycle-accessibility-changed'));check('Native display preferences reach CSS',document.documentElement.dataset.reduceTransparency==='true'&&document.documentElement.dataset.increaseContrast==='true');
 main.querySelector('[data-open]').click();await tick();check('Reduced transparency removes backdrop blur',getComputedStyle($('#editor'),'::backdrop').backdropFilter==='none');appcycleNative.closeDialog();await tick();
 check('No uncaught fixture errors',interactionFixture.errors.length===0);
 }catch(error){results.push({name:String(error),passed:false})}finally{interactionFixture.fail=false;appcycleDesktop.request=original;nativeRun.disabled=false;nativeOutput.textContent=JSON.stringify({results,passed:results.filter(x=>x.passed).length,total:results.length},null,2);nativeOutput.dataset.complete='true'}
};

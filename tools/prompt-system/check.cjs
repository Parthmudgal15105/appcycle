'use strict';
// Hermetic migration checks: never require or write the user's saved workspace.
const assert=require('node:assert/strict');
const system=require('../../macos/Web/prompt-system.js');
require('../../macos/Web/chrome-master-prompts.js');
let checks=0;
function check(name,fn){fn();checks++;console.log('PASS: '+name);}
const keys=system.improvementStages.map(s=>s.key);
const numbers=[1,2,3,4,5,6,7,8,9,10,11,12,14,15,17,16,13,18,19];
const originalTitles={'final-integration':'THE EXISTING APPLICATION MASTER IMPROVEMENT ORCHESTRATOR','chrome-growth':'Prompt 18 — Chrome Extension SEO, ASO & Organic Growth'};
function prompt(stage,i,platform='chrome',kind='improve'){
 return {id:`${platform}-${kind}-${i}`,platform,...(kind==='improve'?{kind,approval:'approved'}:{}),title:originalTitles[stage.key]||stage.title,description:'Custom description',body:`Custom ${stage.key}\nResearch and creative exploration.\n\n${'Specialized technical requirements. '.repeat(50)} العربية 日本語`,phase:0,updated:'2026-01-01'};
}
const original={version:1,chromeGrowthWorkflows:1,prompts:system.improvementStages.map((s,i)=>prompt(s,i)).reverse(),projects:[{id:'project',name:'Existing extension',idea:'Preserve',platform:'chrome',workflow:'improve',completed:['chrome-improve-0','chrome-improve-16'],completionByWorkflow:{'chrome:improve':['chrome-improve-16']}}]};
// Interleave untouched collections to catch accidentally sorting the full workspace.
original.prompts.splice(3,0,prompt(system.improvementStages[0],0,'macos'));
original.prompts.splice(7,0,prompt(system.improvementStages[2],0,'chrome','build'));
const migrated=structuredClone(original);system.integrate(migrated);
check('19 unique workflow identities and requested order',()=>{assert.equal(keys.length,19);assert.equal(new Set(keys).size,19);assert.deepEqual(system.improvementStages.map(s=>s.number),numbers);assert.deepEqual(migrated.prompts.filter(p=>p.platform==='chrome'&&p.kind==='improve').map(p=>p.workflowNumber),numbers);});
check('All original UUIDs, custom titles, descriptions and bodies retained',()=>{for(const before of original.prompts){const after=migrated.prompts.find(p=>p.id===before.id);assert.ok(after.body.endsWith(before.body));for(const key of ['id','title','description','updated','platform','kind'])assert.equal(after[key],before[key]);assert.ok(after.body.length>=before.body.length);}});
check('Completion and per-workflow histories unchanged',()=>assert.deepEqual(migrated.projects,original.projects));
check('Other collection positions remain unchanged',()=>{for(const [index,p] of original.prompts.entries())if(p.platform!=='chrome'||p.kind!=='improve')assert.equal(migrated.prompts[index].id,p.id);});
check('Two orchestrators have distinct ownership',()=>{assert.equal(system.roleOf({title:'Master Orchestrator',body:''}),'orchestrator');assert.equal(system.roleOf({title:originalTitles['final-integration'],body:''}),'final-integration');assert.ok(migrated.prompts.find(p=>p.workflowKey==='final-integration').body.includes('do not restart discovery'));});
check('All 19 receive shared evidence and continuous testing contract',()=>{for(const p of migrated.prompts.filter(p=>p.workflowKey)){assert.ok(p.body.includes(system.improvementMarker));assert.ok(p.body.includes('invalidation condition'));assert.ok(p.body.includes('Continuous verification'));assert.equal(p.approval,'pending');}});
check('Idempotent migration preserves later user edits and reordering',()=>{const snapshot=structuredClone(migrated);assert.equal(system.integrate(migrated),false);assert.deepEqual(migrated,snapshot);migrated.prompts.reverse();migrated.prompts.find(p=>p.workflowKey==='data').body+='\nUser addition';const edited=structuredClone(migrated);assert.equal(system.integrate(migrated),false);assert.deepEqual(migrated,edited);});
for(const scope of ['metadata','ui','storage','permissions','feature','full','unknown'])check('Dependency-aware plan: '+scope,()=>{
 const plan=system.planImprovement({scopes:[scope]}),selected=plan.stages.map(s=>s.key);
 for(const gate of ['orchestrator','audit','chrome-improvement','security','platform','final-integration','testing','release','verification'])assert.ok(selected.includes(gate));
 for(const [i,stage] of plan.stages.entries())for(const dep of stage.dependencies)assert.ok(selected.indexOf(dep)>=0&&selected.indexOf(dep)<i,stage.key+' depends on '+dep);
 assert.equal(plan.stages.length+plan.skipped.length,19);
 if(scope==='metadata')assert.ok(!selected.includes('architecture')&&!selected.includes('data'));
 if(scope==='storage')for(const role of ['data','architecture','security','reliability'])assert.ok(selected.includes(role));
 if(scope==='permissions')for(const role of ['platform','security','ux'])assert.ok(selected.includes(role));
 if(scope==='unknown')assert.equal(selected.length,19);
});
check('Combined impact and newly discovered risks expand review',()=>{const keys=system.planImprovement({scopes:['ui'],risks:['storage','permissions']}).stages.map(s=>s.key);for(const key of ['design','data','reliability','security','platform'])assert.ok(keys.includes(key));});
check('Published, unpublished and unknown existing extensions share preservation order',()=>{for(const published of [true,false,undefined])assert.deepEqual(system.classify({manifest:{manifest_version:3},hasImplementation:true,published}).sequence,keys);assert.deepEqual(system.classify({manifest:{manifest_version:3}}).sequence,keys);});
check('New-extension and other-platform routing retained',()=>{assert.deepEqual(system.classify({manifest:{manifest_version:3},hasImplementation:false}).sequence,[16,'relevant-specialists',18,13,'chrome-verification']);for(const platform of ['website','web-app','macos','windows','linux','mobile'])assert.deepEqual(system.classify({platform}).sequence,['original-workflow']);assert.equal(system.classify({manifest:{manifest_version:3},browser:'firefox'}).type,'other-browser-extension');});
check('Legacy 18-role catalogue remains distinct from workflow identities',()=>{assert.equal(system.catalogue.length,18);assert.equal(new Set(system.catalogue.map(s=>s.number)).size,18);});
check('Custom short Chrome master is never replaced',()=>{const fixture={chromeGrowthWorkflows:1,prompts:[{id:'short',title:'Chrome Extension Improvement',body:'User custom short instructions',kind:'improve',platform:'chrome'}]};system.integrate(fixture);assert.ok(fixture.prompts[0].body.endsWith('User custom short instructions'));assert.ok(!fixture.prompts[0].body.includes(globalThis.AppcycleChromeMasters[17]));});
check('Legacy growth addition and initial order run once in both workflows',()=>{const fixture={prompts:system.improvementStages.filter(s=>s.key!=='chrome-growth').map((s,i)=>prompt(s,i))};system.integrate(fixture);assert.equal(fixture.prompts.length,19);assert.deepEqual(fixture.prompts.map(p=>p.workflowNumber),numbers);assert.equal(system.integrate(fixture),false);});
console.log(`${checks}/${checks} prompt-system checks passed`);

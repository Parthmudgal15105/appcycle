'use strict';
// Inspect a real workspace in memory only. Do not print prompt/project contents.
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const system=require('../../macos/Web/prompt-system.js');
require('../../macos/Web/chrome-master-prompts.js');
if(!process.argv[2])throw Error('Usage: node tools/prompt-system/check-workspace.cjs /absolute/path/workspace.json');
const file=process.argv[2],raw=fs.readFileSync(file),original=JSON.parse(raw),result=structuredClone(original);
system.integrate(result);
for(const before of original.prompts){
 const after=result.prompts.find(p=>p.id===before.id);
 assert.ok(after&&after.body.endsWith(before.body),'Original content must remain intact');
 for(const key of ['id','title','description','updated','platform','kind'])assert.equal(after[key],before[key]);
}
assert.deepEqual(result.projects,original.projects);
for(const platform of ['macos','chrome'])for(const kind of ['build','improve']){
 if(platform==='chrome'&&kind==='improve')continue;
 const collection=w=>w.prompts.filter(p=>(p.platform||'macos')===platform&&(p.kind==='improve'?'improve':'build')===kind).map(p=>p.id);
 assert.deepEqual(collection(result),collection(original));
}
const chrome=result.prompts.filter(p=>p.platform==='chrome'&&p.kind==='improve');
assert.deepEqual(chrome.map(p=>p.workflowNumber),system.improvementStages.map(s=>s.number));
assert.equal(system.integrate(result),false);
assert.ok(fs.readFileSync(file).equals(raw),'Live workspace must remain untouched');
console.log(JSON.stringify({originalPrompts:original.prompts.length,resultPrompts:result.prompts.length,chromeImprovement:chrome.length,projects:original.projects.length,originalChars:original.prompts.reduce((n,p)=>n+p.body.length,0),resultChars:result.prompts.reduce((n,p)=>n+p.body.length,0),originalBodiesPreserved:true,projectRecordsUnchanged:true,otherWorkflowOrdersUnchanged:true,liveFileUnchanged:true,sourceDigest:crypto.createHash('sha256').update(raw).digest('hex')},null,2));

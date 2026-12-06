'use strict';
// Read-only inventory of complete saved prompts; never exports their bodies.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const g=require('../../macos/Web/governance.js');
if(!process.argv[2]||!process.argv[3])throw Error('Usage: node tools/prompt-system/inventory.cjs workspace.json output-directory');
const bytes=fs.readFileSync(process.argv[2]),w=JSON.parse(bytes),out=process.argv[3];
const positions=new Map();
const rows=w.prompts.map(p=>{
 const platform=p.platform||'macos',collection=`${platform}:${p.kind==='improve'?'improve':'build'}`,position=(positions.get(collection)||0)+1;positions.set(collection,position);
 const c=g.contract(p),mode=g.modeOf(p),lines=p.body.split(/\r?\n/);
 const conflicts=lines.flatMap((line,i)=>/implement.*(scoped improvements|autonomously|immediately)|research.*implement|repair.*bugs|authorized to.*implement/i.test(line)?[{line:i+1,excerpt:line.trim().slice(0,250)}]:[]);
 return {id:p.id,title:p.title,collection,position,phase:p.phase,legacyNumber:p.systemNumber||null,workflowKey:p.workflowKey||null,workflowNumber:p.workflowNumber||null,specialist:c.key,mission:c.mission,specializedCapabilities:c.scope,defaultMode:c.defaultMode,selectedMode:mode,supportedModes:c.supportedModes,allowed:g.modes[mode][0],prohibited:g.modes[mode][1],inputs:c.inputs,outputs:g.modes[mode][2],downstream:c.downstream,verification:c.verification,knowledgeConnections:['Existing repository audit/tracker/history or equivalent','Project intelligence records through context-aware copy'],missingIntegrations:['No automatic agent execution or bidirectional repository synchronization'],conflictingLegacyExcerpts:conflicts,recommendedModification:'Assemble versioned mode-specific governance before the complete original body; keep original text editable and intact.',characters:p.body.length,sha256:crypto.createHash('sha256').update(p.body).digest('hex')};
});
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'INVENTORY.json'),JSON.stringify({schemaVersion:1,date:'2026-10-25',sourceDigest:crypto.createHash('sha256').update(bytes).digest('hex'),counts:Object.fromEntries(positions),prompts:rows},null,2)+'\n');
const escape=s=>String(s).replace(/\|/g,'\\|').replace(/\n/g,' ');
let text='# Prompt inventory and responsibility matrix\n\nGenerated from the actual saved workspace on 25 October 2026. Complete bodies were scanned in memory; only metadata, digests and selected legacy-conflict excerpts are exported. Full field-level permissions, inputs, outputs, handoffs, legacy excerpts and preservation hashes are in [INVENTORY.json](INVENTORY.json). Governance defaults are shown; independently selected modes may differ.\n\n';
for(const collection of positions.keys()){
 text+=`## ${collection}\n\n| Position | Stable UUID | Current title | Specialist | Default mode | Mission |\n|---|---|---|---|---|---|\n`;
 for(const r of rows.filter(r=>r.collection===collection))text+=`| ${r.position} | ${r.id} | ${escape(r.title)} | ${r.specialist} | ${r.defaultMode} | ${escape(r.mission)} |\n`;
 text+='\n';
}
text+='## Specialist permissions and dependencies\n\nAll modes preserve broad investigation. Product writes require an authorized implementation task within the listed domain; reports alone are permitted in research/audit. Validation never authorizes repairs. Publication requires explicit permission. Inputs below are relevance links, not mandatory execution of every upstream prompt.\n\n| Specialist | Supported modes | Upstream knowledge | Downstream handoffs | Required evidence |\n|---|---|---|---|---|\n';
for(const c of Object.values(g.registry))text+=`| ${c.key} | ${c.supportedModes.join(', ')} | ${c.inputs.join(', ')||'baseline'} | ${c.downstream.join(', ')} | ${escape(c.verification)} |\n`;
fs.writeFileSync(path.join(out,'INVENTORY.md'),text);
console.log(JSON.stringify({prompts:rows.length,collections:Object.fromEntries(positions),originalCharacters:rows.reduce((n,r)=>n+r.characters,0),unclassified:rows.filter(r=>r.specialist==='custom').length}));

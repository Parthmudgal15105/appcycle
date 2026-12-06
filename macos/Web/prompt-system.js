'use strict';
if(typeof module!=='undefined')require('./governance.js');
// A local prompt catalogue and additive migration, shared by the app and CLI.
globalThis.AppcyclePromptSystem = (() => {
 const marker='<!-- appcycle-coordination:v1 -->';
 const roles=[
  ['audit',/audit.*gap|application audit/i,'Record the extension baseline, publication evidence, identity, supported sites, permissions and user-data schemas before recommending changes.'],
  ['research',/product research|competitor/i,'Reuse current competitor evidence; distinguish advertised extension features from tested behavior and document permission and privacy tradeoffs.'],
  ['features',/feature completeness/i,'Validate complete browser journeys and keep additions within the disclosed extension purpose.'],
  ['ux',/user experience|usability|^ux|onboarding excellence/i,'Evaluate popup closure, constrained viewports, side panels, options, keyboard access, permission denial and recovery.'],
  ['design',/ui design|visual.*design|visual assets|microinteraction/i,'Design the actual extension surfaces, including popup, side panel, options and injected UI; isolate website styles and provide accessible state feedback.'],
  ['architecture',/software architecture/i,'Map Manifest V3 service worker, content script and extension-page responsibilities; validate messages and persist durable state across worker suspension.'],
  ['data',/data management|persistence.*state/i,'Review chrome.storage limits, concurrent writes, schema validation, data retention and idempotent version migrations using previous-release fixtures.'],
  ['performance',/performance.*resource|performance optimization/i,'Measure content-script impact on host pages, worker event cost, observers, idle CPU, storage traffic and popup responsiveness.'],
  ['security',/security.*privacy/i,'Map extension privilege boundaries, validate message senders and payloads, minimize permissions and host access, and review remote-code and data-disclosure risks.'],
  ['reliability',/reliability|observability/i,'Exercise service-worker suspension and revival, closed popups, tab navigation, duplicate events, permission revocation and interrupted operations.'],
  ['testing',/testing|regression prevention/i,'Test critical flows in actual Chrome as well as mocks; exercise compiled packages, worker restarts, permission failures and real update migrations. Record untested environments.'],
  ['platform',/platform-specific|native macos|saas excellence/i,'Classify the actual platform first. For Chrome, verify relevant current APIs and execution contexts from official documentation; for other browsers check their own capabilities.'],
  ['release',/production readiness|production release/i,'Inspect the exact package, identity, version, permission diff, migrations, privacy disclosures and current Chrome Web Store requirements. Submission, publishing and rollout require explicit user authorization.'],
  ['polish',/final product|professional polish/i,'Review the whole extension: onboarding, permissions, website integration, popup, options, side panel, failures, performance and listing accuracy.'],
  ['orchestrator',/orchestrator/i,'Classify and route the project before selecting specialists.']
 ];
 const shared=`Read repository instructions and the existing shared intelligence before research or edits. Reuse docs/improvement/APPLICATION_AUDIT.md, IMPROVEMENT_TRACKER.md and IMPROVEMENT_HISTORY.md when present; otherwise use the smallest existing equivalent or create a concise docs/improvement/project-context.md. Do not create a competing report tree.
Record project identity/platform, lifecycle and publication evidence; goals and constraints; baseline findings; technical facts; source URLs and verification dates; competitor findings; opportunities; architecture decisions; security/privacy findings; bugs and reproduction steps; tasks with owner, dependencies and affected files; changes and test evidence; risks, release gates and historical decisions. Each material finding needs an ID, provenance, timestamp, status and invalidation condition. Distinguish observation, hypothesis, recommendation, implemented and verified.
Reuse research while its evidence and invalidation conditions remain valid; refresh only affected facts. Verify old findings against current code. Do not silently override established constraints: record conflicts and resolutions, escalate consequential unresolved decisions, and coordinate one owner per task and shared interface. Read targeted summaries instead of every report; hand off finding IDs, affected components, dependencies, acceptance criteria, evidence and remaining risks.
Use only tools actually available in Codex or Claude Code. Recorded handoffs are not executed agents. Delegate only when the user's and environment's instructions allow it. Never claim research, tests or release actions that did not occur.
For Chrome extension work only, use Prompt 16 for a new extension and Prompt 17 for an existing extension, with concise specialist contributions rather than duplicated master-prompt execution. Preserve extension identity, existing functionality, user settings and data. Review migration/rollback compatibility, new permission warnings, regressions and current store policies. Complete safe preparation first; publishing, distribution, rollout and consequential production changes require explicit user approval. A successful build alone does not establish release readiness.
For other project types, retain the specialist's original scope and skip Chrome-specific work.`;
 const routing=`Inspect actual repository evidence before classifying: manifests and their referenced implementation files, build configuration, native project files, README/release history, distribution identity and available store evidence. A manifest alone does not prove implementation or publication. Classify new Chrome extension, existing unpublished Chrome extension, existing published Chrome extension, traditional website, web application, native macOS app, Windows/Linux desktop app, mobile app, other-browser extension, or hybrid/multi-platform project. Record uncertainty; never infer publication from a version number. For hybrids, route each component and coordinate shared contracts.
New Chrome extension: Central Orchestrator → Prompt 16 → relevant specialists → Chrome-specific verification → initial publication readiness.
Existing Chrome extension, including unpublished prototypes: Central Orchestrator → Prompt 1 baseline audit (reuse current findings) → Prompt 17 → relevant specialists → Prompt 17 final verification → update readiness. Unknown publication status follows the existing-extension preservation path until evidence resolves it.
These are conceptual dependencies, not instructions to execute every full prompt. Select only specialists needed by evidence, risk and dependencies; reuse completed stages and report why others are skipped. Catalogue numbers identify specialists; saved library positions and project checkboxes are not proof of execution or verification. Preserve normal app/website workflows. Published extensions require previous-release data/migration and regression evidence, permission review, identity continuity and explicit release authorization.`;
 const growthMarker='<!-- appcycle-growth-routing:v1 -->';
 const growthRouting=`Prompt 18 — Chrome Extension SEO, ASO & Organic Growth is catalogue number 18; its execution position is before release, not after Prompt 17 by numerical order. For a new extension: orchestrator → Prompt 16 → relevant Prompts 1–12 and 14 (development, testing and polish) → Prompt 18 → Prompt 13 production readiness → Chrome final verification. For an existing extension: orchestrator → Prompt 1 audit → Prompt 17 → relevant Prompts 2–12 and 14 → Prompt 18 → Prompt 13 and Prompt 17 final update verification. Reuse shared findings and run only applicable specialists. For an unpublished extension or initial release, assess the completed implementation and prepare draft store/website assets without inventing a live listing, users or analytics. Prompt 18 owns discoverability research and truthful listing/website preparation; release specialists own packaging, privacy/policy review and final gates. Public listing edits, submission, publishing and distribution require explicit user authorization. Catalogue numbering, library positions and execution dependencies are distinct.`;
 const catalogue=roles.map(([role],i)=>({number:i+1,role})).concat([{number:16,role:'chrome-development'},{number:17,role:'chrome-improvement'},{number:18,role:'chrome-growth'}]);
 function roleOf(prompt){
  if(prompt.setupKey==='persistent-codex-claude-handoff')return null;
  if(prompt.platform==='chrome'&&prompt.kind==='improve'&&improvementStages.some(stage=>stage.key===prompt.workflowKey))return prompt.workflowKey;
  if(/existing application.*orchestrator|final integration.*coordinator/i.test(prompt.title))return 'final-integration';
  if(/chrome extension.*(seo|aso)|seo.*aso.*organic growth/i.test(prompt.title))return 'chrome-growth';
  if(/final.*verification/i.test(prompt.title))return 'verification';
  if(/chrome extension development/i.test(prompt.title)||/^# PROMPT 16\b/.test(prompt.body))return 'chrome-development';
  if(/chrome extension improvement/i.test(prompt.title)||/^# PROMPT 17\b/.test(prompt.body))return 'chrome-improvement';
  return roles.find(([,pattern])=>pattern.test(prompt.title))?.[0];
 }
 // Evidence is supplied explicitly by a repository-aware agent; this offline
 // library never scans an arbitrary project or claims to execute its workflow.
 function classify(evidence={}){
  const components=evidence.components;
  if(Array.isArray(components)&&components.length>1)return {type:'hybrid',components:components.map(classify)};
  const extension=evidence.manifest&&Number(evidence.manifest.manifest_version)>=2;
  if(extension||evidence.intent==='extension'){
   if(evidence.browser&&evidence.browser!=='chrome')return {type:'other-browser-extension',specialist:'platform',publication:evidence.published??'unknown'};
   const existing=evidence.hasImplementation===true||evidence.published===true;
   if(evidence.hasImplementation!==false&&!existing)return {type:'chrome-extension-unknown',sequence:improvementStages.map(stage=>stage.key),publication:'unknown'};
   return {type:existing?(evidence.published===true?'chrome-published':evidence.published===false?'chrome-existing-unpublished':'chrome-existing-publication-unknown'):'chrome-new',sequence:existing?improvementStages.map(stage=>stage.key):[16,'relevant-specialists',18,13,'chrome-verification'],publication:evidence.published??'unknown'};
  }
  const types=['website','web-app','macos','windows','linux','mobile'];
  return {type:types.includes(evidence.platform)?evidence.platform:'unknown',sequence:['original-workflow']};
 }

 // Workflow identities are distinct from UUIDs and the legacy 1–18 catalogue.
 // A fixed workflowNumber names the user's original 19 roles; array position
 // remains user-editable. Never use either number as a persistence key.
 const improvementStages=[
  ['orchestrator',1,'Master Orchestrator','coordination',[], 'Own classification, scope, priorities and conflict resolution throughout the project. Select and revisit specialists using evidence, risk and dependencies; budget context and tools realistically. Keep the final integration coordinator subordinate to this plan.'],
  ['audit',2,'Audit & Gap Discovery','coordination',['orchestrator'],'Own baseline investigation: actual implementation, current published version and package identity, existing journeys, defects, permissions, schemas and original acceptance criteria. Hand evidence and prioritized gaps to all selected specialists.'],
  ['chrome-improvement',3,'Chrome Extension Improvement','coordination',['audit'],'Own Chrome-specific strategy and update risk. Inspect Manifest V3, service worker startup/suspension/restart/upgrade, content scripts, messaging, APIs/deprecations, permissions/host permissions, storage/settings, migrations, backward compatibility, published-versus-proposed behavior, user-data preservation and current store review requirements. Set constraints and verification requirements; assign implementation to domain owners instead of executing every later master prompt.'],
  ['research',4,'Product Research & Competitor Intelligence','specialist',['audit'],'Own sourced competitor evidence, unmet needs and creative opportunities. Consult Chrome constraints and recorded rejected proposals; pass supported opportunities to features, UX and growth.'],
  ['features',5,'Feature Completeness & Workflow Excellence','specialist',['chrome-improvement'],'Own end-to-end feature behavior, acceptance criteria and missing flows. Consult research, UX and architecture; hand changed journeys and edge cases to testing.'],
  ['ux',6,'UX, Usability, Accessibility & Onboarding','specialist',['chrome-improvement'],'Own usability, accessibility, onboarding, keyboard journeys, consent and error recovery. Consult features and research; provide interaction acceptance criteria to design and testing.'],
  ['design',7,'UI Design, Visual Assets & Microinteractions','specialist',['ux'],'Own visual systems, assets, responsive extension surfaces and accessible microinteractions. Consult UX and actual capabilities; provide finalized assets to polish/growth and interaction evidence to testing.'],
  ['architecture',8,'Software Architecture & Code Quality','specialist',['chrome-improvement'],'Own component boundaries, interfaces and maintainability. Consult feature contracts and extension lifecycle constraints; coordinate storage, security and reliability owners before shared-interface changes. Execute relevant build/integration checks.'],
  ['data',9,'Data Management, Persistence & State','specialist',['chrome-improvement'],'Own schemas, persistence, concurrency and versioned idempotent migrations. Use published-version fixtures and preserve settings/user data; involve reliability/security and supply migration tests plus recovery limits.'],
  ['performance',10,'Performance & Resource Optimization','specialist',['chrome-improvement'],'Own measured resource and responsiveness improvements. Consult changed architecture/data/UX; record comparable before/after measurements and host-page impact, not unsupported speed claims.'],
  ['security',11,'Security, Privacy & Permissions','specialist',['chrome-improvement'],'Own privilege boundaries, permission/host-permission diffs, user consent, data flows, threat analysis and disclosure requirements. Consult platform/data and pass unresolved risks to integration/release.'],
  ['reliability',12,'Reliability, Resilience & Observability','specialist',['chrome-improvement'],'Own recovery, interruption, diagnostics and lifecycle resilience. Consult architecture/data/security; exercise suspension, restart and duplicate/interrupted events without exposing sensitive telemetry.'],
  ['platform',14,'Platform-Specific Application Excellence','specialist',['chrome-improvement'],'Own Chrome API/version compatibility, manifest behavior and current policy compliance. Consult extension strategy and security, including user-consent effects of new permissions; deliver compatibility evidence and listing constraints.'],
  ['polish',15,'Final Product Excellence & Professional Polish','specialist',['chrome-improvement'],'Own coherent experience refinement across implemented features and surfaces. Consult selected specialist outputs, verify details and hand finalized capabilities/assets to growth and integration.'],
  ['chrome-growth',17,'Chrome Extension SEO, ASO & Organic Growth','specialist',['polish'],'Own truthful discovery, positioning, audience/search intent, natural listing title/description/keywords, screenshots, conversion, onboarding/activation, ethical feedback/reviews, localization and retention. Use implemented capabilities and current research; avoid misleading claims, keyword stuffing and manipulative promotion. Runtime changes invalidate affected regression evidence.'],
  ['final-integration',16,'Final Integration, Cross-Prompt Gap Resolution & Improvement Coordinator','integration',['chrome-improvement'],'Own cumulative integration before comprehensive regression. Compare actual changes with the original audit/backlog; resolve inconsistent interfaces/experiences, unmet acceptance criteria, remaining gaps and dependencies. Preserve the original research/engineering depth but use it for targeted gap resolution. Request narrow specialist revisits; do not restart discovery or replace primary coordination.'],
  ['testing',13,'Application Testing, Bug Hunting & Regression Prevention','verification',['final-integration'],'Own comprehensive integrated regression after all selected specialists, platform checks, polish, growth and final integration. Exercise upgrade from the published version, existing data/settings, migrations, permission/host-permission changes, content scripts, messaging, worker suspension/restart, browser restart, disable/re-enable, errors/recovery, relevant browser versions, manifest, UI/core flows, prior bug cases and new features. Execute actual product-specific tests where possible; record unavailable browser/manual/store access as pending.'],
  ['release',18,'Production Readiness, Release Engineering & Distribution','release',['testing'],'Own release-candidate preparation: version/build configuration, manifest/permissions, reproducible packaging, intended files, documentation, truthful metadata/assets, privacy disclosures, compatibility/limitations, required passing tests, release notes and recovery strategy. Record artifact path, digest and source revision. Do not independently claim final verification or publication.'],
  ['verification',19,'Final Update Verification','release',['release'],'Own independent validation of the exact release candidate and recorded digest: installation/upgrade, data/settings safety, permissions/disclosures, core flows and intended packaged files. Check that packaging invalidated no required evidence. Route failures to the appropriate owner; rebuild and repeat affected tests. Block readiness on unresolved or pending required gates. Distinguish candidate ready for submission, submitted, approved/published and post-publication verified; require evidence for each transition. Submission, publication and rollout need explicit authorization.']
 ].map(([key,number,title,category,dependencies,ownership])=>({key,number,title,category,dependencies,ownership}));
 const scopes={
  metadata:['chrome-growth','security','platform'],
  ui:['features','ux','design','performance','polish'],
  storage:['architecture','data','security','reliability','platform'],
  permissions:['security','platform','ux'],
  feature:['research','features','ux','design','architecture','data','performance','security','reliability','platform','polish'],
  full:improvementStages.map(s=>s.key)
 };
 function planImprovement({scopes:selectedScopes=['full'],risks=[]}={}){
  const selected=new Set(['orchestrator','audit','chrome-improvement','security','platform','final-integration','testing','release','verification']);
  const reasons=Object.fromEntries([...selected].map(key=>[key,'Required coordination, compatibility or verification gate']));
  for(const scope of [...selectedScopes,...risks]){
   const keys=scopes[scope]||scopes.full; // Unknown impact uses conservative full review.
   for(const key of keys){selected.add(key);reasons[key]=`Selected for ${scope} impact`;}
  }
  // Resolve only selected-stage dependencies; the topological order below also
  // makes all selected specialist outputs prerequisites of integration.
  let size;
  do{size=selected.size;for(const key of [...selected])for(const dependency of improvementStages.find(s=>s.key===key)?.dependencies||[]){selected.add(dependency);reasons[dependency]||=`Dependency of ${key}`;}}while(size!==selected.size);
  return {
   stages:improvementStages.filter(s=>selected.has(s.key)).map(s=>({...s,reason:reasons[s.key],dependencies:s.key==='final-integration'?improvementStages.filter(p=>selected.has(p.key)&&p.category==='specialist').map(p=>p.key).concat('chrome-improvement'):s.dependencies.slice()})),
   skipped:improvementStages.filter(s=>!selected.has(s.key)).map(s=>({key:s.key,reason:'Outside declared impact; reassess when evidence changes'})),
   note:'Advisory plan, not executed work. Verify scope against repository evidence; revisit only invalidated findings and affected tests. Checkboxes are not release evidence.'
  };
 }
 const improvementMarker='<!-- appcycle-chrome-improvement:v2 -->';
 const improvementProtocol=`This coordination contract applies to existing Chrome extension improvement. It supersedes earlier routing, numbering and whole-project execution instructions only where they conflict; retain all original specialist research, technical depth, creative exploration and discovery. Existing non-Chrome and new-extension workflows retain their own routing.
Identity: UUID id is permanent for saved prompts and progress; legacy systemNumber is the old shared catalogue; workflowNumber identifies the original 19-prompt role, not execution position. Prefer role names in handoffs. Old references to Chrome improvement Prompt 17 or SEO Prompt 18 mean their legacy catalogue numbers. Use the role map below to avoid interpreting them as workflow positions.
Preferred execution: ${improvementStages.map(s=>`#${String(s.number).padStart(2,'0')} ${s.title}`).join(' → ')}.
The primary orchestrator remains accountable throughout. The secondary orchestrator performs final integration after selected specialists and growth, before comprehensive regression. Specialist selection is adaptive: metadata uses growth/platform/security and release gates; UI uses features/UX/design/performance; storage requires data, migration analysis, architecture, reliability/security and upgrade tests; permission changes require platform/security, consent and disclosure review; major features involve affected domains. Never skip mandatory safety, compatibility, regression or release gates. Absence of needed evidence means pending, not passed.
Shared record: reuse repository instructions and docs/improvement/APPLICATION_AUDIT.md, IMPROVEMENT_TRACKER.md and IMPROVEMENT_HISTORY.md (or the existing equivalent). Keep concise product/architecture context, audit and research references, approved/rejected proposals with rationale, prioritized backlog, owner/dependencies, actual implementation/files, risks, tests, remaining limitations and release evidence. Do not overwrite existing records or create competing knowledge systems.
Before work: read relevant summaries/evidence, prior decisions and outstanding dependencies; refresh only stale or invalidated findings. During work: record material findings and decisions, task state, cross-domain dependencies and conflicts; maintain one owner per change. After work: append concise handoff with finding/task ID, fact/hypothesis/recommendation/implemented/verified status, source and date, decision, changed files, acceptance criteria, tests actually executed and results, pending checks, downstream owner and invalidation condition. A prior agent claim is not proof. Link detailed evidence instead of repeating huge context dumps.
Continuous verification accompanies every change: build/integration for architecture, persistence/migration tests for data, interaction/accessibility for UI, measurements for performance, security checks and lifecycle/messaging tests for Chrome changes. The late testing specialist runs comprehensive integrated regression, not the first tests. New changes reopen affected findings/gates only; do not repeat entire stages without cause.
Release evidence is tied to the candidate digest/source. Integration and test completion alone do not mean release ready. Required pending/failed checks block readiness. Rebuild and repeat affected verification after fixes or package changes. Record candidate-ready, submitted, approved/published and post-publication verification separately with actual evidence. Never fabricate test or store results. Do not submit, publish or roll out without explicit authorization. Appcycle stores instructions and manual progress; it does not execute agents, inspect repositories or certify a release.`;
 function integrateImprovement(workspace){
  let changed=false;
  const collection=workspace.prompts.filter(p=>p.platform==='chrome'&&p.kind==='improve');
  if(!collection.length)return false;
  const stageFor=p=>improvementStages.find(s=>s.key===roleOf(p));
  // One-time reorder, preserving interleaved collections and all UUID references.
  if(workspace.chromeImprovementCoordination!==2){
   collection.sort((a,b)=>{
    const ai=improvementStages.indexOf(stageFor(a)),bi=improvementStages.indexOf(stageFor(b));
    return (ai<0?13.5:ai)-(bi<0?13.5:bi);
   });
   for(const prompt of collection){const stage=stageFor(prompt);if(stage)prompt.phase=stage.category==='coordination'?0:['verification','release'].includes(stage.category)?2:1;}
   let index=0;workspace.prompts=workspace.prompts.map(p=>p.platform==='chrome'&&p.kind==='improve'?collection[index++]:p);
   workspace.chromeImprovementCoordination=2;changed=true;
  }
  for(const prompt of collection){
   const stage=stageFor(prompt);if(!stage)continue;
   // Metadata is additive; body and title customizations stay intact.
   if(prompt.workflowKey!==stage.key||prompt.workflowNumber!==stage.number){prompt.workflowKey=stage.key;prompt.workflowNumber=stage.number;changed=true;}
   if(!prompt.body.trim()||prompt.body.includes(improvementMarker))continue;
   prompt.body=`${improvementMarker}\n## Existing Chrome extension improvement — ${stage.title}\n\n${improvementProtocol}\n\nOwnership: ${stage.ownership}\nInputs: baseline audit, Chrome constraints, relevant upstream findings and current acceptance criteria.\nDependencies: ${stage.dependencies.join(', ')||'repository classification'}. Integration consumes every selected specialist output.\nOutputs: evidence-linked findings, decisions, actual changes, continuous test results, limitations and downstream handoff. Request further review when a change affects another domain or invalidates prior evidence.\n\n---\n\n${prompt.body}`;
   prompt.approval='pending';changed=true;
  }
  return changed;
 }
 function integrate(workspace,masters=globalThis.AppcycleChromeMasters||{}){
  let changed=false;
  if(!workspace.chromeGrowthWorkflows&&masters[18]){
   for(const mode of ['build','improve']){
    const inCollection=p=>p.platform==='chrome'&&(p.kind==='improve'?'improve':'build')===mode;
    let collection=workspace.prompts.filter(inCollection);
    if(!collection.length)continue;
    if(!collection.some(p=>roleOf(p)==='chrome-growth')){
     const prompt={id:globalThis.crypto.randomUUID(),platform:'chrome',title:'Prompt 18 — Chrome Extension SEO, ASO & Organic Growth',description:'Research discoverability and prepare truthful listing and website improvements before release.',body:masters[18],phase:1,updated:null,...(mode==='improve'?{kind:'improve',approval:'pending'}:{})};
     workspace.prompts.push(prompt);collection.push(prompt);
    }
    const central=collection.find(p=>roleOf(p)==='orchestrator');
    const rank=p=>p===central?0:mode==='build'&&roleOf(p)==='chrome-development'?1:mode==='improve'&&roleOf(p)==='audit'?1:mode==='improve'&&roleOf(p)==='chrome-improvement'?2:roleOf(p)==='chrome-growth'?4:roleOf(p)==='release'?5:roleOf(p)==='verification'?6:3;
    collection.sort((a,b)=>rank(a)-rank(b));
    let index=0;workspace.prompts=workspace.prompts.map(p=>inCollection(p)?collection[index++]:p);
    for(const prompt of collection)prompt.phase=rank(prompt)<3?0:rank(prompt)<5?1:2;
   }
   workspace.chromeGrowthWorkflows=1;changed=true;
  }
  for(const prompt of workspace.prompts){
   const role=roleOf(prompt);if(!role)continue;
   const number=(role==='final-integration'?15:catalogue.find(item=>item.role===role)?.number);
   if(number&&prompt.systemNumber!==number){prompt.systemNumber=number;changed=true;}
   // Fill only empty/reserved summaries. Preserve user-authored full versions.
   if((number===16||number===17||number===18)&&(!prompt.body.trim()||/^(Reserved summary|Research and plan this Chrome extension\.|Use the audit and shared findings to improve the published Chrome extension\.)/.test(prompt.body))&&masters[number]){prompt.body=masters[number]+(prompt.body?'\n\n---\n\n'+prompt.body:'');changed=true;}
   if(prompt.body.trim()&&['orchestrator','chrome-development','chrome-improvement','chrome-growth','release','verification'].includes(role)&&!prompt.body.includes(growthMarker)){
    prompt.body=`${growthMarker}\n## Chrome growth and release dependencies\n\n${growthRouting}\n\n---\n\n${prompt.body}`;
    if(prompt.kind==='improve')prompt.approval='pending';changed=true;
   }
   if(!prompt.body.trim()||prompt.body.includes(marker))continue;
   const guidance=roles.find(item=>item[0]===role)?.[2]||'Use the applicable Chrome master guide and shared findings; report the exact evidence for each release gate.';
   prompt.body=`${marker}\n## AppCycle shared coordination — catalogue ${number||'verification'}\n\n${role==='orchestrator'?routing+'\n\n':''}${shared}\n\nSpecialist contribution when Chrome applies: ${guidance}\n\n---\n\n${prompt.body}`;
   if(prompt.kind==='improve')prompt.approval='pending';
   changed=true;
  }
  const coordinated=integrateImprovement(workspace);
  const governed=globalThis.AppcycleGovernance.integrate(workspace);
  return coordinated||governed||changed;
 }
 return {improvementStages,planImprovement,improvementMarker,catalogue,roleOf,classify,integrate,marker};
})();
if(typeof module!=='undefined')module.exports=globalThis.AppcyclePromptSystem;

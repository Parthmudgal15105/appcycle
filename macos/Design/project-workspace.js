'use strict';
function projectDisplayName(prompt){
  if(platformOf(prompt)==='chrome'||prompt.kind==='improve')return displayPromptTitle(prompt);
  const linked=Object.entries(state.summaryLinks||{}).find(([,id])=>id===prompt.id);
  const index=linked?Number(linked[0]):summaryPatterns.findIndex(pattern=>pattern.test(prompt.title));
  return summaryEntries[index]?.[0]||prompt.title;
}
function projectProgress(project){
  const completed=projectPrompts(project).filter(prompt=>project.completed.includes(prompt.id)).length;
  const progress=document.createElement('div');progress.className='project-progress';
  const meter=document.createElement('progress');meter.setAttribute('max',String(Math.max(1,projectPrompts(project).length)));meter.setAttribute('value',String(completed));
  meter.setAttribute('aria-label','Project stage completion');
  const label=document.createElement('span');label.textContent=`${completed} of ${projectPrompts(project).length} stages complete`;
  progress.append(meter,label);return progress;
}
function refineProjectWorkspace(){
  main.dataset.view=currentView;
  if(currentView==='projects'){
    main.querySelectorAll('.project-card').forEach(card=>{
      if(card.querySelector('.project-progress'))return;
      const project=state.projects.find(p=>p.id===card.querySelector('[data-project]')?.dataset.project);
      if(project&&projectConfigured(project))card.insertBefore(projectProgress(project),card.querySelector('.project-card-actions')||card.querySelector('[data-project]'));
    });return;
  }
  if(currentView!=='project')return;
  const project=state.projects.find(p=>p.id===activeProject);if(!project||!projectConfigured(project))return;
  const heading=main.querySelector('.page-heading');
  if(heading&&!main.querySelector('.project-progress'))heading.after(projectProgress(project));
  const rows=[...main.querySelectorAll('.project-step')];
  rows.forEach(row=>{
    const prompt=state.prompts.find(p=>p.id===row.querySelector('[data-complete]')?.dataset.complete);if(!prompt)return;
    const title=row.querySelector('.step-title strong');title.textContent=projectDisplayName(prompt);title.title=prompt.title;
  });
  if(main.querySelector('.project-phase'))return;
  if(project.platform==='macos'&&project.workflow==='improve')return;
  const labels=['Research & discovery','Engineering & experience','Specialized workflows','Optimize & verify','Production & polish','Your next project'];
  const standard=JSON.stringify(groups)===JSON.stringify(defaultGroups);
  const first=rows[0];if(!first)return;
  const focused=document.activeElement;
  const fragment=document.createDocumentFragment();
  groups.forEach((group,index)=>{
    const phaseRows=rows.filter(row=>state.prompts.find(p=>p.id===row.querySelector('[data-complete]')?.dataset.complete)?.phase===index);
    if(!phaseRows.length)return;
    const section=document.createElement('section');section.className='project-phase';
    const header=document.createElement('div');header.className='project-phase-header';
    const title=document.createElement('h3');title.textContent=standard?labels[index]:group[0];
    const count=document.createElement('span');const done=phaseRows.filter(row=>row.classList.contains('done')).length;
    count.textContent=`${done} / ${phaseRows.length} complete`;
    header.append(title,count);section.append(header);phaseRows.forEach(row=>section.append(row));fragment.append(section);
  });
  // Rows retain their original nodes and listeners when moved into phase groups.
  main.append(fragment);
  if(focused&&main.contains(focused))focused.focus({preventScroll:true});
}

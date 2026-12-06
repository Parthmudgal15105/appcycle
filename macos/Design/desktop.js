'use strict';
// Presentation-only adaptations. Saved titles, bodies, IDs and order remain untouched.
function desktopPresentation(){
  document.querySelectorAll('.nav-item').forEach((button,i)=>{
    button.setAttribute('aria-current',button.classList.contains('active')?'page':'false');
    if(['summaryNav','projectsNav'].includes(button.id)&&!button.querySelector('kbd')){const hint=document.createElement('kbd');hint.textContent=({libraryNav:'⌘1',summaryNav:'⌘3',projectsNav:'⌘2'})[button.id];hint.setAttribute('aria-hidden','true');button.append(hint)}
  });
  const names=['Research & discovery','Engineering & experience','Specialized workflows','Optimize & verify','Production & polish','Your next project'];
  document.querySelectorAll('#promptResults>section').forEach(section=>{
    const prompt=state.prompts.find(p=>p.id===section.querySelector('[data-open]')?.dataset.open);
    const heading=section.querySelector('.phase-heading h2');
    if(prompt&&heading&&JSON.stringify(groups)===JSON.stringify(defaultGroups)){heading.title=heading.textContent;heading.textContent=names[prompt.phase]}
    const mark=section.querySelector('.phase-heading>span');if(mark&&prompt)mark.textContent=String(prompt.phase+1).padStart(2,'0');
  });
  document.querySelectorAll('.card-main').forEach(card=>{
    const prompt=state.prompts.find(p=>p.id===card.dataset.open);if(!prompt||prompt.kind==='improve'||platformOf(prompt)!=='macos')return;
    const linked=Object.entries(state.summaryLinks||{}).find(([,id])=>id===prompt.id);
    const index=linked?Number(linked[0]):summaryPatterns.findIndex(pattern=>pattern.test(prompt.title)||(/visual asset/i.test(prompt.title)&&summaryPatterns.indexOf(pattern)===5));
    if(summaryEntries[index]&&prompt.body.trim()){
      const heading=card.querySelector('h3');heading.title=prompt.title;heading.textContent=summaryEntries[index][0];
      card.querySelector('p').textContent=summaryEntries[index][1];
    }
  });
  if(currentView==='library'&&!appCategories.some(c=>c.platform===libraryPlatform)&&libraryMode==='build'&&document.documentElement.dataset.workspaceUnavailable!=='true'){
    const title=document.querySelector('h1');if(title)title.textContent=platformName()+' — Building from Scratch';
    const subtitle=document.querySelector('.subtitle');if(subtitle)subtitle.textContent=libraryPlatform==='chrome'?'Develop with Prompt 16, apply relevant specialists, run Prompt 18, then prepare and verify the release.':'Your collection, from first research to final release.';
    const empty=document.querySelector('#promptResults .empty');if(empty){const heading=empty.querySelector('h2'),message=empty.querySelector('p');if(query.trim()){heading.textContent='No matching prompts';message.textContent='Try a different word or phrase, or clear your search to see the collection.'}else if(filter==='empty'){heading.textContent='Your collection is ready';message.textContent='Every stage has a prompt. Choose Ready to use to find your next step.'}}
    const heroTitle=document.querySelector('.hero h2');if(heroTitle)heroTitle.textContent='A clear path from idea to product.';
  }
  refineProjectWorkspace();
  applyDesktopAssets();
  updateDesktopEditorHeading();
}
function updateDesktopEditorHeading(){
  const heading=document.getElementById('editorHeading');if(heading){const prompt=state.prompts.find(p=>p.id===editing);if(prompt){const i=summaryPatterns.findIndex(pattern=>pattern.test(prompt.title));heading.textContent=platformOf(prompt)==='macos'&&prompt.kind!=='improve'&&i>=0?summaryEntries[i][0]:prompt.title}}
}
const desktopObserver=new MutationObserver(records=>{
  const layoutChanged=records.some(({target})=>target===main||target.id==='promptResults'||target.id==='summaryList'||target.classList?.contains('project-detail'));
  const headingChanged=records.some(({target})=>target.id==='editorHeading');
  if(!layoutChanged&&!headingChanged)return;
  desktopObserver.disconnect();
  try{if(layoutChanged)desktopPresentation();else updateDesktopEditorHeading()}
  finally{desktopObserver.observe(document.body,{childList:true,subtree:true})}
});
desktopPresentation();desktopObserver.observe(document.body,{childList:true,subtree:true});
for(const id of ['editor','projectDialog','confirmDialog']){const dialog=document.getElementById(id);dialog.setAttribute('aria-labelledby',id==='editor'?'editorHeading':id==='confirmDialog'?'confirmTitle':'projectDialogTitle');}
document.querySelector('#projectDialog h2').id='projectDialogTitle';
document.addEventListener('keydown',event=>{if(event.metaKey&&event.key==='f'&&!document.querySelector('dialog[open]')){event.preventDefault();document.querySelector('#search,#summarySearch,#improvementSearch')?.focus()}});

// Renaming updates only the dialog heading, not the hidden workspace.
document.getElementById("promptTitle").addEventListener("input",updateDesktopEditorHeading);

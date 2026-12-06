'use strict';
// Semantic names match symbols.json. Only app-owned decorative nodes are changed.
// Event listeners, input values, accessible labels and saved content are preserved.
function desktopIcon(name, extraClass='') {
  const image=document.createElement('img');
  image.className=`sf-icon ${extraClass}`.trim();
  image.src=`symbols/${name}.png`;
  image.alt='';image.setAttribute('aria-hidden','true');
  image.width=18;image.height=18;
  return image;
}
function desktopActionIcon(button,name,{only=false,end=false}={}) {
  if(button.dataset.assetIcon===name)return;
  button.querySelectorAll('.sf-icon').forEach(image=>image.remove());
  if(only)button.replaceChildren();
  else {
    // Remove only the original decorative glyphs directly inside app controls.
    for(const node of button.childNodes){
      if(node.nodeType===Node.TEXT_NODE)node.textContent=node.textContent.replace(/[↗↥↧▢＋↑↓✕←]/g,'').replace(/^\s*\+\s*/,'').trim();
    }
  }
  const image=desktopIcon(name);
  if(end)button.append(image);else button.prepend(image);
  button.dataset.assetIcon=name;
}
function applyDesktopAssets(){
  const brand=document.querySelector('.brand');
  if(brand&&!brand.querySelector('.brand-asset')){
    const image=document.createElement('img');image.className='brand-asset';
    image.src='brand/lightbulb-logo.png';
    image.width=40;image.height=40;image.alt='';image.setAttribute('aria-hidden','true');
    brand.querySelector('.brand-icon')?.replaceWith(image);
    brand.setAttribute('aria-label','Appcycle home');
  }
  const actions=[
    ['#summaryNav','summary'],['#projectsNav','project'],
    ['#exportBtn,#backupTop','export'],['#restoreBtn,#restoreTop','restore'],
    ['#importBtn','add'],['#copySummary,#editorCopy,[data-copy],[data-summary]','copy'],
    ['#newProject,#firstProject,#projectForm button[type=submit]','add'],
    ['#replacePrompt','replace'],['#backProjects','back'],['#editIdea','edit'],
    ['[data-project],.summary-actions [data-open]','open']
  ];
  for(const [selector,name] of actions){
    document.querySelectorAll(selector).forEach(button=>{
      if(button.classList.contains('nav-item')&&!button.dataset.assetIcon)button.querySelector('span')?.remove();
      if(button.id==='editorCopy')button.querySelector('span:not(.sf-icon)')?.remove();
      desktopActionIcon(button,name,{end:name==='open'});
    });
  }
  document.querySelectorAll('.card-buttons [data-open]').forEach(button=>desktopActionIcon(button,'add'));
  document.querySelectorAll('.project-step .tiny-btn[data-open]').forEach(button=>desktopActionIcon(button,button.textContent.trim().startsWith('Add prompt')?'add':'edit'));
  document.querySelectorAll('.reorder-btn').forEach(button=>desktopActionIcon(button,button.dataset.dir==='-1'?'earlier':'later',{only:true}));
  document.querySelectorAll('.icon-btn').forEach(button=>desktopActionIcon(button,'close',{only:true}));
  for(const [id,name] of [['findPrevious','earlier'],['findNext','later']]){
    const button=document.getElementById(id);if(button)desktopActionIcon(button,name,{only:true});
  }
  document.querySelectorAll('.search>span').forEach(span=>{
    if(!span.querySelector('.sf-icon'))span.replaceChildren(desktopIcon('search'));
  });
  document.querySelectorAll('.badge').forEach(badge=>{
    const name=badge.classList.contains('ready')?'ready':'empty';
    if(badge.dataset.assetIcon===name)return;
    badge.querySelector('i')?.remove();badge.prepend(desktopIcon(name));badge.dataset.assetIcon=name;
  });
  const emptyProject=document.querySelector('#firstProject')?.closest('.empty');
  if(emptyProject&&!emptyProject.querySelector('.empty-asset')){
    const placeholder=emptyProject.querySelector('div');
    if(placeholder){const image=desktopIcon('new-project','empty-asset');image.width=48;image.height=48;placeholder.replaceWith(image)}
  }
}

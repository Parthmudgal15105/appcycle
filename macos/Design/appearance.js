'use strict';
// Runs in the head, before styles render, to avoid a light flash at launch.
(() => {
  const choices=['system','light','dark'];
  const system=matchMedia('(prefers-color-scheme: dark)');
  let preference='system';
  if(window.appcycleDesktop){preference=window.appcycleAppearancePreference||'system'}
  else {try{preference=localStorage.getItem('appcycle-appearance')||'system'}catch{}}
  if(!choices.includes(preference))preference='system';
  function apply(){
    document.documentElement.dataset.theme=preference==='system'?(system.matches?'dark':'light'):preference;
    const picker=document.getElementById('appearance');if(picker)picker.value=preference;
  }
  apply();system.addEventListener('change',apply);
  window.addEventListener('appcycle-appearance-changed',event=>{if(choices.includes(event.detail)){preference=event.detail;window.appcycleAppearancePreference=preference;apply()}});
  document.addEventListener('DOMContentLoaded',()=>{
    const host=document.querySelector('.sidebar-bottom');if(!host)return;
    const label=document.createElement('label');label.className='appearance-control';label.htmlFor='appearance';label.textContent='Appearance';
    const picker=document.createElement('select');picker.id='appearance';picker.setAttribute('aria-label','Appearance');
    for(const value of choices){const option=document.createElement('option');option.value=value;option.textContent=value[0].toUpperCase()+value.slice(1);picker.append(option)}
    picker.value=preference;label.append(picker);host.prepend(label);
    picker.addEventListener('change',async()=>{
      const previous=preference;preference=picker.value;apply();picker.disabled=true;
      try{
        if(window.appcycleDesktop)await window.appcycleDesktop.request('appearance',preference);
        else localStorage.setItem('appcycle-appearance',preference);
      }catch{
        preference=previous;apply();if(typeof toast==='function')toast('Could not save appearance. Please try again.');
      }finally{picker.disabled=false}
    });
  });
})();

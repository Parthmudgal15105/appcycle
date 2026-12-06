'use strict';
// Only UI capabilities cross this bridge; no prompt contents are sent for menu validation.
(() => {
  if (!window.appcycleDesktop) return;
  let lastState='';
  let quitting=null;
  function restoreQuitInput(attempt){
    if(quitting!==attempt)return;
    document.body.inert=attempt.previousInert;
    quitting=null;
  }
  function reportState(){
    const dialogs=[...document.querySelectorAll('dialog[open]')];
    const state={ready:main.children.length>0,modal:dialogs.length>0||document.body.inert,editor:document.getElementById('editor').open,search:!!document.querySelector('#search,#summarySearch,#improvementSearch'),matches:!document.getElementById('findNext').disabled};
    const encoded=JSON.stringify(state);if(encoded===lastState)return;lastState=encoded;
    window.appcycleDesktop.request('uiState',state).catch(()=>{});
  }
  function accessibility(){
    const options=window.appcycleAccessibility||{};
    document.documentElement.dataset.reduceTransparency=String(!!options.reduceTransparency);
    document.documentElement.dataset.increaseContrast=String(!!options.increaseContrast);
  }
  window.appcycleNative={
    async prepareToQuit(attempt){
      clearTimeout(saveTimer);
      if(quitting)return;
      const current={id:attempt,previousInert:document.body.inert,cancelled:false};
      quitting=current;
      document.body.inert=true;
      let saved=false;
      try{
        // Async imports may still finish after inputs are disabled. Flush again
        // whenever the state changes while a snapshot is being written.
        let snapshot;
        do{
          snapshot=JSON.stringify(state);
          saved=await save();
        }while(saved&&!current.cancelled&&snapshot!==JSON.stringify(state));
      }catch{saved=false}
      try{
        if(!current.cancelled)await window.appcycleDesktop.request('finishQuit',{attempt,saved});
      }finally{restoreQuitInput(current)}
    },
    cancelQuit(attempt){
      if(quitting?.id!==attempt)return;
      quitting.cancelled=true;
      restoreQuitInput(quitting);
    },
    closeDialog(){
      const dialog=[...document.querySelectorAll('dialog[open]')].at(-1);if(!dialog)return;
      if(dialog.dispatchEvent(new Event('cancel',{cancelable:true})))dialog.close();
    }
  };
  const observer=new MutationObserver(reportState);
  observer.observe(main,{childList:true});
  document.querySelectorAll('dialog').forEach(dialog=>observer.observe(dialog,{attributes:true,attributeFilter:['open']}));
  observer.observe(document.getElementById('findNext'),{attributes:true,attributeFilter:['disabled']});
  addEventListener('appcycle-workspace-lock-changed',reportState);
  addEventListener('appcycle-accessibility-changed',accessibility);accessibility();reportState();
})();

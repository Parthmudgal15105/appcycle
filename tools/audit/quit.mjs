import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import vm from 'node:vm';

const root=resolve(import.meta.dirname,'../..');
const temporary=mkdtempSync(join(tmpdir(),'appcycle-quit-'));
try{
  execFileSync('python3',[join(root,'macos/prepare-assets.py'),temporary]);
  const application=readFileSync(join(temporary,'app.js'),'utf8');
  const saveFunctions=application.split('\n').filter(line=>line.startsWith('function persist(')||line.startsWith('async function save(')).join('\n');
  assert.match(saveFunctions,/appcycleDesktop.request\('save',snapshot\)/);
  const native=readFileSync(join(root,'macos/Design/native.js'),'utf8');
  function fixture(previousInert=false){
    const writes=[],finishes=[],pending=[];
    const element={open:false,disabled:true,children:[{}],dataset:{}};
    const body={inert:previousInert};
    const context={
      window:{appcycleWorkspaceLoaded:true,appcycleDesktop:{request(method,data){
        if(method==='save'){
          writes.push(data);
          return new Promise((resolve,reject)=>pending.push({resolve,reject}));
        }
        if(method==='finishQuit')finishes.push(data);
        return Promise.resolve(true);
      }}},
      document:{body,querySelectorAll:()=>[],querySelector:()=>null,getElementById:()=>element,documentElement:element},
      main:element,MutationObserver:class{observe(){}},addEventListener(){},clearTimeout(){},
      saveTimer:null,structuredClone,storageStatus(){},toast(){},$(){return element},editorRevision:0,editing:null,
      state:{body:'initial text'},writeQueue:Promise.resolve(),saveRevision:0,lastSaveError:false
    };
    vm.createContext(context);
    vm.runInContext(saveFunctions,context);
    vm.runInContext(native,context);
    return {context,body,writes,finishes,pending};
  }
  async function until(condition){
    for(let i=0;i<100&&!condition();i++)await Promise.resolve();
    assert.ok(condition(),'expected save request did not arrive');
  }
  const f=fixture();
  const quitting=f.context.window.appcycleNative.prepareToQuit('changed-state');
  assert.equal(f.body.inert,true);
  await until(()=>f.pending.length===1);
  f.context.state.body='asynchronous import completed during quit';
  f.pending.shift().resolve(true);
  await until(()=>f.writes.length===2);
  assert.equal(f.writes[0].body,'initial text');
  assert.equal(f.writes[1].body,f.context.state.body);
  assert.equal(f.finishes.length,0,'must not authorize quit before latest save');
  f.pending.shift().resolve(true);
  await quitting;
  assert.equal(f.finishes.length,1);
  assert.equal(f.finishes[0].saved,true);
  assert.equal(f.body.inert,false);

  for(const previousInert of [false,true]){
    const failed=fixture(previousInert);
    const attempt=failed.context.window.appcycleNative.prepareToQuit('failed-save');
    await until(()=>failed.pending.length===1);
    failed.pending.shift().reject(new Error('disk full'));
    await attempt;
    assert.equal(failed.finishes[0].saved,false);
    assert.equal(failed.body.inert,previousInert);
  }
  const alreadyInert=fixture(true);
  const attempt=alreadyInert.context.window.appcycleNative.prepareToQuit('already-inert');
  await until(()=>alreadyInert.pending.length===1);
  alreadyInert.pending.shift().resolve(true);
  await attempt;
  assert.equal(alreadyInert.body.inert,true);
  const cancelled=fixture();
  const hung=cancelled.context.window.appcycleNative.prepareToQuit('timed-out');
  await until(()=>cancelled.pending.length===1);
  cancelled.context.window.appcycleNative.cancelQuit('unrelated-attempt');
  assert.equal(cancelled.body.inert,true);
  cancelled.context.window.appcycleNative.cancelQuit('timed-out');
  assert.equal(cancelled.body.inert,false,'native timeout must unblock inputs immediately');
  cancelled.pending.shift().resolve(true);
  await hung;
  assert.equal(cancelled.finishes.length,0,'late completion must not authorize a cancelled quit');
  console.log('PASS: Quit flushes intervening state, rejects failed saves, restores input, and ignores late saves after timeout.');
}finally{rmSync(temporary,{recursive:true,force:true})}

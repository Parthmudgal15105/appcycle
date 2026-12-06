import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=fs.readFileSync(new URL('../../macos/Web/app.js',import.meta.url),'utf8');
const code=source.slice(source.indexOf('function words('),source.indexOf('function activate('));
const ctx=vm.createContext({});vm.runInContext(code,ctx);
const tests=['','  ','one',' one\ttwo\nthree ','# Header\n\nA useful paragraph with enough words to form a description of this particular project.','你好 世界\u00a0مرحبا بالعالم','line\r\nline2',('Research build verify ship.\n').repeat(2500)];
for(const body of tests){ctx.p={body,title:'Example',description:'Fallback'};assert.equal(vm.runInContext('promptWords(p)',ctx),vm.runInContext('words(p.body)',ctx));assert.equal(vm.runInContext('promptSummary(p)',ctx),vm.runInContext('computePromptSummary(p)',ctx));for(const term of ['','research','example','fallback','世界','zzz']){ctx.term=term;assert.equal(vm.runInContext('promptMatches(p,term)',ctx),`${ctx.p.title} ${body} ${ctx.p.description}`.toLowerCase().includes(term))}}
ctx.p={body:'old body',title:'Old',description:'Before'};vm.runInContext('promptWords(p);promptMatches(p,"old");promptSummary(p)',ctx);
for(const [key,value] of [['body','new body with four words'],['title','New title'],['description','After']]){ctx.p[key]=value;assert.equal(vm.runInContext('promptWords(p)',ctx),vm.runInContext('words(p.body)',ctx));assert.equal(vm.runInContext('promptSummary(p)',ctx),vm.runInContext('computePromptSummary(p)',ctx));ctx.term=value.toLowerCase();assert.equal(vm.runInContext('promptMatches(p,term)',ctx),true)}
ctx.p={body:'restored',title:'Restored',description:''};assert.equal(vm.runInContext('promptWords(p)',ctx),1);assert.equal(vm.runInContext('promptMatches(p,"restored")',ctx),true);
console.log('Passed derived-text parity, Unicode/whitespace, 10k-word input, edits, rename, description change and restored-object invalidation.');

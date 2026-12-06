import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import vm from 'node:vm';

// Exercise the production renderers without opening or modifying a real workspace.
const elements = new Map();
function element() {
  return {
    value: '', textContent: '', innerHTML: '', open: false,
    classList: { add() {}, remove() {}, toggle() {} },
    setAttribute() {}, addEventListener() {}, focus() {}, before() {},
    querySelectorAll() { return []; }, querySelector() { return element(); },
  };
}
const context = vm.createContext({
  document: {
    querySelector(selector) {
      if (!elements.has(selector)) elements.set(selector, element());
      return elements.get(selector);
    },
    querySelectorAll() { return []; }, addEventListener() {}, createElement() { return element(); },
  },
  window: { addEventListener() {} }, navigator: {},
  crypto: webcrypto, structuredClone, setTimeout, clearTimeout,
});
const source = readFileSync(new URL('../../macos/Web/app.js', import.meta.url), 'utf8');
vm.runInContext(readFileSync(new URL('../../macos/Web/governance.js', import.meta.url), 'utf8'), context);
assert.equal(source.split('});init();').length, 2, 'Test must disable only the real startup call');
vm.runInContext(source.replace('});init();', '});'), context);
const run = code => vm.runInContext(code, context);
assert.equal(run('validBackup(state)'), true);

// Old backups allow arbitrary string IDs; rendering must escape them as data.
const payload = 'id"><img src=x onerror="globalThis.compromised=true">';
context.payload = payload;
run(`state.prompts[0].id=payload; state.prompts[0].body='Ready prompt';
  state.projects=[{id:payload,name:'Fixture',idea:'Test',platform:'macos',workflow:'build',completed:[]}];`);
assert.equal(run('validBackup(state)'), true, 'Do not break legacy string IDs');
const escaped = run('esc(payload)');
for (const [renderer, selector, attribute] of [
  ['renderResults()', '#promptResults', 'data-open'],
  ['renderProjects()', '#main', 'data-project'],
  ['activeProject=payload; renderProject()', '#main', 'data-complete'],
]) {
  run(renderer);
  const html = elements.get(selector).innerHTML;
  assert.ok(html.includes(`${attribute}="${escaped}"`), `${attribute} should contain escaped ID`);
  assert.ok(!html.includes('<img'), `${renderer} must not create injected elements`);
  assert.ok(!html.includes(`="${payload}"`), `${renderer} must not interpolate raw IDs`);
}

for (const malformed of ['bad', 1, true, null, [], { 0: 3 }, { 0: {} }]) {
  context.malformed = malformed;
  assert.equal(run('validBackup({...state, summaryLinks:malformed})'), false,
    `Reject malformed summaryLinks: ${JSON.stringify(malformed)}`);
}
assert.equal(run('validBackup({...state, summaryLinks:{0:payload}})'), true);
assert.equal(run('validBackup({...state, summaryLinks:{0:"deleted-prompt"}})'), true,
  'Dangling links in historical backups remain compatible');
assert.equal(run('validBackup({...state, summaryLinks:undefined})'), true);
console.log('PASS: backup IDs stay inert in library/project renderers; optional summary links are validated.');

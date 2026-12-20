const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const dom = new JSDOM('<!doctype html><div id="root"></div>', { url:'https://workspace.test/' });
global.window = dom.window;
global.document = dom.window.document;
global.IS_REACT_ACT_ENVIRONMENT = true;
const { createElement: h, act } = require('react');
const { createRoot } = require('react-dom/client');
const { SampleRunButton } = require('../dist/cjs');
after(() => dom.window.close());

test('sample console keeps complete compiler output, resets on retry and renders stderr safely', async t => {
  const root = createRoot(document.getElementById('root'));
  t.after(() => act(() => root.unmount()));
  const diagnostic = "Main.c:3:18: error: expected ';' before 'return'\n    3 |     puts(\"hello\")\n      |                  ^\n" + 'note\n'.repeat(5000);
  const trace = 'Traceback:\n  <img src=x onerror=alert()>\nValueError: expected integer';
  let compile = true;
  const runner = {
    start: async () => ({ token: 'a', examples: [{ input:'', output:'hello' }, { input:'2',output:'2' }] }),
    read: async () => compile
      ? { status:'compile_error', cases:[], done:true, error:diagnostic }
      : { status:'runtime_error', cases: [
          { index:1, status:'accepted', output:'hello', runtime_ms:0, memory_kb:4200 },
          { index:2, status:'runtime_error', output:'', runtime_ms:1, memory_kb:3200, error:trace }
        ], done:true, error:'' }
  };
  const find = s => document.querySelector(s);
  const click = async selector => act(async () => { find(selector).click(); });
  await act(async () => root.render(h(SampleRunButton, {source:'int main', language:'C11', runner,
    Dialog: ({children,footer})=> h('section',null,children,footer)})));
  await click('.zoj-sample-launch');
  assert.equal(find('[role=log] pre').textContent, diagnostic);
  await click('[aria-expanded=false]');
  assert.equal(find('[role=log]').dataset.expanded, 'true');
  compile = false;
  await click('.zoj-sample-retry');
  assert.equal(find('[role=log] pre').textContent, trace);
  assert.equal(find('[role=log] img'), null);
  assert.equal(find('[role=log]').dataset.expanded, 'false');
  assert.doesNotMatch(find('[role=log]').textContent, /Main.c/);
  await click('.zoj-sample-list button');
  assert.match(find('.zoj-sample-detail').textContent, /입력 없음/);
  assert.match(find('.zoj-sample-detail').textContent, /0 ms/);
});

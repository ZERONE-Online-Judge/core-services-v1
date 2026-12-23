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

test('sample console keeps compiler output, resets on launch and renders stderr safely', async t => {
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
  assert.doesNotMatch(find('section').textContent, /확대|공개 예제와 출력을 비교합니다/);
  assert.equal(find('.zoj-sample-back').textContent, '돌아가기');
  assert.equal(find('.zoj-sample-retry'), null);
  assert.equal(find('.zoj-sample-toggle').getAttribute('aria-expanded'), 'true');
  await click('.zoj-sample-toggle');
  assert.equal(find('.zoj-sample-terminal').hidden, true);
  await click('.zoj-sample-back');
  compile = false;
  await click('.zoj-sample-launch');
  assert.equal(find('.zoj-sample-terminal').hidden, false);
  assert.equal(find('[role=log] pre').textContent, trace);
  assert.equal(find('[role=log] img'), null);
  assert.equal(find('.zoj-sample-submit'), null);
  assert.doesNotMatch(find('[role=log]').textContent, /Main.c/);
  await click('.zoj-sample-list button');
  assert.match(find('.zoj-sample-detail').textContent, /입력 없음/);
  assert.match(find('.zoj-sample-detail').textContent, /0 ms/);
});

test('input keeps the final newline for copying but only real extra rows move below the label', async t => {
  const root = createRoot(document.getElementById('root'));
  t.after(() => act(() => root.unmount()));
  const inputs = [
    ['8\n', false], ['8\r\n', false], ['8', false], [' 8 \n', false], ['', false],
    ['8\n\n', true], ['8\n9\n', true], ['8\n  ', true], ['8'.repeat(43), true],
  ];
  const examples = inputs.map(([input]) => ({ input, output: '512' }));
  const cases = examples.map((_, i) => ({index:i+1, status:'accepted', output:'512'}));
  const runner = {
    start: async () => ({token:'t', examples}),
    read: async () => ({status:'accepted', done:true, cases}),
  };
  const Dialog = ({children}) => h('section', null, children);
  await act(async () => root.render(h(SampleRunButton, {
    source:'print(512)', language:'Python', runner, Dialog, disabled:false,
  })));
  await act(async () => document.querySelector('.zoj-sample-launch').click());
  const buttons = document.querySelectorAll('.zoj-sample-list button');
  for (const [i, [input, multiline]] of inputs.entries()) {
    await act(async () => buttons[i].click());
    const panel = document.querySelector('.zoj-sample-input');
    assert.equal(panel.dataset.multiline, String(multiline));
    assert.equal(panel.querySelector('pre').textContent, input || '입력 없음');
    assert.equal(Boolean(panel.querySelector('.zoj-sample-text br')), input.endsWith('\n'));
  }
});

test('only a complete pass for the current draft can request the usual submission', async t => {
  const root = createRoot(document.getElementById('root'));
  t.after(() => act(() => root.unmount()));
  const find = s => document.querySelector(s);
  const click = async selector => act(async () => { find(selector).click(); });
  const raw = '\n  hi\t  \n\n';
  const examples = [{input:'', output:'hi'}, {input:'2\n', output:'  '}];
  const cases = [{index:1,status:'accepted',output:raw},{index:2,status:'accepted',output:'  '}];
  let response = {status:'accepted', done:true, cases};
  let submissions = 0;
  const runner = { start: async () => ({token:'t',examples}), read:async () => response, error: ()=>'server' };
  const Dialog=({children,footer})=> h('section',null,children,footer);
  const render = async overrides => act(async () => root.render(h(SampleRunButton,{
    source:'print(2)', language:'Python', runner, Dialog, disabled:false,
    onSubmit:()=>submissions++, ...overrides,
  })));
  await render();
  await click('.zoj-sample-launch');
  assert.equal(find('.zoj-sample-submit').textContent, '제출하기');
  assert.equal(find('.zoj-sample-compare section:last-child pre').textContent, '  ');
  await click('.zoj-sample-list button');
  const output = find('.zoj-sample-compare section:last-child pre');
  assert.equal(output.textContent, raw);
  assert.ok(output.querySelector('.zoj-sample-text br'));
  await click('.zoj-sample-spaces');
  const symbols = [...output.querySelectorAll('.zoj-sample-mark')].map(e=>e.dataset.visual);
  assert.deepEqual(symbols, ['↵\n··', '→\t··↵\n↵\n']);
  assert.equal(output.querySelector('.zoj-sample-guide :not(.zoj-sample-mark)').dataset.visual, 'hi');
  assert.equal(output.textContent, raw);
  await click('.zoj-sample-spaces');
  assert.equal(output.querySelector('.zoj-sample-guide'), null);
  for (const changes of [{source:'print(3)'}, {language:'Java'}, {disabled:true}]) {
    await render(changes);
    assert.equal(find('.zoj-sample-submit'), null);
  }
  await click('.zoj-sample-back');
  await render();
  for (const change of [
    {status:'system_error'}, {status:'wrong_answer'}, {cases:cases.slice(0,1)},
    {cases:[cases[0],cases[0]]}, {cases:[cases[0],{...cases[1],status:'wrong_answer'}]},
  ]) {
    response = {status:'accepted', done:true, cases, ...change};
    await click('.zoj-sample-launch');
    assert.equal(find('.zoj-sample-submit'), null);
    await click('.zoj-sample-back');
  }
  examples.splice(0); response={status:'accepted',done:true,cases:[]};
  await click('.zoj-sample-launch');
  assert.equal(find('.zoj-sample-submit'), null);
  examples.push({input:'',output:'hi'});
  let finish;
  response = new Promise(resolve=>{ finish=resolve; });
  await click('.zoj-sample-back');
  await click('.zoj-sample-launch');
  assert.ok(find('.zoj-sample-back'));
  assert.equal(find('.zoj-sample-submit'), null);
  await act(async()=>finish({status:'accepted',done:true,cases:cases.slice(0,1)}));
  assert.equal(submissions,0);
  await click('.zoj-sample-submit');
  assert.equal(submissions,1);
  assert.equal(find('.zoj-sample-dialog'),null);
  assert.equal(find('.zoj-sample'),null);
});

test('output comparison selects the first mismatch without changing whitespace or verdicts', async t => {
  const root = createRoot(document.getElementById('root'));
  t.after(() => act(() => root.unmount()));
  const find = s => document.querySelector(s);
  const click = async selector => act(async () => { find(selector).click(); });
  const input = '9\n47 FF\n50 FF\n3 -FF\n0 -FF\n-A0 -EFE\n';
  const long = '1234567890ABCDEF'.repeat(2);
  const expected = '146\n14F\n-FC\n' + long + '\n';
  const output = '146\n14B\n-FC\n' + long + '\n';
  const examples = [{input:'',output:'1'}, {input,output:expected}];
  const cases = [{index:1,status:'accepted',output:'1.0\n'}, {index:2,status:'wrong_answer',output}];
  const runner = { start: async () => ({token:'t',examples}), read:async () => ({status:'wrong_answer',done:true,cases}) };
  const Dialog = ({children,footer})=> h('section',null,children,footer);
  await act(async()=>root.render(h(SampleRunButton,{source:'x',language:'Python',runner,Dialog})));
  await click('.zoj-sample-launch');
  assert.equal(find('.zoj-sample-terminal').hidden,false);
  assert.equal(find('.zoj-sample-input pre').textContent,input);
  assert.equal(find('.zoj-sample-compare').dataset.long,'true');
  assert.equal(find('.zoj-sample-list [aria-pressed=true]').textContent,'예제 2');
  assert.deepEqual([...document.querySelectorAll('.zoj-sample-compare mark')].map(m=>m.textContent),['F','B']);
  await click('.zoj-sample-spaces');
  assert.deepEqual([...document.querySelectorAll('.zoj-sample-compare pre')].map(e=>e.textContent),[expected,output]);
  await click('.zoj-sample-toggle');
  await click('.zoj-sample-list button');
  assert.equal(find('.zoj-sample-terminal').hidden,true);
  assert.equal(find('.zoj-sample-diff'),null);
  assert.equal(find('.zoj-sample-submit'),null);
});

test('a new diagnostic reopens the console while an ordinary update respects collapse', async t => {
  const root=createRoot(document.getElementById('root'));
  t.after(()=>act(()=>root.unmount()));
  const find=s=>document.querySelector(s);
  const click=async s=>act(async()=>{find(s).click()});
  const Dialog=({children,footer})=>h('section',null,children,footer);
  let finish;
  const response=new Promise(resolve=>{finish=resolve});
  const runner={start:async()=>({token:'t',examples:[{input:'10',output:'1'}]}), read:async()=>response};
  await act(async()=>root.render(h(SampleRunButton,{source:'x',language:'Python',runner,Dialog})));
  await click('.zoj-sample-launch');
  await click('.zoj-sample-toggle');
  assert.equal(find('.zoj-sample-terminal').hidden,true);
  await act(async()=>finish({done:true,status:'runtime_error',cases:[{index:1,status:'runtime_error',output:'',error:'ValueError'}]}));
  assert.equal(find('.zoj-sample-terminal').hidden,false);
  assert.equal(find('.zoj-sample-diagnostic').textContent,'ValueError');
});

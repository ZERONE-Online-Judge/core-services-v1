const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { createElement: h, act } = require('react');
const { createRoot } = require('react-dom/client');
const { RuntimeErrorButton } = require('../dist/cjs');

test('runtime reason is hidden until requested and only known codes are displayed', async () => {
  const dom = new JSDOM('<div id="root"></div>');
  global.window = dom.window;
  global.document = dom.window.document;
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.getElementById('root');
  const root = createRoot(host);
  const Dialog = ({ title, eyebrow, onClose, children }) =>
    h('section', {}, eyebrow, title, children, h('button', {onClick: onClose}, '닫기'));
  for (const reason of ['IndexError', 'SIGSEGV', 'private output', null, 'constructor']) {
    await act(() => root.render(h(RuntimeErrorButton, { reason, Dialog })));
    assert.equal(host.textContent, '런타임 에러');
    assert.equal(host.querySelector('button').getAttribute('aria-haspopup'), 'dialog');
    await act(() => host.querySelector('button').click());
    if (reason === 'IndexError' || reason === 'SIGSEGV') {
      assert.ok(host.textContent.includes(reason));
      assert.match(host.textContent, /인덱스|메모리 접근/);
    } else {
      assert.match(host.textContent, /정확한 원인을 확인할 수 없습니다/);
      assert.doesNotMatch(host.textContent, /private output|constructor/);
    }
    await act(() => host.querySelector('section button').click());
    assert.equal(host.textContent, '런타임 에러');
  }
  await act(() => root.unmount());
  dom.window.close();
});

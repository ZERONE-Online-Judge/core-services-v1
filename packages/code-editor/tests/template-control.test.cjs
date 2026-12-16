const { test } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { createRoot } = require('react-dom/client');
const { JSDOM } = require('jsdom');
const { SubmissionTemplateControl, submissionTemplate, useEditorOverflowWidgets } = require('../dist/cjs/index.js');

function Dialog({ title, children, footer, onClose }) {
  return React.createElement('section', { role: 'dialog', 'aria-label': title },
    React.createElement('button', { onClick: onClose }, '닫기'), children, footer);
}
function Button({ tone, ...props }) { return React.createElement('button', props); }

test('templates confirm in a modal, preserve drafts and obey live contest policy', async () => {
  const dom = new JSDOM('<div id="app"></div>', { url: 'http://localhost/' });
  Object.assign(global, { window: dom.window, document: dom.window.document, localStorage: dom.window.localStorage, IS_REACT_ACT_ENVIRONMENT: true });
  let preference, value = 'my draft', profileId = 'cpp17', contextKey = 'problem-one', allowedKinds;
  const root = createRoot(document.getElementById('app'));
  const render = () => root.render(React.createElement(SubmissionTemplateControl, {
    profileId, preference, contextKey, allowedKinds, identityKey: 'account-one', value, SelectComponent: 'select',
    ModalComponent: Dialog, ButtonComponent: Button, onChange(next) { value = next; render(); },
  }));
  const click = async label => React.act(async () => [...document.querySelectorAll('button')].find(x => x.textContent === label).click());
  try {
    await React.act(async () => render());
    const select = document.querySelector('select');
    await React.act(async () => { select.value = 'fast'; select.dispatchEvent(new window.Event('change', { bubbles: true })); });
    assert.equal(value, 'my draft');
    await click('적용'); assert.ok(document.querySelector('[role="dialog"]')); assert.equal(document.querySelector('[role="alert"]'), null);
    await click('유지'); assert.equal(value, 'my draft'); assert.equal(document.querySelector('[role="dialog"]'), null);
    await click('적용'); await click('교체'); assert.equal(value, submissionTemplate('cpp17', 'fast'));
    assert.equal([...document.querySelectorAll('button')].some(x => x.textContent === '적용 취소'), false);
    value = 'typed source'; await React.act(async () => render()); await click('적용');
    value = 'new typed source'; await React.act(async () => render()); assert.equal(document.querySelector('[role="dialog"]'), null);
    await click('적용'); contextKey = 'problem-two'; await React.act(async () => render()); assert.equal(document.querySelector('[role="dialog"]'), null);
    await click('적용'); allowedKinds = ['basic']; await React.act(async () => render());
    assert.equal(document.querySelector('[role="dialog"]'), null); assert.equal(document.querySelector('select').value, 'basic');
    assert.deepEqual([...document.querySelectorAll('option')].map(x => x.value), ['basic']);
    value = ''; await React.act(async () => render()); await click('적용'); assert.equal(value, submissionTemplate('cpp17', 'basic'));
    allowedKinds = ['fast']; await React.act(async () => render());
    assert.equal(document.querySelector('select').value, 'fast');
    allowedKinds = []; await React.act(async () => render()); assert.equal(document.querySelector('select'), null);
    assert.equal(document.querySelector('button'), null); assert.equal(value, submissionTemplate('cpp17', 'basic'));
    allowedKinds = ['basic','fast']; await React.act(async () => render()); assert.equal(document.querySelector('select').value, 'fast');
    const persisted = JSON.stringify(localStorage);
    let chosen;
    preference = { kind: 'basic', onChange: value => { chosen = value; } };
    await React.act(async () => render());
    const currentSelect = document.querySelector("select");
    assert.equal(currentSelect.value, 'basic');
    await React.act(async () => { currentSelect.value = 'fast'; currentSelect.dispatchEvent(new window.Event('change', { bubbles: true })); });
    assert.equal(chosen, 'fast');
    assert.equal(JSON.stringify(localStorage), persisted);
  } finally {
    await React.act(async () => root.unmount()); dom.window.close();
    for (const key of ['window', 'document', 'localStorage', 'IS_REACT_ACT_ENVIRONMENT']) delete global[key];
  }
});

test('editor overlays escape a clipped pane and are removed on unmount', async () => {
  const dom = new JSDOM('<div id="app" style="overflow:hidden"></div>');
  Object.assign(global, { window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true });
  const root = createRoot(document.getElementById('app'));
  let node;
  function Editor() { node = useEditorOverflowWidgets(); return null; }
  try {
    await React.act(async () => root.render(React.createElement(Editor)));
    assert.equal(node.parentNode, document.body); assert.equal(node.style.overflow, 'visible');
    assert.equal(document.querySelectorAll('[data-zoj-editor-overlays]').length, 1);
    await React.act(async () => root.unmount());
    assert.equal(document.querySelectorAll('[data-zoj-editor-overlays]').length, 0);
  } finally { dom.window.close(); for (const key of ['window', 'document', 'IS_REACT_ACT_ENVIRONMENT']) delete global[key]; }
});

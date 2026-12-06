const { test, beforeEach, afterEach, after } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://workspace.test/' });
global.window = dom.window;
global.document = dom.window.document;
global.IS_REACT_ACT_ENVIRONMENT = true;
const React = require('react');
const { act } = React;
const { createRoot } = require('react-dom/client');
const {
  StatementFontScope,
  WorkspaceFontSizeControl,
  useWorkspaceFontSize,
  WORKSPACE_EDITOR_FONT_SIZE_KEY,
  WORKSPACE_STATEMENT_FONT_SIZE_KEY,
} = require('../dist/cjs');
const h = React.createElement;
let root, originalGet, originalSet;

function ConnectedEditor() {
  const { fontSize } = useWorkspaceFontSize('editor');
  return h('textarea', { 'aria-label': 'source', defaultValue: 'unsaved source', style: { fontSize: `${fontSize}px` } });
}
function view(key = 'one') {
  return h('section', { key },
    h(WorkspaceFontSizeControl, { target: 'statement' }),
    h(WorkspaceFontSizeControl, { target: 'editor' }),
    h(StatementFontScope, null,
      h('article', { className: 'practice-detail-document' },
        h('div', { className: 'zoj-statement' }, '문제 지문'))),
    h(ConnectedEditor));
}
function select(target) { return document.querySelector(`[aria-label="${target === 'statement' ? '지문' : '코드'} 글자 크기"] select`) || document.querySelector(`select[aria-label="${target === 'statement' ? '지문' : '코드'} 글자 크기"]`); }
async function choose(target, value) {
  await act(() => {
    const element = select(target);
    element.value = value === null ? '' : String(value);
    element.dispatchEvent(new window.Event('change', { bubbles: true }));
  });
}
function scope() { return document.querySelector('.zoj-statement-typography'); }

beforeEach(async () => {
  window.localStorage.clear();
  document.body.innerHTML = '<div id="root"></div>';
  originalGet = window.Storage.prototype.getItem;
  originalSet = window.Storage.prototype.setItem;
  root = createRoot(document.getElementById('root'));
});
afterEach(async () => {
  window.Storage.prototype.getItem = originalGet;
  window.Storage.prototype.setItem = originalSet;
  await act(() => {
    window.localStorage.clear();
    window.dispatchEvent(new window.StorageEvent('storage', { key: null }));
  });
  await act(() => root.unmount());
});
after(() => dom.window.close());

test('statement and editor controls change independently without replacing an unsaved editor', async () => {
  await act(() => root.render(view()));
  assert.equal(select('statement').value, '');
  assert.equal(select('editor').value, '14');
  assert.equal(scope().hasAttribute('data-custom-font'), false);
  const source = document.querySelector('textarea');
  source.value = 'keep my edited source';
  await choose('statement', 22);
  assert.equal(scope().style.getPropertyValue('--zoj-statement-font-size'), '22px');
  assert.equal(select('editor').value, '14');
  assert.equal(source.style.fontSize, '14px');
  await choose('editor', 19);
  assert.equal(scope().style.getPropertyValue('--zoj-statement-font-size'), '22px');
  assert.equal(document.querySelector('textarea'), source);
  assert.equal(source.value, 'keep my edited source');
  assert.equal(source.style.fontSize, '19px');
  assert.equal(JSON.parse(window.localStorage.getItem(WORKSPACE_STATEMENT_FONT_SIZE_KEY)), 22);
  assert.equal(JSON.parse(window.localStorage.getItem(WORKSPACE_EDITOR_FONT_SIZE_KEY)), 19);
});

test('each preference restores for another problem and resets without changing the other target', async () => {
  await act(() => root.render(view()));
  await choose('statement', 24);
  await choose('editor', 18);
  await act(() => root.render(view('different-problem')));
  assert.equal(select('statement').value, '24');
  assert.equal(select('editor').value, '18');
  await act(() => document.querySelector('[aria-label="지문 글자 크기 기본값으로"]').click());
  assert.equal(select('statement').value, '');
  assert.equal(scope().hasAttribute('data-custom-font'), false);
  assert.equal(select('editor').value, '18');
  await act(() => document.querySelector('[aria-label="코드 글자 크기 기본값으로"]').click());
  assert.equal(select('editor').value, '14');
});

test('blocked writes still update connected consumers and survive problem navigation', async () => {
  await act(() => root.render(view()));
  window.Storage.prototype.setItem = () => { throw new Error('storage quota'); };
  await choose('statement', 21);
  await choose('editor', 20);
  assert.equal(select('statement').value, '21');
  assert.equal(document.querySelector('textarea').style.fontSize, '20px');
  await act(() => root.render(view('next-problem')));
  assert.equal(select('statement').value, '21');
  assert.equal(select('editor').value, '20');
  window.Storage.prototype.getItem = () => { throw new Error('blocked'); };
  await choose('editor', 22);
  assert.equal(select('editor').value, '22');
  assert.equal(select('statement').value, '21');
});

test('external tab changes and clearing storage update the appropriate font immediately', async () => {
  await act(() => root.render(view()));
  await choose('editor', 17);
  await act(() => {
    window.localStorage.setItem(WORKSPACE_STATEMENT_FONT_SIZE_KEY, '25');
    window.dispatchEvent(new window.StorageEvent('storage', { key: WORKSPACE_STATEMENT_FONT_SIZE_KEY, newValue: '25' }));
  });
  assert.equal(select('statement').value, '25');
  assert.equal(select('editor').value, '17');
  await act(() => {
    window.localStorage.clear();
    window.dispatchEvent(new window.StorageEvent('storage', { key: null }));
  });
  assert.equal(select('statement').value, '');
  assert.equal(select('editor').value, '14');
});

test('malformed and out-of-range preferences cannot produce invalid text sizes', async () => {
  window.localStorage.setItem(WORKSPACE_STATEMENT_FONT_SIZE_KEY, '1000');
  window.localStorage.setItem(WORKSPACE_EDITOR_FONT_SIZE_KEY, '-5');
  await act(() => root.render(view()));
  assert.equal(select('statement').value, '28');
  assert.equal(select('editor').value, '10');
  await act(() => {
    window.localStorage.setItem(WORKSPACE_STATEMENT_FONT_SIZE_KEY, '"28"');
    window.localStorage.setItem(WORKSPACE_EDITOR_FONT_SIZE_KEY, '{"size":20}');
    window.dispatchEvent(new window.StorageEvent('storage', { key: null }));
  });
  assert.equal(select('statement').value, '');
  assert.equal(select('editor').value, '14');
  const labels = [...document.querySelectorAll('.zoj-workspace-font-control label')];
  assert.equal(new Set(labels.map((label) => label.htmlFor)).size, 2);
  assert.ok(labels.every((label) => document.getElementById(label.htmlFor)?.tagName === 'SELECT'));
});

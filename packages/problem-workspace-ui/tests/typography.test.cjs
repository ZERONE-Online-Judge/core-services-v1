const { test, beforeEach, afterEach, after } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://workspace.test/' });
global.window = dom.window;
global.document = dom.window.document;
global.MutationObserver = dom.window.MutationObserver;
global.IS_REACT_ACT_ENVIRONMENT = true;
const React = require('react');
const { act } = React;
const { createRoot } = require('react-dom/client');
const {
  StatementFontScope,
  StatementFontSizeProvider,
  WorkspaceFontSizeControl,
  useWorkspaceFontSize,
  WORKSPACE_EDITOR_FONT_SIZE_KEY,
  WORKSPACE_STATEMENT_FONT_SIZE_KEY,
} = require('../dist/cjs');
const h = React.createElement;
let root, originalGet, originalSet;
const resizeObservers = new Set();
global.ResizeObserver = class {
  constructor(callback) { this.callback = callback; resizeObservers.add(this); }
  observe() {}
  disconnect() { resizeObservers.delete(this); }
};

function ConnectedEditor() {
  const { fontSize } = useWorkspaceFontSize('editor');
  return h('textarea', { 'aria-label': 'source', defaultValue: 'unsaved source', style: { fontSize: `${fontSize}px` } });
}
function view(key = 'one') {
  return h(StatementFontSizeProvider, { key }, h('section', null,
    h(WorkspaceFontSizeControl, { target: 'statement' }),
    h(WorkspaceFontSizeControl, { target: 'editor' }),
    h(StatementFontScope, null,
      h('article', { className: 'practice-detail-document' },
        h('div', { className: 'zoj-statement', style: { fontSize: '18px' } }, '문제 지문'))),
    h(ConnectedEditor)));
}
function select(target) { return document.querySelector(`[aria-label="${target === 'statement' ? '지문' : '코드'} 글자 크기"] select`) || document.querySelector(`select[aria-label="${target === 'statement' ? '지문' : '코드'} 글자 크기"]`); }
function selectedLabel(element = select('statement')) { return element.selectedOptions[0].textContent; }
async function responsiveSize(value) {
  await act(() => {
    document.querySelector('.zoj-statement').style.fontSize = `${value}px`;
    window.dispatchEvent(new window.Event('resize'));
  });
}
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
  assert.equal(selectedLabel(), '18px');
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
  assert.equal(document.querySelector('[aria-label="코드 글자 크기 기본값으로"]'), null);
  await choose('editor', 14);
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

test('the default label follows measured responsive text without creating a fixed preference', async () => {
  await act(() => root.render(view()));
  assert.equal(selectedLabel(), '18px');
  assert.equal(select('statement').querySelector('option[value=""]').hidden, true);
  assert.ok([...select('statement').options].every((option) => !option.textContent.includes('기본')));
  await responsiveSize(17.075);
  assert.equal(selectedLabel(), '17.075px');
  assert.equal(select('statement').value, '');
  assert.equal(scope().hasAttribute('data-custom-font'), false);
  assert.equal(window.localStorage.getItem(WORKSPACE_STATEMENT_FONT_SIZE_KEY), null);
  await responsiveSize(16);
  assert.equal(selectedLabel(), '16px');
  assert.equal(select('editor').value, '14');
});

test('explicitly selecting the default number stays fixed until reset restores responsive measurements', async () => {
  await act(() => root.render(view()));
  const source = document.querySelector('textarea'); source.value = 'retain source';
  await choose('statement', 18);
  assert.equal(select('statement').value, '18');
  assert.equal(scope().style.getPropertyValue('--zoj-statement-font-size'), '18px');
  await responsiveSize(16);
  assert.equal(selectedLabel(), '18px');
  assert.equal(select('statement').value, '18');
  assert.equal(JSON.parse(window.localStorage.getItem(WORKSPACE_STATEMENT_FONT_SIZE_KEY)), 18);
  await act(() => document.querySelector('[aria-label="지문 글자 크기 기본값으로"]').click());
  assert.equal(select('statement').value, '');
  assert.equal(selectedLabel(), '16px');
  assert.equal(scope().hasAttribute('data-custom-font'), false);
  await responsiveSize(17.075);
  assert.equal(selectedLabel(), '17.075px');
  assert.equal(document.querySelector('textarea'), source);
  assert.equal(source.value, 'retain source');
  assert.equal(select('editor').value, '14');
});

test('providers measure their own statement and ignore wrapper inheritance or other previews', async () => {
  const preview = (id, size) => h(StatementFontSizeProvider, { key: id }, h('section', { 'data-preview': id, style: { fontSize: '9px' } },
    h(WorkspaceFontSizeControl, { target: 'statement' }),
    h(StatementFontScope, null, h('div', { className: 'zoj-statement', style: { fontSize: `${size}px` } }, id))));
  await act(() => root.render(h(React.Fragment, null, preview('one', 18), preview('two', 15))));
  const controls = [...document.querySelectorAll('select')];
  assert.equal(selectedLabel(controls[0]), '18px');
  assert.equal(selectedLabel(controls[1]), '15px');
  assert.equal(resizeObservers.size, 2);
  await act(() => {
    document.querySelector('[data-preview="one"] .zoj-statement').style.fontSize = '16px';
    for (const observer of resizeObservers) observer.callback();
  });
  assert.equal(selectedLabel(controls[0]), '16px');
  assert.equal(selectedLabel(controls[1]), '15px');
  assert.equal(window.localStorage.getItem(WORKSPACE_STATEMENT_FONT_SIZE_KEY), null);
});

test('a late statement mount reports its real body size before using the responsive default', async () => {
  const lateView = (loaded) => h(StatementFontSizeProvider, null,
    h(WorkspaceFontSizeControl, { target: 'statement' }),
    h(StatementFontScope, null, loaded ? h('div', { className: 'zoj-statement', style: { fontSize: '17.075px' } }, '지문') : null));
  await act(() => root.render(lateView(false)));
  assert.equal(selectedLabel(), '—');
  await act(async () => { root.render(lateView(true)); await Promise.resolve(); });
  assert.equal(selectedLabel(), '17.075px');
  assert.equal(select('statement').value, '');
  assert.equal(scope().hasAttribute('data-custom-font'), false);
});

test('a supplied platform select keeps the same numeric options and preference behavior', async () => {
  const received = [];
  function PlatformSelect(props) {
    received.push(props);
    return h('select', { ...props, className: 'zoj-select', 'data-platform-template': 'true' });
  }
  await act(() => root.render(h(StatementFontSizeProvider, null,
    h(WorkspaceFontSizeControl, { target: 'statement', SelectComponent: PlatformSelect }),
    h(StatementFontScope, null, h('div', { className: 'zoj-statement', style: { fontSize: '18px' } }, '지문')))));
  assert.equal(select('statement').dataset.platformTemplate, 'true');
  assert.equal(selectedLabel(), '18px');
  assert.equal(select('statement').querySelector('option[value=""]').hidden, true);
  assert.deepEqual([...select('statement').options].filter((option) => !option.hidden).map((option) => Number(option.value)), Array.from({ length: 17 }, (_, index) => 12 + index));
  await choose('statement', 18);
  assert.equal(scope().style.getPropertyValue('--zoj-statement-font-size'), '18px');
  assert.equal(received.at(-1).value, 18);
  assert.equal(select('statement').getAttribute('aria-label'), '지문 글자 크기');
});

test('account preferences take precedence and never write to device storage', async () => {
  const { WorkspacePreferenceProvider } = require('../dist/cjs');
  const previous = JSON.stringify(window.localStorage);
  let change;
  const value = {
    read: key => key === WORKSPACE_EDITOR_FONT_SIZE_KEY ? 20 : undefined,
    write: (key, font) => { change = [key, font]; },
  };
  await act(() => root.render(h(WorkspacePreferenceProvider, { value }, view())));
  assert.equal(document.querySelector('textarea').style.fontSize, '20px');
  await act(() => {
    const editor = select('editor');
    editor.value = '18';
    editor.dispatchEvent(new window.Event('change', { bubbles: true }));
  });
  assert.deepEqual(change, [WORKSPACE_EDITOR_FONT_SIZE_KEY, 18]);
  assert.equal(JSON.stringify(window.localStorage), previous);
});

test('compact statement and default editor controls show sizes without reset buttons', async () => {
  await act(() => root.render(h(StatementFontSizeProvider, null,
    h(WorkspaceFontSizeControl, { target: 'statement', showReset: false }),
    h(WorkspaceFontSizeControl, { target: 'editor' }),
    h(StatementFontScope, null, h('div', { className: 'zoj-statement', style: { fontSize: '16px' } })))));
  assert.equal(document.querySelector('[aria-label="지문 글자 크기 기본값으로"]'), null);
  assert.equal(document.querySelector('[aria-label="코드 글자 크기 기본값으로"]'), null);
  assert.equal(select('editor').selectedOptions[0].label, '14px');
  assert.equal(select('statement').value, '16');
  assert.equal([...select('statement').options].filter(o => o.label === '16px').length, 1);
  await choose('statement', 21);
  await choose('statement', 16);
  assert.equal(scope().style.getPropertyValue('--zoj-statement-font-size'), '16px');
});

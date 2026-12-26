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
const { ResizableProblemWorkspace, ResizableEditor, SubmitPinSwitch, WorkspaceViewControls } = require('../dist/cjs');
const h = React.createElement;
let root, width, height, captured, released;
const observers = new Set();
global.ResizeObserver = class {
  constructor(callback) { this.callback = callback; observers.add(this); }
  observe() { this.callback(); }
  disconnect() { observers.delete(this); }
};
dom.window.HTMLElement.prototype.getBoundingClientRect = function () {
  return { x: 0, y: 0, left: 0, top: 0, width, height: 800, right: width, bottom: 800 };
};
dom.window.HTMLElement.prototype.setPointerCapture = function (id) { this._capture = id; captured.push(id); };
dom.window.HTMLElement.prototype.hasPointerCapture = function (id) { return this._capture === id; };
dom.window.HTMLElement.prototype.releasePointerCapture = function (id) { delete this._capture; released.push(id); };
let serial = 0;
function key() { return 'test-pref-' + ++serial; }
function editor(value = 'unsaved source') { return h('textarea', { 'aria-label': 'source', defaultValue: value }); }
function workspace(props = {}) {
  return h(ResizableProblemWorkspace, {
    statement: h('article', null, '문제 지문'),
    editor: editor(),
    storageKey: 'layout-' + serial,
    ...props,
  });
}
function separator() { return document.querySelector('[aria-label="문제와 코드 영역 크기 조절"]'); }
function editorSeparator() { return document.querySelector('[aria-label="편집기 높이 조절"]'); }
function pointer(target, type, { id = 1, x = 0, y = 0, pointerType = 'mouse', button = 0 } = {}) {
  const e = new window.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button });
  Object.defineProperty(e, 'pointerId', { value: id });
  Object.defineProperty(e, 'pointerType', { value: pointerType });
  target.dispatchEvent(e);
}
function keyboard(target, key, extra = {}) {
  target.dispatchEvent(new window.KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...extra }));
}
beforeEach(async () => {
  width = 1400; height = 900; captured = []; released = [];
  Object.defineProperty(window, 'innerWidth', { value: width, configurable: true });
  Object.defineProperty(window, 'innerHeight', { value: height, configurable: true });
  window.localStorage.clear();
  key();
  document.body.innerHTML = '<div id="root"></div>';
  root = createRoot(document.getElementById('root'));
});
afterEach(async () => { await act(() => root.unmount()); });
after(() => dom.window.close());

test('the submit pin defaults on and restores the existing per-service setting', async () => {
  const render = (storageKey) => act(() => root.render(h(SubmitPinSwitch, { storageKey, key: storageKey })));
  const pin = () => document.querySelector('button[role="switch"]');
  const contest = key();
  const practice = key();
  window.localStorage.setItem(practice, 'off');
  await render(contest);
  assert.equal(pin().getAttribute('aria-checked'), 'true');
  await act(() => pin().click());
  assert.equal(pin().getAttribute('aria-checked'), 'false');
  assert.equal(localStorageValue(contest), 'off');
  await render(practice);
  assert.equal(pin().getAttribute('aria-checked'), 'false');
  await act(() => pin().click());
  assert.equal(localStorageValue(practice), 'on');
  await render(contest);
  assert.equal(pin().getAttribute('aria-checked'), 'false');
});

test('the submit pin still toggles when browser storage is blocked', async () => {
  const storage = Object.getOwnPropertyDescriptor(window, 'localStorage');
  Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new Error('blocked'); } });
  try {
    await act(() => root.render(h(SubmitPinSwitch, { storageKey: key() })));
    const pin = document.querySelector('button[role="switch"]');
    assert.equal(pin.getAttribute('aria-checked'), 'true');
    await act(() => pin.click());
    assert.equal(pin.getAttribute('aria-checked'), 'false');
  } finally {
    Object.defineProperty(window, 'localStorage', storage);
  }
});

test('mouse dragging resizes both columns and restores the ratio for another problem', async () => {
  const storageKey = key();
  await act(() => root.render(workspace({ storageKey })));
  const handle = separator();
  assert.equal(handle.getAttribute('aria-orientation'), 'vertical');
  await act(() => pointer(handle, 'pointerdown', { id: 9, x: 400 }));
  await act(() => pointer(window, 'pointermove', { id: 9, x: 580 }));
  const resized = Number(handle.getAttribute('aria-valuenow'));
  assert.ok(resized > 68 && resized < 72);
  await act(() => pointer(window, 'pointerup', { id: 9 }));
  assert.deepEqual(captured, [9]); assert.deepEqual(released, [9]);
  assert.equal(document.querySelector('.zoj-resizable-workspace').dataset.resizing, 'false');
  const stored = JSON.parse(localStorageValue(storageKey));
  assert.ok(Math.abs(stored.ratio - resized) < 1);
  await act(() => root.render(workspace({ storageKey, key: 'different-problem' })));
  assert.equal(Number(separator().getAttribute('aria-valuenow')), resized);
});
function localStorageValue(storageKey) { return window.localStorage.getItem(storageKey); }

test('touch dragging a narrow workspace adjusts only statement height', async () => {
  width = 375;
  const storageKey = key();
  await act(() => root.render(workspace({ storageKey })));
  const handle = separator(); const before = Number(handle.getAttribute('aria-valuenow'));
  assert.equal(handle.getAttribute('aria-orientation'), 'horizontal');
  await act(() => pointer(handle, 'pointerdown', { id: 4, y: 100, pointerType: 'touch' }));
  await act(() => pointer(window, 'pointermove', { id: 8, y: 900, pointerType: 'touch' }));
  assert.equal(Number(handle.getAttribute('aria-valuenow')), before);
  await act(() => pointer(window, 'pointermove', { id: 4, y: 180, pointerType: 'touch' }));
  await act(() => pointer(window, 'pointerup', { id: 4, pointerType: 'touch' }));
  assert.equal(Number(handle.getAttribute('aria-valuenow')), before + 80);
  const saved = JSON.parse(localStorageValue(storageKey));
  assert.equal(saved.ratio, 57); assert.equal(saved.statementHeight, before + 80);
  assert.match(document.querySelector('.zoj-resizable-workspace').style.gridTemplateRows, /24px auto/);
});

test('pointercancel and Escape discard a drag without changing stored preferences', async () => {
  const storageKey = key();
  await act(() => root.render(workspace({ storageKey })));
  const handle = separator(); const before = handle.getAttribute('aria-valuenow');
  await act(() => pointer(handle, 'pointerdown', { x: 10 }));
  await act(() => pointer(window, 'pointermove', { x: 250 }));
  await act(() => pointer(window, 'pointercancel'));
  assert.equal(handle.getAttribute('aria-valuenow'), before);
  assert.equal(localStorageValue(storageKey), null);
  await act(() => pointer(handle, 'pointerdown', { x: 10 }));
  await act(() => pointer(window, 'pointermove', { x: 200 }));
  await act(() => keyboard(window, 'Escape'));
  assert.equal(handle.getAttribute('aria-valuenow'), before);
  assert.equal(document.querySelector('.zoj-resizable-workspace').dataset.resizing, 'false');
});

test('rotation during a drag cancels the original axis without corrupting mobile height', async () => {
  const storageKey = key();
  await act(() => root.render(workspace({ storageKey })));
  const beforeRatio = separator().getAttribute('aria-valuenow');
  await act(() => pointer(separator(), 'pointerdown', { x: 20 }));
  await act(() => pointer(window, 'pointermove', { x: 150 }));
  width = 375;
  await act(() => window.dispatchEvent(new window.Event('resize')));
  assert.equal(separator().getAttribute('aria-orientation'), 'horizontal');
  assert.ok(Number(separator().getAttribute('aria-valuenow')) > 400);
  assert.equal(document.querySelector('.zoj-resizable-workspace').dataset.resizing, 'false');
  width = 1400;
  await act(() => window.dispatchEvent(new window.Event('resize')));
  assert.equal(separator().getAttribute('aria-valuenow'), beforeRatio);
});

test('keyboard arrows and boundaries are accessible and persisted', async () => {
  const storageKey = key();
  await act(() => root.render(workspace({ storageKey })));
  const handle = separator();
  assert.ok(document.getElementById(handle.getAttribute('aria-controls')));
  await act(() => keyboard(handle, 'ArrowRight'));
  assert.equal(handle.getAttribute('aria-valuenow'), '59');
  await act(() => keyboard(handle, 'End'));
  assert.equal(handle.getAttribute('aria-valuenow'), handle.getAttribute('aria-valuemax'));
  await act(() => keyboard(handle, 'Home'));
  assert.equal(handle.getAttribute('aria-valuenow'), handle.getAttribute('aria-valuemin'));
  assert.ok(JSON.parse(localStorageValue(storageKey)).ratio >= 20);
});

test('view switches preserve unsaved editor DOM and hide only the selected pane', async () => {
  const storageKey = key();
  await act(() => root.render(workspace({ storageKey })));
  const input = document.querySelector('textarea'); input.value = 'still unsaved';
  await act(() => root.render(workspace({ storageKey, mode: 'problem' })));
  assert.equal(document.querySelector('textarea'), input);
  assert.equal(input.closest('.zoj-workspace-pane').hidden, true);
  await act(() => root.render(workspace({ storageKey, mode: 'submit' })));
  assert.equal(document.querySelector('textarea'), input);
  assert.equal(input.value, 'still unsaved');
  assert.equal(input.closest('.zoj-workspace-pane').hidden, false);
  await act(() => root.render(workspace({ storageKey, mode: 'combined' })));
  assert.equal(input.value, 'still unsaved');
});

test('anonymous workspace cannot mount or switch to an unavailable editor', async () => {
  await act(() => root.render(h(React.Fragment, null,
    workspace({ editor: null, mode: 'submit' }),
    h(WorkspaceViewControls, { value: 'problem', canUseEditor: false, onChange: () => assert.fail('disabled view') }),
  )));
  assert.equal(document.querySelector('.zoj-resizable-workspace').dataset.mode, 'problem');
  assert.equal(document.querySelector('textarea'), null);
  assert.equal(document.querySelectorAll('.zoj-workspace-views button:disabled').length, 2);
  assert.equal(separator().hidden, true);
});

function resizableEditor(props = {}) {
  return h(ResizableEditor, { initialHeight: 430, children: (hgt) => h('div', { 'data-editor-height': hgt }), ...props });
}
test('editor bottom grip handles touch and restores its height across problems', async () => {
  const storageKey = key();
  await act(() => root.render(resizableEditor({ storageKey })));
  const handle = editorSeparator();
  await act(() => pointer(handle, 'pointerdown', { id: 4, y: 100, pointerType: 'touch' }));
  await act(() => pointer(window, 'pointermove', { id: 4, y: 300, pointerType: 'touch' }));
  await act(() => pointer(window, 'pointerup', { id: 4, pointerType: 'touch' }));
  assert.equal(document.querySelector('[data-editor-height]').dataset.editorHeight, '630');
  assert.equal(JSON.parse(localStorageValue(storageKey)), 630);
  await act(() => root.render(resizableEditor({ storageKey, key: 'other-problem' })));
  assert.equal(editorSeparator().getAttribute('aria-valuenow'), '630');
  assert.equal(document.querySelector('input[type="range"]'), null);
});

test('editor resizing is bounded, keyboard adjustable and disabled during submission', async () => {
  const storageKey = key();
  await act(() => root.render(resizableEditor({ storageKey })));
  const handle = editorSeparator();
  await act(() => keyboard(handle, 'Home'));
  assert.equal(handle.getAttribute('aria-valuenow'), '220');
  await act(() => keyboard(handle, 'End'));
  assert.equal(handle.getAttribute('aria-valuenow'), handle.getAttribute('aria-valuemax'));
  await act(() => root.render(resizableEditor({ storageKey, disabled: true })));
  const before = handle.getAttribute('aria-valuenow');
  await act(() => keyboard(handle, 'ArrowUp'));
  await act(() => pointer(handle, 'pointerdown', { y: 1 }));
  await act(() => pointer(window, 'pointermove', { y: 999 }));
  assert.equal(handle.getAttribute('aria-valuenow'), before);
  assert.equal(handle.getAttribute('aria-disabled'), 'true');
});

test('blocked browser storage keeps resizing and navigation preferences usable in memory', async () => {
  const storageKey = key();
  const proto = Object.getPrototypeOf(window.localStorage);
  const get = proto.getItem, set = proto.setItem;
  proto.getItem = proto.setItem = () => { throw new Error('Storage blocked'); };
  try {
    await act(() => root.render(resizableEditor({ storageKey })));
    await act(() => keyboard(editorSeparator(), 'ArrowDown'));
    assert.equal(editorSeparator().getAttribute('aria-valuenow'), '450');
    await act(() => root.render(resizableEditor({ storageKey, key: 'different-problem' })));
    assert.equal(editorSeparator().getAttribute('aria-valuenow'), '450');
  } finally { proto.getItem = get; proto.setItem = set; }
});

test('malformed and out-of-range saved data never creates invalid layouts', async () => {
  const storageKey = key(); window.localStorage.setItem(storageKey, '{invalid');
  await act(() => root.render(workspace({ storageKey })));
  assert.equal(separator().getAttribute('aria-valuenow'), '57');
  window.localStorage.setItem(storageKey, JSON.stringify({ ratio: 100000, statementHeight: -22 }));
  await act(() => root.render(workspace({ storageKey, key: 'corrupt-large' })));
  assert.equal(separator().getAttribute('aria-valuenow'), '80');
});

test('unmounting an active drag releases capture and removes pointer listeners without saving', async () => {
  const storageKey = key();
  await act(() => root.render(resizableEditor({ storageKey })));
  await act(() => pointer(editorSeparator(), 'pointerdown', { id: 12, y: 10 }));
  await act(() => pointer(window, 'pointermove', { id: 12, y: 80 }));
  await act(() => root.render(h('p', null, 'different page')));
  assert.ok(released.includes(12));
  await act(() => pointer(window, 'pointermove', { id: 12, y: 900 }));
  await act(() => pointer(window, 'pointerup', { id: 12 }));
  assert.equal(localStorageValue(storageKey), null);
});

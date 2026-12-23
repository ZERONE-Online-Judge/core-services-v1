const { test } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { createRoot } = require('react-dom/client');
const { JSDOM } = require('jsdom');
const { LanguageServiceSwitch, useLanguageService, EditorFallbackBoundary, LanguageServiceStatus, languageServicePrincipal } = require('../dist/cjs/index.js');

test('principal and profile changes close prior analysis; source, editor and submit stay independent', async () => {
  const dom = new JSDOM('<div id="app"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  global.window = dom.window; global.document = dom.window.document; global.IS_REACT_ACT_ENVIRONMENT = true;
  const sockets = [], sessions = [], markers = [], listeners = new Set();
  const source = 'int main() { return 9; }';
  let lines = 44;
  const changes = new Set();
  const model = { getLineCount: () => lines, getValue: () => source, getVersionId: () => 1, isDisposed: () => false,
    onDidChangeContent: () => ({ dispose() {} }), onWillDispose: () => ({ dispose() {} }) };
  const editorOptions = [];
  const focusListeners = new Set();
  let focused = false;
  const focus = async () => React.act(async () => {
    focused = true;
    for (const callback of focusListeners) callback();
  });
  const editor = { hasTextFocus: () => focused,
    onDidChangeModelContent(fn) { changes.add(fn); return { dispose: () => changes.delete(fn) }; },
    onDidFocusEditorText(fn) { focusListeners.add(fn); return { dispose: () => focusListeners.delete(fn) }; },
    updateOptions: (options) => editorOptions.push(options), getModel: () => model, onDidChangeModel(fn) { listeners.add(fn); return { dispose: () => listeners.delete(fn) }; } };
  const dispose = () => ({ dispose() {} });
  const monaco = { editor: { setModelMarkers: (_model, _owner, values) => markers.push(values) },
    languages: { registerCompletionItemProvider: dispose, registerDefinitionProvider: dispose, registerHoverProvider: dispose, registerSignatureHelpProvider: dispose } };
  class FakeWebSocket extends EventTarget {
    readyState = 0;
    constructor() { super(); sockets.push(this); queueMicrotask(() => { this.readyState = 1; this.dispatchEvent(new Event('open')); }); }
    send(raw) { const data = JSON.parse(raw); if (data.type === 'authenticate') this.ticket = data.ticket; }
    close() { this.readyState = 3; }
  }
  const oldSocket = global.WebSocket; global.WebSocket = FakeWebSocket;
  const binding = (identity, profileId = 'cpp17') => ({ identity, contextKey: 'one-problem', profileId, sourceName: 'Main.cc', languageId: 'cpp',
    createSession: async (request) => { sessions.push({ identity, profileId, signal: request.signal });
      return { ticket: 'ephemeral-' + identity, sessionId: 'f'.repeat(32), documentUri: 'file:///workspace/' + 'f'.repeat(32) + '/Main.cc', profileId,
        webSocketUrl: 'ws://localhost/lsp/ws', authorizationLeaseSeconds: 60, renewAfterSeconds: 30, limits: { maxDocumentBytes: 1048576, maxMessageBytes: 2097152 } }; } });
  function Editor({ descriptor }) {
    const service = useLanguageService(descriptor);
    React.useEffect(() => { service.onMount(editor, monaco); }, [service.onMount]);
    return React.createElement('section', null,
      React.createElement('textarea', { value: source, readOnly: true, 'aria-label': 'source' }),
      React.createElement(LanguageServiceStatus, { status: service.status, onRetry: service.retry }),
      React.createElement(LanguageServiceSwitch, { blockedByContest: !descriptor }),
      React.createElement('button', { type: 'button' }, '제출하기'));
  }
  const root = createRoot(document.getElementById('app'));
  try {
    await React.act(async () => { root.render(React.createElement(Editor, { descriptor: binding('one') })); });
    for (lines of [45, 99, 100, 1100, 1]) {
      for (const change of changes) change();
    }
    assert.deepEqual(editorOptions.flatMap(o => o.lineNumbersMinChars ?? []), [3, 4, 5, 3]);
    assert.equal(sessions.length, 0, 'reading the problem must not allocate an analyzer');
    await focus(); await focus();
    assert.equal(sessions.length, 1);
    let hidden = true;
    Object.defineProperty(document, 'visibilityState', { get: () => hidden ? 'hidden' : 'visible' });
    const visibility = () => document.dispatchEvent(new window.Event('visibilitychange'));
    visibility();
    hidden = false;
    visibility();
    assert.equal(sessions.length, 1, 'a quick tab switch keeps the same session');
    assert.equal(sockets.length, 1); assert.equal(document.querySelector('button:not([role=switch])').disabled, false);
    assert.equal(editorOptions[0].snippetSuggestions, 'none');
    assert.equal(editorOptions[0].acceptSuggestionOnEnter, 'off', 'Enter must insert a newline even with a focused suggestion');
    assert.equal(editorOptions[0].suggest.showSnippets, false);
    await React.act(async () => { root.render(React.createElement(Editor, { descriptor: binding('two') })); });
    assert.equal(sockets[0].readyState, 3); assert.equal(sessions[0].signal.aborted, true); assert.equal(sockets.length, 2);
    await React.act(async () => { root.render(React.createElement(Editor, { descriptor: binding('two', 'cpp23') })); });
    assert.equal(sockets[1].readyState, 3); assert.equal(sockets.length, 3); assert.equal(document.querySelector('textarea').value, source);
    await React.act(async () => { root.render(React.createElement(Editor, { descriptor: undefined })); });
    assert.equal(focusListeners.size, 0);
    await focus();
    assert.equal(sessions.length, 3, 'disabling language support prevents activation');
    assert.equal(sockets[2].readyState, 3); assert.equal(document.querySelector('[data-language-service-state]'), null);
    assert.equal(document.querySelector('button:not([role=switch])').disabled, false); assert.deepEqual(markers.at(-1), []);
    const toggle = () => document.querySelector('[role=switch]');
    const render = (descriptor) => React.act(async () => root.render(React.createElement(Editor, { descriptor })));
    assert.equal(toggle().disabled, true);
    assert.equal(toggle().getAttribute('aria-checked'), 'false');
    assert.match(document.body.textContent, /대회에서 사용 불가/);
    await render(binding('two'));
    assert.equal(toggle().getAttribute('aria-checked'), 'true');
    assert.equal(sessions.length, 4);
    await React.act(async () => toggle().click());
    assert.equal(sockets[3].readyState, 3);
    assert.equal(sessions[3].signal.aborted, true);
    assert.equal(window.localStorage.getItem('zoj:code-editor:lsp:v1'), 'off');
    await render(undefined);
    await React.act(async () => toggle().click());
    await render(binding('two', 'cpp17'));
    await focus();
    assert.equal(sessions.length, 4);
    assert.equal(toggle().getAttribute('aria-checked'), 'false');
    assert.equal(document.querySelector('textarea').value, source);
    await React.act(async () => toggle().click());
    assert.equal(sessions.length, 5);
    await React.act(async () => {
      window.localStorage.setItem('zoj:code-editor:lsp:v1', 'off');
      window.dispatchEvent(new window.StorageEvent('storage', { key: 'zoj:code-editor:lsp:v1' }));
    });
    assert.equal(sockets[4].readyState, 3);
    assert.equal(document.querySelector('[data-language-service-state]'), null);
  } finally {
    await React.act(async () => root.unmount()); global.WebSocket = oldSocket; dom.window.close();
    delete global.window; delete global.document; delete global.IS_REACT_ACT_ENVIRONMENT;
  }
  assert.equal(listeners.size, 0);
  assert.equal(changes.size, 0);
  assert.equal(focusListeners.size, 0);
});

test('a failed Monaco chunk renders the original controlled source as editable fallback', async () => {
  const dom = new JSDOM('<div id="app"></div>'); global.window = dom.window; global.document = dom.window.document; global.IS_REACT_ACT_ENVIRONMENT = true;
  let fallback = false, caught = 0;
  const root = createRoot(document.getElementById('app'), { onCaughtError(error) { assert.equal(error.message, 'Chunk unavailable'); caught += 1; } });
  function FailedEditor() { throw new Error('Chunk unavailable'); }
  try {
    await React.act(async () => root.render(React.createElement(EditorFallbackBoundary, { onUnavailable() { fallback = true; },
      fallback: React.createElement('textarea', { defaultValue: 'unchanged source', 'aria-label': 'source' }) }, React.createElement(FailedEditor))));
    assert.equal(fallback, true); assert.equal(caught, 1); assert.equal(document.querySelector('textarea').value, 'unchanged source');
    assert.equal(document.querySelector('textarea').readOnly, false);
  } finally { await React.act(async () => root.unmount()); dom.window.close(); delete global.window; delete global.document; delete global.IS_REACT_ACT_ENVIRONMENT; }
});

test('legacy credential identities are opaque and distinct without email or token fragments', () => {
  assert.equal(languageServicePrincipal('account-id', 'secret-token'), 'account:account-id');
  const one = languageServicePrincipal(undefined, 'secret-token-one'), two = languageServicePrincipal(undefined, 'secret-token-two');
  assert.notEqual(one, two); assert.equal(languageServicePrincipal(undefined, 'secret-token-one'), one);
  assert.equal(one.includes('secret'), false); assert.equal(languageServicePrincipal(undefined, undefined), undefined);
});

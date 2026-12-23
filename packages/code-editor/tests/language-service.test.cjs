const { test } = require('node:test');
const assert = require('node:assert/strict');
const { LanguageServiceConnection, validateSession, utf8Bytes, websocketAddress, attachLanguageService, safeMarkdown } = require('../dist/cjs/index.js');

const pause = (ms = 10) => new Promise((resolve) => setTimeout(resolve, ms));
const sid = 'a'.repeat(32);
function fixture(options = {}) {
  let source = options.source ?? 'int main() {}', version = 1, disposed = false;
  const changes = new Set(), disposal = new Set(), modelChanges = new Set();
  const model = {
    uri: { toString: () => 'inmemory://zoj/model-one' },
    getValue: () => source, getVersionId: () => version, isDisposed: () => disposed,
    getLineCount: () => source.split(/\r\n|\r|\n/).length,
    getLineMaxColumn: (line) => source.split(/\r\n|\r|\n/)[line - 1].length + 1,
    getWordUntilPosition: (at) => ({ startColumn: at.column, endColumn: at.column }),
    onDidChangeContent: (fn) => { changes.add(fn); return { dispose: () => changes.delete(fn) }; },
    onWillDispose: (fn) => { disposal.add(fn); return { dispose: () => disposal.delete(fn) }; },
  };
  const editor = { getModel: () => model, onDidChangeModel: (fn) => { modelChanges.add(fn); return { dispose: () => modelChanges.delete(fn) }; } };
  const session = { ticket: 'temporary-ticket', sessionId: sid, webSocketUrl: 'ws://localhost/lsp/ws', documentUri: `file:///workspace/${sid}/Main.cc`,
    profileId: 'cpp17', authorizationLeaseSeconds: 60, renewAfterSeconds: 30, limits: { maxDocumentBytes: 1048576, maxMessageBytes: 2097152 } };
  const minted = [], sockets = [], statuses = [], diagnostics = [];
  class Socket extends EventTarget {
    readyState = 0; sent = [];
    constructor() {
      super(); sockets.push(this);
      queueMicrotask(() => { if (this.readyState === 0) { this.readyState = 1; this.dispatchEvent(new Event('open')); } });
    }
    message(value) { const e = new Event('message'); e.data = JSON.stringify(value); this.dispatchEvent(e); }
    send(raw) {
      const data = JSON.parse(raw); this.sent.push(data);
      if (data.type === 'authenticate' && !options.waiting) queueMicrotask(() => this.message({ type: 'ready', ...session, ticket: undefined,
        authorizationExpiresAt: Date.now() / 1000 + 60, ...options.ready }));
      if (data.method === 'initialize') queueMicrotask(() => this.message({ jsonrpc: '2.0', id: data.id, result: { capabilities: { textDocumentSync: 2, positionEncoding: 'utf-16', ...options.capabilities } } }));
      if (data.type === 'renew' && options.renewAck !== false) queueMicrotask(() => this.message({ type: 'renewed', sessionId: sid,
        authorizationLeaseSeconds: 60, renewAfterSeconds: 30, authorizationExpiresAt: Date.now() / 1000 + 60 }));
    }
    close(code = 1000) { if (this.readyState === 3) return; this.readyState = 3; const event = new Event('close'); event.code = code; this.dispatchEvent(event); }
  }
  const binding = { identity: 'account-one', contextKey: 'contest-one/problem-one', profileId: 'cpp17', sourceName: 'Main.cc', languageId: 'cpp',
    createSession: async (request) => { minted.push(request); return options.mint ? options.mint(request) : { ...session }; } };
  const transport = { createWebSocket: () => new Socket(), connectTimeoutMs: 100, requestTimeoutMs: 80, changeDebounceMs: 2, reconnectDelayMs: 2, ...options.transport };
  const connection = () => new LanguageServiceConnection(model, binding, (value) => statuses.push(value), (value) => diagnostics.push(value), transport);
  const setSource = (next, edits, flush = false) => {
    const before = source; source = next; version += 1;
    for (const fn of [...changes]) fn({ changes: edits ?? [{ range: { startLineNumber: 1, startColumn: 1, endLineNumber: 1, endColumn: before.length + 1 }, rangeOffset: 0, rangeLength: before.length, text: next }], isFlush: flush });
  };
  return { model, editor, binding, transport, connection, session, minted, sockets, statuses, diagnostics, setSource,
    modelChanged: () => [...modelChanges].forEach((fn) => fn()), listeners: () => changes.size,
    destroyModel: () => { disposed = true; [...disposal].forEach((fn) => fn()); } };
}

test('authenticates in a control frame, opens once, and removes model hooks on dispose', async () => {
  const f = fixture(), client = f.connection(); await pause();
  const socket = f.sockets[0];
  assert.equal(f.statuses.at(-1).state, 'ready');
  assert.deepEqual(socket.sent[0], { type: 'authenticate', ticket: 'temporary-ticket', queue: true });
  assert.equal(socket.sent.filter((m) => m.method === 'textDocument/didOpen').length, 1);
  assert.equal(socket.sent.find((m) => m.method === 'initialize').params.capabilities.general.positionEncodings[0], 'utf-16');
  client.dispose();
  assert.equal(socket.sent.at(-1).method, 'textDocument/didClose'); assert.equal(socket.readyState, 3);
  assert.equal(f.minted[0].signal.aborted, true); assert.equal(f.listeners(), 0);
});

test('UTF-16 incremental changes keep descending ranges and strictly increasing versions', async () => {
  const f = fixture({ source: '😀ab' }), client = f.connection(); await pause();
  f.setSource('😀XY', [
    { range: { startLineNumber: 1, startColumn: 3, endLineNumber: 1, endColumn: 4 }, rangeOffset: 2, rangeLength: 1, text: 'X' },
    { range: { startLineNumber: 1, startColumn: 4, endLineNumber: 1, endColumn: 5 }, rangeOffset: 3, rangeLength: 1, text: 'Y' },
  ]); await pause();
  f.setSource('😀XYZ'); await pause();
  const updates = f.sockets[0].sent.filter((m) => m.method === 'textDocument/didChange');
  assert.deepEqual(updates.map((m) => m.params.textDocument.version), [2, 3]);
  assert.deepEqual(updates[0].params.contentChanges.map((c) => c.range.start.character), [3, 2]);
  assert.equal(utf8Bytes('😀'), 4); client.dispose();
});

test('only exact URI, versioned and still-current diagnostics are accepted', async () => {
  const f = fixture(), client = f.connection(); await pause(); const s = f.sockets[0];
  const diagnostic = { uri: f.session.documentUri, version: 1, diagnostics: [] };
  s.message({ jsonrpc: '2.0', method: 'textDocument/publishDiagnostics', params: { ...diagnostic, version: undefined } });
  s.message({ jsonrpc: '2.0', method: 'textDocument/publishDiagnostics', params: { ...diagnostic, uri: 'file:///secret' } });
  assert.equal(f.diagnostics.length, 0);
  s.message({ jsonrpc: '2.0', method: 'textDocument/publishDiagnostics', params: diagnostic });
  assert.equal(f.diagnostics.length, 1);
  f.setSource('new source');
  s.message({ jsonrpc: '2.0', method: 'textDocument/publishDiagnostics', params: diagnostic });
  assert.equal(f.diagnostics.at(-1), null); await pause();
  s.message({ jsonrpc: '2.0', method: 'textDocument/publishDiagnostics', params: { ...diagnostic, version: 2 } });
  assert.equal(f.diagnostics.at(-1).version, 2); client.dispose();
});

test('late completion responses cannot apply to newer edits; cancellation is forwarded', async () => {
  const f = fixture(), client = f.connection(); await pause(); const s = f.sockets[0];
  const result = client.request('textDocument/completion', { position: { line: 0, character: 1 } });
  const query = s.sent.at(-1); f.setSource('changed source');
  s.message({ jsonrpc: '2.0', id: query.id, result: [{ label: 'stale' }] });
  assert.equal(await result, undefined);
  let cancel; const token = { isCancellationRequested: false, onCancellationRequested(fn) { cancel = fn; return { dispose() {} }; } };
  const cancelled = client.request('textDocument/hover', {}, token); const id = s.sent.at(-1).id; cancel();
  assert.equal(await cancelled, undefined); assert.deepEqual(s.sent.at(-1), { jsonrpc: '2.0', method: '$/cancelRequest', params: { id } });
  client.dispose();
});

test('source over limit pauses analysis without truncation and wakes after shrinking', async () => {
  const original = '한'.repeat(350000), f = fixture({ source: original }), client = f.connection(); await pause();
  assert.equal(f.minted.length, 0); assert.equal(f.model.getValue(), original); assert.equal(f.statuses.at(-1).state, 'oversized');
  f.setSource('int main() {}'); await pause(); assert.equal(f.statuses.at(-1).state, 'ready');
  f.setSource(original); await pause(); assert.equal(f.sockets[0].readyState, 3); assert.equal(f.model.getValue(), original); client.dispose();
});

test('disabled, denied and unsupported sessions never retry per keystroke', async () => {
  for (const error of [{ status: 503, code: 'language_service_disabled' }, { status: 422, code: 'language_service_profile_unsupported' }, { status: 403 }]) {
    const f = fixture({ mint: async () => { throw error; } }), client = f.connection(); await pause();
    for (let i = 0; i < 10; i++) f.setSource('source ' + i);
    await pause(); assert.equal(f.minted.length, 1); assert.equal(f.model.getValue(), 'source 9'); client.dispose();
  }
});

test('an in-flight ticket from a disposed identity never creates a socket', async () => {
  let release; const f = fixture({ mint: () => new Promise((resolve) => { release = resolve; }) }), client = f.connection();
  client.dispose(); release(f.session); await pause(); assert.equal(f.sockets.length, 0); assert.equal(f.minted[0].signal.aborted, true);
});

test('idle closes stay asleep until another edit, then reconnect with current source', async () => {
  const f = fixture(), client = f.connection(); await pause();
  f.sockets[0].message({ type: 'unavailable', reason: 'idle' }); await pause(30);
  assert.equal(f.minted.length, 1); f.setSource('awake source'); await pause();
  assert.equal(f.minted.length, 2); assert.equal(f.sockets[1].sent.find((m) => m.method === 'textDocument/didOpen').params.textDocument.text, 'awake source'); client.dispose();
});

test('gateway capacity close preserves source and offers only an explicit fresh retry', async () => {
  const f = fixture(), client = f.connection(); await pause();
  f.sockets[0].message({ type: 'unavailable', reason: 'capacity' });
  assert.equal(f.statuses.at(-1).state, 'unavailable'); assert.equal(f.statuses.at(-1).retryable, true);
  f.setSource('keep this source'); await pause(30); assert.equal(f.minted.length, 1);
  client.retry(); await pause(); assert.equal(f.minted.length, 2); assert.equal(f.model.getValue(), 'keep this source'); client.dispose();
});

test('renewal reauthorizes the same session and does not reopen or retransmit source', async () => {
  const f = fixture({ ready: { renewAfterSeconds: 0.01 } }), client = f.connection(); await pause(150);
  assert.equal(f.minted.length, 2); assert.equal(f.minted[1].sessionId, sid);
  assert.equal(f.sockets.length, 1); assert.equal(f.sockets[0].sent.filter((m) => m.type === 'renew').length, 1);
  assert.equal(f.sockets[0].sent.filter((m) => m.method === 'textDocument/didOpen').length, 1); client.dispose();
});

test('session URI, profile and URL credentials cannot be substituted', () => {
  const f = fixture(); assert.equal(validateSession(f.session, f.binding).sessionId, sid);
  for (const replacement of [{ profileId: 'cpp23' }, { documentUri: 'file:///etc/passwd' }, { webSocketUrl: 'ws://localhost/lsp/ws?ticket=secret' }, { webSocketUrl: 'ws://user:password@localhost/lsp/ws' }])
    assert.throws(() => validateSession({ ...f.session, ...replacement }, f.binding));
  assert.throws(() => websocketAddress('https://localhost/lsp/ws'));
});

test('missing authorization renewal acknowledgement closes analysis at the actual lease expiry', async () => {
  const ready = { authorizationLeaseSeconds: 1.1, authorizationExpiresAt: Date.now() / 1000 + 1.1, renewAfterSeconds: 0.1 };
  const f = fixture({ ready, renewAck: false });
  const client = f.connection(); await pause(1200);
  assert.equal(f.sockets[0].readyState, 3); assert.equal(f.statuses.at(-1).state, 'idle');
  assert.equal(f.statuses.at(-1).retryable, true); assert.equal(f.model.getValue(), 'int main() {}');
  const before = f.minted.length; await pause(30); assert.equal(f.minted.length, before);
  ready.authorizationLeaseSeconds = 60; ready.authorizationExpiresAt = Date.now() / 1000 + 60; ready.renewAfterSeconds = 30;
  f.setSource('edited after hidden-tab expiry'); await pause();
  assert.equal(f.minted.length, before + 1); assert.equal(f.statuses.at(-1).state, 'ready');
  assert.equal(f.sockets[0].sent.filter((m) => m.method === 'textDocument/didChange').length, 0);
  assert.equal(f.sockets[1].sent.find((m) => m.method === 'textDocument/didOpen').params.textDocument.text, 'edited after hidden-tab expiry'); client.dispose();
});

test('failed reconnects and concurrent feature requests have strict bounds', async () => {
  const f = fixture(), client = f.connection(); await pause();
  const requests = Array.from({ length: 40 }, () => client.request('textDocument/hover', {}));
  assert.equal(f.sockets[0].sent.filter((m) => m.method === 'textDocument/hover').length, 16);
  client.dispose(); assert.ok((await Promise.all(requests)).every((r) => r === undefined));
  const failed = fixture({ mint: async () => { throw new Error('offline'); } }), retrying = failed.connection();
  await pause(80); assert.equal(failed.minted.length, 4); await pause(40); assert.equal(failed.minted.length, 4); retrying.dispose();
});

function monacoFixture() {
  const providers = {}, markers = [], registered = [], disposed = [];
  const register = (kind) => (language, provider) => { providers[kind] = provider; registered.push(kind); return { dispose: () => disposed.push(kind) }; };
  const api = { languages: { CompletionItemKind: { Text: 1, Function: 2 }, CompletionItemInsertTextRule: { InsertAsSnippet: 4 },
    registerCompletionItemProvider: register('completion'), registerHoverProvider: register('hover'), registerDefinitionProvider: register('definition'), registerSignatureHelpProvider: register('signature') },
    editor: { setModelMarkers: (_model, _owner, values) => markers.push(values) }, MarkerSeverity: { Error: 8, Warning: 4, Info: 2, Hint: 1 } };
  return { api, providers, markers, registered, disposed };
}

test('Python block colons do not trigger suggestions, while member and C++ scope completion stay enabled', () => {
  for (const languageId of ['python', 'cpp']) {
    const m = monacoFixture(), f = fixture();
    const service = attachLanguageService(m.api, f.editor, { ...f.binding, languageId }, () => {}, f.transport);
    try {
      const triggers = m.providers.completion.triggerCharacters;
      assert.ok(triggers.includes('.'));
      assert.equal(triggers.includes(':'), languageId === 'cpp');
    } finally { service.dispose(); }
  }
});

test('providers share a language registration, isolate models and reject remote definitions/commands', async () => {
  const m = monacoFixture(), f = fixture(), other = fixture();
  const one = attachLanguageService(m.api, f.editor, f.binding, () => {}, f.transport);
  const two = attachLanguageService(m.api, other.editor, other.binding, () => {}, other.transport); await pause();
  assert.equal(m.registered.length, 4);
  const request = m.providers.completion.provideCompletionItems(f.model, { lineNumber: 1, column: 1 }, { triggerKind: 1 }, undefined);
  const query = f.sockets[0].sent.at(-1); assert.equal(other.sockets[0].sent.at(-1).method, 'textDocument/didOpen');
  f.sockets[0].message({ jsonrpc: '2.0', id: query.id, result: [{ label: 'safe', command: { command: 'danger' }, data: { path: '/etc/passwd' }, documentation: '<script>bad</script> ![img](https://tracker/) [cmd](command:danger)' }] });
  const result = await request; assert.equal(result.suggestions.length, 1); assert.equal(result.suggestions[0].command, undefined);
  assert.equal(result.suggestions[0].data, undefined); assert.equal(result.suggestions[0].documentation.isTrusted, false);
  assert.equal(result.suggestions[0].documentation.supportHtml, false);
  const definitions = m.providers.definition.provideDefinition(f.model, { lineNumber: 1, column: 1 }); const id = f.sockets[0].sent.at(-1).id;
  f.sockets[0].message({ jsonrpc: '2.0', id, result: [{ uri: 'file:///private/solution.cc', range: { start: { line: 0, character: 0 }, end: { line: 0, character: 1 } } }] });
  assert.deepEqual(await definitions, []);
  one.dispose(); assert.equal(m.disposed.length, 0); two.dispose(); assert.equal(m.disposed.length, 4);
});

test('completion trigger kinds translate Monaco zero-based values to LSP one-based values', async () => {
  const m = monacoFixture(), f = fixture();
  const service = attachLanguageService(m.api, f.editor, f.binding, () => {}, f.transport);
  await pause();
  try {
    for (const [monacoKind, lspKind] of [[0, 1], [1, 2], [2, 3]]) {
      const context = { triggerKind: monacoKind, ...(monacoKind === 1 ? { triggerCharacter: '.' } : {}) };
      const request = m.providers.completion.provideCompletionItems(f.model, { lineNumber: 1, column: 1 }, context);
      const query = f.sockets[0].sent.at(-1);
      assert.equal(query.method, 'textDocument/completion');
      assert.deepEqual(query.params.context, { triggerKind: lspKind, ...(monacoKind === 1 ? { triggerCharacter: '.' } : {}) });
      f.sockets[0].message({ jsonrpc: '2.0', id: query.id, result: [] });
      assert.deepEqual((await request).suggestions, []);
    }
  } finally { service.dispose(); }
});

test('model changes immediately close analysis and clear owned diagnostics', async () => {
  const m = monacoFixture(), f = fixture(); const service = attachLanguageService(m.api, f.editor, f.binding, () => {}, f.transport); await pause();
  f.modelChanged(); assert.equal(f.sockets[0].readyState, 3); assert.deepEqual(m.markers.at(-1), []); assert.equal(m.disposed.length, 4); service.dispose();
});

test('documentation is plain untrusted text including image and command markup', () => {
  const value = safeMarkdown({ kind: 'markdown', value: '<img src=x> ![image](https://example/) [run](command:run)' });
  assert.equal(value.isTrusted, false); assert.equal(value.supportHtml, false); assert.match(value.value, /\\</); assert.match(value.value, /\\!\\\[/);
});


test('pull diagnostics are bound to the exact current model and clear after a corrected edit', async () => {
  const f = fixture({ capabilities: { diagnosticProvider: { interFileDependencies: false } }, transport: { requestTimeoutMs: 1200 } });
  const client = f.connection(); await pause(390); const socket = f.sockets[0];
  const first = socket.sent.find(m => m.method === 'textDocument/diagnostic'); assert.ok(first);
  f.setSource('corrected source'); await pause();
  socket.message({ jsonrpc: '2.0', id: first.id, result: { kind: 'full', items: [{ message: 'stale error' }] } });
  assert.equal(f.diagnostics.at(-1), null);
  await pause(390);
  const second = socket.sent.filter(m => m.method === 'textDocument/diagnostic').at(-1); assert.notEqual(second.id, first.id);
  socket.message({ jsonrpc: '2.0', id: second.id, result: { kind: 'full', items: [] } }); await pause();
  assert.equal(f.diagnostics.at(-1).version, 2); assert.deepEqual(f.diagnostics.at(-1).diagnostics, []);
  client.dispose();
});


test('deferred completion resolves its opaque item without exposing it or duplicating a typed prefix', async () => {
  const m = monacoFixture(), f = fixture({source: 'coor'});
  f.model.getWordUntilPosition = () => ({ startColumn: 1, endColumn: 5 });
  const service = attachLanguageService(m.api, f.editor, f.binding, () => {}, f.transport); await pause();
  try {
    const query = m.providers.completion.provideCompletionItems(f.model, {lineNumber: 1, column: 5}, {triggerKind: 0});
    const raw = {label:'coordinate',kind:6,textEdit:{newText:'',insert:{start:{line:0,character:4},end:{line:0,character:4}},replace:{start:{line:0,character:4},end:{line:0,character:4}}},data:{KotlinCompletionItemKey:1}};
    f.sockets[0].message({jsonrpc:'2.0',id:f.sockets[0].sent.at(-1).id,result:[raw]});
    const item = (await query).suggestions[0]; assert.equal(item.insertText,'coordinate');assert.equal(item.range.startColumn,1);assert.equal(item.data,undefined);
    const resolving = m.providers.completion.resolveCompletionItem(item);
    const request=f.sockets[0].sent.at(-1);assert.equal(request.method,'completionItem/resolve');assert.deepEqual(request.params,raw);
    f.sockets[0].message({jsonrpc:'2.0',id:request.id,result:{...raw,textEdit:{newText:'coordinate',range:{start:{line:0,character:0},end:{line:0,character:4}}}}});
    const resolved=await resolving;assert.equal(resolved.insertText,'coordinate');assert.equal(resolved.range.startColumn,1);
    f.setSource('changed');const count=f.sockets[0].sent.length;
    await m.providers.completion.resolveCompletionItem(item);assert.equal(f.sockets[0].sent.length,count);
  } finally {service.dispose();}
});

test('queue keeps the lease but sends no code until ready, then syncs latest edit', async () => {
  const f = fixture({ waiting: true }), client = f.connection(); await pause();
  const socket = f.sockets[0];
  socket.message({ ...f.session, type: 'queued', position: 2, estimateSeconds: 65, renewAfterSeconds: 0.05 });
  f.setSource('int afterWait;'); await pause(160);
  assert.equal(socket.readyState, 1);
  assert.ok(socket.sent.some(m => m.type === 'renew'));
  assert.equal(socket.sent.some(m => m.method), false);
  socket.message({ ...f.session, type: 'queued', position: 1, estimateSeconds: 5 });
  assert.deepEqual(f.statuses.at(-1), {state:'queued', position:1, estimateSeconds:5, retryable:false});
  socket.message({ ...f.session, type:'ready' }); await pause();
  assert.equal(socket.sent.find(m => m.method === 'textDocument/didOpen').params.textDocument.text, 'int afterWait;');
  socket.message({type:'unavailable', reason:'reclaimed'});
  assert.equal(f.statuses.at(-1).retryable, true);
  assert.equal(f.statuses.at(-1).state, 'reclaimed');
  client.retry(); await pause(); assert.equal(f.sockets.length, 2);
  assert.equal(f.model.getValue(), 'int afterWait;'); client.dispose();
});

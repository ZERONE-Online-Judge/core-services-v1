import type * as Monaco from 'monaco-editor';
import type {
  LanguageServiceBinding,
  LanguageServiceSession,
  LanguageServiceStatusValue,
  SourceModel,
  TransportOptions,
  WebSocketLike,
} from './types';

const MAX_SOURCE_BYTES = 1_048_576;
const MAX_FRAME_BYTES = 2_097_152;
const MAX_PENDING = 16;
const MAX_CHANGES = 512;
const encoder = new TextEncoder();
type Json = Record<string, unknown>;
type ContentChange = { range: Json; text: string };
type Pending = {
  resolve: (result: unknown) => void;
  timer: ReturnType<typeof setTimeout>;
  cancel?: Monaco.IDisposable;
};

export function record(value: unknown): value is Json {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function utf8Bytes(value: string) {
  return encoder.encode(value).byteLength;
}

function endPosition(text: string) {
  const lines = text.split(/\r\n|\r|\n/);
  return { line: lines.length - 1, character: lines[lines.length - 1]!.length };
}

export function websocketAddress(value: string) {
  const base = typeof location === 'undefined' ? 'http://localhost/' : location.href;
  const url = new URL(value, base);
  if (value.startsWith('/')) url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  if (!['ws:', 'wss:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== '/lsp/ws')
    throw new Error('Invalid language service address');
  if (typeof location !== 'undefined' && location.protocol === 'https:' && url.protocol !== 'wss:')
    throw new Error('Insecure language service address');
  return url.toString();
}

export function validateSession(value: unknown, binding: LanguageServiceBinding, previous?: string): LanguageServiceSession {
  if (!/^[A-Za-z_][A-Za-z0-9_.-]{0,99}$/.test(binding.sourceName) || binding.sourceName.includes('..') ||
      !record(value) || typeof value.ticket !== 'string' || !value.ticket || value.ticket.length > 16_384 ||
      typeof value.sessionId !== 'string' || !/^[a-f0-9]{32}$/.test(value.sessionId) ||
      (previous !== undefined && value.sessionId !== previous) || value.profileId !== binding.profileId ||
      value.documentUri !== `file:///workspace/${value.sessionId}/${binding.sourceName}` ||
      typeof value.webSocketUrl !== 'string' || !record(value.limits) ||
      !Number.isSafeInteger(value.limits.maxDocumentBytes) || Number(value.limits.maxDocumentBytes) < 1 ||
      Number(value.limits.maxDocumentBytes) > MAX_SOURCE_BYTES ||
      !Number.isSafeInteger(value.limits.maxMessageBytes) || Number(value.limits.maxMessageBytes) < 1024 ||
      Number(value.limits.maxMessageBytes) > MAX_FRAME_BYTES ||
      !Number.isFinite(value.authorizationLeaseSeconds) || Number(value.authorizationLeaseSeconds) <= 0 ||
      !Number.isFinite(value.renewAfterSeconds) || Number(value.renewAfterSeconds) <= 0)
    throw new Error('Invalid language service session');
  websocketAddress(value.webSocketUrl);
  return value as LanguageServiceSession;
}

/** One browser model, one isolated server session. Source never leaves this transport. */
export class LanguageServiceConnection {
  private socket?: WebSocketLike;
  private session?: LanguageServiceSession;
  private abort?: AbortController;
  private generation = 0;
  private nextId = 1;
  private pending = new Map<number, Pending>();
  private disposables: Monaco.IDisposable[] = [];
  private diagnosticTimer?: ReturnType<typeof setTimeout>;
  private pullDiagnostics = false;
  private diagnosticRunning = false;
  private changeTimer?: ReturnType<typeof setTimeout>;
  private renewTimer?: ReturnType<typeof setTimeout>;
  private leaseTimer?: ReturnType<typeof setTimeout>;
  private connectTimer?: ReturnType<typeof setTimeout>;
  private reconnectTimer?: ReturnType<typeof setTimeout>;
  private changes: ContentChange[] = [];
  private previousText: string;
  private syncedModelVersion = 0;
  private documentVersion = 0;
  private ready = false;
  private disposed = false;
  private attempts = 0;
  private renewing = false;
  private initializing = false;
  private resumeOnEdit = false;
  private queued = false;

  constructor(
    readonly model: SourceModel,
    readonly binding: LanguageServiceBinding,
    private status: (value: LanguageServiceStatusValue) => void,
    private diagnostics: (params: Json | null) => void,
    private options: TransportOptions = {},
  ) {
    this.previousText = model.getValue();
    this.disposables.push(model.onDidChangeContent((event) => this.changed(event)));
    this.disposables.push(model.onWillDispose(() => this.dispose()));
    this.connect();
  }

  private report(state: LanguageServiceStatusValue['state'], retryable = false) {
    if (!this.disposed) this.status({ state, retryable });
  }

  private connected() {
    return !this.disposed && !this.model.isDisposed() && this.ready && this.socket?.readyState === 1;
  }

  private notify(method: string, params: unknown) {
    return this.send({ jsonrpc: '2.0', method, params });
  }

  private send(message: unknown) {
    if (this.disposed || this.socket?.readyState !== 1) return false;
    const text = JSON.stringify(message);
    if (utf8Bytes(text) > (this.session?.limits.maxMessageBytes ?? MAX_FRAME_BYTES)) return false;
    try { this.socket.send(text); return true; } catch { return false; }
  }

  private async connect() {
    if (this.disposed || this.model.isDisposed()) return;
    if (utf8Bytes(this.model.getValue()) > MAX_SOURCE_BYTES) { this.resumeOnEdit = true; this.report('oversized'); return; }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { this.resumeOnEdit = true; this.report('offline', true); return; }
    const generation = ++this.generation;
    this.abort = new AbortController();
    this.report(this.attempts ? 'reconnecting' : 'connecting');
    this.connectTimer = setTimeout(() => this.failed('unavailable', true), this.options.connectTimeoutMs ?? 65_000);
    try {
      const ticket = await this.binding.createSession({ profileId: this.binding.profileId, signal: this.abort.signal });
      if (this.disposed || generation !== this.generation) return;
      const session = validateSession(ticket, this.binding);
      this.session = session;
      if (utf8Bytes(this.model.getValue()) > session.limits.maxDocumentBytes) { this.failed('oversized'); return; }
      const socket = (this.options.createWebSocket ?? ((url) => new WebSocket(url)))(websocketAddress(session.webSocketUrl));
      this.socket = socket;
      const current = () => !this.disposed && generation === this.generation && this.socket === socket;
      socket.addEventListener('open', () => { if (current()) this.send({ type: 'authenticate', ticket: session.ticket, queue: true }); });
      socket.addEventListener('message', (event) => { if (current()) this.message((event as MessageEvent).data); });
      socket.addEventListener('error', () => { if (current()) this.failed('unavailable', true); });
      socket.addEventListener('close', (event) => {
        if (!current()) return;
        const code = (event as CloseEvent).code;
        this.failed(code === 1008 || code === 4401 || code === 4403 ? 'denied' : 'unavailable', ![1008, 4401, 4403].includes(code));
      });
    } catch (error) {
      if (this.disposed || generation !== this.generation) return;
      const value = error as { status?: number; code?: string };
      const unsupported = value?.code === 'language_service_profile_unsupported' || value?.code === 'language_service_profile_unavailable';
      const denied = value?.status === 401 || value?.status === 403;
      this.failed(unsupported ? 'unsupported' : denied ? 'denied' : 'unavailable', !unsupported && !denied && value?.code !== 'language_service_disabled');
    }
  }

  private message(raw: unknown) {
    if (typeof raw !== 'string' || utf8Bytes(raw) > (this.session?.limits.maxMessageBytes ?? MAX_FRAME_BYTES)) { this.failed('unavailable'); return; }
    let message: unknown;
    try { message = JSON.parse(raw); } catch { this.failed('unavailable'); return; }
    if (!record(message)) return;
    if (message.type === 'queued') {
      if (!this.session || this.ready || this.initializing || message.sessionId !== this.session.sessionId ||
          typeof message.position !== 'number' || !Number.isSafeInteger(message.position) || message.position < 1) {
        this.failed('unavailable'); return;
      }
      if (!this.queued) {
        clearTimeout(this.connectTimer);
        this.queued = true;
        this.scheduleRenew(message);
        if (!this.queued) return;
      }
      this.status({ state: 'queued', retryable: false, position: message.position,
        estimateSeconds: typeof message.estimateSeconds === 'number' && Number.isSafeInteger(message.estimateSeconds) &&
          message.estimateSeconds >= 0 ? message.estimateSeconds : undefined });
      return;
    }
    if (message.type === 'ready') {
      if (this.queued) {
        this.queued = false;
        this.report('connecting');
        this.connectTimer = setTimeout(() => this.failed('unavailable', true), this.options.connectTimeoutMs ?? 65_000);
      }
      void this.initialize(message); return;
    }
    if (message.type === 'renewed') {
      if (message.sessionId !== this.session?.sessionId || !this.renewing) { this.failed('denied'); return; }
      this.renewing = false; this.scheduleRenew(message); return;
    }
    if (message.type === 'error') { this.failed('unavailable'); return; }
    if (message.type === 'unavailable') {
      const reason = message.reason;
      switch (reason) {
        case 'reclaimed': this.failed('reclaimed'); break;
        case 'session_expired': this.failed('expired'); break;
        case 'queue_timeout': this.failed('queueTimeout'); break;
        case 'account_capacity': this.failed('accountCapacity'); break;
        case 'authorization_expired':
        case 'idle': this.failed('idle'); break;
        case 'profile_unavailable': this.failed('unsupported'); break;
        default: this.failed('unavailable');
      }
      return;
    }
    if (message.jsonrpc !== '2.0') return;
    if (typeof message.method === 'string') {
      if (message.id !== undefined) {
        // No browser-side executeCommand, file reads, edits, or server callbacks.
        this.send({ jsonrpc: '2.0', id: message.id, error: { code: -32601, message: 'Unsupported client request' } });
      } else if (message.method === 'zoj/diagnosticsRefresh') {
        this.scheduleDiagnostics();
      } else if (message.method === 'textDocument/publishDiagnostics' && this.connected() && record(message.params)) {
        const params = message.params;
        if (params.uri === this.session?.documentUri && params.version === this.documentVersion &&
            Number.isSafeInteger(params.version) && this.changes.length === 0 && this.model.getVersionId() === this.syncedModelVersion)
          this.diagnostics(params);
      }
      return;
    }
    if (typeof message.id !== 'number') return;
    const pending = this.pending.get(message.id);
    if (!pending) return;
    this.pending.delete(message.id); clearTimeout(pending.timer); pending.cancel?.dispose();
    pending.resolve(message.error === undefined ? message.result : undefined);
  }

  private async initialize(control: Json) {
    const session = this.session;
    const generation = this.generation;
    if (!session || this.documentVersion || this.initializing || control.sessionId !== session.sessionId ||
        control.profileId !== session.profileId || control.documentUri !== session.documentUri) {
      this.failed('denied'); return;
    }
    this.initializing = true;
    this.scheduleRenew(control);
    if (this.disposed || generation !== this.generation) return;
    const result = await this.rpc('initialize', {
      processId: null,
      clientInfo: { name: 'ZOJ code editor', version: '1.2.0' },
      rootUri: session.documentUri.slice(0, session.documentUri.lastIndexOf('/')),
      capabilities: {
        general: { positionEncodings: ['utf-16'] },
        textDocument: {
          synchronization: { dynamicRegistration: false, didSave: false },
          publishDiagnostics: { versionSupport: true },
          diagnostic: { dynamicRegistration: false, relatedDocumentSupport: false },
          completion: { dynamicRegistration: false, completionItem: { snippetSupport: false, documentationFormat: ['plaintext'] } },
          hover: { dynamicRegistration: false, contentFormat: ['plaintext'] },
          signatureHelp: { dynamicRegistration: false, signatureInformation: { documentationFormat: ['plaintext'], parameterInformation: { labelOffsetSupport: true } } },
        },
        workspace: { configuration: false, applyEdit: false, workspaceFolders: false },
        window: { workDoneProgress: false },
      },
    });
    if (this.disposed || generation !== this.generation) return;
    if (!record(result) || !record(result.capabilities) ||
        (result.capabilities.positionEncoding !== undefined && result.capabilities.positionEncoding !== 'utf-16')) {
      this.failed('unavailable'); return;
    }
    if (utf8Bytes(this.model.getValue()) > session.limits.maxDocumentBytes) { this.failed('oversized'); return; }
    clearTimeout(this.connectTimer);
    this.documentVersion = 1;
    this.syncedModelVersion = this.model.getVersionId();
    this.previousText = this.model.getValue(); this.changes = [];
    if (!this.notify('initialized', {}) || !this.notify('textDocument/didOpen', { textDocument: { uri: session.documentUri, languageId: this.binding.languageId,
      version: this.documentVersion, text: this.previousText } })) { this.failed('oversized'); return; }
    this.ready = true; this.attempts = 0; this.report('ready');
    this.pullDiagnostics = Boolean(result.capabilities.diagnosticProvider);
    this.scheduleDiagnostics();
  }

  private scheduleRenew(control: Json) {
    clearTimeout(this.renewTimer); clearTimeout(this.leaseTimer);
    const remaining = Number(control.authorizationLeaseSeconds);
    const expiresAt = Number(control.authorizationExpiresAt);
    const expiryRemaining = Number.isFinite(expiresAt) ? expiresAt * 1000 - Date.now() : remaining * 1000;
    const leaseMs = Math.min(remaining * 1000, expiryRemaining, 60_000);
    if (!Number.isFinite(leaseMs) || leaseMs < 1000) { this.failed('idle'); return; }
    const renewMs = Math.min(Number(control.renewAfterSeconds) * 1000 || 30_000, leaseMs / 2, 30_000);
    this.leaseTimer = setTimeout(() => this.failed('idle'), leaseMs);
    this.renewTimer = setTimeout(() => void this.renew(), Math.max(100, renewMs));
  }

  private async renew() {
    if (this.disposed || !this.session || !this.socket || this.renewing) return;
    this.renewing = true;
    const generation = this.generation, previous = this.session;
    try {
      const ticket = await this.binding.createSession({ profileId: this.binding.profileId, sessionId: previous.sessionId, signal: this.abort!.signal });
      if (this.disposed || generation !== this.generation) return;
      const session = validateSession(ticket, this.binding, previous.sessionId);
      if (session.documentUri !== previous.documentUri || websocketAddress(session.webSocketUrl) !== websocketAddress(previous.webSocketUrl))
        throw new Error('Language service renewal changed its scope');
      // Keep no copy of renewed bearer material beyond the authentication frame.
      if (!this.send({ type: 'renew', ticket: session.ticket })) this.failed('denied');
    } catch (error) {
      if (!this.disposed && generation === this.generation) {
        const status = (error as { status?: number })?.status;
        this.failed(status === 401 || status === 403 ? 'denied' : 'idle');
      }
    }
  }

  private changed(event: Monaco.editor.IModelContentChangedEvent) {
    if (this.disposed) return;
    this.diagnostics(null);
    clearTimeout(this.diagnosticTimer);
    const next = this.model.getValue();
    const size = utf8Bytes(next);
    if (size > (this.session?.limits.maxDocumentBytes ?? MAX_SOURCE_BYTES)) {
      this.previousText = next; this.failed('oversized'); return;
    }
    if (!this.ready) {
      this.previousText = next;
      if (this.resumeOnEdit && !this.socket && !this.abort && !this.reconnectTimer) this.retry();
      return;
    }
    if (event.isFlush || this.changes.length + event.changes.length > MAX_CHANGES) {
      // One explicit replacement range is still incremental LSP, without truncation.
      this.flush();
      this.changes = [{ range: { start: { line: 0, character: 0 }, end: endPosition(this.previousText) }, text: next }];
    } else {
      this.changes.push(...[...event.changes].sort((a, b) => b.rangeOffset - a.rangeOffset).map((change) => ({
        range: { start: { line: change.range.startLineNumber - 1, character: change.range.startColumn - 1 },
          end: { line: change.range.endLineNumber - 1, character: change.range.endColumn - 1 } }, text: change.text,
      })));
    }
    this.previousText = next;
    clearTimeout(this.changeTimer);
    this.changeTimer = setTimeout(() => this.flush(), this.options.changeDebounceMs ?? 120);
  }

  private flush() {
    clearTimeout(this.changeTimer);
    if (!this.connected() || !this.changes.length || !this.session) return;
    const changes = this.changes; this.changes = [];
    this.documentVersion += 1; this.syncedModelVersion = this.model.getVersionId();
    if (!this.notify('textDocument/didChange', { textDocument: { uri: this.session.documentUri, version: this.documentVersion }, contentChanges: changes }))
      this.failed('unavailable');
    this.scheduleDiagnostics();
  }

  private scheduleDiagnostics() {
    clearTimeout(this.diagnosticTimer);
    if (!this.pullDiagnostics || !this.connected()) return;
    this.diagnosticTimer = setTimeout(() => void this.refreshDiagnostics(), 350);
  }

  private async refreshDiagnostics() {
    if (!this.connected() || this.diagnosticRunning) { this.scheduleDiagnostics(); return; }
    const generation = this.generation, version = this.documentVersion;
    this.diagnosticRunning = true;
    try {
      const result = await this.request('textDocument/diagnostic', {});
      if (generation === this.generation && version === this.documentVersion && this.changes.length === 0 && record(result) && result.kind === 'full' && Array.isArray(result.items))
        this.diagnostics({ uri: this.session?.documentUri, version, diagnostics: result.items });
    } finally {
      if (generation === this.generation) { this.diagnosticRunning = false; if (version !== this.documentVersion) this.scheduleDiagnostics(); }
    }
  }

  /** Capture the current model version so a late completion can never edit newer text. */
  async request(method: string, params: Json, token?: Monaco.CancellationToken) {
    if (!this.connected() || token?.isCancellationRequested) return undefined;
    this.flush();
    if (!this.connected()) return undefined;
    const generation = this.generation, version = this.model.getVersionId();
    const result = await this.rpc(method, method === 'completionItem/resolve' ? params : { ...params, textDocument: { uri: this.session!.documentUri } }, token);
    return !this.disposed && this.connected() && generation === this.generation && version === this.model.getVersionId() ? result : undefined;
  }

  private rpc(method: string, params: unknown, token?: Monaco.CancellationToken): Promise<unknown> {
    if (this.disposed || this.socket?.readyState !== 1 || this.pending.size >= MAX_PENDING || token?.isCancellationRequested)
      return Promise.resolve(undefined);
    const id = this.nextId++;
    return new Promise((resolve) => {
      const finish = () => {
        const value = this.pending.get(id); if (!value) return;
        this.pending.delete(id); clearTimeout(value.timer); value.cancel?.dispose(); resolve(undefined);
      };
      const pending: Pending = { resolve, timer: setTimeout(() => { this.notify('$/cancelRequest', { id }); finish(); }, this.options.requestTimeoutMs ?? (method === 'initialize' ? 60_000 : method === 'textDocument/diagnostic' ? 25_000 : 10_000)) };
      this.pending.set(id, pending);
      if (token) pending.cancel = token.onCancellationRequested(() => { this.notify('$/cancelRequest', { id }); finish(); });
      if (!this.send({ jsonrpc: '2.0', id, method, params })) finish();
    });
  }

  private close() {
    this.generation += 1;
    this.abort?.abort(); this.abort = undefined;
    clearTimeout(this.diagnosticTimer); this.pullDiagnostics = false; this.diagnosticRunning = false;
    clearTimeout(this.changeTimer); clearTimeout(this.renewTimer); clearTimeout(this.leaseTimer); clearTimeout(this.connectTimer);
    clearTimeout(this.reconnectTimer); this.reconnectTimer = undefined;
    this.queued = false; this.ready = false; this.documentVersion = 0; this.changes = []; this.renewing = false; this.initializing = false;
    for (const pending of this.pending.values()) { clearTimeout(pending.timer); pending.cancel?.dispose(); pending.resolve(undefined); }
    this.pending.clear();
    const socket = this.socket; this.socket = undefined;
    try { socket?.close(1000, 'Editor session ended'); } catch { /* Text editing remains local. */ }
    this.session = undefined; this.diagnostics(null);
  }

  private failed(state: LanguageServiceStatusValue['state'], reconnect = false) {
    if (this.disposed) return;
    this.close();
    this.resumeOnEdit = ['oversized', 'offline', 'idle', 'reclaimed', 'expired'].includes(state);
    this.report(state, reconnect || this.resumeOnEdit || ['unavailable', 'queueTimeout', 'accountCapacity'].includes(state));
    if (reconnect && this.attempts < 3 && !this.reconnectTimer && (typeof document === 'undefined' || document.visibilityState !== 'hidden')) {
      this.attempts += 1;
      this.reconnectTimer = setTimeout(() => { this.reconnectTimer = undefined; this.connect(); }, (this.options.reconnectDelayMs ?? 1500) * this.attempts);
    }
  }

  retry() {
    if (this.disposed) return;
    clearTimeout(this.reconnectTimer); this.reconnectTimer = undefined;
    this.close(); this.attempts = 0; this.connect();
  }

  documentUri() { return this.session?.documentUri; }

  dispose() {
    if (this.disposed) return;
    if (this.ready && this.session) this.notify('textDocument/didClose', { textDocument: { uri: this.session.documentUri } });
    this.close(); this.disposed = true;
    clearTimeout(this.reconnectTimer); this.reconnectTimer = undefined;
    for (const disposable of this.disposables) disposable.dispose();
    this.disposables = [];
  }
}

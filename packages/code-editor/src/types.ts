import type * as Monaco from 'monaco-editor';

export type MonacoApi = typeof Monaco;
export type CodeEditorInstance = Monaco.editor.IStandaloneCodeEditor;
export type SourceModel = Monaco.editor.ITextModel;

export type LanguageServiceSession = {
  ticket: string;
  sessionId: string;
  webSocketUrl: string;
  documentUri: string;
  profileId: string;
  authorizationLeaseSeconds: number;
  renewAfterSeconds: number;
  limits: { maxDocumentBytes: number; maxMessageBytes: number };
};

export type LanguageServiceBinding = {
  /** Opaque account/session identity, never a bearer token or email. */
  identity: string;
  contextKey: string;
  profileId: string;
  languageId: string;
  sourceName: string;
  createSession: (request: {
    profileId: string;
    sessionId?: string;
    signal: AbortSignal;
  }) => Promise<LanguageServiceSession>;
};

export type LanguageServiceState =
  | 'connecting'
  | 'ready'
  | 'reconnecting'
  | 'unavailable'
  | 'unsupported'
  | 'denied'
  | 'oversized'
  | 'queued'
  | 'reclaimed'
  | 'expired'
  | 'queueTimeout'
  | 'accountCapacity'
  | 'idle'
  | 'offline';

export type LanguageServiceStatusValue = {
  state: LanguageServiceState;
  retryable: boolean;
  position?: number;
  estimateSeconds?: number;
};

export type WebSocketLike = Pick<
  WebSocket,
  'readyState' | 'send' | 'close' | 'addEventListener' | 'removeEventListener'
>;

export type TransportOptions = {
  createWebSocket?: (url: string) => WebSocketLike;
  requestTimeoutMs?: number;
  connectTimeoutMs?: number;
  changeDebounceMs?: number;
  reconnectDelayMs?: number;
};

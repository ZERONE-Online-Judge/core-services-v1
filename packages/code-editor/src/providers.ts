import type * as Monaco from 'monaco-editor';
import { LanguageServiceConnection, record } from './connection';
import type { CodeEditorInstance, LanguageServiceBinding, LanguageServiceStatusValue, MonacoApi, SourceModel, TransportOptions } from './types';

type Json = Record<string, unknown>;
type Registry = { clients: Map<SourceModel, LanguageServiceConnection>; languages: Map<string, { count: number; dispose: () => void }> };
const registries = new WeakMap<MonacoApi, Registry>();
const completionBindings = new WeakMap<Monaco.languages.CompletionItem, {
  client: LanguageServiceConnection; model: SourceModel; at: Monaco.Position; version: number; raw: Json;
}>();

export function safeMarkdown(value: unknown): Monaco.IMarkdownString | undefined {
  let text = '';
  if (typeof value === 'string') text = value;
  else if (record(value) && typeof value.value === 'string') text = value.value;
  if (!text) return undefined;
  // Language servers analyze untrusted student text. Render documentation as
  // plain Markdown text, never executable links, remote images, HTML or commands.
  return { value: text.slice(0, 32_768).replace(/[\\`*_{}\[\]()#+.!<>~-]/g, '\\$&'), isTrusted: false, supportHtml: false };
}

function position(value: Monaco.Position) {
  return { line: value.lineNumber - 1, character: value.column - 1 };
}

export function modelRange(value: unknown, model: SourceModel): Monaco.IRange | undefined {
  if (!record(value) || !record(value.start) || !record(value.end)) return undefined;
  const { start, end } = value;
  for (const item of [start, end]) {
    if (!Number.isSafeInteger(item.line) || !Number.isSafeInteger(item.character) ||
        Number(item.line) < 0 || Number(item.line) >= model.getLineCount() || Number(item.character) < 0 ||
        Number(item.character) >= model.getLineMaxColumn(Number(item.line) + 1)) return undefined;
  }
  const sl = Number(start.line), sc = Number(start.character), el = Number(end.line), ec = Number(end.character);
  if (el < sl || (sl === el && ec < sc)) return undefined;
  return { startLineNumber: sl + 1, startColumn: sc + 1, endLineNumber: el + 1, endColumn: ec + 1 };
}

const completionKinds = ['Text', 'Method', 'Function', 'Constructor', 'Field', 'Variable', 'Class', 'Interface', 'Module', 'Property', 'Unit', 'Value', 'Enum', 'Keyword', 'Snippet', 'Color', 'File', 'Reference', 'Folder', 'EnumMember', 'Constant', 'Struct', 'Event', 'Operator', 'TypeParameter'] as const;

/** Completion inserts a symbol, never a sample program or argument declaration. */
export function completionInsertion(item: Json): string | undefined {
  if (item.kind === 15 || typeof item.label !== 'string') return undefined;
  const edit = record(item.textEdit) ? item.textEdit : undefined;
  const text = edit && typeof edit.newText === 'string' ? edit.newText
    : typeof item.insertText === 'string' ? item.insertText : item.label;
  if (text.length > 131_072) return undefined;
  const callable = item.kind === 2 || item.kind === 3 || item.kind === 4;
  if (callable) {
    // Server snippets may carry C parameter types (e.g. scanf's format), Java
    // argument names or a complete example. Keep only the selected callable.
    for (const value of [item.filterText, text, item.label]) {
      if (typeof value !== 'string') continue;
      const name = value.split('(', 1)[0].trim();
      if (/^(?:r#)?[\p{ID_Start}_$@][\p{ID_Continue}$@]*(?:(?:\.|::)(?:r#)?[\p{ID_Start}_$@][\p{ID_Continue}$@]*)*!?$/u.test(name)) return name;
    }
    return undefined;
  }
  // A server that ignores snippetSupport=false must still not paste placeholders
  // or multi-line example templates into a participant's source.
  if (text === '' && record(item.data)) {
    const fallback = typeof item.filterText === 'string' ? item.filterText : item.label;
    return /^[\p{ID_Start}_$@][\p{ID_Continue}$@]*!?$/u.test(fallback) ? fallback : undefined;
  }
  if (item.insertTextFormat === 2 || /[\r\n]|\$(?:\{|[0-9])/.test(text)) return undefined;
  return text;
}

function completions(api: MonacoApi, model: SourceModel, at: Monaco.Position, value: unknown, client?: LanguageServiceConnection): Monaco.languages.CompletionList | undefined {
  const items = Array.isArray(value) ? value : record(value) && Array.isArray(value.items) ? value.items : undefined;
  if (!items) return undefined;
  const word = model.getWordUntilPosition(at);
  const fallback = { startLineNumber: at.lineNumber, endLineNumber: at.lineNumber, startColumn: word.startColumn, endColumn: word.endColumn };
  const suggestions: Monaco.languages.CompletionItem[] = [];
  for (const item of items.slice(0, 256)) {
    if (!record(item) || typeof item.label !== 'string' || item.label.length > 4096) continue;
    const edit = record(item.textEdit) ? item.textEdit : undefined;
    const insertText = completionInsertion(item);
    if (insertText === undefined) continue;
    let range: Monaco.IRange | Monaco.languages.CompletionItemRanges = fallback;
    if (edit && !(edit.newText === '' && record(item.data))) {
      if (edit.range !== undefined) {
        const converted = modelRange(edit.range, model); if (!converted) continue; range = converted;
      } else {
        const insert = modelRange(edit.insert, model), replace = modelRange(edit.replace, model);
        if (!insert || !replace) continue; range = { insert, replace };
      }
    }
    const kindName = completionKinds[Number(item.kind) - 1] ?? 'Text';
    const suggestion: Monaco.languages.CompletionItem = { label: item.label, kind: api.languages.CompletionItemKind[kindName], insertText, range };
    if (typeof item.detail === 'string') suggestion.detail = item.detail.slice(0, 8192);
    if (typeof item.filterText === 'string') suggestion.filterText = item.filterText.slice(0, 4096);
    if (typeof item.sortText === 'string') suggestion.sortText = item.sortText.slice(0, 4096);
    suggestion.documentation = safeMarkdown(item.documentation);
    if (Array.isArray(item.additionalTextEdits)) {
      const edits = item.additionalTextEdits.slice(0, 32).flatMap((extra) => {
        if (!record(extra) || typeof extra.newText !== 'string' || extra.newText.length > 131_072) return [];
        const range = modelRange(extra.range, model); return range ? [{ range, text: extra.newText }] : [];
      });
      suggestion.additionalTextEdits = edits;
    }
    // Intentionally omit command/data/URI and any server-provided executable action.
    if (client) completionBindings.set(suggestion, { client, model, at, version: model.getVersionId(), raw: item });
    suggestions.push(suggestion);
  }
  return { suggestions, incomplete: record(value) && value.isIncomplete === true };
}

function register(api: MonacoApi, registry: Registry, language: string) {
  const existing = registry.languages.get(language);
  if (existing) { existing.count += 1; return; }
  const lookup = (model: SourceModel) => registry.clients.get(model);
  const providers: Monaco.IDisposable[] = [];
  // Python block headers end in a colon. Don't open a keyword list there.
  const triggerCharacters = ['.', '>', '/', '"', "'"];
  if (language !== 'python') triggerCharacters.push(':');
  providers.push(api.languages.registerCompletionItemProvider(language, {
    triggerCharacters,
    async provideCompletionItems(model, at, context, token) {
      const client = lookup(model); if (!client) return undefined;
      const result = await client.request('textDocument/completion', { position: position(at), context: {
        triggerKind: context.triggerKind === 0 ? 1 : context.triggerKind === 1 ? 2 : 3,
        ...(context.triggerCharacter ? { triggerCharacter: context.triggerCharacter } : {}),
      } }, token);
      return completions(api, model, at, result, client);
    },
    async resolveCompletionItem(item, token) {
      const binding = completionBindings.get(item);
      if (!binding || binding.model.isDisposed() || binding.model.getVersionId() !== binding.version || lookup(binding.model) !== binding.client) return item;
      const result = await binding.client.request('completionItem/resolve', binding.raw, token);
      if (!record(result) || binding.model.isDisposed() || binding.model.getVersionId() !== binding.version || lookup(binding.model) !== binding.client) return item;
      const converted = completions(api, binding.model, binding.at, [{ ...binding.raw, ...result }], binding.client)?.suggestions[0];
      return converted ? { ...item, ...converted } : item;
    },
  }));
  providers.push(api.languages.registerHoverProvider(language, {
    async provideHover(model, at, token) {
      const result = await lookup(model)?.request('textDocument/hover', { position: position(at) }, token);
      if (!record(result)) return undefined;
      const raw = Array.isArray(result.contents) ? result.contents : [result.contents];
      const contents = raw.slice(0, 20).map(safeMarkdown).filter((item): item is Monaco.IMarkdownString => Boolean(item));
      return contents.length ? { contents, range: modelRange(result.range, model) } : undefined;
    },
  }));
  providers.push(api.languages.registerDefinitionProvider(language, {
    async provideDefinition(model, at, token) {
      const client = lookup(model); if (!client) return undefined;
      const result = await client.request('textDocument/definition', { position: position(at) }, token);
      const items = Array.isArray(result) ? result : result ? [result] : [];
      return items.slice(0, 32).flatMap((item) => {
        if (!record(item) || (item.uri ?? item.targetUri) !== client.documentUri()) return [];
        const range = modelRange(item.range ?? item.targetSelectionRange ?? item.targetRange, model);
        return range ? [{ uri: model.uri, range }] : [];
      });
    },
  }));
  providers.push(api.languages.registerSignatureHelpProvider(language, {
    signatureHelpTriggerCharacters: ['(', ','], signatureHelpRetriggerCharacters: [',', ')'],
    async provideSignatureHelp(model, at, token) {
      const result = await lookup(model)?.request('textDocument/signatureHelp', { position: position(at) }, token);
      if (!record(result) || !Array.isArray(result.signatures)) return undefined;
      const signatures = result.signatures.slice(0, 32).flatMap((item) => {
        if (!record(item) || typeof item.label !== 'string' || item.label.length > 16_384) return [];
        const parameters: Monaco.languages.ParameterInformation[] = [];
        if (Array.isArray(item.parameters)) for (const parameter of item.parameters.slice(0, 64)) {
          if (!record(parameter)) continue;
          const label = parameter.label;
          if (typeof label === 'string' || (Array.isArray(label) && label.length === 2 && label.every(Number.isSafeInteger) && Number(label[0]) >= 0 && Number(label[1]) >= Number(label[0]) && Number(label[1]) <= item.label.length))
            parameters.push({ label: typeof label === 'string' ? label : [Number(label[0]), Number(label[1])], documentation: safeMarkdown(parameter.documentation) });
        }
        return [{ label: item.label.slice(0, 16_384), documentation: safeMarkdown(item.documentation), parameters }];
      });
      if (!signatures.length) return undefined;
      return { value: { signatures, activeSignature: Number.isSafeInteger(result.activeSignature) ? Math.max(0, Math.min(Number(result.activeSignature), signatures.length - 1)) : 0,
        activeParameter: Number.isSafeInteger(result.activeParameter) ? Math.max(0, Math.min(Number(result.activeParameter), 63)) : 0 }, dispose() {} };
    },
  }));
  registry.languages.set(language, { count: 1, dispose: () => providers.forEach((provider) => provider.dispose()) });
}

export function attachLanguageService(
  api: MonacoApi,
  editor: CodeEditorInstance,
  binding: LanguageServiceBinding,
  onStatus: (value: LanguageServiceStatusValue) => void,
  options: TransportOptions = {},
) {
  const model = editor.getModel();
  if (!model || model.isDisposed()) return { dispose() {}, retry() {} };
  const registry = registries.get(api) ?? { clients: new Map(), languages: new Map() };
  registries.set(api, registry);
  const owner = 'zoj-language-service-' + Math.random().toString(36).slice(2);
  const client = new LanguageServiceConnection(model, binding, onStatus, (params) => {
    if (model.isDisposed()) return;
    const markers: Monaco.editor.IMarkerData[] = [];
    if (params && Array.isArray(params.diagnostics)) for (const item of params.diagnostics.slice(0, 256)) {
      if (!record(item) || typeof item.message !== 'string') continue;
      const range = modelRange(item.range, model); if (!range) continue;
      const severity = item.severity === 1 ? api.MarkerSeverity.Error : item.severity === 2 ? api.MarkerSeverity.Warning : item.severity === 4 ? api.MarkerSeverity.Hint : api.MarkerSeverity.Info;
      markers.push({ ...range, severity, message: item.message.slice(0, 16_384), source: '자동완성', ...(typeof item.code === 'string' || typeof item.code === 'number' ? { code: String(item.code).slice(0, 256) } : {}) });
    }
    api.editor.setModelMarkers(model, owner, markers);
  }, options);
  registry.clients.set(model, client); register(api, registry, binding.languageId);
  let disposed = false;
  const dispose = () => {
    if (disposed) return; disposed = true;
    client.dispose(); registry.clients.delete(model);
    const language = registry.languages.get(binding.languageId);
    if (language && --language.count === 0) { language.dispose(); registry.languages.delete(binding.languageId); }
    modelListener.dispose();
  };
  // Stop before React can attach a different principal/problem model to this editor.
  const modelListener = editor.onDidChangeModel(dispose);
  return { dispose, retry: () => client.retry() };
}

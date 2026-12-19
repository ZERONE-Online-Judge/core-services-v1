import type * as Monaco from 'monaco-editor/esm/vs/editor/editor.api.js';
type MonacoApi = typeof Monaco;

export const submissionTheme = 'zoj-code-dark';
const languages = ['c', 'cpp', 'java', 'kotlin', 'python', 'javascript', 'typescript', 'csharp', 'go', 'rust'];
const palette = {
  zojVariable: '9CDCFE', zojFunction: 'FFE09B', zojLibrary: '48D6C3',
  zojType: '6DD6FC', zojConstant: 'FFAB73', zojField: 'C4AEFC', zojFlow: 'DF9AE9',
};
const kinds = Object.keys(palette) as (keyof typeof palette)[];
const flow = new Set('if elif else for in while do return break continue switch case default match when goto try catch except finally throw throws raise yield await defer select loop'.split(' '));
const typeWords = new Set('auto bool boolean byte char double float int long short signed unsigned string void var let val const uint usize i32 i64 u32 u64 float32 float64 int32 int64'.split(' '));
const cppTypes = new Set('vector deque queue stack priority_queue set multiset map multimap unordered_map unordered_set array tuple pair size_t int64_t uint64_t string string_view bitset list iterator'.split(' '));
const installed = new WeakSet<MonacoApi>();
type Lexeme = { offset: number; type: string };

// Use Monaco's language tokenizer first so multiline comments, escaped
// strings, raw strings and interpolated expressions keep their own scopes.
// Symbol hints are local to one document and never request an LSP session.
export function highlightTokens(language: string, lines: string[], tokens: Lexeme[][]) {
  const modules = new Set<string>();
  const types = new Set<string>();
  const functions = new Set<string>();
  const data: number[] = [];
  let lastLine = 0, lastStart = 0;
  function emit(line: number, start: number, size: number, kind: keyof typeof palette) {
    data.push(line - lastLine, line === lastLine ? start - lastStart : start, size, kinds.indexOf(kind), 0);
    lastLine = line;
    lastStart = start;
  }
  for (let line = 0; line < tokens.length; line++) {
    const text = lines[line];
    const row = tokens[line];
    const imports = /^\s*(?:(?:pub|static)\s+)?(?:import|from|using|use|package|namespace)\s+/.test(text);
    let previous = '';
    for (let i = 0; i < row.length; i++) {
      const { offset, type } = row[i];
      const end = row[i+1]?.offset ?? text.length;
      const word = text.slice(offset, end);
      if (!word.trim() || type.startsWith('comment')) continue;
      const keyword = type.startsWith('keyword');
      if (type.startsWith('string.include') ||
          (type.startsWith('string') && (imports || (language === 'javascript' && previous === '(' && /require\s*\(\s*$/.test(text.slice(0, offset)))))) {
        emit(line, offset, word.length, 'zojLibrary');
      } else if (keyword && flow.has(word)) {
        emit(line, offset, word.length, 'zojFlow');
      } else if (keyword && typeWords.has(word)) {
        emit(line, offset, word.length, 'zojType');
      } else if (/^(?:identifier|type\.identifier|namespace)(?:\.|$)/.test(type) && /^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(word)) {
        const after = text.slice(end).trimStart();
        const typeName = /^(?:class|interface|struct|enum|trait|type|new|record)$/.test(previous);
        if (typeName) types.add(word);
        if (/^(?:def|fn|fun|func|function)$/.test(previous)) functions.add(word);
        if (imports && (!/^[A-Z]/.test(word) || language === 'python')) modules.add(word);
        const call = /^(?:!|<[^<>()=;]{1,100}>)?\s*\(/.test(after);
        const kind =
          typeName || types.has(word) || (language === 'cpp' && cppTypes.has(word) && !call) ? 'zojType' :
          functions.has(word) || call ? 'zojFunction' :
          modules.has(word) || after.startsWith('::') || word === 'std' ||
            (after.startsWith('.') && /^(?:System|Console|Math|console|JSON|fmt|os|sys)$/.test(word)) ? 'zojLibrary' :
          /^[A-Z][A-Z0-9_]*$/.test(word) || previous === '#define' ? 'zojConstant' :
          previous === '.' || previous === '->' ? 'zojField' :
          /^[A-Z]/.test(word) || type.startsWith('type.') ? 'zojType' : 'zojVariable';
        emit(line, offset, word.length, kind);
      }
      previous = word;
    }
  }
  return new Uint32Array(data);
}

export function installSubmissionHighlighting(monaco: MonacoApi) {
  if (installed.has(monaco)) return;
  installed.add(monaco);
  monaco.editor.defineTheme(submissionTheme, {
    base: 'vs-dark', inherit: true, colors: {},
    rules: [
      { token: 'keyword', foreground: '78ADFF' },
      { token: 'keyword.directive', foreground: 'DF9AE9' },
      { token: 'identifier', foreground: palette.zojVariable },
      { token: 'type.identifier', foreground: palette.zojType },
      { token: 'string', foreground: 'F2B28C' },
      { token: 'string.include', foreground: palette.zojLibrary },
      { token: 'number', foreground: 'B6D99B' },
      { token: 'comment', foreground: '88AF79', fontStyle: 'italic' },
      ...kinds.map(token => ({ token, foreground: palette[token] })),
    ],
  });
  monaco.languages.registerDocumentSemanticTokensProvider(languages, {
    getLegend: () => ({ tokenTypes: kinds, tokenModifiers: [] }),
    async provideDocumentSemanticTokens(model, _old, cancel) {
      // Let Monaco do just the regular syntax coloring for very large files.
      if (cancel.isCancellationRequested || model.getValueLength() > 128 * 1024 || model.getLineCount() > 4000) return null;
      const language = model.getLanguageId(), version = model.getVersionId();
      // The basic language modules are lazy. Await the tokenizer before the first pass.
      await monaco.editor.colorize('', language, {});
      if (cancel.isCancellationRequested || model.isDisposed() ||
          model.getLanguageId() !== language || model.getVersionId() !== version) return null;
      const lines = model.getLinesContent();
      if (lines.some(line => line.length > 2000)) return null;
      return { data: highlightTokens(language, lines, monaco.editor.tokenize(model.getValue(), language)) };
    },
    releaseDocumentSemanticTokens() {},
  });
}

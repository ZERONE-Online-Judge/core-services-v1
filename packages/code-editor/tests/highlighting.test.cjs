const { test } = require('node:test');
const assert = require('node:assert/strict');
const { installSubmissionHighlighting } = require('../dist/cjs/index.js');

test('local tokens distinguish imports, function calls, variables and keywords without touching comments or other documents', async () => {
  let provider, calls = 0;
  const monaco = {
    editor: {
      defineTheme() {},
      colorize: async () => '',
      tokenize: (text) => text.split('\n').map(line => {
        if (line.startsWith('//')) return [{offset:0, type:'comment.cpp'}];
        if (line.startsWith('"')) return [{offset:0, type:'string.cpp'}];
        return [...line.matchAll(/\w+|\s+|::|./g)].map(([word],i,items) => ({
          offset:items[i].index,
          type: ['import','return'].includes(word) ? 'keyword' : /^\w/.test(word) ? 'identifier' : ''
        }));
      }),
    },
    languages: { registerDocumentSemanticTokensProvider(ids, p) { calls++; provider = p; assert.ok(ids.includes('c')); } },
  };
  installSubmissionHighlighting(monaco);
  installSubmissionHighlighting(monaco);
  assert.equal(calls, 1);
  async function color(value) {
    const lines = value.split('\n');
    const model = {getLanguageId:()=> 'python', getLinesContent:()=>lines, getValueLength:()=>value.length,
      getValue:()=>value, getLineCount:()=>lines.length, isDisposed:()=>false, getVersionId:()=>1};
    const {data} = await provider.provideDocumentSemanticTokens(model,null,{isCancellationRequested:false});
    let line = 0, offset = 0;
    const items = [];
    for (let i=0; i<data.length; i+=5) {
      line += data[i];
      offset = (data[i] ? 0 : offset) + data[i+1];
      items.push([lines[line].slice(offset,offset+data[i+2]), provider.getLegend().tokenTypes[data[i+3]]]);
    }
    return items;
  }
  assert.deepEqual(await color('import math\nreturn math.sqrt(value)\n// ignored()\n"hello()"'), [
    ['math','zojLibrary'],['return','zojFlow'],['math','zojLibrary'],['sqrt','zojFunction'],['value','zojVariable'],
  ]);
  assert.deepEqual(await color('math'), [['math','zojVariable']]);
});

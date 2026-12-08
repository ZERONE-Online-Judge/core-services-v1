const { test } = require('node:test');
const assert = require('node:assert/strict');
const { completionInsertion } = require('../dist/cjs/index.js');

test('scanf completion inserts the symbol, not the displayed parameter declaration', () => {
  assert.equal(completionInsertion({ kind: 3, label: 'scanf(const char *__restrict _Nonnull format, ...)',
    filterText: 'scanf', insertTextFormat: 2, textEdit: { newText: 'scanf(${1:const char *__restrict _Nonnull format}, ${2:...})$0' } }), 'scanf');
});

test('function arguments stay in signature help rather than inserted snippets', () => {
  for (const [label, text] of [['println(String text)', 'println(${1:text})'], ['std::sort', 'std::sort(${1:first}, ${2:last})'], ['read_line', 'read_line(&mut ${1:buffer})'], ['WriteLine', 'WriteLine(${1:value})']]) {
    assert.equal(completionInsertion({ kind: 2, label, insertText: text, insertTextFormat: 2 }), label.split('(')[0]);
  }
});

test('example programs and keyword snippets never enter autocomplete', () => {
  assert.equal(completionInsertion({ kind: 15, label: 'main', insertText: 'int main() {\n$0\n}' }), undefined);
  assert.equal(completionInsertion({ kind: 14, label: 'for', insertTextFormat: 2, insertText: 'for (${1}) {\n$0\n}' }), undefined);
  assert.equal(completionInsertion({ kind: 1, label: 'sample', insertText: 'first\nsecond' }), undefined);
});

test('ordinary symbols, Unicode and qualified names remain usable', () => {
  assert.equal(completionInsertion({ kind: 6, label: 'count', insertText: 'count' }), 'count');
  assert.equal(completionInsertion({ kind: 2, label: '함수()', insertText: '함수()' }), '함수');
  assert.equal(completionInsertion({ kind: 3, label: 'r#type()', filterText: 'r#type' }), 'r#type');
});


test('Rust macro completion keeps the macro name without inserting a snippet', () => {
  assert.equal(completionInsertion({label:'println!(…)',kind:3,insertText:'println!(${1:format})',insertTextFormat:2}), 'println!');
});

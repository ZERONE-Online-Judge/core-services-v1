const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createElement: h } = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { JSDOM } = require('jsdom');
const { StatementExamples } = require('../dist/cjs');

function render(examples) {
  return renderToStaticMarkup(h(StatementExamples, {
    examples,
    copyIcon: h('i'),
    renderNote: (note) => h('p', null, note),
  }));
}

test('example input, output and optional note stay together in source order', () => {
  assert.equal(render([]), '');
  const doc = JSDOM.fragment(render([
    { input: '2\n5\n', output: '3\n', note: ' ' },
    { input: '', output: '  0\t\n', note: '둘째 예제' },
  ]));
  const pairs = doc.querySelectorAll('.zoj-example-pair');
  assert.equal(pairs.length, 2);
  assert.deepEqual([...pairs].map(pair => pair.getAttribute('aria-label')), ['예제 1', '예제 2']);
  assert.deepEqual([...doc.querySelectorAll('pre')].map(node => node.textContent), ['2\n5\n', '3\n', '', '  0\t\n']);
  assert.deepEqual([...doc.querySelectorAll('button')].map(button => button.getAttribute('aria-label')),
    ['예제 입력 1 복사', '예제 출력 1 복사', '예제 입력 2 복사', '예제 출력 2 복사']);
  assert.equal(pairs[0].children.length, 2);
  assert.equal(pairs[1].lastElementChild.querySelector('p').textContent, '둘째 예제');
});

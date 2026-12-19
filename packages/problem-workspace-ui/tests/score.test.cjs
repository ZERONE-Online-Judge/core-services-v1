const { test } = require('node:test');
const assert = require('node:assert/strict');
const { scoreResult } = require('../dist/cjs');
test('scores are display-only, relative to their own total, and keep zero-point errors', () => {
  assert.equal(scoreResult(0, 100, 'wrong_answer').label, '오답');
  assert.equal(scoreResult(25, 100, 'wrong_answer').label, '부분 정답');
  assert.equal(scoreResult(80, 160, 'time_limit_exceeded').label, '부분 정답');
  assert.equal(scoreResult(4.5, 15).tone, 'partial');
  assert.equal(scoreResult(15, 15, 'accepted').label, '정답');
  for (const status of ['judging','compile_error','system_error','waiting','preparing']) {
    assert.equal(scoreResult(10, 100, status), null);
  }
  assert.equal(scoreResult(0, 100, 'runtime_error'), null);
  assert.equal(scoreResult(null, 100), null);
  assert.equal(scoreResult(1, null), null);
});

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

test('the same progress badge keeps list scores compact and details complete', () => {
  const { createElement } = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const { ProblemResultBadge } = require('../dist/cjs');
  const badge = (status, score, compact = true) =>
    renderToStaticMarkup(createElement(ProblemResultBadge, { status, score, maximum: 100, compact }));
  assert.match(badge('accepted', 100), /data-score-tone="success" title="정답 · 100 \/ 100점">100점</);
  assert.match(badge('wrong_answer', 75), /data-score-tone="partial" title="부분 정답 · 75 \/ 100점">75점</);
  assert.match(badge('wrong_answer', 0), /data-score-tone="danger" title="오답 · 0 \/ 100점">0점</);
  assert.match(badge('pending', 0), />채점 중</);
  assert.match(badge('unsubmitted', 0), />미제출</);
  assert.match(badge('accepted', 100, false), />정답 · 100 \/ 100점</);
  assert.match(badge('accepted'), />정답</);
  assert.match(badge('wrong_answer'), />오답</);
});

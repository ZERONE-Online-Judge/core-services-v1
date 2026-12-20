const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const {
  readSubmissionLanguage,
  rememberSubmissionLanguage,
  resolveDraftLanguage,
} = require('../dist/cjs');

test('only an empty draft inherits the last permitted submission language', () => {
  const choose = (code, saved, last) =>
    resolveDraftLanguage(code, saved, last, ['c11', 'cpp17', 'java21'], 'c11');
  assert.equal(choose('', null, 'java21'), 'java21');
  assert.equal(choose('', 'cpp17', 'java21'), 'java21');
  assert.equal(choose('int main(){}', 'cpp17', 'java21'), 'cpp17');
  assert.equal(choose(' \t\n', 'cpp17', 'java21'), 'cpp17');
  assert.equal(choose('', 'cpp17', 'python311'), 'cpp17');
  assert.equal(choose('', 'unknown', 'python311'), 'c11');
  assert.equal(choose('', null, undefined), 'c11');
  assert.equal(choose('print(0)', 'python311', 'c11'), 'python311');
});

test('explicit language choices are account scoped and survive blocked storage in memory', () => {
  const dom = new JSDOM('', { url: 'https://practice.test' });
  global.window = dom.window;
  try {
    rememberSubmissionLanguage('reader-1', 'cpp17');
    assert.equal(readSubmissionLanguage('reader-1'), 'cpp17');
    assert.equal(readSubmissionLanguage('reader-2'), undefined);
    Object.defineProperty(window, 'localStorage', { get() { throw Error('blocked'); } });
    rememberSubmissionLanguage('reader-2', 'c11');
    assert.equal(readSubmissionLanguage('reader-2'), 'c11');
    assert.equal(readSubmissionLanguage('reader-1'), 'cpp17');
  } finally {
    delete global.window;
    dom.window.close();
  }
});

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { submissionTemplate, TEMPLATE_PROFILE_IDS } = require('../dist/cjs/index.js');

test('all 22 active profiles have separate usable basic and fast starters', () => {
  assert.equal(new Set(TEMPLATE_PROFILE_IDS).size, 22);
  for (const id of TEMPLATE_PROFILE_IDS) {
    const basic = submissionTemplate(id, 'basic'), fast = submissionTemplate(id, 'fast');
    assert.ok(basic?.trim()); assert.ok(fast?.trim()); assert.notEqual(basic, fast);
    assert.match(fast, /ZOJ_SOLVE/); assert.ok(Buffer.byteLength(fast) < 16384);
    assert.doesNotMatch(fast, /\$\{\d|\$0/);
  }
  assert.equal(submissionTemplate('legacy-cpp17', 'fast'), undefined);
});

test('compiler standards share only compatible source families', () => {
  for (const [a,b] of [['cpp14','cpp23'],['java8','java25'],['python311','pypy3'],['kotlin','kotlin24']])
    assert.equal(submissionTemplate(a,'fast'),submissionTemplate(b,'fast'));
  assert.match(submissionTemplate('java8','fast'), /public class Main/);
  assert.match(submissionTemplate('kotlin','fast'), /fun main\(\)/);
  assert.match(submissionTemplate('typescript','fast'), /reference lib="es2020"/);
});

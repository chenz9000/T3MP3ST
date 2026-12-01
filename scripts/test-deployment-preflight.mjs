import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate } from './deployment-preflight.mjs';
const assessment = (env = {}, extra = {}) => evaluate({ env, nodeVersion: '22.0.0', ...extra });
test('defaults are loopback, with approval and dependency warnings', () => {
  const report = assessment();
  assert.equal(report.passed, true);
  assert.equal(report.checks.find(c => c.id === 'approval-config').status, 'warn');
});
test('reject wildcard, remote and malformed hosts', () => {
  for (const host of ['0.0.0.0', '::', '192.168.1.1', '127.0.0.1.example.com', ' localhost ']) assert.equal(assessment({ T3MP3ST_HOST: host }).passed, false);
});
test('accept explicit loopback hosts', () => {
  for (const host of ['127.0.0.1', '::1', 'localhost']) assert.equal(assessment({ T3MP3ST_HOST: host }).passed, true);
});
test('reject invalid ports', () => {
  for (const port of ['0', '-1', '65536', 'abc', '3333.5']) assert.equal(assessment({ T3MP3ST_PORT: port }).passed, false);
});
test('invalid configuration and unsupported node are blockers', () => {
  assert.equal(assessment({}, { configKnown: false }).passed, false);
  assert.equal(assessment({}, { nodeVersion: '16.0.0' }).passed, false);
});
test('Windows notice and secret values are not exported', () => {
  const report = assessment({ OPENAI_API_KEY: 'secret-value', T3MP3ST_GATE_BUILTINS: '1' }, { platform: 'win32' });
  assert.equal(report.checks.find(c => c.id === 'approval-config').status, 'pass');
  assert.match(JSON.stringify(report), /Windows/);
  assert.doesNotMatch(JSON.stringify(report), /secret-value/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { runPreflightScan } from '../src/services/preflightService.ts';

test('preflight sends only metadata and returns the server report', async (t) => {
  const report = {passed: true, pageCount: 3, issues: []};
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/preflight');
    assert.equal(options.method, 'POST');
    assert.deepEqual(JSON.parse(options.body), {fileName: 'sample.pdf', pageCount: 3});
    return new Response(JSON.stringify(report), {status: 200});
  });
  assert.deepEqual(await runPreflightScan('sample.pdf', 3), report);
});

test('failed backend returns deterministic demo warnings and errors', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('', {status: 503}));
  t.mock.method(console,'warn',()=>{});
  const margin = await runPreflightScan('sample.pdf', 8, 'margin_error');
  assert.equal(margin.passed, false);
  assert.equal(margin.issues[0].severity, 'error');
  assert.equal(margin.issues[0].type, 'margin');
  const typo = await runPreflightScan('sample.pdf', 14, 'typo_warning');
  assert.equal(typo.passed, false);
  assert.equal(typo.issues[0].severity, 'warning');
  assert.equal(typo.issues[0].type, 'typo');
});

test('offline fallback returns a demo title derived from the filename', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => {throw new Error('offline');});
  t.mock.method(console,'warn',()=>{});
  const report = await runPreflightScan('Lab_Notes.pdf', 4);
  assert.equal(report.detectedCoverTitle,'Lab Notes');
  assert.equal(report.pageCount,4);
  assert.deepEqual(report.issues,[]);
});

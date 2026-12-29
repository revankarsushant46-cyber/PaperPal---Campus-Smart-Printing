import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getEnrichedIssuesForDocument,
  buildPreviewPage,
  computeMergedDeliverySummary,
  calculateLeaveTimeInfo,
} from './documentPreviewModel.ts';

test('ML report surfaces clickable spelling issues matching page text', () => {
  const issues = getEnrichedIssuesForDocument('Machine_Learning_Project_Report_v2.pdf', 14, 'typo_warning');
  assert.ok(issues.length >= 2);
  for (const issue of issues) {
    assert.ok(issue.originalText && issue.replacementText);
    const page = buildPreviewPage('Machine_Learning_Project_Report_v2.pdf', issue.pageNumber || 1, 14, 'A4');
    const matchedSection = page.sections.find((s) => s.zone === issue.highlightZone);
    assert.ok(matchedSection, `Missing section for zone ${issue.highlightZone}`);
    assert.ok(
      matchedSection.text.includes(issue.originalText),
      `Expected page ${issue.pageNumber} ${issue.highlightZone} to contain "${issue.originalText}"`
    );
  }
});

test('Robotics manual flags margin equation and title typo matching rendered page', () => {
  const issues = getEnrichedIssuesForDocument('Robotics_Lab_Manual_with_Margin_Issue.pdf', 8, 'margin_error');
  assert.equal(issues.length, 2);
  const p2 = buildPreviewPage('Robotics_Lab_Manual_with_Margin_Issue.pdf', 2, 8, 'A4');
  const eq = p2.sections.find((s) => s.zone === 'equation');
  assert.ok(eq && eq.text.includes(issues[0].originalText || ''));
});

test('Clean resume returns zero issues', () => {
  const issues = getEnrichedIssuesForDocument('Resume_Alex_Verma_Final.pdf', 2);
  assert.equal(issues.length, 0);
});

test('Merged quick commerce order waives extra delivery fees', () => {
  const single = computeMergedDeliverySummary(50, 15, 'quick_commerce', []);
  assert.equal(single.deliveryFee, 15);
  assert.equal(single.totalBundledDocs, 1);

  const merged = computeMergedDeliverySummary(50, 15, 'quick_commerce', [
    {
      id: 'ord-a',
      orderNumber: 'PP-8492',
      docName: 'OS_Notes.pdf',
      shopName: 'Campus Xerox Point',
      pages: 10,
      status: 'queued',
      deliveryFeeSaved: 15,
    },
  ]);
  assert.equal(merged.deliveryFee, 10);
  assert.equal(merged.finalTotal, 45);
  assert.equal(merged.mergeFeeSaved, 20);
  assert.equal(merged.totalBundledDocs, 2);

  const pickup = computeMergedDeliverySummary(50, 15, 'pickup', []);
  assert.equal(pickup.deliveryFee, 0);
  assert.equal(pickup.finalTotal, 50);
});

test('calculateLeaveTimeInfo computes leave timing in seconds from walk duration', () => {
  const ahead = calculateLeaveTimeInfo(240, '1.5 min walk');
  assert.equal(ahead.walkMinutes, 1.5);
  assert.equal(ahead.leaveInSeconds, 150);
  assert.equal(ahead.statusLabel, 'Leave in 2m 30s');

  const subMinute = calculateLeaveTimeInfo(234, '3 min walk');
  assert.equal(subMinute.leaveInSeconds, 54);
  assert.equal(subMinute.statusLabel, 'Leave in 54s');

  const now = calculateLeaveTimeInfo(120, '4 min walk');
  assert.equal(now.leaveInSeconds, 0);
  assert.equal(now.statusLabel, 'Leave now');
});

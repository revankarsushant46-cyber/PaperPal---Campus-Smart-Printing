import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  clampRating,
  getFeedbackTagsForRating,
  getRatingLabel,
  shouldPromptOrderFeedback,
  computeUpdatedShopRating,
  POSITIVE_FEEDBACK_TAGS,
  CONSTRUCTIVE_FEEDBACK_TAGS,
} from './feedback.ts';

describe('clampRating', () => {
  it('keeps integers within 1..5', () => {
    assert.equal(clampRating(1), 1);
    assert.equal(clampRating(3), 3);
    assert.equal(clampRating(5), 5);
  });

  it('clamps out-of-range and rounds decimals', () => {
    assert.equal(clampRating(0), 1);
    assert.equal(clampRating(-4), 1);
    assert.equal(clampRating(9), 5);
    assert.equal(clampRating(3.6), 4);
    assert.equal(clampRating(Number.NaN), 5);
  });
});

describe('getFeedbackTagsForRating', () => {
  it('returns positive tags for 4-5 stars', () => {
    assert.deepEqual(getFeedbackTagsForRating(5), [...POSITIVE_FEEDBACK_TAGS]);
    assert.deepEqual(getFeedbackTagsForRating(4), [...POSITIVE_FEEDBACK_TAGS]);
  });

  it('returns constructive tags for 1-3 stars', () => {
    assert.deepEqual(getFeedbackTagsForRating(3), [...CONSTRUCTIVE_FEEDBACK_TAGS]);
    assert.deepEqual(getFeedbackTagsForRating(1), [...CONSTRUCTIVE_FEEDBACK_TAGS]);
  });
});

describe('getRatingLabel', () => {
  it('returns descriptive copy for each star rating', () => {
    assert.ok(getRatingLabel(5).includes('Exceptional'));
    assert.ok(getRatingLabel(4).includes('Great'));
    assert.ok(getRatingLabel(3).includes('Decent'));
    assert.ok(getRatingLabel(2).includes('Fair'));
    assert.ok(getRatingLabel(1).includes('improvement'));
  });
});

describe('shouldPromptOrderFeedback', () => {
  it('prompts only for unreviewed delivered orders not dismissed', () => {
    const dismissed = new Set<string>(['ord-dismissed']);
    assert.equal(
      shouldPromptOrderFeedback({ id: 'ord-1', status: 'delivered', isReviewed: false }, dismissed),
      true
    );
    assert.equal(
      shouldPromptOrderFeedback({ id: 'ord-2', status: 'delivered', isReviewed: true }, dismissed),
      false
    );
    assert.equal(
      shouldPromptOrderFeedback({ id: 'ord-dismissed', status: 'delivered', isReviewed: false }, dismissed),
      false
    );
    assert.equal(
      shouldPromptOrderFeedback({ id: 'ord-3', status: 'ready', isReviewed: false }, dismissed),
      false
    );
    assert.equal(
      shouldPromptOrderFeedback({ id: 'ord-4', status: 'cancelled', isReviewed: false }, dismissed),
      false
    );
    assert.equal(shouldPromptOrderFeedback(null, dismissed), false);
  });
});

describe('computeUpdatedShopRating', () => {
  it('computes rounded weighted average rating', () => {
    assert.deepEqual(computeUpdatedShopRating(4.5, 10, 5), { rating: 4.5, reviewCount: 11 });
    assert.deepEqual(computeUpdatedShopRating(4.0, 1, 5), { rating: 4.5, reviewCount: 2 });
    assert.deepEqual(computeUpdatedShopRating(0, 0, 4), { rating: 4.0, reviewCount: 1 });
  });

  it('clamps incoming rating before averaging', () => {
    assert.deepEqual(computeUpdatedShopRating(4.0, 1, 9), { rating: 4.5, reviewCount: 2 });
    assert.deepEqual(computeUpdatedShopRating(5.0, 1, 0), { rating: 3.0, reviewCount: 2 });
  });
});

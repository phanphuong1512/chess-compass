import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { FEEDBACK_MAX_LENGTH, FEEDBACK_MIN_LENGTH, normalizeFeedbackPage, validateFeedback } from '../validate';

describe('validateFeedback', () => {
  test('accepts a valid body and trims the message', () => {
    const r = validateFeedback({ category: 'bug', message: '  board flips over  ', page: '/repertoire' });
    assert.deepEqual(r, { ok: true, value: { category: 'bug', message: 'board flips over', page: '/repertoire' } });
  });

  test('rejects unknown category, missing or blank message', () => {
    assert.equal(validateFeedback({ category: 'spam', message: 'x' }).ok, false);
    assert.equal(validateFeedback({ category: 'idea' }).ok, false);
    assert.equal(validateFeedback({ category: 'idea', message: '   ' }).ok, false);
    assert.equal(validateFeedback(null).ok, false);
    assert.equal(validateFeedback('bug').ok, false);
  });

  test('needs at least FEEDBACK_MIN_LENGTH characters after trimming', () => {
    assert.equal(validateFeedback({ category: 'bug', message: '  short  ' }).ok, false);
    assert.equal(validateFeedback({ category: 'bug', message: 'a'.repeat(FEEDBACK_MIN_LENGTH) }).ok, true);
  });

  test('enforces the length limit after trimming', () => {
    assert.equal(validateFeedback({ category: 'other', message: 'a'.repeat(FEEDBACK_MAX_LENGTH) }).ok, true);
    assert.equal(validateFeedback({ category: 'other', message: 'a'.repeat(FEEDBACK_MAX_LENGTH + 1) }).ok, false);
    assert.equal(validateFeedback({ category: 'other', message: ` ${'a'.repeat(FEEDBACK_MAX_LENGTH)} ` }).ok, true);
  });

  test('drops a bad page instead of rejecting', () => {
    const r = validateFeedback({ category: 'idea', message: 'a longer idea', page: 'https://evil.example' });
    assert.ok(r.ok && r.value.page === null);
  });
});

describe('normalizeFeedbackPage', () => {
  test('keeps same-origin paths only', () => {
    assert.equal(normalizeFeedbackPage('/study?id=1'), '/study?id=1');
    assert.equal(normalizeFeedbackPage('//evil.example'), null);
    assert.equal(normalizeFeedbackPage('javascript:alert(1)'), null);
    assert.equal(normalizeFeedbackPage('/a\nb'), null);
    assert.equal(normalizeFeedbackPage('/' + 'x'.repeat(300)), null);
    assert.equal(normalizeFeedbackPage(42), null);
  });
});

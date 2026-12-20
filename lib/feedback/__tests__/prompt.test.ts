import test from 'node:test';
import assert from 'node:assert/strict';
import { AFTER_SENT_MS, EMPTY_PROMPT_STATE, MAX_DISMISSALS, PROMPT_GAP_MS, parsePromptState, shouldPromptFeedback } from '../prompt';

const now = 1_800_000_000_000;
const s = (o: Partial<typeof EMPTY_PROMPT_STATE>) => ({ ...EMPTY_PROMPT_STATE, ...o });

test('asks from the second finished session on', () => {
  assert.ok(!shouldPromptFeedback(s({ sessions: 1 }), now));
  assert.ok(shouldPromptFeedback(s({ sessions: 2 }), now));
});

test('at most once a week', () => {
  assert.ok(!shouldPromptFeedback(s({ sessions: 5, lastShownAt: now - PROMPT_GAP_MS + 1 }), now));
  assert.ok(shouldPromptFeedback(s({ sessions: 5, lastShownAt: now - PROMPT_GAP_MS }), now));
});

test('stops after repeated dismissals and rests after feedback was sent', () => {
  assert.ok(!shouldPromptFeedback(s({ sessions: 9, dismissals: MAX_DISMISSALS }), now));
  assert.ok(!shouldPromptFeedback(s({ sessions: 9, sentAt: now - 1000 }), now));
  assert.ok(shouldPromptFeedback(s({ sessions: 9, sentAt: now - AFTER_SENT_MS }), now));
});

test('stored state is parsed defensively', () => {
  assert.deepEqual(parsePromptState(null), EMPTY_PROMPT_STATE);
  assert.deepEqual(parsePromptState('{bad'), EMPTY_PROMPT_STATE);
  assert.deepEqual(parsePromptState('{"sessions":"x","sentAt":5}'), s({ sentAt: 5 }));
});

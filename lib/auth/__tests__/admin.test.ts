import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ADMIN_EMAILS, isAdminEmail, isAdminUser } from '../admin';

describe('admin allowlist', () => {
  it('allows exact and case/whitespace-normalized phuongandphan@gmail.com', () => {
    assert.deepEqual(ADMIN_EMAILS, ['phuongandphan@gmail.com']);
    assert.equal(isAdminEmail('phuongandphan@gmail.com'), true);
    assert.equal(isAdminEmail('  PhuongAndPhan@Gmail.com '), true);
    assert.equal(
      isAdminUser({ email: '  PhuongAndPhan@Gmail.com ' }),
      true
    );
  });

  it('rejects other emails, empty values, and null users', () => {
    assert.equal(isAdminEmail('other@gmail.com'), false);
    assert.equal(isAdminEmail(''), false);
    assert.equal(isAdminEmail(null), false);
    assert.equal(isAdminEmail(undefined), false);
    assert.equal(isAdminUser(null), false);
    assert.equal(isAdminUser(undefined), false);
    assert.equal(isAdminUser({ email: 'someone@example.com' }), false);
  });
});

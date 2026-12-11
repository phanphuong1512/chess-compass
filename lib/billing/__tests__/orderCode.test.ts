import test from 'node:test';
import assert from 'node:assert/strict';
import { ORDER_CODE_ALPHABET, extractOrderCode, generateOrderCode } from '../orderCode';
import { parsePaymentConfig, prefixProblem } from '../config';

test('order codes are prefix + 8 safe characters', () => {
  for (let i = 0; i < 200; i++) {
    const code = generateOrderCode('CO');
    assert.match(code, /^CO[A-HJ-NP-Z2-9]{8}$/);
  }
  assert.equal(generateOrderCode('CO', () => new Uint8Array([0, 1, 2, 31, 32, 255, 8, 9])), 'COABC9A9JK');
  assert.equal(ORDER_CODE_ALPHABET.length, 32);
});

test('finds the code inside bank-added text and lower case', () => {
  assert.equal(extractOrderCode('CO', 'MBVCB.123456.CO7K3QF9XA.CT tu 0123 NGUYEN VAN A'), 'CO7K3QF9XA');
  assert.equal(extractOrderCode('CO', null, 'co7k3qf9xa chuyen tien'), 'CO7K3QF9XA');
  assert.equal(extractOrderCode('CO', 'CO7K3QF9XA', 'x', 'y'), 'CO7K3QF9XA');
});

test("ignores another project's code and ordinary words", () => {
  assert.equal(extractOrderCode('CO', 'ITV12P34567'), null);
  assert.equal(extractOrderCode('CO', 'CONGTY THANH TOAN TIEN HANG'), null);
  assert.equal(extractOrderCode('CO', 'XCO7K3QF9XA'), null);
  assert.equal(extractOrderCode('CO', 'CO7K3QF9XAB'), null);
});

test('prefix must be letters and must not overlap ITV', () => {
  assert.equal(prefixProblem('CO'), null);
  assert.ok(prefixProblem('IT'));
  assert.ok(prefixProblem('ITVX'));
  assert.ok(prefixProblem('co'));
  assert.ok(prefixProblem('C0'));
});

test('config refuses to run with missing values', () => {
  const r = parsePaymentConfig({ SEPAY_BANK_NAME: 'MBBank', PAYMENT_ORDER_PREFIX: 'CO' });
  assert.equal(r.ok, false);
  const ok = parsePaymentConfig({
    SEPAY_BANK_NAME: 'MBBank', SEPAY_ACCOUNT_NO: '123', SEPAY_ACCOUNT_NAME: 'NGUYEN VAN A',
    SEPAY_WEBHOOK_API_KEY: 'k', PAYMENT_ORDER_PREFIX: 'CO',
  });
  assert.ok(ok.ok && ok.config.orderTtlMinutes === 30);
});

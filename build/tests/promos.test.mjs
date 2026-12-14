import { test } from 'node:test';
import assert from 'node:assert/strict';
import { todayBangkok, isPromoActive, formatDate } from '../promos.mjs';

test('todayBangkok: 16:59:59Z is still the same Bangkok day', () => {
  assert.equal(todayBangkok(new Date('2026-11-30T16:59:59Z')), '2026-11-30');
});

test('todayBangkok: 17:00:00Z is already the next Bangkok day (midnight UTC+7)', () => {
  assert.equal(todayBangkok(new Date('2026-11-30T17:00:00Z')), '2026-12-01');
});

test('todayBangkok: year change at Bangkok midnight', () => {
  assert.equal(todayBangkok(new Date('2026-12-31T17:00:00Z')), '2027-01-01');
  assert.equal(todayBangkok(new Date('2026-01-04T23:00:00Z')), '2026-01-05');
});

test('isPromoActive: end date is inclusive', () => {
  assert.equal(isPromoActive({ end: '2026-11-30' }, '2026-11-30'), true);
  assert.equal(isPromoActive({ end: '2026-11-30' }, '2026-12-01'), false);
});

test('isPromoActive: start date is inclusive', () => {
  assert.equal(isPromoActive({ start: '2026-12-01' }, '2026-11-30'), false);
  assert.equal(isPromoActive({ start: '2026-12-01' }, '2026-12-01'), true);
});

test('isPromoActive: null or missing start/end means active', () => {
  assert.equal(isPromoActive({ start: null, end: null }, '2026-11-30'), true);
  assert.equal(isPromoActive({}, '2026-11-30'), true);
});

test('Bangkok midnight: a promo ending 2026-11-30 is live at 23:59 Bangkok and gone at 00:00', () => {
  const promo = { start: null, end: '2026-11-30' };
  assert.equal(isPromoActive(promo, todayBangkok(new Date('2026-11-30T16:59:59Z'))), true);
  assert.equal(isPromoActive(promo, todayBangkok(new Date('2026-11-30T17:00:00Z'))), false);
});

test('formatDate th uses พ.ศ. and Thai month names', () => {
  assert.equal(formatDate('2026-11-30', 'th'), '30 พฤศจิกายน 2569');
  assert.equal(formatDate('2026-01-05', 'th'), '5 มกราคม 2569');
});

test('formatDate en uses the Gregorian year and English month names', () => {
  assert.equal(formatDate('2026-11-30', 'en'), '30 November 2026');
  assert.equal(formatDate('2026-01-05', 'en'), '5 January 2026');
});

test('formatDate covers every month in both languages', () => {
  const th = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  const en = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  for (let m = 1; m <= 12; m++) {
    const iso = `2027-${String(m).padStart(2, '0')}-15`;
    assert.equal(formatDate(iso, 'th'), `15 ${th[m - 1]} 2570`);
    assert.equal(formatDate(iso, 'en'), `15 ${en[m - 1]} 2027`);
  }
});

test('formatDate rejects a non-ISO date', () => {
  assert.throws(() => formatDate('30/11/2026', 'th'), /30\/11\/2026/);
  assert.throws(() => formatDate('2026-13-01', 'en'), /2026-13-01/);
});

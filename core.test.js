import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TNB_TARIFFS,
  makeCouponCode,
  verifyCouponCode,
  computeBatteryImpact,
  getBatteryStatus,
  readMigratedStorage,
  COUPON_ALPHA,
  hashPilot,
} from './js/core.js';

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

test('makeCouponCode produces EG- code and verifyCouponCode accepts it', () => {
  const future = Date.UTC(2027, 4, 15);
  const code = makeCouponCode('KOPI', future, () => 0.25);
  assert.match(code, /^EG-KOPI-[A-Z0-9]{4}-[A-Z0-9]{4}$/);

  const res = verifyCouponCode(code, Date.UTC(2026, 6, 1));
  assert.equal(res.ok, true);
  assert.equal(res.type, 'KOPI');
  assert.equal(res.code, code);

  const qrRes = verifyCouponCode(`EIGHTY|${code}`, Date.UTC(2026, 6, 1));
  assert.equal(qrRes.ok, true);
  assert.equal(qrRes.code, code);
});

test('verifyCouponCode remains backwards compatible with legacy WP- codes', () => {
  const short = 'TREE';
  const x = 'ABCD';
  const ee = COUPON_ALPHA[12] + COUPON_ALPHA[5]; // day 365 of 2026 -> 2027
  const h = hashPilot(short + x + ee, 'wattpet-pilot');
  const chk = COUPON_ALPHA[h % 30] + COUPON_ALPHA[Math.floor(h / 30) % 30];
  const legacyCode = `WP-${short}-${x}-${ee}${chk}`;

  const res = verifyCouponCode(`WATTPET|${legacyCode}`, Date.UTC(2026, 5, 1));
  assert.equal(res.ok, true);
  assert.equal(res.type, 'TREE');
});

test('verifyCouponCode rejects tampered checksums and expired codes', () => {
  const future = Date.UTC(2027, 4, 15);
  const code = makeCouponCode('CARE', future, () => 0.5);
  const tampered = code.slice(0, -1) + (code.endsWith('A') ? 'B' : 'A');
  const bad = verifyCouponCode(tampered, Date.UTC(2026, 6, 1));
  assert.equal(bad.ok, false);

  const expired = verifyCouponCode(code, Date.UTC(2029, 0, 1));
  assert.equal(expired.ok, false);
  assert.equal(expired.expired, true);
});

test('computeBatteryImpact applies Malaysia TNB RP4 tariff tiers and calculates honest parts', () => {
  const phone = { wh: 15, cost: 380, standby: 3.6, tabs: 0.5 };
  const std = computeBatteryImpact(phone, { bg: true, opt80: true, optWall: true, optTab: true }, 365, 1, 1.5, 'standard');
  const high = computeBatteryImpact(phone, { bg: true, opt80: true, optWall: true, optTab: true }, 365, 1, 1.5, 'high');

  assert.equal(std.tariffRate, TNB_TARIFFS.standard.rate);
  assert.equal(high.tariffRate, TNB_TARIFFS.high.rate);
  assert.ok(high.rm > std.rm, 'High TNB tier (>1500 kWh) should save slightly more RM on electricity');
  assert.ok(std.kwh > 1.0, `Expected > 1 kWh/yr saved, got ${std.kwh}`);
  assert.equal(std.extraYears, 1.0);
  assert.ok(std.parts.wear.rm > 60);
  assert.ok(std.co2 > 1.0);

  const disabled = computeBatteryImpact(phone, { bg: false }, 365);
  assert.equal(disabled.rm, 0);
  assert.equal(disabled.co2, 0);
  assert.equal(disabled.kwh, 0);
});

test('getBatteryStatus returns clean emoji-free labels across battery zones and idle sleep states', () => {
  const states = [
    getBatteryStatus(85, true, false, 'Mochi', 'awake'),
    getBatteryStatus(14, false, false, 'Mochi', 'awake'),
    getBatteryStatus(65, false, false, 'Mochi', 'awake'),
    getBatteryStatus(65, false, false, 'Mochi', 'drowsy'),
    getBatteryStatus(65, false, false, 'Mochi', 'asleep'),
  ];
  assert.equal(states[0].zone, 'high');
  assert.equal(states[1].zone, 'low');
  assert.equal(states[2].zone, 'healthy');
  assert.match(states[3].mood, /getting sleepy/);
  assert.match(states[4].mood, /dozed off/);

  for (const s of states) {
    for (const field of [s.title, s.badgeText, s.subText, s.mood, s.mini]) {
      assert.equal(EMOJI_RE.test(field), false, `Found emoji in status label: ${field}`);
    }
  }
});

test('readMigratedStorage migrates wattpet_* keys into eighty_* keys', () => {
  const map = new Map([['wattpet_theme', 'dark']]);
  const fakeStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, v),
  };
  const val = readMigratedStorage(fakeStorage, 'eighty_theme', 'wattpet_theme', 'auto');
  assert.equal(val, 'dark');
  assert.equal(map.get('eighty_theme'), 'dark');
});

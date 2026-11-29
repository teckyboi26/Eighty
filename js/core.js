// Pure domain logic for Eighty — Malaysia TNB RP4 tariff & battery physics,
// coupon signing/verification, emoji-free battery status, and storage migration

export const TNB_TARIFFS = {
  standard: {
    id: 'standard',
    label: 'TNB Domestic ≤ 1,500 kWh/mo',
    rate: 0.4443, // 27.03 sen energy + 4.55 sen capacity + 12.85 sen network (eff. 1 Jul 2025)
    breakdown: '27.03 sen energy + 4.55 sen capacity + 12.85 sen network',
  },
  high: {
    id: 'high',
    label: 'TNB Domestic > 1,500 kWh/mo',
    rate: 0.5443, // 37.03 sen energy + 4.55 sen capacity + 12.85 sen network
    breakdown: '37.03 sen energy + 4.55 sen capacity + 12.85 sen network',
  },
};

export const TARIFF = TNB_TARIFFS.standard.rate; // Default RM/kWh
export const GRID = 0.740;    // kg CO2e per kWh, Peninsular Malaysia (Energy Commission)
export const LCA = 85;        // kg CO2e per kWh of lithium-ion battery manufacturing
export const TREAT_COST = 3.50; // Realistic MY kopitiam / teh tarik / local snack equivalent (RM)
export const L100 = 2.0;      // Typical years to 80% SoH when routinely charged to 100% (~1 cycle/day)
export const K_LIFE = 1.5;    // Conservative lifespan multiplier when stopping near 80% (2.0y -> 3.0y)
export const ETA_MAIN = 0.88; // Wall-to-battery efficiency in CC phase (20%–80%)
export const ETA_TOP = 0.76;  // Wall-to-battery efficiency in warm CV top-off phase (80%–100%)

export const COUPON_ALPHA = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';

export const COUPON_TYPES = {
  KOPI: 'RM 3 off with a reusable cup',
  TREE: 'Plant a rainforest sapling',
  CARE: 'RM 15 device care voucher',
};

export function hashPilot(str, salt = 'eighty-pilot') {
  let h = 2166136261;
  const full = salt + String(str);
  for (let i = 0; i < full.length; i++) {
    h ^= full.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

export function makeCouponCode(short, expTs, randomFn) {
  const e = new Date(expTs);
  const idx = Math.max(
    0,
    Math.min(
      899,
      Math.round((Date.UTC(e.getFullYear(), e.getMonth(), e.getDate()) - Date.UTC(2026, 0, 1)) / 864e5),
    ),
  );
  let x = '';
  if (typeof randomFn === 'function') {
    for (let i = 0; i < 4; i++) x += COUPON_ALPHA[Math.floor(randomFn() * 30) % 30];
  } else if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint32Array(4);
    crypto.getRandomValues(arr);
    x = Array.from(arr, (v) => COUPON_ALPHA[v % 30]).join('');
  } else {
    for (let i = 0; i < 4; i++) x += COUPON_ALPHA[Math.floor(Math.random() * 30) % 30];
  }
  const ee = COUPON_ALPHA[Math.floor(idx / 30)] + COUPON_ALPHA[idx % 30];
  const h = hashPilot(short + x + ee, 'eighty-pilot');
  const chk = COUPON_ALPHA[h % 30] + COUPON_ALPHA[Math.floor(h / 30) % 30];
  return `EG-${short}-${x}-${ee}${chk}`;
}

export function verifyCouponCode(raw, nowTs = Date.now()) {
  let c = String(raw || '').toUpperCase().replace(/\s+/g, '');
  if (c.startsWith('EIGHTY|')) c = c.slice(7);
  else if (c.startsWith('WATTPET|')) c = c.slice(8);

  const m = /^(EG|WP)-(KOPI|TREE|CARE)-([A-Z0-9]{4})-([A-Z0-9]{4})$/.exec(c);
  if (!m) {
    return { ok: false, why: 'This is not an Eighty code. Check the spelling.' };
  }

  const prefix = m[1];
  const type = m[2];
  const x = m[3];
  const ee = m[4].slice(0, 2);
  const kk = m[4].slice(2);

  const i0 = COUPON_ALPHA.indexOf(ee[0]);
  const i1 = COUPON_ALPHA.indexOf(ee[1]);
  if (i0 < 0 || i1 < 0 || COUPON_ALPHA.indexOf(x[0]) < 0) {
    return { ok: false, why: 'This code looks wrong. Ask the customer to show it again.' };
  }

  const salt = prefix === 'WP' ? 'wattpet-pilot' : 'eighty-pilot';
  const h = hashPilot(type + x + ee, salt);
  const expected = COUPON_ALPHA[h % 30] + COUPON_ALPHA[Math.floor(h / 30) % 30];
  if (kk !== expected) {
    return { ok: false, why: 'This code is not valid.' };
  }

  const exp = new Date(2026, 0, 1 + i0 * 30 + i1, 23, 59, 59);
  if (nowTs > exp.getTime()) {
    return { ok: false, expired: true, code: c, title: COUPON_TYPES[type], exp };
  }

  return { ok: true, code: c, type, title: COUPON_TYPES[type], exp };
}

export function computeBatteryImpact(
  spec,
  opts = {},
  days = 30,
  exposure = 1,
  kOverride = K_LIFE,
  tariffTier = 'standard',
) {
  const { bg = true, opt80 = true, optWall = true, optTab = true } = opts;
  const tariffRate = (TNB_TARIFFS[tariffTier] || TNB_TARIFFS.standard).rate;
  const parts = {
    wear: { rm: 0, co2: 0, kwh: 0 },
    loss: { rm: 0, co2: 0, kwh: 0 },
    standby: { rm: 0, co2: 0, kwh: 0 },
    tabs: { rm: 0, co2: 0, kwh: 0 },
  };
  if (!bg) {
    return { rm: 0, co2: 0, kwh: 0, treats: 0, tariffRate, extraYears: 0, parts };
  }
  const yr = days / 365;
  const gain = 1 / L100 - 1 / (kOverride * L100); // Annualized fraction of a battery replacement deferred
  const extraYears = opt80 ? (kOverride - 1) * L100 * exposure : 0;

  if (opt80) {
    // 1. Deferred Malaysian official service battery replacement + embodied manufacturing CO2
    parts.wear.rm = spec.cost * gain * exposure * yr;
    parts.wear.co2 = (spec.wh / 1000) * LCA * gain * exposure * yr;
    // 2. Avoided 80%->100% CV trickle heat loss on TNB grid
    const kwh = ((0.2 * spec.wh * (1 / ETA_TOP - 1 / ETA_MAIN)) / 1000) * 365 * exposure * yr;
    parts.loss.kwh = kwh;
    parts.loss.rm = kwh * tariffRate;
    parts.loss.co2 = kwh * GRID;
  }
  if (optWall) {
    // 3. Switching off 3-pin Malaysian wall socket when charger is idle
    const kwh = (spec.standby / 1000) * days;
    parts.standby.kwh = kwh;
    parts.standby.rm = kwh * tariffRate;
    parts.standby.co2 = kwh * GRID;
  }
  if (optTab) {
    // 4. Pausing idle background tabs / wake locks
    const kwh = (spec.tabs / 1000) * days;
    parts.tabs.kwh = kwh;
    parts.tabs.rm = kwh * tariffRate;
    parts.tabs.co2 = kwh * GRID;
  }

  const rm = parts.wear.rm + parts.loss.rm + parts.standby.rm + parts.tabs.rm;
  const co2 = parts.wear.co2 + parts.loss.co2 + parts.standby.co2 + parts.tabs.co2;
  const kwh = parts.loss.kwh + parts.standby.kwh + parts.tabs.kwh;
  return {
    rm,
    co2,
    kwh,
    treats: rm / TREAT_COST,
    tariffRate,
    extraYears,
    parts,
  };
}

export function getBatteryStatus(level, charging, stale = false, name = 'Mochi', idleState = 'awake') {
  if (charging && level >= 80) {
    const highMood =
      idleState === 'asleep'
        ? `${name} dozed off · tap to wake`
        : idleState === 'drowsy'
          ? `${name} is getting sleepy`
          : `${name} says: time to unplug`;
    return {
      zone: 'high',
      title: 'Time to unplug',
      badgeText: 'Over 80%',
      subText: 'Unplug now to avoid high-voltage wear',
      mood: highMood,
      mini: 'Unplug now',
      accentA: '#F4BE6A',
      accentB: '#E06D2B',
    };
  }
  if (level < 20) {
    return {
      zone: 'low',
      title: 'Running low',
      badgeText: 'Low battery',
      subText: 'Plug in soon to prevent deep discharge',
      mood: `${name} is resting`,
      mini: 'Resting (low)',
      accentA: '#EC9A94',
      accentB: '#C84B43',
    };
  }
  const idleMood =
    idleState === 'asleep'
      ? `${name} dozed off · tap to wake`
      : idleState === 'drowsy'
        ? `${name} is getting sleepy`
        : `${name} is content`;
  return {
    zone: 'healthy',
    title: charging ? 'Charging gently' : 'Healthy zone',
    badgeText: charging ? 'Charging' : stale ? 'Update needed' : 'Healthy',
    subText: charging
      ? 'Charging inside the safe 20%–80% zone'
      : 'Optimal 20%–80% lifespan protection active',
    mood: idleMood,
    mini: charging ? 'Charging' : 'Healthy zone',
    accentA: '#5EC294',
    accentB: '#1D6F52',
  };
}

export function readMigratedStorage(storage, newKey, legacyKey, fallback = null) {
  if (!storage) return fallback;
  try {
    const current = storage.getItem(newKey);
    if (current !== null) return current;
    if (legacyKey) {
      const legacy = storage.getItem(legacyKey);
      if (legacy !== null) {
        storage.setItem(newKey, legacy);
        return legacy;
      }
    }
  } catch {
    // ignore storage errors
  }
  return fallback;
}

// Device model database (Malaysia RM battery replacement prices + Wh) and heuristic detection

export const DEVICES = {
  phone: { name: 'Standard Phone', wh: 15, cost: 380, standby: 3.6, tabs: 0.5 },
  tablet: { name: 'Standard Tablet', wh: 30, cost: 520, standby: 3.6, tabs: 1.5 },
  laptop: { name: 'Standard Laptop', wh: 60, cost: 600, standby: 7.2, tabs: 8 },
};

export const MODEL_DB = [
  // Apple iPhone
  { name: 'iPhone 16 Pro Max', cat: 'phone', wh: 18.1, cost: 549, src: 'Apple MY (Machines/Switch)' },
  { name: 'iPhone 16 Pro', cat: 'phone', wh: 13.9, cost: 549, src: 'Apple MY (Machines/Switch)' },
  { name: 'iPhone 16 / 16 Plus', cat: 'phone', wh: 15.8, cost: 479, src: 'Apple MY (Machines/Switch)' },
  { name: 'iPhone 15 Pro Max', cat: 'phone', wh: 17.1, cost: 479, src: 'Apple MY (Machines/Switch)' },
  { name: 'iPhone 15 / 15 Pro', cat: 'phone', wh: 13.0, cost: 479, src: 'Apple MY (Machines/Switch)' },
  { name: 'iPhone 14 Pro Max', cat: 'phone', wh: 16.7, cost: 479, src: 'Apple MY (Machines/Switch)' },
  { name: 'iPhone 14 / 14 Pro', cat: 'phone', wh: 12.7, cost: 479, src: 'Apple MY (Machines/Switch)' },
  { name: 'iPhone 13 / 13 Pro', cat: 'phone', wh: 12.4, cost: 429, src: 'Apple MY (Machines/Switch)' },
  { name: 'iPhone 12 / 11 Series', cat: 'phone', wh: 11.4, cost: 429, src: 'Apple MY (Machines/Switch)' },
  // Samsung Galaxy
  { name: 'Samsung Galaxy S24 Ultra', cat: 'phone', wh: 19.4, cost: 420, src: 'Samsung MY Service' },
  { name: 'Samsung Galaxy S24 / S24+', cat: 'phone', wh: 16.8, cost: 360, src: 'Samsung MY Service' },
  { name: 'Samsung Galaxy S23 / S23 Ultra', cat: 'phone', wh: 17.5, cost: 340, src: 'Samsung MY Service' },
  { name: 'Samsung Galaxy A55 / A35 / A-Series', cat: 'phone', wh: 19.3, cost: 240, src: 'Samsung MY Service' },
  // Other Android
  { name: 'Xiaomi 14 / Redmi Note 13 Pro', cat: 'phone', wh: 19.3, cost: 210, src: 'Xiaomi MY Official' },
  { name: 'OPPO Reno 11 / Find X7', cat: 'phone', wh: 18.9, cost: 230, src: 'OPPO MY Service' },
  { name: 'Vivo V30 / X100 Series', cat: 'phone', wh: 19.4, cost: 230, src: 'Vivo MY Service' },
  { name: 'Google Pixel 8 / Pixel 9 Pro', cat: 'phone', wh: 18.2, cost: 410, src: 'Authorised MY Partner' },
  // Tablets
  { name: 'iPad Pro 11" / 13" (M2 / M4)', cat: 'tablet', wh: 36.5, cost: 699, src: 'Apple MY (Machines/Switch)' },
  { name: 'iPad Air (M1 / M2)', cat: 'tablet', wh: 28.9, cost: 589, src: 'Apple MY (Machines/Switch)' },
  { name: 'iPad 10th Gen / iPad 9th Gen', cat: 'tablet', wh: 28.6, cost: 549, src: 'Apple MY (Machines/Switch)' },
  { name: 'iPad mini (6th / 7th Gen)', cat: 'tablet', wh: 19.3, cost: 549, src: 'Apple MY (Machines/Switch)' },
  { name: 'Samsung Galaxy Tab S9 / S8', cat: 'tablet', wh: 32.5, cost: 460, src: 'Samsung MY Service' },
  { name: 'Xiaomi Pad 6', cat: 'tablet', wh: 33.6, cost: 290, src: 'Xiaomi MY Official' },
  // Laptops
  { name: 'MacBook Air 13" / 15" (M1 / M2 / M3)', cat: 'laptop', wh: 55.0, cost: 749, src: 'Apple MY (Machines/Switch)' },
  { name: 'MacBook Pro 14" / 16" (M1–M4)', cat: 'laptop', wh: 78.0, cost: 929, src: 'Apple MY (Machines/Switch)' },
  { name: 'ASUS Zenbook / Vivobook Series', cat: 'laptop', wh: 63.0, cost: 460, src: 'ASUS MY Service' },
  { name: 'ASUS ROG / TUF Gaming Laptop', cat: 'laptop', wh: 76.0, cost: 580, src: 'ASUS MY Service' },
  { name: 'Lenovo IdeaPad / Yoga / ThinkPad', cat: 'laptop', wh: 57.0, cost: 480, src: 'Lenovo MY Service' },
  { name: 'HP Pavilion / Envy / Spectre', cat: 'laptop', wh: 55.0, cost: 470, src: 'HP MY Service' },
  { name: 'Dell Inspiron / XPS Series', cat: 'laptop', wh: 60.0, cost: 520, src: 'Dell MY Service' },
  { name: 'Acer Swift / Aspire / Nitro', cat: 'laptop', wh: 54.0, cost: 430, src: 'Acer MY Service' },
];

export function resolveDeviceModel(raw, fallbackCat = 'phone') {
  const q = String(raw || '').trim();
  if (!q) {
    const d = DEVICES[fallbackCat] || DEVICES.phone;
    return { name: d.name, cat: fallbackCat, wh: d.wh, cost: d.cost, src: 'Standard MY estimate', isDefault: true };
  }
  const ql = q.toLowerCase();
  let match =
    MODEL_DB.find((m) => m.name.toLowerCase() === ql) ||
    MODEL_DB.find((m) => m.name.toLowerCase().includes(ql) || ql.includes(m.name.toLowerCase().split(' (')[0]));

  if (!match) {
    if (/iphone/.test(ql)) {
      const isProMax = /pro\s*max|plus/.test(ql);
      const is16 = /16/.test(ql);
      const is1415 = /14|15/.test(ql);
      match = { name: q, cat: 'phone', wh: isProMax ? 17.2 : 13.0, cost: is16 ? 549 : is1415 ? 479 : 429, src: 'Apple MY Official Tier' };
    } else if (/ipad/.test(ql)) {
      const isPro = /pro/.test(ql);
      match = { name: q, cat: 'tablet', wh: isPro ? 36.5 : 28.9, cost: isPro ? 699 : 589, src: 'Apple MY Official Tier' };
    } else if (/macbook/.test(ql)) {
      const isPro = /pro/.test(ql);
      match = { name: q, cat: 'laptop', wh: isPro ? 78.0 : 55.0, cost: isPro ? 929 : 749, src: 'Apple MY Official Tier' };
    } else if (/galaxy\s*tab|matepad|pad/.test(ql)) {
      match = { name: q, cat: 'tablet', wh: 32.0, cost: 420, src: 'MY Authorised Tablet Avg' };
    } else if (/s2[12345]|ultra|fold|flip/.test(ql)) {
      match = { name: q, cat: 'phone', wh: 18.0, cost: 380, src: 'Samsung MY Flagship Tier' };
    } else if (/rog|tuf|legion|omen|predator|alienware|gaming/.test(ql)) {
      match = { name: q, cat: 'laptop', wh: 76.0, cost: 580, src: 'MY Gaming Laptop Service' };
    } else if (/thinkpad|zenbook|xps|spectre|surface|mac|laptop|notebook|ideapad|vivobook|pavilion|inspiron|swift|aspire/.test(ql)) {
      match = { name: q, cat: 'laptop', wh: 58.0, cost: 480, src: 'MY Authorised Laptop Service' };
    } else {
      const base = DEVICES[fallbackCat] || DEVICES.phone;
      match = { name: q, cat: fallbackCat, wh: base.wh, cost: base.cost, src: 'Estimated MY Service' };
    }
  }
  return { ...match, isDefault: false };
}

export function detectHardwareModel() {
  const ua = navigator.userAgent || '';
  const touch = navigator.maxTouchPoints || 0;
  const sw = window.screen ? window.screen.width : 1280;
  const sh = window.screen ? window.screen.height : 800;
  const dpr = Math.round((window.devicePixelRatio || 1) * 10) / 10;
  const cores = navigator.hardwareConcurrency || 4;
  const ram = navigator.deviceMemory || null;

  let gpu = '';
  try {
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl') || cv.getContext('experimental-webgl');
    if (gl) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) gpu = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '';
    }
  } catch {
    // ignore WebGL restrictions
  }

  let cat = 'laptop';
  let osLabel = 'Desktop';
  let matchedModel = 'Lenovo IdeaPad / Yoga / ThinkPad';

  if (/iPhone/.test(ua)) {
    cat = 'phone';
    osLabel = 'iOS';
    matchedModel = Math.max(sw, sh) >= 920 ? 'iPhone 16 Pro Max' : 'iPhone 15 / 15 Pro';
  } else if (/iPad/.test(ua) || (/Macintosh/.test(ua) && touch > 1)) {
    cat = 'tablet';
    osLabel = 'iPadOS';
    matchedModel = Math.max(sw, sh) >= 1180 ? 'iPad Pro 11" / 13" (M2 / M4)' : 'iPad Air (M1 / M2)';
  } else if (/Android/.test(ua)) {
    const isTablet = !/Mobile/.test(ua) || Math.min(sw, sh) >= 600;
    cat = isTablet ? 'tablet' : 'phone';
    osLabel = 'Android';
    if (isTablet) {
      matchedModel = /Xiaomi|Redmi/i.test(ua) ? 'Xiaomi Pad 6' : 'Samsung Galaxy Tab S9 / S8';
    } else if (/Pixel/i.test(ua)) {
      matchedModel = 'Google Pixel 8 / Pixel 9 Pro';
    } else if (/Xiaomi|Redmi|POCO/i.test(ua)) {
      matchedModel = 'Xiaomi 14 / Redmi Note 13 Pro';
    } else if (/OPPO|CPH/i.test(ua)) {
      matchedModel = 'OPPO Reno 11 / Find X7';
    } else if (/vivo/i.test(ua)) {
      matchedModel = 'Vivo V30 / X100 Series';
    } else if (/SM-S928|SM-S918/i.test(ua)) {
      matchedModel = 'Samsung Galaxy S24 Ultra';
    } else if (/SM-S92|SM-S91/i.test(ua)) {
      matchedModel = 'Samsung Galaxy S24 / S24+';
    } else {
      matchedModel = 'Samsung Galaxy A55 / A35 / A-Series';
    }
  } else if (/Macintosh/.test(ua)) {
    cat = 'laptop';
    osLabel = 'macOS';
    matchedModel = cores >= 10 || Math.max(sw, sh) >= 1512 ? 'MacBook Pro 14" / 16" (M1–M4)' : 'MacBook Air 13" / 15" (M1 / M2 / M3)';
  } else {
    cat = 'laptop';
    osLabel = /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'Desktop';
    if (/rtx|gtx|radeon rx|rog|tuf|legion|nitro|omen/i.test(gpu) || cores >= 14) {
      matchedModel = 'ASUS ROG / TUF Gaming Laptop';
    } else if (/asus|zenbook|vivobook/i.test(gpu)) {
      matchedModel = 'ASUS Zenbook / Vivobook Series';
    } else if (/hp|pavilion|envy|spectre/i.test(gpu)) {
      matchedModel = 'HP Pavilion / Envy / Spectre';
    } else if (/dell|xps|inspiron/i.test(gpu)) {
      matchedModel = 'Dell Inspiron / XPS Series';
    } else if (/acer|swift|aspire/i.test(gpu)) {
      matchedModel = 'Acer Swift / Aspire / Nitro';
    } else {
      matchedModel = 'Lenovo IdeaPad / Yoga / ThinkPad';
    }
  }

  const summaryParts = [
    osLabel,
    `${cores}-core CPU`,
    ram ? `${ram}GB RAM` : null,
    `${sw}×${sh} @${dpr}x`,
    touch > 0 ? `${touch}-pt touch` : null,
    gpu ? gpu.slice(0, 32) : null,
  ].filter(Boolean);

  return { cat, matchedModel, summary: summaryParts.join(' · ') };
}

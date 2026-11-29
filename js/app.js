import {
  TNB_TARIFFS,
  GRID,
  TREAT_COST,
  L100,
  K_LIFE,
  makeCouponCode,
  computeBatteryImpact,
  getBatteryStatus,
  readMigratedStorage,
} from './core.js';
import {
  drawPixelIcon,
  renderAllPixelIcons,
  drawTopBatteryPixelIcon,
  drawEightyLogo,
} from './pixels.js';
import {
  SCENES,
  drawScene,
  drawSceneOverlay,
  sceneImage,
} from './scenery.js';
import { createPetAudio } from './audio.js';
import {
  PET_CATALOG,
  OUTFIT_CATALOG,
  drawCat,
  drawQuad,
  drawFrog,
  drawSnake,
  drawPetThumbnail,
} from './pets.js';
import {
  DEVICES,
  MODEL_DB,
  resolveDeviceModel,
  detectHardwareModel,
} from './devices.js';
import { makeQrSvg } from './qrcode.js';

const audio = createPetAudio();

// Account session (migrated cleanly from legacy wattpet_user -> eighty_user)
function hash32(str) {
  let h = 2166136261;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(36);
}

function readSession() {
  try {
    const raw = readMigratedStorage(localStorage, 'eighty_user', 'wattpet_user', null);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

let SESSION = readSession();
let ACCT = SESSION && SESSION.id ? SESSION.id : '';

function storeKey(base) {
  return `eighty_${base}${ACCT ? '_' + ACCT : ''}`;
}
function legacyKey(base) {
  return `wattpet_${base}${ACCT ? '_' + ACCT : ''}`;
}
function readKey(base, fallback = null) {
  return readMigratedStorage(localStorage, storeKey(base), legacyKey(base), fallback);
}
function writeKey(base, value) {
  try {
    localStorage.setItem(storeKey(base), String(value));
  } catch {
    // ignore storage quota errors
  }
}

const state = {
  page: 'sanctuary',
  device: 'phone',
  modelName: 'Standard Phone',
  customSpec: null,
  detectedHwSummary: '',
  horizon: 'month',
  tariffTier: 'standard',
  battery: 68,
  charging: false,
  batterySource: 'default',
  batteryUpdatedAt: 0,
  leaves: 300,
  outfit: 'none',
  animal: 'cat',
  previewOutfit: null,
  previewAnimal: null,
  petName: 'Mochi',
  showPet: true,
  sceneId: 'night',
  sceneIdx: 1,
  customVideoUrl: null,
  soundOn: true,
  themePref: 'auto',
  lang: 'en',
  boop: 0,
  jump: 0,
  t: 0,
  dt: 1,
  exposure: 1,
  highSince: 0,
  notified80: false,
  lastHealthyTick: Date.now(),
  // 10-second idle sleepiness tracker
  lastInteractTs: Date.now(),
  idleState: 'awake', // 'awake' | 'drowsy' | 'asleep'
  idleCurl: 0,
  // Interactive spotlight tour state
  tourActive: false,
  tourStep: 0,
};

const REWARDS = [
  {
    id: 'kopi',
    short: 'KOPI',
    title: 'RM 3 off with a reusable cup',
    tagLabel: 'Eco Cup',
    pxIcon: 'kopi',
    cost: 400,
    validDays: 30,
    theme: 'meadow',
    desc: 'Bring your own reusable cup to a participating campus or local eatery.',
    how: 'Show this code at the counter of an Eighty eco-partner.',
  },
  {
    id: 'tree',
    short: 'TREE',
    title: 'Plant a rainforest sapling',
    tagLabel: 'Nature',
    pxIcon: 'tree',
    cost: 650,
    validDays: 60,
    theme: 'forest',
    desc: 'A native sapling planted with local Malaysian conservation partners.',
    how: 'Keep this code. Your sapling is included in the next planting round.',
  },
  {
    id: 'care',
    short: 'CARE',
    title: 'RM 15 device care voucher',
    tagLabel: 'Care',
    pxIcon: 'wrench',
    cost: 900,
    validDays: 45,
    theme: 'dusk',
    desc: 'Port cleaning and battery health check to extend your device lifespan.',
    how: 'Show this code at an Eighty partner repair workshop.',
  },
];

const TIERS = [
  { min: 0, n: 'Sprout' },
  { min: 500, n: 'Sapling' },
  { min: 1500, n: 'Tree' },
  { min: 3500, n: 'Forest' },
];

const CHECKIN = [10, 15, 20, 25, 30, 40, 60];

const QUESTS = [
  { id: 'pet', px: 'paw', label: 'Pet your buddy', hint: '+5 per pet', cap: 50 },
  { id: 'zone', px: 'leaf', label: 'Stay in the healthy zone', hint: '+2 every 5 min', cap: 40 },
  { id: 'unplug', px: 'plug', label: 'Unplug around 80%', hint: '+15 each time', cap: 45 },
];

// 16 in-depth milestone badges with progress inspection
const BADGES = [
  {
    id: 'pet',
    px: 'paw',
    n: 'First Pet',
    cat: 'Companion Bond',
    desc: 'Give your companion its very first gentle pat.',
    progress: () => [Math.min(1, game.stats.pets || 0), 1, 'pets'],
    test: () => (game.stats.pets || 0) >= 1,
  },
  {
    id: 'pet10',
    px: 'heart',
    n: 'Best Friend',
    cat: 'Companion Bond',
    desc: 'Pet your companion 10 times to build a calm daily ritual.',
    progress: () => [Math.min(10, game.stats.pets || 0), 10, 'pets'],
    test: () => (game.stats.pets || 0) >= 10,
  },
  {
    id: 'pet50',
    px: 'star',
    n: 'Sanctuary Bond',
    cat: 'Companion Bond',
    desc: 'Share 50 affectionate pats with your battery companions.',
    progress: () => [Math.min(50, game.stats.pets || 0), 50, 'pets'],
    test: () => (game.stats.pets || 0) >= 50,
  },
  {
    id: 'wake1',
    px: 'moon',
    n: 'Wake-Up Call',
    cat: 'Companion Bond',
    desc: 'Let your buddy doze off after 10 seconds idle, then gently tap to wake it.',
    progress: () => [Math.min(1, game.stats.wakes || 0), 1, 'wakes'],
    test: () => (game.stats.wakes || 0) >= 1,
  },
  {
    id: 'unplug',
    px: 'plug',
    n: 'Sweet Spot',
    cat: '80% Mastery',
    desc: 'Unplug your device near the 80% marker (76%–86%) once.',
    progress: () => [Math.min(1, game.stats.unplugs || 0), 1, 'unplugs'],
    test: () => (game.stats.unplugs || 0) >= 1,
  },
  {
    id: 'unplug5',
    px: 'shield',
    n: '80% Guardian',
    cat: '80% Mastery',
    desc: 'Stop charging near 80% five times to cut lithium voltage wear.',
    progress: () => [Math.min(5, game.stats.unplugs || 0), 5, 'unplugs'],
    test: () => (game.stats.unplugs || 0) >= 5,
  },
  {
    id: 'unplug15',
    px: 'trophy',
    n: 'Battery Master',
    cat: '80% Mastery',
    desc: 'Log 15 smart 80% unplugs — protecting years of battery life.',
    progress: () => [Math.min(15, game.stats.unplugs || 0), 15, 'unplugs'],
    test: () => (game.stats.unplugs || 0) >= 15,
  },
  {
    id: 'week',
    px: 'leaf',
    n: 'Healthy Week',
    cat: '80% Mastery',
    desc: 'Keep your 7-day Eighty Score at 70% or higher inside the 20%–80% zone.',
    progress: () => {
      const w = weekPctNow();
      return [w === null ? 0 : Math.min(70, Math.round(w)), 70, '% score'];
    },
    test: () => {
      const w = weekPctNow();
      return w !== null && w >= 70;
    },
  },
  {
    id: 's3',
    px: 'flame',
    n: '3-Day Streak',
    cat: 'Consistency',
    desc: 'Check in for 3 days in a row.',
    progress: () => [Math.min(3, game.streak || 0), 3, 'days'],
    test: () => (game.streak || 0) >= 3,
  },
  {
    id: 's7',
    px: 'flame',
    n: '7-Day Streak',
    cat: 'Consistency',
    desc: 'Complete a full 7-day check-in week.',
    progress: () => [Math.min(7, game.streak || 0), 7, 'days'],
    test: () => (game.streak || 0) >= 7,
  },
  {
    id: 'leaf',
    px: 'sprout',
    n: 'Leaf Collector',
    cat: 'Impact & Growth',
    desc: 'Earn 500 lifetime leaves through healthy habits.',
    progress: () => [Math.min(500, game.lifetime || 0), 500, 'leaves'],
    test: () => (game.lifetime || 0) >= 500,
  },
  {
    id: 'leaf1500',
    px: 'tree',
    n: 'Canopy Keeper',
    cat: 'Impact & Growth',
    desc: 'Earn 1,500 lifetime leaves and reach Tree tier.',
    progress: () => [Math.min(1500, game.lifetime || 0), 1500, 'leaves'],
    test: () => (game.lifetime || 0) >= 1500,
  },
  {
    id: 'coupon',
    px: 'gift',
    n: 'First Perk',
    cat: 'Impact & Growth',
    desc: 'Redeem your leaves for a real partner coupon.',
    progress: () => [Math.min(1, game.coupons.length), 1, 'coupons'],
    test: () => game.coupons.length >= 1,
  },
  {
    id: 'dress',
    px: 'flower',
    n: 'First Outfit',
    cat: 'Sanctuary Style',
    desc: 'Unlock a sprout, flower crown, or sun hat for your companion.',
    progress: () => [Math.min(1, game.owned.length), 1, 'outfits'],
    test: () => game.owned.length >= 1,
  },
  {
    id: 'pal1',
    px: 'cat',
    n: 'New Friend',
    cat: 'Sanctuary Style',
    desc: 'Welcome a second animal companion into your sanctuary.',
    progress: () => [Math.min(1, game.ownedPets.length), 1, 'unlocked'],
    test: () => game.ownedPets.length >= 1,
  },
  {
    id: 'scene3',
    px: 'compass',
    n: 'World Wanderer',
    cat: 'Sanctuary Style',
    desc: 'Explore 3 different atmospheric sanctuary sceneries.',
    progress: () => [Math.min(3, (game.stats.scenes || ['night']).length), 3, 'scenes'],
    test: () => (game.stats.scenes || []).length >= 3,
  },
];

const TIPS = [
  'Keeping your battery between 20% and 80% puts far less chemical strain on it than full charges.',
  'Heat is a battery’s worst enemy. Remove thick insulated cases during fast charging.',
  'Plug in around 20% instead of letting your battery drain down to 0% repeatedly.',
  'If your phone or laptop feels warm, let it cool for a few minutes before charging.',
  'Lowering screen brightness slightly is the simplest way to stretch a single charge.',
  'Idle wall adapters still draw phantom power. Flip the Malaysian 3-pin wall socket switch off when done.',
  'Standard charging is gentler on lithium-ion cells than fast charging when you are not in a rush.',
  'Storing a spare device for months? Leave the battery near 50% charge.',
  'Keeping your operating system updated often brings quieter background power management.',
  'Turn off background refresh for apps you rarely open.',
  'Every battery is rated for a set number of full charge cycles. Partial cycles stretch its years.',
  'Use a certified charger to protect both battery longevity and charging safety.',
  'Laptops plugged in all week last much longer with an 80% charge limit enabled.',
  'Dark mode reduces display power draw noticeably on phones with OLED screens.',
];

const PET_LINES = [
  'Right behind the ears — that feels cozy.',
  'Unplugging around 80% keeps things cool and calm.',
  'Healthy cells last years longer with partial cycles.',
  'Thanks for flipping off the wall socket switch.',
  'Quiet charge, smaller footprint today.',
  'Peaceful and happy inside the 20% to 80% zone.',
];
const WAKE_LINES = [
  'Yawn... oh hi! Ready to guard 80% again.',
  'Stretching my paws... thanks for checking in.',
  'Woke up cozy! How is the battery looking?',
];
const IDLE_LINES = [
  'Staying between 20% and 80% protects your battery.',
  'A cooler battery holds its capacity much longer.',
  'Check in daily to keep your streak growing.',
  'Tap me anytime for a voice greeting and +5 leaves.',
];
const SLEEPY_LINES = [
  'Zzz... battery is low, resting my paws.',
  'Soft nap... wake me when we reach 20%.',
  'Saving energy while the charge is low...',
];
const ALERT_LINES = [
  'Over 80% — ready to unplug whenever you are.',
  'Reached the sweet spot. Unplugging now prevents top-off wear.',
  'Battery is plenty full for the day.',
];

// Clean Bahasa Malaysia translations (zero emojis)
const MS = {
  'Home': 'Utama',
  'Rewards': 'Ganjaran',
  'Settings': 'Tetapan',
  'Your 80% battery buddy': 'Rakan bateri 80% anda',
  'Healthy zone': 'Zon sihat',
  'Healthy': 'Sihat',
  'Charging gently': 'Mengecas perlahan',
  'Charging': 'Mengecas',
  'Running low': 'Bateri rendah',
  'Low battery': 'Bateri rendah',
  'Time to unplug': 'Masa untuk cabut',
  'Unplug now': 'Cabut sekarang',
  'Over 80%': 'Melebihi 80%',
  'Update needed': 'Perlu kemas kini',
  'Optimal 20%–80% lifespan protection active': 'Perlindungan hayat bateri 20%–80% aktif',
  'Charging inside the safe 20%–80% zone': 'Mengecas dalam zon selamat 20%–80%',
  'Unplug now to avoid high-voltage wear': 'Cabut sekarang untuk elak kehausan voltan tinggi',
  'Plug in soon to prevent deep discharge': 'Cas tidak lama lagi untuk elak bateri kosong',
  'Tap pet for +5 leaves': 'Ketuk haiwan untuk +5 daun',
  'Battery': 'Bateri',
  'Update': 'Kemas kini',
  'CO2 saved': 'CO2 dijimatkan',
  'Money saved': 'Wang dijimatkan',
  'Treats worth': 'Nilai hidangan',
  'Next reward': 'Ganjaran seterusnya',
  'View rewards': 'Lihat ganjaran',
  'Your Eighty Score': 'Skor Eighty anda',
  'Daily battery tip': 'Petua bateri harian',
  'This month': 'Bulan ini',
  'This year': 'Tahun ini',
  'Good battery habits, real perks': 'Tabiat bateri baik, ganjaran sebenar',
  'Your leaves': 'Daun anda',
  'Daily check-in': 'Daftar masuk harian',
  "Claim today's leaves": 'Tuntut daun hari ini',
  'Come back tomorrow': 'Datang semula esok',
  "Today's quests": 'Misi hari ini',
  'My coupons': 'Kupon saya',
  'Badges': 'Lencana',
  'Shop': 'Kedai',
  'Appearance': 'Paparan',
  'Auto': 'Auto',
  'Light': 'Cerah',
  'Dark': 'Gelap',
  'Language': 'Bahasa',
  'Scenery': 'Pemandangan',
  'Your pet': 'Haiwan anda',
  'Reminders & sounds': 'Peringatan & pengiraan',
  'Pet sounds': 'Bunyi haiwan',
  'Warm realistic voices for all 6 companions': 'Suara lembut & realistik untuk kesemua 6 haiwan',
  'Test sound': 'Uji bunyi',
  '80% charge reminder': 'Peringatan cas 80%',
  'Nudge me to unplug at 80%': 'Ingatkan saya cabut pengecas pada 80%',
  'Wall switch reminder': 'Peringatan suis dinding',
  'Remind me to switch off the socket': 'Ingatkan saya matikan suis soket',
  'Pause unused tabs': 'Jeda tab tidak digunakan',
  'Count idle browser tab savings': 'Kira penjimatan tab pelayar terbiar',
  'Show companion': 'Tunjuk haiwan',
  'Turn off to enjoy only the scenery': 'Matikan untuk nikmati pemandangan sahaja',
  'Install app': 'Pasang aplikasi',
  'Add Eighty to your home screen': 'Tambah Eighty ke skrin utama anda',
  'Install Eighty': 'Pasang Eighty',
  'My device': 'Peranti saya',
  'Export & share': 'Eksport & kongsi',
  'Download CSV': 'Muat turun CSV',
  'Copy summary': 'Salin ringkasan',
  'Share impact card': 'Kongsi kad impak',
  'Support Eighty': 'Sokong Eighty',
  'Buy me a coffee': 'Belanja saya secawan kopi',
  'Email tingteckyang@gmail.com': 'E-mel tingteckyang@gmail.com',
  'Copy email address': 'Salin alamat e-mel',
  'Sunny Meadow': 'Padang Cerah',
  'Firefly Night': 'Malam Kelip-kelip',
  'Forest Stream': 'Anak Sungai Hutan',
  'Milky Way': 'Bima Sakti',
  'Rainy Leaves': 'Daun Berhujan',
  'Golden Dusk': 'Senja Keemasan',
  'Use my own video': 'Guna video sendiri',
  'Close': 'Tutup',
  'Save': 'Simpan',
  'Continue as guest': 'Teruskan sebagai tetamu',
};

let game = {
  leaves: 300,
  lifetime: 300,
  streak: 0,
  lastCheckin: '',
  coupons: [],
  owned: [],
  ownedPets: [],
  badges: {},
  stats: { pets: 0, unplugs: 0, wakes: 0, scenes: ['night'] },
  daily: {},
  week: {},
  notified: {},
  expiryNotified: {},
};

const $ = (id) => document.getElementById(id);

function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function fmtDate(ts) {
  const d = new Date(ts);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function loadGame() {
  try {
    const raw = readKey('rewards_v1', null);
    if (raw) {
      const parsed = JSON.parse(raw);
      game = {
        ...game,
        ...parsed,
        stats: {
          pets: 0,
          unplugs: 0,
          wakes: 0,
          scenes: ['night'],
          ...(parsed.stats || {}),
        },
        daily: parsed.daily || {},
        week: parsed.week || {},
        owned: Array.isArray(parsed.owned) ? parsed.owned : [],
        ownedPets: Array.isArray(parsed.ownedPets) ? parsed.ownedPets : [],
        coupons: Array.isArray(parsed.coupons) ? parsed.coupons : [],
        badges: parsed.badges || {},
        notified: parsed.notified || {},
        expiryNotified: parsed.expiryNotified || {},
      };
      if (!Array.isArray(game.stats.scenes) || !game.stats.scenes.length) {
        game.stats.scenes = ['night'];
      }
    }
  } catch {
    // use defaults
  }
  state.leaves = typeof game.leaves === 'number' ? game.leaves : 300;
  state.outfit = readKey('outfit', 'none') || 'none';
  state.animal = readKey('animal', 'cat') || 'cat';
  state.petName = readKey('pet_name', 'Mochi') || 'Mochi';
  state.soundOn = readKey('sound', '1') !== '0';
  state.showPet = readKey('show_pet', '1') !== '0';
  state.tariffTier = readKey('tariff', 'standard') === 'high' ? 'high' : 'standard';
  state.themePref = readMigratedStorage(localStorage, 'eighty_theme', 'wattpet_theme', 'auto') || 'auto';
  state.lang = readMigratedStorage(localStorage, 'eighty_lang', 'wattpet_lang', 'en') || 'en';
  const savedScene = readKey('scene', 'night');
  const idx = SCENES.findIndex((s) => s.id === savedScene);
  state.sceneIdx = idx >= 0 ? idx : 1;
  state.sceneId = SCENES[state.sceneIdx].id;
  if (!game.stats.scenes.includes(state.sceneId)) {
    game.stats.scenes.push(state.sceneId);
  }
  const expVal = parseFloat(readKey('exposure', '1'));
  if (expVal > 0 && expVal <= 1) state.exposure = expVal;
  rollDaily();
}

function saveGame() {
  game.leaves = state.leaves;
  writeKey('rewards_v1', JSON.stringify(game));
}

function rollDaily() {
  const k = todayKey();
  if (game.daily.date !== k) {
    game.daily = { date: k, pet: 0, zone: 0, unplug: 0 };
    saveGame();
  }
}

function streakNow() {
  if (!game.lastCheckin) return 0;
  const today = todayKey();
  const yest = todayKey(new Date(Date.now() - 864e5));
  if (game.lastCheckin === today || game.lastCheckin === yest) return game.streak || 0;
  return 0;
}

function canCheckin() {
  return game.lastCheckin !== todayKey();
}

function currentTier() {
  let t = TIERS[0];
  TIERS.forEach((x) => {
    if (game.lifetime >= x.min) t = x;
  });
  return t;
}

// Non-blocking floating toast (pointer-events: none in CSS, positioned above sticky bottomNav)
let toastTimer = null;
function showToast(msg) {
  let el = $('appToast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'appToast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  el.textContent = translateText(msg);
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('is-visible');
  }, 2400);
}

// Floating caption over pet stage
function say(msg) {
  const host = $('captionHost');
  if (!host) return;
  const el = document.createElement('div');
  el.className = 'cap';
  el.textContent = translateText(msg);
  el.style.left = `${14 + Math.random() * 24}%`;
  el.style.top = `${16 + Math.random() * 14}%`;
  el.style.setProperty('--dx', `${Math.round((Math.random() - 0.5) * 26)}px`);
  el.style.setProperty('--dy', `${-26 - Math.round(Math.random() * 18)}px`);
  host.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

// Theme management
function applyTheme() {
  const dark =
    state.themePref === 'dark' ||
    (state.themePref === 'auto' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#0F1613' : '#1D6F52');
  [
    ['thAuto', 'auto'],
    ['thLight', 'light'],
    ['thDark', 'dark'],
  ].forEach(([id, val]) => {
    const b = $(id);
    if (b) b.classList.toggle('is-active', state.themePref === val);
  });
}

function setTheme(pref) {
  state.themePref = pref;
  try {
    localStorage.setItem('eighty_theme', pref);
  } catch {
    // ignore
  }
  applyTheme();
}

function setTariffTier(tier) {
  state.tariffTier = tier === 'high' ? 'high' : 'standard';
  writeKey('tariff', state.tariffTier);
  $('tariffStd')?.classList.toggle('is-active', state.tariffTier === 'standard');
  $('tariffHigh')?.classList.toggle('is-active', state.tariffTier === 'high');
  recalcImpact();
  showToast(`TNB rate: RM ${TNB_TARIFFS[state.tariffTier].rate.toFixed(4)}/kWh`);
}

// Language translation helper
function translateText(text) {
  if (state.lang !== 'ms') return text;
  const clean = String(text || '').trim();
  if (Object.prototype.hasOwnProperty.call(MS, clean)) return MS[clean];
  return text;
}

function applyLanguage() {
  document.documentElement.lang = state.lang === 'ms' ? 'ms' : 'en';
  const enBtn = $('langEn');
  const msBtn = $('langMs');
  if (enBtn) enBtn.classList.toggle('is-active', state.lang === 'en');
  if (msBtn) msBtn.classList.toggle('is-active', state.lang === 'ms');
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    el.textContent = state.lang === 'ms' && MS[key] ? MS[key] : key;
  });
  updateBatteryUI();
  renderRewardsPage();
  renderSceneButtons();
}

function setLang(l) {
  state.lang = l === 'ms' ? 'ms' : 'en';
  try {
    localStorage.setItem('eighty_lang', state.lang);
  } catch {
    // ignore
  }
  applyLanguage();
  showToast(state.lang === 'ms' ? 'Bahasa ditukar ke BM' : 'Language set to English');
}

// Navigation (Always-sticky bottom app bar)
function switchPage(page, scrollTop = false) {
  state.page = page;
  ['sanctuary', 'rewards', 'settings'].forEach((p) => {
    const el = $('page-' + p);
    if (el) {
      const isCur = p === page;
      el.classList.toggle('hidden', !isCur);
      if (isCur) {
        el.classList.remove('page-in');
        void el.offsetWidth;
        el.classList.add('page-in');
        renderAllPixelIcons(el);
      }
    }
  });
  document.querySelectorAll('.main-nav').forEach((b) => {
    const active = b.dataset.nav === page;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-current', active ? 'page' : 'false');
  });
  if (page !== 'sanctuary') cancelPreview();
  if (page === 'rewards') {
    renderRewardsPage();
  } else if (page === 'sanctuary') {
    touchActivity();
    renderWeek();
    requestAnimationFrame(() => resizeSceneryCanvas());
  } else if (page === 'settings') {
    renderSceneButtons();
  }
  if (scrollTop) window.scrollTo({ top: 0, behavior: 'smooth' });

  // Advance interactive spotlight tutorial if user clicked the highlighted nav tab
  if (state.tourActive) {
    const step = TOUR_STEPS[state.tourStep];
    if (step && ((step.action === 'nav-rewards' && page === 'rewards') || (step.action === 'nav-settings' && page === 'settings'))) {
      setTimeout(() => showTourStep(state.tourStep + 1), 240);
    }
  }
}

// Track activity so pet gently falls asleep after 10 seconds idle
function touchActivity() {
  state.lastInteractTs = Date.now();
  if (state.idleState !== 'awake') {
    state.idleState = 'awake';
    updateBatteryUI();
  }
}

// Battery math & UI
function getActiveSpec() {
  return state.customSpec || DEVICES[state.device] || DEVICES.phone;
}

function getImpactOpts() {
  const checked = (id) => {
    const el = $(id);
    return !el || el.checked;
  };
  return {
    bg: true,
    opt80: checked('opt80'),
    optWall: checked('optWall'),
    optTab: checked('optTab'),
  };
}

function recalcImpact() {
  const days = state.horizon === 'year' ? 365 : 30;
  const imp = computeBatteryImpact(getActiveSpec(), getImpactOpts(), days, state.exposure, K_LIFE, state.tariffTier);
  const co2El = $('impactCo2');
  const rmEl = $('impactRm');
  const treatsEl = $('impactTreats');
  if (co2El) co2El.textContent = `${imp.co2.toFixed(1)} kg`;
  if (rmEl) rmEl.textContent = `RM ${imp.rm.toFixed(2)}`;
  if (treatsEl) treatsEl.textContent = `${imp.treats.toFixed(1)}`;
}

function setHorizon(h) {
  state.horizon = h === 'year' ? 'year' : 'month';
  const bm = $('btnMonth');
  const by = $('btnYear');
  if (bm) bm.classList.toggle('is-active', state.horizon === 'month');
  if (by) by.classList.toggle('is-active', state.horizon === 'year');
  recalcImpact();
}

function build80Meter() {
  const meter = $('eightyMeter');
  if (!meter) return;
  let blocks = '';
  for (let i = 0; i < 20; i++) blocks += '<i></i>';
  meter.innerHTML = `${blocks}<span id="pmFlag" class="pm-flag">80</span>`;
}

function render80Meter(level, charging) {
  const meter = $('eightyMeter');
  if (!meter) return;
  const bars = meter.querySelectorAll('i');
  const onCount = Math.max(0, Math.min(20, Math.round(level / 5)));
  bars.forEach((b, idx) => {
    const isOn = idx < onCount;
    b.classList.toggle('on', isOn);
    let col = '#1D6F52';
    if (level < 20) col = '#C84B43';
    else if (idx >= 16) col = charging ? '#E06D2B' : '#E5A92E';
    else if (idx >= 14) col = '#258761';
    b.style.setProperty('--c', col);
  });
  const flag = $('pmFlag');
  if (flag) {
    flag.classList.toggle('glow', charging && level >= 80);
  }
}

function updateBatteryUI() {
  const stale =
    state.batterySource !== 'api' &&
    state.batteryUpdatedAt > 0 &&
    Date.now() - state.batteryUpdatedAt > 1800 * 1000;
  const status = getBatteryStatus(state.battery, state.charging, stale, state.petName, state.idleState);

  const pctEl = $('battPct');
  if (pctEl) pctEl.textContent = `${state.battery}%`;
  const titleEl = $('battStatusTitle');
  if (titleEl) {
    titleEl.textContent = translateText(status.title);
    titleEl.style.color =
      status.zone === 'high' ? 'var(--persimmon)' : status.zone === 'low' ? 'var(--coral)' : 'var(--pine)';
  }
  const subEl = $('battStatusSub');
  if (subEl) subEl.textContent = translateText(status.subText);

  const moodEl = $('stageMoodText');
  if (moodEl) moodEl.textContent = status.mood;

  const hintEl = $('petHintPill');
  if (hintEl) {
    hintEl.textContent =
      state.idleState === 'asleep' && state.battery >= 20
        ? `Zzz · tap to wake ${state.petName}`
        : translateText('Tap pet for +5 leaves');
  }

  const badgeEl = $('stageBattText');
  if (badgeEl) {
    badgeEl.textContent = `${state.battery}%${state.charging ? ' · Charging' : ''}`;
  }

  const ageEl = $('chargeAgeText');
  if (ageEl) {
    if (state.charging && state.battery >= 100) {
      const mins = state.highSince ? Math.floor((Date.now() - state.highSince) / 60000) : 0;
      ageEl.textContent = mins < 1 ? 'Just reached 100%' : `At 100% for ${mins} min`;
      ageEl.classList.remove('hidden');
    } else if (state.charging && state.battery >= 80) {
      ageEl.textContent = 'Past 80% target';
      ageEl.classList.remove('hidden');
    } else {
      ageEl.classList.add('hidden');
    }
  }

  const srcEl = $('battSourceHint');
  if (srcEl) {
    if (state.batterySource === 'api') {
      srcEl.textContent = 'Live battery sync';
    } else if (state.batteryUpdatedAt) {
      const mins = Math.floor((Date.now() - state.batteryUpdatedAt) / 60000);
      srcEl.textContent = mins < 1 ? 'Updated just now' : `Updated ${mins} min ago`;
    } else {
      srcEl.textContent = 'Tap Update to match your device';
    }
  }

  drawTopBatteryPixelIcon(state.battery, state.charging);
  render80Meter(state.battery, state.charging);
}

function recordWeekSample(msDelta) {
  if (msDelta <= 0 || msDelta > 600000) return;
  const k = todayKey();
  if (!game.week[k]) game.week[k] = { h: 0, t: 0 };
  game.week[k].t += msDelta;
  const healthy = state.battery >= 20 && !(state.charging && state.battery >= 80);
  if (healthy) game.week[k].h += msDelta;
  const keys = Object.keys(game.week).sort();
  while (keys.length > 7) {
    delete game.week[keys.shift()];
  }
}

function weekPctNow() {
  let h = 0;
  let t = 0;
  Object.values(game.week || {}).forEach((v) => {
    h += v.h || 0;
    t += v.t || 0;
  });
  return t >= 60000 ? (h / t) * 100 : null;
}

function renderWeek() {
  const scoreEl = $('weekScoreVal');
  const noteEl = $('weekScoreNote');
  const barsEl = $('weekBars');
  const pct = weekPctNow();
  if (scoreEl) scoreEl.textContent = pct === null ? '--' : `${Math.round(pct)}`;
  if (noteEl) {
    noteEl.textContent =
      pct === null
        ? 'Keep Eighty open or update your battery to build your 7-day score.'
        : 'Percentage of tracked time spent inside the 20%–80% healthy zone.';
  }
  if (!barsEl) return;
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const now = new Date();
  const cols = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 864e5);
    const k = todayKey(d);
    const entry = game.week[k];
    const ratio = entry && entry.t > 0 ? Math.min(1, entry.h / entry.t) : 0;
    const hPx = entry && entry.t > 0 ? Math.max(8, Math.round(ratio * 42)) : 6;
    const label = days[(d.getDay() + 6) % 7];
    cols.push(`
      <div class="flex flex-col items-center gap-1.5">
        <div class="w-full h-11 flex items-end justify-center">
          <div class="w-3.5 rounded-t-md transition-all" style="height:${hPx}px;background:${
            entry && entry.t > 0 ? (ratio >= 0.7 ? 'var(--pine)' : 'var(--persimmon)') : 'var(--border)'
          }"></div>
        </div>
        <span class="text-[11px] font-semibold text-muted">${label}</span>
      </div>
    `);
  }
  barsEl.innerHTML = cols.join('');
}

function setBatteryLevel(lvl, charging, source = 'manual') {
  const prevHigh = state.charging && state.battery >= 80;
  state.battery = Math.max(1, Math.min(100, Math.round(lvl)));
  state.charging = !!charging;
  state.batterySource = source;
  state.batteryUpdatedAt = Date.now();
  touchActivity();

  if (state.charging && state.battery >= 100) {
    if (!state.highSince) state.highSince = Date.now();
  } else {
    state.highSince = 0;
  }

  // Reward unplugging right around 80% (76%-86%)
  if (prevHigh && !state.charging && state.battery >= 76 && state.battery <= 86) {
    earnQuestLeaves('unplug', 15);
    game.stats.unplugs = (game.stats.unplugs || 0) + 1;
    saveGame();
    checkBadges();
    showToast('Perfect unplug +15 leaves');
    if (state.soundOn) audio.playChime();
  }

  if (state.charging && state.battery >= 80 && !state.notified80) {
    state.notified80 = true;
    const opt80 = $('opt80');
    if (!opt80 || opt80.checked) {
      sendSystemNotification({
        title: `${state.petName} says: time to unplug`,
        body: `Battery reached ${state.battery}%. Unplugging near 80% extends battery lifespan.`,
        tag: 'eighty-80',
      });
    }
  } else if (!state.charging || state.battery < 78) {
    state.notified80 = false;
  }

  recordWeekSample(60000);
  saveGame();
  updateBatteryUI();
  renderWeek();
}

function initBatteryAPI() {
  if (!navigator.getBattery) return;
  navigator
    .getBattery()
    .then((b) => {
      const sync = () => {
        setBatteryLevel(Math.round(b.level * 100), b.charging, 'api');
      };
      sync();
      b.addEventListener('levelchange', sync);
      b.addEventListener('chargingchange', sync);
    })
    .catch(() => {
      // fallback to manual sync
    });
}

// Rewards, quests, leaves & 16 badges
function earnQuestLeaves(questId, amount) {
  rollDaily();
  const q = QUESTS.find((x) => x.id === questId);
  if (!q) return 0;
  const cur = game.daily[questId] || 0;
  if (cur >= q.cap) return 0;
  const add = Math.min(amount, q.cap - cur);
  game.daily[questId] = cur + add;
  state.leaves += add;
  game.lifetime += add;
  saveGame();
  updateLeavesUI();
  if (state.page === 'rewards') renderQuests();
  return add;
}

function checkBadges() {
  let unlocked = false;
  BADGES.forEach((b) => {
    if (!game.badges[b.id] && b.test()) {
      game.badges[b.id] = Date.now();
      unlocked = true;
      showToast(`Badge unlocked: ${b.n}`);
    }
  });
  if (unlocked) {
    saveGame();
    renderBadges();
  }
}

function updateLeavesUI() {
  const hdrLeaves = $('hdrLeaves');
  if (hdrLeaves) hdrLeaves.textContent = String(state.leaves);
  const hdrStreak = $('hdrStreak');
  if (hdrStreak) hdrStreak.textContent = String(streakNow());
  const rwPoints = $('rewardsPoints');
  if (rwPoints) rwPoints.textContent = String(state.leaves);

  const next = REWARDS.find((r) => r.cost > state.leaves) || REWARDS[REWARDS.length - 1];
  const nn = $('nextRewardName');
  const nb = $('nextRewardBar');
  const nt = $('nextRewardText');
  if (nn) nn.textContent = next.title;
  if (nb) nb.style.width = `${Math.min(100, (state.leaves / next.cost) * 100)}%`;
  if (nt) nt.textContent = state.leaves >= next.cost ? 'Ready to redeem' : `${state.leaves} / ${next.cost}`;

  const dot = $('navDotRewards');
  if (dot) {
    const expiring = game.coupons.some((c) => couponStatus(c) === 'active' && daysLeft(c) <= 3);
    dot.classList.toggle('hidden', !(canCheckin() || expiring));
  }
}

function claimCheckin() {
  if (!canCheckin()) return;
  const s = streakNow() + 1;
  const reward = CHECKIN[(s - 1) % CHECKIN.length];
  game.streak = s;
  game.lastCheckin = todayKey();
  state.leaves += reward;
  game.lifetime += reward;
  saveGame();
  checkBadges();
  updateLeavesUI();
  renderRewardsPage();
  if (state.soundOn) audio.playChime();
  launchConfetti();
  showToast(`Day ${s} check-in: +${reward} leaves`);
}

function couponStatus(c) {
  if (c.used) return 'used';
  if (Date.now() > c.expires) return 'expired';
  return 'active';
}

function daysLeft(c) {
  return Math.max(0, Math.ceil((c.expires - Date.now()) / 864e5));
}

function renderHero() {
  const tier = currentTier();
  const idx = TIERS.findIndex((t) => t.n === tier.n);
  const next = TIERS[idx + 1];
  const pts = $('rewardsPoints');
  if (pts) pts.textContent = String(state.leaves);
  const meta = $('tierMetaLine');
  if (meta) meta.textContent = `${tier.n} tier · ${streakNow()} day streak`;
  const nextEl = $('tierNext');
  if (nextEl) {
    nextEl.textContent = next ? `${game.lifetime} / ${next.min} leaves to ${next.n}` : 'Top tier reached';
  }
  const bar = $('tierBar');
  if (bar) {
    const pct = next ? Math.min(100, ((game.lifetime - tier.min) / (next.min - tier.min)) * 100) : 100;
    bar.style.width = `${pct}%`;
  }
}

function renderCheckin() {
  const claimed = !canCheckin();
  const s = streakNow();
  const filled = claimed ? ((s - 1) % 7) + 1 : s % 7;
  const host = $('checkinDays');
  if (host) {
    host.innerHTML = CHECKIN.map((v, i) => {
      const cls = i < filled ? 'done' : i === filled && !claimed ? 'next' : '';
      const inner = i < filled ? '✓' : `+${v}`;
      return `<div class="flex flex-col items-center gap-1"><div class="day-dot ${cls}">${inner}</div><span class="text-[11px] font-semibold text-muted">D${i + 1}</span></div>`;
    }).join('');
  }
  const btn = $('checkinBtn');
  if (btn) {
    btn.disabled = claimed;
    btn.textContent = claimed ? translateText('Come back tomorrow') : translateText("Claim today's leaves");
  }
  const hint = $('checkinHint');
  if (hint) {
    hint.textContent = claimed ? 'Checked in today' : s > 0 ? 'Keep your streak alive' : 'Start a 7-day streak';
  }
}

function renderQuests() {
  rollDaily();
  const list = $('questList');
  if (!list) return;
  list.innerHTML = QUESTS.map((q) => {
    const got = game.daily[q.id] || 0;
    const done = got >= q.cap;
    return `
      <div>
        <div class="flex items-center justify-between gap-2 text-sm">
          <span class="font-semibold text-ink flex items-center gap-2">
            <canvas data-px="${q.px}" width="32" height="32" class="pixel w-5 h-5 flex-shrink-0"></canvas>
            <span>${q.label}</span>
            <span class="text-xs text-muted font-normal">${q.hint}</span>
          </span>
          <span class="num text-xs font-bold ${done ? 'text-pine' : 'text-secondary'}">${done ? 'Done' : `${got} / ${q.cap}`}</span>
        </div>
        <div class="h-2 rounded-full bg-subtle mt-1.5 overflow-hidden">
          <div class="h-full rounded-full transition-all duration-500" style="width:${Math.min(100, (got / q.cap) * 100)}%;background:${done ? 'var(--pine)' : 'var(--persimmon)'}"></div>
        </div>
      </div>
    `;
  }).join('');
  renderAllPixelIcons(list);
}

const _artCache = {};
function rewardArt(theme) {
  if (!_artCache[theme]) _artCache[theme] = sceneImage(theme, 640, 360);
  return _artCache[theme];
}

function buildRewards() {
  const grid = $('rewardGrid');
  if (!grid) return;
  grid.innerHTML = REWARDS.map((r) => {
    const can = state.leaves >= r.cost;
    const need = r.cost - state.leaves;
    const pct = Math.min(100, Math.round((state.leaves / r.cost) * 100));
    return `
      <article class="e-card overflow-hidden flex flex-col">
        <div class="relative h-40 overflow-hidden">
          <img src="${rewardArt(r.theme)}" alt="${r.title}" class="w-full h-full object-cover ${can ? '' : 'opacity-85'}" />
          <div class="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/20"></div>
          <span class="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-black/60 text-white text-xs font-semibold flex items-center gap-1.5">
            <canvas data-px="${r.pxIcon}" width="32" height="32" class="pixel w-4 h-4"></canvas>
            <span>${r.tagLabel}</span>
          </span>
          <span class="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-[#FDFCF9] text-[#16241D] text-xs font-bold num flex items-center gap-1">
            <span>${r.cost}</span>
            <canvas data-px="leaf" width="32" height="32" class="pixel w-3.5 h-3.5"></canvas>
          </span>
        </div>
        <div class="p-5 flex-1 flex flex-col">
          <h3 class="text-base font-bold text-ink">${r.title}</h3>
          <p class="text-xs text-secondary mt-1.5 flex-1 leading-relaxed">${r.desc}</p>
          <p class="text-xs font-semibold text-pine mt-3">Valid ${r.validDays} days after redeeming</p>
          <div class="h-1.5 rounded-full bg-subtle mt-2.5 overflow-hidden">
            <div class="h-full rounded-full transition-all duration-500" style="width:${pct}%;background:${can ? 'var(--persimmon)' : 'var(--pine)'}"></div>
          </div>
          ${
            can
              ? `<button type="button" data-redeem="${r.id}" class="btn-warm mt-4">Redeem for ${r.cost} leaves</button>`
              : `<button type="button" class="btn-soft mt-4" disabled>${need} more leaves needed</button>`
          }
        </div>
      </article>
    `;
  }).join('');
  renderAllPixelIcons(grid);
  grid.querySelectorAll('[data-redeem]').forEach((btn) => {
    btn.addEventListener('click', () => openRedeemConfirm(btn.dataset.redeem));
  });
}

let rewardTab = 'shop';
function setRewardTab(tab) {
  rewardTab = tab === 'wallet' ? 'wallet' : 'shop';
  const grid = $('rewardGrid');
  const wrap = $('walletWrap');
  if (grid) grid.classList.toggle('hidden', rewardTab !== 'shop');
  if (wrap) wrap.classList.toggle('hidden', rewardTab !== 'wallet');
  const ts = $('tabShop');
  const tw = $('tabWallet');
  if (ts) ts.classList.toggle('is-active', rewardTab === 'shop');
  if (tw) tw.classList.toggle('is-active', rewardTab === 'wallet');
  if (rewardTab === 'wallet') renderWallet();
}

function renderWallet() {
  const list = $('walletList');
  if (!list) return;
  if (!game.coupons.length) {
    list.innerHTML = `
      <div class="sm:col-span-2 e-card p-8 text-center">
        <canvas data-px="gift" width="48" height="48" class="pixel mx-auto w-12 h-12"></canvas>
        <p class="text-base font-bold text-ink mt-3">No coupons yet</p>
        <p class="text-xs text-secondary mt-1">Redeem a reward and your ticket will stay ready right here.</p>
        <button type="button" id="browseRewardsBtn" class="btn-primary mt-5 max-w-[14rem] mx-auto">Browse rewards</button>
      </div>
    `;
    renderAllPixelIcons(list);
    const b = $('browseRewardsBtn');
    if (b) b.addEventListener('click', () => setRewardTab('shop'));
    return;
  }
  const order = { active: 0, expired: 1, used: 2 };
  const items = game.coupons.slice().sort((a, b) => {
    const sa = couponStatus(a);
    const sb = couponStatus(b);
    return sa !== sb ? order[sa] - order[sb] : sa === 'active' ? a.expires - b.expires : b.issued - a.issued;
  });
  list.innerHTML = items
    .map((c) => {
      const r = REWARDS.find((x) => x.id === c.rid) || REWARDS[0];
      const st = couponStatus(c);
      const left = daysLeft(c);
      const statusText = st === 'used' ? 'Used' : st === 'expired' ? 'Expired' : left <= 1 ? 'Last day' : `${left}d left`;
      const statusColor = st === 'active' ? 'text-pine' : st === 'expired' ? 'text-coral' : 'text-muted';
      return `
        <button type="button" data-ticket="${c.id}" class="e-card p-4 text-left flex items-center gap-3.5 hover:border-[var(--pine)] transition ${st !== 'active' ? 'opacity-70' : ''}">
          <span class="w-11 h-11 rounded-xl bg-mint flex items-center justify-center flex-shrink-0">
            <canvas data-px="${r.pxIcon}" width="32" height="32" class="pixel w-6 h-6"></canvas>
          </span>
          <span class="flex-1 min-w-0">
            <span class="block text-sm font-bold text-ink truncate">${c.title}</span>
            <span class="block font-mono-code text-xs text-secondary truncate mt-0.5">${c.code}</span>
          </span>
          <span class="text-xs font-bold flex-shrink-0 ${statusColor}">${statusText}</span>
        </button>
      `;
    })
    .join('');
  renderAllPixelIcons(list);
  list.querySelectorAll('[data-ticket]').forEach((btn) => {
    btn.addEventListener('click', () => showTicket(btn.dataset.ticket));
  });
}

function renderBadges() {
  const grid = $('badgeGrid');
  if (!grid) return;
  grid.innerHTML = BADGES.map((b) => {
    const on = !!game.badges[b.id];
    const [cur, max] = b.progress();
    const pct = Math.min(100, Math.round((cur / max) * 100));
    return `
      <button type="button" data-badge="${b.id}" class="badge-tile ${on ? 'is-earned' : 'opacity-65'}">
        <div class="w-10 h-10 rounded-xl flex items-center justify-center ${on ? 'bg-surface' : 'bg-surface/60 grayscale'}">
          <canvas data-px="${b.px}" width="32" height="32" class="pixel w-6 h-6"></canvas>
        </div>
        <span class="text-[11px] font-bold leading-tight text-ink line-clamp-2">${b.n}</span>
        <div class="w-full h-1 rounded-full bg-surface overflow-hidden mt-0.5">
          <div class="h-full rounded-full" style="width:${on ? 100 : pct}%;background:${on ? 'var(--persimmon)' : 'var(--pine)'}"></div>
        </div>
      </button>
    `;
  }).join('');
  renderAllPixelIcons(grid);
  grid.querySelectorAll('[data-badge]').forEach((btn) => {
    btn.addEventListener('click', () => openBadgeModal(btn.dataset.badge));
  });
  const earnedCount = BADGES.filter((b) => !!game.badges[b.id]).length;
  const count = $('badgeCount');
  if (count) count.textContent = `${earnedCount} / ${BADGES.length}`;
}

function openBadgeModal(bid) {
  const b = BADGES.find((x) => x.id === bid);
  if (!b) return;
  const earnedAt = game.badges[b.id];
  const [cur, max, unit] = b.progress();
  const pct = earnedAt ? 100 : Math.min(100, Math.round((cur / max) * 100));
  openModal(`
    <div class="p-6 text-center">
      <p class="text-[11px] font-bold uppercase tracking-wider text-pine">${b.cat}</p>
      <div class="w-16 h-16 rounded-2xl mx-auto mt-3 flex items-center justify-center border ${
        earnedAt ? 'bg-warm border-[var(--persimmon)]' : 'bg-subtle border-hairline grayscale'
      }">
        <canvas data-px="${b.px}" width="40" height="40" class="pixel w-9 h-9"></canvas>
      </div>
      <h3 class="text-lg font-bold text-ink mt-3">${b.n}</h3>
      <p class="text-xs text-secondary mt-1.5 leading-relaxed">${b.desc}</p>
      <div class="e-subtle p-3.5 mt-4 text-left">
        <div class="flex items-center justify-between text-xs mb-1.5">
          <span class="font-semibold text-secondary">${earnedAt ? 'Unlocked' : 'Progress'}</span>
          <span class="num font-bold ${earnedAt ? 'text-persimmon' : 'text-pine'}">${earnedAt ? fmtDate(earnedAt) : `${cur} / ${max} ${unit}`}</span>
        </div>
        <div class="h-2 rounded-full bg-surface overflow-hidden">
          <div class="h-full rounded-full" style="width:${pct}%;background:${earnedAt ? 'var(--persimmon)' : 'var(--pine)'}"></div>
        </div>
      </div>
      <button type="button" id="closeBadgeBtn" class="btn-primary mt-5">Got it</button>
    </div>
  `);
  $('closeBadgeBtn')?.addEventListener('click', closeModal);
}

function renderRewardsPage() {
  renderHero();
  renderCheckin();
  renderQuests();
  buildRewards();
  renderBadges();
  updateLeavesUI();
  const cnt = $('walletCount');
  if (cnt) {
    const active = game.coupons.filter((c) => couponStatus(c) === 'active').length;
    cnt.textContent = String(active);
    cnt.classList.toggle('hidden', active === 0);
  }
  if (rewardTab === 'wallet') renderWallet();
}

// Modals
function openModal(html) {
  const m = $('rwModal');
  const body = $('rwModalBody');
  if (!m || !body) return;
  body.innerHTML = html;
  m.classList.remove('hidden');
  renderAllPixelIcons(body);
}

function closeModal() {
  const m = $('rwModal');
  if (m) m.classList.add('hidden');
}

function openRedeemConfirm(rid) {
  const r = REWARDS.find((x) => x.id === rid);
  if (!r || state.leaves < r.cost) return;
  openModal(`
    <div class="p-6 text-center">
      <div class="w-14 h-14 rounded-2xl bg-mint mx-auto flex items-center justify-center">
        <canvas data-px="${r.pxIcon}" width="32" height="32" class="pixel w-8 h-8"></canvas>
      </div>
      <h3 class="text-lg font-bold text-ink mt-4">${r.title}</h3>
      <p class="text-xs text-secondary mt-1.5 leading-relaxed">${r.desc}</p>
      <div class="e-subtle p-3.5 mt-4 flex items-center justify-between text-xs">
        <span class="text-secondary">Cost</span>
        <span class="num font-bold text-ink">${r.cost} leaves</span>
      </div>
      <div class="e-subtle p-3.5 mt-2 flex items-center justify-between text-xs">
        <span class="text-secondary">Balance after</span>
        <span class="num font-bold text-pine">${state.leaves - r.cost} leaves</span>
      </div>
      <button type="button" id="confirmRedeemBtn" class="btn-warm mt-5">Redeem now</button>
      <button type="button" id="cancelModalBtn" class="mt-3 text-xs font-semibold text-secondary">Not now</button>
    </div>
  `);
  $('confirmRedeemBtn')?.addEventListener('click', () => completeRedeem(rid));
  $('cancelModalBtn')?.addEventListener('click', closeModal);
}

function completeRedeem(rid) {
  const r = REWARDS.find((x) => x.id === rid);
  if (!r || state.leaves < r.cost) return;
  const issued = Date.now();
  const expires = issued + r.validDays * 864e5;
  const code = makeCouponCode(r.short, expires);
  const coupon = { id: 'c_' + issued.toString(36), rid: r.id, title: r.title, code, issued, expires, used: false };
  state.leaves -= r.cost;
  game.coupons.unshift(coupon);
  saveGame();
  checkBadges();
  renderRewardsPage();
  if (state.soundOn) audio.playChime();
  launchConfetti();
  showTicket(coupon.id);
}

function showTicket(cid) {
  const c = game.coupons.find((x) => x.id === cid);
  if (!c) return;
  const r = REWARDS.find((x) => x.id === c.rid) || REWARDS[0];
  const st = couponStatus(c);
  const qrSvg = makeQrSvg(`EIGHTY|${c.code}`, 4, 2);
  openModal(`
    <div class="p-5">
      <div class="ticket">
        <div class="p-5 text-center relative">
          <p class="text-xs font-bold uppercase tracking-wider text-pine">Eighty Partner Coupon</p>
          <h3 class="text-lg font-bold text-ink mt-1">${c.title}</h3>
          <div class="mt-4 inline-block p-2.5 rounded-xl bg-white border border-hairline">${qrSvg}</div>
          <p class="font-mono-code text-base font-bold tracking-wider text-ink mt-3">${c.code}</p>
          <p class="text-xs text-secondary mt-1">Valid until ${fmtDate(c.expires)}</p>
          ${st !== 'active' ? `<div class="stamp ${st === 'used' ? 'border-[var(--ink-muted)] text-muted' : 'border-[var(--coral)] text-coral'}">${st.toUpperCase()}</div>` : ''}
        </div>
        <div class="ticket-cut p-4 text-center">
          <p class="text-xs text-secondary leading-relaxed">${r.how}</p>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2.5 mt-4">
        <button type="button" id="copyCodeBtn" class="btn-soft">Copy code</button>
        ${st === 'active' ? `<button type="button" id="markUsedBtn" class="btn-primary">Mark as used</button>` : `<button type="button" id="closeTicketBtn" class="btn-primary">Done</button>`}
      </div>
      <button type="button" id="closeTicketLink" class="block mx-auto mt-3 text-xs font-semibold text-secondary">Close</button>
    </div>
  `);
  $('copyCodeBtn')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(c.code).catch(() => {});
    showToast('Code copied');
  });
  $('markUsedBtn')?.addEventListener('click', () => {
    c.used = true;
    c.usedAt = Date.now();
    saveGame();
    renderRewardsPage();
    showTicket(cid);
  });
  $('closeTicketBtn')?.addEventListener('click', closeModal);
  $('closeTicketLink')?.addEventListener('click', closeModal);
}

// Quick battery update modal
function openQuickSync() {
  openModal(`
    <div class="p-6 text-center">
      <div class="w-12 h-12 rounded-xl bg-mint mx-auto flex items-center justify-center">
        <canvas data-px="plug" width="32" height="32" class="pixel w-7 h-7"></canvas>
      </div>
      <h3 class="text-lg font-bold text-ink mt-3">Update your battery</h3>
      <p class="text-xs text-secondary mt-1">Match the battery percentage shown on your device.</p>
      <div id="qsVal" class="num-pixel text-5xl text-pine mt-4">${state.battery}%</div>
      <input id="qsRange" type="range" min="1" max="100" value="${state.battery}" class="w-full mt-3 accent-[#1D6F52]" />
      <div class="grid grid-cols-4 gap-2 mt-3">
        ${[15, 50, 80, 100].map((n) => `<button type="button" data-qspreset="${n}" class="py-2 rounded-lg text-xs font-bold bg-subtle text-ink hover:bg-[var(--pine-soft)] transition">${n}%</button>`).join('')}
      </div>
      <div class="flex items-center justify-between mt-4 px-1">
        <span class="text-sm font-semibold text-ink">Charging right now</span>
        <label class="switch"><input id="qsCharge" type="checkbox" ${state.charging ? 'checked' : ''} /><span></span></label>
      </div>
      <button type="button" id="saveQuickSyncBtn" class="btn-primary mt-5">Save battery</button>
      <button type="button" id="cancelQuickSyncBtn" class="mt-3 text-xs font-semibold text-secondary">Cancel</button>
    </div>
  `);
  const range = $('qsRange');
  const val = $('qsVal');
  range?.addEventListener('input', () => {
    if (val) val.textContent = `${range.value}%`;
  });
  document.querySelectorAll('[data-qspreset]').forEach((b) => {
    b.addEventListener('click', () => {
      if (range) range.value = b.dataset.qspreset;
      if (val) val.textContent = `${b.dataset.qspreset}%`;
    });
  });
  $('saveQuickSyncBtn')?.addEventListener('click', () => {
    const v = parseInt(range?.value || String(state.battery), 10);
    const ch = !!$('qsCharge')?.checked;
    closeModal();
    setBatteryLevel(v, ch, 'manual');
    showToast('Battery updated');
  });
  $('cancelQuickSyncBtn')?.addEventListener('click', closeModal);
}

// Detailed Malaysia TNB RP4 Maths transparency modal
function openMathsModal() {
  const spec = getActiveSpec();
  const tierInfo = TNB_TARIFFS[state.tariffTier] || TNB_TARIFFS.standard;
  const yr = computeBatteryImpact(spec, getImpactOpts(), 365, state.exposure, K_LIFE, state.tariffTier);
  const p = yr.parts;
  openModal(`
    <div class="p-6">
      <p class="text-[11px] font-bold uppercase tracking-wider text-pine">Malaysia TNB RP4 Calculation</p>
      <h3 class="text-lg font-bold text-ink mt-0.5">How Eighty calculates savings</h3>
      <p class="text-xs text-secondary mt-1.5 leading-relaxed">
        Stopping around 80% reduces lithium-ion cathode voltage stress, extending typical battery life from ${L100.toFixed(1)} years to ${(L100 * K_LIFE).toFixed(1)} years (+${yr.extraYears.toFixed(1)} yr) while trimming 80%–100% CV heat loss.
      </p>

      <div class="mt-4 space-y-2 text-xs">
        <div class="e-subtle p-3 flex justify-between gap-2">
          <span class="text-secondary">Device profile</span>
          <span class="font-bold text-ink text-right">${state.modelName} (${spec.wh} Wh · RM ${spec.cost})</span>
        </div>
        <div class="e-subtle p-3">
          <div class="flex justify-between gap-2">
            <span class="text-secondary">${tierInfo.label}</span>
            <span class="num font-bold text-ink">RM ${tierInfo.rate.toFixed(4)}/kWh</span>
          </div>
          <p class="text-[11px] text-muted mt-0.5">${tierInfo.breakdown}</p>
        </div>
        <div class="e-subtle p-3 flex justify-between gap-2">
          <span class="text-secondary">MY Grid Emission Factor</span>
          <span class="num font-bold text-ink">${GRID.toFixed(3)} kg CO2e/kWh</span>
        </div>
      </div>

      <p class="text-[11px] font-bold uppercase tracking-wider text-muted mt-4 mb-2">Annual Breakdown (RM / kWh)</p>
      <div class="space-y-1.5 text-xs">
        <div class="flex justify-between gap-2 py-1 border-b border-hairline">
          <span class="text-secondary">1. Deferred battery replacement</span>
          <span class="num font-bold text-ink">RM ${p.wear.rm.toFixed(2)}</span>
        </div>
        <div class="flex justify-between gap-2 py-1 border-b border-hairline">
          <span class="text-secondary">2. Avoided 80%–100% heat loss (${p.loss.kwh.toFixed(2)} kWh)</span>
          <span class="num font-bold text-ink">RM ${p.loss.rm.toFixed(2)}</span>
        </div>
        <div class="flex justify-between gap-2 py-1 border-b border-hairline">
          <span class="text-secondary">3. Wall socket switch-off (${p.standby.kwh.toFixed(2)} kWh)</span>
          <span class="num font-bold text-ink">RM ${p.standby.rm.toFixed(2)}</span>
        </div>
        <div class="flex justify-between gap-2 py-1 border-b border-hairline">
          <span class="text-secondary">4. Idle tabs paused (${p.tabs.kwh.toFixed(2)} kWh)</span>
          <span class="num font-bold text-ink">RM ${p.tabs.rm.toFixed(2)}</span>
        </div>
        <div class="flex justify-between gap-2 pt-1.5 text-sm">
          <span class="font-bold text-ink">Total estimated / year</span>
          <span class="num font-extrabold text-pine">RM ${yr.rm.toFixed(2)} · ${yr.co2.toFixed(1)} kg CO2</span>
        </div>
        <p class="text-[11px] text-muted pt-1">
          Electricity saved: ${yr.kwh.toFixed(2)} kWh/yr · Treats calculated at RM ${TREAT_COST.toFixed(2)} per local drink/snack.
        </p>
      </div>
      <button type="button" id="closeMathsBtn" class="btn-primary mt-5">Got it</button>
    </div>
  `);
  $('closeMathsBtn')?.addEventListener('click', closeModal);
}

// =========================================================================
// SMOOTH COEXISTING OUTFIT & ANIMAL PREVIEW (Fixes snapping back to Cat!)
// =========================================================================
function cancelPreview() {
  state.previewOutfit = null;
  state.previewAnimal = null;
  const bar = $('previewBar');
  if (bar) bar.classList.add('hidden');
  renderOutfitBar();
  renderPetBar();
}

function updatePreviewBar() {
  const bar = $('previewBar');
  if (!bar) return;
  const pOut = state.previewOutfit ? OUTFIT_CATALOG.find((x) => x.id === state.previewOutfit) : null;
  const pPet = state.previewAnimal ? PET_CATALOG.find((x) => x.id === state.previewAnimal) : null;

  if (!pOut && !pPet) {
    bar.classList.add('hidden');
    return;
  }

  const curAnimal = pPet || PET_CATALOG.find((x) => x.id === state.animal) || PET_CATALOG[0];
  let label = '';
  if (pOut && pPet) label = `Previewing ${pOut.name} on ${pPet.name}`;
  else if (pOut) label = `Previewing ${pOut.name} on ${curAnimal.name}`;
  else label = `Previewing ${pPet.name}`;

  const shortOutfitName = (o) =>
    o.id === 'hat' ? 'Hat' : o.id === 'flower' ? 'Crown' : o.id === 'sprout' ? 'Sprout' : o.name;
  const buttons = [];
  if (pOut) {
    const sName = shortOutfitName(pOut);
    buttons.push(`
      <button type="button" id="previewBuyOutfitBtn" class="px-2.5 py-1.5 rounded-lg bg-[#E06D2B] text-white text-xs font-bold whitespace-nowrap">
        ${state.leaves >= pOut.cost ? `Unlock ${sName} (${pOut.cost})` : `${sName} · ${pOut.cost}`}
      </button>
    `);
  }
  if (pPet) {
    buttons.push(`
      <button type="button" id="previewBuyPetBtn" class="px-2.5 py-1.5 rounded-lg bg-[#1D6F52] text-white text-xs font-bold whitespace-nowrap">
        ${state.leaves >= pPet.cost ? `Unlock ${pPet.name} (${pPet.cost})` : `${pPet.name} · ${pPet.cost}`}
      </button>
    `);
  }

  bar.classList.remove('hidden');
  bar.innerHTML = `
    <span class="text-xs font-semibold text-white truncate">${label}</span>
    <div class="flex items-center gap-1.5 flex-shrink-0">
      ${buttons.join('')}
      <button type="button" id="previewCloseBtn" class="px-2.5 py-1.5 rounded-lg bg-white/15 text-white text-xs font-semibold">Reset</button>
    </div>
  `;
  if (pOut) $('previewBuyOutfitBtn')?.addEventListener('click', () => buyOutfit(pOut));
  if (pPet) $('previewBuyPetBtn')?.addEventListener('click', () => buyPet(pPet));
  $('previewCloseBtn')?.addEventListener('click', cancelPreview);
}

function selectOutfit(id) {
  touchActivity();
  const item = OUTFIT_CATALOG.find((x) => x.id === id);
  if (!item) return;
  const owned = item.cost === 0 || game.owned.includes(id);
  if (owned) {
    state.outfit = id;
    state.previewOutfit = null;
    writeKey('outfit', id);
    // Keep previewAnimal intact if the user is previewing another animal!
    updatePreviewBar();
    renderOutfitBar();
    showToast(`${item.name} equipped`);
  } else {
    state.previewOutfit = id;
    // DO NOT wipe state.previewAnimal — lets user preview any hat on any animal smoothly!
    updatePreviewBar();
    renderOutfitBar();
    renderPetBar();
  }
}

function buyOutfit(item) {
  if (state.leaves < item.cost) {
    showToast(`Need ${item.cost - state.leaves} more leaves`);
    return;
  }
  state.leaves -= item.cost;
  if (!game.owned.includes(item.id)) game.owned.push(item.id);
  state.outfit = item.id;
  state.previewOutfit = null;
  writeKey('outfit', item.id);
  saveGame();
  updatePreviewBar();
  checkBadges();
  updateLeavesUI();
  renderOutfitBar();
  if (state.soundOn) audio.playChime();
  showToast(`Unlocked ${item.name}`);
}

function selectPet(id) {
  touchActivity();
  const item = PET_CATALOG.find((x) => x.id === id);
  if (!item) return;
  const owned = item.cost === 0 || game.ownedPets.includes(id);
  if (owned) {
    state.animal = id;
    state.previewAnimal = null;
    writeKey('animal', id);
    // Keep previewOutfit intact so user can try the same preview hat across owned animals!
    updatePreviewBar();
    renderPetBar();
    if (state.soundOn) audio.playVoice(id, false);
    showToast(`${state.petName} is now a ${item.name.toLowerCase()}`);
  } else {
    state.previewAnimal = id;
    // DO NOT wipe state.previewOutfit — keeps preview hat smoothly on the new preview animal!
    updatePreviewBar();
    renderPetBar();
    renderOutfitBar();
    if (state.soundOn) audio.playVoice(id, false);
  }
}

function buyPet(item) {
  if (state.leaves < item.cost) {
    showToast(`Need ${item.cost - state.leaves} more leaves`);
    return;
  }
  state.leaves -= item.cost;
  if (!game.ownedPets.includes(item.id)) game.ownedPets.push(item.id);
  state.animal = item.id;
  state.previewAnimal = null;
  writeKey('animal', item.id);
  saveGame();
  updatePreviewBar();
  checkBadges();
  updateLeavesUI();
  renderPetBar();
  if (state.soundOn) audio.playVoice(item.id, false);
  showToast(`Unlocked ${item.name}`);
}

function renderOutfitBar() {
  const host = $('outfitBar');
  if (!host) return;
  host.innerHTML = OUTFIT_CATALOG.map((o) => {
    const owned = o.cost === 0 || game.owned.includes(o.id);
    const isPreview = state.previewOutfit === o.id;
    const isActive = !state.previewOutfit && state.outfit === o.id;
    return `
      <button type="button" data-outfit="${o.id}" title="${o.name}${owned ? '' : ` (${o.cost} leaves)`}" class="outfit-btn ${
        isPreview ? 'is-preview' : isActive ? 'is-active' : ''
      }">
        <canvas data-px="${o.px}" width="32" height="32" class="pixel w-4 h-4 sm:w-5 sm:h-5"></canvas>
      </button>
    `;
  }).join('');
  renderAllPixelIcons(host);
  host.querySelectorAll('[data-outfit]').forEach((b) => {
    b.addEventListener('click', () => selectOutfit(b.dataset.outfit));
  });
}

function renderPetBar() {
  const host = $('petBar');
  if (!host) return;
  host.innerHTML = PET_CATALOG.map((p) => {
    const owned = p.cost === 0 || game.ownedPets.includes(p.id);
    const isPreview = state.previewAnimal === p.id;
    const isActive = !state.previewAnimal && state.animal === p.id;
    return `
      <button type="button" data-pet="${p.id}" title="${p.name}${owned ? '' : ` (${p.cost} leaves)`}" class="outfit-btn ${
        isPreview ? 'is-preview' : isActive ? 'is-active' : ''
      }">
        <canvas data-pet-thumb="${p.id}" width="64" height="56" class="pixel w-6 h-5 sm:w-7 sm:h-6"></canvas>
      </button>
    `;
  }).join('');
  host.querySelectorAll('[data-pet-thumb]').forEach((cv) => {
    drawPetThumbnail(cv, cv.dataset.petThumb);
  });
  host.querySelectorAll('[data-pet]').forEach((b) => {
    b.addEventListener('click', () => selectPet(b.dataset.pet));
  });
}

// Scenery switcher
function setSceneById(id) {
  const idx = SCENES.findIndex((s) => s.id === id);
  if (idx < 0) return;
  state.sceneIdx = idx;
  state.sceneId = id;
  state.customVideoUrl = null;
  const vid = $('sceneVideo');
  if (vid) {
    vid.pause();
    vid.classList.add('hidden');
  }
  writeKey('scene', id);
  if (!Array.isArray(game.stats.scenes)) game.stats.scenes = [];
  if (!game.stats.scenes.includes(id)) {
    game.stats.scenes.push(id);
    saveGame();
    checkBadges();
  }
  renderSceneButtons();
  const label = $('sceneChipName');
  if (label) label.textContent = translateText(SCENES[idx].name);
}

function cycleScene() {
  touchActivity();
  const nextIdx = (state.sceneIdx + 1) % SCENES.length;
  setSceneById(SCENES[nextIdx].id);
  showToast(`Scenery: ${SCENES[nextIdx].name}`);
}

function renderSceneButtons() {
  const grid = $('sceneGrid');
  if (!grid) return;
  grid.innerHTML = SCENES.map((s) => {
    const active = !state.customVideoUrl && state.sceneId === s.id;
    return `
      <button type="button" data-scene="${s.id}" class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-left transition ${
        active
          ? 'bg-mint border-[var(--pine)] text-ink font-bold'
          : 'bg-surface border-hairline text-secondary hover:border-[var(--pine)]'
      }">
        <canvas data-px="${s.pxIcon}" width="32" height="32" class="pixel w-5 h-5 flex-shrink-0"></canvas>
        <span class="text-xs truncate">${translateText(s.name)}</span>
      </button>
    `;
  }).join('');
  renderAllPixelIcons(grid);
  grid.querySelectorAll('[data-scene]').forEach((b) => {
    b.addEventListener('click', () => setSceneById(b.dataset.scene));
  });
  const label = $('sceneChipName');
  if (label) label.textContent = state.customVideoUrl ? 'Custom video' : translateText(SCENES[state.sceneIdx].name);
  const iconEl = $('sceneChipIcon');
  if (iconEl) {
    const px = state.customVideoUrl ? 'video' : SCENES[state.sceneIdx].pxIcon;
    iconEl.dataset.px = px;
    drawPixelIcon(iconEl, px);
  }
}

// Petting interaction (handles waking up from 10-second idle nap!)
let hearts = [];
let petLineIdx = 0;

function petMochi() {
  const wasIdleAsleep = state.idleState === 'asleep' && state.battery >= 20;
  const lowSleep = state.battery < 20;
  touchActivity();

  state.boop = 32;
  game.stats.pets = (game.stats.pets || 0) + 1;
  if (wasIdleAsleep) {
    game.stats.wakes = (game.stats.wakes || 0) + 1;
  }
  saveGame();

  const activeSp = state.previewAnimal || state.animal || 'cat';
  if (state.soundOn) {
    if (wasIdleAsleep) audio.playWake(activeSp);
    else audio.playVoice(activeSp, lowSleep);
  }

  // Hearts burst on pet canvas
  for (let i = 0; i < 4; i++) {
    hearts.push({
      x: 56 + i * 26 + (Math.random() - 0.5) * 16,
      y: 34 + (i % 2) * 14,
      vy: 0.75 + Math.random() * 0.45,
      life: 44,
      c: i % 2 ? '#E06D2B' : '#5CC492',
    });
  }

  // Joyful hop on wake-up or occasional playful hop in healthy zone
  if (wasIdleAsleep || (!lowSleep && !(state.charging && state.battery >= 80) && Math.random() < 0.14)) {
    state.jump = 38;
  }

  const lines = wasIdleAsleep
    ? WAKE_LINES
    : lowSleep
      ? SLEEPY_LINES
      : state.charging && state.battery >= 80
        ? ALERT_LINES
        : PET_LINES;
  say(lines[petLineIdx % lines.length]);
  petLineIdx++;

  const earned = earnQuestLeaves('pet', 5);
  checkBadges();
  if (earned > 0) {
    showToast(wasIdleAsleep ? `Woke ${state.petName} +${earned} leaves` : `+${earned} leaves`);
  } else {
    showToast(`${state.petName} is happy — daily pet cap reached`);
  }

  // If interactive spotlight tutorial is on Step 1 (highlighting the pet), advance smoothly!
  if (state.tourActive && TOUR_STEPS[state.tourStep]?.action === 'pet') {
    setTimeout(() => showTourStep(state.tourStep + 1), 420);
  }
}

// Animation loop for scenery + dynamic 6-species pixel companion + 10-second idle sleepiness
let sceneCanvas = null;
let sceneCtx = null;
let catCanvas = null;
let catCtx = null;
let lastFrameTs = 0;
let lastIdleLineTs = Date.now();

function resizeSceneryCanvas() {
  if (!sceneCanvas) return;
  const rect = sceneCanvas.getBoundingClientRect();
  if (rect.width < 20 || rect.height < 20) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(rect.width * dpr);
  const h = Math.round(rect.height * dpr);
  if (sceneCanvas.width !== w || sceneCanvas.height !== h) {
    sceneCanvas.width = w;
    sceneCanvas.height = h;
  }
}

function renderAnimationFrame(ts) {
  requestAnimationFrame(renderAnimationFrame);
  if (!lastFrameTs) lastFrameTs = ts;
  const deltaMs = Math.min(50, ts - lastFrameTs);
  lastFrameTs = ts;
  state.dt = deltaMs / 16.67;
  state.t += state.dt;

  if (state.boop > 0) state.boop = Math.max(0, state.boop - state.dt);
  if (state.jump > 0) state.jump = Math.max(0, state.jump - state.dt);

  const now = Date.now();
  const isLow = state.battery < 20;
  const isHighAlert = state.charging && state.battery >= 80;

  // Evaluate 10-second idle sleepiness (drowsy at 7s, peacefully curled asleep at 10s)
  if (state.page === 'sanctuary' && !isLow && !state.tourActive) {
    const idleSecs = (now - state.lastInteractTs) / 1000;
    const nextIdle = idleSecs >= 10 ? 'asleep' : idleSecs >= 7 ? 'drowsy' : 'awake';
    if (nextIdle !== state.idleState) {
      state.idleState = nextIdle;
      updateBatteryUI();
    }
  } else if (state.idleState !== 'awake' && state.tourActive) {
    state.idleState = 'awake';
    updateBatteryUI();
  }

  // Smoothly ease curl transition between awake (0) and curled asleep (1)
  const wantSleep = isLow || state.idleState === 'asleep';
  const targetCurl = wantSleep ? 1 : 0;
  const easeRate = wantSleep ? 0.022 : 0.095;
  state.idleCurl += (targetCurl - state.idleCurl) * Math.min(1, easeRate * state.dt * 2.2);
  if (Math.abs(targetCurl - state.idleCurl) < 0.004) state.idleCurl = targetCurl;

  // Scenery render
  if (sceneCanvas && sceneCtx && state.page === 'sanctuary') {
    resizeSceneryCanvas();
    const W = sceneCanvas.width;
    const H = sceneCanvas.height;
    if (W >= 20 && H >= 20) {
      if (state.customVideoUrl) {
        sceneCtx.clearRect(0, 0, W, H);
        drawSceneOverlay(sceneCtx, W, H, state.sceneId, state.t);
      } else {
        drawScene(sceneCtx, W, H, state.sceneId, state.t);
      }
    }
  }

  // Pet render
  const sp = state.previewAnimal || state.animal || 'cat';
  const outfit = state.previewOutfit || state.outfit;
  const drowsy = state.idleState === 'drowsy' && !wantSleep;

  if (catCtx && state.showPet && state.page === 'sanctuary') {
    catCtx.clearRect(0, 0, 224, 196);
    if (sp === 'cat' && state.idleCurl < 0.08) {
      drawCat(catCtx, 7, 28, 28, state.t, {
        boop: state.boop,
        jump: state.jump,
        outfit,
        drowsy,
        sleepy: false,
        alert: isHighAlert,
        showZzz: true,
      });
    } else if (sp === 'frog') {
      drawFrog(catCtx, 7, state.t, {
        curl: state.idleCurl,
        awake: !wantSleep,
        drowsy,
        boop: state.boop,
        outfit,
      });
    } else if (sp === 'snake') {
      drawSnake(catCtx, 7, state.t, {
        curl: state.idleCurl,
        awake: !wantSleep,
        drowsy,
        boop: state.boop,
        outfit,
      });
    } else {
      drawQuad(catCtx, 7, state.t, {
        species: sp,
        curl: state.idleCurl,
        walk: false,
        awake: !wantSleep,
        drowsy,
        boop: state.boop,
        outfit,
      });
    }

    hearts.forEach((h) => {
      h.y -= h.vy;
      h.life -= state.dt;
      catCtx.globalAlpha = Math.max(0, Math.min(1, h.life / 20));
      catCtx.fillStyle = h.c;
      const x = Math.round(h.x);
      const y = Math.round(h.y);
      catCtx.fillRect(x + 3, y, 4, 4);
      catCtx.fillRect(x + 11, y, 4, 4);
      catCtx.fillRect(x, y + 4, 18, 4);
      catCtx.fillRect(x + 3, y + 8, 12, 4);
      catCtx.fillRect(x + 7, y + 12, 4, 4);
      catCtx.globalAlpha = 1;
    });
    hearts = hearts.filter((h) => h.life > 0);
  }

  // Gentle periodic healthy-zone tick & occasional caption
  if (now - state.lastHealthyTick >= 300000) {
    state.lastHealthyTick = now;
    recordWeekSample(300000);
    if (state.battery >= 20 && !(state.charging && state.battery >= 80)) {
      earnQuestLeaves('zone', 2);
    }
    saveGame();
    renderWeek();
  }
  if (state.page === 'sanctuary' && !wantSleep && now - lastIdleLineTs > 45000) {
    lastIdleLineTs = now;
    if (state.showPet) {
      say(IDLE_LINES[Math.floor(Math.random() * IDLE_LINES.length)]);
    }
  }
}

// Device model lookup & UI
function applyDeviceSelection(cat) {
  state.device = cat;
  state.customSpec = null;
  const d = DEVICES[cat] || DEVICES.phone;
  state.modelName = d.name;
  updateDeviceButtonsUI(cat);
  const info = $('modelMatchedInfo');
  if (info) info.textContent = `${d.name} · ${d.wh} Wh · RM ${d.cost} replacement`;
  recalcImpact();
}

function updateDeviceButtonsUI(activeDev) {
  document.querySelectorAll('.dev-btn').forEach((b) => {
    const on = b.dataset.dev === activeDev;
    b.classList.toggle('bg-pine', on);
    b.classList.toggle('text-white', on);
    b.classList.toggle('border-[var(--pine)]', on);
    b.classList.toggle('bg-surface', !on);
    b.classList.toggle('text-secondary', !on);
    b.classList.toggle('border-hairline', !on);
  });
}

function lookupModel(raw) {
  const m = resolveDeviceModel(raw, state.device);
  state.device = m.cat;
  state.modelName = m.name;
  const base = DEVICES[m.cat] || DEVICES.phone;
  state.customSpec = m.isDefault
    ? null
    : { wh: m.wh, cost: m.cost, standby: base.standby, tabs: base.tabs };
  updateDeviceButtonsUI(state.device);
  const info = $('modelMatchedInfo');
  if (info) info.textContent = `${m.name} · ${m.wh} Wh · RM ${m.cost} (${m.src})`;
  recalcImpact();
}

function showModelMenu() {
  const inp = $('modelInput');
  const menu = $('modelMenu');
  if (!inp || !menu) return;
  const q = inp.value.toLowerCase().trim();
  const items = MODEL_DB.filter((m) => !q || m.name.toLowerCase().includes(q) || m.src.toLowerCase().includes(q)).slice(0, 7);
  menu.innerHTML = items.length
    ? items
        .map(
          (m) => `
          <button type="button" data-model-pick="${m.name}" class="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left hover:bg-subtle transition">
            <span class="min-w-0">
              <span class="block text-xs font-bold text-ink truncate">${m.name}</span>
              <span class="block text-[11px] text-muted truncate">${m.src}</span>
            </span>
            <span class="num text-xs font-bold text-pine flex-shrink-0">RM ${m.cost}</span>
          </button>`,
        )
        .join('')
    : '<p class="px-3 py-2.5 text-xs text-secondary">No exact match — standard estimate will be used.</p>';
  menu.classList.remove('hidden');
  menu.querySelectorAll('[data-model-pick]').forEach((b) => {
    b.addEventListener('click', () => {
      inp.value = b.dataset.modelPick;
      lookupModel(b.dataset.modelPick);
      menu.classList.add('hidden');
    });
  });
}

// Export & Share
function downloadCSV() {
  const m = computeBatteryImpact(getActiveSpec(), getImpactOpts(), 30, state.exposure, K_LIFE, state.tariffTier);
  const y = computeBatteryImpact(getActiveSpec(), getImpactOpts(), 365, state.exposure, K_LIFE, state.tariffTier);
  const rows = [
    ['Metric', 'Monthly', 'Yearly'],
    ['Device', state.modelName, state.modelName],
    ['TNB Tariff (RM/kWh)', y.tariffRate.toFixed(4), y.tariffRate.toFixed(4)],
    ['Electricity saved (kWh)', m.kwh.toFixed(2), y.kwh.toFixed(2)],
    ['CO2 saved (kg)', m.co2.toFixed(2), y.co2.toFixed(2)],
    ['Money saved (RM)', m.rm.toFixed(2), y.rm.toFixed(2)],
    ['Treats worth', m.treats.toFixed(1), y.treats.toFixed(1)],
    ['Leaves', state.leaves, state.leaves],
    ['Streak (days)', streakNow(), streakNow()],
  ];
  const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'eighty-savings.csv';
  a.click();
  showToast('Downloaded eighty-savings.csv');
}

function copySummary() {
  const y = computeBatteryImpact(getActiveSpec(), getImpactOpts(), 365, state.exposure, K_LIFE, state.tariffTier);
  const text = `Eighty — ${state.modelName}: estimated RM ${y.rm.toFixed(0)} and ${y.co2.toFixed(1)} kg CO2 saved per year (MY TNB RP4 rate RM ${y.tariffRate.toFixed(4)}/kWh) by stopping around 80%. (${streakNow()}-day streak)`;
  navigator.clipboard?.writeText(text).catch(() => {});
  showToast('Summary copied');
}

function drawShareCard() {
  const W = 1080;
  const H = 1920;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');
  const y = computeBatteryImpact(getActiveSpec(), getImpactOpts(), 365, state.exposure, K_LIFE, state.tariffTier);
  const tier = currentTier();
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#16241D');
  g.addColorStop(0.55, '#1D6F52');
  g.addColorStop(1, '#36B07E');
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  x.textAlign = 'center';
  x.fillStyle = '#FDFCF9';
  x.font = '800 92px sans-serif';
  x.fillText('Eighty', W / 2, 240);
  x.fillStyle = '#DCEEE5';
  x.font = '600 44px sans-serif';
  x.fillText('My 80% charging habits could prevent', W / 2, 740);
  x.fillStyle = '#F7D269';
  x.font = '800 148px sans-serif';
  x.fillText(`${y.co2.toFixed(1)} kg CO2`, W / 2, 920);
  x.fillStyle = '#FFFFFF';
  x.font = '800 108px sans-serif';
  x.fillText(`RM ${Math.round(y.rm)} saved`, W / 2, 1110);
  x.fillStyle = '#DCEEE5';
  x.font = '600 38px sans-serif';
  x.fillText('estimated per year (MY TNB RP4)', W / 2, 1185);
  x.fillStyle = 'rgba(255,255,255,0.14)';
  x.fillRect(W / 2 - 340, 1290, 680, 96);
  x.fillStyle = '#FFFFFF';
  x.font = '700 44px sans-serif';
  x.fillText(`${tier.n} tier  ·  ${streakNow()} day streak`, W / 2, 1352);
  x.fillStyle = '#FDFCF9';
  x.font = '700 42px sans-serif';
  x.fillText('Eighty — Your 80% battery buddy', W / 2, 1680);
  return c;
}

function showShareCard() {
  const c = drawShareCard();
  openModal(`
    <div class="p-4 text-center">
      <img src="${c.toDataURL('image/png')}" alt="My Eighty impact card" class="mx-auto rounded-2xl shadow-lg max-h-[60dvh]" />
      <button type="button" id="downloadCardBtn" class="btn-warm mt-4">Save impact card</button>
      <button type="button" id="closeCardBtn" class="mt-3 text-xs font-semibold text-secondary">Close</button>
    </div>
  `);
  $('downloadCardBtn')?.addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = 'eighty-impact.png';
    a.click();
    showToast('Impact card saved');
  });
  $('closeCardBtn')?.addEventListener('click', closeModal);
}

// =========================================================================
// INTERACTIVE SPOTLIGHT TUTORIAL (Highlights real UI & facilitates clicking!)
// =========================================================================
const TOUR_STEPS = [
  {
    page: 'sanctuary',
    selector: '#catCanvas',
    action: 'pet',
    hint: 'Tap the highlighted companion to try it',
    title: 'Meet your companion',
    body: 'Tap Mochi for realistic animal voices and +5 leaves. Leave Mochi idle for 10 seconds and it gently curls up for a nap.',
  },
  {
    page: 'sanctuary',
    selector: '#dockBar',
    title: 'Outfits & 6 companions',
    body: 'Switch between Cat, Dog, Bunny, Frog, Fox, and Snake — and preview any outfit on any animal together before unlocking.',
  },
  {
    page: 'sanctuary',
    selector: '#eightyMeter',
    title: 'The 80% meter',
    body: 'Each block represents 5% charge. Unplugging near the orange 80 marker protects lithium cells and earns +15 leaves.',
  },
  {
    page: 'sanctuary',
    selector: '#savingsCard',
    title: 'Malaysia TNB savings',
    body: 'Tracks Ringgit and CO2 saved using Peninsular Malaysia TNB RP4 tariffs and Energy Commission data. Tap "i" anytime for the maths.',
  },
  {
    page: 'sanctuary',
    selector: '#bottomNav [data-nav="rewards"]',
    action: 'nav-rewards',
    hint: 'Tap Rewards below to open it',
    title: 'Rewards & 16 badges',
    body: 'Claim daily check-ins, inspect 16 milestone badges, and redeem your leaves for QR partner coupons.',
  },
  {
    page: 'rewards',
    selector: '#bottomNav [data-nav="settings"]',
    action: 'nav-settings',
    hint: 'Tap Settings below to open it',
    title: 'Customize & Support',
    body: 'Choose your TNB tariff tier, try hand-painted sceneries, test all 6 animal voices, or email the creator.',
  },
  {
    page: 'settings',
    selector: '#helpBtn',
    title: 'Replay anytime',
    body: 'Tap this spinning 3D coin whenever you want to revisit the interactive walkthrough.',
  },
];

function positionTourSpotlight() {
  if (!state.tourActive) return;
  const step = TOUR_STEPS[state.tourStep];
  const overlay = $('tourOverlay');
  const spot = $('tourSpot');
  const card = $('tourCard');
  if (!step || !overlay || !spot || !card) return;

  const target = document.querySelector(step.selector);
  if (!target) return;

  const rect = target.getBoundingClientRect();
  const pad = 8;
  const sLeft = Math.max(4, rect.left - pad);
  const sTop = Math.max(4, rect.top - pad);
  const sWidth = Math.min(window.innerWidth - 8, rect.width + pad * 2);
  const sHeight = Math.min(window.innerHeight - 8, rect.height + pad * 2);

  spot.style.left = `${sLeft}px`;
  spot.style.top = `${sTop}px`;
  spot.style.width = `${sWidth}px`;
  spot.style.height = `${sHeight}px`;

  // Place floating card cleanly below or above spotlight without overlapping it
  const cardRect = card.getBoundingClientRect();
  const cardW = cardRect.width || Math.min(332, window.innerWidth - 24);
  const cardH = cardRect.height || 200;
  const spaceBelow = window.innerHeight - (sTop + sHeight) - 16;
  const spaceAbove = sTop - 16;

  let cTop;
  if (spaceBelow >= cardH || spaceBelow >= spaceAbove) {
    cTop = Math.min(window.innerHeight - cardH - 12, sTop + sHeight + 14);
  } else {
    cTop = Math.max(12, sTop - cardH - 14);
  }
  const idealLeft = sLeft + sWidth / 2 - cardW / 2;
  const cLeft = Math.max(12, Math.min(window.innerWidth - cardW - 12, idealLeft));

  card.style.left = `${cLeft}px`;
  card.style.top = `${cTop}px`;
}

function showTourStep(idx) {
  if (idx < 0 || idx >= TOUR_STEPS.length) {
    endTour();
    return;
  }
  state.tourActive = true;
  state.tourStep = idx;
  const step = TOUR_STEPS[idx];

  if (step.page && state.page !== step.page) {
    switchPage(step.page, false);
  }

  const overlay = $('tourOverlay');
  const card = $('tourCard');
  if (!overlay || !card) return;
  overlay.classList.remove('hidden');

  const isLast = idx === TOUR_STEPS.length - 1;
  card.innerHTML = `
    <div class="flex items-center justify-between gap-2">
      <span class="text-[11px] font-bold uppercase tracking-wider text-pine">Step ${idx + 1} of ${TOUR_STEPS.length}</span>
      <button type="button" id="tourSkipBtn" class="text-xs font-semibold text-muted hover:text-ink transition">Skip</button>
    </div>
    <h3 class="text-base font-extrabold text-ink mt-1.5">${step.title}</h3>
    <p class="text-xs text-secondary mt-1 leading-relaxed">${step.body}</p>
    ${
      step.hint
        ? `<p class="mt-2.5 px-2.5 py-1.5 rounded-lg bg-warm text-[11px] font-bold text-persimmon">${step.hint}</p>`
        : ''
    }
    <div class="flex items-center justify-between gap-2 mt-4">
      <div class="flex gap-1">
        ${TOUR_STEPS.map((_, i) => `<span class="h-1.5 rounded-full transition-all ${i === idx ? 'w-5 bg-[var(--pine)]' : 'w-1.5 bg-[var(--border)]'}"></span>`).join('')}
      </div>
      <div class="flex items-center gap-2">
        ${idx > 0 ? `<button type="button" id="tourPrevBtn" class="px-3 h-9 rounded-lg bg-subtle text-xs font-bold text-secondary hover:text-ink">Back</button>` : ''}
        <button type="button" id="tourNextBtn" class="px-4 h-9 rounded-lg bg-pine text-white text-xs font-bold hover:opacity-95">${isLast ? 'Finish' : 'Next'}</button>
      </div>
    </div>
  `;

  $('tourSkipBtn')?.addEventListener('click', endTour);
  $('tourPrevBtn')?.addEventListener('click', () => showTourStep(idx - 1));
  $('tourNextBtn')?.addEventListener('click', () => {
    if (isLast) endTour();
    else showTourStep(idx + 1);
  });

  const target = document.querySelector(step.selector);
  if (target && !target.closest('#bottomNav') && !target.closest('#mainHeader')) {
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  requestAnimationFrame(() => {
    positionTourSpotlight();
    setTimeout(positionTourSpotlight, 280);
  });
}

function endTour() {
  state.tourActive = false;
  writeKey('tour_done', '1');
  $('tourOverlay')?.classList.add('hidden');
  touchActivity();
}

function startTour(stepIdx = 0) {
  closeModal();
  showTourStep(stepIdx);
}

// Notifications
function sendSystemNotification({ title, body, tag }) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    new Notification(title, { body, tag, icon: '/icons/icon-192.png' });
  } catch {
    // ignore
  }
}

function launchConfetti() {
  const host = $('confetti');
  if (!host) return;
  const cols = ['#1D6F52', '#5CC492', '#E06D2B', '#E5A92E', '#FDFCF9'];
  for (let i = 0; i < 28; i++) {
    const p = document.createElement('span');
    p.className = 'confetti-piece';
    p.style.left = `${Math.random() * 100}%`;
    p.style.width = `${6 + Math.random() * 5}px`;
    p.style.height = `${10 + Math.random() * 6}px`;
    p.style.background = cols[i % cols.length];
    p.style.setProperty('--dx', `${(Math.random() - 0.5) * 160}px`);
    p.style.setProperty('--rot', `${(Math.random() - 0.5) * 720}deg`);
    p.style.setProperty('--dur', `${1.3 + Math.random() * 0.9}s`);
    p.style.setProperty('--delay', `${Math.random() * 0.25}s`);
    host.appendChild(p);
    setTimeout(() => p.remove(), 2600);
  }
}

// Auth / guest onboarding screen
function finishSignIn(userObj) {
  SESSION = userObj;
  ACCT = userObj.id || '';
  try {
    localStorage.setItem('eighty_user', JSON.stringify(userObj));
  } catch {
    // ignore
  }
  const auth = $('authScreen');
  if (auth) auth.classList.add('hidden');
  updateAccountCard();
}

function updateAccountCard() {
  const nameEl = $('acctName');
  const subEl = $('acctSub');
  if (nameEl) nameEl.textContent = SESSION && SESSION.name ? SESSION.name : 'Guest';
  if (subEl) {
    subEl.textContent =
      SESSION && SESSION.provider && SESSION.provider !== 'guest'
        ? `Signed in on this device (${SESSION.provider})`
        : 'Progress saved locally on this device';
  }
}

// Boot
function boot() {
  loadGame();
  applyTheme();

  // Check URL params (?autostart=1, ?batt=72&ch=1, ?idle=11)
  const params = new URLSearchParams(window.location.search);
  const autoStart = params.get('autostart') === '1';
  const battParam = params.get('batt');
  const idleParam = parseFloat(params.get('idle') || '0');

  if (autoStart && !SESSION) {
    SESSION = { id: 'guest', name: 'Guest', provider: 'guest' };
    ACCT = 'guest';
    try {
      localStorage.setItem('eighty_user', JSON.stringify(SESSION));
    } catch {
      // ignore
    }
  }

  const authScreen = $('authScreen');
  if (authScreen) {
    authScreen.classList.toggle('hidden', !!SESSION);
  }
  updateAccountCard();

  // Render crisp pixel Eighty brand emblem
  drawEightyLogo($('brandLogoCanvas'));
  drawEightyLogo($('authLogoCanvas'));

  // Initialize canvases
  sceneCanvas = $('sceneCanvas');
  sceneCtx = sceneCanvas ? sceneCanvas.getContext('2d') : null;
  catCanvas = $('catCanvas');
  catCtx = catCanvas ? catCanvas.getContext('2d', { willReadFrequently: true }) : null;

  // Render initial UI
  build80Meter();
  renderAllPixelIcons(document);
  renderOutfitBar();
  renderPetBar();
  renderSceneButtons();

  // TNB tariff toggle initial state
  $('tariffStd')?.classList.toggle('is-active', state.tariffTier === 'standard');
  $('tariffHigh')?.classList.toggle('is-active', state.tariffTier === 'high');

  // Daily tip
  const tipEl = $('dailyTip');
  if (tipEl) {
    const dayIdx = Math.floor(Date.now() / 864e5) % TIPS.length;
    tipEl.textContent = TIPS[dayIdx];
  }

  // Pet name input
  const petNameInput = $('petNameInput');
  if (petNameInput) petNameInput.value = state.petName;

  // Toggle states
  const soundToggle = $('optSound');
  if (soundToggle) soundToggle.checked = state.soundOn;
  const showPetToggle = $('optShowPet');
  if (showPetToggle) showPetToggle.checked = state.showPet;
  const catWrap = $('catWrap');
  if (catWrap) catWrap.classList.toggle('hidden', !state.showPet);

  // Detect hardware model
  const hw = detectHardwareModel();
  state.detectedHwSummary = hw.summary;
  const specEl = $('detectedSpecText');
  if (specEl) specEl.textContent = `${hw.summary} → ${hw.matchedModel}`;
  const modelInp = $('modelInput');
  if (modelInp) modelInp.value = hw.matchedModel;
  lookupModel(hw.matchedModel);

  // Battery sync
  if (battParam) {
    const bVal = parseInt(battParam, 10);
    if (!Number.isNaN(bVal)) {
      setBatteryLevel(bVal, params.get('ch') === '1', 'shortcut');
    }
  } else {
    updateBatteryUI();
  }

  // Optional fast-forward idle test param (?idle=11)
  if (idleParam > 0) {
    state.lastInteractTs = Date.now() - idleParam * 1000;
  }

  initBatteryAPI();
  renderWeek();
  renderRewardsPage();
  applyLanguage();

  // Wire navigation (Sticky bottom bar + brand click + rewards shortcuts)
  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => switchPage(btn.dataset.nav, true));
  });

  // 360-degree rotating 3D coin '?' help button -> interactive spotlight tour
  $('helpBtn')?.addEventListener('click', () => startTour(0));

  // Header rewards summary pill
  $('hdrRewardsBtn')?.addEventListener('click', () => switchPage('rewards', true));

  // Pet canvas click/tap
  catCanvas?.addEventListener('pointerdown', () => petMochi());
  catCanvas?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      petMochi();
    }
  });

  // Stage controls
  $('sceneCycleBtn')?.addEventListener('click', cycleScene);
  $('updateBattBtn')?.addEventListener('click', openQuickSync);
  $('mathsBtn')?.addEventListener('click', openMathsModal);
  $('btnMonth')?.addEventListener('click', () => setHorizon('month'));
  $('btnYear')?.addEventListener('click', () => setHorizon('year'));
  $('nextRewardBtn')?.addEventListener('click', () => switchPage('rewards', true));

  // Rewards controls
  $('checkinBtn')?.addEventListener('click', claimCheckin);
  $('tabShop')?.addEventListener('click', () => setRewardTab('shop'));
  $('tabWallet')?.addEventListener('click', () => setRewardTab('wallet'));
  $('resetRewardsBtn')?.addEventListener('click', () => {
    game = {
      leaves: 300,
      lifetime: 300,
      streak: 0,
      lastCheckin: '',
      coupons: [],
      owned: [],
      ownedPets: [],
      badges: {},
      stats: { pets: 0, unplugs: 0, wakes: 0, scenes: [state.sceneId] },
      daily: {},
      week: {},
      notified: {},
      expiryNotified: {},
    };
    state.leaves = 300;
    state.outfit = 'none';
    state.animal = 'cat';
    saveGame();
    cancelPreview();
    renderRewardsPage();
    showToast('Rewards reset');
  });

  // Settings controls
  $('thAuto')?.addEventListener('click', () => setTheme('auto'));
  $('thLight')?.addEventListener('click', () => setTheme('light'));
  $('thDark')?.addEventListener('click', () => setTheme('dark'));
  $('langEn')?.addEventListener('click', () => setLang('en'));
  $('langMs')?.addEventListener('click', () => setLang('ms'));
  $('tariffStd')?.addEventListener('click', () => setTariffTier('standard'));
  $('tariffHigh')?.addEventListener('click', () => setTariffTier('high'));

  $('savePetNameBtn')?.addEventListener('click', () => {
    const val = (petNameInput?.value || '').trim().slice(0, 18) || 'Mochi';
    state.petName = val;
    writeKey('pet_name', val);
    updateBatteryUI();
    showToast(`Companion named ${val}`);
  });

  soundToggle?.addEventListener('change', () => {
    state.soundOn = !!soundToggle.checked;
    writeKey('sound', state.soundOn ? '1' : '0');
    if (state.soundOn) audio.playVoice(state.animal, false);
  });

  $('testSoundBtn')?.addEventListener('click', () => {
    audio.playVoice(state.previewAnimal || state.animal, false);
    showToast(`Playing ${state.petName}'s voice`);
  });

  showPetToggle?.addEventListener('change', () => {
    state.showPet = !!showPetToggle.checked;
    writeKey('show_pet', state.showPet ? '1' : '0');
    if (catWrap) catWrap.classList.toggle('hidden', !state.showPet);
  });

  ['opt80', 'optWall', 'optTab'].forEach((id) => {
    $(id)?.addEventListener('change', recalcImpact);
  });

  $('testNotifBtn')?.addEventListener('click', async () => {
    if (!('Notification' in window)) {
      showToast('Notifications not supported in this browser');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      sendSystemNotification({
        title: 'Eighty reminder check',
        body: `${state.petName} will nudge you when your battery reaches 80%.`,
        tag: 'eighty-test',
      });
      showToast('Test notification sent');
    } else {
      showToast('Allow notifications in browser settings');
    }
  });

  // Custom scenery video upload
  $('ownVideoInput')?.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (state.customVideoUrl) URL.revokeObjectURL(state.customVideoUrl);
    state.customVideoUrl = URL.createObjectURL(file);
    const vid = $('sceneVideo');
    if (vid) {
      vid.src = state.customVideoUrl;
      vid.classList.remove('hidden');
      vid.play().catch(() => {});
    }
    renderSceneButtons();
    showToast('Custom video scenery active');
  });

  // Device controls
  document.querySelectorAll('.dev-btn').forEach((b) => {
    b.addEventListener('click', () => applyDeviceSelection(b.dataset.dev));
  });
  modelInp?.addEventListener('focus', showModelMenu);
  modelInp?.addEventListener('input', showModelMenu);
  document.addEventListener('click', (e) => {
    const menu = $('modelMenu');
    if (menu && !menu.contains(e.target) && e.target !== modelInp) {
      menu.classList.add('hidden');
    }
  });

  // Export & share
  $('csvBtn')?.addEventListener('click', downloadCSV);
  $('copySummaryBtn')?.addEventListener('click', copySummary);
  $('shareCardBtn')?.addEventListener('click', showShareCard);

  // Support Eighty — Copy creator email button
  $('copyCreatorEmailBtn')?.addEventListener('click', () => {
    navigator.clipboard?.writeText('tingteckyang@gmail.com').catch(() => {});
    showToast('Email copied: tingteckyang@gmail.com');
  });

  // Auth screen buttons
  $('guestSignInBtn')?.addEventListener('click', () => {
    finishSignIn({ id: 'guest', name: 'Guest', provider: 'guest' });
  });
  $('quickNameSignInBtn')?.addEventListener('click', () => {
    const inp = $('authNameInput');
    const name = (inp?.value || '').trim() || 'Battery Friend';
    finishSignIn({ id: 'u_' + hash32(name), name, provider: 'local' });
  });
  $('signOutBtn')?.addEventListener('click', () => {
    try {
      localStorage.removeItem('eighty_user');
    } catch {
      // ignore
    }
    SESSION = null;
    if (authScreen) authScreen.classList.remove('hidden');
  });

  // Modal backdrop close, Escape key, and responsive spotlight reposition
  $('rwModalBackdrop')?.addEventListener('click', closeModal);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal();
      if (state.tourActive) endTour();
    }
  });
  window.addEventListener('resize', positionTourSpotlight);
  window.addEventListener('scroll', positionTourSpotlight, { passive: true });

  // Handle system color-scheme updates
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (state.themePref === 'auto') applyTheme();
  });

  // PWA Install button in Settings (picks up early beforeinstallprompt captured in <head>)
  let deferredInstallPrompt = window.__eightyInstallPrompt || null;
  const isStandalone = () =>
    Boolean(
      window.__eightyInstalled ||
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.navigator.standalone === true,
    );
  const isIOSDevice = () =>
    /iphone|ipad|ipod/i.test(window.navigator.userAgent || '') ||
    (window.navigator.platform === 'MacIntel' && (window.navigator.maxTouchPoints || 0) > 1);
  const isEmbeddedFrame = () => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  };

  function syncInstallUI() {
    const card = $('installAppCard');
    const desc = $('installAppDesc');
    if (!card) return;
    if (isStandalone()) {
      card.classList.add('hidden');
      return;
    }
    card.classList.remove('hidden');
    if (desc) {
      if (deferredInstallPrompt || window.__eightyInstallPrompt) {
        deferredInstallPrompt = deferredInstallPrompt || window.__eightyInstallPrompt;
        desc.textContent = 'Ready for 1-tap install — tap below to add Eighty directly to your home screen.';
      } else if (isEmbeddedFrame()) {
        desc.textContent = 'Open Eighty directly in Chrome or Safari (outside preview frame) for 1-tap installation.';
      } else if (isIOSDevice()) {
        desc.textContent = 'Install on iPhone or iPad via Safari for a full-screen home screen app.';
      } else {
        desc.textContent = 'Launch full-screen like a native app with offline access and instant battery check-ins.';
      }
    }
  }

  function openInstallGuideModal() {
    const ios = isIOSDevice();
    const inFrame = isEmbeddedFrame();
    const title = inFrame
      ? 'Open in browser to install'
      : ios
        ? 'Install Eighty on iPhone / iPad'
        : 'Install Eighty on your device';
    const stepsHtml = inFrame
      ? `<p class="mt-2.5 text-sm text-secondary leading-relaxed">
           Browsers block 1-tap PWA installs inside embedded preview windows. Open your live app URL directly in Chrome or Safari, then tap <strong class="text-ink">Install Eighty</strong>.
         </p>
         <button id="copyAppUrlBtn" type="button" class="btn-soft mt-4">Copy app link</button>`
      : ios
        ? `<ol class="mt-3 space-y-2.5 text-sm text-secondary text-left leading-relaxed">
             <li><strong class="text-ink">1.</strong> Open Eighty in <strong class="text-ink">Safari</strong> and tap the <strong class="text-ink">Share</strong> button at the bottom bar.</li>
             <li><strong class="text-ink">2.</strong> Scroll down and tap <strong class="text-ink">Add to Home Screen</strong>.</li>
             <li><strong class="text-ink">3.</strong> Tap <strong class="text-ink">Add</strong> in the top-right corner to launch Eighty full-screen.</li>
           </ol>`
        : `<ol class="mt-3 space-y-2.5 text-sm text-secondary text-left leading-relaxed">
             <li><strong class="text-ink">1.</strong> Open your browser menu (three dots or the install icon in the address bar).</li>
             <li><strong class="text-ink">2.</strong> Choose <strong class="text-ink">Install app</strong> or <strong class="text-ink">Add to Home screen</strong>.</li>
             <li><strong class="text-ink">3.</strong> Confirm to pin Eighty for offline access and faster battery check-ins.</li>
           </ol>`;
    openModal(`
      <div class="p-6 text-center">
        <div class="w-12 h-12 rounded-2xl bg-mint mx-auto flex items-center justify-center border border-hairline">
          <canvas data-px="phone" width="32" height="32" class="pixel w-6 h-6"></canvas>
        </div>
        <h3 class="text-lg font-bold text-ink mt-3">${title}</h3>
        ${stepsHtml}
        <button id="closeInstallGuideBtn" type="button" class="btn-primary mt-4">Got it</button>
      </div>
    `);
    $('copyAppUrlBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(window.location.origin + '/').catch(() => {});
      showToast('Link copied — open it in Chrome or Safari');
    });
    $('closeInstallGuideBtn')?.addEventListener('click', closeModal);
  }

  window.addEventListener('eighty:installready', () => {
    deferredInstallPrompt = window.__eightyInstallPrompt || deferredInstallPrompt;
    syncInstallUI();
  });

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    window.__eightyInstallPrompt = e;
    syncInstallUI();
  });

  const handleInstalled = () => {
    deferredInstallPrompt = null;
    window.__eightyInstallPrompt = null;
    window.__eightyInstalled = true;
    const card = $('installAppCard');
    if (card) card.classList.add('hidden');
    showToast('Eighty installed on your device');
  };
  window.addEventListener('appinstalled', handleInstalled);
  window.addEventListener('eighty:installed', handleInstalled);

  $('installAppBtn')?.addEventListener('click', async () => {
    const promptEvent = deferredInstallPrompt || window.__eightyInstallPrompt;
    if (promptEvent) {
      deferredInstallPrompt = null;
      window.__eightyInstallPrompt = null;
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice && choice.outcome === 'accepted') {
          const card = $('installAppCard');
          if (card) card.classList.add('hidden');
          showToast('Installing Eighty...');
          return;
        }
      } catch {
        // fall through to manual guide if prompt failed
      }
      syncInstallUI();
      return;
    }
    openInstallGuideModal();
  });

  syncInstallUI();

  // Expose lightweight deterministic test hook for Playwright verification
  window.__eightyDebug = {
    getState: () => ({
      page: state.page,
      animal: state.animal,
      outfit: state.outfit,
      previewAnimal: state.previewAnimal,
      previewOutfit: state.previewOutfit,
      idleState: state.idleState,
      tourActive: state.tourActive,
      tourStep: state.tourStep,
      tariffTier: state.tariffTier,
      badgeCount: BADGES.length,
      installReady: Boolean(deferredInstallPrompt || window.__eightyInstallPrompt),
      isStandalone: isStandalone(),
    }),
    forceIdleSeconds: (sec) => {
      state.lastInteractTs = Date.now() - sec * 1000;
    },
  };

  // Register Service Worker and check for updates immediately
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => reg.update().catch(() => {}))
      .catch(() => {});
  }

  // Start animation loop
  requestAnimationFrame(renderAnimationFrame);
}

boot();

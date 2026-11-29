// Hand-crafted animated atmospheric sceneries for Eighty
// Six distinct, multi-layered scenes with zero broken external URLs

export const SCENES = [
  { id: 'meadow', name: 'Sunny Meadow', pxIcon: 'flower', theme: 'meadow' },
  { id: 'night', name: 'Firefly Night', pxIcon: 'moon', theme: 'night' },
  { id: 'forest', name: 'Forest Stream', pxIcon: 'leaf', theme: 'forest' },
  { id: 'galaxy', name: 'Milky Way', pxIcon: 'galaxy', theme: 'galaxy' },
  { id: 'rain', name: 'Rainy Leaves', pxIcon: 'rain', theme: 'rain' },
  { id: 'dusk', name: 'Golden Dusk', pxIcon: 'dusk', theme: 'dusk' },
];

function rng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeGrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [pos, col] of stops) g.addColorStop(pos, col);
  return g;
}

function softGlow(ctx, W, H, gx, gy, rad, c0, c1, c2 = 'rgba(0,0,0,0)') {
  const g = ctx.createRadialGradient(gx, gy, 1, gx, gy, rad);
  g.addColorStop(0, c0);
  g.addColorStop(0.35, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawRidge(ctx, W, H, base, amp, freq, seed, fill) {
  const r = rng(seed);
  const p1 = r() * 6.28;
  const p2 = r() * 6.28;
  const p3 = r() * 6.28;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let i = 0; i <= W + 6; i += 6) {
    const y =
      base +
      Math.sin(i * freq + p1) * amp +
      Math.sin(i * freq * 2.25 + p2) * amp * 0.42 +
      Math.sin(i * freq * 4.9 + p3) * amp * 0.16;
    ctx.lineTo(i, y);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawPines(ctx, W, baseY, size, col, seed, density = 1) {
  const r = rng(seed);
  ctx.fillStyle = col;
  const stepBase = Math.max(5, size * 0.34 / density);
  for (let i = -16; i < W + 16; i += stepBase * (0.75 + r() * 0.65)) {
    const h = size * (0.72 + r() * 0.78);
    const y0 = baseY + (r() - 0.5) * size * 0.14;
    for (let tier = 0; tier < 3; tier++) {
      const ty = y0 - tier * h * 0.27;
      const w = size * (0.34 - tier * 0.085);
      const th = h * (0.48 - tier * 0.08);
      ctx.beginPath();
      ctx.moveTo(i - w, ty);
      ctx.lineTo(i, ty - th);
      ctx.lineTo(i + w, ty);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawDeciduousTrees(ctx, W, baseY, size, col, hiCol, seed) {
  const r = rng(seed);
  for (let i = -10; i < W + 20; i += size * (0.75 + r() * 0.7)) {
    const h = size * (0.75 + r() * 0.55);
    const cy = baseY - h * 0.42;
    const rx = size * (0.38 + r() * 0.18);
    const ry = h * 0.48;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(i, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.ellipse(i - rx * 0.5, cy + ry * 0.18, rx * 0.6, ry * 0.65, 0, 0, Math.PI * 2);
    ctx.ellipse(i + rx * 0.5, cy + ry * 0.14, rx * 0.58, ry * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    if (hiCol) {
      ctx.fillStyle = hiCol;
      ctx.beginPath();
      ctx.ellipse(i + rx * 0.15, cy - ry * 0.25, rx * 0.55, ry * 0.35, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

const bgCache = {};

function paintStatic(theme, W, H) {
  W = Math.max(24, Math.floor(W));
  H = Math.max(24, Math.floor(H));
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');

  if (theme === 'night') {
    // Rich twilight-to-midnight indigo sky
    ctx.fillStyle = makeGrad(ctx, 0, H * 0.72, [
      [0, '#060D1A'],
      [0.36, '#0D1E36'],
      [0.72, '#16354E'],
      [1, '#1E4C59'],
    ]);
    ctx.fillRect(0, 0, W, H);

    // Subtle soft aurora veil across upper sky
    ctx.save();
    ctx.translate(W * 0.42, H * 0.24);
    ctx.rotate(-0.18);
    const aur = ctx.createLinearGradient(0, -H * 0.16, 0, H * 0.16);
    aur.addColorStop(0, 'rgba(78, 205, 160, 0)');
    aur.addColorStop(0.45, 'rgba(78, 205, 160, 0.11)');
    aur.addColorStop(0.68, 'rgba(130, 180, 255, 0.08)');
    aur.addColorStop(1, 'rgba(78, 205, 160, 0)');
    ctx.fillStyle = aur;
    ctx.fillRect(-W * 0.7, -H * 0.16, W * 1.4, H * 0.32);
    ctx.restore();

    // ONE luminous crescent moon (upper right) with layered atmospheric halo
    const mx = W * 0.78;
    const my = H * 0.2;
    const mr = Math.max(15, Math.min(28, H * 0.052));
    softGlow(ctx, W, H, mx, my, mr * 7.5, 'rgba(255, 248, 210, 0.30)', 'rgba(165, 210, 238, 0.11)');
    ctx.save();
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF9DF';
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.beginPath();
    ctx.arc(mx - mr * 0.36, my - mr * 0.18, mr * 0.86, 0, Math.PI * 2);
    ctx.fillStyle = '#0D1F37';
    ctx.fill();
    ctx.restore();

    // Distant misty mountains + pine ridges
    drawRidge(ctx, W, H, H * 0.56, H * 0.065, 0.0042, 41, '#122C42');
    drawRidge(ctx, W, H, H * 0.62, H * 0.048, 0.0064, 42, '#0C2234');
    drawPines(ctx, W, H * 0.68, H * 0.14, '#081A28', 43, 1.15);

    // Moonlit forest pond in the lower midground
    ctx.fillStyle = makeGrad(ctx, H * 0.67, H * 0.86, [
      [0, '#0D2638'],
      [0.5, '#133749'],
      [1, '#091E28'],
    ]);
    ctx.fillRect(0, H * 0.67, W, H * 0.2);

    // Far-shore lantern warm reflection & silhouette cabin dock
    const lx = W * 0.22;
    const ly = H * 0.67;
    softGlow(ctx, W, H, lx, ly, H * 0.12, 'rgba(255, 198, 102, 0.42)', 'rgba(255, 150, 66, 0.10)');
    ctx.fillStyle = '#07141E';
    ctx.fillRect(lx - 18, ly - 10, 22, 12);
    ctx.beginPath();
    ctx.moveTo(lx - 22, ly - 9);
    ctx.lineTo(lx - 7, ly - 19);
    ctx.lineTo(lx + 8, ly - 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFD37D';
    ctx.fillRect(lx - 10, ly - 7, 5, 5);

    // Foreground dark mossy banks framing the pond
    drawRidge(ctx, W, H, H * 0.84, H * 0.032, 0.0075, 44, makeGrad(ctx, H * 0.78, H, [
      [0, '#0E2D28'],
      [1, '#061816'],
    ]));
    drawPines(ctx, W * 0.22, H * 0.82, H * 0.22, '#061519', 45, 0.8);
  } else if (theme === 'meadow') {
    ctx.fillStyle = makeGrad(ctx, 0, H * 0.66, [
      [0, '#2B79C2'],
      [0.42, '#6CB4E4'],
      [0.78, '#C8E6F2'],
      [1, '#FBE9C4'],
    ]);
    ctx.fillRect(0, 0, W, H);
    softGlow(ctx, W, H, W * 0.78, H * 0.19, H * 0.52, 'rgba(255, 248, 212, 0.94)', 'rgba(255, 232, 165, 0.34)');
    ctx.fillStyle = '#FFFDF0';
    ctx.beginPath();
    ctx.arc(W * 0.78, H * 0.19, H * 0.044, 0, Math.PI * 2);
    ctx.fill();

    // Distant blue-sage mountains with atmospheric haze
    drawRidge(ctx, W, H, H * 0.54, H * 0.068, 0.0038, 11, '#7CA5C4');
    drawRidge(ctx, W, H, H * 0.59, H * 0.052, 0.0056, 12, '#6290AE');
    ctx.fillStyle = makeGrad(ctx, H * 0.48, H * 0.68, [
      [0, 'rgba(255, 244, 214, 0)'],
      [1, 'rgba(255, 241, 206, 0.48)'],
    ]);
    ctx.fillRect(0, H * 0.48, W, H * 0.2);

    // Storybook treeline & rolling sunlit slopes
    drawDeciduousTrees(ctx, W, H * 0.67, H * 0.085, '#356E44', '#63A55B', 13);
    drawRidge(ctx, W, H, H * 0.67, H * 0.036, 0.005, 15, makeGrad(ctx, H * 0.62, H, [
      [0, '#96CD62'],
      [1, '#5CA442'],
    ]));
    drawDeciduousTrees(ctx, W, H * 0.74, H * 0.07, '#2A5D38', '#4F9348', 14);
    drawRidge(ctx, W, H, H * 0.77, H * 0.028, 0.0065, 16, makeGrad(ctx, H * 0.72, H, [
      [0, '#6FB647'],
      [1, '#3D8432'],
    ]));
    drawRidge(ctx, W, H, H * 0.87, H * 0.022, 0.0085, 17, makeGrad(ctx, H * 0.82, H, [
      [0, '#4B9738'],
      [1, '#266126'],
    ]));
  } else if (theme === 'forest') {
    ctx.fillStyle = makeGrad(ctx, 0, H * 0.66, [
      [0, '#577E6B'],
      [0.45, '#99BEA4'],
      [1, '#E9EED5'],
    ]);
    ctx.fillRect(0, 0, W, H);
    softGlow(ctx, W, H, W * 0.24, H * 0.08, H * 0.68, 'rgba(255, 250, 214, 0.86)', 'rgba(244, 238, 192, 0.30)');
    drawPines(ctx, W, H * 0.62, H * 0.22, '#6A917A', 21, 1.0);
    ctx.fillStyle = makeGrad(ctx, H * 0.44, H * 0.68, [
      [0, 'rgba(235, 245, 224, 0)'],
      [1, 'rgba(235, 245, 224, 0.52)'],
    ]);
    ctx.fillRect(0, H * 0.44, W, H * 0.24);
    drawPines(ctx, W, H * 0.7, H * 0.27, '#3D6B53', 22, 1.05);
    ctx.fillStyle = makeGrad(ctx, H * 0.66, H, [
      [0, '#3C6D4C'],
      [1, '#1A3E2A'],
    ]);
    ctx.fillRect(0, H * 0.66, W, H * 0.34);

    // Winding forest stream through the mossy valley
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(W * 0.44, H * 0.68);
    ctx.bezierCurveTo(W * 0.35, H * 0.76, W * 0.64, H * 0.84, W * 0.48, H);
    ctx.lineTo(W * 0.66, H);
    ctx.bezierCurveTo(W * 0.74, H * 0.84, W * 0.46, H * 0.75, W * 0.51, H * 0.68);
    ctx.closePath();
    ctx.fillStyle = makeGrad(ctx, H * 0.68, H, [
      [0, '#9AD0C8'],
      [0.5, '#59A3A0'],
      [1, '#2C6A6E'],
    ]);
    ctx.fill();
    ctx.restore();

    drawPines(ctx, W * 0.32, H * 0.78, H * 0.3, '#224A36', 23, 0.9);
    drawRidge(ctx, W, H, H * 0.9, H * 0.025, 0.008, 24, '#183C25');
  } else if (theme === 'galaxy') {
    ctx.fillStyle = makeGrad(ctx, 0, H * 0.76, [
      [0, '#040612'],
      [0.38, '#0C122D'],
      [0.72, '#181E47'],
      [1, '#1D294D'],
    ]);
    ctx.fillRect(0, 0, W, H);
    // Distant alpine silhouettes + calm reflective alpine tarn
    drawRidge(ctx, W, H, H * 0.68, H * 0.09, 0.0046, 51, '#0E1530');
    drawRidge(ctx, W, H, H * 0.74, H * 0.055, 0.0068, 52, '#080D20');
    ctx.fillStyle = makeGrad(ctx, H * 0.76, H, [
      [0, '#0F1838'],
      [0.5, '#132046'],
      [1, '#070B1A'],
    ]);
    ctx.fillRect(0, H * 0.76, W, H * 0.24);
    drawPines(ctx, W, H * 0.86, H * 0.14, '#050814', 53, 0.9);
  } else if (theme === 'rain') {
    ctx.fillStyle = makeGrad(ctx, 0, H * 0.72, [
      [0, '#3D5059'],
      [0.45, '#687E86'],
      [0.82, '#99AEB0'],
      [1, '#C2D1CE'],
    ]);
    ctx.fillRect(0, 0, W, H);
    const r = rng(31);
    for (let i = 0; i < 14; i++) {
      const cx = r() * W;
      const cy = H * (0.04 + r() * 0.26);
      const rad = W * (0.14 + r() * 0.09);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, 'rgba(42, 56, 64, 0.45)');
      g.addColorStop(1, 'rgba(42, 56, 64, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
    drawRidge(ctx, W, H, H * 0.58, H * 0.06, 0.0048, 32, '#537367');
    drawPines(ctx, W, H * 0.67, H * 0.16, '#3D5F52', 33, 1.0);
    drawRidge(ctx, W, H, H * 0.74, H * 0.035, 0.0068, 34, '#2E5144');
    // Tranquil rain pond
    ctx.fillStyle = makeGrad(ctx, H * 0.78, H, [
      [0, '#466A63'],
      [0.5, '#30514C'],
      [1, '#1E3A36'],
    ]);
    ctx.fillRect(0, H * 0.78, W, H * 0.22);

    // Botanical overhanging leaves in top corners
    ctx.fillStyle = '#1E3B30';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(W * (0.04 + i * 0.05), H * (0.02 + (i % 2) * 0.04), 34, 14, 0.35 + i * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(W * (0.96 - i * 0.05), H * (0.02 + (i % 2) * 0.04), 34, 14, -0.35 - i * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Golden Dusk (warm amber, coral-rose, and twilight-plum)
    ctx.fillStyle = makeGrad(ctx, 0, H * 0.72, [
      [0, '#2C2342'],
      [0.32, '#6A3A55'],
      [0.64, '#C8644B'],
      [0.88, '#EDA054'],
      [1, '#FBE09C'],
    ]);
    ctx.fillRect(0, 0, W, H);
    softGlow(ctx, W, H, W * 0.5, H * 0.54, H * 0.55, 'rgba(255, 236, 174, 0.92)', 'rgba(240, 144, 72, 0.32)');
    ctx.fillStyle = '#FFF5D0';
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.54, H * 0.068, 0, Math.PI * 2);
    ctx.fill();

    drawRidge(ctx, W, H, H * 0.62, H * 0.058, 0.0044, 61, '#5A3346');
    drawRidge(ctx, W, H, H * 0.7, H * 0.045, 0.0062, 62, '#3D2434');
    drawRidge(ctx, W, H, H * 0.8, H * 0.032, 0.008, 63, makeGrad(ctx, H * 0.76, H, [
      [0, '#2A1D24'],
      [1, '#161116'],
    ]));
  }

  return cv;
}

const particles = Array.from({ length: 48 }, (_, i) => ({
  x: ((i * 73) % 100) / 100,
  y: ((i * 41) % 100) / 100,
  s: 1.4 + (i % 5) * 0.55,
  v: 0.35 + (i % 7) * 0.1,
  ph: i * 1.13,
  depth: i % 3, // 0 far, 1 mid, 2 foreground bokeh
}));

const galaxyStars = Array.from({ length: 130 }, (_, i) => ({
  arm: i % 3,
  r: Math.pow(((i * 37) % 100) / 100, 0.74),
  spread: (((i * 29) % 100) / 100 - 0.5) * 0.44,
  size: 0.75 + (i % 4) * 0.5,
  col: ['#FFFDF7', '#E4C2FF', '#A0E7F5', '#FFE184', '#F4A6D7'][i % 5],
}));

const clouds = [
  { x: 0.12, y: 0.14, w: 0.24, v: 0.00011 },
  { x: 0.54, y: 0.21, w: 0.3, v: 0.00008 },
  { x: 0.86, y: 0.11, w: 0.2, v: 0.00014 },
];

const GRASS_PALETTE = {
  night: ['#133B34', '#1B4E42', '#266855', '#0D2A26'],
  meadow: ['#3B8E32', '#5BB243', '#84CE56', '#2B7228'],
  forest: ['#245432', '#356D42', '#4E8B52', '#1B4026'],
  rain: ['#295043', '#3A6B58', '#52876E', '#1F3E34'],
  galaxy: ['#101C36', '#172748', '#22365E', '#0B1328'],
  dusk: ['#2C1E26', '#462A30', '#6B3D37', '#1E151B'],
};

function drawGalaxyLayer(ctx, W, H, t, isOverlay) {
  ctx.save();
  // Diagonal Milky Way dust lane & nebula ribbon
  ctx.translate(W * 0.5, H * 0.34);
  ctx.rotate(-0.34 + Math.sin(t * 0.0012) * 0.03);
  const band = ctx.createLinearGradient(0, -H * 0.28, 0, H * 0.28);
  band.addColorStop(0, 'rgba(65, 32, 130, 0)');
  band.addColorStop(0.28, isOverlay ? 'rgba(95, 58, 175, 0.20)' : 'rgba(95, 58, 175, 0.34)');
  band.addColorStop(0.5, isOverlay ? 'rgba(218, 178, 255, 0.28)' : 'rgba(218, 178, 255, 0.44)');
  band.addColorStop(0.7, isOverlay ? 'rgba(84, 198, 224, 0.18)' : 'rgba(84, 198, 224, 0.32)');
  band.addColorStop(1, 'rgba(65, 32, 130, 0)');
  ctx.fillStyle = band;
  ctx.fillRect(-W, -H * 0.28, W * 2, H * 0.56);
  ctx.restore();

  // Twinkling background starfield + bright cross-flare stars
  const r = rng(91);
  for (let i = 0; i < 110; i++) {
    const sx = (r() * W + t * 0.04) % W;
    const sy = r() * H * 0.68;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.028 + i * 0.9));
    const sz = i % 11 === 0 ? 2.4 : i % 4 === 0 ? 1.6 : 1.05;
    ctx.fillStyle = i % 9 === 0 ? `rgba(255, 228, 170, ${tw})` : `rgba(244, 248, 255, ${tw})`;
    ctx.fillRect(sx, sy, sz, sz);
    if (i % 19 === 0) {
      ctx.strokeStyle = `rgba(255, 252, 240, ${tw * 0.45})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx - 5, sy + 1);
      ctx.lineTo(sx + 7, sy + 1);
      ctx.moveTo(sx + 1, sy - 5);
      ctx.lineTo(sx + 1, sy + 7);
      ctx.stroke();
    }
  }

  // Distant rotating spiral galaxy
  const gx = W * 0.74 + Math.sin(t * 0.002) * 10;
  const gy = H * 0.24 + Math.cos(t * 0.002) * 6;
  const maxR = Math.min(W, H) * 0.19;
  ctx.save();
  ctx.translate(gx, gy);
  ctx.scale(1, 0.54);
  const rot = t * 0.006;
  const core = ctx.createRadialGradient(0, 0, 1, 0, 0, maxR * 0.85);
  core.addColorStop(0, 'rgba(255, 250, 232, 0.88)');
  core.addColorStop(0.24, 'rgba(228, 182, 255, 0.46)');
  core.addColorStop(0.6, 'rgba(104, 48, 178, 0.16)');
  core.addColorStop(1, 'rgba(15, 10, 40, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, maxR * 0.85, 0, Math.PI * 2);
  ctx.fill();

  for (const st of galaxyStars) {
    const dist = st.r * maxR;
    const angle = rot + (st.arm * Math.PI * 2) / 3 + st.r * 4.1 + st.spread;
    const sx = Math.cos(angle) * dist;
    const sy = Math.sin(angle) * dist;
    const tw = 0.55 + 0.45 * Math.sin(t * 0.045 + st.r * 10);
    ctx.globalAlpha = tw * (1 - st.r * 0.35);
    ctx.fillStyle = st.col;
    ctx.beginPath();
    ctx.arc(sx, sy, st.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Shooting star streak
  const shootCycle = t % 260;
  if (shootCycle < 26) {
    const p = shootCycle / 26;
    const sx = W * (0.82 - p * 0.52);
    const sy = H * (0.1 + p * 0.26);
    const grad = ctx.createLinearGradient(sx, sy, sx + 54, sy - 26);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 54, sy - 26);
    ctx.stroke();
  }

  // Subtle starlight reflection in the alpine lake
  if (!isOverlay) {
    for (let i = 0; i < 12; i++) {
      const rx = W * (0.12 + ((i * 19) % 76) / 100);
      const ry = H * (0.79 + (i % 5) * 0.032);
      const alpha = 0.12 + 0.14 * Math.sin(t * 0.04 + i);
      ctx.fillStyle = `rgba(210, 224, 255, ${alpha})`;
      ctx.fillRect(rx, ry, 18 + (i % 3) * 10, 1.5);
    }
  }
}

export function drawFirefliesLayer(ctx, W, H, t, isOverlay = false) {
  // Subtle twinkling night stars & constellations (when not on video overlay)
  if (!isOverlay) {
    const r = rng(77);
    for (let i = 0; i < 85; i++) {
      const sx = r() * W;
      const sy = r() * H * 0.52;
      const tw = 0.28 + 0.72 * Math.abs(Math.sin(t * 0.025 + i * 0.7));
      const sz = i % 7 === 0 ? 2.1 : 1.25;
      ctx.fillStyle = i % 10 === 0 ? `rgba(255, 240, 195, ${tw})` : `rgba(235, 245, 255, ${tw})`;
      ctx.fillRect(sx, sy, sz, sz);
    }

    // Moon shimmer ripples on the forest pond below the single crescent moon
    const mx = W * 0.78;
    for (let i = 0; i < 9; i++) {
      const ry = H * (0.695 + i * 0.017);
      const spread = (14 + i * 7) * (0.85 + 0.15 * Math.sin(t * 0.05 + i));
      const drift = Math.sin(t * 0.035 + i * 1.4) * 5;
      ctx.fillStyle = `rgba(255, 248, 210, ${0.26 - i * 0.022})`;
      ctx.fillRect(mx - spread / 2 + drift, ry, spread, 1.8);
    }

    // Occasional delicate shooting star
    const ph = (t % 720) / 720;
    if (ph < 0.05) {
      const q = ph / 0.05;
      const x0 = W * (0.64 - 0.34 * q);
      const y0 = H * (0.07 + 0.18 * q);
      const grad = ctx.createLinearGradient(x0, y0, x0 + 52, y0 - 24);
      grad.addColorStop(0, `rgba(255, 252, 232, ${1 - q})`);
      grad.addColorStop(1, 'rgba(255, 252, 232, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + 52, y0 - 24);
      ctx.stroke();
    }
  }

  // Multi-depth warm fireflies drifting gracefully with subtle light trails
  for (const p of particles) {
    const speed = p.depth === 2 ? 0.00085 : p.depth === 1 ? 0.00055 : 0.00032;
    p.x += Math.cos(t * 0.014 + p.ph) * speed;
    p.y += Math.sin(t * 0.019 + p.ph * 1.3) * speed;
    if (p.x < 0.02) p.x = 0.98;
    if (p.x > 0.98) p.x = 0.02;
    if (p.y < 0.14) p.y = 0.9;
    if (p.y > 0.92) p.y = 0.16;

    const x = p.x * W;
    const y = p.y * H;
    const pulse = 0.18 + 0.82 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.055 + p.ph), 2.2);
    const rad = p.depth === 2 ? p.s * 6.5 : p.depth === 1 ? p.s * 4.2 : p.s * 2.4;
    const glow = ctx.createRadialGradient(x, y, 0.5, x, y, rad);
    glow.addColorStop(0, `rgba(255, 252, 210, ${pulse * (p.depth === 2 ? 0.88 : 0.95)})`);
    glow.addColorStop(0.32, `rgba(218, 245, 118, ${pulse * (p.depth === 2 ? 0.42 : 0.55)})`);
    glow.addColorStop(1, 'rgba(148, 226, 78, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();

    // Crisp bright insect core for midground fireflies
    if (p.depth === 1 && pulse > 0.45) {
      ctx.fillStyle = `rgba(255, 255, 238, ${pulse})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawScene(ctx, W, H, theme, t) {
  if (!(W >= 20 && H >= 20)) return;
  let cached = bgCache[theme];
  if (!cached || cached.w !== W || cached.h !== H) {
    cached = { w: W, h: H, cv: paintStatic(theme, W, H) };
    bgCache[theme] = cached;
  }
  ctx.drawImage(cached.cv, 0, 0);

  if (theme === 'galaxy') {
    drawGalaxyLayer(ctx, W, H, t, false);
  } else if (theme === 'meadow') {
    // Drifting sunlit cumulus clouds
    for (const cl of clouds) {
      const cx = (((cl.x + t * cl.v * 14) % 1.32) - 0.16) * W;
      const w = cl.w * W;
      const y = cl.y * H;
      ctx.fillStyle = 'rgba(182, 208, 232, 0.36)';
      ctx.beginPath();
      ctx.ellipse(cx, y + w * 0.045, w * 0.48, w * 0.095, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 254, 248, 0.90)';
      ctx.beginPath();
      ctx.ellipse(cx, y, w * 0.46, w * 0.115, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - w * 0.17, y - w * 0.055, w * 0.2, w * 0.1, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + w * 0.13, y - w * 0.072, w * 0.23, w * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Distant birds + fluttering meadow butterflies
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(38, 56, 74, 0.62)';
    for (let i = 0; i < 3; i++) {
      const bx = ((t * 0.24 + i * 280) % (W + 180)) - 90;
      const by = H * (0.14 + i * 0.045) + Math.sin(t * 0.03 + i) * 5;
      const f = Math.sin(t * 0.18 + i) * 3.8;
      ctx.beginPath();
      ctx.moveTo(bx - 6.5, by + f * 0.3);
      ctx.quadraticCurveTo(bx - 3.2, by - f, bx, by);
      ctx.quadraticCurveTo(bx + 3.2, by - f, bx + 6.5, by + f * 0.3);
      ctx.stroke();
    }
    ['#EE9D36', '#E46E8F', '#72B0F5'].forEach((col, i) => {
      const bx = W * (0.2 + 0.3 * i) + Math.sin(t * 0.011 + i * 2) * W * 0.08 + Math.sin(t * 0.045 + i) * 9;
      const by = H * (0.71 + 0.06 * i) + Math.cos(t * 0.016 + i) * H * 0.04;
      const fl = Math.abs(Math.sin(t * 0.24 + i));
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(bx - 3, by, 3.2 * fl + 0.7, 4.1, -0.4, 0, Math.PI * 2);
      ctx.ellipse(bx + 3, by, 3.2 * fl + 0.7, 4.1, 0.4, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (theme === 'forest') {
    // Volumetric sunbeams through pine canopy
    for (let i = 0; i < 5; i++) {
      const x0 = W * (0.04 + i * 0.16);
      const a = 0.055 + 0.025 * Math.sin(t * 0.012 + i);
      ctx.fillStyle = `rgba(255, 250, 210, ${a})`;
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0 + W * 0.065, 0);
      ctx.lineTo(x0 + W * 0.28, H * 0.85);
      ctx.lineTo(x0 + W * 0.2, H * 0.85);
      ctx.closePath();
      ctx.fill();
    }
    // Glistening stream water ripples
    for (let i = 0; i < 14; i++) {
      const prog = ((t * 0.008 + i * 0.08) % 1);
      const sy = H * (0.69 + prog * 0.3);
      const sx = W * (0.48 + Math.sin(prog * 4.5) * 0.055 + ((i % 3) - 1) * 0.018);
      ctx.fillStyle = `rgba(232, 252, 248, ${(1 - prog) * 0.55})`;
      ctx.fillRect(sx, sy, 8 + prog * 14, 1.8);
    }
    // Gently tumbling leaves
    for (let i = 0; i < 14; i++) {
      const lx = ((((i * 97) % 100) / 100) * W + Math.sin(t * 0.02 + i) * 18 + t * 0.14) % (W + 20);
      const ly = ((t * 0.32 + i * 53) % (H + 20)) - 10;
      ctx.fillStyle = i % 3 ? 'rgba(134, 194, 96, 0.78)' : 'rgba(226, 178, 76, 0.78)';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 4.2, 2.1, t * 0.028 + i, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'rain') {
    // Expanding concentric rain ripples on pond
    for (let i = 0; i < 16; i++) {
      const px = (((i * 131) % 96) + 2) / 100 * W;
      const py = H * (0.81 + ((i * 37) % 16) / 100);
      const ph = (t * 0.026 + i * 0.67) % 1;
      ctx.strokeStyle = `rgba(226, 242, 244, ${(1 - ph) * 0.52})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(px, py, ph * 16, ph * 5.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (theme === 'dusk') {
    // Warm sunlit horizon cloud wisps & silhouette swallows
    for (let i = 0; i < 3; i++) {
      const cx = (((0.18 + i * 0.32 + t * 0.00009 * (i + 1)) % 1.3) - 0.15) * W;
      const cy = H * (0.22 + i * 0.09);
      const g = ctx.createLinearGradient(cx - 90, cy, cx + 90, cy);
      g.addColorStop(0, 'rgba(255, 198, 132, 0)');
      g.addColorStop(0.5, 'rgba(255, 206, 148, 0.28)');
      g.addColorStop(1, 'rgba(255, 198, 132, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 90, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(42, 24, 34, 0.72)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      const bx = ((t * 0.28 + i * 210) % (W + 180)) - 90;
      const by = H * (0.34 + (i % 3) * 0.05) + Math.sin(t * 0.03 + i) * 6;
      const f = Math.sin(t * 0.2 + i) * 3.5;
      ctx.beginPath();
      ctx.moveTo(bx - 6, by + f * 0.3);
      ctx.quadraticCurveTo(bx - 3, by - f, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - f, bx + 6, by + f * 0.3);
      ctx.stroke();
    }
  }

  // Swaying foreground grass / reeds
  const cols = GRASS_PALETTE[theme] || GRASS_PALETTE.meadow;
  const bladeCount = Math.round(W / 9);
  ctx.lineCap = 'round';
  ctx.lineWidth = 2.3;
  for (let i = 0; i < bladeCount; i++) {
    const x = (i / bladeCount) * W + (i % 3) * 2;
    const hgt = H * (0.034 + ((i * 7) % 9) * 0.0058);
    const sw = Math.sin(t * 0.038 + i * 0.55) * 4.5;
    ctx.strokeStyle = cols[i % 4];
    ctx.beginPath();
    ctx.moveTo(x, H + 2);
    ctx.quadraticCurveTo(x + sw * 0.4, H - hgt * 0.5, x + sw, H - hgt);
    ctx.stroke();
  }

  // Meadow wildflowers
  if (theme === 'meadow') {
    for (let i = 0; i < 18; i++) {
      const x = (((i * 149) % 96) + 2) / 100 * W;
      const sh = H * (0.048 + ((i * 11) % 7) * 0.009);
      const sw = Math.sin(t * 0.035 + i) * 3;
      const fx = x + sw;
      const fy = H - sh;
      ctx.strokeStyle = '#2B7228';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.lineTo(fx, fy);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = '#E0574E';
        ctx.beginPath();
        ctx.arc(fx, fy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3B1E18';
        ctx.beginPath();
        ctx.arc(fx, fy, 1.9, 0, Math.PI * 2);
        ctx.fill();
      } else if (i % 3 === 1) {
        ctx.fillStyle = '#FFFDF8';
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          ctx.beginPath();
          ctx.ellipse(fx + Math.cos(a) * 3.6, fy + Math.sin(a) * 3.6, 2.8, 1.4, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#F2BD38';
        ctx.beginPath();
        ctx.arc(fx, fy, 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#B596EC';
        ctx.beginPath();
        ctx.arc(fx, fy, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#EDE4FF';
        ctx.beginPath();
        ctx.arc(fx - 0.8, fy - 0.8, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Atmospheric particle pass
  if (theme === 'night') {
    drawFirefliesLayer(ctx, W, H, t, false);
    return;
  }

  for (const p of particles) {
    const x = p.x * W;
    const y = p.y * H;
    if (theme === 'rain') {
      p.y += 0.021 * p.v;
      p.x -= 0.0024;
      if (p.y > 1) {
        p.y = -0.05;
        p.x = Math.random();
      }
      if (p.x < 0) p.x = 1;
      ctx.strokeStyle = p.depth === 2 ? 'rgba(230, 245, 252, 0.65)' : 'rgba(216, 236, 244, 0.38)';
      ctx.lineWidth = p.depth === 2 ? 1.45 : 0.95;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 3.2, y + (p.depth === 2 ? 15 : 10));
      ctx.stroke();
    } else if (theme !== 'galaxy') {
      p.x += 0.00055 * p.v;
      p.y -= 0.00032 * p.v + Math.sin(t * 0.025 + p.ph) * 0.00018;
      if (p.x > 1.05) p.x = -0.05;
      if (p.y < -0.05) p.y = 1.05;
      ctx.fillStyle =
        theme === 'dusk'
          ? 'rgba(255, 224, 168, 0.65)'
          : theme === 'forest'
            ? 'rgba(255, 250, 206, 0.62)'
            : 'rgba(255, 253, 236, 0.78)';
      ctx.beginPath();
      ctx.arc(x, y, p.s * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawSceneOverlay(ctx, W, H, theme, t) {
  if (theme === 'galaxy') {
    drawGalaxyLayer(ctx, W, H, t, true);
  } else if (theme === 'night') {
    drawFirefliesLayer(ctx, W, H, t, true);
  }
}

export function sceneImage(theme, w = 640, h = 400) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  drawScene(c.getContext('2d'), w, h, theme, 120);
  return c.toDataURL('image/jpeg', 0.88);
}

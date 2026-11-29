// High-craft pixel pet renderer for Eighty
// 6 companions: Cat, Dog, Bunny, Frog, Fox, Snake + outfits + dynamic awake/drowsy/sleepy animations

export const PET_CATALOG = [
  { id: 'cat', name: 'Cat', cost: 0 },
  { id: 'dog', name: 'Dog', cost: 250 },
  { id: 'bunny', name: 'Bunny', cost: 300 },
  { id: 'frog', name: 'Frog', cost: 320 },
  { id: 'fox', name: 'Fox', cost: 350 },
  { id: 'snake', name: 'Snake', cost: 400 },
];

export const OUTFIT_CATALOG = [
  { id: 'none', name: 'No outfit', px: 'paw', cost: 0 },
  { id: 'sprout', name: 'Leaf sprout', px: 'sprout', cost: 80 },
  { id: 'flower', name: 'Flower crown', px: 'flower', cost: 120 },
  { id: 'hat', name: 'Sun hat', px: 'hat', cost: 160 },
];

// Soft warm umber outlines + rich 3-tone tabby shading
const CAT_PAL = {
  K: '#2E2019', // warm espresso outline
  O: '#F29B42', // warm honey orange mid
  L: '#FBC77E', // sunlit honey highlight
  D: '#C4621D', // tabby stripe shade
  W: '#FFFDF7', // warm cream belly/muzzle
  S: '#EFE6D5', // soft cream shadow
  P: '#F59CB0', // rose inner ear & nose
  B: '#F7B0BE', // cheek blush
  E: '#1A2D22', // deep pine pupil
  H: '#FFFFFF', // eye catchlight
  R: '#D94B53', // collar coral
  Y: '#F7D269', // gold bell
};

// 24 x 22 sitting tabby cat, front view with warm forehead highlight & soft paws
const CAT_GRID = [
  '..KK................KK..',
  '..KOK..............KOK..',
  '..KOPK............KPOK..',
  '..KOPPK..........KPPOK..',
  '..KOPPOKKKKKKKKKKOPPOK..',
  '.KOOLLOOODODDODOOLLOOOK.',
  '.KOOLOOOOOODDOOOOOOLOOK.',
  'KOOOOHEOOOOOOOOOOHEOOOOK',
  'KOOOOEEOOOOOOOOOOEEOOOOK',
  'KOOBBOOOOOOPPOOOOOOBBOOK',
  '.KOOOOOWWWWKKWWWWOOOOOK.',
  '.KOOOOWWWWKWWKWWWWOOOOK.',
  '..KOOOOWWWWWWWWWWOOOOK..',
  '...KRRRRRRRRRRRRRRRRK...',
  '..KOOOLWWWWYYWWWWLOOOK..',
  '.KDOOOOWWWWWWWWWWOOOODK.',
  '.KOOOOOWWWSSSSWWWOOOOOK.',
  '.KDOOOOWWWWWWWWWWOOOODK.',
  '.KOOOOOWWWWWWWWWWOOOOOK.',
  '.KOOOOKWWWWKKWWWWKOOOOK.',
  '.KKKKKWWWWK..KWWWWKKKKK.',
  '......KKKKK..KKKKK......',
];

const SPECIES = {
  cat: {
    O: '#EE9338', D: '#BC5A1B', L: '#FBC77E', W: '#FFF5E4', P: '#F4A2B2',
    brx: 9, bry: 5, hr: 4.5, legs: 4, ears: 'point', snout: 0,
  },
  dog: {
    O: '#D49652', D: '#875127', L: '#F3D29C', W: '#FFF7E8', P: '#F2A2AE',
    brx: 9.5, bry: 5.2, hr: 4.6, legs: 5, ears: 'floppy', snout: 2.5,
  },
  bunny: {
    O: '#EFE9DE', D: '#BEB4A6', L: '#FFFFFF', W: '#FFFFFF', P: '#F5A5B7',
    brx: 7.6, bry: 5.8, hr: 4.1, legs: 3, ears: 'long', snout: 0,
  },
  fox: {
    O: '#E1692C', D: '#9F3C15', L: '#F69D58', W: '#FFF5E6', P: '#36211A',
    brx: 8.8, bry: 4.8, hr: 4.4, legs: 4.8, ears: 'fox', snout: 2.2,
  },
};

function pxEll(ctx, px, cx, cy, rx, ry, col) {
  ctx.fillStyle = col;
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) ctx.fillRect(x * px, y * px, px, px);
    }
  }
}

function pxRect(ctx, px, x, y, w, h, col) {
  ctx.fillStyle = col;
  ctx.fillRect(
    Math.round(x) * px,
    Math.round(y) * px,
    Math.max(1, Math.round(w)) * px,
    Math.max(1, Math.round(h)) * px,
  );
}

export function drawOutfitAt(ctx, px, hx, hy, hr, outfit, t) {
  if (!outfit || outfit === 'none') return;
  const R = (x, y, w, h, c) => pxRect(ctx, px, x, y, w, h, c);
  const top = hy - hr;
  if (outfit === 'sprout') {
    const sw = Math.round(Math.sin(t * 0.07));
    R(hx, top - 3, 1, 3, '#1D6F52');
    R(hx - 2 + sw, top - 4, 2, 1, '#4CC08A');
    R(hx - 3 + sw, top - 5, 2, 1, '#95D5B2');
    R(hx + 1 + sw, top - 5, 2, 1, '#5CC492');
    R(hx + 2 + sw, top - 6, 2, 1, '#C7F2DA');
  } else if (outfit === 'flower') {
    [[-3.5, '#FFB3C6'], [0, '#FF758F'], [3.5, '#FFB3C6']].forEach(([dx, col]) => {
      const x = hx + dx;
      const y = top - 0.5;
      R(x, y - 1, 1, 1, col);
      R(x - 1, y, 3, 1, col);
      R(x, y + 1, 1, 1, col);
      R(x, y, 1, 1, '#F7D269');
    });
  } else if (outfit === 'hat') {
    R(hx - 3.5, top - 3.6, 7, 3.2, '#2E2019');
    R(hx - 2.5, top - 3, 5, 2.6, '#F2CC8F');
    R(hx - 2.5, top - 0.7, 5, 1, '#D94B53');
    R(hx - 6, top - 0.4, 12, 1.2, '#2E2019');
    R(hx - 5, top - 0.4, 10, 1, '#E9C46A');
  }
}

function drawZzz(ctx, px, t, hx, hy) {
  for (let i = 0; i < 2; i++) {
    const ph = ((t + i * 60) % 120) / 120;
    ctx.save();
    ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.92;
    ctx.fillStyle = '#FFFDF7';
    ctx.font = `700 ${Math.round(px * (1.7 + ph * 1.4))}px "Pixelify Sans", sans-serif`;
    const drift = Math.sin(ph * Math.PI * 2 + i) * 1.2;
    ctx.fillText(i === 0 ? 'z' : 'Z', (hx + 2 + ph * 3.5 + drift) * px, (hy - 3.5 - ph * 6.5) * px);
    ctx.restore();
  }
}

export function drawCat(ctx, px, ox, oy, t, opts = {}) {
  const boop = opts.boop || 0;
  const jump = opts.jump || 0;
  const sleepy = !!opts.sleepy;
  const drowsy = !!opts.drowsy && !sleepy && boop <= 0;
  const alert = !!opts.alert;

  const speed = sleepy ? 0.025 : drowsy ? 0.04 : alert ? 0.11 : 0.065;
  const jumpArc = jump > 0 ? Math.round(Math.sin((1 - jump / 38) * Math.PI) * 5.2) : 0;
  const bob =
    jump > 0
      ? -jumpArc
      : boop > 0
        ? -1 - (Math.floor(t / 4) % 2)
        : Math.round(Math.sin(t * speed) * (sleepy ? 0.4 : 0.65));
  const y0 = oy + bob * px;

  const naturalBlink = t % 175 > 167;
  const happyEyes = boop > 0;
  const closedEyes = sleepy || naturalBlink;
  const earTwitch = !sleepy && !drowsy && t % (alert ? 110 : 240) < 10;
  const knead = sleepy || drowsy ? -1 : Math.floor(t / (alert ? 14 : 22)) % 2;

  const rect = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(ox + x * px, y0 + y * px, w * px, h * px);
  };

  // Plush swaying tail
  const s = sleepy ? 0.15 : drowsy ? Math.sin(t * 0.04) * 0.4 : Math.sin(t * (jump > 0 ? 0.25 : alert ? 0.16 : 0.095));
  const tail = [
    [21, 18], [22, 17], [23, 16],
    [23 + (s > 0.2 ? 1 : 0), 15],
    [23 + Math.round(s * 1.3), 14],
    [23 + Math.round(s * 1.8), 13],
    [23 + Math.round(s * 2.2), 12],
  ];
  tail.forEach(([x, y]) => rect(x - 1, y - 1, 3, 3, CAT_PAL.K));
  tail.forEach(([x, y], i) => rect(x, y, 1, 1, i >= 5 ? CAT_PAL.W : i % 2 ? CAT_PAL.D : CAT_PAL.O));

  // Body
  for (let r = 0; r < CAT_GRID.length; r++) {
    for (let c = 0; c < 24; c++) {
      let ch = CAT_GRID[r][c];
      if (ch === '.') continue;
      if (happyEyes && (r === 7 || r === 8) && (ch === 'E' || ch === 'H')) {
        // Expressive happy ^ ^ arch eyes when petted
        ch = (r === 7 && (c === 5 || c === 6 || c === 17 || c === 18)) ? 'K' : 'O';
      } else if (closedEyes && (r === 7 || r === 8) && (ch === 'E' || ch === 'H')) {
        ch = r === 8 ? 'K' : 'O';
      } else if (drowsy && r === 7 && (ch === 'E' || ch === 'H')) {
        // Half-lidded drowsy eyes before falling asleep
        ch = 'L';
      }
      // Subtle blush boost when petted
      if (ch === 'B' && boop > 0) ch = 'P';
      let y = r;
      if (jump > 6 && r >= 20) y -= 1;
      else if (knead >= 0 && r >= 20 && ((c < 12 && knead === 0) || (c >= 12 && knead === 1))) y -= 1;
      if (earTwitch && r <= 3 && c < 8) y += 1;
      rect(c, y, 1, 1, CAT_PAL[ch]);
    }
  }

  // Whiskers
  if (opts.whiskers !== false) {
    const wb = sleepy ? 1 : Math.floor(t / 38) % 2;
    rect(-2, 9 + wb, 2, 1, CAT_PAL.K);
    rect(-2, 11, 2, 1, CAT_PAL.K);
    rect(24, 9 + wb, 2, 1, CAT_PAL.K);
    rect(24, 11, 2, 1, CAT_PAL.K);
  }

  // Outfit
  const sway = sleepy ? 0 : Math.round(Math.sin(t * 0.07));
  if (opts.outfit === 'sprout') {
    rect(12, 2, 1, 3, '#1D6F52');
    rect(10 + sway, 1, 2, 1, '#5CC492');
    rect(9 + sway, 0, 2, 1, '#95D5B2');
    rect(13 + sway, 0, 2, 1, '#5CC492');
    rect(14 + sway, -1, 2, 1, '#C7F2DA');
  } else if (opts.outfit === 'flower') {
    [[7, 3, '#FFB3C6'], [12, 2, '#FF758F'], [17, 3, '#FFB3C6']].forEach(([x, y, col]) => {
      rect(x, y - 1, 1, 1, col);
      rect(x - 1, y, 3, 1, col);
      rect(x, y + 1, 1, 1, col);
      rect(x, y, 1, 1, '#F7D269');
    });
  } else if (opts.outfit === 'hat') {
    rect(7, -1, 10, 5, CAT_PAL.K);
    rect(8, 0, 8, 4, '#F2CC8F');
    rect(8, 3, 8, 1, '#D94B53');
    rect(2, 4, 20, 1, CAT_PAL.K);
    rect(3, 4, 18, 1, '#E9C46A');
  }

  if (sleepy && opts.showZzz) {
    const zPhase = (t % 96) / 96;
    const zx = ox + 20 * px + Math.round(Math.sin(t * 0.06) * 4);
    const zy = y0 + Math.round((3 - zPhase * 5.5) * px);
    ctx.save();
    ctx.globalAlpha = Math.sin(zPhase * Math.PI);
    ctx.fillStyle = '#FFFDF7';
    ctx.font = `700 ${Math.max(10, px * 2)}px "Pixelify Sans", sans-serif`;
    ctx.fillText('zZz', zx, zy);
    ctx.restore();
  }
}

export function drawQuad(ctx, px, t, o = {}) {
  const kind = o.species || 'cat';
  const sp = SPECIES[kind] || SPECIES.cat;
  const K = '#2E2019';
  const p = o.curl || 0;
  const L = (a, b) => a + (b - a) * p;
  const awake = !!o.awake;
  const drowsy = !!o.drowsy && awake && !(o.boop > 0);
  const breathe = Math.sin(t * (o.boop > 0 ? 0.18 : p > 0.7 ? 0.032 : 0.055)) * (p > 0.8 ? 0.6 : 0.3);
  const hop = awake && o.boop > 0 ? -Math.abs(Math.sin(o.boop * 0.28)) * 2.1 : 0;
  const step = o.walk ? t * 0.09 : 0;
  const parts = [];
  const details = [];
  const E = (cx, cy, rx, ry, c) => parts.push(['e', cx, cy, rx, ry, c]);
  const R = (x, y, w, h, c) => parts.push(['r', x, y, w, h, c]);
  const dE = (cx, cy, rx, ry, c) => details.push(['e', cx, cy, rx, ry, c]);
  const dR = (x, y, w, h, c) => details.push(['r', x, y, w, h, c]);

  const bx = L(14, 15.5);
  const by = L(17, 19.3);
  const brx = L(sp.brx, sp.brx + 1.5);
  const bry = L(sp.bry, sp.bry + 1.4) + breathe;
  const hr = L(sp.hr, sp.hr - 0.5);
  const hx = L(24.2, 21.2);
  const hy = L(13.4, 20.3);

  // Tail (species-specific expressive animation!)
  const w = awake && p < 0.5 ? Math.sin(t * (o.boop > 0 ? 0.34 : 0.18)) * (o.boop > 0 ? 2.1 : 1.3) : 0;
  const T1 = [[6, 22], [8, 24.4], [11, 25.7], [14.5, 26.2], [18, 25.8], [21, 24.8], [23.5, 23.2]];
  if (kind === 'bunny') {
    const puff = o.boop > 0 ? 0.35 : 0;
    E(bx - brx + 0.5, by - 0.5 + p * 1.4, 2.1 + puff, 2.1 + puff, sp.W);
  } else if (kind === 'fox') {
    // Lush big white-tipped fox brush tail!
    const FT = [
      [5.5, 16.5], [4.2, 15.4], [3.0, 14.2 + w * 0.3],
      [2.5 + w * 0.5, 12.6], [3.2 + w * 0.9, 10.8], [4.4 + w * 1.2, 9.5], [5.8 + w * 1.4, 9.0],
    ];
    FT.forEach((a, i) => {
      const tx = L(a[0], T1[i][0]);
      const ty = L(a[1], T1[i][1]);
      const sz = i >= 3 && i <= 5 ? 3.2 : 2.5;
      E(tx, ty, sz * 0.72, sz * 0.65, i >= 5 ? sp.W : i === 4 ? sp.L : sp.O);
    });
  } else {
    const T0 =
      kind === 'dog'
        ? [[5, 15.5], [4.2, 14.4], [3.5, 13], [3, 11.6], [2.8 + w * 0.6, 10.2], [3 + w, 8.9], [3.4 + w * 1.5, 7.8]]
        : [[5, 16], [3.8, 16.4], [2.6, 17.6], [2, 19.2], [2.2, 21], [3, 22.4], [4.2, 23.2]];
    T0.forEach((a, i) => R(L(a[0], T1[i][0]) - 1, L(a[1], T1[i][1]) - 1, 2.4, 2.4, i >= 5 && kind === 'dog' ? sp.L : i % 2 ? sp.D : sp.O));
  }

  // Legs (with fox dark socks)
  const legLen = Math.round(L(sp.legs, 0));
  if (legLen > 0) {
    const xs =
      kind === 'bunny'
        ? [[19, 0], [16.5, 3.1]]
        : [
            [kind === 'dog' ? 22 : 21, 0],
            [kind === 'dog' ? 19 : 18, 3.1],
            [kind === 'dog' ? 8 : 9, 3.1],
            [kind === 'dog' ? 5 : 6, 0],
          ];
    xs.forEach((a) => {
      const lift = (o.walk && Math.sin(step + a[1]) > 0.55) || (o.boop > 0 && a[1] === 0) ? 1 : 0;
      const legCol = kind === 'fox' ? '#3B251B' : sp.O;
      R(a[0], by + bry - 1 - lift, kind === 'dog' ? 2.4 : 2, legLen + 1, legCol);
    });
  }

  // Main body + chest + head
  if (kind === 'bunny') E(bx - 3.6, by + bry * 0.35, 3.6, 3.3 - p * 0.6, sp.O);
  E(bx, by, brx, bry, sp.O);
  if (p < 0.7) E((bx + hx) / 2 + 2.2, (by + hy) / 2 - 0.4, 3.5, 3.5, kind === 'fox' ? sp.W : sp.O);
  E(hx, hy, hr * 1.06, hr * 0.96, sp.O);

  // Ears
  const flick = awake && Math.floor(t / 85) % 7 === 0 ? 1 : 0;
  if (sp.ears === 'point' || sp.ears === 'fox') {
    const earH = sp.ears === 'fox' ? 3.2 : 2.2;
    const ey = hy - hr - (sp.ears === 'fox' ? 1.8 : 1.2);
    R(hx - 3.4, ey + flick, 2.2, earH, sp.O);
    R(hx + 1.4, ey, 2.2, earH, sp.O);
    if (sp.ears === 'fox') {
      // Dark fox ear tips + cream interior
      dR(hx - 3.4, ey + flick, 2.2, 1, '#3B251B');
      dR(hx + 1.4, ey, 2.2, 1, '#3B251B');
      dR(hx - 2.9, ey + 1.2 + flick, 1.1, 1.4, sp.W);
      dR(hx + 1.9, ey + 1.2, 1.1, 1.4, sp.W);
    } else {
      dR(hx - 3, ey + 0.6 + flick, 1, 1, sp.P);
      dR(hx + 2, ey + 0.6, 1, 1, sp.P);
    }
  } else if (sp.ears === 'floppy') {
    const sag = L(0, 1) - (o.boop > 0 ? 0.6 : 0);
    E(hx - 2.4, hy + 0.8 + sag, 2.0, 3.4, sp.D);
    E(hx + 2.4, hy + 0.4 + sag, 1.8, 3.2, sp.D);
  } else {
    const len = L(3.8, 2.3);
    const fold = L(0, 2.1);
    const wiggle = o.boop > 0 ? Math.sin(t * 0.4) * 0.7 : 0;
    E(hx - 1.8 - fold * 0.5 + wiggle, hy - hr - len + 1.2 + fold, 1.5, len, sp.O);
    E(hx + 1.6 - fold * 0.2 - wiggle, hy - hr - len + 0.6 + fold, 1.5, len + 0.4, sp.O);
    dE(hx - 1.8 - fold * 0.5 + wiggle, hy - hr - len + 1.4 + fold, 0.7, len * 0.7, sp.P);
    dE(hx + 1.6 - fold * 0.2 - wiggle, hy - hr - len + 0.8 + fold, 0.7, len * 0.7, sp.P);
  }

  // Snout
  if (sp.snout) {
    E(hx + hr * 0.92 + 0.8, hy + hr * 0.36, sp.snout * 0.88, kind === 'fox' ? 1.45 : 1.75, kind === 'fox' ? sp.W : sp.L);
  }

  // Rich 3-tone shading details
  dE(bx, by - bry * 0.45, brx * 0.62, bry * 0.32, sp.L); // sunlit top back highlight
  dE(bx, by + bry * 0.55, brx * 0.72, bry * 0.44, kind === 'fox' ? sp.W : sp.L);
  if (kind === 'cat') {
    for (let i = 0; i < 4; i++) dR(bx - 5 + i * 3.2, by - bry + 0.3, 1, p > 0.5 ? 3 : 2, sp.D);
    for (let k = -1; k <= 1; k++) dR(hx - 0.5 + k * 1.5, hy - hr + 0.4, 1, 2, sp.D);
  }
  if (kind === 'dog') {
    dE(bx + 0.5, by - bry * 0.42, brx * 0.52, bry * 0.38, sp.D);
    dE(hx + 1.2, hy - 1.2, 1.6, 1.5, sp.D);
  }
  if (kind === 'fox') {
    // Classic cream fox cheek fluff + dark nose tip
    dE(hx + hr * 0.35, hy + hr * 0.45, hr * 0.68, hr * 0.4, sp.W);
    dR(hx + hr * 0.95 + sp.snout * 0.9, hy + hr * 0.14, 1.5, 1.3, '#2B1A12');
  }
  if (kind === 'bunny') {
    dE(bx - 1, by - bry * 0.45, brx * 0.45, bry * 0.34, sp.D);
    dE(hx + hr * 0.55, hy + hr * 0.42, 1.2, 0.9, sp.W);
  } else if (kind === 'dog') {
    dR(hx + hr * 0.95 + sp.snout * 0.85, hy + hr * 0.15, 1.6, 1.5, K);
  } else if (kind === 'cat') {
    dE(hx + hr * 0.5, hy + hr * 0.4, hr * 0.5, hr * 0.38, sp.W);
  }
  if (kind === 'cat' || kind === 'bunny') {
    const noseTwitch = kind === 'bunny' && awake ? Math.round(Math.sin(t * 0.25) * 0.4) : 0;
    dR(hx + hr * 0.85, hy + hr * (kind === 'bunny' ? 0.2 : 0.05) + noseTwitch, 1, 1, sp.P);
  }

  // Cheek blush when petted
  if (o.boop > 0) {
    dR(hx + hr * 0.12, hy + hr * 0.22, 1.5, 1, '#F48CA2');
  }

  // Expressive Eyes (happy ^ on pet, half-lidded when drowsy, closed when curled/asleep)
  const ex = hx + hr * 0.4;
  const ey2 = hy - hr * 0.3;
  const blink = t % 195 < 7;
  if (awake && o.boop > 0) {
    // Happy curved squint eye
    dR(ex - 0.3, ey2 + 0.3, 2.2, 1, K);
    dR(ex + 0.3, ey2 - 0.3, 1, 1, K);
  } else if (!awake || blink || p > 0.55) {
    dR(ex, ey2 + 0.5, 2, 1, K);
    if (p > 0.55) dR(ex + 1, ey2 + 1.4, 1, 1, K);
  } else if (drowsy) {
    dR(ex, ey2 + 0.6, 2, 1.2, K);
    dR(ex, ey2 - 0.2, 2, 0.9, sp.L);
  } else {
    dR(ex, ey2, 2, 2, K);
    dR(ex, ey2, 1, 1, '#FFFFFF');
  }

  if ((kind === 'dog' || kind === 'fox') && awake && o.boop > 0) {
    dR(hx + hr * 0.95 + 1.1, hy + hr * 0.72, 1.3, 1.8, '#F06A7C');
  }

  const out = (a) => {
    if (a[0] === 'e') pxEll(ctx, px, a[1], a[2], a[3] + 1, a[4] + 1, K);
    else {
      ctx.fillStyle = K;
      ctx.fillRect(Math.round(a[1] - 1) * px, Math.round(a[2] - 1) * px, Math.round(a[3] + 2) * px, Math.round(a[4] + 2) * px);
    }
  };
  const fill = (a) => {
    if (a[0] === 'e') pxEll(ctx, px, a[1], a[2], a[3], a[4], a[5]);
    else pxRect(ctx, px, a[1], a[2], a[3], a[4], a[5]);
  };

  ctx.save();
  ctx.translate(0, hop * px);
  parts.forEach(out);
  parts.forEach(fill);
  details.forEach(fill);
  drawOutfitAt(ctx, px, hx, hy, hr, o.outfit, t);
  ctx.restore();
  if (p > 0.85) drawZzz(ctx, px, t, hx, hy);
}

// =========================================================================
// NEW COMPANION: Malaysian Moss Pond Frog — plump, adorable, puffing throat!
// =========================================================================
export function drawFrog(ctx, px, t, o = {}) {
  const K = '#1C3625'; // deep botanical pine outline
  const G = '#4FAF64'; // lush moss green
  const L = '#83DF8F'; // sunlit lime highlight
  const D = '#2F7A45'; // forest shade
  const B = '#EFF7CD'; // warm butter-cream belly
  const P = '#F59BB0'; // rosy frog cheeks

  const p = o.curl || 0;
  const awake = !!o.awake;
  const drowsy = !!o.drowsy && awake && !(o.boop > 0);
  const boop = o.boop || 0;

  const hop = awake && boop > 0 ? -Math.abs(Math.sin(boop * 0.28)) * 3.4 : 0;
  const breathe = Math.sin(t * (p > 0.7 ? 0.035 : 0.07)) * 0.35;
  const throatPuff = awake && !drowsy && Math.sin(t * 0.065) > 0.45 ? (Math.sin(t * 0.065) - 0.45) * 2.2 : 0;

  const cx = 16;
  const cy = 19.2 + p * 1.4;
  const rx = 8.4 + p * 0.7;
  const ry = 5.4 - p * 0.6 + breathe;

  const parts = [];
  const details = [];
  const E = (x, y, a, b, c) => parts.push(['e', x, y, a, b, c]);
  const R = (x, y, w, h, c) => parts.push(['r', x, y, w, h, c]);
  const dE = (x, y, a, b, c) => details.push(['e', x, y, a, b, c]);
  const dR = (x, y, w, h, c) => details.push(['r', x, y, w, h, c]);

  // Back folded legs
  E(cx - 7.5, cy + 2.2, 3.2, 2.4, D);
  E(cx + 7.5, cy + 2.2, 3.2, 2.4, D);
  // Little webbed feet (tuck in when sleeping)
  if (p < 0.7) {
    R(cx - 10.5, cy + 3.8, 3.2, 1.3, G);
    R(cx + 7.3, cy + 3.8, 3.2, 1.3, G);
    R(cx - 4.4, cy + 4.0, 2.4, 1.4, G);
    R(cx + 2.0, cy + 4.0, 2.4, 1.4, G);
  }

  // Plump body + face dome
  E(cx, cy, rx, ry, G);
  E(cx, cy - 3.6 + p * 1.1, 6.8, 3.8, G);

  // Two cute perched frog eye-bumps on top of head
  const eyeY = cy - 6.6 + p * 1.4;
  E(cx - 3.6, eyeY, 2.4, 2.4, G);
  E(cx + 3.6, eyeY, 2.4, 2.4, G);

  // Shading details
  dE(cx, cy - 4.8 + p * 1.1, 4.8, 1.6, L); // sunlit crown
  dE(cx, cy + 1.2, 5.6 + throatPuff * 0.6, 3.3 + throatPuff * 0.5, B); // cream belly + puffing vocal sac
  // Moss spots on shoulders
  dE(cx - 5.5, cy - 1.2, 1.3, 1.0, D);
  dE(cx + 5.5, cy - 1.2, 1.3, 1.0, D);

  // Rosy cheeks
  dR(cx - 5.2, cy - 2.6 + p * 1.0, 1.8, 1.2, boop > 0 ? '#FF7D99' : P);
  dR(cx + 3.5, cy - 2.6 + p * 1.0, 1.8, 1.2, boop > 0 ? '#FF7D99' : P);

  // Gentle smile
  dR(cx - 2.5, cy - 2.2 + p * 1.0, 5.0, 0.9, K);
  if (boop > 0) {
    dR(cx - 3.2, cy - 2.8 + p * 1.0, 1, 1, K);
    dR(cx + 2.2, cy - 2.8 + p * 1.0, 1, 1, K);
  }

  // Expressive perched eyes
  const blink = t % 185 < 7;
  [-3.6, 3.6].forEach((dx) => {
    const ex = cx + dx;
    if (awake && boop > 0) {
      dR(ex - 1.1, eyeY - 0.2, 2.2, 0.9, K);
      dR(ex - 0.5, eyeY - 0.8, 1.0, 0.9, K);
    } else if (!awake || blink || p > 0.55) {
      dR(ex - 1.1, eyeY + 0.1, 2.2, 0.9, K);
    } else if (drowsy) {
      dR(ex - 1.2, eyeY - 0.4, 2.4, 1.2, L);
      dR(ex - 1.0, eyeY + 0.4, 2.0, 1.0, K);
    } else {
      dE(ex, eyeY, 1.5, 1.5, '#FFFDF7');
      dR(ex - 0.7, eyeY - 0.7, 1.5, 1.5, K);
      dR(ex - 0.7, eyeY - 0.7, 0.8, 0.8, '#FFFFFF');
    }
  });

  const out = (a) => {
    if (a[0] === 'e') pxEll(ctx, px, a[1], a[2], a[3] + 1, a[4] + 1, K);
    else {
      ctx.fillStyle = K;
      ctx.fillRect(Math.round(a[1] - 1) * px, Math.round(a[2] - 1) * px, Math.round(a[3] + 2) * px, Math.round(a[4] + 2) * px);
    }
  };
  const fill = (a) => {
    if (a[0] === 'e') pxEll(ctx, px, a[1], a[2], a[3], a[4], a[5]);
    else pxRect(ctx, px, a[1], a[2], a[3], a[4], a[5]);
  };

  ctx.save();
  ctx.translate(0, hop * px);
  parts.forEach(out);
  parts.forEach(fill);
  details.forEach(fill);
  drawOutfitAt(ctx, px, cx, cy - 4.2 + p * 1.1, 4.2, o.outfit, t);
  ctx.restore();
  if (p > 0.85) drawZzz(ctx, px, t, cx + 4, eyeY);
}

export function drawSnake(ctx, px, t, o = {}) {
  const p = o.curl || 0;
  const awake = !!o.awake;
  const drowsy = !!o.drowsy && awake && !(o.boop > 0);
  const N = 28;
  const K = '#1C301E';
  const G = '#4EA854';
  const G2 = '#398A42';
  const L = '#82D97D';
  const B = '#DFEEB0';
  const hop = awake && o.boop > 0 ? -Math.abs(Math.sin(o.boop * 0.3)) * 1.6 : 0;
  const pts = [];

  for (let i = 0; i < N; i++) {
    const s = i / (N - 1);
    const lx = 2 + s * 22;
    const wave = Math.sin(i * 0.55 - t * (awake ? (drowsy ? 0.04 : 0.09) : 0.02)) * 2.2 * (1 - p);
    const lift = s > 0.78 ? -((s - 0.78) / 0.22) * 8 * (1 - p) : 0;
    const ly = 21.5 + wave + lift;
    const th = (1 - s) * 5.4 + 0.4;
    const rr = 1.4 + (1 - s) * 9.2;
    const sx = 16 + Math.cos(th) * rr * 1.15;
    const sy = 21.4 + Math.sin(th) * rr * 0.42 - s * s * 1.8;
    pts.push([lx + (sx - lx) * p, ly + (sy - ly) * p]);
  }

  ctx.save();
  ctx.translate(0, hop * px);
  const rad = (i) => 1.0 + 1.9 * Math.sin((Math.min(1, (i / (N - 1)) * 1.25) * Math.PI) / 2);
  pts.forEach((q, i) => pxEll(ctx, px, q[0], q[1], rad(i) + 1, rad(i) + 1, K));
  pts.forEach((q, i) => pxEll(ctx, px, q[0], q[1], rad(i), rad(i), i % 4 < 2 ? G : G2));
  pts.forEach((q, i) => {
    if (i % 4 === 1) pxEll(ctx, px, q[0], q[1] - rad(i) * 0.38, 0.9, 0.7, '#2A6B33');
    if (i % 4 === 3) pxEll(ctx, px, q[0], q[1] - rad(i) * 0.3, 0.8, 0.6, L);
    if (i % 2 === 0 && i > 2) pxEll(ctx, px, q[0], q[1] + rad(i) * 0.45, rad(i) * 0.7, 0.6, B);
  });

  const h = pts[N - 1];
  const hr = 3.7;
  pxEll(ctx, px, h[0] + 0.6, h[1], hr + 1.3, hr * 0.8 + 1.1, K);
  pxEll(ctx, px, h[0] + 0.6, h[1], hr + 0.3, hr * 0.8 + 0.1, G);
  pxEll(ctx, px, h[0] + 0.6, h[1] - 1.1, hr * 0.55, 0.9, L);
  pxEll(ctx, px, h[0] + 1, h[1] + 1, hr * 0.8, 1.2, B);

  if (o.boop > 0) {
    pxRect(ctx, px, h[0] - 0.5, h[1] + 0.2, 1.4, 1, '#F48CA2');
  }

  const blink = t % 205 < 8;
  if (awake && o.boop > 0) {
    pxRect(ctx, px, h[0] + 0.8, h[1] - 0.8, 2.2, 1, K);
    pxRect(ctx, px, h[0] + 1.4, h[1] - 1.3, 1, 1, K);
  } else if (!awake || blink || p > 0.55) {
    pxRect(ctx, px, h[0] + 1, h[1] - 0.8, 2, 1, K);
  } else if (drowsy) {
    pxRect(ctx, px, h[0] + 1, h[1] - 1.2, 2, 1, L);
    pxRect(ctx, px, h[0] + 1, h[1] - 0.5, 2, 1, K);
  } else {
    pxRect(ctx, px, h[0] + 1, h[1] - 1.4, 2, 2, '#F7D269');
    pxRect(ctx, px, h[0] + 1.6, h[1] - 1.4, 1, 2, K);
  }
  if (awake && !drowsy && t % 120 < 16) {
    pxRect(ctx, px, h[0] + hr + 1.2, h[1] + 0.3, 3, 1, '#E0475B');
    pxRect(ctx, px, h[0] + hr + 3.8, h[1] - 0.6, 1, 1, '#E0475B');
    pxRect(ctx, px, h[0] + hr + 3.8, h[1] + 1.2, 1, 1, '#E0475B');
  }
  drawOutfitAt(ctx, px, h[0] + 0.6, h[1], hr - 0.4, o.outfit, t);
  ctx.restore();
  if (p > 0.85) drawZzz(ctx, px, t, h[0], h[1]);
}

export function drawPetThumbnail(canvas, animal = 'cat') {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  if (animal === 'cat') {
    drawCat(ctx, 2, 8, 9, 40, { outfit: 'none', whiskers: true, sleepy: false });
  } else if (animal === 'frog') {
    drawFrog(ctx, 2, 40, { curl: 0, awake: true, boop: 0, outfit: 'none' });
  } else if (animal === 'snake') {
    drawSnake(ctx, 2, 40, { curl: 0, awake: true, boop: 0, outfit: 'none' });
  } else {
    drawQuad(ctx, 2, 40, { species: animal, curl: 0, walk: false, awake: true, boop: 0, outfit: 'none' });
  }
}

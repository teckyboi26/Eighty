// High-craft 16x16 shaded pixel art icon engine for Eighty
// Uses soft tinted outlines and 3-tone shading instead of harsh black borders

export const PX_PAL = {
  '.': null,
  // Tinted outlines
  'k': '#1E2C25', // deep pine ink
  'u': '#3E271A', // warm umber outline
  'b': '#1E2B42', // twilight indigo outline
  'r': '#5E2028', // berry outline
  // Greens (botanical)
  'G': '#16563E', // deep pine shadow
  'M': '#258761', // botanical mid green
  'L': '#5CC492', // fresh sage highlight
  'B': '#C7F2DA', // crisp sunlit mint
  // Warm amber / gold / persimmon
  'D': '#A64B17', // deep persimmon
  'O': '#E06D2B', // warm persimmon
  'A': '#EE9D36', // honey amber
  'Y': '#F7D269', // warm butter gold
  'T': '#FFF3C4', // cream highlight
  // Neutrals & paper
  'W': '#FFFDF8', // warm porcelain white
  'Z': '#E1E6E0', // pale sage-silver
  'H': '#9BA8A1', // muted stone
  'S': '#64756C', // slate moss
  // Accents (coral, rose, sky, indigo, espresso)
  'R': '#D94B53', // coral red
  'P': '#F28B9A', // rose petal
  'F': '#FFD0D8', // blush highlight
  'C': '#8A5636', // warm roast coffee
  'E': '#54331E', // dark espresso
  'Q': '#C99B72', // latte crema
  'U': '#5DA3E8', // clear sky
  'N': '#2C5AA0', // deep ocean blue
  'X': '#B9DEFF', // ice highlight
  'V': '#7D54C7', // cosmos violet
  'I': '#C7A9F9', // nebula lilac
};

export const PIXEL_SPRITES = {
  leaf: [
    '................',
    '.........GGGG...',
    '.......GGMMLLG..',
    '......GMMLBBBLG.',
    '.....GMLBBMLBLG.',
    '....GMLBMGMLBMG.',
    '...GMLBMGMLBMG..',
    '...GMLBGMLBMG...',
    '...GMBGMLBMG....',
    '...GMLGMBMG.....',
    '....GMMMMG......',
    '...GG.GGG.......',
    '..GG............',
    '.GG.............',
    '................',
    '................',
  ],
  flame: [
    '.......r........',
    '......rDr.......',
    '......rODr......',
    '.....rOODr......',
    '....rOOAOr......',
    '....rOAYOOr.....',
    '...rOOAYYOr.....',
    '...rOAYTYOOr....',
    '...rOAYTYOOr....',
    '...rOAAYYOOr....',
    '....rOAYAOOr....',
    '....rOOAAOOr....',
    '.....rOOOOr.....',
    '......rrrr......',
    '................',
    '................',
  ],
  gift: [
    '....rr....rr....',
    '...rAYr..rYAr...',
    '...rAYYrrYYAr...',
    '....rrYYYYrr....',
    '..rrrrrrrrrrrr..',
    '..rPRRYTYRRPPr..',
    '..rRRRYAYRRRRr..',
    '..rrrrrrrrrrrr..',
    '...rRRYAYRRRr...',
    '...rRRYTYRRRr...',
    '...rYYYYYYYYr...',
    '...rRRYAYRRRr...',
    '...rRRYAYRRRr...',
    '...rrrrrrrrrr...',
    '................',
    '................',
  ],
  gear: [
    '......kkkk......',
    '.....kZZZHk.....',
    '...kkkZZZHkkk...',
    '..kZZZkkkkHHHk..',
    '..kZZkWWWWkHHk..',
    '.kZZkWkkkkWkHHk.',
    '.kZZkWk..kWkHHk.',
    '.kZZkWk..kWkHHk.',
    '.kZZkWkkkkWkHHk.',
    '..kZZkZZZZkHHk..',
    '..kHHHkkkkSSSk..',
    '...kkkSSSSkkk...',
    '.....kSSSSk.....',
    '......kkkk......',
    '................',
    '................',
  ],
  paw: [
    '................',
    '...rr..rr..rr...',
    '..rFPrFPr.rFPr..',
    '..rPPrPPr.rPPr..',
    '...rr..rr..rr...',
    '.rr..........rr.',
    'rFPr..rrrr..rFPr',
    'rPPr.rFFPPr.rPPr',
    '.rrrFFPPPPPPrrr.',
    '..rFFPPPPPPPPr..',
    '..rFPPPPPPPPPr..',
    '..rPPPPPPPPPPr..',
    '...rPPPPPPPPr...',
    '....rrrrrrrr....',
    '................',
    '................',
  ],
  sprout: [
    '................',
    '................',
    '..GGGG....GGGG..',
    '.GMLLMG..GMLBMG.',
    '.GLBBLMGGLBBMLG.',
    '..GMMMMGGMMMMG..',
    '...GGGGGGGGGG...',
    '.......GG.......',
    '.......GG.......',
    '.......GG.......',
    '.....GGGGGG.....',
    '...uuCCCCCCuu...',
    '..uCCCEEEECCCu..',
    '...uuuuuuuuuu...',
    '................',
    '................',
  ],
  flower: [
    '......rrrr......',
    '.....rFFFFr.....',
    '...rrrFFPPrrr...',
    '..rFFPrrrrPFFr..',
    '.rFFPrTYYTrPFFr.',
    '.rPPPrYAAYrPPPr.',
    '..rrrrYAAYrrrr..',
    '.rPPPrYAAYrPPPr.',
    '.rFFPrTYYTrPFFr.',
    '..rFFPrrrrPFFr..',
    '...rrrPPFFrrr...',
    '.....rPPPPr.....',
    '......rrrr......',
    '................',
    '................',
    '................',
  ],
  hat: [
    '................',
    '................',
    '.....uuuuuu.....',
    '....uTTYYYYu....',
    '...uTYYYYYAAu...',
    '...uYYYYYYAAu...',
    '...uRRRRRRRRu...',
    '.uuuYYYYYYYYuuu.',
    'uTTYYYYYYYYYYAAu',
    'uYYYYYYYYYYYYAAu',
    '.uuuuuuuuuuuuuu.',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  cat: [
    '................',
    '..uu........uu..',
    '..uOu......uOu..',
    '..uOPuuuuuuPOu..',
    '.uOOOOODDOOOOOu.',
    '.uOOOkOAAOkOOOu.',
    '.uOOPOOOOOOPOOu.',
    '.uOOOOWWWWOOOOu.',
    '..uOOOWuWWOOOu..',
    '...uRRRRRRRRu...',
    '..uOOOWYYWOOOu..',
    '..uOOOWWWWOOOu..',
    '...uuuuuuuuuu...',
    '................',
    '................',
    '................',
  ],
  tree: [
    '.....GGGGGG.....',
    '...GGMMLLMMGG...',
    '..GMLLBBBLLMMG..',
    '.GMLBBLLLLMLMMG.',
    '.GMLLLLLLMMMMMG.',
    'GGMLLLLMMMMMMGG.',
    '.GGMMMMMMMMMGG..',
    '..GGGGGGGGGGG...',
    '......uCCu......',
    '......uCEu......',
    '......uCEu......',
    '.....uCCEEu.....',
    '....uuuuuuuu....',
    '................',
    '................',
    '................',
  ],
  bell: [
    '.......uu.......',
    '......uYYu......',
    '.....uTYYYu.....',
    '....uTYYYYAu....',
    '....uYYYYYAu....',
    '...uTYYYYYAAu...',
    '...uYYYYYYAAu...',
    '...uYYYYYYAAu...',
    '..uTYYYYYYYAAu..',
    '..uuuuuuuuuuuu..',
    '......uAAu......',
    '......uuuu......',
    '................',
    '................',
    '................',
    '................',
  ],
  plug: [
    '....kk....kk....',
    '....kZk..kZk....',
    '....kZk..kZk....',
    '..kkkkkkkkkkkk..',
    '..kZZZWWWWZZHk..',
    '..kZZZZZZZZHHk..',
    '...kZZZZZZHHk...',
    '....kZZZZHHk....',
    '.....kkkkkk.....',
    '......kSSk......',
    '......kSSk......',
    '......kSSk......',
    '.......kk.......',
    '................',
    '................',
    '................',
  ],
  zzz: [
    '................',
    '.bbbbbbb........',
    '.bNNNNNb........',
    '....bNNb........',
    '...bNNb..bbbbb..',
    '..bNNb...bUUUb..',
    '.bNNNNNb...bUb..',
    '.bbbbbbb..bUb...',
    '.........bUUUb..',
    '...bbbb..bbbbb..',
    '...bXXb.........',
    '....bXb.........',
    '...bXXb.........',
    '...bbbb.........',
    '................',
    '................',
  ],
  phone: [
    '....kkkkkkkk....',
    '...kZZZZZZZZk...',
    '...kZXXUUUUHk...',
    '...kZXUUUUUHk...',
    '...kZUUUUUUHk...',
    '...kZUUUUUUHk...',
    '...kZUUUUUUHk...',
    '...kZUUUUUUHk...',
    '...kZUUUUNNHk...',
    '...kZUUUNNNHk...',
    '...kZZZZZZZZk...',
    '...kZZZWWZZZk...',
    '....kkkkkkkk....',
    '................',
    '................',
    '................',
  ],
  tablet: [
    '..kkkkkkkkkkkk..',
    '.kZZZZZZZZZZZZk.',
    '.kZXXUUUUUUUHHk.',
    '.kZXUUUUUUUUHHk.',
    '.kZUUUUUUUUUHHk.',
    '.kZUUUUUUUUUHHk.',
    '.kZUUUUUUUUUHHk.',
    '.kZUUUUUUUNNHHk.',
    '.kZUUUUUUNNNHHk.',
    '.kZZZZZZZZZZZZk.',
    '.kZZZZZWWZZZZZk.',
    '..kkkkkkkkkkkk..',
    '................',
    '................',
    '................',
    '................',
  ],
  laptop: [
    '................',
    '..kkkkkkkkkkkk..',
    '.kZZZZZZZZZZZZk.',
    '.kZXXUUUUUUUHHk.',
    '.kZXUUUUUUUUHHk.',
    '.kZUUUUUUUUUHHk.',
    '.kZUUUUUUUNNHHk.',
    '.kZZZZZZZZZZZZk.',
    '.kkkkkkkkkkkkkk.',
    'kZZZZZZZZZZZZZZk',
    'kZHHHHHHHHHHHHZk',
    '.kkkkkkkkkkkkkk.',
    '................',
    '................',
    '................',
    '................',
  ],
  download: [
    '......kkkk......',
    '......kLMk......',
    '......kLMk......',
    '......kLMk......',
    '....kkkLMkkk....',
    '...kLLMMMMMMk...',
    '....kLMMMMMk....',
    '.....kMMMMk.....',
    '......kMMk......',
    '..kk........kk..',
    '..kLMMMMMMMMGk..',
    '..kkkkkkkkkkkk..',
    '................',
    '................',
    '................',
    '................',
  ],
  copy: [
    '..kkkkkkkk......',
    '..kWWWWWWk......',
    '..kWZZZZWkkkkk..',
    '..kWZk..kWWWWWk.',
    '..kWZZZZWZZZZWk.',
    '..kWWWWkWZk..Wk.',
    '..kkkkkkWZZZZWk.',
    '.......kWWWWWWk.',
    '.......kWZZZZWk.',
    '.......kWWWWWWk.',
    '.......kkkkkkkk.',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  galaxy: [
    '.......TY.......',
    '....II....VV....',
    '...I..VVVV..I...',
    '..V..VWWWWV..V..',
    '....VWYYYYWV....',
    '..I.VWYTTYWV.I..',
    '.Y..VWTTTTWV..Y.',
    '..I.VWYYYYWV.I..',
    '....VWWWWWWV....',
    '..V..VVVVVV..V..',
    '...I........I...',
    '....VV....II....',
    '.......YT.......',
    '................',
    '................',
    '................',
  ],
  rain: [
    '.....bbbbbb.....',
    '...bbWWWWZZbb...',
    '..bWWWWZZZZZZb..',
    '.bWWWZZZZZZHHHb.',
    '.bZZZZZZZZHHHHb.',
    '..bbbbbbbbbbbb..',
    '................',
    '...UU..XX..UU...',
    '..UU..XX..UU....',
    '................',
    '....XX..UU..XX..',
    '...XX..UU..XX...',
    '................',
    '................',
    '................',
    '................',
  ],
  moon: [
    '......bbbb......',
    '....bbTTTTbb....',
    '...bTTYYYYb.....',
    '..bTYYYYYb...T..',
    '..bYYYYYb...TYT.',
    '..bYYYYYb....T..',
    '..bYYYYYb.......',
    '..bYYYYYAb......',
    '...bYYYYAAbb....',
    '....bbYYAAAAbb..',
    '......bbbbbbb...',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  dusk: [
    '................',
    '.......TT.......',
    '....OO.TT.OO....',
    '.....OYYYYO.....',
    '...OYYTTTTYYO...',
    '..OYYTTTTTTYYO..',
    '..OYYYYYYYYYYO..',
    '.DDDDDDDDDDDDDD.',
    'bbbbbbbbbbbbbbbb',
    'bVVVVVVVVVVVVVVb',
    'bbVVVVVVVVVVVVbb',
    '..bbbbbbbbbbbb..',
    '................',
    '................',
    '................',
    '................',
  ],
  video: [
    '................',
    '.bbbbbbbbbbbbbb.',
    '.bWWbbWWbbWWbb.',
    '.bbbbbbbbbbbbbb.',
    '.bNNNNNNNNNNNNb.',
    '.bNNNNWWWNNNNNb.',
    '.bNNNNWWWWNNNNb.',
    '.bNNNNWWWWWNNNb.',
    '.bNNNNWWWWNNNNb.',
    '.bNNNNWWWNNNNNb.',
    '.bNNNNNNNNNNNNb.',
    '.bbbbbbbbbbbbbb.',
    '................',
    '................',
    '................',
    '................',
  ],
  plus: [
    '......kkkk......',
    '......kLMk......',
    '......kLMk......',
    '......kLMk......',
    '..kkkkkLMkkkkk..',
    '..kLLLMMMMMMGk..',
    '..kLLMMMMMMGGk..',
    '..kkkkkMGkkkkk..',
    '......kMGk......',
    '......kMGk......',
    '......kMGk......',
    '......kkkk......',
    '................',
    '................',
    '................',
    '................',
  ],
  wrench: [
    '........kkkk....',
    '.......kZZZZk...',
    '......kZZkkZZk..',
    '......kZZk.kHk..',
    '......kZZk..kk..',
    '.....kZZZHk.....',
    '....kZZZHk......',
    '...kZZZHk.......',
    '..kZZZHk........',
    '.kZZZHkkkk......',
    '.kZZkZZZHk......',
    '..kkkkkkk.......',
    '................',
    '................',
    '................',
    '................',
  ],
  coin: [
    '.....uuuuuu.....',
    '...uuTTYYYYuu...',
    '..uTTYYYYYYAAu..',
    '.uTYYYuuuuYYAAu.',
    '.uTYYuYYYYuYAAu.',
    '.uYYYuYTTYuYAAu.',
    '.uYYYuYAAYuYAAu.',
    '.uYYYuYAAYuYAAu.',
    '.uYYYuYYYYuYAAu.',
    '.uYYYYuuuuYYAAu.',
    '..uYYYYYYAAAAu..',
    '...uuYYYYAAuu...',
    '.....uuuuuu.....',
    '................',
    '................',
    '................',
  ],
  kopi: [
    '.....Z....Z.....',
    '....Z....Z......',
    '.....Z....Z.....',
    '..uuuuuuuuuuu...',
    '.uWWWWWWWWWWWuu.',
    '.uWQQQQQQQQQW.u.',
    '.uWCCCCCCCCQW.u.',
    '.uWCCEEEECCQWuu.',
    '..uWCCCCCCQW....',
    '..uWCCCCCCQW....',
    '...uWWWWWWu.....',
    '.uuuuuuuuuuuu...',
    '..uuuuuuuuuu....',
    '................',
    '................',
    '................',
  ],
  coffee: [
    '.....Z....Z.....',
    '....Z....Z..Z...',
    '.....Z....Z.....',
    '..uuuuuuuuuuu...',
    '.uWWWWWWWWWWWuu.',
    '.uWQQQQQQQQQW.u.',
    '.uWCCRRCCRRQW.u.',
    '.uWCCRRRRCCQWuu.',
    '..uWCCRRCCQW....',
    '..uWCCCCCCQW....',
    '...uWWWWWWu.....',
    '.uuuuuuuuuuuu...',
    '..uuuuuuuuuu....',
    '................',
    '................',
    '................',
  ],
  heart: [
    '................',
    '...rrr....rrr...',
    '..rFFPr..rFFPr..',
    '.rFFPPPrPPPPPPr.',
    '.rFPPPPPPPPPPPr.',
    '.rPPPRRRRRRRRPr.',
    '..rPRRRRRRRRPr..',
    '...rRRRRRRRRr...',
    '....rRRRRRRr....',
    '.....rRRRRr.....',
    '......rRRr......',
    '.......rr.......',
    '................',
    '................',
    '................',
    '................',
  ],
  speaker: [
    '................',
    '.......bb.......',
    '......bUUb......',
    '..bbbbUUUb..b...',
    '..bXXUUUUb...b..',
    '..bXUUUUUb.b.b..',
    '..bUUUUUNb.b.b..',
    '..bUUUUUNb.b.b..',
    '..bUUUUNNb...b..',
    '..bbbbNNNb..b...',
    '......bNNb......',
    '.......bb.......',
    '................',
    '................',
    '................',
    '................',
  ],
  home: [
    '.......rr.......',
    '......rOOr......',
    '.....rOAAOr.....',
    '....rOAAAAOr....',
    '...rOAAYYAAOr...',
    '..rOAAAAAAAAOr..',
    '.rrOOOOOOOOOOrr.',
    '..kWWWWWWWWWWk..',
    '..kWZZkkkkZZWk..',
    '..kWZkCCCCkZWk..',
    '..kWZkCCCEkZWk..',
    '..kWZkCCCEkZWk..',
    '..kZZkCCCEkZZk..',
    '..kkkkkkkkkkkk..',
    '................',
    '................',
  ],
  shield: [
    '......kkkk......',
    '....kkLMMGkk....',
    '..kkLLMMMMGGkk..',
    '..kLBBMMMMMMGk..',
    '..kLBBMMTTMMGk..',
    '..kLLMMTTTTMGk..',
    '..kLLMMTYYTMGk..',
    '...kLMMMMMMGk...',
    '...kLMMMMMGGk...',
    '....kMMMMGGk....',
    '.....kMMGGk.....',
    '......kGGk......',
    '.......kk.......',
    '................',
    '................',
    '................',
  ],
  trophy: [
    '................',
    '...uuuuuuuuuu...',
    '.uuTTYYYYYYAAuu.',
    'uY.uTYYYYYYAu.Au',
    'uY.uTYYYYYYAu.Au',
    '.uu.uYYYYYAu.uu.',
    '....uYYYYYAu....',
    '.....uYYYAu.....',
    '......uYAu......',
    '......uYAu......',
    '....uuYAAAuu....',
    '...uCCCCCCCCu...',
    '...uuuuuuuuuu...',
    '................',
    '................',
    '................',
  ],
  compass: [
    '....bbbbbbbb....',
    '..bbWWZZZZHHbb..',
    '.bWWZZYYYYZZHHb.',
    '.bWZZYRRYYZZZHb.',
    'bWZZYRRRRYYZZZHb',
    'bWZZYRRWWYYZZZHb',
    'bWZZYYWUUYYZZZHb',
    'bWZZYYUUUUYZZZHb',
    'bWZZZYYUUYYZZZHb',
    '.bWZZZYYYYZZZHb.',
    '.bHHZZZZZZZZHHb.',
    '..bbHHHHHHHHbb..',
    '....bbbbbbbb....',
    '................',
    '................',
    '................',
  ],
  star: [
    '.......uu.......',
    '......uTTu......',
    '......uYYu......',
    '.....uTYYAu.....',
    '.uuuuTYYYYAuuuu.',
    '..uTTYYYYYYAAu..',
    '...uYYYYYYYYu...',
    '....uYYYYAAu....',
    '...uYYYYYAAAu...',
    '...uYYYuuAAAu...',
    '..uYYuu..uuAAu..',
    '..uuu......uuu..',
    '................',
    '................',
    '................',
    '................',
  ],
  film: [
    '................',
    '..bbbbbbbbbbbb..',
    '..bWWbWWbWWbWWb.',
    '..bbbbbbbbbbbb..',
    '..bUUUUUUUUUUNb.',
    '..bUUUWWWUUUUNb.',
    '..bUUUWWWWUUUNb.',
    '..bUUUWWWUUUUNb.',
    '..bUUUUUUUUNNNb.',
    '..bbbbbbbbbbbb..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
};

export function drawPixelIcon(canvas, name) {
  if (!canvas) return;
  const grid = PIXEL_SPRITES[name] || PIXEL_SPRITES.leaf;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const rows = grid.length;
  const cols = grid[0].length;
  const targetW = canvas.width && canvas.width >= 16 ? canvas.width : 32;
  const targetH = canvas.height && canvas.height >= 16 ? canvas.height : 32;
  if (canvas.width !== targetW) canvas.width = targetW;
  if (canvas.height !== targetH) canvas.height = targetH;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, targetW, targetH);
  const scaleX = targetW / cols;
  const scaleY = targetH / rows;
  for (let r = 0; r < rows; r++) {
    const row = grid[r];
    for (let c = 0; c < cols; c++) {
      const col = PX_PAL[row[c]];
      if (col) {
        ctx.fillStyle = col;
        ctx.fillRect(Math.floor(c * scaleX), Math.floor(r * scaleY), Math.ceil(scaleX), Math.ceil(scaleY));
      }
    }
  }
}

export function renderAllPixelIcons(root = document) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll('canvas[data-px]').forEach((c) => {
    drawPixelIcon(c, c.dataset.px);
  });
}

// Bespoke 16x16 Eighty Brand Emblem (cozy pine battery badge with glowing 80% leaf-cat charm)
const EIGHTY_LOGO_GRID = [
  '.....GGGGGG.....',
  '...GGMMLLMMGG...',
  '..GMLBBBBBMLMG..',
  '.GMLBuuBBuuBMLG.',
  '.GMBuOuuuuOuBMG.',
  '.GMBuOOOOOOuBMG.',
  '.GMuOOkOOOkOuMG.',
  '.GMuOPOWWOPOuMG.',
  '.GMuOOOWWOOOuMG.',
  '.GMBuuWWWWuuBMG.',
  '.GMLBBuuuuBBMLG.',
  '..GMLLYYYYLLMG..',
  '..GGMOOOOOOMGG..',
  '...GGGMMMMGGG...',
  '.....GGGGGG.....',
  '................',
];

export function drawEightyLogo(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width || 48;
  const h = canvas.height || 48;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);
  const sx = w / 16;
  const sy = h / 16;
  for (let r = 0; r < 16; r++) {
    const row = EIGHTY_LOGO_GRID[r];
    for (let c = 0; c < 16; c++) {
      const col = PX_PAL[row[c]];
      if (col) {
        ctx.fillStyle = col;
        ctx.fillRect(Math.floor(c * sx), Math.floor(r * sy), Math.ceil(sx), Math.ceil(sy));
      }
    }
  }
}

export function drawTopBatteryPixelIcon(lvl, ch) {
  const c = document.getElementById('topBattCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, 18, 18);
  ctx.fillStyle = '#1E2C25';
  ctx.fillRect(1, 4, 13, 1);
  ctx.fillRect(1, 13, 13, 1);
  ctx.fillRect(1, 4, 1, 10);
  ctx.fillRect(13, 4, 1, 10);
  ctx.fillRect(14, 7, 2, 4);
  ctx.fillStyle = '#FFFDF8';
  ctx.fillRect(2, 5, 11, 8);
  const fillCol = ch && lvl >= 80 ? '#E06D2B' : lvl < 20 ? '#C84B43' : '#1D6F52';
  const hiCol = ch && lvl >= 80 ? '#F7D269' : lvl < 20 ? '#F28B9A' : '#5CC492';
  const fillW = Math.max(1, Math.min(9, Math.round((lvl / 100) * 9)));
  ctx.fillStyle = fillCol;
  ctx.fillRect(3, 6, fillW, 6);
  ctx.fillStyle = hiCol;
  ctx.fillRect(3, 6, fillW, 2);
}

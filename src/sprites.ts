// Procedural pixel art: palette, sprite maps, and tiny drawing helpers.
// Sprites are string maps; each char indexes into a color table.

import type { ItemId } from './state';

export const PAL = {
  ink: '#0b0b13',
  deep: '#141626',
  navy: '#20263e',
  slate: '#39415e',
  fog: '#5b688a',
  mist: '#8b9bb4',
  pale: '#c6d0e0',
  white: '#eef2f6',
  wood: '#41301f',
  wood2: '#54402a',
  woodL: '#6e5638',
  brass: '#c9a34e',
  brassD: '#8f7132',
  flame: '#f2c14e',
  fire: '#d96c2f',
  ember: '#a33b22',
  rust: '#7c4a3a',
  skin: '#d9a066',
  skinD: '#a8713f',
  sweater: '#2e4a4f',
  sweaterD: '#22373b',
  coat: '#454c5c',
  coatD: '#313745',
  hat: '#23272f',
  red: '#8c2f39',
  sea: '#16283c',
  seaL: '#2b4a63',
  glass: '#20344e',
  rain: '#7f92ad',
  moon: '#dfe6ee',
  grey: '#666f85',
};

export type ColorMap = Record<string, string>;

export function drawMap(
  ctx: CanvasRenderingContext2D,
  map: string[],
  colors: ColorMap,
  x: number,
  y: number,
  flip = false,
): void {
  for (let r = 0; r < map.length; r++) {
    const row = map[r];
    for (let c = 0; c < row.length; c++) {
      const ch = flip ? row[row.length - 1 - c] : row[c];
      const col = colors[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x + c, y + r, 1, 1);
    }
  }
}

// ---------------------------------------------------------------- characters

// Edwin (the player). 12 wide, 22 tall.
const YOU_COLORS: ColorMap = {
  k: '#2a2018', // hair
  f: PAL.skin,
  d: PAL.skinD,
  s: PAL.sweater,
  t: PAL.sweaterD,
  p: '#2a2d3a', // trousers
  b: '#1a1410', // boots
};

export const YOU_IDLE = [
  '...kkkkk....',
  '..kkkkkkk...',
  '..kfffffk...',
  '..kffffff...',
  '..kdfdfd....',
  '...ffff.....',
  '...dddd.....',
  '..ssssss....',
  '.sstsstss...',
  '.sstsstss...',
  'ss.tsst.ss..',
  'ss.tsst.ss..',
  'ff.ssss.ff..',
  '...ssss.....',
  '...pppp.....',
  '...pppp.....',
  '...p..p.....',
  '...p..p.....',
  '...p..p.....',
  '...p..p.....',
  '..bb..bb....',
  '..bb..bb....',
];

export const YOU_WALK1 = [
  '...kkkkk....',
  '..kkkkkkk...',
  '..kfffffk...',
  '..kffffff...',
  '..kdfdfd....',
  '...ffff.....',
  '...dddd.....',
  '..ssssss....',
  '.sstsstss...',
  '.sstsstss...',
  'ss.tsst.ss..',
  '.s.tsst.s...',
  '.f.ssss.f...',
  '...ssss.....',
  '...pppp.....',
  '...pppp.....',
  '..pp..pp....',
  '..p....p....',
  '.pp....pp...',
  '.p......p...',
  'bb......bb..',
  'bb......bb..',
];

export const YOU_WALK2 = [
  '...kkkkk....',
  '..kkkkkkk...',
  '..kfffffk...',
  '..kffffff...',
  '..kdfdfd....',
  '...ffff.....',
  '...dddd.....',
  '..ssssss....',
  '.sstsstss...',
  '.sstsstss...',
  '.sstsstss...',
  '.s.tsst.s...',
  '.f.ssss.f...',
  '...ssss.....',
  '...pppp.....',
  '...pppp.....',
  '...pppp.....',
  '...p..p.....',
  '...pp.p.....',
  '....p.pp....',
  '...bb..bb...',
  '...bb..bb...',
];

export function drawYou(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  frame: number,
  walking: boolean,
  flip: boolean,
): void {
  const map = walking ? (frame % 2 === 0 ? YOU_WALK1 : YOU_WALK2) : YOU_IDLE;
  drawMap(ctx, map, YOU_COLORS, Math.round(x - 6), Math.round(y - 22), flip);
}

// Fenn (the stranger). Long coat, hat. 12 wide, 22 tall.
const FENN_COLORS: ColorMap = {
  h: PAL.hat,
  f: '#c9a37e', // older, paler skin
  w: '#b8bcc4', // white stubble / hair
  c: PAL.coat,
  d: PAL.coatD,
  b: '#14100c',
  g: PAL.grey,
};

export const FENN_IDLE = [
  '..hhhhhhh...',
  '.hhhhhhhhh..',
  '...hhhh.....',
  '...ffff.....',
  '...ffff.....',
  '...wfwf.....',
  '...wwww.....',
  '..cccccc....',
  '.ccdccdcc...',
  '.ccdccdcc...',
  'cc.dccd.cc..',
  'cc.dccd.cc..',
  'ff.cccc.ff..',
  '...cccc.....',
  '...cccc.....',
  '...cccc.....',
  '...cccc.....',
  '...cccc.....',
  '...dccd.....',
  '...d..d.....',
  '..bb..bb....',
  '..bb..bb....',
];

export const FENN_WALK1 = [
  '..hhhhhhh...',
  '.hhhhhhhhh..',
  '...hhhh.....',
  '...ffff.....',
  '...ffff.....',
  '...wfwf.....',
  '...wwww.....',
  '..cccccc....',
  '.ccdccdcc...',
  '.ccdccdcc...',
  'cc.dccd.cc..',
  '.c.dccd.c...',
  '.f.cccc.f...',
  '...cccc.....',
  '...cccc.....',
  '..cccccc....',
  '..cc..cc....',
  '..c....c....',
  '.dc....cd...',
  '.d......d...',
  'bb......bb..',
  'bb......bb..',
];

// Fenn seated at the table (upper body only; table hides the rest).
export const FENN_SIT = [
  '..hhhhhhh...',
  '.hhhhhhhhh..',
  '...hhhh.....',
  '...ffff.....',
  '...ffff.....',
  '...wfwf.....',
  '...wwww.....',
  '..cccccc....',
  '.ccdccdcc...',
  '.ccdccdcc...',
  '.ccdccdcc...',
  'fccdccdccf..',
];

// Fenn dozing: head slumped forward onto the table.
export const FENN_DOZE = [
  '............',
  '............',
  '............',
  '..cccccc....',
  '.ccdccdcc...',
  '.ccdccdcc...',
  '..hhhhhhh...',
  '.hhhhhhhhh..',
  '...hhhh.....',
  '...wwww.....',
  '.ccdccdcc...',
  'fccdccdccf..',
];

export function drawFenn(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  pose: 'idle' | 'walk' | 'sit' | 'doze',
  frame: number,
  flip: boolean,
): void {
  let map = FENN_IDLE;
  let oy = 22;
  if (pose === 'walk') map = frame % 2 === 0 ? FENN_WALK1 : FENN_IDLE;
  if (pose === 'sit') {
    map = FENN_SIT;
    oy = 12;
  }
  if (pose === 'doze') {
    map = FENN_DOZE;
    oy = 12;
  }
  drawMap(ctx, map, FENN_COLORS, Math.round(x - 6), Math.round(y - oy), flip);
}

// ---------------------------------------------------------------- portraits

const PORTRAIT_YOU = [
  '....kkkkkkkk....',
  '..kkkkkkkkkkkk..',
  '.kkkkkkkkkkkkkk.',
  '.kkkffffffffkkk.',
  '.kkffffffffffkk.',
  '.kkffffffffffkk.',
  '.kff.ff..ff.ffk.',
  '.kffiff..ffiffk.',
  '.kffffffffffffk.',
  '.kfffffddffffff.',
  '..ffffddddfffff.',
  '..fffddddddfff..',
  '..fkdddddddkff..',
  '..kkkddddddkkk..',
  '..kkkkddddkkkk..',
  '...kkkkkkkkkk...',
];

const PORTRAIT_FENN = [
  '.hhhhhhhhhhhhhh.',
  'hhhhhhhhhhhhhhhh',
  '..hhhhhhhhhhhh..',
  '..ffffffffffff..',
  '..ffffffffffff..',
  '..ff.ff..ff.ff..',
  '..ffiff..ffiff..',
  '..ffffffffffff..',
  '..fffff..fffff..',
  '..ffwwffffwwff..',
  '..fwwwwwwwwwwf..',
  '..wwwwwwwwwwww..',
  '..wwwwwwwwwwww..',
  '...wwwwwwwwww...',
  '....cccccccc....',
  '...cccccccccc...',
];

const PORTRAIT_COLORS: ColorMap = {
  k: '#2a2018',
  f: PAL.skin,
  d: PAL.skinD,
  i: PAL.ink,
  h: PAL.hat,
  w: '#b8bcc4',
  c: PAL.coat,
};

const PORTRAIT_FENN_COLORS: ColorMap = {
  ...PORTRAIT_COLORS,
  f: '#c9a37e',
};

export function drawPortrait(
  ctx: CanvasRenderingContext2D,
  who: 'you' | 'fenn',
  x: number,
  y: number,
): void {
  drawMap(
    ctx,
    who === 'you' ? PORTRAIT_YOU : PORTRAIT_FENN,
    who === 'you' ? PORTRAIT_COLORS : PORTRAIT_FENN_COLORS,
    x,
    y,
  );
}

// ---------------------------------------------------------------- item icons

const ICON_COLORS: ColorMap = {
  b: PAL.brass,
  d: PAL.brassD,
  g: '#7a4f2a', // bottle glass
  a: '#a8743d',
  i: '#4a4f5e', // iron
  k: PAL.ink,
  p: PAL.pale,
  w: PAL.white,
  f: PAL.flame,
  o: PAL.fire,
  s: PAL.mist,
  t: '#8d9199', // tin
  r: PAL.red,
};

const ICONS: Record<ItemId, string[]> = {
  lantern: [
    '....bbbb....',
    '...b....b...',
    '...b....b...',
    '..bbbbbbbb..',
    '..b.ssss.b..',
    '..b.ssss.b..',
    '..b.ssss.b..',
    '..b.ssss.b..',
    '..bbbbbbbb..',
    '....bbbb....',
    '............',
    '............',
  ],
  lanternLit: [
    '....bbbb....',
    '...b....b...',
    '...b....b...',
    '..bbbbbbbb..',
    '..b.ffff.b..',
    '..b.foof.b..',
    '..b.foof.b..',
    '..b.ffff.b..',
    '..bbbbbbbb..',
    '....bbbb....',
    '............',
    '............',
  ],
  whisky: [
    '.....kk.....',
    '.....kk.....',
    '.....gg.....',
    '....gggg....',
    '...gggggg...',
    '...gaagag...',
    '...gaagag...',
    '...gggggg...',
    '...gggggg...',
    '...gggggg...',
    '....gggg....',
    '............',
  ],
  drawerKey: [
    '............',
    '............',
    '...bbb......',
    '..b...b.....',
    '..b...b.....',
    '...bbb......',
    '....b.......',
    '....b.......',
    '....bb......',
    '....b.......',
    '....bb......',
    '............',
  ],
  photo: [
    '.wwwwwwwwww.',
    '.w........w.',
    '.w.ss..ss.w.',
    '.w.ss..ss.w.',
    '.w.pp..pp.w.',
    '.w.pp..pp.w.',
    '.w.pp..pp.w.',
    '.w........w.',
    '.wwwwwwwwww.',
    '............',
    '............',
    '............',
  ],
  cellarKey: [
    '............',
    '..iii.......',
    '.i...i......',
    '.i...i......',
    '.i...i......',
    '..iii.......',
    '...i........',
    '...i........',
    '...ii.......',
    '...i........',
    '...ii.......',
    '............',
  ],
  governor: [
    '.....bb.....',
    '..b..bb..b..',
    '..bbbbbbbb..',
    '...bddddb...',
    'bbbd.dd.dbbb',
    'bbbd.dd.dbbb',
    '...bddddb...',
    '..bbbbbbbb..',
    '..b..bb..b..',
    '.....bb.....',
    '............',
    '............',
  ],
  locket: [
    '.....tt.....',
    '....t..t....',
    '.....tt.....',
    '....tttt....',
    '...tttttt...',
    '...ttrrtt...',
    '...ttrrtt...',
    '...tttttt...',
    '....tttt....',
    '............',
    '............',
    '............',
  ],
};

export function drawIcon(
  ctx: CanvasRenderingContext2D,
  item: ItemId,
  x: number,
  y: number,
): void {
  drawMap(ctx, ICONS[item], ICON_COLORS, x, y);
}

// ---------------------------------------------------------------- text

export function text(
  ctx: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  color: string,
  size = 7,
  align: CanvasTextAlign = 'left',
): void {
  ctx.font = `${size}px "Courier New", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

export function wrapText(s: string, maxChars: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (cur.length + w.length + 1 > maxChars && cur.length > 0) {
      lines.push(cur);
      cur = w;
    } else {
      cur = cur.length ? cur + ' ' + w : w;
    }
  }
  if (cur.length) lines.push(cur);
  return lines;
}

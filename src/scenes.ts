// The five rooms of Greymoor: painters + hotspots.
// Internal resolution 384x216. Floor band for walking ~168..198.

import { fennIntro, itemOnFenn, talkFenn, talkFennDock } from './dialogue';
import { PAL, drawMap } from './sprites';
import type { Ctx, ItemId, SceneId } from './state';

export interface Hotspot {
  id: string;
  label: string | ((g: Ctx) => string);
  x: number;
  y: number;
  w: number;
  h: number;
  walk?: number; // x the player walks to before acting
  visible?: (g: Ctx) => boolean;
  act: (g: Ctx) => void;
  item?: (g: Ctx, item: ItemId) => boolean;
}

export interface Scene {
  id: SceneId;
  outdoor: boolean;
  floorMin: number;
  floorMax: number;
  draw(ctx: CanvasRenderingContext2D, g: Ctx, t: number): void;
  drawFront?(ctx: CanvasRenderingContext2D, g: Ctx, t: number): void;
  hotspots: Hotspot[];
}

// ------------------------------------------------------------ paint helpers

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string): void {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
}

function planks(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  rect(ctx, x, y, w, h, PAL.wood);
  for (let py = y; py < y + h; py += 8) {
    rect(ctx, x, py, w, 1, PAL.ink);
    for (let px = x + ((py / 8) % 2 === 0 ? 24 : 0); px < x + w; px += 48) {
      rect(ctx, px, py + 1, 1, 7, '#372817');
    }
  }
}

function stoneWall(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  rect(ctx, x, y, w, h, PAL.navy);
  for (let py = y; py < y + h; py += 12) {
    rect(ctx, x, py, w, 1, PAL.deep);
    for (let px = x + ((py / 12) % 2 === 0 ? 14 : 0); px < x + w; px += 28) {
      rect(ctx, px, py + 1, 1, 11, PAL.deep);
    }
  }
}

function beams(ctx: CanvasRenderingContext2D, w: number): void {
  rect(ctx, 0, 0, w, 18, PAL.deep);
  for (let x = 10; x < w; x += 60) rect(ctx, x, 0, 8, 18, PAL.wood);
  rect(ctx, 0, 18, w, 3, PAL.wood2);
}

function doorFrame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, open = false): void {
  rect(ctx, x - 3, y - 3, w + 6, h + 3, PAL.wood2);
  if (open) {
    rect(ctx, x, y, w, h, PAL.ink);
  } else {
    rect(ctx, x, y, w, h, PAL.wood);
    for (let px = x + 5; px < x + w; px += 8) rect(ctx, px, y, 1, h, '#372817');
    rect(ctx, x + w - 7, y + h / 2, 4, 2, PAL.brass);
  }
}

function stormWindow(ctx: CanvasRenderingContext2D, g: Ctx, t: number, x: number, y: number, w: number, h: number): void {
  rect(ctx, x - 3, y - 3, w + 6, h + 6, PAL.wood2);
  const flash = t % 9 < 0.18;
  rect(ctx, x, y, w, h, flash ? PAL.fog : PAL.glass);
  // rain streaks on the glass
  for (let i = 0; i < 8; i++) {
    const rx = x + ((i * 13 + Math.floor(t * 24) * 3) % w);
    rect(ctx, rx, y + ((i * 29) % h), 1, 5, PAL.rain);
  }
  // ship light near midnight, unless the lamp burns
  if (g.loopT > 480 && !g.L.lampLit) {
    const sx = x + w - 6 - (g.loopT - 480) * 0.15;
    rect(ctx, Math.round(sx), y + Math.round(h * 0.45), 2, 2, PAL.flame);
  }
  if (g.L.lampLit) {
    const a = (t * 1.2) % (Math.PI * 2);
    if (Math.cos(a) > 0.4) rect(ctx, x, y, w, h, 'rgba(242,193,78,0.18)');
  }
  // mullions
  rect(ctx, x + Math.floor(w / 2), y, 1, h, PAL.wood2);
  rect(ctx, x, y + Math.floor(h / 2), w, 1, PAL.wood2);
}

function candle(ctx: CanvasRenderingContext2D, t: number, x: number, y: number): void {
  rect(ctx, x, y - 6, 2, 6, PAL.pale);
  const f = Math.sin(t * 11 + x) > 0 ? 0 : 1;
  rect(ctx, x, y - 9 + f, 2, 3 - f, PAL.flame);
}

// ------------------------------------------------------------------ KITCHEN

const kitchen: Scene = {
  id: 'kitchen',
  outdoor: false,
  floorMin: 168,
  floorMax: 198,
  draw(ctx, g, t) {
    stoneWall(ctx, 0, 0, 384, 158);
    planks(ctx, 0, 158, 384, 58);
    beams(ctx, 384);

    // bedroom door (left)
    doorFrame(ctx, 10, 82, 34, 76, true);
    rect(ctx, 12, 96, 30, 2, PAL.slate);

    // lantern peg
    rect(ctx, 50, 96, 2, 6, PAL.wood2);
    if (!g.L.tookLantern) {
      rect(ctx, 47, 102, 8, 10, PAL.brassD);
      rect(ctx, 49, 104, 4, 6, PAL.slate);
      rect(ctx, 48, 100, 6, 2, PAL.brass);
    }

    // stove
    rect(ctx, 62, 104, 36, 54, '#1c1c22');
    rect(ctx, 66, 100, 6, 46, '#26262e'); // pipe
    rect(ctx, 66, 60, 6, 44, '#26262e');
    rect(ctx, 66, 126, 28, 14, PAL.ink);
    const flick = Math.sin(t * 9) > 0 ? 1 : 0;
    rect(ctx, 68, 128 + flick, 24, 10 - flick, PAL.fire);
    rect(ctx, 72, 130 + flick, 16, 6, PAL.flame);
    rect(ctx, 60, 156, 40, 4, PAL.slate);

    // counter with flour tin
    rect(ctx, 104, 120, 44, 38, PAL.wood2);
    rect(ctx, 104, 118, 44, 3, PAL.woodL);
    rect(ctx, 112, 106, 14, 12, PAL.mist); // flour tin
    rect(ctx, 112, 106, 14, 3, PAL.fog);
    rect(ctx, 132, 110, 10, 8, PAL.rust); // crock

    // window
    stormWindow(ctx, g, t, 154, 58, 42, 50);

    // wall clock, hands at real loop time
    rect(ctx, 204, 52, 18, 26, PAL.wood2);
    rect(ctx, 206, 54, 14, 14, PAL.pale);
    const cx = 213;
    const cy = 61;
    const minA = ((50 + g.loopT / 60) / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = PAL.ink;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(minA) * 6, cy + Math.sin(minA) * 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, cy - 4);
    ctx.stroke();
    rect(ctx, 212, 70, 2, 6, PAL.brass); // pendulum

    // shelf with whisky
    rect(ctx, 228, 84, 34, 3, PAL.woodL);
    if (!g.L.tookWhisky) {
      rect(ctx, 234, 72, 6, 12, '#7a4f2a');
      rect(ctx, 236, 68, 2, 4, PAL.ink);
    }
    rect(ctx, 248, 74, 8, 10, PAL.slate); // jar

    // stairs to the lamp room
    for (let i = 0; i < 7; i++) {
      rect(ctx, 268 + i * 6, 150 - i * 12, 44 - i * 4, 6, PAL.wood2);
      rect(ctx, 268 + i * 6, 156 - i * 12, 44 - i * 4, 8, PAL.deep);
    }
    rect(ctx, 296, 40, 30, 38, PAL.ink); // dark doorway up

    // front door (right)
    doorFrame(ctx, 332, 78, 36, 80, g.L.doorOpened && g.fennState === 'door');
    if (g.fennState === 'door' && !g.L.doorOpened && Math.floor(t * 2) % 3 !== 0) {
      // a shadow under the door while he knocks
      rect(ctx, 334, 152, 32, 4, PAL.ink);
    }

    // cellar hatch
    rect(ctx, 108, 176, 44, 18, PAL.wood2);
    rect(ctx, 110, 178, 40, 14, PAL.wood);
    rect(ctx, 126, 182, 8, 4, g.L.cellarUnlocked ? PAL.wood : '#4a4f5e');
    if (!g.L.cellarUnlocked) rect(ctx, 128, 186, 4, 4, '#4a4f5e');

    candle(ctx, t, 250, 118);
  },
  drawFront(ctx, g, t) {
    // the table is drawn over the characters so Fenn can sit behind it
    rect(ctx, 176, 148, 66, 6, PAL.woodL);
    rect(ctx, 178, 154, 6, 22, PAL.wood2);
    rect(ctx, 234, 154, 6, 22, PAL.wood2);
    rect(ctx, 186, 150, 10, 3, PAL.pale); // charts on the table
    if (g.L.whiskyAt !== null) {
      rect(ctx, 214, 142, 4, 7, '#7a4f2a'); // the bottle he drank
    }
    candle(ctx, t, 224, 148);
  },
  hotspots: [
    {
      id: 'bedroomDoor',
      label: 'bedroom',
      x: 6, y: 80, w: 42, h: 80, walk: 34,
      act: (g) => g.goto('bedroom', 336),
    },
    {
      id: 'lantern',
      label: 'storm lantern',
      x: 44, y: 94, w: 16, h: 20, walk: 52,
      visible: (g) => !g.L.tookLantern,
      act: (g) => {
        g.L.tookLantern = true;
        g.give('lantern');
        g.sfx('pickup');
        g.say([{ s: 'you', t: 'The storm lantern. Dry wick. It wants a flame — the stove will do.' }]);
      },
    },
    {
      id: 'stove',
      label: 'stove',
      x: 60, y: 100, w: 40, h: 60, walk: 84,
      act: (g) =>
        g.say([{ s: 'you', t: 'The stove holds its coals. The only warm thing on this rock.' }]),
      item: (g, item) => {
        if (item === 'lantern') {
          g.take('lantern');
          g.give('lanternLit');
          g.deselect();
          g.sfx('lamp');
          g.say([{ s: 'you', t: 'The wick takes. Warm light in a cold room.' }]);
          return true;
        }
        return false;
      },
    },
    {
      id: 'flour',
      label: 'flour tin',
      x: 106, y: 102, w: 24, h: 18, walk: 120,
      act: (g) => {
        if (g.has('drawerKey') || g.L.drawerOpen) {
          g.say([{ s: 'you', t: 'Flour. Just flour now.' }]);
          return;
        }
        g.give('drawerKey');
        g.sfx('pickup');
        g.say([
          { s: 'you', t: 'Something clinks in the flour. A small brass key, white as a bone.' },
          { s: 'you', t: 'Why would I hide a key from myself?' },
        ]);
      },
    },
    {
      id: 'window',
      label: 'window',
      x: 150, y: 54, w: 50, h: 58, walk: 176,
      act: (g) => {
        if (g.loopT > 480 && !g.L.lampLit) {
          g.say(
            [
              { s: 'you', t: 'There — a light on the water. A ship, running dark for the strait, dead on for the shoals.' },
              { s: 'you', t: 'Without my lamp she has nothing to steer by.' },
            ],
            () => g.learn('ship'),
          );
        } else if (g.L.lampLit) {
          g.say([{ s: 'you', t: 'The beam goes round. White and steady, the way it should be. The way it always was.' }]);
        } else {
          g.say(
            [
              { s: 'you', t: 'Rain hammering the glass. Ships will be running for the strait tonight, and my lamp is dark.' },
            ],
            () => g.learn('ship'),
          );
        }
      },
    },
    {
      id: 'clock',
      label: 'wall clock',
      x: 202, y: 50, w: 22, h: 30, walk: 213,
      act: (g) =>
        g.say([
          { s: 'you', t: 'Ten minutes to midnight, near enough.' },
          { s: 'you', t: g.loop >= 2 ? 'It is always ten minutes to midnight, lately.' : 'The night is getting away from me.' },
        ]),
    },
    {
      id: 'whisky',
      label: 'whisky bottle',
      x: 230, y: 66, w: 14, h: 20, walk: 237,
      visible: (g) => !g.L.tookWhisky,
      act: (g) => {
        g.L.tookWhisky = true;
        g.give('whisky');
        g.sfx('pickup');
        g.say([{ s: 'you', t: "Father's malt. I never touch it. It felt wrong to pour it out." }]);
      },
    },
    {
      id: 'stairs',
      label: 'stairs to the lamp room',
      x: 264, y: 40, w: 60, h: 118, walk: 290,
      act: (g) => g.goto('lamp', 52),
    },
    {
      id: 'frontDoor',
      label: (g) => (g.fennState === 'door' ? 'answer the door' : 'front door'),
      x: 328, y: 74, w: 44, h: 86, walk: 344,
      act: (g) => {
        if (g.fennState === 'door') {
          g.L.doorOpened = true;
          g.sfx('door');
          fennIntro(g);
        } else {
          g.sfx('door');
          g.goto('dock', 52);
        }
      },
    },
    {
      id: 'hatch',
      label: (g) => (g.L.cellarUnlocked ? 'cellar hatch' : 'padlocked cellar hatch'),
      x: 104, y: 172, w: 52, h: 24, walk: 130,
      act: (g) => {
        if (!g.L.cellarUnlocked) {
          if (g.has('cellarKey')) {
            g.L.cellarUnlocked = true;
            g.take('cellarKey');
            g.sfx('unlock');
            g.say([{ s: 'you', t: 'The iron key turns like it was oiled yesterday.' }]);
          } else {
            g.say([
              { s: 'you', t: 'Padlocked. The iron key is not on my ring.' },
              { s: 'you', t: g.knows('coatKey') ? 'The stranger keeps it in his coat. Whisky makes him doze.' : 'Where is the iron key?' },
            ]);
          }
          return;
        }
        if (!g.has('lanternLit')) {
          g.say([{ s: 'you', t: "Black as a wolf's mouth down there. I want a lit lantern in my hand first." }]);
          return;
        }
        g.goto('cellar', 336);
      },
      item: (g, item) => {
        if (item === 'cellarKey' && !g.L.cellarUnlocked) {
          g.L.cellarUnlocked = true;
          g.take('cellarKey');
          g.deselect();
          g.sfx('unlock');
          g.say([{ s: 'you', t: 'The iron key turns like it was oiled yesterday.' }]);
          return true;
        }
        return false;
      },
    },
    {
      id: 'fenn',
      label: (g) => (g.fennState === 'dozing' ? 'the stranger (dozing)' : 'the stranger'),
      x: 190, y: 118, w: 36, h: 34, walk: 168,
      visible: (g) => g.fennState === 'inside' || g.fennState === 'dozing',
      act: (g) => {
        if (g.fennState === 'dozing') {
          if (!g.L.searchedCoat) {
            g.L.searchedCoat = true;
            g.give('cellarKey');
            g.sfx('pickup');
            g.say(
              [
                { s: 'narrator', t: 'He sleeps like the drowned. His coat hangs open.' },
                { s: 'you', t: 'An iron key, cold as the sea floor. The cellar key. MY cellar key — in his pocket.' },
              ],
              () => g.learn('coatKey'),
            );
          } else {
            g.say([{ s: 'narrator', t: 'He murmurs in his sleep: "...hold the door, he said. Hold the door."' }]);
          }
          return;
        }
        talkFenn(g);
      },
      item: (g, item) => {
        if (g.fennState !== 'inside') return false;
        return itemOnFenn(g, item);
      },
    },
  ],
};

// ------------------------------------------------------------------ BEDROOM

const bedroom: Scene = {
  id: 'bedroom',
  outdoor: false,
  floorMin: 168,
  floorMax: 198,
  draw(ctx, g, t) {
    stoneWall(ctx, 0, 0, 384, 158);
    planks(ctx, 0, 158, 384, 58);
    beams(ctx, 384);

    // bed
    rect(ctx, 28, 128, 86, 34, PAL.wood2);
    rect(ctx, 30, 120, 82, 14, PAL.slate);
    rect(ctx, 32, 116, 22, 10, PAL.pale); // pillow
    rect(ctx, 30, 134, 82, 22, PAL.red);
    rect(ctx, 30, 134, 82, 3, '#6d232c');
    rect(ctx, 26, 124, 4, 40, PAL.wood);
    rect(ctx, 112, 124, 4, 40, PAL.wood);

    // small second bed, stripped bare, against the far wall
    rect(ctx, 130, 138, 52, 20, PAL.wood2);
    rect(ctx, 132, 132, 48, 10, PAL.navy);

    // dresser + mirror
    rect(ctx, 196, 112, 52, 46, PAL.wood2);
    rect(ctx, 196, 110, 52, 3, PAL.woodL);
    rect(ctx, 202, 120, 40, 12, PAL.wood); // drawer
    rect(ctx, 218, 124, 8, 3, PAL.brass);
    rect(ctx, 202, 136, 40, 12, PAL.wood);
    // mirror
    rect(ctx, 204, 60, 36, 46, PAL.wood2);
    const flash = t % 9 < 0.18;
    rect(ctx, 208, 64, 28, 38, flash ? PAL.mist : PAL.glass);
    rect(ctx, 210, 66, 6, 30, PAL.slate);

    // window
    stormWindow(ctx, g, t, 272, 60, 40, 48);

    // door back to the kitchen
    doorFrame(ctx, 326, 82, 34, 76, true);

    candle(ctx, t, 250, 110);
  },
  hotspots: [
    {
      id: 'bed',
      label: 'my bed',
      x: 24, y: 114, w: 94, h: 52, walk: 72,
      act: (g) =>
        g.choose([
          {
            label: 'Lie down and let the clock run out.',
            then: (g) => {
              g.say([{ s: 'you', t: 'Let it come, then. I will keep my eyes open this time.' }], () => g.skipTo(596));
            },
          },
          {
            label: 'Rest a while. (two minutes pass)',
            then: (g) => g.skipTo(Math.min(g.loopT + 120, 596)),
          },
          { label: 'Leave it.', then: () => {} },
        ]),
    },
    {
      id: 'smallBed',
      label: 'small bed',
      x: 126, y: 128, w: 60, h: 34, walk: 156,
      act: (g) =>
        g.say([
          { s: 'you', t: 'A child\'s bed, stripped bare. Why do I keep a child\'s bed made up in iron and dust?' },
          { s: 'you', t: g.knows('photo') ? 'The small boy in the photograph. This was his.' : 'I cannot think whose it was. The thought slides off, like rain off glass.' },
        ]),
    },
    {
      id: 'drawer',
      label: (g) => (g.L.drawerOpen ? 'open drawer' : 'locked drawer'),
      x: 196, y: 108, w: 52, h: 52, walk: 222,
      act: (g) => {
        if (g.L.drawerOpen) {
          g.say([{ s: 'you', t: 'Nothing else in it. Just dust and the smell of old paper.' }]);
          return;
        }
        if (g.has('drawerKey')) {
          openDrawer(g);
        } else {
          g.say([
            { s: 'you', t: 'Locked. A small brass lock.' },
            { s: 'you', t: 'I locked something away from myself in there. I remember doing it. I do not remember why.' },
          ]);
        }
      },
      item: (g, item) => {
        if (item === 'drawerKey' && !g.L.drawerOpen) {
          openDrawer(g);
          return true;
        }
        return false;
      },
    },
    {
      id: 'mirror',
      label: 'mirror',
      x: 200, y: 56, w: 44, h: 52, walk: 222,
      act: (g) => {
        if (g.loop >= 2 && !g.knows('mirror')) {
          g.sfx('thunder');
          g.say(
            [
              { s: 'narrator', t: 'Lightning. For one white instant the face in the glass is a boy of twelve — soaked hair, calm eyes, a tin locket at his throat.' },
              { s: 'you', t: '...' },
              { s: 'you', t: 'Then it is me again. A grown man. The man that boy would have—' },
              { s: 'you', t: 'The man that boy never got to be.' },
            ],
            () => g.learn('mirror'),
          );
        } else if (g.knows('mirror')) {
          g.say([{ s: 'you', t: 'I know what the glass shows when the lightning comes. I am not sure which face is the lie.' }]);
        } else {
          g.say([{ s: 'you', t: 'Too dark to shave by. My face is a smudge in the glass.' }]);
        }
      },
    },
    {
      id: 'bedroomWindow',
      label: 'window',
      x: 268, y: 56, w: 48, h: 56, walk: 292,
      act: (g) =>
        g.say([{ s: 'you', t: 'The landing below, and the sea beyond it, black as spilled ink.' }]),
    },
    {
      id: 'kitchenDoor',
      label: 'kitchen',
      x: 322, y: 80, w: 42, h: 80, walk: 342,
      act: (g) => g.goto('kitchen', 46),
    },
  ],
};

function openDrawer(g: Ctx): void {
  g.L.drawerOpen = true;
  g.take('drawerKey');
  g.deselect();
  g.sfx('unlock');
  g.give('photo');
  g.say(
    [
      { s: 'narrator', t: 'The drawer sticks, then gives. Inside: a folded newspaper page and a photograph, face down.' },
      { s: 'narrator', t: 'The clipping first. "TRAGEDY AT GREYMOOR — BOY, 12, DROWNED IN GREAT STORM. THE LIGHT STOOD DARK." October 9th, 1932.' },
      { s: 'you', t: '1932. That is... this year. That is TONIGHT. What kind of paper prints a drowning before it happens?' },
      { s: 'narrator', t: 'The photograph: two boys on the landing, squinting into the sun. 1930 in pencil on the back.' },
      { s: 'you', t: 'The tall one has my eyes. The small one is holding his hand like he means never to let go of it.' },
    ],
    () => {
      g.learn('clipping');
      g.learn('photo');
    },
  );
}

// ---------------------------------------------------------------- LAMP ROOM

const lamp: Scene = {
  id: 'lamp',
  outdoor: false,
  floorMin: 170,
  floorMax: 196,
  draw(ctx, g, t) {
    // night sky through the gallery glass
    rect(ctx, 0, 0, 384, 160, PAL.deep);
    const flash = t % 9 < 0.18;
    rect(ctx, 0, 24, 384, 96, flash ? PAL.slate : PAL.sea);
    // horizon + waves
    rect(ctx, 0, 96, 384, 24, PAL.seaL);
    for (let i = 0; i < 12; i++) {
      const wx = (i * 36 + Math.floor(t * 10)) % 384;
      rect(ctx, wx, 100 + (i % 3) * 6, 12, 1, PAL.fog);
    }
    if (g.loopT > 450 && !g.L.lampLit) {
      const sx = 340 - (g.loopT - 450) * 0.5;
      rect(ctx, Math.round(sx), 92, 3, 2, PAL.flame);
      rect(ctx, Math.round(sx) - 1, 94, 5, 1, PAL.ink);
    }
    // gallery mullions
    for (let x = 0; x < 384; x += 48) rect(ctx, x, 20, 4, 104, PAL.navy);
    rect(ctx, 0, 20, 384, 4, PAL.navy);
    rect(ctx, 0, 120, 384, 6, PAL.navy);

    // floor
    planks(ctx, 0, 160, 384, 56);
    rect(ctx, 0, 156, 384, 4, PAL.slate);

    // the lamp itself, center pedestal
    rect(ctx, 172, 126, 44, 34, PAL.slate);
    rect(ctx, 168, 156, 52, 6, PAL.navy);
    // lens housing
    rect(ctx, 176, 66, 36, 62, g.L.lampLit ? PAL.flame : PAL.glass);
    rect(ctx, 172, 60, 44, 8, PAL.brassD);
    rect(ctx, 172, 126, 44, 4, PAL.brassD);
    for (let i = 0; i < 4; i++) rect(ctx, 176, 72 + i * 14, 36, 2, g.L.lampLit ? PAL.fire : PAL.slate);
    if (g.L.lampLit) {
      const a = (t * 1.2) % (Math.PI * 2);
      const bx = Math.cos(a) * 160;
      ctx.fillStyle = 'rgba(242,193,78,0.25)';
      ctx.beginPath();
      ctx.moveTo(194, 96);
      ctx.lineTo(194 + bx, 30);
      ctx.lineTo(194 + bx * 1.2, 120);
      ctx.closePath();
      ctx.fill();
      rect(ctx, 180, 80, 28, 30, PAL.white);
    }

    // clockwork mechanism panel
    rect(ctx, 104, 118, 40, 42, PAL.navy);
    rect(ctx, 108, 122, 32, 34, PAL.deep);
    // gears
    gear(ctx, 116, 130, 6, g.L.lampFixed ? t * 2 : 0);
    gear(ctx, 130, 140, 8, g.L.lampFixed ? -t * 1.5 : 0);
    if (!g.L.lampFixed) {
      rect(ctx, 122, 146, 10, 8, PAL.ink); // the empty socket
    } else {
      gear(ctx, 127, 150, 4, t * 3);
    }

    // log desk
    rect(ctx, 268, 130, 54, 30, PAL.wood2);
    rect(ctx, 268, 128, 54, 3, PAL.woodL);
    rect(ctx, 278, 118, 26, 12, PAL.pale); // the logbook
    rect(ctx, 278, 122, 26, 2, PAL.fog);
    candle(ctx, t, 310, 128);

    // stairwell down
    rect(ctx, 24, 128, 44, 34, PAL.ink);
    rect(ctx, 20, 124, 52, 6, PAL.wood2);
  },
  hotspots: [
    {
      id: 'stairsDown',
      label: 'stairs down',
      x: 18, y: 120, w: 56, h: 46, walk: 46,
      act: (g) => g.goto('kitchen', 290),
    },
    {
      id: 'mechanism',
      label: 'clockwork mechanism',
      x: 100, y: 114, w: 48, h: 50, walk: 126,
      act: (g) => {
        if (g.L.lampFixed) {
          g.say([{ s: 'you', t: 'Wound and turning, sweet as a watch. The lamp wants only a flame now.' }]);
          return;
        }
        g.say(
          [
            { s: 'you', t: 'The rotation works. Mainspring wound... escapement sound... and there. The governor is GONE.' },
            { s: 'you', t: 'Not broken. Not seized. Gone — a clean socket where it should sit. Without it the lens cannot turn.' },
            { s: 'you', t: g.knows('spares') ? 'Father kept spares in the cellar crates.' : 'Who pulls one part from a working light?' },
          ],
          () => g.learn('lampBroken'),
        );
      },
      item: (g, item) => {
        if (item === 'governor' && !g.L.lampFixed) {
          g.take('governor');
          g.deselect();
          g.L.lampFixed = true;
          g.sfx('mechanism');
          g.say([
            { s: 'you', t: 'The governor seats with a click I have felt a thousand times. Wind it... and the works breathe again.' },
            { s: 'you', t: 'Now the flame. The lantern will light it.' },
          ]);
          return true;
        }
        return false;
      },
    },
    {
      id: 'lampLens',
      label: 'the lamp',
      x: 168, y: 56, w: 52, h: 106, walk: 200,
      act: (g) => {
        if (g.L.lampLit) {
          g.say([{ s: 'you', t: 'Burning. Turning. Doing the only thing I have ever been for.' }]);
        } else if (g.L.lampFixed) {
          g.say([{ s: 'you', t: 'The works turn. It wants a flame — touch the lit lantern to the wick.' }]);
        } else {
          g.say(
            [{ s: 'you', t: 'Cold and dark. A dead eye over a black sea. The mechanism first — it will not turn.' }],
            () => g.learn('lampBroken'),
          );
        }
      },
      item: (g, item) => {
        if (item === 'lanternLit') {
          if (!g.L.lampFixed) {
            g.say([{ s: 'you', t: 'A flame is no use while the works are dead. The lens must turn, or the light is just a bonfire.' }]);
            return true;
          }
          if (!g.L.lampLit) {
            g.L.lampLit = true;
            g.deselect();
            g.sfx('lamp');
            g.say([
              { s: 'narrator', t: 'The wick takes, the mantle blooms white, and the great lens begins to turn.' },
              { s: 'you', t: 'Light over Greymoor. Come on then, night. Do your worst.' },
            ]);
            return true;
          }
        }
        return false;
      },
    },
    {
      id: 'logbook',
      label: 'station logbook',
      x: 264, y: 112, w: 62, h: 50, walk: 292,
      act: (g) => {
        if (g.knows('log')) {
          g.say([{ s: 'you', t: 'Forty years of empty pages. I have read them all tonight, one way or another.' }]);
          return;
        }
        g.say(
          [
            { s: 'narrator', t: 'The station log, open where it always falls open.' },
            { s: 'narrator', t: '"October 9th, 1932. Glass falling hard. Storm coming. J. down with fever. E. is eager to mind the light."' },
            { s: 'you', t: 'That is Father\'s hand. That is tonight\'s entry.' },
            { s: 'you', t: 'And after it... nothing. Page after page after page of nothing. Forty years of blank paper, and dust on all of it.' },
          ],
          () => g.learn('log'),
        );
      },
    },
    {
      id: 'gallery',
      label: 'gallery glass',
      x: 0, y: 20, w: 384, h: 90, walk: 200,
      act: (g) => {
        if (g.loopT > 450 && !g.L.lampLit) {
          g.say(
            [{ s: 'you', t: 'A masthead light, making for the strait. She is steering blind. She has no idea what is under her.' }],
            () => g.learn('ship'),
          );
        } else {
          g.say([{ s: 'you', t: 'The whole black throat of the strait. On a clear day you can see the mainland. There are no clear days anymore.' }]);
        }
      },
    },
  ],
};

function gear(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, angle: number): void {
  ctx.fillStyle = PAL.brassD;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PAL.brass;
  for (let i = 0; i < 4; i++) {
    const a = angle + (i * Math.PI) / 2;
    ctx.fillRect(cx + Math.cos(a) * r - 1, cy + Math.sin(a) * r - 1, 2, 2);
  }
  ctx.fillStyle = PAL.deep;
  ctx.fillRect(cx - 1, cy - 1, 2, 2);
}

// ------------------------------------------------------------------- CELLAR

const cellar: Scene = {
  id: 'cellar',
  outdoor: false,
  floorMin: 172,
  floorMax: 198,
  draw(ctx, g, t) {
    rect(ctx, 0, 0, 384, 216, PAL.ink);
    stoneWall(ctx, 0, 0, 384, 168);
    rect(ctx, 0, 168, 384, 48, '#1a1510');
    for (let x = 0; x < 384; x += 40) rect(ctx, x, 168, 20, 2, PAL.deep);

    // seawater creeping along the floor edge
    const wob = Math.sin(t * 2) * 2;
    rect(ctx, 0, 206 + wob, 384, 10 - wob, PAL.sea);
    rect(ctx, 0, 205 + wob, 384, 1, PAL.seaL);

    // crates
    crate(ctx, 64, 132, 44, 36);
    crate(ctx, 112, 148, 36, 22);
    crate(ctx, 76, 108, 30, 24);

    // the coat hook
    rect(ctx, 208, 68, 3, 8, PAL.rust);
    if (!g.L.tookLocket) {
      // a child's coat, small and neat
      rect(ctx, 202, 76, 16, 26, PAL.sweaterD);
      rect(ctx, 204, 78, 12, 3, PAL.sweater);
      rect(ctx, 206, 102, 3, 6, PAL.sweaterD);
      rect(ctx, 212, 102, 3, 6, PAL.sweaterD);
    } else {
      rect(ctx, 202, 76, 16, 26, PAL.sweaterD);
      rect(ctx, 204, 78, 12, 3, PAL.sweater);
    }

    // carved beam
    rect(ctx, 250, 40, 12, 128, PAL.wood);
    rect(ctx, 250, 40, 3, 128, PAL.wood2);
    rect(ctx, 252, 92, 8, 1, PAL.woodL);
    rect(ctx, 252, 96, 8, 1, PAL.woodL);
    rect(ctx, 252, 100, 8, 1, PAL.woodL);

    // ladder up
    rect(ctx, 336, 60, 4, 120, PAL.wood2);
    rect(ctx, 356, 60, 4, 120, PAL.wood2);
    for (let y = 68; y < 176; y += 14) rect(ctx, 336, y, 24, 3, PAL.woodL);
    rect(ctx, 330, 44, 38, 12, PAL.deep); // hatch glow above

    // darkness beyond the lantern
    const px = g.playerX;
    const grad = ctx.createRadialGradient(px, 160, 30, px, 160, 150);
    grad.addColorStop(0, 'rgba(11,11,19,0)');
    grad.addColorStop(0.5, 'rgba(11,11,19,0.55)');
    grad.addColorStop(1, 'rgba(11,11,19,0.94)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 384, 216);
    // lantern warmth around the player
    const warm = ctx.createRadialGradient(px, 160, 4, px, 160, 46);
    warm.addColorStop(0, 'rgba(242,193,78,0.16)');
    warm.addColorStop(1, 'rgba(242,193,78,0)');
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, 384, 216);
  },
  hotspots: [
    {
      id: 'crates',
      label: 'spares crates',
      x: 60, y: 104, w: 92, h: 68, walk: 130,
      act: (g) => {
        if (g.L.tookGovernor) {
          g.say([{ s: 'you', t: 'Wicks, mantles, oilcloth. Everything a light needs, waiting forty years to be needed.' }]);
          return;
        }
        g.L.tookGovernor = true;
        g.give('governor');
        g.sfx('pickup');
        g.say(
          [
            { s: 'narrator', t: 'Oilcloth bundles, packed by careful hands. Spare wicks, spare mantles, spare glass...' },
            { s: 'you', t: 'And a brass governor, heavy as a heart. Father, you thought of everything.' },
          ],
          () => {
            if (!g.knows('spares')) g.learn('spares');
          },
        );
      },
    },
    {
      id: 'coat',
      label: "child's coat",
      x: 196, y: 64, w: 28, h: 48, walk: 226,
      act: (g) => {
        if (g.L.tookLocket) {
          g.say([{ s: 'you', t: 'The little coat sways on its hook, though there is no wind down here.' }]);
          return;
        }
        g.L.tookLocket = true;
        g.give('locket');
        g.sfx('pickup');
        g.say(
          [
            { s: 'narrator', t: "A child's coat on the hook. Everything in this cellar is damp. The coat is bone dry." },
            { s: 'you', t: 'In the pocket — a tin locket. Scratched on the back: E.V., 1920.' },
            { s: 'you', t: 'E.V. Edwin Vale. This is mine. This was mine when I was small. Why does my chest hurt to hold it?' },
          ],
          () => g.learn('locket'),
        );
      },
    },
    {
      id: 'carving',
      label: 'carved beam',
      x: 246, y: 60, w: 20, h: 112, walk: 268,
      act: (g) =>
        g.say([
          { s: 'narrator', t: 'Cut deep into the beam, child-high: "E + M. KEEPERS. 1930."' },
          { s: 'you', t: 'E and M. I remember the knife. I remember laughing. I do not remember M, and that frightens me more than anything in this house.' },
        ]),
    },
    {
      id: 'water',
      label: 'black water',
      x: 0, y: 200, w: 384, h: 16, walk: 60,
      act: (g) =>
        g.say([{ s: 'you', t: 'The sea finds its way in. It always finds its way in. It is very patient.' }]),
    },
    {
      id: 'ladder',
      label: 'ladder up',
      x: 328, y: 50, w: 42, h: 132, walk: 348,
      act: (g) => g.goto('kitchen', 130),
    },
  ],
};

function crate(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  rect(ctx, x, y, w, h, PAL.wood2);
  rect(ctx, x, y, w, 2, PAL.woodL);
  rect(ctx, x, y, 2, h, PAL.woodL);
  rect(ctx, x + 2, y + Math.floor(h / 2), w - 4, 1, PAL.wood);
  rect(ctx, x + Math.floor(w / 2), y + 2, 1, h - 4, PAL.wood);
}

// --------------------------------------------------------------------- DOCK

const dock: Scene = {
  id: 'dock',
  outdoor: true,
  floorMin: 172,
  floorMax: 192,
  draw(ctx, g, t) {
    const flash = t % 11 < 0.16;
    // sky
    rect(ctx, 0, 0, 384, 120, flash ? PAL.slate : PAL.deep);
    rect(ctx, 0, 30, 384, 40, flash ? PAL.fog : PAL.navy);
    // clouds
    for (let i = 0; i < 5; i++) {
      const cx2 = (i * 90 + Math.floor(t * 6)) % 440 - 40;
      rect(ctx, cx2, 20 + i * 14, 70, 8, flash ? PAL.mist : PAL.slate);
    }
    // sea
    rect(ctx, 0, 120, 384, 96, PAL.sea);
    for (let i = 0; i < 20; i++) {
      const wx = (i * 24 + Math.floor(t * 14) * (i % 2 === 0 ? 1 : -1) + 400) % 384;
      rect(ctx, wx, 126 + (i % 5) * 16, 14, 1, PAL.seaL);
    }
    // ship light out in the strait
    if (g.loopT > 450 && !g.L.lampLit) {
      const sx = 330 - (g.loopT - 450) * 0.4;
      rect(ctx, Math.round(sx), 116, 3, 2, PAL.flame);
    }

    // lighthouse (left)
    rect(ctx, 8, 16, 56, 160, PAL.mist);
    rect(ctx, 8, 16, 56, 4, PAL.red);
    rect(ctx, 8, 56, 56, 10, PAL.red);
    rect(ctx, 8, 106, 56, 10, PAL.red);
    rect(ctx, 14, 0, 44, 18, PAL.navy); // lamp housing above frame
    rect(ctx, 20, 4, 32, 12, g.L.lampLit ? PAL.flame : PAL.glass);
    if (g.L.lampLit) {
      const a = (t * 1.2) % (Math.PI * 2);
      const bx = Math.cos(a) * 300;
      ctx.fillStyle = 'rgba(242,193,78,0.22)';
      ctx.beginPath();
      ctx.moveTo(36, 10);
      ctx.lineTo(36 + bx, 60);
      ctx.lineTo(36 + bx, 120);
      ctx.closePath();
      ctx.fill();
    }
    // door into the tower
    rect(ctx, 24, 130, 28, 46, PAL.wood);
    rect(ctx, 24, 130, 28, 3, PAL.wood2);
    rect(ctx, 44, 152, 4, 3, PAL.brass);
    // lit window
    rect(ctx, 30, 80, 12, 14, Math.sin(t * 7) > -0.8 ? PAL.flame : PAL.brassD);

    // rocky ground
    rect(ctx, 0, 168, 240, 48, '#2b2b33');
    rect(ctx, 0, 168, 240, 3, PAL.slate);
    rect(ctx, 150, 180, 30, 6, PAL.slate);
    rect(ctx, 60, 190, 24, 5, PAL.slate);

    // the pier
    rect(ctx, 228, 170, 156, 8, PAL.wood2);
    rect(ctx, 228, 178, 156, 3, PAL.wood);
    for (let x = 240; x < 384; x += 28) rect(ctx, x, 178, 4, 30, PAL.wood2);
    rect(ctx, 228, 168, 156, 2, PAL.woodL);

    // the wrong boat
    const bob = Math.sin(t * 1.6) * 2;
    rect(ctx, 272, 186 + bob, 56, 12, '#5e6672');
    rect(ctx, 274, 184 + bob, 52, 4, '#7d8694');
    rect(ctx, 280, 190 + bob, 12, 4, PAL.ink); // painted numbers
    rect(ctx, 296, 190 + bob, 8, 4, PAL.ink);
    ctx.strokeStyle = PAL.fog;
    ctx.beginPath();
    ctx.moveTo(276, 186 + bob);
    ctx.lineTo(252, 176);
    ctx.stroke();

    // rain
    for (let i = 0; i < 40; i++) {
      const rx = (i * 53 + Math.floor(t * 40) * 7) % 384;
      const ry = (i * 71 + Math.floor(t * 40) * 13) % 216;
      rect(ctx, rx, ry, 1, 4, 'rgba(127,146,173,0.5)');
    }
  },
  hotspots: [
    {
      id: 'towerDoor',
      label: 'into the lighthouse',
      x: 20, y: 126, w: 36, h: 52, walk: 60,
      act: (g) => {
        g.sfx('door');
        g.goto('kitchen', 340);
        if (g.fennState === 'door' && !g.L.doorOpened) {
          g.L.doorOpened = true;
          fennIntro(g);
        }
      },
    },
    {
      id: 'boat',
      label: 'moored boat',
      x: 264, y: 180, w: 70, h: 22, walk: 290,
      act: (g) => {
        if (g.knows('boat')) {
          g.say([{ s: 'you', t: 'Riveted metal. Painted numbers. A boat from a year I have never lived in. Except — perhaps I have.' }]);
          return;
        }
        g.say(
          [
            { s: 'you', t: 'The stranger\'s boat. But this is no service cutter. Riveted METAL hull. Painted registration numbers.' },
            { s: 'you', t: 'No yard on this coast builds boats like this. No yard anywhere builds boats like this. Not in 1932.' },
          ],
          () => g.learn('boat'),
        );
      },
    },
    {
      id: 'sea',
      label: 'the sea',
      x: 0, y: 120, w: 384, h: 44, walk: 200,
      act: (g) => {
        if (g.loopT > 450 && !g.L.lampLit) {
          g.say(
            [{ s: 'you', t: 'A masthead light, running for the strait. Straight for the shoals. And my lamp dark behind me.' }],
            () => g.learn('ship'),
          );
        } else {
          g.say([{ s: 'you', t: 'Low tide tonight. The sea pulls back like held breath.' }]);
        }
      },
    },
    {
      id: 'fennDock',
      label: 'Martin',
      x: 344, y: 130, w: 36, h: 50, walk: 336,
      visible: (g) => g.fennState === 'dock',
      act: (g) => talkFennDock(g),
      item: (g, item) => {
        if (item === 'lanternLit') {
          talkFennDock(g);
          return true;
        }
        return false;
      },
    },
    {
      id: 'pierEnd',
      label: 'end of the landing',
      x: 340, y: 164, w: 44, h: 18, walk: 356,
      visible: (g) => g.fennState !== 'dock',
      act: (g) =>
        g.say([
          { s: 'you', t: 'The planks end and the black water begins.' },
          { s: 'you', t: g.knows('truth') ? 'This is where it happened. This is where it happens.' : 'I never liked standing here. The boards feel like a held breath.' },
        ]),
    },
  ],
};

export const SCENES: Record<SceneId, Scene> = { kitchen, bedroom, lamp, cellar, dock };

// Character positions per scene (feet coordinates).
export const FENN_KITCHEN = { x: 208, y: 158 }; // seated behind the table
export const FENN_DOCK = { x: 362, y: 180 };
export const SPAWN: Record<SceneId, { x: number; y: number }> = {
  kitchen: { x: 120, y: 186 },
  bedroom: { x: 300, y: 186 },
  lamp: { x: 80, y: 188 },
  cellar: { x: 320, y: 188 },
  dock: { x: 80, y: 184 },
};

// silence unused-import lint if drawMap ends up unused here
void drawMap;

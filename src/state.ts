// Shared types + the persistent "knowledge" layer.
// Items reset every loop. Knowledge survives — that is the whole game.

export type SceneId = 'kitchen' | 'bedroom' | 'lamp' | 'cellar' | 'dock';

export type ItemId =
  | 'lantern'
  | 'lanternLit'
  | 'whisky'
  | 'drawerKey'
  | 'photo'
  | 'cellarKey'
  | 'governor'
  | 'locket';

export type Knowledge =
  | 'name'
  | 'ship'
  | 'lampBroken'
  | 'spares'
  | 'clipping'
  | 'photo'
  | 'mirror'
  | 'log'
  | 'boat'
  | 'coatKey'
  | 'locket'
  | 'martin'
  | 'truth'
  | 'litLamp'
  | 'sea'
  | 'loopKnown';

export const ITEM_NAMES: Record<ItemId, string> = {
  lantern: 'storm lantern',
  lanternLit: 'lit lantern',
  whisky: 'whisky bottle',
  drawerKey: 'brass key',
  photo: 'photograph',
  cellarKey: 'iron key',
  governor: 'brass governor',
  locket: 'tin locket',
};

export const MEMORY_TEXT: Record<Knowledge, { title: string; body: string }> = {
  name: {
    title: 'HE KNOWS MY NAME',
    body: 'He called me Eddie. I never told him my name.',
  },
  ship: {
    title: 'THE SHIP',
    body: 'A ship runs dark toward the shoals every night. The lamp must burn by midnight.',
  },
  lampBroken: {
    title: 'THE LAMP IS BROKEN',
    body: 'The clockwork governor is missing from the rotation gear. Without it, no light.',
  },
  spares: {
    title: 'SPARES IN THE CELLAR',
    body: 'Father kept spare parts in the cellar. The hatch is padlocked — an iron key opens it.',
  },
  clipping: {
    title: 'THE CLIPPING',
    body: '"TRAGEDY AT GREYMOOR — BOY, 12, DROWNED. THE LIGHT STOOD DARK." October 9th, 1932.',
  },
  photo: {
    title: 'TWO BOYS',
    body: 'A photograph: two boys on the landing, 1930. The taller one has my eyes.',
  },
  mirror: {
    title: 'THE MIRROR',
    body: 'For one breath, the face in the glass was a boy of twelve. Then it was mine again.',
  },
  log: {
    title: 'THE LOGBOOK',
    body: 'The last entry is October 9th, 1932: "Storm coming. E. is eager to mind the light." Nothing after. Forty years of nothing.',
  },
  boat: {
    title: 'THE WRONG BOAT',
    body: 'The boat at the landing is riveted metal, painted numbers. No yard built boats like that in 1932.',
  },
  coatKey: {
    title: 'THE IRON KEY',
    body: 'The stranger carries the cellar key in his coat. Whisky makes him doze.',
  },
  locket: {
    title: 'THE LOCKET',
    body: "A child's coat on the cellar hook, forty years dry. In its pocket, a tin locket: E.V., 1920. Mine.",
  },
  martin: {
    title: 'HIS NAME IS MARTIN',
    body: 'The "inspector" is Martin Vale. My little brother. Grown old.',
  },
  truth: {
    title: 'THE TRUTH',
    body: 'I am the boy in the clipping. I drowned at midnight, October 9th, 1932. It is 1972. I have kept a dead light for forty years.',
  },
  litLamp: {
    title: 'THE LIGHT CHANGED NOTHING',
    body: 'I lit the lamp. The ship passed safe. Midnight still took everything. It was never about the ship.',
  },
  sea: {
    title: 'THE SEA COMES IN',
    body: 'I kept the door shut. At midnight the knocking stopped, and black water came in under the door anyway.',
  },
  loopKnown: {
    title: 'HE REMEMBERS TOO',
    body: '"I know, Eddie. Why do you think I keep rowing out here?" He said: look hard at the cellar. Look hard at your own face.',
  },
};

export type FennState = 'absent' | 'door' | 'inside' | 'dozing' | 'dock' | 'gone';

export type Speaker = 'you' | 'fenn' | 'narrator';

export interface Line {
  s: Speaker;
  t: string;
}

export interface Choice {
  label: string;
  then: (g: Ctx) => void;
}

export type SfxName =
  | 'click'
  | 'knock'
  | 'door'
  | 'pickup'
  | 'unlock'
  | 'chime'
  | 'thunder'
  | 'foghorn'
  | 'crash'
  | 'bell'
  | 'wave'
  | 'mechanism'
  | 'lamp';

// Flags that reset with every loop.
export interface LoopFlags {
  knockStarted: boolean;
  knockGivenUp: boolean;
  doorOpened: boolean;
  metFenn: boolean;
  whiskyAt: number | null;
  drawerOpen: boolean;
  cellarUnlocked: boolean;
  searchedCoat: boolean;
  lampFixed: boolean;
  lampLit: boolean;
  truthActive: boolean;
  shownPhoto: boolean;
  tookLantern: boolean;
  tookWhisky: boolean;
  tookGovernor: boolean;
  tookLocket: boolean;
  midnightDone: boolean;
}

export function freshLoopFlags(): LoopFlags {
  return {
    knockStarted: false,
    knockGivenUp: false,
    doorOpened: false,
    metFenn: false,
    whiskyAt: null,
    drawerOpen: false,
    cellarUnlocked: false,
    searchedCoat: false,
    lampFixed: false,
    lampLit: false,
    truthActive: false,
    shownPhoto: false,
    tookLantern: false,
    tookWhisky: false,
    tookGovernor: false,
    tookLocket: false,
    midnightDone: false,
  };
}

// The facade that scenes and dialogue scripts talk to.
// Implemented by Game.
export interface Ctx {
  loop: number;
  loopT: number;
  scene: SceneId;
  L: LoopFlags;
  fennState: FennState;
  playerX: number;
  selected: ItemId | null;

  knows(k: Knowledge): boolean;
  learn(k: Knowledge): void;
  has(i: ItemId): boolean;
  give(i: ItemId): void;
  take(i: ItemId): void;
  deselect(): void;

  say(lines: Line[], done?: () => void): void;
  choose(choices: Choice[]): void;
  goto(scene: SceneId, x: number): void;
  setFenn(s: FennState): void;
  sfx(name: SfxName): void;
  skipTo(t: number): void;
  reset(): void;
  winGame(): void;
}

export interface Persist {
  loop: number;
  knowledge: Knowledge[];
  finished: boolean;
}

const SAVE_KEY = 'greymoor-light-save-v1';

export function loadPersist(): Persist | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Persist;
    if (typeof p.loop !== 'number' || !Array.isArray(p.knowledge)) return null;
    return p;
  } catch {
    return null;
  }
}

export function savePersist(p: Persist): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(p));
  } catch {
    // storage unavailable — play on without saving
  }
}

export function clearPersist(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}

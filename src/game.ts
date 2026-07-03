// The Game: modes, the ten-minute clock, walking, dialog UI, HUD, saves.

import { Audio } from './audio';
import { loopOpening, midnight } from './dialogue';
import { FENN_DOCK, FENN_KITCHEN, SCENES, SPAWN, type Hotspot } from './scenes';
import { PAL, drawFenn, drawIcon, drawPortrait, drawYou, text, wrapText } from './sprites';
import {
  ITEM_NAMES,
  MEMORY_TEXT,
  clearPersist,
  freshLoopFlags,
  loadPersist,
  savePersist,
  type Choice,
  type Ctx,
  type FennState,
  type ItemId,
  type Knowledge,
  type Line,
  type LoopFlags,
  type SceneId,
  type SfxName,
} from './state';

const W = 384;
const H = 216;
const LOOP_LEN = 600; // ten minutes, real time
const KNOCK_AT = 95;

type Mode = 'title' | 'play' | 'skip' | 'dialog' | 'journal' | 'reset' | 'ending';

function roman(n: number): string {
  const table: [number, string][] = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
    [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let out = '';
  for (const [v, s] of table) while (n >= v) { out += s; n -= v; }
  return out || 'I';
}

const MEMORY_ORDER = Object.keys(MEMORY_TEXT) as Knowledge[];

export class Game implements Ctx {
  mode: Mode = 'title';
  loop = 1;
  loopT = 0;
  scene: SceneId = 'kitchen';
  L: LoopFlags = freshLoopFlags();
  fennState: FennState = 'absent';
  selected: ItemId | null = null;
  finished = false;

  private knowledge = new Set<Knowledge>();
  private inventory: ItemId[] = [];
  private audio = new Audio();

  private player = { x: 120, y: 186, tx: 120, ty: 186, walking: false, flip: false, animT: 0 };
  private pending: { hs: Hotspot; item: ItemId | null } | null = null;

  // dialog machinery
  private sayQueue: { lines: Line[]; done?: () => void }[] = [];
  private cur: { lines: Line[]; done?: () => void } | null = null;
  private lineIdx = 0;
  private charT = 0;
  private choices: Choice[] | null = null;

  // per-loop event bookkeeping
  private nextKnockAt = KNOCK_AT;
  private warned = false;
  private dozeAnnounced = false;
  private skipTarget = 0;
  private newThisLoop: Knowledge[] = [];

  // ui
  private mx = -10;
  private my = -10;
  private hover: Hotspot | null = null;
  private hoverInv: ItemId | null = null;
  private toasts: { t: string; age: number }[] = [];
  private journalScroll = 0;
  private resetT = 0;
  private endingPage = 0;
  private titleOptions: { label: string; y: number; act: () => void }[] = [];
  private time = 0;

  private ctx: CanvasRenderingContext2D;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
    const p = loadPersist();
    if (p) {
      this.loop = p.loop;
      this.finished = p.finished;
      for (const k of p.knowledge) this.knowledge.add(k);
    }
  }

  // ------------------------------------------------------------- Ctx facade

  get playerX(): number {
    return this.player.x;
  }

  knows(k: Knowledge): boolean {
    return this.knowledge.has(k);
  }

  learn(k: Knowledge): void {
    if (this.knowledge.has(k)) return;
    this.knowledge.add(k);
    this.newThisLoop.push(k);
    this.save();
    this.audio.play('chime');
    this.toast('REMEMBERED — ' + MEMORY_TEXT[k].title);
  }

  has(i: ItemId): boolean {
    return this.inventory.includes(i);
  }

  give(i: ItemId): void {
    if (!this.inventory.includes(i)) this.inventory.push(i);
  }

  take(i: ItemId): void {
    this.inventory = this.inventory.filter((x) => x !== i);
    if (this.selected === i) this.selected = null;
  }

  deselect(): void {
    this.selected = null;
  }

  say(lines: Line[], done?: () => void): void {
    this.sayQueue.push({ lines, done });
    if (this.mode === 'play' || this.mode === 'skip') this.mode = 'dialog';
    if (!this.cur) this.nextSay();
  }

  choose(choices: Choice[]): void {
    this.choices = choices;
    this.mode = 'dialog';
  }

  goto(scene: SceneId, x: number): void {
    this.scene = scene;
    this.player.x = x;
    this.player.y = SPAWN[scene].y;
    this.player.tx = x;
    this.player.ty = this.player.y;
    this.player.walking = false;
    this.pending = null;
    this.audio.setWind(SCENES[scene].outdoor ? 2 : 1);
  }

  setFenn(s: FennState): void {
    this.fennState = s;
  }

  sfx(name: SfxName): void {
    this.audio.play(name);
  }

  skipTo(t: number): void {
    if (t <= this.loopT) return;
    this.skipTarget = Math.min(t, LOOP_LEN);
    this.mode = 'skip';
  }

  reset(): void {
    this.loop += 1;
    this.save();
    this.clearDialog();
    this.audio.play('wave');
    this.audio.setWind(0);
    this.resetT = 0;
    this.mode = 'reset';
  }

  winGame(): void {
    this.finished = true;
    this.save();
    this.clearDialog();
    this.audio.play('bell');
    this.audio.setWind(0);
    this.endingPage = 0;
    this.charT = 0;
    this.mode = 'ending';
  }

  // ---------------------------------------------------------------- helpers

  private save(): void {
    savePersist({ loop: this.loop, knowledge: [...this.knowledge], finished: this.finished });
  }

  private toast(t: string): void {
    this.toasts.push({ t, age: 0 });
  }

  private clearDialog(): void {
    this.sayQueue = [];
    this.cur = null;
    this.choices = null;
    this.lineIdx = 0;
    this.charT = 0;
  }

  private nextSay(): void {
    this.cur = this.sayQueue.shift() ?? null;
    this.lineIdx = 0;
    this.charT = 0;
  }

  private startLoop(): void {
    this.loopT = 0;
    this.L = freshLoopFlags();
    this.inventory = [];
    this.selected = null;
    this.fennState = 'absent';
    this.pending = null;
    this.newThisLoop = [];
    this.nextKnockAt = KNOCK_AT;
    this.warned = false;
    this.dozeAnnounced = false;
    this.scene = 'kitchen';
    this.player = { x: SPAWN.kitchen.x, y: SPAWN.kitchen.y, tx: SPAWN.kitchen.x, ty: SPAWN.kitchen.y, walking: false, flip: false, animT: 0 };
    this.mode = 'play';
    this.audio.setWind(1);
    loopOpening(this);
  }

  // ----------------------------------------------------------------- update

  update(dt: number): void {
    this.time += dt;
    for (const t of this.toasts) t.age += dt;
    this.toasts = this.toasts.filter((t) => t.age < 3.5);

    if (this.mode === 'dialog' && this.cur) {
      this.charT += dt * 55;
    }
    if (this.mode === 'ending') {
      this.charT += dt * 40;
    }
    if (this.mode === 'reset') {
      this.resetT += dt;
    }

    if (this.mode !== 'play' && this.mode !== 'skip') return;

    // the clock
    const speed = this.mode === 'skip' ? 60 : 1;
    this.loopT = Math.min(this.loopT + dt * speed, LOOP_LEN);
    if (this.mode === 'skip' && this.loopT >= this.skipTarget) this.mode = 'play';

    this.runTimeline();
    if (this.mode !== 'play' && this.mode !== 'skip') return;

    // walking
    const p = this.player;
    const dx = p.tx - p.x;
    const dy = p.ty - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 1.5) {
      p.walking = true;
      p.animT += dt * 8;
      const sp = 58 * dt;
      const step = Math.min(sp, dist);
      p.x += (dx / dist) * step;
      p.y += (dy / dist) * step;
      if (Math.abs(dx) > 2) p.flip = dx < 0;
    } else {
      p.walking = false;
      if (this.pending) {
        const { hs, item } = this.pending;
        this.pending = null;
        this.runHotspot(hs, item);
      }
    }
  }

  private runTimeline(): void {
    // the knock
    if (!this.L.knockStarted && this.loopT >= KNOCK_AT && !this.L.doorOpened) {
      this.L.knockStarted = true;
      this.fennState = 'door';
      this.nextKnockAt = this.loopT + 24;
      this.audio.play('knock');
      if (this.scene === 'dock') {
        this.say([
          { s: 'narrator', t: 'Through the rain: a tall figure stands at your own front door, knocking like he owns the wood.' },
        ]);
      } else if (this.loop === 1) {
        this.say([
          { s: 'narrator', t: 'A fist on the door. Three knocks, heavy and sure.' },
          { s: 'you', t: 'Nobody rows to Greymoor at night. Nobody rows to Greymoor at all.' },
        ]);
      } else {
        this.say([
          { s: 'narrator', t: 'Three knocks, heavy and sure.' },
          { s: 'you', t: '(There he is. Right on time. He is always right on time.)' },
        ]);
      }
      return;
    }
    if (this.fennState === 'door' && !this.L.doorOpened) {
      if (this.loopT >= 300) {
        this.fennState = 'gone';
        this.L.knockGivenUp = true;
        this.toast('The knocking has stopped.');
      } else if (this.loopT >= this.nextKnockAt) {
        this.nextKnockAt = this.loopT + 24;
        this.audio.play('knock');
      }
    }

    // whisky takes hold
    if (
      this.L.whiskyAt !== null &&
      this.fennState === 'inside' &&
      this.loopT >= this.L.whiskyAt + 50
    ) {
      this.fennState = 'dozing';
      if (!this.dozeAnnounced) {
        this.dozeAnnounced = true;
        if (this.scene === 'kitchen') {
          this.say([
            { s: 'narrator', t: 'Mid-sentence, his chin drops to his chest. The empty glass rolls a slow half-circle on the table.' },
          ]);
        } else {
          this.toast('It has gone quiet in the kitchen.');
        }
      }
    }

    // late warning
    if (!this.warned && this.loopT >= 540) {
      this.warned = true;
      this.audio.play('thunder');
      this.toast('23:59. The wind is rising.');
    }

    // midnight
    if (this.loopT >= LOOP_LEN && !this.L.midnightDone) {
      this.mode = 'play';
      midnight(this);
    }
  }

  private runHotspot(hs: Hotspot, item: ItemId | null): void {
    if (item) {
      const handled = hs.item?.(this, item) ?? false;
      if (!handled) {
        this.deselect();
        this.say([{ s: 'you', t: `The ${ITEM_NAMES[item]} is no use there.` }]);
      }
    } else {
      hs.act(this);
    }
  }

  // ------------------------------------------------------------------ input

  onClick(x: number, y: number): void {
    this.audio.unlock();

    switch (this.mode) {
      case 'title':
        for (const o of this.titleOptions) {
          if (y >= o.y - 4 && y <= o.y + 10) {
            this.audio.play('click');
            o.act();
            return;
          }
        }
        return;
      case 'dialog':
        this.dialogClick(x, y);
        return;
      case 'journal':
        this.mode = 'play';
        return;
      case 'reset':
        if (this.resetT > 1.2) this.startLoop();
        return;
      case 'ending':
        this.endingAdvance();
        return;
      case 'skip':
        this.mode = 'play';
        return;
      case 'play':
        break;
    }

    // inventory bar
    if (y >= 200) {
      const idx = Math.floor((x - 6) / 18);
      if (x >= 6 && idx >= 0 && idx < this.inventory.length) {
        const it = this.inventory[idx];
        this.selected = this.selected === it ? null : it;
        this.audio.play('click');
        return;
      }
      if (x >= 300) {
        this.mode = 'journal';
        this.audio.play('click');
        return;
      }
      return;
    }

    const sc = SCENES[this.scene];
    const hs = this.hotspotAt(x, y);
    if (hs) {
      const wx = hs.walk ?? Math.max(12, Math.min(W - 12, x));
      this.player.tx = wx;
      this.player.ty = Math.max(sc.floorMin, Math.min(sc.floorMax, this.player.y));
      this.pending = { hs, item: this.selected };
      return;
    }

    // plain walk
    this.player.tx = Math.max(8, Math.min(W - 8, x));
    this.player.ty = Math.max(sc.floorMin, Math.min(sc.floorMax, y));
    this.pending = null;
  }

  private dialogClick(_x: number, y: number): void {
    if (this.choices) {
      const n = this.choices.length;
      const top = H - 18 - n * 14;
      const idx = Math.floor((y - top) / 14);
      if (idx >= 0 && idx < n) this.pickChoice(idx);
      return;
    }
    this.advanceDialog();
  }

  private advanceDialog(): void {
    if (!this.cur) return;
    const line = this.cur.lines[this.lineIdx];
    if (this.charT < line.t.length) {
      this.charT = line.t.length;
      return;
    }
    this.lineIdx += 1;
    this.charT = 0;
    if (this.lineIdx < this.cur.lines.length) return;
    const done = this.cur.done;
    this.cur = null;
    if (this.sayQueue.length) this.nextSay();
    done?.();
    if (!this.cur && this.sayQueue.length) this.nextSay();
    this.maybeCloseDialog();
  }

  private pickChoice(i: number): void {
    if (!this.choices) return;
    const c = this.choices[i];
    this.choices = null;
    this.audio.play('click');
    c.then(this);
    this.maybeCloseDialog();
  }

  private maybeCloseDialog(): void {
    if (this.mode === 'dialog' && !this.cur && !this.sayQueue.length && !this.choices) {
      this.mode = 'play';
    }
  }

  private endingAdvance(): void {
    const pages = this.endingPages();
    const page = pages[this.endingPage];
    const total = page.reduce((a, l) => a + l.length, 0);
    if (this.charT < total) {
      this.charT = total;
      return;
    }
    if (this.endingPage < pages.length - 1) {
      this.endingPage += 1;
      this.charT = 0;
    } else {
      this.mode = 'title';
    }
  }

  onKey(key: string): void {
    if (this.mode === 'dialog') {
      if (key === ' ' || key === 'Enter') this.advanceDialog();
      const n = parseInt(key, 10);
      if (this.choices && n >= 1 && n <= this.choices.length) this.pickChoice(n - 1);
      return;
    }
    if (key === 'Tab' || key === 'j' || key === 'J') {
      if (this.mode === 'play') this.mode = 'journal';
      else if (this.mode === 'journal') this.mode = 'play';
      return;
    }
    if (key === 'Escape') {
      if (this.mode === 'journal') this.mode = 'play';
      else if (this.mode === 'play') this.deselect();
      return;
    }
    if ((key === ' ' || key === 'Enter') && this.mode === 'reset' && this.resetT > 1.2) {
      this.startLoop();
      return;
    }
    if ((key === ' ' || key === 'Enter') && this.mode === 'ending') this.endingAdvance();
  }

  onMove(x: number, y: number): void {
    this.mx = x;
    this.my = y;
    this.hover = null;
    this.hoverInv = null;
    if (this.mode !== 'play' && this.mode !== 'skip') return;
    if (y >= 200) {
      const idx = Math.floor((x - 6) / 18);
      if (x >= 6 && idx >= 0 && idx < this.inventory.length) this.hoverInv = this.inventory[idx];
      return;
    }
    this.hover = this.hotspotAt(x, y);
  }

  onWheel(dy: number): void {
    if (this.mode === 'journal') {
      this.journalScroll = Math.max(0, this.journalScroll + dy * 0.3);
    }
  }

  private hotspotAt(x: number, y: number): Hotspot | null {
    const sc = SCENES[this.scene];
    // later-declared hotspots (characters) win ties
    for (let i = sc.hotspots.length - 1; i >= 0; i--) {
      const h = sc.hotspots[i];
      if (h.visible && !h.visible(this)) continue;
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  // ----------------------------------------------------------------- render

  render(): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, W, H);

    switch (this.mode) {
      case 'title':
        this.renderTitle();
        return;
      case 'reset':
        this.renderReset();
        return;
      case 'ending':
        this.renderEnding();
        return;
      default:
        break;
    }

    const sc = SCENES[this.scene];
    sc.draw(ctx, this, this.time);
    this.renderCharacters();
    sc.drawFront?.(ctx, this, this.time);

    if (this.mode === 'journal') {
      this.renderJournal();
      return;
    }

    this.renderHud();
    if (this.mode === 'dialog') this.renderDialog();
    if (this.mode === 'skip') {
      text(this.ctx, '~ time passes ~', W / 2, 60, PAL.pale, 9, 'center');
      text(this.ctx, '(click to stop)', W / 2, 72, PAL.fog, 7, 'center');
    }
    this.renderToasts();
  }

  private renderCharacters(): void {
    const ctx = this.ctx;
    if (this.scene === 'kitchen') {
      if (this.fennState === 'inside') drawFenn(ctx, FENN_KITCHEN.x, FENN_KITCHEN.y, 'sit', 0, false);
      if (this.fennState === 'dozing') {
        drawFenn(ctx, FENN_KITCHEN.x, FENN_KITCHEN.y, 'doze', 0, false);
        if (Math.sin(this.time * 2) > 0) text(ctx, 'z', FENN_KITCHEN.x + 12, FENN_KITCHEN.y - 22, PAL.fog, 7);
      }
    }
    if (this.scene === 'dock' && this.fennState === 'dock') {
      drawFenn(ctx, FENN_DOCK.x, FENN_DOCK.y, 'idle', 0, true);
    }
    const p = this.player;
    const frame = Math.floor(p.animT) % 2;
    drawYou(ctx, p.x, p.y, frame, p.walking, p.flip);
  }

  private renderHud(): void {
    const ctx = this.ctx;
    // clock
    const total = Math.floor(this.loopT);
    const mm = Math.min(59, 50 + Math.floor(total / 60));
    const ss = total % 60;
    const isMidnight = this.loopT >= LOOP_LEN;
    const clockS = isMidnight ? '00:00' : `23:${mm}:${String(ss).padStart(2, '0')}`;
    ctx.fillStyle = 'rgba(11,11,19,0.7)';
    ctx.fillRect(W - 66, 4, 62, 14);
    text(ctx, clockS, W - 8, 8, this.loopT > 540 ? '#e88' : PAL.pale, 8, 'right');
    // night counter
    ctx.fillStyle = 'rgba(11,11,19,0.7)';
    ctx.fillRect(4, 4, 66, 14);
    text(ctx, 'NIGHT ' + roman(this.loop), 8, 8, PAL.mist, 8);

    // bottom bar
    ctx.fillStyle = 'rgba(11,11,19,0.82)';
    ctx.fillRect(0, 199, W, 17);
    for (let i = 0; i < this.inventory.length; i++) {
      const it = this.inventory[i];
      const x = 6 + i * 18;
      if (this.selected === it) {
        ctx.fillStyle = PAL.brass;
        ctx.fillRect(x - 2, 200, 16, 15);
        ctx.fillStyle = PAL.deep;
        ctx.fillRect(x - 1, 201, 14, 13);
      }
      drawIcon(ctx, it, x, 202);
    }
    text(ctx, 'MEMORIES [TAB]', W - 6, 204, PAL.fog, 7, 'right');

    // hover labels
    if (this.hoverInv) {
      text(ctx, ITEM_NAMES[this.hoverInv], this.mx, 190, PAL.pale, 7);
    } else if (this.hover) {
      const label = typeof this.hover.label === 'function' ? this.hover.label(this) : this.hover.label;
      const lx = Math.max(4, Math.min(W - label.length * 5 - 4, this.mx + 6));
      const ly = Math.max(22, this.my - 10);
      ctx.fillStyle = 'rgba(11,11,19,0.75)';
      ctx.fillRect(lx - 2, ly - 2, label.length * 4.3 + 6, 11);
      text(ctx, label, lx, ly, this.selected ? PAL.brass : PAL.pale, 7);
    }

    // selected item follows the cursor
    if (this.selected && this.my < 200) {
      drawIcon(this.ctx, this.selected, this.mx + 4, this.my + 4);
    }
  }

  private renderDialog(): void {
    const ctx = this.ctx;
    if (this.choices) {
      const n = this.choices.length;
      const top = H - 18 - n * 14;
      ctx.fillStyle = 'rgba(11,11,19,0.94)';
      ctx.fillRect(4, top - 8, W - 8, n * 14 + 18);
      ctx.strokeStyle = PAL.slate;
      ctx.strokeRect(4.5, top - 7.5, W - 9, n * 14 + 17);
      for (let i = 0; i < n; i++) {
        const y = top + i * 14;
        const hovered = this.my >= y && this.my < y + 14;
        text(ctx, (i + 1) + '. ' + this.choices[i].label, 14, y + 2, hovered ? PAL.flame : PAL.pale, 8);
      }
      return;
    }
    if (!this.cur) return;
    const line = this.cur.lines[this.lineIdx];
    const shown = line.t.slice(0, Math.floor(this.charT));
    const isNarr = line.s === 'narrator';
    ctx.fillStyle = 'rgba(11,11,19,0.94)';
    ctx.fillRect(4, 146, W - 8, 52);
    ctx.strokeStyle = PAL.slate;
    ctx.strokeRect(4.5, 146.5, W - 9, 51);

    let tx = 14;
    if (!isNarr) {
      ctx.save();
      ctx.translate(10, 152);
      ctx.scale(2, 2);
      drawPortrait(ctx, line.s === 'you' ? 'you' : 'fenn', 0, 0);
      ctx.restore();
      tx = 50;
      const name = line.s === 'you' ? 'EDWIN' : this.knows('martin') ? 'MARTIN' : 'THE STRANGER';
      text(ctx, name, tx, 151, PAL.brass, 7);
    }
    const color = isNarr ? PAL.mist : PAL.pale;
    const lines = wrapText(shown, isNarr ? 82 : 74);
    for (let i = 0; i < lines.length && i < 4; i++) {
      text(ctx, lines[i], tx, (isNarr ? 153 : 161) + i * 10, color, 7);
    }
    if (this.charT >= line.t.length && Math.sin(this.time * 6) > 0) {
      text(ctx, '>', W - 14, 188, PAL.flame, 8);
    }
  }

  private renderJournal(): void {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(8,8,14,0.93)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'WHAT I KEEP', W / 2, 10, PAL.brass, 10, 'center');
    text(ctx, 'NIGHT ' + roman(this.loop) + ' — the stones in my pockets', W / 2, 22, PAL.fog, 7, 'center');

    const known = MEMORY_ORDER.filter((k) => this.knowledge.has(k));
    if (!known.length) {
      text(ctx, 'Nothing yet. Only the rain, and the feeling of having heard it before.', W / 2, 100, PAL.mist, 7, 'center');
    }
    let y = 38 - this.journalScroll;
    for (const k of known) {
      const m = MEMORY_TEXT[k];
      if (y > 26 && y < H - 8) text(ctx, '* ' + m.title, 24, y, PAL.pale, 8);
      y += 11;
      for (const ln of wrapText(m.body, 80)) {
        if (y > 26 && y < H - 8) text(ctx, ln, 32, y, PAL.fog, 7);
        y += 9;
      }
      y += 6;
    }
    const contentH = y + this.journalScroll - 38;
    this.journalScroll = Math.max(0, Math.min(this.journalScroll, Math.max(0, contentH - 160)));
    text(ctx, '[TAB] close   scroll to read', W / 2, H - 10, PAL.fog, 7, 'center');
  }

  private renderToasts(): void {
    let y = 186;
    for (const t of this.toasts) {
      const a = t.age < 0.3 ? t.age / 0.3 : t.age > 2.8 ? Math.max(0, (3.5 - t.age) / 0.7) : 1;
      this.ctx.globalAlpha = a;
      const wpx = t.t.length * 4.3 + 10;
      this.ctx.fillStyle = 'rgba(11,11,19,0.85)';
      this.ctx.fillRect(W / 2 - wpx / 2, y - 2, wpx, 12);
      text(this.ctx, t.t, W / 2, y, PAL.flame, 7, 'center');
      this.ctx.globalAlpha = 1;
      y -= 14;
    }
  }

  private renderTitle(): void {
    const ctx = this.ctx;
    const t = this.time;
    rectFill(ctx, 0, 0, W, H, PAL.deep);
    rectFill(ctx, 0, 130, W, 86, PAL.sea);
    for (let i = 0; i < 14; i++) {
      const wx = (i * 34 + Math.floor(t * 12)) % W;
      rectFill(ctx, wx, 136 + (i % 4) * 14, 16, 1, PAL.seaL);
    }
    // the light itself
    rectFill(ctx, 44, 34, 30, 104, PAL.mist);
    rectFill(ctx, 44, 34, 30, 4, PAL.red);
    rectFill(ctx, 44, 64, 30, 8, PAL.red);
    rectFill(ctx, 44, 98, 30, 8, PAL.red);
    rectFill(ctx, 48, 20, 22, 16, PAL.navy);
    rectFill(ctx, 52, 24, 14, 9, PAL.flame);
    const a = (t * 1.1) % (Math.PI * 2);
    const bx = Math.cos(a) * 260;
    ctx.fillStyle = 'rgba(242,193,78,0.16)';
    ctx.beginPath();
    ctx.moveTo(59, 28);
    ctx.lineTo(59 + bx, 90);
    ctx.lineTo(59 + bx, 150);
    ctx.closePath();
    ctx.fill();
    rectFill(ctx, 30, 130, 60, 12, '#2b2b33');
    // rain
    for (let i = 0; i < 30; i++) {
      const rx = (i * 53 + Math.floor(t * 40) * 7) % W;
      const ry = (i * 71 + Math.floor(t * 40) * 13) % H;
      rectFill(ctx, rx, ry, 1, 4, 'rgba(127,146,173,0.35)');
    }

    text(ctx, 'G R E Y M O O R   L I G H T', W / 2 + 30, 52, PAL.white, 14, 'center');
    text(ctx, 'a ten-minute haunting', W / 2 + 30, 72, PAL.mist, 8, 'center');

    this.titleOptions = [];
    const hasSave = this.loop > 1 || this.knowledge.size > 0;
    let oy = 116;
    const addOpt = (label: string, act: () => void) => {
      this.titleOptions.push({ label, y: oy, act });
      oy += 16;
    };
    if (this.finished) {
      addOpt('BEGIN AGAIN', () => {
        clearPersist();
        this.knowledge.clear();
        this.loop = 1;
        this.finished = false;
        this.startLoop();
      });
    } else if (hasSave) {
      addOpt('CONTINUE — NIGHT ' + roman(this.loop), () => this.startLoop());
      addOpt('START OVER', () => {
        clearPersist();
        this.knowledge.clear();
        this.loop = 1;
        this.startLoop();
      });
    } else {
      addOpt('BEGIN', () => this.startLoop());
    }
    for (const o of this.titleOptions) {
      const hovered = this.my >= o.y - 4 && this.my <= o.y + 10;
      text(ctx, (hovered ? '> ' : '') + o.label, W / 2 + 30, o.y, hovered ? PAL.flame : PAL.pale, 9, 'center');
    }
    if (this.finished) text(ctx, 'the light is out. he is home.', W / 2 + 30, 160, PAL.fog, 7, 'center');
    text(ctx, 'October 9th, 1932. Ten minutes to midnight, every night, forever.', W / 2, 190, PAL.fog, 7, 'center');
    text(ctx, 'click - move & act    TAB - memories    sound on', W / 2, 202, PAL.slate, 7, 'center');
  }

  private renderReset(): void {
    const ctx = this.ctx;
    const t = this.resetT;
    rectFill(ctx, 0, 0, W, H, PAL.ink);
    if (t < 0.7) {
      ctx.globalAlpha = 1 - t / 0.7;
      rectFill(ctx, 0, 0, W, H, PAL.white);
      ctx.globalAlpha = 1;
      return;
    }
    text(ctx, 'OCTOBER 9TH', W / 2, 56, PAL.pale, 12, 'center');
    text(ctx, '23:50', W / 2, 74, PAL.mist, 10, 'center');
    text(ctx, 'NIGHT ' + roman(this.loop), W / 2, 92, PAL.brass, 9, 'center');
    let y = 116;
    if (this.newThisLoop.length) {
      for (const k of this.newThisLoop.slice(0, 5)) {
        text(ctx, '* ' + MEMORY_TEXT[k].title, W / 2, y, PAL.flame, 7, 'center');
        y += 11;
      }
    } else {
      text(ctx, 'nothing new remembered. look closer.', W / 2, y, PAL.fog, 7, 'center');
      y += 11;
    }
    if (t > 1.2 && Math.sin(this.time * 4) > 0) {
      text(ctx, '(wake)', W / 2, 186, PAL.pale, 8, 'center');
    }
  }

  private endingPages(): string[][] {
    return [
      [
        'You take his hand.',
        '',
        'It is an old man\'s hand, rope-scarred and warm, and it does not let go.',
        this.L.lampLit
          ? 'Behind you the lamp turns, white and sure over the strait. Let it. It knows the work.'
          : 'Behind you the tower stands dark, and for the first time in forty years, that is all right.',
      ],
      [
        'The water rises past your boots, and it is not cold.',
        '',
        'It was never cold. That was the story you told yourself,',
        'to keep from following it home.',
        '',
        'Somewhere a bell begins to strike midnight —',
        'and for the first time in forty years, it finishes.',
      ],
      [
        'MORNING. OCTOBER 10TH, 1972.',
        '',
        'The storm has blown itself out. An old man sits at the end',
        'of the landing of a ruined lighthouse, a small dry coat',
        'folded across his knees.',
        '',
        'He stays until the sun is well up. Then he lays two flowers',
        'on the water — one for the keeper, one for the boy —',
        'and rows home with the tide.',
      ],
      [
        'The bell of the CLARA MAY — eleven souls, saved off the',
        'Greymoor shoals in 1932 by a boy with a hand lantern —',
        'hangs in the mainland chapel to this day.',
        '',
        'Years later, when Martin Vale is buried, old and content,',
        'it rings for him.',
        '',
        'It rings twice.',
      ],
      [
        'G R E Y M O O R   L I G H T',
        '',
        'for the keepers',
        '',
        'nights lived: ' + roman(this.loop),
        '',
        'T H E   E N D',
      ],
    ];
  }

  private renderEnding(): void {
    const ctx = this.ctx;
    const pages = this.endingPages();
    const page = pages[this.endingPage];
    const last = this.endingPage === pages.length - 1;
    rectFill(ctx, 0, 0, W, H, PAL.ink);
    if (last) {
      // calm dawn sea under the credits
      rectFill(ctx, 0, 150, W, 66, PAL.sea);
      rectFill(ctx, 0, 150, W, 2, PAL.seaL);
      rectFill(ctx, 0, 0, W, 150, '#1a2030');
      rectFill(ctx, 300, 30, 8, 6, PAL.moon);
    }
    let budget = Math.floor(this.charT);
    let y = Math.floor((H - page.length * 12) / 2);
    for (const lineText of page) {
      const shown = lineText.slice(0, Math.max(0, budget));
      budget -= lineText.length;
      text(ctx, shown, W / 2, y, last ? PAL.pale : PAL.mist, last ? 9 : 8, 'center');
      y += 12;
    }
    if (budget >= 0 && Math.sin(this.time * 4) > 0) {
      text(ctx, last ? '(return to the shore)' : '>', W / 2, H - 16, PAL.fog, 7, 'center');
    }
  }
}

function rectFill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string): void {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
}

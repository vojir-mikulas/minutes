import { Game } from './game';
import './style.css';

const W = 384;
const H = 216;

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
ctx.imageSmoothingEnabled = false;

function fit(): void {
  const scale = Math.max(1, Math.floor(Math.min(window.innerWidth / W, window.innerHeight / H)));
  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
}
fit();
window.addEventListener('resize', fit);

const game = new Game(ctx);

function toLocal(e: MouseEvent): { x: number; y: number } {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * W,
    y: ((e.clientY - r.top) / r.height) * H,
  };
}

canvas.addEventListener('mousemove', (e) => {
  const { x, y } = toLocal(e);
  game.onMove(x, y);
});

canvas.addEventListener('mousedown', (e) => {
  const { x, y } = toLocal(e);
  game.onClick(x, y);
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Tab' || e.key === ' ') e.preventDefault();
  game.onKey(e.key);
});

window.addEventListener(
  'wheel',
  (e) => {
    game.onWheel(e.deltaY);
    e.preventDefault();
  },
  { passive: false },
);

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  game.update(dt);
  game.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

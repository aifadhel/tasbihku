let confettiParticles: ConfettiParticle[] = [];
let confettiCtx: CanvasRenderingContext2D | null = null;
let confettiCanvas: HTMLCanvasElement | null = null;
let animationFrameId: number | null = null;
let resizeController: AbortController | null = null;

const COLORS = [
  '#f44336',
  '#e91e63',
  '#9c27b0',
  '#673ab7',
  '#3f51b5',
  '#2196f3',
  '#03a9f4',
  '#00bcd4',
  '#009688',
  '#4CAF50',
  '#8BC34A',
  '#CDDC39',
  '#FFEB3B',
  '#FFC107',
  '#FF9800',
  '#FF5722'
];

class ConfettiParticle {
  x: number;
  y: number;
  w: number;
  h: number;
  dx: number;
  dy: number;
  color: string;
  tilt: number;
  tiltAngle: number;
  tiltAngleInc: number;

  constructor() {
    this.x = Math.random() * window.innerWidth;
    this.y = Math.random() * window.innerHeight - window.innerHeight;
    this.w = Math.random() * 8 + 5;
    this.h = Math.random() * 5 + 4;
    this.dx = Math.random() * 4 - 2;
    this.dy = Math.random() * 3 + 3;
    this.color = COLORS[Math.floor(Math.random() * COLORS.length)] ?? '#4CAF50';
    this.tilt = Math.floor(Math.random() * 33) - 11;
    this.tiltAngle = 0;
    this.tiltAngleInc = Math.random() * 0.07 + 0.05;
  }

  update(): void {
    this.tiltAngle += this.tiltAngleInc;
    this.y += this.dy;
    this.x += this.dx;
    this.tilt = Math.sin(this.tiltAngle) * 15;
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.beginPath();
    ctx.lineWidth = this.w;
    ctx.strokeStyle = this.color;
    ctx.moveTo(this.x + this.tilt + this.w / 2, this.y);
    ctx.lineTo(this.x + this.tilt, this.y + this.tilt + this.h / 2);
    ctx.stroke();
  }
}

function initCanvas(): void {
  if (confettiCanvas || typeof document === 'undefined') return;
  confettiCanvas = document.createElement('canvas');
  confettiCanvas.style.position = 'fixed';
  confettiCanvas.style.top = '0';
  confettiCanvas.style.left = '0';
  confettiCanvas.style.width = '100vw';
  confettiCanvas.style.height = '100vh';
  confettiCanvas.style.pointerEvents = 'none';
  confettiCanvas.style.zIndex = 'var(--z-toast, 9999)';
  document.body.appendChild(confettiCanvas);
  confettiCtx = confettiCanvas.getContext('2d');
  resizeController?.abort();
  resizeController = typeof AbortController !== 'undefined' ? new AbortController() : null;
  window.addEventListener(
    'resize',
    () => {
      if (confettiCanvas) {
        confettiCanvas.width = window.innerWidth;
        confettiCanvas.height = window.innerHeight;
      }
    },
    resizeController ? { signal: resizeController.signal } : undefined
  );
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}

function render(): void {
  if (!confettiCtx || !confettiCanvas) return;
  confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  let activeParticles = 0;
  for (const p of confettiParticles) {
    p.update();
    p.draw(confettiCtx);
    if (p.y < confettiCanvas.height) activeParticles++;
  }
  if (activeParticles > 0) {
    animationFrameId = requestAnimationFrame(render);
  } else {
    if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
    resizeController?.abort();
    resizeController = null;
    confettiCanvas.parentNode?.removeChild(confettiCanvas);
    confettiCanvas = null;
    confettiCtx = null;
    confettiParticles = [];
  }
}

export function fireConfetti(count = 100): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
  initCanvas();
  for (let i = 0; i < count; i++) confettiParticles.push(new ConfettiParticle());
  if (animationFrameId === null || confettiParticles.length === count) render();
}

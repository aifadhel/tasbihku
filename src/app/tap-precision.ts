export interface PrecisionTapHandlers {
  onPointerDown: (e: PointerEvent) => void;
  onPointerUp: (e: PointerEvent) => void;
  onPointerCancel: (e: PointerEvent) => void;
  onPointerLeave: (e: PointerEvent) => void;
  onClick: (e: MouseEvent) => void;
}

const SYNTHETIC_CLICK_WINDOW_MS = 50;

export function createPrecisionTapHandler(
  onTap: () => void,
  now: () => number = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())
): PrecisionTapHandlers {
  const activePointers = new Set<number>();
  let hasPointerDownSinceClick = false;
  let lastPointerUpAt = Number.NEGATIVE_INFINITY;

  const setPressedAttr = (target: EventTarget | null, pressed: boolean): void => {
    const el = target as HTMLElement | null;
    if (!el) return;
    if (pressed) el.setAttribute?.('data-pressed', '1');
    else el.removeAttribute?.('data-pressed');
  };

  const releasePointer = (e: PointerEvent, recordUp: boolean): void => {
    activePointers.delete(e.pointerId ?? 0);
    if (recordUp) lastPointerUpAt = now();
    if (activePointers.size === 0) setPressedAttr(e.currentTarget, false);
  };

  return {
    onPointerDown(e: PointerEvent): void {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      activePointers.add(e.pointerId ?? 0);
      hasPointerDownSinceClick = true;
      setPressedAttr(e.currentTarget, true);
      onTap();
    },
    onPointerUp(e: PointerEvent): void {
      releasePointer(e, true);
    },
    onPointerCancel(e: PointerEvent): void {
      releasePointer(e, false);
    },
    onPointerLeave(e: PointerEvent): void {
      releasePointer(e, false);
    },
    onClick(e: MouseEvent): void {
      const detail = typeof e.detail === 'number' ? e.detail : 0;
      if (hasPointerDownSinceClick && (detail > 0 || now() - lastPointerUpAt < SYNTHETIC_CLICK_WINDOW_MS)) {
        if (activePointers.size === 0) hasPointerDownSinceClick = false;
        return;
      }
      hasPointerDownSinceClick = false;
      onTap();
    }
  };
}

const activeAnimations = new WeakMap<HTMLElement, Animation>();

export function triggerTapPop(el: HTMLElement | null, milestone = false): void {
  if (!el || typeof el.animate !== 'function') return;
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  activeAnimations.get(el)?.cancel();
  const scale = milestone ? 1.12 : 1.05;
  const duration = milestone ? 240 : 140;
  const anim = el.animate(
    [{ transform: 'scale(1)' }, { transform: `scale(${scale})`, offset: 0.4 }, { transform: 'scale(1)' }],
    { duration, easing: 'cubic-bezier(0.2, 0, 0, 1)' }
  );
  activeAnimations.set(el, anim);
}

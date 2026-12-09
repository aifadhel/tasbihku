import { describe, expect, it, vi } from 'vitest';
import { createPrecisionTapHandler } from '../../src/app/tap-precision.js';

function makeBtn(): {
  attrs: Record<string, string>;
  setAttribute: (k: string, v: string) => void;
  removeAttribute: (k: string) => void;
} {
  const attrs: Record<string, string> = {};
  return {
    attrs,
    setAttribute: (k, v) => {
      attrs[k] = v;
    },
    removeAttribute: (k) => {
      delete attrs[k];
    }
  };
}

describe('createPrecisionTapHandler', () => {
  it('registers every rapid tap 1:1 on pointerdown and suppresses trailing browser clicks', () => {
    let t = 100;
    const onTap = vi.fn();
    const btn = makeBtn();
    const h = createPrecisionTapHandler(onTap, () => t);

    for (let i = 1; i <= 25; i++) {
      t += 15;
      h.onPointerDown({ pointerType: 'touch', pointerId: i, button: 0, currentTarget: btn } as unknown as PointerEvent);
      expect(btn.attrs['data-pressed']).toBe('1');
      t += 10;
      h.onPointerUp({ pointerType: 'touch', pointerId: i, currentTarget: btn } as unknown as PointerEvent);
      expect(btn.attrs['data-pressed']).toBeUndefined();
      h.onClick({ detail: 1, currentTarget: btn } as unknown as MouseEvent);
    }

    expect(onTap).toHaveBeenCalledTimes(25);
  });

  it('counts alternating overlapping two-thumb touch taps without dropping or double-counting', () => {
    let t = 500;
    const onTap = vi.fn();
    const btn = makeBtn();
    const h = createPrecisionTapHandler(onTap, () => t);

    h.onPointerDown({ pointerType: 'touch', pointerId: 1, button: 0, currentTarget: btn } as unknown as PointerEvent);
    t += 20;
    h.onPointerDown({ pointerType: 'touch', pointerId: 2, button: 0, currentTarget: btn } as unknown as PointerEvent);
    t += 15;
    h.onPointerUp({ pointerType: 'touch', pointerId: 1, currentTarget: btn } as unknown as PointerEvent);
    expect(btn.attrs['data-pressed']).toBe('1');
    t += 15;
    h.onPointerUp({ pointerType: 'touch', pointerId: 2, currentTarget: btn } as unknown as PointerEvent);
    expect(btn.attrs['data-pressed']).toBeUndefined();
    h.onClick({ detail: 1, currentTarget: btn } as unknown as MouseEvent);

    expect(onTap).toHaveBeenCalledTimes(2);
  });

  it('does not double-count when a user holds the button for 3 seconds before releasing', () => {
    let t = 1000;
    const onTap = vi.fn();
    const btn = makeBtn();
    const h = createPrecisionTapHandler(onTap, () => t);

    h.onPointerDown({ pointerType: 'touch', pointerId: 1, button: 0, currentTarget: btn } as unknown as PointerEvent);
    t += 3000;
    h.onPointerUp({ pointerType: 'touch', pointerId: 1, currentTarget: btn } as unknown as PointerEvent);
    t += 5;
    h.onClick({ detail: 1, currentTarget: btn } as unknown as MouseEvent);

    expect(onTap).toHaveBeenCalledTimes(1);
  });

  it('ignores non-primary mouse buttons and still supports keyboard / programmatic click fallback', () => {
    let t = 100;
    const onTap = vi.fn();
    const btn = makeBtn();
    const h = createPrecisionTapHandler(onTap, () => t);

    h.onPointerDown({ pointerType: 'mouse', pointerId: 1, button: 2, currentTarget: btn } as unknown as PointerEvent);
    expect(onTap).toHaveBeenCalledTimes(0);

    // Keyboard / screen-reader click (detail === 0, no prior pointerdown)
    h.onClick({ detail: 0, currentTarget: btn } as unknown as MouseEvent);
    expect(onTap).toHaveBeenCalledTimes(1);

    // Pointer press that drifts off (no click), then later keyboard click
    h.onPointerDown({ pointerType: 'touch', pointerId: 2, button: 0, currentTarget: btn } as unknown as PointerEvent);
    h.onPointerLeave({ pointerType: 'touch', pointerId: 2, currentTarget: btn } as unknown as PointerEvent);
    t += 200;
    h.onClick({ detail: 0, currentTarget: btn } as unknown as MouseEvent);
    expect(onTap).toHaveBeenCalledTimes(3);
  });
});

import { saveState, state } from '../../shared/store.js';
import { bumpHabitsRender } from './habits-ui.store.js';
import type { HabitItem, RoutineSectionKey } from './habits-ui.types.js';

export function reorderHabitByDrop(
  draggedId: string,
  targetSection: RoutineSectionKey,
  beforeCardId: string | null
): void {
  const active = state.habits.filter((h) => !h.archived) as HabitItem[];
  const archived = state.habits.filter((h) => h.archived) as HabitItem[];
  const draggedIdx = active.findIndex((h) => h.id === draggedId);
  if (draggedIdx === -1) return;
  const [dragged] = active.splice(draggedIdx, 1);
  if (!dragged) return;

  dragged.routineSection = targetSection;

  if (beforeCardId) {
    const targetIdx = active.findIndex((h) => h.id === beforeCardId);
    if (targetIdx !== -1) {
      active.splice(targetIdx, 0, dragged);
    } else {
      active.push(dragged);
    }
  } else {
    let lastInSection = -1;
    active.forEach((h, i) => {
      if ((h.routineSection || 'anytime') === targetSection) lastInSection = i;
    });
    if (lastInSection !== -1) active.splice(lastInSection + 1, 0, dragged);
    else active.push(dragged);
  }

  state.habits = [...active, ...archived];
  saveState();
  bumpHabitsRender();
}

export function findDropTargetBeforeId(sectionEl: Element, clientY: number, draggedId: string): string | null {
  const cards = Array.from(sectionEl.querySelectorAll('.habit-card')) as HTMLElement[];
  let closestOffset = Number.NEGATIVE_INFINITY;
  let beforeId: string | null = null;
  for (const child of cards) {
    if (child.dataset.id === draggedId) continue;
    const box = child.getBoundingClientRect();
    const offset = clientY - box.top - box.height / 2;
    if (offset < 0 && offset > closestOffset) {
      closestOffset = offset;
      beforeId = child.dataset.id ?? null;
    }
  }
  return beforeId;
}

export function startTouchDrag(e: TouchEvent, cardEl: HTMLElement, habitId: string): void {
  const touch = e.touches[0];
  if (!touch || typeof document === 'undefined') return;
  e.preventDefault();

  const clone = cardEl.cloneNode(true) as HTMLElement;
  const rect = cardEl.getBoundingClientRect();
  clone.style.cssText = `position:fixed;z-index:9999;width:${cardEl.offsetWidth}px;opacity:0.9;box-shadow:0 10px 20px rgba(0,0,0,0.3);pointer-events:none;left:${rect.left}px;top:${touch.clientY - cardEl.offsetHeight / 2}px;`;
  document.body.appendChild(clone);
  cardEl.style.opacity = '0.25';
  cardEl.classList.add('dragging');

  let lastX = touch.clientX;
  let lastY = touch.clientY;

  const onMove = (ev: TouchEvent): void => {
    const t = ev.touches[0];
    if (!t) return;
    ev.preventDefault();
    lastX = t.clientX;
    lastY = t.clientY;
    clone.style.top = `${t.clientY - cardEl.offsetHeight / 2}px`;
  };

  const cleanup = (): void => {
    window.removeEventListener('touchmove', onMove);
    window.removeEventListener('touchend', onEnd);
    window.removeEventListener('touchcancel', onCancel);
    clone.remove();
    cardEl.style.opacity = '1';
    cardEl.classList.remove('dragging');
  };

  const onCancel = (): void => cleanup();

  const onEnd = (): void => {
    cleanup();
    const elUnder = document.elementFromPoint(lastX, lastY);
    const sectionEl = elUnder?.closest('.routine-section-content') as HTMLElement | null;
    if (!sectionEl) return;
    const secKey = (sectionEl.dataset.section || 'anytime') as RoutineSectionKey;
    const beforeId = findDropTargetBeforeId(sectionEl, lastY, habitId);
    reorderHabitByDrop(habitId, secKey, beforeId);
  };

  window.addEventListener('touchmove', onMove, { passive: false });
  window.addEventListener('touchend', onEnd, { once: true });
  window.addEventListener('touchcancel', onCancel, { once: true });
}

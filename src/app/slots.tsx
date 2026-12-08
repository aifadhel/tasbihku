import { signal } from '@preact/signals';
import { type ComponentChildren, render, type VNode } from 'preact';
import { FeatureErrorBoundary } from './error-boundary.js';
import { getFocusTrigger, syncModalFocus } from './modal-focus.js';
import { initSheetGestures } from './sheet-gestures.js';

export interface ModalStackEntry {
  id: string;
  closeFn: (fromPopstate?: boolean) => void;
  trigger?: HTMLElement | null;
}
export type SlotRenderer = () => VNode | ComponentChildren;

interface SlotEntry {
  id: number;
  order: number;
  render: SlotRenderer;
}

export const pageHooks: Record<string, () => void> = {};
export const activeModalStack: ModalStackEntry[] = [];
const capabilities = new Map<string, unknown>();
const slotRegistry = new Map<string, SlotEntry[]>();
const slotVersion = signal(0);
let nextSlotEntryId = 1;
let internalHistoryStack: string[] = [];
let pendingModalSwap = false;
let pendingModalTrigger: HTMLElement | null = null;
let pendingModalBackCount = 0;
const mountedSlotContainers = new WeakSet<HTMLElement>();

export function registerSlot(name: string, renderer: SlotRenderer, order = 0): () => void {
  const list = slotRegistry.get(name) ?? [];
  const existing = list.find((item) => item.render === renderer);
  if (!existing) {
    list.push({ id: nextSlotEntryId++, order, render: renderer });
    list.sort((a, b) => a.order - b.order || a.id - b.id);
    slotRegistry.set(name, list);
    slotVersion.value += 1;
  }
  return () => {
    const current = slotRegistry.get(name);
    const idx = current?.findIndex((item) => item.render === renderer) ?? -1;
    if (current && idx !== -1) {
      current.splice(idx, 1);
      slotVersion.value += 1;
    }
  };
}

export function Slot({ name, fallback = null }: { name: string; fallback?: ComponentChildren }): VNode {
  void slotVersion.value;
  const entries = slotRegistry.get(name);
  if (!entries || entries.length === 0) return <>{fallback}</>;
  return (
    <>
      {entries.map((entry) => (
        <FeatureErrorBoundary key={`${name}-${entry.id}`} featureSlot={name}>
          {entry.render()}
        </FeatureErrorBoundary>
      ))}
    </>
  );
}

export function mountSlotRoot(containerId: string, node: VNode, markManaged = false): void {
  if (typeof document === 'undefined') return;
  const container = document.getElementById(containerId);
  if (!container || mountedSlotContainers.has(container)) return;
  mountedSlotContainers.add(container);
  if (markManaged) container.setAttribute('data-preact-managed', 'true');
  render(node, container);
}

export function mountShellSlots(): void {
  mountSlotRoot('dashboard-shell-header', <Slot name="app-nav" />);
  mountSlotRoot('tasbih-counter-root', <Slot name="dashboard-tasbih" />, true);
  mountSlotRoot('habit-dashboard-view', <Slot name="dashboard-habit" />);
  mountSlotRoot('streak-badge-root', <Slot name="streak-badge" />);
  mountSlotRoot('stacking-toast-container', <Slot name="stacking-toasts" />);
  mountSlotRoot('page-menu', <Slot name="page-shell" />);
  mountSlotRoot('page-player', <Slot name="player-view" />);
  mountSlotRoot('page-editor', <Slot name="editor-view" />);
  mountSlotRoot('page-stats', <Slot name="stats-view" />);
  mountSlotRoot('page-about', <Slot name="about-view" />);
  mountSlotRoot(
    'app-modals-root',
    <>
      <Slot name="modal" />
      <Slot name="modal-top" />
    </>
  );
  syncAppInert();
  initSheetGestures(() => activeModalStack.at(-1));
}

function syncAppInert(returnFocus?: HTMLElement | null): void {
  const app = typeof document !== 'undefined' ? document.getElementById('app') : null;
  if (app) (app as HTMLElement & { inert: boolean }).inert = activeModalStack.length > 0 || pendingModalSwap;
  syncModalFocus(pendingModalSwap ? undefined : activeModalStack.at(-1)?.id, returnFocus);
}

export function resetModalStack(): void {
  activeModalStack.length = 0;
  pendingModalSwap = false;
  pendingModalTrigger = null;
  pendingModalBackCount = 0;
  syncAppInert();
}

export function registerCapability<T>(name: string, api: T): void {
  capabilities.set(name, api);
}

export function useCapability<T = unknown>(name: string): T | null {
  return (capabilities.get(name) as T | undefined) ?? null;
}

export function getInternalHistoryStack(): string[] {
  return internalHistoryStack;
}

export function resetInternalHistoryStack(): void {
  internalHistoryStack = [];
}

export function registerPageHook(pageId: string, fn: () => void): void {
  pageHooks[pageId] = fn;
}

export function runPageHook(pageId: string): void {
  const hook = pageHooks[pageId];
  if (typeof hook === 'function') hook();
}

export function registerModalOpen(modalId: string, closeFn: (fromPopstate?: boolean) => void): void {
  if (activeModalStack.some((m) => m.id === modalId)) return;
  const replacing = pendingModalSwap;
  activeModalStack.push({ id: modalId, closeFn, trigger: replacing ? pendingModalTrigger : getFocusTrigger() });
  pendingModalSwap = false;
  pendingModalTrigger = null;
  syncAppInert();
  if (typeof history === 'undefined') return;
  const url =
    typeof window !== 'undefined' && window.location ? window.location.href || window.location.pathname || '' : '';
  const pageId = typeof document !== 'undefined' ? document.querySelector('.page.active')?.id : undefined;
  const entry = pageId ? { modal: modalId, pageId } : { modal: modalId };
  const writeEntry = (replacing && history.replaceState) || history.pushState;
  writeEntry?.call(history, entry, '', url);
}

export function swapModal(fromModalId: string): void {
  const idx = activeModalStack.findIndex((m) => m.id === fromModalId);
  if (idx !== -1) {
    const [entry] = activeModalStack.splice(idx, 1);
    pendingModalSwap = true;
    pendingModalTrigger = entry?.trigger ?? null;
    syncAppInert();
  }
}

function popModalHistoryEntry(): void {
  if (typeof history !== 'undefined' && typeof history.back === 'function') {
    pendingModalBackCount += 1;
    history.back();
  }
}

export function registerModalClose(modalId: string, fromPopstate = false): void {
  const idx = activeModalStack.findIndex((m) => m.id === modalId);
  if (idx === -1) return;
  const wasTop = idx === activeModalStack.length - 1;
  const [entry] = activeModalStack.splice(idx, 1);
  syncAppInert(wasTop ? entry?.trigger : null);
  if (!fromPopstate) popModalHistoryEntry();
}

export function consumePendingModalBack(): boolean {
  if (pendingModalBackCount <= 0) return false;
  pendingModalBackCount -= 1;
  return true;
}

export function consumePendingModalSwap(): boolean {
  if (!pendingModalSwap) return false;
  pendingModalSwap = false;
  const returnFocus = pendingModalTrigger;
  pendingModalTrigger = null;
  syncAppInert(returnFocus);
  return true;
}

export function commitPendingModalSwap(): void {
  if (consumePendingModalSwap()) popModalHistoryEntry();
}

export function hasActiveModals(): boolean {
  return activeModalStack.length > 0;
}

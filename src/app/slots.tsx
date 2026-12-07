import { signal } from '@preact/signals';
import { type ComponentChildren, render, type VNode } from 'preact';
import { FeatureErrorBoundary } from './error-boundary.js';

/**
 * Centralized page hook registry, declarative Slot registry, history stack, and active modal stack.
 */
export interface ModalStackEntry {
  id: string;
  closeFn: (fromPopstate?: boolean) => void;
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
    if (!current) return;
    const idx = current.findIndex((item) => item.render === renderer);
    if (idx !== -1) {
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
}

function syncAppInert(): void {
  const app = typeof document !== 'undefined' ? document.getElementById('app') : null;
  if (app) (app as HTMLElement & { inert: boolean }).inert = activeModalStack.length > 0 || pendingModalSwap;
}

export function resetModalStack(): void {
  activeModalStack.length = 0;
  pendingModalSwap = false;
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
  activeModalStack.push({ id: modalId, closeFn });
  syncAppInert();
  if (typeof history !== 'undefined') {
    const currentUrl =
      typeof window !== 'undefined' && window.location ? window.location.href || window.location.pathname || '' : '';
    if (pendingModalSwap && typeof history.replaceState === 'function') {
      pendingModalSwap = false;
      history.replaceState({ modal: modalId }, '', currentUrl);
    } else if (typeof history.pushState === 'function') {
      pendingModalSwap = false;
      history.pushState({ modal: modalId }, '', currentUrl);
    }
  }
}

export function swapModal(fromModalId: string): void {
  const idx = activeModalStack.findIndex((m) => m.id === fromModalId);
  if (idx !== -1) {
    activeModalStack.splice(idx, 1);
    pendingModalSwap = true;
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
  if (idx !== -1) {
    activeModalStack.splice(idx, 1);
    syncAppInert();
    if (!fromPopstate) popModalHistoryEntry();
  }
}

export function consumePendingModalBack(): boolean {
  if (pendingModalBackCount <= 0) return false;
  pendingModalBackCount -= 1;
  return true;
}

export function consumePendingModalSwap(): boolean {
  if (!pendingModalSwap) return false;
  pendingModalSwap = false;
  return true;
}

export function commitPendingModalSwap(): void {
  if (!pendingModalSwap) return;
  pendingModalSwap = false;
  syncAppInert();
  popModalHistoryEntry();
}

export function hasActiveModals(): boolean {
  return activeModalStack.length > 0;
}

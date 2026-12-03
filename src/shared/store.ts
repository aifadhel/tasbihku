import { batch, type Signal, signal } from '@preact/signals-core';
import { type AppState, DEFAULT_STATE } from './state-defaults.js';
import { hydratePersistedStore, performPersistedSave } from './store-persistence.js';

export type { AppState } from './state-defaults.js';
export { batch, DEFAULT_STATE };

export type StateSignals = { [K in keyof Required<AppState>]: Signal<AppState[K]> };
type SubscriberSpec = string | string[] | ((s: AppState, changedKeys: string[]) => void);
interface SubscriberEntry {
  spec: SubscriberSpec;
  callback?: (s: AppState) => void;
}

const rawState: Record<string, unknown> = { ...DEFAULT_STATE };
const signalMap: Record<string, Signal<unknown>> = {};
const touchedCollections = new Set<string>();
for (const key of Object.keys(DEFAULT_STATE)) {
  signalMap[key] = signal(rawState[key]);
}
export const stateSignals = signalMap as unknown as StateSignals;

const subscribers = new Set<SubscriberEntry>();
let saveStateTimeout: ReturnType<typeof setTimeout> | null = null;

function syncSignalKey(key: string): void {
  const cell = signalMap[key];
  if (!cell) return;
  const val = rawState[key];
  if (Array.isArray(val)) {
    cell.value = [...val];
  } else {
    cell.value = val && typeof val === 'object' ? { ...(val as Record<string, unknown>) } : val;
  }
}

function notifySubscribers(changedKeys: string[]): void {
  if (changedKeys.length === 0) return;
  batch(() => {
    for (const key of changedKeys) syncSignalKey(key);
  });
  for (const sub of subscribers) {
    if (typeof sub.spec === 'function') {
      sub.spec(state, changedKeys);
    } else if (typeof sub.callback === 'function') {
      const keysToWatch = Array.isArray(sub.spec) ? sub.spec : [sub.spec];
      if (keysToWatch.some((k) => changedKeys.includes(k))) {
        sub.callback(state);
      }
    }
  }
}

function flushTouchedCollections(): void {
  if (touchedCollections.size === 0) return;
  const keys = Array.from(touchedCollections);
  touchedCollections.clear();
  notifySubscribers(keys);
}

const runSave = (): Promise<void> => performPersistedSave(rawState, () => syncSignalKey('activityLog'));

function scheduleSave(): void {
  if (saveStateTimeout !== null) clearTimeout(saveStateTimeout);
  saveStateTimeout = setTimeout(() => {
    saveStateTimeout = null;
    void runSave();
  }, 300);
}

export function saveState(): void {
  flushTouchedCollections();
  scheduleSave();
}

export function saveStateImmediate(): void {
  flushTouchedCollections();
  if (saveStateTimeout !== null) clearTimeout(saveStateTimeout);
  saveStateTimeout = null;
  void runSave();
}

const stateFacade: Record<string, unknown> = {};
for (const key of Object.keys(DEFAULT_STATE)) {
  Object.defineProperty(stateFacade, key, {
    enumerable: true,
    configurable: true,
    get() {
      const val = rawState[key];
      if (val !== null && typeof val === 'object') {
        touchedCollections.add(key);
      }
      return val;
    },
    set(val: unknown) {
      if (rawState[key] !== val) {
        rawState[key] = val;
        touchedCollections.delete(key);
        notifySubscribers([key]);
        scheduleSave();
      }
    }
  });
}
export const state = stateFacade as unknown as AppState;

function replaceRawState(next: Record<string, unknown>): void {
  touchedCollections.clear();
  for (const key of Object.keys(rawState)) {
    if (!(key in next)) delete rawState[key];
  }
  Object.assign(rawState, next);
}

export async function loadState(): Promise<void> {
  await hydratePersistedStore(DEFAULT_STATE as unknown as Record<string, unknown>, replaceRawState, () =>
    notifySubscribers(Object.keys(rawState))
  );
  notifySubscribers(Object.keys(rawState));
}

export function getState(): AppState {
  return structuredClone(rawState) as unknown as AppState;
}

export function updateState(updates: Partial<AppState> & Record<string, unknown>, immediateSave = false): void {
  const changedKeys: string[] = [];
  for (const key of Object.keys(updates)) {
    if (JSON.stringify(rawState[key]) !== JSON.stringify(updates[key])) {
      rawState[key] = updates[key];
      touchedCollections.delete(key);
      changedKeys.push(key);
    }
  }
  if (changedKeys.length > 0) {
    notifySubscribers(changedKeys);
    immediateSave ? saveStateImmediate() : scheduleSave();
  }
}

export function subscribe(listenerSpec: SubscriberSpec, callback?: (s: AppState) => void): () => void {
  const subscriber: SubscriberEntry = { spec: listenerSpec, callback };
  subscribers.add(subscriber);
  return () => subscribers.delete(subscriber);
}

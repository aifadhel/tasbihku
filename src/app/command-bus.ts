/**
 * Lightweight command and event bus with middleware intercept, aliases, and ring-capped undo.
 */
export interface CommandRegistry {
  [cmdId: string]: unknown;
}

export type CommandHandler = (payload?: unknown) => unknown;
export type CommandUndoHandler = (payload?: unknown, result?: unknown) => void | Promise<void>;
export type EventListenerFn = (detail?: unknown) => void;
export type LazyCommandLoader = (cmdId: string) => Promise<boolean>;

export interface CommandMiddleware {
  intercept?: (id: string, payload: unknown) => boolean | Promise<boolean>;
  before?: (id: string, payload: unknown) => void | Promise<void>;
  after?: (id: string, payload: unknown, result: unknown) => void | Promise<void>;
}

interface CommandEntry {
  handler: CommandHandler;
  undo?: CommandUndoHandler;
}

interface UndoRecord {
  id: string;
  payload: unknown;
  result: unknown;
  undo: CommandUndoHandler;
}

const MAX_UNDO_HISTORY = 20;
const commandEntries = new Map<string, CommandEntry>();
const commandAliases = new Map<string, string>();
const eventListeners = new Map<string, Set<EventListenerFn>>();
const middlewares = new Set<CommandMiddleware>();
const undoStack: UndoRecord[] = [];
let lazyCommandLoader: LazyCommandLoader | null = null;

function resolveCommandId(id: string): string {
  let curr = id;
  for (let i = 0; i < 4; i++) {
    const next = commandAliases.get(curr);
    if (!next || next === curr) break;
    curr = next;
  }
  return curr;
}

export function setLazyCommandLoader(loaderFn: LazyCommandLoader | null): void {
  lazyCommandLoader = loaderFn;
}

export function useCommandMiddleware(middleware: CommandMiddleware): () => void {
  middlewares.add(middleware);
  return () => {
    middlewares.delete(middleware);
  };
}

export function registerCommandAlias(alias: string, targetId: string): () => void {
  commandAliases.set(alias, targetId);
  return () => {
    if (commandAliases.get(alias) === targetId) commandAliases.delete(alias);
  };
}

export function registerCommand(
  id: string,
  handler: CommandHandler,
  options?: { undo?: CommandUndoHandler }
): () => void {
  const entry: CommandEntry = { handler, undo: options?.undo };
  commandEntries.set(id, entry);
  return () => {
    if (commandEntries.get(id) === entry) commandEntries.delete(id);
  };
}

export function hasCommand(id: string): boolean {
  return commandEntries.has(resolveCommandId(id));
}

export function getRegisteredCommands(): string[] {
  return Array.from(commandEntries.keys()).sort();
}

export async function dispatch(id: string, payload?: unknown): Promise<unknown> {
  const targetId = resolveCommandId(id);
  if (!commandEntries.has(targetId) && typeof lazyCommandLoader === 'function') {
    await lazyCommandLoader(targetId);
  }
  const entry = commandEntries.get(targetId);
  if (!entry) throw new Error(`Unknown command: ${id}`);

  for (const mw of middlewares) {
    if (mw.intercept && (await mw.intercept(targetId, payload)) === false) return undefined;
  }
  for (const mw of middlewares) {
    if (mw.before) await mw.before(targetId, payload);
  }
  const result = await entry.handler(payload);
  if (entry.undo) {
    undoStack.push({ id: targetId, payload, result, undo: entry.undo });
    if (undoStack.length > MAX_UNDO_HISTORY) undoStack.shift();
  }
  for (const mw of middlewares) {
    if (mw.after) await mw.after(targetId, payload, result);
  }
  return result;
}

export async function undoLastCommand(): Promise<boolean> {
  const rec = undoStack.pop();
  if (!rec) return false;
  await rec.undo(rec.payload, rec.result);
  return true;
}

export function clearUndoHistory(): void {
  undoStack.length = 0;
}

export function onEvent(topic: string, listener: EventListenerFn): () => void {
  let set = eventListeners.get(topic);
  if (!set) {
    set = new Set<EventListenerFn>();
    eventListeners.set(topic, set);
  }
  set.add(listener);
  return () => {
    eventListeners.get(topic)?.delete(listener);
  };
}

export function emitEvent(topic: string, detail?: unknown): void {
  const set = eventListeners.get(topic);
  if (!set) return;
  for (const listener of set) listener(detail);
}

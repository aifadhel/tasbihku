export const SYNC_CHANNEL_NAME = 'tasbihku_state_sync';

let syncChannel: BroadcastChannel | null = null;
const tabInstanceId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export function notifyCrossTabSync(): void {
  if (!syncChannel) return;
  try {
    syncChannel.postMessage({ type: 'state-updated', sender: tabInstanceId });
  } catch {
    // Ignore closed channel errors
  }
}

export function initCrossTabSync(onExternalUpdate: () => void): void {
  if (typeof BroadcastChannel === 'undefined' || syncChannel) return;
  syncChannel = new BroadcastChannel(SYNC_CHANNEL_NAME);
  syncChannel.addEventListener('message', (event: MessageEvent<{ type?: string; sender?: string }>) => {
    if (!event.data || event.data.sender === tabInstanceId) return;
    if (event.data.type === 'state-updated' && typeof onExternalUpdate === 'function') {
      onExternalUpdate();
    }
  });
}

export function getRoutineCollapsed(section: string): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    return localStorage.getItem(`collapsed_routine_${section}`) === 'true';
  } catch {
    return false;
  }
}

export function setRoutineCollapsed(section: string, collapsed: boolean): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(`collapsed_routine_${section}`, collapsed ? 'true' : 'false');
  } catch {
    // Ignore quota errors
  }
}

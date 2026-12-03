import { dispatch } from '../../app/command-bus.js';
import { t } from '../../shared/i18n.js';
import { state } from '../../shared/store.js';
import { habitForm } from './habits-ui.store.js';
import { getHabitReps, getHabitsCore, type HabitItem } from './habits-ui.types.js';

let lastReminderCheckMinute = -1;
let reminderTimerId: ReturnType<typeof setInterval> | null = null;

function notifyModal(titleKey: string, msgKey: string): void {
  dispatch('ui:show-modal', { title: t(titleKey), message: t(msgKey), isAlert: true }).catch(() => {});
}

export function requestNotificationPermission(
  onGranted: (() => void) | null = null,
  onDenied: (() => void) | null = null
): void {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    notifyModal('modal_notif_unsupported_title', 'modal_notif_unsupported_msg');
    if (onDenied) onDenied();
    return;
  }
  if (Notification.permission === 'default') {
    void Notification.requestPermission().then((perm) => {
      if (perm === 'granted') {
        if (onGranted) onGranted();
      } else {
        notifyModal('modal_notif_denied_title', 'modal_notif_denied_msg');
        if (onDenied) onDenied();
      }
    });
  } else if (Notification.permission === 'denied') {
    notifyModal('modal_notif_blocked_title', 'modal_notif_blocked_msg');
    if (onDenied) onDenied();
  } else if (Notification.permission === 'granted' && onGranted) {
    onGranted();
  }
}

export function requestNotificationPermissionAndRegister(): void {
  requestNotificationPermission(null, () => {
    habitForm.value = { ...habitForm.value, reminderEnabled: false };
  });
}

type AppNotificationOptions = NotificationOptions & { vibrate?: number[]; renotify?: boolean };

const NOTIFICATION_ICON = './notification-icon.png';
const NOTIFICATION_BADGE = './notification-badge.png';

function showAppNotification(title: string, options: AppNotificationOptions): void {
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.ready.then((reg) => reg.showNotification(title, options)).catch(() => {});
  } else {
    new Notification(title, options);
  }
}

export function triggerNotification(habit: HabitItem): void {
  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') return;
  showAppNotification('Ingat Kebiasaan Baik!', {
    body: t('notif_habit_reminder', { name: habit.name }),
    icon: NOTIFICATION_ICON,
    badge: NOTIFICATION_BADGE,
    vibrate: [200, 100, 200],
    tag: `reminder-${habit.id}`,
    renotify: true,
    data: { habitId: habit.id }
  });
}

export function triggerDzikirNotification(type: 'pagi' | 'petang'): void {
  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') return;
  const title = type === 'pagi' ? t('notif_time_pagi') : t('notif_time_petang');
  const body =
    type === 'pagi'
      ? 'Sudah masuk waktu pagi, yuk luangkan waktu sejenak untuk berdzikir.'
      : 'Sudah masuk waktu petang, yuk luangkan waktu sejenak untuk berdzikir.';
  showAppNotification(title, {
    body,
    icon: NOTIFICATION_ICON,
    badge: NOTIFICATION_BADGE,
    vibrate: [300, 100, 300],
    tag: `dzikir-${type}`,
    renotify: true,
    data: { type: `dzikir-${type}` }
  });
}

export function triggerTimerNotification(): void {
  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') return;
  showAppNotification(t('notif_time_up'), {
    body: 'Waktu timer telah habis. Alhamdulillah!',
    icon: NOTIFICATION_ICON,
    badge: NOTIFICATION_BADGE,
    vibrate: [500, 200, 500],
    tag: 'timer-finished',
    renotify: true,
    data: { type: 'timer-finished' }
  });
}

export function initRemindersTimer(): void {
  if (reminderTimerId !== null) return;
  reminderTimerId = setInterval(() => {
    const core = getHabitsCore();
    if (!core) return;
    const now = new Date();
    const min = now.getMinutes();
    if (min === lastReminderCheckMinute) return;
    lastReminderCheckMinute = min;
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
    const todayStr = core.getLocalDateString();

    for (const rawHabit of state.habits) {
      const habit = rawHabit as HabitItem;
      if (habit.reminderEnabled && !habit.archived && habit.reminderTime === timeStr) {
        const reps = getHabitReps(habit.id);
        if (!reps[todayStr] && core.isHabitScheduledOnDate(habit, todayStr)) {
          triggerNotification(habit);
        }
      }
    }
    if (state.pagiReminderEnabled && state.pagiReminderTime === timeStr) triggerDzikirNotification('pagi');
    if (state.petangReminderEnabled && state.petangReminderTime === timeStr) triggerDzikirNotification('petang');
  }, 30000);
}

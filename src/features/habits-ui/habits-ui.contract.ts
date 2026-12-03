// @feature habits-ui | domain: habits | slots: dashboard-habit,streak-badge,stacking-toasts,stats-view,modal | cmds: habits:render,habits:render-stats,habits:update-streak,habits:open-modal,habits:close-modal,habits:save-modal,habits:delete-modal,habits:archive-modal,habits:toggle-schedule-days,habits:toggle-numerical,habits:update-weekly-label,habits:open-detail,habits:close-detail,habits:refresh-detail,habits:calendar-prev,habits:calendar-next,habits:open-log,habits:close-log,habits:save-log,habits:skip-log,habits:notify-timer,habits:request-notif,habits:init-reminders | summary: Habit list, routine sections, modals, calendar, reminders, and lazy charts
import { defineFeature } from '@/app/define-feature';

declare module '@/app/command-bus' {
  interface CommandRegistry {
    'habits:render': undefined;
    'habits:render-stats': undefined;
    'habits:update-streak': undefined;
    'habits:open-modal': { mode?: 'new' | 'edit'; arg?: 'new' | 'edit'; habitId?: string | null };
    'habits:close-modal': undefined;
    'habits:save-modal': undefined;
    'habits:delete-modal': undefined;
    'habits:archive-modal': undefined;
    'habits:toggle-schedule-days': { value?: string } | string;
    'habits:toggle-numerical': { checked?: boolean } | boolean;
    'habits:update-weekly-label': { value?: string | number } | string | number;
    'habits:open-detail': { habitId?: string; arg?: string } | string;
    'habits:close-detail': undefined;
    'habits:refresh-detail': undefined;
    'habits:calendar-prev': undefined;
    'habits:calendar-next': undefined;
    'habits:open-log': { habitId?: string; dateStr?: string };
    'habits:close-log': undefined;
    'habits:save-log': undefined;
    'habits:skip-log': undefined;
    'habits:notify-timer': undefined;
    'habits:request-notif': { onGranted?: (() => void) | null; onDenied?: (() => void) | null };
    'habits:init-reminders': undefined;
  }
}

const CMDS =
  'habits:render habits:render-stats habits:update-streak habits:open-modal habits:close-modal habits:save-modal habits:delete-modal habits:archive-modal habits:toggle-schedule-days habits:toggle-numerical habits:update-weekly-label habits:open-detail habits:close-detail habits:refresh-detail habits:calendar-prev habits:calendar-next habits:open-log habits:close-log habits:save-log habits:skip-log habits:notify-timer habits:request-notif habits:init-reminders'.split(
    ' '
  );

export const featureManifest = defineFeature({
  id: 'habits-ui',
  domain: 'habits',
  slots: ['dashboard-habit', 'streak-badge', 'stacking-toasts', 'stats-view', 'modal'],
  cmds: CMDS,
  enabled: true,
  boot: true,
  order: 40,
  settings: () => import('./habits-ui.schema.js'),
  load: () => import('./habits-ui.feature.js')
});

// @feature settings-shell | domain: settings | slots: page-shell,app-nav,settings-panel,about-view,modal-top | cmds: ui:show-modal,ui:close-modal,ui:update-reset-btn,settings:show-page,settings:go-back,settings:switch-app-mode,settings:switch-dashboard-mode,settings:set-language,settings:toggle-wakelock,settings:toggle-oled,settings:toggle-sound,settings:toggle-vibration,settings:set-vibration-interval,settings:set-arabic-size,settings:toggle-pagi-reminder,settings:set-pagi-time,settings:toggle-petang-reminder,settings:set-petang-time,settings:export-data,settings:trigger-import,settings:import-data,settings:update-username,settings:init-ui,settings:handle-routing,settings:check-update,settings:install-app,settings:dismiss-install | summary: SPA router, modal stack dialogs, theme/sound/vibration/font settings, app/dashboard modes, and JSON backup

import { defineFeature } from '@/app/define-feature.js';

declare module '@/app/command-bus' {
  interface CommandRegistry {
    'ui:show-modal': {
      title?: string;
      message?: string;
      onYes?: (() => void) | null;
      isAlert?: boolean;
      onNo?: (() => void) | null;
    };
    'ui:close-modal': undefined;
    'ui:update-reset-btn': undefined;
    'settings:show-page': { pageId?: string; arg?: string; pushToHistory?: boolean } | string;
    'settings:go-back': { fallback?: string; arg?: string } | string;
    'settings:switch-app-mode': { mode?: string; arg?: string; save?: boolean } | string;
    'settings:switch-dashboard-mode': { mode?: string; arg?: string } | string;
    'settings:set-language': { arg?: string; value?: string; language?: string } | string;
    'settings:toggle-wakelock': { checked?: boolean } | boolean;
    'settings:toggle-oled': { checked?: boolean } | boolean;
    'settings:toggle-sound': { checked?: boolean } | boolean;
    'settings:toggle-vibration': { checked?: boolean } | boolean;
    'settings:set-vibration-interval': { value?: string | number; arg?: string | number } | string | number;
    'settings:set-arabic-size': { value?: string | number; arg?: string | number } | string | number;
    'settings:toggle-pagi-reminder': { checked?: boolean } | boolean;
    'settings:set-pagi-time': { value?: string; arg?: string } | string;
    'settings:toggle-petang-reminder': { checked?: boolean } | boolean;
    'settings:set-petang-time': { value?: string; arg?: string } | string;
    'settings:export-data': undefined;
    'settings:trigger-import': undefined;
    'settings:import-data': { file?: File };
    'settings:update-username': { value?: string };
    'settings:init-ui': undefined;
    'settings:handle-routing': undefined;
    'settings:check-update': undefined;
    'settings:install-app': undefined;
    'settings:dismiss-install': undefined;
  }
}

const CMDS =
  'ui:show-modal ui:close-modal ui:update-reset-btn settings:show-page settings:go-back settings:switch-app-mode settings:switch-dashboard-mode settings:set-language settings:toggle-wakelock settings:toggle-oled settings:toggle-sound settings:toggle-vibration settings:set-vibration-interval settings:set-arabic-size settings:toggle-pagi-reminder settings:set-pagi-time settings:toggle-petang-reminder settings:set-petang-time settings:export-data settings:trigger-import settings:import-data settings:update-username settings:init-ui settings:handle-routing settings:check-update settings:install-app settings:dismiss-install'.split(
    ' '
  );

export const featureManifest = defineFeature({
  id: 'settings-shell',
  domain: 'settings',
  slots: ['page-shell', 'app-nav', 'settings-panel', 'about-view', 'modal-top'],
  cmds: CMDS,
  enabled: true,
  boot: true,
  order: 10,
  settings: () => import('./settings-shell.schema.js'),
  load: () => import('./settings-shell.feature.js')
});

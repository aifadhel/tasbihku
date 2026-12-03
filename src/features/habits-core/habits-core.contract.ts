// @feature habits-core | domain: habits | slots: none | cmds: habits:track-activity,habits:check-linked,habits:refresh-cache,habits:export-csv | summary: Pure habit dates, streaks, EMA strength, and CSV export
import { defineFeature } from '@/app/define-feature';

declare module '@/app/command-bus' {
  interface CommandRegistry {
    'habits:track-activity': undefined;
    'habits:check-linked': { linkedId?: string; notifyStacking?: boolean } | string;
    'habits:refresh-cache': undefined;
    'habits:export-csv': { habitId?: string; arg?: string } | string;
  }
}

export const featureManifest = defineFeature({
  id: 'habits-core',
  domain: 'habits',
  slots: [],
  cmds: ['habits:track-activity', 'habits:check-linked', 'habits:refresh-cache', 'habits:export-csv'],
  enabled: true,
  boot: true,
  order: 20,
  load: () => import('./habits-core.feature.js')
});

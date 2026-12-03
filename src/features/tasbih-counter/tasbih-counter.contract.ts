// @feature tasbih-counter | domain: tasbih | slots: dashboard-tasbih,modal | cmds: tasbih:dashboard-main,tasbih:dashboard-reset,tasbih:double-tap,tasbih:increment,tasbih:reset,tasbih:prompt-count,tasbih:prompt-target,tasbih:number-close,tasbih:number-apply,tasbih:stopwatch-toggle,tasbih:stopwatch-stop,tasbih:stopwatch-reset,tasbih:stopwatch-ui,tasbih:timer-toggle,tasbih:timer-stop,tasbih:timer-reset,tasbih:timer-ui,tasbih:timer-preset,tasbih:prompt-timer,tasbih:timer-modal-close,tasbih:timer-modal-apply | summary: Free counter, target limit, stopwatch, and countdown timer
import { defineFeature } from '@/app/define-feature';

declare module '@/app/command-bus' {
  interface CommandRegistry {
    'tasbih:dashboard-main': undefined;
    'tasbih:dashboard-reset': undefined;
    'tasbih:double-tap': undefined;
    'tasbih:increment': undefined;
    'tasbih:reset': undefined;
    'tasbih:prompt-count': undefined;
    'tasbih:prompt-target': undefined;
    'tasbih:number-close': undefined;
    'tasbih:number-apply': { value?: string } | undefined;
    'tasbih:stopwatch-toggle': undefined;
    'tasbih:stopwatch-stop': undefined;
    'tasbih:stopwatch-reset': undefined;
    'tasbih:stopwatch-ui': undefined;
    'tasbih:timer-toggle': undefined;
    'tasbih:timer-stop': undefined;
    'tasbih:timer-reset': undefined;
    'tasbih:timer-ui': undefined;
    'tasbih:timer-preset': { arg?: string | number } | number;
    'tasbih:prompt-timer': undefined;
    'tasbih:timer-modal-close': undefined;
    'tasbih:timer-modal-apply': { minutes?: string; seconds?: string } | undefined;
  }
}

const CMDS =
  'tasbih:dashboard-main tasbih:dashboard-reset tasbih:double-tap tasbih:increment tasbih:reset tasbih:prompt-count tasbih:prompt-target tasbih:number-close tasbih:number-apply tasbih:stopwatch-toggle tasbih:stopwatch-stop tasbih:stopwatch-reset tasbih:stopwatch-ui tasbih:timer-toggle tasbih:timer-stop tasbih:timer-reset tasbih:timer-ui tasbih:timer-preset tasbih:prompt-timer tasbih:timer-modal-close tasbih:timer-modal-apply'.split(
    ' '
  );

export const featureManifest = defineFeature({
  id: 'tasbih-counter',
  domain: 'tasbih',
  slots: ['dashboard-tasbih', 'modal'],
  cmds: CMDS,
  enabled: true,
  boot: true,
  order: 30,
  settings: () => import('./tasbih-counter.schema.js'),
  load: () => import('./tasbih-counter.feature.js')
});

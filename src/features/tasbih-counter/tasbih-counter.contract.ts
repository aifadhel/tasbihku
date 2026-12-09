// @feature tasbih-counter | domain: tasbih | slots: dashboard-tasbih,modal | cmds: tasbih:dashboard-main,tasbih:dashboard-reset,tasbih:double-tap,tasbih:increment,tasbih:reset,tasbih:prompt-count,tasbih:prompt-target,tasbih:number-close,tasbih:number-apply | summary: Free dhikr counter and target limit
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
  }
}

const CMDS =
  'tasbih:dashboard-main tasbih:dashboard-reset tasbih:double-tap tasbih:increment tasbih:reset tasbih:prompt-count tasbih:prompt-target tasbih:number-close tasbih:number-apply'.split(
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

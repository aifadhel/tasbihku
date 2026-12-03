// @feature dzikir-guided | domain: dzikir | slots: player-view | cmds: dzikir:start-player,dzikir:get-session,dzikir:player-update,dzikir:player-increment,dzikir:player-undo,dzikir:player-next,dzikir:player-reset,dzikir:player-back | summary: Guided wirid, morning and evening dzikir datasets and player
import { defineFeature } from '@/app/define-feature';

declare module '@/app/command-bus' {
  interface CommandRegistry {
    'dzikir:start-player': { type?: string; arg?: string; id?: string | number | null; arg2?: string | null } | string;
    'dzikir:get-session': { type?: string; id?: string | number | null };
    'dzikir:player-update': undefined;
    'dzikir:player-increment': undefined;
    'dzikir:player-undo': undefined;
    'dzikir:player-next': undefined;
    'dzikir:player-reset': undefined;
    'dzikir:player-back': undefined;
  }
}

export const featureManifest = defineFeature({
  id: 'dzikir-guided',
  domain: 'dzikir',
  slots: ['player-view'],
  cmds: [
    'dzikir:start-player',
    'dzikir:get-session',
    'dzikir:player-update',
    'dzikir:player-increment',
    'dzikir:player-undo',
    'dzikir:player-next',
    'dzikir:player-reset',
    'dzikir:player-back'
  ],
  enabled: true,
  boot: false,
  order: 50,
  preload: () => import('./dzikir-guided.feature.js'),
  load: () => import('./dzikir-guided.feature.js')
});

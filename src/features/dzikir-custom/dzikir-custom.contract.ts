// @feature dzikir-custom | domain: dzikir | slots: menu-custom,editor-view,modal | cmds: dzikir:render-custom-list,dzikir:open-editor,dzikir:editor-add-page,dzikir:editor-save,dzikir:editor-restore,dzikir:open-library,dzikir:close-library,dzikir:filter-library,dzikir:open-custom-azkar,dzikir:close-custom-azkar,dzikir:save-custom-azkar,dzikir:share,dzikir:close-share,dzikir:copy-share-link,dzikir:copy-share-code,dzikir:open-receive,dzikir:close-receive,dzikir:receive-back,dzikir:receive-preview,dzikir:receive-save,dzikir:handle-deeplink,dzikir:handle-share-target,dzikir:open-ai,dzikir:close-ai,dzikir:ai-update-prompt,dzikir:ai-copy-prompt,dzikir:ai-accept | summary: Custom dzikir list, editor, azkar library, AI prompt, and share codec

import { defineFeature } from '@/app/define-feature.js';

declare module '@/app/command-bus' {
  interface CommandRegistry {
    'dzikir:render-custom-list': undefined;
    'dzikir:open-editor': { type?: string; arg?: string; id?: string | number; arg2?: string | number } | string;
    'dzikir:editor-add-page': undefined;
    'dzikir:editor-save': undefined;
    'dzikir:editor-restore': undefined;
    'dzikir:open-library': undefined;
    'dzikir:close-library': undefined;
    'dzikir:filter-library': { value?: string } | string;
    'dzikir:open-custom-azkar': undefined;
    'dzikir:close-custom-azkar': undefined;
    'dzikir:save-custom-azkar': undefined;
    'dzikir:share': { id?: string | number; arg?: string | number; pageIndex?: number } | string | number;
    'dzikir:close-share': undefined;
    'dzikir:copy-share-link': undefined;
    'dzikir:copy-share-code': undefined;
    'dzikir:open-receive': undefined;
    'dzikir:close-receive': undefined;
    'dzikir:receive-back': undefined;
    'dzikir:receive-preview': undefined;
    'dzikir:receive-save': undefined;
    'dzikir:handle-deeplink': { token?: string } | string;
    'dzikir:handle-share-target': undefined;
    'dzikir:open-ai': undefined;
    'dzikir:close-ai': undefined;
    'dzikir:ai-update-prompt': undefined;
    'dzikir:ai-copy-prompt': undefined;
    'dzikir:ai-accept': undefined;
  }
}

const CMDS =
  'dzikir:render-custom-list dzikir:open-editor dzikir:editor-add-page dzikir:editor-save dzikir:editor-restore dzikir:open-library dzikir:close-library dzikir:filter-library dzikir:open-custom-azkar dzikir:close-custom-azkar dzikir:save-custom-azkar dzikir:share dzikir:close-share dzikir:copy-share-link dzikir:copy-share-code dzikir:open-receive dzikir:close-receive dzikir:receive-back dzikir:receive-preview dzikir:receive-save dzikir:handle-deeplink dzikir:handle-share-target dzikir:open-ai dzikir:close-ai dzikir:ai-update-prompt dzikir:ai-copy-prompt dzikir:ai-accept'.split(
    ' '
  );

export const featureManifest = defineFeature({
  id: 'dzikir-custom',
  domain: 'dzikir',
  slots: ['menu-custom', 'editor-view', 'modal'],
  cmds: CMDS,
  enabled: true,
  boot: false,
  order: 60,
  preload: () => import('./dzikir-custom.feature.js'),
  load: () => import('./dzikir-custom.feature.js')
});

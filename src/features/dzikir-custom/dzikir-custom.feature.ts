import { registerCommand } from '../../app/command-bus.js';
import { applyTranslations, registerTranslations } from '../../shared/i18n.js';
import aiI18n from './dzikir-ai.i18n.json';
import customI18n from './dzikir-custom.i18n.json';
import { renderCustomList } from './dzikir-list.ui.js';
import receiveI18n from './dzikir-receive.i18n.json';
import shareI18n from './dzikir-share.i18n.json';

const loadEditor = () => import('./dzikir-editor.ui.js');
const loadLibrary = () => import('./dzikir-library.ui.js');
const loadShareUi = () => import('./dzikir-share.ui.js');
const loadShareLogic = () => import('./dzikir-share.logic.js');
const loadReceiveLogic = () => import('./dzikir-receive.logic.js');
const loadShareTarget = () => import('./dzikir-share-target.js');
let aiMod: typeof import('./dzikir-ai.ui.js') | null = null;
async function withAi<T>(fn: (m: typeof import('./dzikir-ai.ui.js')) => T): Promise<T> {
  if (!aiMod) aiMod = await import('./dzikir-ai.ui.js');
  return fn(aiMod);
}

interface CmdPayload {
  type?: string;
  arg?: string;
  id?: string | number;
  arg2?: string | number;
  pageIndex?: number;
  value?: string;
  token?: string;
}

const asObj = (p: unknown): CmdPayload => (p && typeof p === 'object' ? (p as CmdPayload) : {});

export function initFeature(): void {
  registerTranslations(customI18n);
  registerTranslations(aiI18n);
  registerTranslations(shareI18n);
  registerTranslations(receiveI18n);
  applyTranslations();
  renderCustomList();
  registerCommand('dzikir:render-custom-list', renderCustomList);
  registerCommand('dzikir:open-editor', async (raw) => {
    const p = asObj(raw);
    const type = p.type ?? p.arg ?? (typeof raw === 'string' ? raw : 'new');
    await (await loadEditor()).openEditor(type, p.id ?? p.arg2 ?? null);
  });
  registerCommand('dzikir:editor-add-page', async () => (await loadEditor()).addEditorPage());
  registerCommand('dzikir:editor-save', async () => (await loadEditor()).saveEditorSession());
  registerCommand('dzikir:editor-restore', async () => (await loadEditor()).confirmRestoreGuided());
  registerCommand('dzikir:open-library', async () => (await loadLibrary()).showLibraryModal());
  registerCommand('dzikir:close-library', async () => (await loadLibrary()).closeLibraryModal(false));
  registerCommand('dzikir:filter-library', async (raw) => {
    const q = asObj(raw).value ?? (typeof raw === 'string' ? raw : '');
    (await loadLibrary()).filterLibrary(q);
  });
  registerCommand('dzikir:open-custom-azkar', async () => (await loadLibrary()).openCustomAzkarModal());
  registerCommand('dzikir:close-custom-azkar', async () => (await loadLibrary()).closeCustomAzkarModal(false));
  registerCommand('dzikir:save-custom-azkar', async () => (await loadLibrary()).saveCustomAzkar());
  registerCommand('dzikir:share', async (raw) => {
    const p = asObj(raw);
    const id = p.id ?? p.arg ?? (typeof raw === 'string' || typeof raw === 'number' ? raw : '');
    const pageIndex = typeof p.pageIndex === 'number' ? p.pageIndex : 0;
    const [ui, logic] = await Promise.all([loadShareUi(), loadShareLogic()]);
    ui.mountDzikirShareModals();
    await logic.shareCustomDzikir(id, pageIndex);
  });
  registerCommand('dzikir:close-share', async () => (await loadShareLogic()).closeShareDzikirModal(false));
  registerCommand('dzikir:copy-share-link', async () => (await loadShareLogic()).copyShareLink());
  registerCommand('dzikir:copy-share-code', async () => (await loadShareLogic()).copyShareCode());
  registerCommand('dzikir:open-receive', async () => {
    const [ui, logic] = await Promise.all([loadShareUi(), loadReceiveLogic()]);
    ui.mountDzikirShareModals();
    logic.openReceiveDzikirModal();
  });
  registerCommand('dzikir:close-receive', async () => (await loadReceiveLogic()).closeReceiveDzikirModal(false));
  registerCommand('dzikir:receive-back', async () => (await loadReceiveLogic()).backToReceiveInput());
  registerCommand('dzikir:receive-preview', async () => (await loadReceiveLogic()).previewDzikirFromInput());
  registerCommand('dzikir:receive-save', async () => (await loadReceiveLogic()).confirmSaveReceivedDzikir());
  registerCommand('dzikir:handle-deeplink', async (raw) => {
    const token = asObj(raw).token ?? (typeof raw === 'string' ? raw : '');
    const [ui, logic] = await Promise.all([loadShareUi(), loadReceiveLogic()]);
    ui.mountDzikirShareModals();
    return logic.handleSharedDzikirDeepLink(token);
  });
  registerCommand('dzikir:handle-share-target', async () => {
    const [ui, target] = await Promise.all([loadShareUi(), loadShareTarget()]);
    ui.mountDzikirShareModals();
    return target.handleShareTargetInbox();
  });
  registerCommand('dzikir:open-ai', () => withAi((m) => m.openAiDzikirModal()));
  registerCommand('dzikir:close-ai', () => withAi((m) => m.closeAiDzikirModal(false)));
  registerCommand('dzikir:ai-update-prompt', () => withAi((m) => m.updateAiPromptPreview()));
  registerCommand('dzikir:ai-copy-prompt', () => withAi((m) => m.copyAiPrompt()));
  registerCommand('dzikir:ai-accept', () => withAi((m) => m.acceptAiResponse()));
}

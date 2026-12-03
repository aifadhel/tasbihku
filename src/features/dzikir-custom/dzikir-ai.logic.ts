import { ports } from '../../app/ports.js';
import { registerModalClose, registerModalOpen } from '../../app/slots.js';
import { registerTranslations, t } from '../../shared/i18n.js';
import { state } from '../../shared/store.js';
import { type AiParseResult, buildAiDhikrPrompt, parseAndValidateAiResponse } from './dzikir-ai-prompt.js';
import { aiModalState, type EditorSessionState } from './dzikir-custom.store.js';
import { getEditorSession, openEditor, replaceOrAppendEditorPages } from './dzikir-editor.logic.js';

registerTranslations({
  id: {
    ai_toast_prompt_copied: 'Prompt disalin. Tempel ke chatbot AI pilihan Anda.',
    ai_toast_accepted: '{count} halaman dzikir diterima ke editor.',
    ai_err_empty_request: 'Masukkan permintaan doa atau dzikir terlebih dahulu.',
    ai_err_empty_response: 'Tempel jawaban dari chat AI terlebih dahulu.',
    ai_err_invalid_json: 'Format JSON TasbihKu tidak ditemukan pada jawaban AI.',
    ai_err_unverified: 'AI menyatakan dalil belum dapat diverifikasi',
    ai_err_missing_reference: 'Halaman #{page} tidak mencantumkan dalil/referensi sahih.',
    ai_err_invalid_format: 'Struktur dzikir tidak valid atau masih kosong.'
  },
  en: {
    ai_toast_prompt_copied: 'Prompt copied. Paste it into your AI chat.',
    ai_toast_accepted: '{count} dhikr page(s) accepted into editor.',
    ai_err_empty_request: 'Please enter your dhikr request first.',
    ai_err_empty_response: 'Please paste the AI chat response first.',
    ai_err_invalid_json: 'Valid TasbihKu JSON was not found in the AI response.',
    ai_err_unverified: 'AI could not verify an authentic source',
    ai_err_missing_reference: 'Page #{page} is missing an authentic source reference.',
    ai_err_invalid_format: 'Invalid or empty dhikr structure.'
  }
});

function setFeedback(message = '', tone: 'error' | 'success' = 'error'): void {
  aiModalState.value = { ...aiModalState.value, feedback: message, feedbackTone: tone };
}

export function updateAiPromptPreview(nextRequest?: string, nextLang?: 'id' | 'en'): string {
  const cur = aiModalState.value;
  const request = nextRequest !== undefined ? nextRequest : cur.request;
  const lang = nextLang ?? cur.lang;
  const promptPreview = buildAiDhikrPrompt(request, lang);
  aiModalState.value = { ...cur, request, lang, promptPreview, feedback: '' };
  return promptPreview;
}

export function openAiDzikirModal(): void {
  const lang: 'id' | 'en' = state.language === 'en' ? 'en' : 'id';
  aiModalState.value = {
    open: true,
    openSeq: aiModalState.value.openSeq + 1,
    request: '',
    lang,
    promptPreview: '',
    responseText: '',
    feedback: '',
    feedbackTone: 'error'
  };
  registerModalOpen('ai-dzikir-modal', closeAiDzikirModal);
}

export function closeAiDzikirModal(fromPopstate = false): void {
  aiModalState.value = { ...aiModalState.value, open: false, feedback: '' };
  registerModalClose('ai-dzikir-modal', fromPopstate);
}

export async function copyAiPrompt(): Promise<boolean> {
  const cur = aiModalState.peek();
  const req = cur.request.trim();
  if (!req) {
    const msg = t('ai_err_empty_request');
    setFeedback(msg, 'error');
    void ports.notify.toast(msg);
    if (typeof document !== 'undefined') {
      const reqEl = document.getElementById('ai-dhikr-request') as HTMLInputElement | null;
      reqEl?.focus?.();
    }
    return false;
  }

  const prompt = buildAiDhikrPrompt(req, cur.lang);
  aiModalState.value = { ...cur, promptPreview: prompt };

  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(prompt);
    } else if (typeof document !== 'undefined' && typeof document.execCommand === 'function') {
      const previewEl = document.getElementById('ai-dhikr-prompt-preview') as HTMLTextAreaElement | null;
      previewEl?.select?.();
      document.execCommand('copy');
    }
  } catch (_) {
    if (typeof document !== 'undefined' && typeof document.execCommand === 'function') {
      const previewEl = document.getElementById('ai-dhikr-prompt-preview') as HTMLTextAreaElement | null;
      previewEl?.select?.();
      document.execCommand('copy');
    }
  }

  const okMsg = t('ai_toast_prompt_copied');
  setFeedback(okMsg, 'success');
  void ports.notify.toast(okMsg);
  return true;
}

function formatAcceptError(res: Extract<AiParseResult, { ok: false }>): string {
  if (res.code === 'empty') return t('ai_err_empty_response');
  if (res.code === 'invalid_json') return t('ai_err_invalid_json');
  if (res.code === 'unverified') {
    const base = t('ai_err_unverified');
    return res.reason ? `${base}: ${res.reason}` : base;
  }
  if (res.code === 'missing_reference') {
    return t('ai_err_missing_reference', { page: (res.pageIndex ?? 0) + 1 });
  }
  return t('ai_err_invalid_format');
}

function isBlankInitialSession(session: EditorSessionState | null): boolean {
  if (!session || session.name.trim()) return false;
  if (!Array.isArray(session.pages) || session.pages.length !== 1) return false;
  const p = session.pages[0];
  if (!p) return false;
  const hasTrans = Boolean(p.translation.id.trim() || p.translation.en.trim());
  const ref = p.reference;
  const hasRef =
    ref && typeof ref === 'object' ? Boolean(ref.id?.trim() || ref.en?.trim()) : Boolean(ref && String(ref).trim());
  return !p.arabic && !p.latin && !hasTrans && !hasRef;
}

export async function acceptAiResponse(explicitRaw?: string): Promise<boolean> {
  const raw = explicitRaw !== undefined ? explicitRaw : aiModalState.peek().responseText;
  const res = parseAndValidateAiResponse(raw);
  if (!res.ok) {
    const msg = formatAcceptError(res);
    setFeedback(msg, 'error');
    void ports.notify.toast(msg);
    return false;
  }

  let session = getEditorSession();
  if (!session) {
    await openEditor('new');
    session = getEditorSession();
  }

  const baseId = Date.now();
  const freshPages = res.data.pages.map((p, idx) => ({
    id: baseId + idx + 1,
    arabic: p.arabic,
    latin: p.latin,
    translation: p.translation,
    reference: p.reference,
    target: p.target
  }));

  replaceOrAppendEditorPages(res.data.name, freshPages, isBlankInitialSession(session));
  closeAiDzikirModal(false);
  void ports.notify.toast(t('ai_toast_accepted', { count: freshPages.length }));
  return true;
}

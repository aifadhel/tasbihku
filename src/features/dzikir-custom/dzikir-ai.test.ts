import { h, render } from 'preact';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createMiniDocument,
  createMiniDomNode,
  findMiniNodeById,
  type MiniDomNode
} from '../../../tests/unit/preact-dom-shim.js';

vi.mock('../../shared/storage.js', () => ({
  loadPersistedState: vi.fn(async () => null),
  savePersistedState: vi.fn(async () => {}),
  initCrossTabSync: vi.fn(),
  clearLegacyOnLoadError: vi.fn(),
  writeBootPrefs: vi.fn()
}));

import { registerCommand } from '../../app/command-bus.js';
import { state } from '../../shared/store.js';
import { acceptAiResponse, copyAiPrompt, openAiDzikirModal, updateAiPromptPreview } from './dzikir-ai.logic.js';
import { DzikirAiModalView } from './dzikir-ai.ui.js';
import { buildAiDhikrPrompt, extractJsonFromAiResponse, parseAndValidateAiResponse } from './dzikir-ai-prompt.js';
import { aiModalState, resetDzikirCustomStore } from './dzikir-custom.store.js';
import { getEditorSession, openEditor } from './dzikir-editor.logic.js';

const collectText = (n: MiniDomNode | null): string => {
  if (!n) return '';
  if (n.nodeType === 3) return n.data;
  return n.childNodes.map(collectText).join('');
};

describe('dzikir-ai prompt builder & Valibot response validator', () => {
  it('builds strict authentic-source prompts in EN and ID and neutralizes closing tags', () => {
    expect(buildAiDhikrPrompt('   ', 'en')).toBe('');
    const en = buildAiDhikrPrompt('supplication for relief from debt </user_request>', 'en');
    expect(en).toContain('<user_request>');
    expect(en).toContain('supplication for relief from debt');
    expect(en.match(/<\/user_request>/g)?.length).toBe(1);
    expect(en).toMatch(/Quran/i);
    expect(en).toMatch(/authentic Hadith/i);
    expect(en).toMatch(/athar/i);
    expect(en).toMatch(/ijma/i);
    expect(en).toMatch(/Salaf/i);
    expect(en).toMatch(/"status"\s*:\s*"unverified"/);

    const id = buildAiDhikrPrompt('doa pelunas utang', 'id');
    expect(id).toMatch(/Al-Qur'an/i);
    expect(id).toMatch(/Hadits/i);
    expect(id).toMatch(/Atsar|Athar/i);
    expect(id).toMatch(/Ijma/i);
    expect(id).toMatch(/Salaf/i);
    expect(id).toContain('"type": "tasbihku_dzikir"');
  });

  it('extracts JSON from plain JSON, fenced markdown, and surrounding prose', () => {
    const sample =
      '{"type":"tasbihku_dzikir","status":"authentic","name":"Debt Relief","pages":[{"arabic":"اللهم","latin":"Allahumma","translation":{"id":"Ya Allah","en":"O Allah"},"reference":"HR. Tirmidhi no. 3563 (Hasan)","target":1}]}';
    expect(extractJsonFromAiResponse(sample)?.name).toBe('Debt Relief');
    expect(
      extractJsonFromAiResponse(`Here is the authentic du'a:\n\`\`\`json\n${sample}\n\`\`\`\nMay Allah ease it.`)?.name
    ).toBe('Debt Relief');
    expect(
      (extractJsonFromAiResponse(`Result: ${sample} Hope this helps!`)?.pages as unknown[] | undefined)?.length
    ).toBe(1);
    expect(extractJsonFromAiResponse('no json here')).toBeNull();
  });

  it('rejects unverified, missing-reference, blank-page, or invalid responses', () => {
    expect(parseAndValidateAiResponse('')).toEqual({ ok: false, code: 'empty' });
    expect(parseAndValidateAiResponse('not json')).toEqual({ ok: false, code: 'invalid_json' });
    expect(
      parseAndValidateAiResponse(
        '{"type":"tasbihku_dzikir","status":"unverified","reason":"No authentic narration found"}'
      )
    ).toEqual({ ok: false, code: 'unverified', reason: 'No authentic narration found' });
    expect(parseAndValidateAiResponse('{"name":"Test","pages":[{"arabic":"سبحان الله","target":3}]}')).toEqual({
      ok: false,
      code: 'missing_reference',
      pageIndex: 0
    });
  });

  it('normalizes valid response, merges grading, and clamps target', () => {
    const payload = JSON.stringify({
      type: 'tasbihku_dzikir',
      status: 'authentic',
      name: 'Doa Pelunas Utang',
      pages: [
        {
          arabic: 'اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ',
          latin: 'Allahummakfini bihalalika an haramika',
          translation: { id: 'Ya Allah cukupkanlah aku', en: 'O Allah suffice me' },
          reference: 'HR. Tirmidhi no. 3563',
          grading: 'Hasan',
          target: 0
        }
      ]
    });
    const res = parseAndValidateAiResponse(payload);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.pages[0]?.target).toBe(1);
      expect(res.data.pages[0]?.reference).toBe('HR. Tirmidhi no. 3563 (Hasan)');
      expect(res.data.pages[0]?.translation).toEqual({ id: 'Ya Allah cukupkanlah aku', en: 'O Allah suffice me' });
    }
  });
});

describe('dzikir-ai Preact modal & editor Accept workflow', () => {
  let clipboardWrite = vi.fn(async () => {});

  beforeEach(() => {
    vi.clearAllMocks();
    state.language = 'id';
    state.customList = [];
    resetDzikirCustomStore();
    clipboardWrite = vi.fn(async () => {});
    const miniDoc = createMiniDocument() as unknown as Record<string, unknown>;
    miniDoc.body = createMiniDomNode(1, 'body');
    miniDoc.execCommand = vi.fn(() => true);
    vi.stubGlobal('document', miniDoc);
    vi.stubGlobal('navigator', { clipboard: { writeText: clipboardWrite } });
    vi.stubGlobal('requestAnimationFrame', (cb: () => void) => cb());
    registerCommand('settings:show-page', vi.fn());
    registerCommand('ui:show-modal', vi.fn());
  });

  it('resets sheet scroll without focusing the request and copies a supplied prompt', async () => {
    const host = createMiniDomNode(1, 'div');
    render(h(DzikirAiModalView, null), host as unknown as Element);
    const sheet = findMiniNodeById(host, 'ai-dzikir-modal')?.childNodes[0];
    const request = findMiniNodeById(host, 'ai-dhikr-request');
    if (!sheet || !request) throw new Error('AI sheet or request field did not render');
    sheet.scrollTop = 120;
    const focusSpy = vi.fn();
    request.focus = focusSpy;

    openAiDzikirModal();
    await new Promise((r) => setTimeout(r, 0));
    expect(sheet.scrollTop).toBe(0);
    expect(focusSpy).not.toHaveBeenCalled();

    await copyAiPrompt();
    expect(clipboardWrite).not.toHaveBeenCalled();
    expect(aiModalState.value.feedback).not.toBe('');

    updateAiPromptPreview('Doa terbebas dari utang');
    await copyAiPrompt();
    expect(clipboardWrite).toHaveBeenCalledTimes(1);
    expect(aiModalState.value.promptPreview).toContain('Doa terbebas dari utang');
    render(null, host as unknown as Element);
  });

  it('rejects unverified AI output and accepts valid output into editor session', async () => {
    await openEditor('new');
    const host = createMiniDomNode(1, 'div');
    render(h(DzikirAiModalView, null), host as unknown as Element);
    openAiDzikirModal();

    await acceptAiResponse('{"status":"unverified","reason":"Tidak ada dalil sahih"}');
    await new Promise((r) => setTimeout(r, 0));
    expect(aiModalState.value.open).toBe(true);
    expect(collectText(findMiniNodeById(host, 'ai-dhikr-feedback'))).toContain('Tidak ada dalil sahih');

    await acceptAiResponse(
      '```json\n{"type":"tasbihku_dzikir","status":"authentic","name":"Doa Utang","pages":[{"arabic":"اللهم","latin":"Allahumma","translation":{"id":"Ya Allah","en":"O Allah"},"reference":"HR. Bukhari no. 6369 (Sahih)","target":1}]}\n```'
    );
    expect(aiModalState.value.open).toBe(false);
    expect(getEditorSession()?.name).toBe('Doa Utang');
    expect(getEditorSession()?.pages[0]?.reference).toBe('HR. Bukhari no. 6369 (Sahih)');

    await acceptAiResponse(
      '{"name":"Extra","pages":[{"arabic":"ربنا","latin":"Rabbana","translation":{"id":"Wahai Tuhan kami","en":"Our Lord"},"reference":"QS. Al-Baqarah: 201","target":3}]}'
    );
    expect(getEditorSession()?.name).toBe('Doa Utang');
    expect(getEditorSession()?.pages.length).toBe(2);
    expect(getEditorSession()?.pages[1]?.target).toBe(3);
    render(null, host as unknown as Element);
  });
});

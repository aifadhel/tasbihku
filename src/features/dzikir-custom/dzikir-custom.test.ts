import { h, render } from 'preact';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMiniDocument, createMiniDomNode, type MiniDomNode } from '../../../tests/unit/preact-dom-shim.js';

vi.mock('../../shared/storage.js', () => ({
  loadPersistedState: vi.fn(async () => null),
  savePersistedState: vi.fn(async () => {}),
  initCrossTabSync: vi.fn(),
  clearLegacyOnLoadError: vi.fn(),
  writeBootPrefs: vi.fn()
}));

import { registerCommand } from '../../app/command-bus.js';
import { state } from '../../shared/store.js';
import { resetDzikirCustomStore } from './dzikir-custom.store.js';
import { confirmRestoreGuided, openEditor, saveEditorSession, setEditorSessionName } from './dzikir-editor.logic.js';
import { CustomDzikirListView } from './dzikir-list.ui.js';

const collectText = (n: MiniDomNode | null): string => {
  if (!n) return '';
  if (n.nodeType === 3) return n.data;
  return n.childNodes.map(collectText).join('');
};

const findByClass = (root: MiniDomNode, cls: string): MiniDomNode[] => {
  const out: MiniDomNode[] = [];
  const rawCls = String(root.className || root.attrs.class || '');
  if (rawCls.split(/\s+/).includes(cls)) out.push(root);
  for (const c of root.childNodes) out.push(...findByClass(c, cls));
  return out;
};

describe('dzikir-custom Preact list and editor', () => {
  beforeAll(() => {
    vi.stubGlobal('document', createMiniDocument());
  });

  beforeEach(() => {
    vi.clearAllMocks();
    state.language = 'id';
    state.customList = [];
    state.guidedData = {};
    resetDzikirCustomStore();
  });

  it('renders M3 empty state card when customList is empty', () => {
    const host = createMiniDomNode(1, 'div');
    render(h(CustomDzikirListView, null), host as unknown as Element);

    const emptyCards = findByClass(host, 'custom-dzikir-empty-card');
    expect(emptyCards).toHaveLength(1);
    expect(findByClass(host, 'm3-btn-action').length).toBeGreaterThan(0);

    render(null, host as unknown as Element);
  });

  it('renders M3 custom dzikir card with native button play area, localized chips, and 3 toolbar actions', () => {
    state.customList = [
      {
        id: 991,
        name: 'Doa Hisab',
        pages: [
          { target: 33, arabic: '', latin: '', translation: '', reference: '' },
          { target: 67, arabic: '', latin: '', translation: '', reference: '' }
        ]
      }
    ];
    const host = createMiniDomNode(1, 'div');
    render(h(CustomDzikirListView, null), host as unknown as Element);

    const cards = findByClass(host, 'custom-dzikir-card');
    expect(cards).toHaveLength(1);
    const topRows = findByClass(host, 'custom-dzikir-card-top');
    expect(topRows[0]?.tagName).toBe('BUTTON');
    const chips = findByClass(host, 'custom-dzikir-meta-chip');
    expect(collectText(chips[0] ?? null)).toContain('2 Halaman');
    expect(collectText(chips[1] ?? null)).toContain('Target: 100');
    const toolbar = findByClass(host, 'custom-dzikir-toolbar')[0];
    expect(toolbar?.childNodes).toHaveLength(3);

    render(null, host as unknown as Element);
  });

  it('unwinds navigation with settings:go-back on restore guided and save editor', async () => {
    const goBackSpy = vi.fn();
    registerCommand('settings:go-back', goBackSpy);
    registerCommand('settings:show-page', vi.fn());
    registerCommand('ui:show-modal', (raw) => {
      const p = raw as { onYes?: () => void } | undefined;
      p?.onYes?.();
    });

    await openEditor('new');
    setEditorSessionName('My Test Dzikir');
    saveEditorSession();
    expect(state.customList).toHaveLength(1);
    expect(state.customList[0]?.name).toBe('My Test Dzikir');
    expect(goBackSpy).toHaveBeenCalledWith({ fallback: 'page-menu' });

    goBackSpy.mockClear();
    confirmRestoreGuided();
    expect(goBackSpy).toHaveBeenCalledWith({ fallback: 'page-menu' });
  });
});

import { getLocalizedText } from '../../shared/i18n.js';
import type { CustomDzikir } from '../../shared/state.schema.js';
import { state } from '../../shared/store.js';
import type { EditorPageItem } from './dzikir-custom.store.js';
import type { SanitizedSharePayload } from './dzikir-share.store.js';
import { regenerateDzikirIds } from './dzikir-share-codec.js';

export const MAX_CUSTOM_PAGES = 50;

export interface AppendPlan {
  targetId: string | number;
  targetName: string;
  addPages: EditorPageItem[];
  skippedCount: number;
  capped: boolean;
  totalAfter: number;
}

const normText = (val: unknown): string => (val ? String(val).replace(/\s+/g, ' ').trim() : '');

function normLocalized(val: unknown): string {
  if (val && typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    return `${normText(obj.id)}|${normText(obj.en)}`;
  }
  return `${normText(val)}|`;
}

function normalizeArabicSeq(pages: ReadonlyArray<{ arabic?: unknown }> | undefined): string {
  return (pages ?? [])
    .map((p) => (p.arabic ? String(p.arabic).trim() : ''))
    .filter(Boolean)
    .join('\n');
}

export function findDuplicateCustomDzikir(
  pending: SanitizedSharePayload
): { id: string | number; name: string } | null {
  const incomingName = pending.name.trim().toLowerCase();
  const incomingArabic = normalizeArabicSeq(pending.pages);
  const lang = state.language === 'en' ? 'en' : 'id';
  for (const item of state.customList ?? []) {
    const idName = getLocalizedText(item.name, 'id').trim().toLowerCase();
    const enName = getLocalizedText(item.name, 'en').trim().toLowerCase();
    const sameName = Boolean(incomingName && (incomingName === idName || incomingName === enName));
    const sameArabic = Boolean(incomingArabic && incomingArabic === normalizeArabicSeq(item.pages));
    if (sameName || sameArabic) return { id: item.id, name: getLocalizedText(item.name, lang) || incomingName };
  }
  return null;
}

export function pageSignature(page: {
  arabic?: unknown;
  latin?: unknown;
  translation?: unknown;
  reference?: unknown;
  target?: unknown;
}): string {
  const tgt = Math.max(1, Math.min(99999, Number.parseInt(String(page.target ?? ''), 10) || 33));
  return `${normText(page.arabic)}||${normText(page.latin)}||${normLocalized(page.translation)}||${normLocalized(page.reference)}||${tgt}`;
}

export function computeAppendPlan(targetItem: CustomDzikir, pending: SanitizedSharePayload): AppendPlan {
  const existing = targetItem.pages ?? [];
  const seen = new Set(existing.map(pageSignature));
  const regenerated = regenerateDzikirIds(pending).pages;
  const addPages: EditorPageItem[] = [];
  let skippedCount = 0;

  for (const page of regenerated) {
    const sig = pageSignature(page);
    if (seen.has(sig)) {
      skippedCount++;
      continue;
    }
    seen.add(sig);
    addPages.push(page);
  }

  const totalAfter = existing.length + addPages.length;
  const lang = state.language === 'en' ? 'en' : 'id';
  return {
    targetId: targetItem.id,
    targetName: getLocalizedText(targetItem.name, lang) || pending.name,
    addPages,
    skippedCount,
    capped: totalAfter > MAX_CUSTOM_PAGES,
    totalAfter
  };
}

export function mergePagesIntoTarget(targetItem: CustomDzikir, addPages: readonly EditorPageItem[]): CustomDzikir {
  const existing = targetItem.pages ?? [];
  const existingIds = new Set(existing.map((p) => String(p.id)));
  const maxNum = existing.reduce((mx, p) => {
    const n = Number(p.id);
    return Number.isFinite(n) ? Math.max(mx, n) : mx;
  }, 0);
  let nextId = Math.max(Date.now(), maxNum + 1);
  const rekeyed = addPages.map((page) => {
    while (existingIds.has(String(nextId))) nextId++;
    const assigned = nextId++;
    existingIds.add(String(assigned));
    return { ...page, id: assigned };
  });
  return { ...targetItem, pages: [...existing, ...rekeyed] };
}

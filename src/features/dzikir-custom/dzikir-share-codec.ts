import * as v from 'valibot';
import { getLocalizedText } from '../../shared/i18n.js';
import type { LocalizedText } from '../../shared/state.schema.js';
import type { EditorPageItem, EditorSessionState } from './dzikir-custom.store.js';
import type { SanitizedSharePayload } from './dzikir-share.store.js';

const LocalizedOrAnySchema = v.union([
  v.string(),
  v.looseObject({ id: v.optional(v.unknown()), en: v.optional(v.unknown()) })
]);

const RawSharePageSchema = v.looseObject({
  arabic: v.optional(v.unknown()),
  latin: v.optional(v.unknown()),
  translation: v.optional(v.unknown()),
  reference: v.optional(v.unknown()),
  target: v.optional(v.unknown())
});

const RawSharePayloadSchema = v.looseObject({
  type: v.optional(v.unknown()),
  name: v.union([LocalizedOrAnySchema, v.unknown()]),
  pages: v.array(RawSharePageSchema),
  pageNumber: v.optional(v.unknown())
});

function normalizePortableField(val: unknown): LocalizedText {
  if (val && typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    const id = obj.id ? String(obj.id).trim() : '';
    const en = obj.en ? String(obj.en).trim() : '';
    return id || en ? { id, en } : '';
  }
  return val ? String(val).trim() : '';
}

function sanitizeField(val: unknown, maxLen: number): LocalizedText {
  if (val && typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    return {
      id: (obj.id ? String(obj.id).trim() : '').slice(0, maxLen),
      en: (obj.en ? String(obj.en).trim() : '').slice(0, maxLen)
    };
  }
  return val ? String(val).trim().slice(0, maxLen) : '';
}

export interface EncodableDzikir {
  name?: LocalizedText;
  pages?: Array<{
    arabic?: unknown;
    latin?: unknown;
    translation?: unknown;
    reference?: unknown;
    target?: unknown;
  }>;
}

export function encodeDzikirPayload(item: EncodableDzikir | null | undefined): string {
  if (!item?.name || !Array.isArray(item.pages)) {
    throw new Error('Invalid item structure');
  }
  const rawName =
    typeof item.name === 'object' && item.name !== null ? getLocalizedText(item.name) || '' : String(item.name).trim();

  const portableData = {
    v: 1,
    type: 'tasbihku_dzikir',
    name: rawName,
    pages: item.pages.map((p) => ({
      arabic: p.arabic ? String(p.arabic).trim() : '',
      latin: p.latin ? String(p.latin).trim() : '',
      translation: normalizePortableField(p.translation),
      reference: normalizePortableField(p.reference),
      target: Math.max(1, Number.parseInt(String(p.target ?? ''), 10) || 33)
    }))
  };
  const utf8Bytes = new TextEncoder().encode(JSON.stringify(portableData));
  let binStr = '';
  for (let i = 0; i < utf8Bytes.length; i++) binStr += String.fromCharCode(utf8Bytes[i] ?? 0);
  return btoa(binStr).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeDzikirPayload(token: string): Record<string, unknown> {
  if (typeof token !== 'string' || !token.trim()) throw new Error('Empty or invalid token');
  let base64 = token.trim().replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4 !== 0) base64 += '=';
  const binStr = atob(base64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
  return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
}

export function extractDzikirPayloadFromInput(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed) as { type?: unknown; name?: unknown; pages?: unknown };
      if (parsed && (parsed.type === 'tasbihku_dzikir' || (parsed.name && Array.isArray(parsed.pages)))) {
        return encodeDzikirPayload(parsed as EncodableDzikir);
      }
    } catch (_) {}
  }
  const hashMatch = trimmed.match(/#(?:dzikir|d)=((?:[zc]\.)?[A-Za-z0-9_-]+)/);
  if (hashMatch?.[1]) return hashMatch[1];
  const queryMatch = trimmed.match(/[?&](?:dzikir|d)=((?:[zc]\.)?[A-Za-z0-9_-]+)/);
  if (queryMatch?.[1]) return queryMatch[1];
  const rawMatch = trimmed.match(/^(?:[zc]\.)?[A-Za-z0-9_-]{8,}$/);
  return rawMatch?.[0] ?? null;
}

export type ShareValidationResult =
  | { valid: true; sanitized: SanitizedSharePayload }
  | { valid: false; reason: string };

export function validateDzikirPayload(payload: unknown): ShareValidationResult {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, reason: 'Payload must be an object' };
  }
  const parsed = v.safeParse(RawSharePayloadSchema, payload);
  if (!parsed.success) return { valid: false, reason: 'Pages must be a non-empty array' };
  const data = parsed.output;
  if (data.type && data.type !== 'tasbihku_dzikir') return { valid: false, reason: 'Invalid payload type' };
  if (!data.name || (typeof data.name !== 'string' && typeof data.name !== 'object')) {
    return { valid: false, reason: 'Dzikir name is required' };
  }
  const rawName =
    typeof data.name === 'object' && data.name !== null ? getLocalizedText(data.name) || '' : String(data.name).trim();
  if (!rawName) return { valid: false, reason: 'Dzikir name is required' };
  if (data.pages.length === 0) return { valid: false, reason: 'Pages must be a non-empty array' };
  if (data.pages.length > 50) return { valid: false, reason: 'Too many pages (max 50)' };

  for (let i = 0; i < data.pages.length; i++) {
    const p = data.pages[i];
    if (!p || typeof p !== 'object') return { valid: false, reason: `Page ${i + 1} is invalid` };
    const tr = p.translation as Record<string, unknown> | string | null | undefined;
    const hasTrans =
      tr && typeof tr === 'object'
        ? Boolean((tr.id && String(tr.id).trim()) || (tr.en && String(tr.en).trim()))
        : Boolean(tr && String(tr).trim());
    const hasContent = Boolean(
      (p.arabic && String(p.arabic).trim()) || (p.latin && String(p.latin).trim()) || hasTrans
    );
    if (!hasContent) return { valid: false, reason: `Page ${i + 1} must contain arabic, latin, or translation` };
  }

  const pageNumber =
    data.pages.length === 1 &&
    typeof data.pageNumber === 'number' &&
    Number.isInteger(data.pageNumber) &&
    data.pageNumber >= 1 &&
    data.pageNumber <= 50
      ? data.pageNumber
      : undefined;

  return {
    valid: true,
    sanitized: {
      name: rawName.slice(0, 100),
      ...(pageNumber !== undefined ? { pageNumber } : {}),
      pages: data.pages.map((p) => ({
        arabic: (p.arabic ? String(p.arabic).trim() : '').slice(0, 1000),
        latin: (p.latin ? String(p.latin).trim() : '').slice(0, 1000),
        translation: sanitizeField(p.translation, 1000),
        reference: sanitizeField(p.reference, 200),
        target: Math.max(1, Math.min(99999, Number.parseInt(String(p.target ?? ''), 10) || 33))
      }))
    }
  };
}

export function regenerateDzikirIds(item: SanitizedSharePayload | EncodableDzikir): EditorSessionState {
  const baseId = Date.now();
  const rawName =
    typeof item.name === 'object' && item.name !== null ? getLocalizedText(item.name) || '' : String(item.name || '');
  const pages: EditorPageItem[] = (item.pages || []).map((p, idx) => {
    const rawTr = p.translation;
    const trObj = rawTr as Record<string, unknown>;
    const translation =
      typeof rawTr === 'string'
        ? { id: rawTr, en: '' }
        : rawTr && typeof rawTr === 'object'
          ? { id: String(trObj.id || ''), en: String(trObj.en || '') }
          : { id: '', en: '' };
    return {
      id: baseId + idx + 1,
      arabic: String(p.arabic || ''),
      latin: String(p.latin || ''),
      translation,
      reference: (p.reference as LocalizedText) || '',
      target: Number(p.target) || 33
    };
  });
  return { id: baseId, name: rawName, pages };
}

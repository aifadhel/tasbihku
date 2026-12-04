import { getLocalizedText } from '../../shared/i18n.js';
import type { LocalizedText } from '../../shared/state.schema.js';
import { decodeDzikirPayload, type EncodableDzikir, encodeDzikirPayload } from './dzikir-share-codec.js';

const MAX_DECOMPRESSED_BYTES = 262_144;
const FULL_QR_MAX_CHARS = 560;
const LOW_ECC_QR_MAX_CHARS = 750;

type CompactLoc = string | [string, string];
type CompactPage = [string, string, CompactLoc, CompactLoc, number];
type CompactPayload = [string, CompactPage[]] | [string, CompactPage[], number];

export type QrShareMode = 'full' | 'page' | 'none';
export type QrEccLevel = 'medium' | 'low';
export type QrScopePreference = 'auto' | 'page';

export interface QrShareTarget {
  fullToken: string;
  fullUrl: string;
  qrUrl: string | null;
  qrMode: QrShareMode;
  ecc: QrEccLevel;
  canQrFitAll: boolean;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(token: string): Uint8Array {
  let base64 = token.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4 !== 0) base64 += '=';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function compactLocalized(val: unknown): CompactLoc {
  if (!val || typeof val !== 'object') return val ? String(val).trim() : '';
  const obj = val as Record<string, unknown>;
  const id = obj.id ? String(obj.id).trim() : '';
  const en = obj.en ? String(obj.en).trim() : '';
  if (id && en) return [id, en];
  return id || (en ? ['', en] : '');
}

function expandLocalized(val: unknown): LocalizedText {
  if (Array.isArray(val)) return { id: String(val[0] ?? '').trim(), en: String(val[1] ?? '').trim() };
  if (val && typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    return { id: String(obj.id ?? '').trim(), en: String(obj.en ?? '').trim() };
  }
  return val ? String(val).trim() : '';
}

const isValidPageNum = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 50;

function buildCompactTuple(item: EncodableDzikir | null | undefined, pageNumber?: number): CompactPayload {
  if (!item?.name || !Array.isArray(item.pages)) throw new Error('Invalid item structure');
  const rawName =
    typeof item.name === 'object' && item.name !== null ? getLocalizedText(item.name) || '' : String(item.name).trim();
  const pages: CompactPage[] = item.pages.map((p) => [
    p.arabic ? String(p.arabic).trim() : '',
    p.latin ? String(p.latin).trim() : '',
    compactLocalized(p.translation),
    compactLocalized(p.reference),
    Math.max(1, Math.min(99999, Number.parseInt(String(p.target ?? ''), 10) || 33))
  ]);
  return isValidPageNum(pageNumber) && pages.length === 1 ? [rawName, pages, pageNumber] : [rawName, pages];
}

function expandCompactTuple(decoded: unknown): Record<string, unknown> {
  if (!Array.isArray(decoded) || decoded.length < 2 || !Array.isArray(decoded[1])) {
    throw new Error('Invalid compact dzikir tuple');
  }
  const validNum = decoded[1].length === 1 && decoded.length >= 3 && isValidPageNum(decoded[2]);
  return {
    v: 1,
    type: 'tasbihku_dzikir',
    name: typeof decoded[0] === 'string' ? decoded[0] : '',
    ...(validNum ? { pageNumber: decoded[2] } : {}),
    pages: decoded[1].map((row) => {
      if (!Array.isArray(row)) return {};
      const [ar, la, tr, rf, tgt] = row;
      return {
        arabic: ar ? String(ar) : '',
        latin: la ? String(la) : '',
        translation: expandLocalized(tr),
        reference: expandLocalized(rf),
        target: tgt ?? 33
      };
    })
  };
}

async function runDeflateTransform(
  stream: CompressionStream | DecompressionStream,
  bytes: Uint8Array,
  maxBytes: number
): Promise<Uint8Array> {
  const writer = stream.writable.getWriter();
  const writeP = writer
    .write(new Uint8Array(bytes))
    .then(() => writer.close())
    .catch(() => {});
  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        await writer.abort().catch(() => {});
        throw new Error('Compressed payload exceeds safety limit');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  await writeP;
  if (total === 0) throw new Error('Empty stream result');
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

export async function encodeCompactDzikirPayload(
  item: EncodableDzikir | null | undefined,
  pageNumber?: number
): Promise<string> {
  const utf8 = new TextEncoder().encode(JSON.stringify(buildCompactTuple(item, pageNumber)));
  if (typeof CompressionStream === 'function') {
    try {
      const compressed = await runDeflateTransform(new CompressionStream('deflate-raw'), utf8, MAX_DECOMPRESSED_BYTES);
      if (compressed.length < utf8.length) return `z.${bytesToBase64Url(compressed)}`;
    } catch {
      /* fallback to uncompressed tuple */
    }
  }
  return utf8.length > 0 ? `c.${bytesToBase64Url(utf8)}` : encodeDzikirPayload(item);
}

export async function decodeAnyDzikirPayload(token: string): Promise<Record<string, unknown>> {
  if (typeof token !== 'string' || !token.trim()) throw new Error('Empty or invalid token');
  const trimmed = token.trim();
  if (trimmed.startsWith('z.')) {
    if (typeof DecompressionStream !== 'function') throw new Error('DecompressionStream unavailable');
    const inflated = await runDeflateTransform(
      new DecompressionStream('deflate-raw'),
      base64UrlToBytes(trimmed.slice(2)),
      MAX_DECOMPRESSED_BYTES
    );
    return expandCompactTuple(JSON.parse(new TextDecoder().decode(inflated)) as unknown);
  }
  if (trimmed.startsWith('c.')) {
    return expandCompactTuple(JSON.parse(new TextDecoder().decode(base64UrlToBytes(trimmed.slice(2)))) as unknown);
  }
  return decodeDzikirPayload(trimmed);
}

export async function selectQrShareTarget(
  item: EncodableDzikir,
  pageIndex: number,
  baseUrl: string,
  preferredScope: QrScopePreference = 'auto'
): Promise<QrShareTarget> {
  const fullToken = await encodeCompactDzikirPayload(item);
  const fullUrl = `${baseUrl}#d=${fullToken}`;
  const pages = item.pages || [];
  const canQrFitAll = fullUrl.length <= FULL_QR_MAX_CHARS;
  if ((preferredScope === 'auto' || pages.length <= 1) && canQrFitAll) {
    return { fullToken, fullUrl, qrUrl: fullUrl, qrMode: 'full', ecc: 'medium', canQrFitAll };
  }
  const featured = pages[pageIndex] ?? pages[0];
  if (!featured) return { fullToken, fullUrl, qrUrl: null, qrMode: 'none', ecc: 'medium', canQrFitAll };
  const pageNumHint = pages.length > 1 ? pageIndex + 1 : undefined;
  const pageUrl = `${baseUrl}#d=${await encodeCompactDzikirPayload({ name: item.name, pages: [featured] }, pageNumHint)}`;
  if (pageUrl.length > LOW_ECC_QR_MAX_CHARS) {
    return { fullToken, fullUrl, qrUrl: null, qrMode: 'none', ecc: 'medium', canQrFitAll };
  }
  const ecc: QrEccLevel = pageUrl.length <= FULL_QR_MAX_CHARS ? 'medium' : 'low';
  return { fullToken, fullUrl, qrUrl: pageUrl, qrMode: 'page', ecc, canQrFitAll };
}

import net from 'node:net';
import dns from 'node:dns/promises';

export interface ValidatedUrlResult {
  valid: boolean;
  normalizedUrl?: string;
  hostname?: string;
  error?: string;
}

export function sanitizeTextInput(raw: string): string {
  // Strip null bytes and control characters except newlines/tabs
  return raw
    .replace(/\u0000/g, '')
    .replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .trim();
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.replace(/^::ffff:/, '');
  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(normalized)) {
    const lower = normalized.toLowerCase();
    if (lower === '::' || lower === '::1') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true;
    if (lower.startsWith('fe80')) return true;
    return false;
  }
  return true;
}

export function validatePublicHttpUrl(input: string): ValidatedUrlResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { valid: false, error: 'URL is empty.' };
  }
  if (trimmed.length > 2048) {
    return { valid: false, error: 'URL exceeds maximum allowed length (2048 characters).' };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'Invalid URL format. Please include https:// or http://.' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, error: 'Only HTTP and HTTPS URLs are permitted.' };
  }
  const hostname = parsed.hostname.toLowerCase();
  if (!hostname || hostname === 'localhost' || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
    return { valid: false, error: 'Local or internal hostnames are not allowed.' };
  }
  if (net.isIP(hostname) && isPrivateOrReservedIp(hostname)) {
    return { valid: false, error: 'Private or loopback IP addresses are not allowed.' };
  }
  if (!hostname.includes('.')) {
    return { valid: false, error: 'Please enter a complete domain name (e.g., https://example.com/review).' };
  }
  return {
    valid: true,
    normalizedUrl: parsed.toString(),
    hostname,
  };
}

export async function verifyHostnamePublic(hostname: string): Promise<boolean> {
  if (net.isIP(hostname)) {
    return !isPrivateOrReservedIp(hostname);
  }
  try {
    const records = await dns.lookup(hostname, { all: true });
    if (!records.length) return false;
    return records.every((rec) => !isPrivateOrReservedIp(rec.address));
  } catch {
    return false;
  }
}

export function detectImageFormatFromBuffer(buffer: Buffer): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

export function computeWordOverlapSimilarity(a: string, b: string): number {
  const wordsA = new Set(a.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []);
  const wordsB = new Set(b.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []);
  if (wordsA.size === 0 || wordsB.size === 0) return 0;
  let shared = 0;
  for (const w of wordsA) {
    if (wordsB.has(w)) shared++;
  }
  return Math.round((shared / Math.min(wordsA.size, wordsB.size)) * 100);
}

import { crc32, inflateRawSync } from 'node:zlib';

export interface ExtractedFontEntry { name: string; bytes: Buffer }
export interface FontArchiveExtraction { entries: ExtractedFontEntry[]; sawCollection: boolean }
export const singleFontLimit = 32 * 1024 * 1024;

export function isZipBuffer(bytes: Buffer): boolean {
  return bytes.length >= 4 && [0x04034b50, 0x06054b50].includes(bytes.readUInt32LE(0));
}

function check(valid: boolean) {
  if (!valid) throw Error('Invalid ZIP archive: corrupt directory, size or offset.');
}

export function extractFontArchive(bytes: Buffer, limits: {
  maxEntries?: number; maxEntryBytes?: number; maxTotalBytes?: number;
} = {}): FontArchiveExtraction {
  const maxEntries = Math.min(limits.maxEntries ?? Infinity, 128);
  const maxEntryBytes = Math.min(limits.maxEntryBytes ?? Infinity, singleFontLimit);
  const maxTotalBytes = Math.min(limits.maxTotalBytes ?? Infinity, 512 * 1024 * 1024);
  check(isZipBuffer(bytes));
  const u16 = (at: number) => bytes.readUInt16LE(at);
  const u32 = (at: number) => bytes.readUInt32LE(at);
  const u64 = (at: number) => Number(bytes.readBigUInt64LE(at));
  let end = bytes.length - 22;
  const earliest = Math.max(0, end - 0xffff);
  while (end >= earliest && (u32(end) !== 0x06054b50 || end + 22 + u16(end + 20) !== bytes.length)) end--;
  check(end >= earliest && !u32(end + 4) && u16(end + 8) === u16(end + 10));
  let count = u16(end + 10), size = u32(end + 12), cursor = u32(end + 16);
  if (count === 0xffff || size === 0xffffffff || cursor === 0xffffffff) {
    check(end >= 20 && u32(end - 20) === 0x07064b50 && u32(end - 4) === 1);
    const zip64 = u64(end - 12);
    check(zip64 + 56 <= end - 20 && u32(zip64) === 0x06064b50 && !u64(zip64 + 16));
    count = u64(zip64 + 32);
    size = u64(zip64 + 40);
    cursor = u64(zip64 + 48);
    end = zip64;
  }
  const directory = cursor, stop = cursor + size;
  check(stop <= end && count * 46 <= size);
  const entries: ExtractedFontEntry[] = [];
  let sawCollection = false, total = 0;
  for (let i = 0; i < count; i++) {
    const header = cursor;
    check(header + 46 <= stop && u32(header) === 0x02014b50);
    const start = header + 46, extra = start + u16(header + 28), extraEnd = extra + u16(header + 30);
    cursor = extraEnd + u16(header + 32);
    check(cursor <= stop);
    const name = bytes.toString('utf8', start, extra);
    if (name.split(/[\\/]/).some(part => part.startsWith('.') || part.toLowerCase() === '__macosx')) continue;
    if (/\.[ot]tc$/i.test(name)) { sawCollection = true; continue; }
    if (!/\.(woff2?|[ot]tf)$/i.test(name)) continue;
    if (entries.length >= maxEntries) throw Error(`Too many fonts in ZIP archive (maximum ${maxEntries}).`);
    let packed = u32(header + 20), length = u32(header + 24), local = u32(header + 42);
    if ([length, packed, local].includes(0xffffffff)) {
      let field = extra;
      while (field + 4 <= extraEnd && u16(field) !== 1) field += 4 + u16(field + 2);
      check(field + 4 <= extraEnd);
      const last = field + 4 + u16(field + 2);
      field += 4;
      function expand(value: number) {
        if (value !== 0xffffffff) return value;
        check(field + 8 <= last && last <= extraEnd);
        field += 8;
        return u64(field - 8);
      }
      length = expand(length); packed = expand(packed); local = expand(local);
    }
    if (length > maxEntryBytes) throw Error(`ZIP font exceeds size limit (${maxEntryBytes} bytes).`);
    total += length;
    if (total > maxTotalBytes) throw Error(`ZIP exceeds total decompressed size limit (${maxTotalBytes} bytes).`);
    check(local + 30 <= directory && u32(local) === 0x04034b50);
    if ((u16(header + 8) | u16(local + 6)) & 1) throw Error('Encrypted ZIP entries are not supported.');
    const method = u16(header + 10);
    if (![0, 8].includes(method) || method !== u16(local + 8)) throw Error('Unsupported ZIP compression method.');
    const data = local + 30 + u16(local + 26) + u16(local + 28);
    check(data + packed <= directory);
    const source = bytes.subarray(data, data + packed);
    let decoded: Buffer;
    try { decoded = method === 0 ? source : inflateRawSync(source, { maxOutputLength: maxEntryBytes }); }
    catch { throw Error('Corrupt ZIP entry or decompressed font exceeds size limit.'); }
    check(decoded.length === length && crc32(decoded) === u32(header + 16));
    entries.push({ name, bytes: decoded });
  }
  check(cursor === stop);
  return { entries, sawCollection };
}

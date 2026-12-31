import { crc32, deflateRawSync } from 'node:zlib';

// Classic single-disk ZIP with UTF-8 names, no data descriptors or extra fields.
export function zip(files: Record<string, Buffer>, comment = '') {
  const local: Buffer[] = [], directory: Buffer[] = [];
  let offset = 0;
  for (const [path, bytes] of Object.entries(files)) {
    const name = Buffer.from(path);
    const store = path.endsWith('/') || path.endsWith('.woff2');
    const payload = store ? bytes : deflateRawSync(bytes);
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50);
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(0x800, 6);
    header.writeUInt16LE(store ? 0 : 8, 8);
    header.writeUInt16LE(33, 12); // 1980-01-01
    header.writeUInt32LE(crc32(bytes), 14);
    header.writeUInt32LE(payload.length, 18);
    header.writeUInt32LE(bytes.length, 22);
    header.writeUInt16LE(name.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50);
    entry.writeUInt16LE(20, 4);
    header.copy(entry, 6, 4);
    entry.writeUInt32LE(offset, 42);
    directory.push(entry, name);
    local.push(header, name, payload);
    offset += header.length + name.length + payload.length;
  }
  const central = Buffer.concat(directory), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(directory.length / 2, 8);
  end.writeUInt16LE(directory.length / 2, 10);
  end.writeUInt32LE(central.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(Buffer.byteLength(comment), 20);
  return Buffer.concat([...local, central, end, Buffer.from(comment)]);
}

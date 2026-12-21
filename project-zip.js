// Stored ZIP writer adapted from Build 178.
const zipCrcTable = Uint32Array.from({length:256}, (_, byte) => {
  let crc = byte;
  for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xEDB88320 : 0);
  return crc;
});

function crc32(bytes) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = (crc >>> 8) ^ zipCrcTable[(crc ^ bytes[i]) & 255];
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function pushU16(target, value) {
  target.push(value & 0xFF, (value >>> 8) & 0xFF);
}

function pushU32(target, value) {
  target.push(
    value & 0xFF,
    (value >>> 8) & 0xFF,
    (value >>> 16) & 0xFF,
    (value >>> 24) & 0xFF,
  );
}

function dosDateTime(date = new Date()) {
  const year = Math.max(1980, date.getFullYear());
  return {
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
    day: ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
  };
}

function createStoreZip(files) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  const stamp = dosDateTime();
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const dataBytes = typeof file.data === "string" ? encoder.encode(file.data) : file.data;
    const size = dataBytes.size ?? dataBytes.length;
    const crc = file.crc ?? crc32(dataBytes);

    const local = [];
    pushU32(local, 0x04034B50);
    pushU16(local, 20);
    pushU16(local, 0x0800);
    pushU16(local, 0);
    pushU16(local, stamp.time);
    pushU16(local, stamp.day);
    pushU32(local, crc);
    pushU32(local, size);
    pushU32(local, size);
    pushU16(local, nameBytes.length);
    pushU16(local, 0);

    localParts.push(new Uint8Array(local), nameBytes, dataBytes);

    const central = [];
    pushU32(central, 0x02014B50);
    pushU16(central, 20);
    pushU16(central, 20);
    pushU16(central, 0x0800);
    pushU16(central, 0);
    pushU16(central, stamp.time);
    pushU16(central, stamp.day);
    pushU32(central, crc);
    pushU32(central, size);
    pushU32(central, size);
    pushU16(central, nameBytes.length);
    pushU16(central, 0);
    pushU16(central, 0);
    pushU16(central, 0);
    pushU16(central, 0);
    pushU32(central, 0);
    pushU32(central, offset);

    const centralBlob = new Uint8Array(central.length + nameBytes.length);
    centralBlob.set(central, 0);
    centralBlob.set(nameBytes, central.length);
    centralParts.push(centralBlob);
    offset += local.length + nameBytes.length + size;
    if (offset > 0xffffffff) throw new Error("ZIP exceeds 4 GiB. Export fewer groups.");
  }

  const centralOffset = offset;
  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const end = [];
  pushU32(end, 0x06054B50);
  pushU16(end, 0);
  pushU16(end, 0);
  pushU16(end, files.length);
  pushU16(end, files.length);
  pushU32(end, centralSize);
  pushU32(end, centralOffset);
  pushU16(end, 0);

  return new Blob([...localParts, ...centralParts, new Uint8Array(end)], {
    type: "application/zip",
  });
}

// Read only stored headers and project.json. Never materialize the audio.
async function readProjectZip(file) {
  for (let offset = 0, entries = 0; offset + 30 <= file.size && entries < 65535; entries++) {
    const view = new DataView(await file.slice(offset, offset + 30).arrayBuffer());
    if (view.getUint32(0, true) !== 0x04034b50) break;
    const size = view.getUint32(18, true);
    const nameStart = offset + 30;
    const nameEnd = nameStart + view.getUint16(26, true);
    const start = nameEnd + view.getUint16(28, true);
    offset = start + size;
    if (offset > file.size || (view.getUint16(6, true) & ~0x0800)) throw new Error("Invalid project ZIP.");
    if (nameEnd-nameStart !== 12 || await file.slice(nameStart, nameEnd).text() !== "project.json") continue;
    if (view.getUint16(8, true) !== 0 || size !== view.getUint32(22, true)) {
      throw new Error("Use the original interPhace export ZIP or its extracted project JSON.");
    }
    if (size > PROJECT_FILE_LIMIT) throw new Error("The project JSON is too large.");
    const bytes = new Uint8Array(await file.slice(start, offset).arrayBuffer());
    if (crc32(bytes) !== view.getUint32(14, true)) throw new Error("The project ZIP is damaged.");
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  }
  throw new Error("The ZIP is missing project.json.");
}

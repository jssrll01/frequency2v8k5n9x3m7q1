

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let r = i << 24;
  for (let j = 0; j < 8; j++) {
    if (r & 0x80000000) {
      r = (r << 1) ^ 0x04c11db7;
    } else {
      r <<= 1;
    }
  }
  CRC_TABLE[i] = r >>> 0;
}

function updateOggCrc(crc: number, data: Uint8Array): number {
  for (let i = 0; i < data.length; i++) {
    crc = (crc << 8) ^ CRC_TABLE[((crc >>> 24) & 0xff) ^ data[i]];
  }
  return crc >>> 0;
}

export interface OpusFrame {
  data: Uint8Array;
  sampleCount: number;
}

function makeOggPage(
  headerType: number,
  granulePos: bigint,
  serial: number,
  pageSeq: number,
  packets: Uint8Array[]
): Uint8Array {

  const segmentTable: number[] = [];
  for (const pkt of packets) {
    let len = pkt.length;
    while (len >= 255) {
      segmentTable.push(255);
      len -= 255;
    }
    segmentTable.push(len);
  }

  const numSegments = segmentTable.length;
  const payloadSize = packets.reduce((s, p) => s + p.length, 0);
  const pageSize = 27 + numSegments + payloadSize;

  const page = new Uint8Array(pageSize);
  const view = new DataView(page.buffer);

  page[0] = 0x4f;
  page[1] = 0x67;
  page[2] = 0x67;
  page[3] = 0x53;

  page[4] = 0;

  page[5] = headerType;

  view.setBigUint64(6, granulePos, true);

  view.setUint32(14, serial, true);

  view.setUint32(18, pageSeq, true);

  view.setUint32(22, 0, true);

  page[26] = numSegments;

  for (let i = 0; i < numSegments; i++) {
    page[27 + i] = segmentTable[i];
  }

  let offset = 27 + numSegments;
  for (const pkt of packets) {
    page.set(pkt, offset);
    offset += pkt.length;
  }

  const crc = updateOggCrc(0, page);
  view.setUint32(22, crc, true);

  return page;
}

function createOpusHead(channels: number, inputSampleRate: number): Uint8Array {
  const head = new Uint8Array(19);
  const view = new DataView(head.buffer);

  const magic = 'OpusHead';
  for (let i = 0; i < 8; i++) head[i] = magic.charCodeAt(i);

  head[8] = 1;
  head[9] = channels;
  view.setUint16(10, 384, true);
  view.setUint32(12, inputSampleRate, true);
  view.setInt16(16, 0, true);
  head[18] = 0;

  return head;
}

function createOpusTags(): Uint8Array {
  const vendor = 'Frequency Studio WebCodecs';
  const vendorBytes = new TextEncoder().encode(vendor);
  const size = 8 + 4 + vendorBytes.length + 4;
  const tags = new Uint8Array(size);
  const view = new DataView(tags.buffer);

  const magic = 'OpusTags';
  for (let i = 0; i < 8; i++) tags[i] = magic.charCodeAt(i);

  view.setUint32(8, vendorBytes.length, true);
  tags.set(vendorBytes, 12);
  view.setUint32(12 + vendorBytes.length, 0, true);

  return tags;
}

export function muxOpusToOgg(
  frames: OpusFrame[],
  channels: number,
  sampleRate = 48000
): Blob {
  const serial = (Math.random() * 0xffffffff) >>> 0;
  const pages: Uint8Array[] = [];
  let pageSeq = 0;

  const opusHead = createOpusHead(channels, sampleRate);
  pages.push(makeOggPage(0x02, 0n, serial, pageSeq++, [opusHead]));

  const opusTags = createOpusTags();
  pages.push(makeOggPage(0x00, 0n, serial, pageSeq++, [opusTags]));

  let granulePos = 0n;
  const PACKETS_PER_PAGE = 50;

  for (let i = 0; i < frames.length; i += PACKETS_PER_PAGE) {
    const slice = frames.slice(i, i + PACKETS_PER_PAGE);
    const packets = slice.map((f) => f.data);
    const addedSamples = slice.reduce((sum, f) => sum + f.sampleCount, 0);
    granulePos += BigInt(addedSamples);

    const isLast = i + PACKETS_PER_PAGE >= frames.length;
    const headerType = isLast ? 0x04 : 0x00;

    pages.push(makeOggPage(headerType, granulePos, serial, pageSeq++, packets));
  }

  return new Blob(pages as unknown as BlobPart[], { type: 'audio/ogg; codecs=opus' });
}

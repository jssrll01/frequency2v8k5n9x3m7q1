

export interface AacChunk {
  data: Uint8Array;
  durationFrames?: number;
}

const SAMPLE_RATE_TABLE = [
  96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350
];

function getSampleRateIndex(rate: number): number {
  const idx = SAMPLE_RATE_TABLE.indexOf(rate);
  return idx !== -1 ? idx : 4;
}

class ByteWriter {
  private buffers: Uint8Array[] = [];
  private current: Uint8Array;
  private offset = 0;
  private view: DataView;

  constructor(chunkSize = 65536) {
    this.current = new Uint8Array(chunkSize);
    this.view = new DataView(this.current.buffer);
  }

  private ensure(bytes: number) {
    if (this.offset + bytes > this.current.length) {
      this.buffers.push(this.current.subarray(0, this.offset));
      this.current = new Uint8Array(Math.max(65536, bytes * 2));
      this.view = new DataView(this.current.buffer);
      this.offset = 0;
    }
  }

  writeUint8(val: number) {
    this.ensure(1);
    this.view.setUint8(this.offset++, val);
  }

  writeUint16(val: number) {
    this.ensure(2);
    this.view.setUint16(this.offset, val, false);
    this.offset += 2;
  }

  writeUint32(val: number) {
    this.ensure(4);
    this.view.setUint32(this.offset, val, false);
    this.offset += 4;
  }

  writeFourCC(str: string) {
    this.ensure(4);
    for (let i = 0; i < 4; i++) {
      this.view.setUint8(this.offset++, str.charCodeAt(i));
    }
  }

  writeBytes(bytes: Uint8Array) {
    let srcOffset = 0;
    while (srcOffset < bytes.length) {
      const available = this.current.length - this.offset;
      if (available <= 0) {
        this.buffers.push(this.current.subarray(0, this.offset));
        this.current = new Uint8Array(Math.max(65536, (bytes.length - srcOffset) * 2));
        this.view = new DataView(this.current.buffer);
        this.offset = 0;
      }
      const toWrite = Math.min(bytes.length - srcOffset, this.current.length - this.offset);
      this.current.set(bytes.subarray(srcOffset, srcOffset + toWrite), this.offset);
      this.offset += toWrite;
      srcOffset += toWrite;
    }
  }

  toUint8Array(): Uint8Array {
    if (this.offset > 0) {
      this.buffers.push(this.current.subarray(0, this.offset));
      this.offset = 0;
    }
    const totalLength = this.buffers.reduce((sum, b) => sum + b.length, 0);
    const result = new Uint8Array(totalLength);
    let cur = 0;
    for (const b of this.buffers) {
      result.set(b, cur);
      cur += b.length;
    }
    return result;
  }
}

function makeBox(type: string, payload: Uint8Array): Uint8Array {
  const size = 8 + payload.length;
  const box = new Uint8Array(size);
  const view = new DataView(box.buffer);
  view.setUint32(0, size, false);
  for (let i = 0; i < 4; i++) {
    view.setUint8(4 + i, type.charCodeAt(i));
  }
  box.set(payload, 8);
  return box;
}

function concatBuffers(buffers: Uint8Array[]): Uint8Array {
  const total = buffers.reduce((sum, b) => sum + b.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const b of buffers) {
    out.set(b, offset);
    offset += b.length;
  }
  return out;
}

export function createAudioSpecificConfig(sampleRate: number, channels: number): Uint8Array {
  const audioObjectType = 2;
  const samplingFreqIndex = getSampleRateIndex(sampleRate);
  const channelConfig = channels;

  const asc = new Uint8Array(2);
  asc[0] = (audioObjectType << 3) | ((samplingFreqIndex >> 1) & 0x07);
  asc[1] = ((samplingFreqIndex & 0x01) << 7) | (channelConfig << 3);
  return asc;
}

export function muxAacToM4a(
  chunks: AacChunk[],
  sampleRate: number,
  channels: number,
  totalSamples: number,
  brand: 'M4A ' | 'M4R ' = 'M4A '
): Blob {

  const ftypPayload = new ByteWriter(32);
  ftypPayload.writeFourCC(brand === 'M4R ' ? 'M4A ' : 'M4A ');
  ftypPayload.writeUint32(0);
  ftypPayload.writeFourCC('M4A ');
  ftypPayload.writeFourCC('mp42');
  ftypPayload.writeFourCC('isom');
  const ftypBox = makeBox('ftyp', ftypPayload.toUint8Array());

  const mdatDataSize = chunks.reduce((sum, c) => sum + c.data.length, 0);
  const mdatHeaderSize = 8;
  const mdatBoxSize = mdatHeaderSize + mdatDataSize;

  const asc = createAudioSpecificConfig(sampleRate, channels);

  const esdsPayload = new ByteWriter(64);
  esdsPayload.writeUint32(0);

  esdsPayload.writeUint8(0x03);
  esdsPayload.writeUint8(23 + asc.length);
  esdsPayload.writeUint16(0x0001);
  esdsPayload.writeUint8(0x00);

  esdsPayload.writeUint8(0x04);
  esdsPayload.writeUint8(15 + asc.length);
  esdsPayload.writeUint8(0x40);
  esdsPayload.writeUint8(0x15);
  esdsPayload.writeUint8(0x00);
  esdsPayload.writeUint16(0x0000);
  esdsPayload.writeUint32(192000);
  esdsPayload.writeUint32(128000);

  esdsPayload.writeUint8(0x05);
  esdsPayload.writeUint8(asc.length);
  esdsPayload.writeBytes(asc);

  esdsPayload.writeUint8(0x06);
  esdsPayload.writeUint8(0x01);
  esdsPayload.writeUint8(0x02);

  const esdsBox = makeBox('esds', esdsPayload.toUint8Array());

  const mp4aPayload = new ByteWriter(128);
  mp4aPayload.writeBytes(new Uint8Array(6));
  mp4aPayload.writeUint16(1);
  mp4aPayload.writeUint16(0);
  mp4aPayload.writeUint16(0);
  mp4aPayload.writeUint32(0);
  mp4aPayload.writeUint16(channels);
  mp4aPayload.writeUint16(16);
  mp4aPayload.writeUint16(0);
  mp4aPayload.writeUint16(0);
  mp4aPayload.writeUint16(sampleRate);
  mp4aPayload.writeUint16(0);
  mp4aPayload.writeBytes(esdsBox);
  const mp4aBox = makeBox('mp4a', mp4aPayload.toUint8Array());

  const stsdPayload = new ByteWriter(160);
  stsdPayload.writeUint32(0);
  stsdPayload.writeUint32(1);
  stsdPayload.writeBytes(mp4aBox);
  const stsdBox = makeBox('stsd', stsdPayload.toUint8Array());

  const sttsPayload = new ByteWriter(32);
  sttsPayload.writeUint32(0);
  sttsPayload.writeUint32(1);
  sttsPayload.writeUint32(chunks.length);
  sttsPayload.writeUint32(1024);
  const sttsBox = makeBox('stts', sttsPayload.toUint8Array());

  const stscPayload = new ByteWriter(32);
  stscPayload.writeUint32(0);
  stscPayload.writeUint32(1);
  stscPayload.writeUint32(1);
  stscPayload.writeUint32(1);
  stscPayload.writeUint32(1);
  const stscBox = makeBox('stsc', stscPayload.toUint8Array());

  const stszPayload = new ByteWriter(chunks.length * 4 + 32);
  stszPayload.writeUint32(0);
  stszPayload.writeUint32(0);
  stszPayload.writeUint32(chunks.length);
  for (const chunk of chunks) {
    stszPayload.writeUint32(chunk.data.length);
  }
  const stszBox = makeBox('stsz', stszPayload.toUint8Array());

  function buildMoov(offsets: number[]): Uint8Array {
    const stcoPayload = new ByteWriter(offsets.length * 4 + 32);
    stcoPayload.writeUint32(0);
    stcoPayload.writeUint32(offsets.length);
    for (const off of offsets) {
      stcoPayload.writeUint32(off);
    }
    const stcoBox = makeBox('stco', stcoPayload.toUint8Array());

    const stblBox = makeBox('stbl', concatBuffers([stsdBox, sttsBox, stscBox, stszBox, stcoBox]));

    const urlBox = makeBox('url ', new Uint8Array([0, 0, 0, 1]));
    const drefPayload = new ByteWriter(32);
    drefPayload.writeUint32(0);
    drefPayload.writeUint32(1);
    drefPayload.writeBytes(urlBox);
    const drefBox = makeBox('dref', drefPayload.toUint8Array());
    const dinfBox = makeBox('dinf', drefBox);

    const smhdBox = makeBox('smhd', new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0]));

    const minfBox = makeBox('minf', concatBuffers([smhdBox, dinfBox, stblBox]));

    const hdlrPayload = new ByteWriter(64);
    hdlrPayload.writeUint32(0);
    hdlrPayload.writeUint32(0);
    hdlrPayload.writeFourCC('soun');
    hdlrPayload.writeBytes(new Uint8Array(12));
    hdlrPayload.writeBytes(new TextEncoder().encode('SoundHandler\0'));
    const hdlrBox = makeBox('hdlr', hdlrPayload.toUint8Array());

    const mdhdPayload = new ByteWriter(32);
    mdhdPayload.writeUint32(0);
    mdhdPayload.writeUint32(0);
    mdhdPayload.writeUint32(0);
    mdhdPayload.writeUint32(sampleRate);
    mdhdPayload.writeUint32(totalSamples);
    mdhdPayload.writeUint16(0x15c7);
    mdhdPayload.writeUint16(0);
    const mdhdBox = makeBox('mdhd', mdhdPayload.toUint8Array());

    const mdiaBox = makeBox('mdia', concatBuffers([mdhdBox, hdlrBox, minfBox]));

    const tkhdPayload = new ByteWriter(128);
    tkhdPayload.writeUint32(0x00000007);
    tkhdPayload.writeUint32(0);
    tkhdPayload.writeUint32(0);
    tkhdPayload.writeUint32(1);
    tkhdPayload.writeUint32(0);
    tkhdPayload.writeUint32(Math.round((totalSamples / sampleRate) * 1000));
    tkhdPayload.writeBytes(new Uint8Array(8));
    tkhdPayload.writeUint16(0);
    tkhdPayload.writeUint16(0);
    tkhdPayload.writeUint16(0x0100);
    tkhdPayload.writeUint16(0);

    const matrix = new Uint32Array([0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000]);

    for (let i = 0; i < matrix.length; i++) {
      tkhdPayload.writeUint32(matrix[i]);
    }
    tkhdPayload.writeUint32(0);
    tkhdPayload.writeUint32(0);
    const tkhdBox = makeBox('tkhd', tkhdPayload.toUint8Array());

    const trakBox = makeBox('trak', concatBuffers([tkhdBox, mdiaBox]));

    const mvhdPayload = new ByteWriter(128);
    mvhdPayload.writeUint32(0);
    mvhdPayload.writeUint32(0);
    mvhdPayload.writeUint32(0);
    mvhdPayload.writeUint32(1000);
    mvhdPayload.writeUint32(Math.round((totalSamples / sampleRate) * 1000));
    mvhdPayload.writeUint32(0x00010000);
    mvhdPayload.writeUint16(0x0100);
    mvhdPayload.writeBytes(new Uint8Array(10));
    for (let i = 0; i < matrix.length; i++) {
      mvhdPayload.writeUint32(matrix[i]);
    }
    mvhdPayload.writeBytes(new Uint8Array(24));
    mvhdPayload.writeUint32(2);
    const mvhdBox = makeBox('mvhd', mvhdPayload.toUint8Array());

    return makeBox('moov', concatBuffers([mvhdBox, trakBox]));
  }

  const dummyOffsets = new Array(chunks.length).fill(0);
  const initialMoov = buildMoov(dummyOffsets);
  const moovSize = initialMoov.length;
  const ftypSize = ftypBox.length;

  let currentOffset = ftypSize + moovSize + mdatHeaderSize;
  const realOffsets: number[] = [];
  for (const chunk of chunks) {
    realOffsets.push(currentOffset);
    currentOffset += chunk.data.length;
  }

  const finalMoovBox = buildMoov(realOffsets);

  const mdatHeader = new Uint8Array(8);
  const mdatView = new DataView(mdatHeader.buffer);
  mdatView.setUint32(0, mdatBoxSize, false);
  mdatView.setUint8(4, 'm'.charCodeAt(0));
  mdatView.setUint8(5, 'd'.charCodeAt(0));
  mdatView.setUint8(6, 'a'.charCodeAt(0));
  mdatView.setUint8(7, 't'.charCodeAt(0));

  const blobParts: BlobPart[] = [
    ftypBox as unknown as BlobPart,
    finalMoovBox as unknown as BlobPart,
    mdatHeader as unknown as BlobPart
  ];
  for (const chunk of chunks) {
    blobParts.push(chunk.data as unknown as BlobPart);
  }

  const mimeType = brand === 'M4R ' ? 'audio/x-m4r' : 'audio/mp4';
  return new Blob(blobParts, { type: mimeType });
}

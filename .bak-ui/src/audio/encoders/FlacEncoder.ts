

import { runWorkerEncoding } from '../workers/workerClient';
import { encodeViaMediaRecorder } from './MediaRecorderHelper';

export interface FlacEncoderOptions {
  bitDepth?: 16 | 24;
  channels?: 1 | 2;
  sampleRate?: number;
  onProgress?: (progress: number) => void;
}

export async function encodeFlac(
  buffer: AudioBuffer,
  options: FlacEncoderOptions = {}
): Promise<Blob> {
  try {
    const arrayBuffer = await runWorkerEncoding('encode-flac', buffer, {
      bitDepth: options.bitDepth || 24,
      channels: options.channels,
      sampleRate: options.sampleRate,
      onProgress: options.onProgress
    });
    return new Blob([arrayBuffer], { type: 'audio/flac' });
  } catch (err) {
    console.warn('Worker FLAC encoding failed, checking MediaRecorder fallback:', err);
    return await encodeViaMediaRecorder(buffer, ['audio/flac', 'audio/x-flac'], {
      sampleRate: options.sampleRate,
      onProgress: options.onProgress
    });
  }
}

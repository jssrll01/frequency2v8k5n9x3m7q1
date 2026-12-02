export interface AudioSelection {
  start: number;
  end: number;
}

export type PlayState = 'idle' | 'playing' | 'paused' | 'recording';

export type TimeFormat = 'hms' | 'seconds' | 'samples' | 'smpte';

export type FadeCurve = 'linear' | 'logarithmic' | 'exponential' | 's-curve';
export type FadeType = 'in' | 'out';
export type FadePosition = 'start' | 'end' | 'selection' | 'playhead';

export interface FadeSettings {
  type: FadeType;
  durationSec: number;
  curve: FadeCurve;
  position: FadePosition;
}

export interface NormalizeSettings {
  targetDb: number;
  scope: 'all' | 'selection';
}

export type SignalType = 'sine' | 'square' | 'sawtooth' | 'triangle' | 'white-noise' | 'pink-noise';

export interface SignalGeneratorSettings {
  type: SignalType;
  frequency: number;
  gainDb: number;
  durationSec: number;
  channels: 1 | 2;
  placement: 'playhead' | 'start' | 'end' | 'replace-selection' | 'new-file';
}

export interface EQSettings {
  enabled: boolean;
  lowGain: number;
  midGain: number;
  highGain: number;
  lowFreq: number;
  midFreq: number;
  highFreq: number;
}

export interface FilterSettings {
  highpassEnabled: boolean;
  highpassFreq: number;
  lowpassEnabled: boolean;
  lowpassFreq: number;
}

export interface CompressorSettings {
  enabled: boolean;
  threshold: number;
  knee: number;
  ratio: number;
  attack: number;
  release: number;
}

export interface AudioHistoryRegionPatch {
  startSample: number;
  channels: Float32Array[];
}

export interface AudioHistoryEntry {
  id: string;
  description: string;
  timestamp: number;
  buffer: AudioBuffer;
  regionPatch?: AudioHistoryRegionPatch;
  selectionBefore?: AudioSelection | null;
  selectionAfter?: AudioSelection | null;
}

export type ExportFormat =
  | 'wav'
  | 'mp3'
  | 'aac'
  | 'm4a'
  | 'flac'
  | 'ogg'
  | 'opus'
  | 'webm'
  | 'aiff'
  | 'caf'
  | 'au'
  | 'raw'
  | 'm4r'
  | 'wma'
  | 'amr'
  | 'mp2';

export interface ExportSettings {
  format: ExportFormat;
  wavBitDepth: 16 | 24 | 32;
  mp3Bitrate: 64 | 96 | 128 | 160 | 192 | 256 | 320;
  aacBitrate?: 64 | 96 | 128 | 160 | 192 | 256 | 320;
  flacBitDepth?: 16 | 24;
  aiffBitDepth?: 16 | 24 | 32;
  auBitDepth?: 8 | 16 | 24 | 32;
  rawBitDepth?: 8 | 16 | 24 | 32;
  rawEndian?: 'little' | 'big';
  sampleRate: number;
  channels: 1 | 2;
  exportScope: 'all' | 'selection';
  fileName: string;
}

export interface RecordingState {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  stream: MediaStream | null;
  audioContext: AudioContext | null;
  analyserNode: AnalyserNode | null;
  peakL: number;
  peakR: number;
}

export type VoiceChangerEnvironment =
  | 'none'
  | 'cathedral'
  | 'bathroom'
  | 'warehouse'
  | 'hall'
  | 'underwater'
  | 'behind-wall'
  | 'cosmic-void';

export type VoiceChangerBandpass =
  | 'none'
  | 'telephone'
  | 'walkie-talkie'
  | 'megaphone'
  | 'am-radio'
  | 'underwater'
  | 'behind-wall';

export interface VoiceChangerSettings {
  presetId?: string;

  pitchSemitones: number;
  ringModFreq: number;
  ringModMix: number;
  robotTone: number;

  bitDepth: number;
  sampleRateKhz: number;
  vinylCrackle: number;
  tapeSaturation: number;
  tapeFlutter: number;
  bandpass: VoiceChangerBandpass;

  environment: VoiceChangerEnvironment;
  reverbMix: number;
  reverbDecay: number;
  reverbDamping: number;
  reverbPreDelay: number;
  stereoWidth: number;

  outputGainDb: number;
  mix: number;
  scope: 'all' | 'selection';
}

export type StemOutputMode = 'vocals-only' | 'music-only' | 'custom-balance' | 'both-stems';

export type VocalRangePreset = 'all' | 'female-high' | 'male-low' | 'speech-lead';

export interface VocalSeparationSettings {
  mode: StemOutputMode;
  vocalBalance: number;
  vocalSensitivity: number;
  stereoCenterWeight: number;
  debleedStrength: number;
  vocalRange: VocalRangePreset;
  preserveStereoAmbience: boolean;
  scope: 'all' | 'selection';
}

export interface VocalSeparationResult {
  vocalBuffer: AudioBuffer;
  instrumentalBuffer: AudioBuffer;
  outputBuffer: AudioBuffer;
}

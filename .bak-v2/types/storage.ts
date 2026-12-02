export interface FolderItem {
  id: string;
  name: string;
  parentId: string | null;
  color?: string;
  createdAt: number;
  updatedAt: number;
}

export interface AudioFileItem {
  id: string;
  name: string;
  folderId: string | null;
  duration: number;
  sampleRate: number;
  numberOfChannels: number;
  format: string;
  size: number;
  blob: Blob;
  waveformPeaks: number[];
  tags: string[];
  createdAt: number;
  updatedAt: number;
  favorite?: boolean;
}

export interface StorageUsage {
  usage: number;
  quota: number;
  percent: number;
  formattedUsage: string;
  formattedQuota: string;
}

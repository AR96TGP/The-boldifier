export enum AppState {
  IDLE = 'IDLE',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export interface ImageResult {
  originalBase64: string;
  generatedBase64: string;
  fileName: string;
}

export interface FileData {
  file: File;
  base64: string;
  mimeType: string;
}
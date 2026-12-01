export interface UploadConfig {
  maxFileSizeMB: number;
  maxFileSizeBytes: number;
  allowedMimeTypes: string[];
  allowedExtensions: string[];
  supportedFormatsLabel: string;
  apiEndpointConfigured: boolean;
  apiEndpointPath: string;
}

export const DEFAULT_UPLOAD_CONFIG: UploadConfig = {
  maxFileSizeMB: 15,
  maxFileSizeBytes: 15 * 1024 * 1024,
  allowedMimeTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
  allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
  supportedFormatsLabel: 'JPG, JPEG, PNG, WebP',
  apiEndpointConfigured: false,
  apiEndpointPath: '/api/v1/remove-background',
};

export interface SelectedImageMeta {
  id: string;
  file?: File;
  filename: string;
  previewUrl: string;
  processedPngUrl?: string;
  processedSizeBytes?: number;
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: string;
  sourceType: 'file' | 'drop' | 'paste' | 'url' | 'sample';
  selectedAt: string;
}

export function formatFileSize(bytes: number): string {
  if (bytes <= 0) return 'External URL';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export const MAX_FILE_BYTES = 1024 * 1024 * 1024; // 1 GB
export const MAX_FILES = 1000;
export const CONCURRENCY = 4;

const MEDIA_EXT = new Set([
  'png', 'jpg', 'jpeg', 'heic', 'heif', 'webp', 'svg', 'gif', 'avif', 'bmp', 'tif', 'tiff',
  'mp4', 'mov', 'mkv', 'webm', 'avi', 'mpeg', 'mpg', 'm4v', '3gp', 'wmv',
]);

export const FILE_ACCEPT = 'image/*,video/*,.heic,.heif,.mkv,.avi,.mpeg,.mpg';

/** Returns a plain-language reason if the file can't be uploaded, otherwise null. */
export function rejectReason(file: File): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const looksLikeMedia = file.type.startsWith('image/') || file.type.startsWith('video/') || MEDIA_EXT.has(ext);
  if (!looksLikeMedia) return "isn't a photo or video";
  if (file.size === 0) return 'is empty';
  if (file.size > MAX_FILE_BYTES) return 'is larger than 1 GB';
  return null;
}

export type UploadStatus = 'queued' | 'uploading' | 'done' | 'error';

export interface UploadItem {
  id: string;
  file: File;
  status: UploadStatus;
  loaded: number;
  error?: string;
}

/** PUT straight to Cloudflare R2 with real byte-level progress. */
export function putFile(url: string, file: File, contentType: string, onProgress: (loaded: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.setRequestHeader('Content-Type', contentType);
    xhr.upload.onprogress = (e) => onProgress(e.loaded);
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      reject(new Error(xhr.status === 403 ? 'Upload link expired. Retry to get a new one.' : `Upload failed (${xhr.status}).`));
    };
    xhr.onerror = () => reject(new Error('Connection lost. Check your internet and retry.'));
    xhr.onabort = () => reject(new Error('Upload cancelled.'));
    xhr.send(file);
  });
}

/** Runs `worker` over `items` with at most `limit` in flight. */
export async function runPool<T>(items: T[], limit: number, worker: (item: T) => Promise<void>) {
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) await worker(items[next++]);
    }),
  );
}

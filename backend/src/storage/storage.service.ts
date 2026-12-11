import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const HOUR = 3600 * 1000;

@Injectable()
export class StorageService {
  private readonly s3: S3Client;
  private readonly bucket: string;

  constructor(config: ConfigService) {
    this.bucket = config.getOrThrow('R2_BUCKET');
    this.s3 = new S3Client({
      region: 'auto',
      endpoint: `https://${config.getOrThrow('R2_ACCOUNT_ID')}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.getOrThrow('R2_ACCESS_KEY_ID'),
        secretAccessKey: config.getOrThrow('R2_SECRET_ACCESS_KEY'),
      },
      // R2 doesn't want the newer default checksum params baked into presigned URLs.
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });
  }

  /** Browser uploads straight to R2; files never pass through this server. */
  uploadUrl(key: string, contentType: string) {
    return getSignedUrl(this.s3, new PutObjectCommand({ Bucket: this.bucket, Key: key, ContentType: contentType }), {
      expiresIn: 6 * 3600,
    });
  }

  /**
   * Viewing URL. The signing time is rounded down to a 6h window, so the same URL is
   * returned for the whole window and the browser can cache images instead of re-downloading.
   */
  viewUrl(key: string) {
    const signingDate = new Date(Math.floor(Date.now() / (6 * HOUR)) * 6 * HOUR);
    return getSignedUrl(this.s3, new GetObjectCommand({ Bucket: this.bucket, Key: key }), {
      expiresIn: 12 * 3600,
      signingDate,
    });
  }

  downloadUrl(key: string, filename: string) {
    const safe = encodeURIComponent(filename);
    return getSignedUrl(
      this.s3,
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ResponseContentDisposition: `attachment; filename*=UTF-8''${safe}`,
      }),
      { expiresIn: 300 },
    );
  }

  async stream(key: string) {
    const res = await this.s3.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
    return res.Body as import('node:stream').Readable;
  }

  /** Delete a single file from R2. Used when deleting pots or media. */
  async deleteFile(key: string) {
    await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }

  /** Delete multiple files from R2. Handles partial failures gracefully. */
  async deleteFiles(keys: string[]): Promise<{ deleted: number; failed: number }> {
    const results = await Promise.allSettled(
      keys.map((key) => this.deleteFile(key))
    );
    
    const failed = results.filter(r => r.status === 'rejected');
    const deleted = results.filter(r => r.status === 'fulfilled');
    
    if (failed.length > 0) {
      console.error(`Failed to delete ${failed.length} of ${keys.length} files from R2`);
      failed.forEach((result, index) => {
        if (result.status === 'rejected') {
          console.error(`  - ${keys[index]}: ${result.reason}`);
        }
      });
    }
    
    return { deleted: deleted.length, failed: failed.length };
  }
}

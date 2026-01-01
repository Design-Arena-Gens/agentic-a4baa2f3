import sharp from 'sharp';
import fs from 'fs';

export interface ThumbnailValidationResult {
  valid: boolean;
  width?: number;
  height?: number;
  size?: number;
  errors: string[];
}

export class ThumbnailValidator {
  private expectedWidth = 1280;
  private expectedHeight = 720;
  private maxSizeBytes = 2 * 1024 * 1024; // 2MB

  async validate(thumbnailPath: string): Promise<ThumbnailValidationResult> {
    const errors: string[] = [];

    try {
      // Check if file exists
      if (!fs.existsSync(thumbnailPath)) {
        return {
          valid: false,
          errors: ['Thumbnail file does not exist'],
        };
      }

      // Get file size
      const stats = fs.statSync(thumbnailPath);
      const size = stats.size;

      if (size > this.maxSizeBytes) {
        errors.push(`Thumbnail size too large: ${(size / 1024 / 1024).toFixed(2)}MB (maximum: 2MB)`);
      }

      // Get image metadata
      const metadata = await sharp(thumbnailPath).metadata();

      if (!metadata.width || !metadata.height) {
        errors.push('Unable to read thumbnail dimensions');
        return { valid: false, errors };
      }

      const width = metadata.width;
      const height = metadata.height;

      // Validate dimensions
      if (width !== this.expectedWidth || height !== this.expectedHeight) {
        errors.push(
          `Invalid dimensions: ${width}x${height} (expected: 1280x720)`
        );
      }

      // Validate format
      const allowedFormats = ['jpeg', 'jpg', 'png'];
      if (!metadata.format || !allowedFormats.includes(metadata.format)) {
        errors.push(`Invalid format: ${metadata.format} (allowed: JPEG, PNG)`);
      }

      return {
        valid: errors.length === 0,
        width,
        height,
        size,
        errors,
      };
    } catch (error: any) {
      return {
        valid: false,
        errors: [`Validation error: ${error.message}`],
      };
    }
  }

  async optimizeThumbnail(inputPath: string, outputPath: string): Promise<void> {
    await sharp(inputPath)
      .resize(this.expectedWidth, this.expectedHeight, {
        fit: 'cover',
        position: 'center',
      })
      .jpeg({ quality: 90 })
      .toFile(outputPath);
  }
}

export const thumbnailValidator = new ThumbnailValidator();

import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';

const execPromise = promisify(exec);

export interface VideoValidationResult {
  valid: boolean;
  duration?: number;
  width?: number;
  height?: number;
  fps?: number;
  hasAudio?: boolean;
  errors: string[];
}

export class VideoValidator {
  private minDuration = 300; // 5 minutes in seconds
  private maxDuration = 600; // 10 minutes in seconds
  private minWidth = 1920;
  private minHeight = 1080;
  private expectedAspectRatio = 16 / 9;

  async validate(videoPath: string): Promise<VideoValidationResult> {
    const errors: string[] = [];

    try {
      // Check if file exists
      if (!fs.existsSync(videoPath)) {
        return {
          valid: false,
          errors: ['Video file does not exist'],
        };
      }

      // Get video metadata using ffprobe
      const command = `ffprobe -v quiet -print_format json -show_format -show_streams "${videoPath}"`;
      const { stdout } = await execPromise(command);
      const metadata = JSON.parse(stdout);

      const videoStream = metadata.streams.find((s: any) => s.codec_type === 'video');
      const audioStream = metadata.streams.find((s: any) => s.codec_type === 'audio');
      const format = metadata.format;

      if (!videoStream) {
        errors.push('No video stream found');
        return { valid: false, errors };
      }

      const duration = parseFloat(format.duration);
      const width = videoStream.width;
      const height = videoStream.height;
      const fps = this.parseFps(videoStream.r_frame_rate);
      const hasAudio = !!audioStream;

      // Validate duration
      if (duration < this.minDuration) {
        errors.push(`Video is too short: ${this.formatDuration(duration)} (minimum: 5 minutes)`);
      }
      if (duration > this.maxDuration) {
        errors.push(`Video is too long: ${this.formatDuration(duration)} (maximum: 10 minutes)`);
      }

      // Validate resolution
      if (width < this.minWidth || height < this.minHeight) {
        errors.push(`Resolution too low: ${width}x${height} (minimum: 1920x1080)`);
      }

      // Validate aspect ratio
      const aspectRatio = width / height;
      const aspectRatioDiff = Math.abs(aspectRatio - this.expectedAspectRatio);
      if (aspectRatioDiff > 0.01) {
        errors.push(`Invalid aspect ratio: ${aspectRatio.toFixed(2)} (expected: 16:9)`);
      }

      // Validate audio
      if (!hasAudio) {
        errors.push('Video has no audio stream');
      }

      // Validate format
      if (format.format_name && !format.format_name.includes('mp4')) {
        errors.push(`Unsupported format: ${format.format_name} (expected: MP4)`);
      }

      return {
        valid: errors.length === 0,
        duration,
        width,
        height,
        fps,
        hasAudio,
        errors,
      };
    } catch (error: any) {
      return {
        valid: false,
        errors: [`Validation error: ${error.message}`],
      };
    }
  }

  private parseFps(fpsString: string): number {
    if (!fpsString) return 0;
    const parts = fpsString.split('/');
    if (parts.length === 2) {
      return parseInt(parts[0]) / parseInt(parts[1]);
    }
    return parseFloat(fpsString);
  }

  private formatDuration(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  }
}

export const videoValidator = new VideoValidator();

import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { videoValidator } from '@/lib/videoValidator';
import { thumbnailValidator } from '@/lib/thumbnailValidator';
import { metadataGenerator } from '@/lib/metadataGenerator';
import { youtubeUploader } from '@/lib/youtube';
import { logger } from '@/lib/logger';
import { scheduler } from '@/lib/scheduler';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    const videoFile = formData.get('video') as File;
    const thumbnailFile = formData.get('thumbnail') as File | null;
    const subject = formData.get('subject') as string;
    const language = (formData.get('language') as string) || 'english';
    const isCrimeFocused = formData.get('isCrimeFocused') === 'true';
    const uploadType = (formData.get('uploadType') as string) || 'immediate';
    const scheduledTime = formData.get('scheduledTime') as string | null;

    if (!videoFile || !subject) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Create temp directories
    const uploadsDir = path.join(process.cwd(), 'uploads');
    const tempDir = path.join(process.cwd(), 'temp');

    if (!existsSync(uploadsDir)) {
      await mkdir(uploadsDir, { recursive: true });
    }
    if (!existsSync(tempDir)) {
      await mkdir(tempDir, { recursive: true });
    }

    // Save video file
    const videoBuffer = Buffer.from(await videoFile.arrayBuffer());
    const videoPath = path.join(tempDir, `video_${Date.now()}.mp4`);
    await writeFile(videoPath, videoBuffer);

    // Validate video
    const validation = await videoValidator.validate(videoPath);
    if (!validation.valid) {
      return NextResponse.json(
        { success: false, error: `Video validation failed: ${validation.errors.join(', ')}` },
        { status: 400 }
      );
    }

    // Save and validate thumbnail if provided
    let thumbnailPath: string | null = null;
    if (thumbnailFile) {
      const thumbnailBuffer = Buffer.from(await thumbnailFile.arrayBuffer());
      thumbnailPath = path.join(tempDir, `thumbnail_${Date.now()}.jpg`);
      await writeFile(thumbnailPath, thumbnailBuffer);

      const thumbnailValidation = await thumbnailValidator.validate(thumbnailPath);
      if (!thumbnailValidation.valid) {
        return NextResponse.json(
          { success: false, error: `Thumbnail validation failed: ${thumbnailValidation.errors.join(', ')}` },
          { status: 400 }
        );
      }
    }

    // Generate metadata
    const generatedMetadata = metadataGenerator.generateMetadata(
      subject,
      language as any,
      isCrimeFocused
    );

    // Sanitize metadata for compliance
    const sanitizedTitle = metadataGenerator.sanitizeForCompliance(generatedMetadata.title);
    const sanitizedDescription = metadataGenerator.sanitizeForCompliance(generatedMetadata.description);

    if (uploadType === 'scheduled' && scheduledTime) {
      // Add to queue for scheduled upload
      const scheduled = scheduler.addToQueue({
        videoPath,
        thumbnailPath,
        title: sanitizedTitle,
        subject,
        language: language as any,
        isCrimeFocused,
        scheduledTime,
      });

      return NextResponse.json({
        success: true,
        queued: true,
        scheduledTime: scheduled.scheduledTime,
        title: sanitizedTitle,
      });
    }

    // Immediate upload
    const uploadResult = await youtubeUploader.uploadVideo(
      videoPath,
      thumbnailPath,
      {
        title: sanitizedTitle,
        description: sanitizedDescription,
        tags: generatedMetadata.tags,
        categoryId: '24', // Entertainment
        language: language === 'hindi' ? 'hi' : 'en',
        privacyStatus: 'public',
        playlistId: process.env.DEFAULT_PLAYLIST_ID,
      }
    );

    // Log the upload
    logger.log({
      timestamp: new Date().toISOString(),
      videoId: uploadResult.videoId,
      videoUrl: uploadResult.videoUrl,
      title: sanitizedTitle,
      status: uploadResult.success ? 'success' : 'failed',
      error: uploadResult.error,
      metadata: {
        subject,
        language,
        duration: validation.duration,
        resolution: `${validation.width}x${validation.height}`,
      },
    });

    return NextResponse.json({
      success: uploadResult.success,
      videoId: uploadResult.videoId,
      videoUrl: uploadResult.videoUrl,
      error: uploadResult.error,
      metadata: {
        title: sanitizedTitle,
        tags: generatedMetadata.tags,
        hashtags: generatedMetadata.hashtags,
      },
    });
  } catch (error: any) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

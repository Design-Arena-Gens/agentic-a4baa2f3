import { NextResponse } from 'next/server';
import { scheduler } from '@/lib/scheduler';
import { youtubeUploader } from '@/lib/youtube';
import { metadataGenerator } from '@/lib/metadataGenerator';
import { logger } from '@/lib/logger';

export async function POST() {
  try {
    const pendingUploads = scheduler.getPendingUploads();
    let processed = 0;

    for (const upload of pendingUploads) {
      try {
        scheduler.updateUploadStatus(upload.id, 'processing');

        // Generate metadata
        const generatedMetadata = metadataGenerator.generateMetadata(
          upload.subject,
          upload.language,
          upload.isCrimeFocused
        );

        // Sanitize metadata
        const sanitizedTitle = metadataGenerator.sanitizeForCompliance(generatedMetadata.title);
        const sanitizedDescription = metadataGenerator.sanitizeForCompliance(generatedMetadata.description);

        // Upload to YouTube
        const uploadResult = await youtubeUploader.uploadVideo(
          upload.videoPath,
          upload.thumbnailPath,
          {
            title: sanitizedTitle,
            description: sanitizedDescription,
            tags: generatedMetadata.tags,
            categoryId: '24',
            language: upload.language === 'hindi' ? 'hi' : 'en',
            privacyStatus: 'public',
            playlistId: process.env.DEFAULT_PLAYLIST_ID,
          }
        );

        // Log result
        logger.log({
          timestamp: new Date().toISOString(),
          videoId: uploadResult.videoId,
          videoUrl: uploadResult.videoUrl,
          title: sanitizedTitle,
          status: uploadResult.success ? 'success' : 'failed',
          error: uploadResult.error,
        });

        // Update queue status
        if (uploadResult.success) {
          scheduler.updateUploadStatus(upload.id, 'completed');
          processed++;
        } else {
          scheduler.updateUploadStatus(upload.id, 'failed', uploadResult.error);
        }
      } catch (error: any) {
        scheduler.updateUploadStatus(upload.id, 'failed', error.message);
        logger.log({
          timestamp: new Date().toISOString(),
          title: upload.title,
          status: 'failed',
          error: error.message,
        });
      }
    }

    return NextResponse.json({
      success: true,
      processed,
      total: pendingUploads.length,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

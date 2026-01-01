import { google } from 'googleapis';
import fs from 'fs';

const youtube = google.youtube('v3');

export interface VideoMetadata {
  title: string;
  description: string;
  tags: string[];
  categoryId: string;
  language: string;
  privacyStatus: 'public' | 'private' | 'unlisted';
  publishAt?: string;
  playlistId?: string;
}

export interface UploadResult {
  success: boolean;
  videoId?: string;
  videoUrl?: string;
  error?: string;
}

export class YouTubeUploader {
  private oauth2Client: any;

  constructor() {
    this.oauth2Client = new google.auth.OAuth2(
      process.env.YOUTUBE_CLIENT_ID,
      process.env.YOUTUBE_CLIENT_SECRET,
      process.env.YOUTUBE_REDIRECT_URI
    );

    if (process.env.YOUTUBE_ACCESS_TOKEN && process.env.YOUTUBE_REFRESH_TOKEN) {
      this.oauth2Client.setCredentials({
        access_token: process.env.YOUTUBE_ACCESS_TOKEN,
        refresh_token: process.env.YOUTUBE_REFRESH_TOKEN,
      });
    }
  }

  getAuthUrl(): string {
    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: [
        'https://www.googleapis.com/auth/youtube.upload',
        'https://www.googleapis.com/auth/youtube',
        'https://www.googleapis.com/auth/youtube.force-ssl'
      ],
      prompt: 'consent'
    });
  }

  async setCredentials(code: string) {
    const { tokens } = await this.oauth2Client.getToken(code);
    this.oauth2Client.setCredentials(tokens);
    return tokens;
  }

  async uploadVideo(
    videoPath: string,
    thumbnailPath: string | null,
    metadata: VideoMetadata
  ): Promise<UploadResult> {
    try {
      const fileSize = fs.statSync(videoPath).size;

      const res = await youtube.videos.insert({
        auth: this.oauth2Client,
        part: ['snippet', 'status'],
        requestBody: {
          snippet: {
            title: metadata.title,
            description: metadata.description,
            tags: metadata.tags,
            categoryId: metadata.categoryId,
            defaultLanguage: metadata.language,
          },
          status: {
            privacyStatus: metadata.privacyStatus,
            publishAt: metadata.publishAt,
            selfDeclaredMadeForKids: false,
          },
        },
        media: {
          body: fs.createReadStream(videoPath),
        },
      });

      const videoId = res.data.id;

      if (!videoId) {
        throw new Error('Failed to get video ID from upload response');
      }

      // Upload thumbnail if provided
      if (thumbnailPath && fs.existsSync(thumbnailPath)) {
        await youtube.thumbnails.set({
          auth: this.oauth2Client,
          videoId: videoId,
          media: {
            body: fs.createReadStream(thumbnailPath),
          },
        });
      }

      // Add to playlist if specified
      if (metadata.playlistId) {
        await youtube.playlistItems.insert({
          auth: this.oauth2Client,
          part: ['snippet'],
          requestBody: {
            snippet: {
              playlistId: metadata.playlistId,
              resourceId: {
                kind: 'youtube#video',
                videoId: videoId,
              },
            },
          },
        });
      }

      return {
        success: true,
        videoId: videoId,
        videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
      };
    } catch (error: any) {
      console.error('Upload error:', error);
      return {
        success: false,
        error: error.message || 'Unknown error occurred',
      };
    }
  }

  async refreshAccessToken() {
    try {
      const { credentials } = await this.oauth2Client.refreshAccessToken();
      this.oauth2Client.setCredentials(credentials);
      return credentials;
    } catch (error) {
      console.error('Token refresh error:', error);
      throw error;
    }
  }
}

export const youtubeUploader = new YouTubeUploader();

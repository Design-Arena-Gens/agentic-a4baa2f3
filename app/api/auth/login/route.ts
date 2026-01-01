import { NextResponse } from 'next/server';
import { youtubeUploader } from '@/lib/youtube';

export async function GET() {
  try {
    const authUrl = youtubeUploader.getAuthUrl();
    return NextResponse.redirect(authUrl);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

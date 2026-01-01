import { NextResponse } from 'next/server';

export async function GET() {
  const authenticated = !!(
    process.env.YOUTUBE_ACCESS_TOKEN &&
    process.env.YOUTUBE_REFRESH_TOKEN
  );

  return NextResponse.json({ authenticated });
}

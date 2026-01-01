import { NextRequest, NextResponse } from 'next/server';
import { youtubeUploader } from '@/lib/youtube';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get('code');

    if (!code) {
      return NextResponse.json(
        { error: 'No authorization code provided' },
        { status: 400 }
      );
    }

    const tokens = await youtubeUploader.setCredentials(code);

    // In production, save these tokens securely
    // For now, display them to be added to .env
    return new NextResponse(
      `
      <html>
        <head>
          <title>Authentication Successful</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
              background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
              color: #fff;
              display: flex;
              justify-content: center;
              align-items: center;
              min-height: 100vh;
              margin: 0;
            }
            .container {
              background: #0f3460;
              padding: 2rem;
              border-radius: 12px;
              max-width: 600px;
              box-shadow: 0 8px 32px rgba(0,0,0,0.3);
            }
            h1 { color: #4ade80; margin-top: 0; }
            .token-box {
              background: #16213e;
              padding: 1rem;
              border-radius: 8px;
              margin: 1rem 0;
              word-break: break-all;
              font-family: monospace;
              font-size: 0.875rem;
            }
            button {
              background: #4ade80;
              color: #000;
              border: none;
              padding: 0.75rem 1.5rem;
              border-radius: 8px;
              font-weight: 600;
              cursor: pointer;
              margin-top: 1rem;
            }
            button:hover { background: #22c55e; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>✅ Authentication Successful!</h1>
            <p>Add these tokens to your .env file:</p>

            <div class="token-box">
              <strong>YOUTUBE_ACCESS_TOKEN=</strong><br/>
              ${tokens.access_token || ''}
            </div>

            <div class="token-box">
              <strong>YOUTUBE_REFRESH_TOKEN=</strong><br/>
              ${tokens.refresh_token || ''}
            </div>

            <p style="margin-top: 1.5rem; font-size: 0.875rem; color: #cbd5e1;">
              <strong>Note:</strong> Save these tokens securely in your .env file and restart the application.
            </p>

            <button onclick="window.location.href='/'">
              Return to Dashboard
            </button>
          </div>
        </body>
      </html>
      `,
      {
        status: 200,
        headers: {
          'Content-Type': 'text/html',
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

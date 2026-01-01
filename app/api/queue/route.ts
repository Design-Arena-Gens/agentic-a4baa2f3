import { NextResponse } from 'next/server';
import { scheduler } from '@/lib/scheduler';

export async function GET() {
  try {
    const queue = scheduler.getQueue();
    return NextResponse.json({ queue });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

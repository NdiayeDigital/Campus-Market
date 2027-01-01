import { NextRequest } from 'next/server';
import handler from '../../../../server-api/event-share.js';
import { runLegacyApiHandler } from '@/lib/server/nextjs-route-adapter';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  return runLegacyApiHandler(handler, req);
}

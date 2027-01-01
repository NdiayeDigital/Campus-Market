import { NextRequest } from 'next/server';
import handler from '../../../../server-api/get-r2-upload-url.js';
import { runLegacyApiHandler } from '@/lib/server/nextjs-route-adapter';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  return runLegacyApiHandler(handler, req);
}

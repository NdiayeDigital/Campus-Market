import { NextRequest } from 'next/server';
import handler from '../../../../server-api/create-subscription-checkout.js';
import { runLegacyApiHandler } from '@/lib/server/nextjs-route-adapter';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  return runLegacyApiHandler(handler, req);
}

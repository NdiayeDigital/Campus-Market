import { NextRequest, NextResponse } from 'next/server';

type LegacyHandler = (req: Record<string, unknown>, res: Record<string, unknown>) => Promise<unknown> | unknown;

/**
 * Adapte un handler Vercel Serverless historique `(req, res)` vers un Route Handler Next.js App Router.
 * Préserve le corps brut (`rawBody`) pour la validation cryptographique HMAC (ex: webhook SasPay)
 * tout en conservant 100 % de la logique métier et sécurité existante.
 */
export async function runLegacyApiHandler(
  handler: LegacyHandler,
  request: NextRequest,
  extraQuery: Record<string, string> = {},
): Promise<NextResponse> {
  const headersObj: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    headersObj[key.toLowerCase()] = value;
  });

  const queryObj: Record<string, string> = { ...extraQuery };
  request.nextUrl.searchParams.forEach((value, key) => {
    queryObj[key] = value;
  });

  let rawBody = '';
  let parsedBody: unknown = undefined;

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    rawBody = await request.text();
    if (rawBody) {
      try {
        parsedBody = JSON.parse(rawBody);
      } catch {
        parsedBody = rawBody;
      }
    }
  }

  let statusCode = 200;
  const resHeaders = new Headers();
  let responseBody: BodyInit | null = null;
  let finished = false;

  const mockReq = {
    method: request.method,
    headers: headersObj,
    query: queryObj,
    body: parsedBody,
    rawBody,
    url: request.url,
  };

  const mockRes = {
    status(code: number) {
      statusCode = code;
      return mockRes;
    },
    setHeader(name: string, value: string | string[]) {
      if (Array.isArray(value)) {
        resHeaders.set(name, value.join(', '));
      } else {
        resHeaders.set(name, String(value));
      }
      return mockRes;
    },
    json(data: unknown) {
      if (!resHeaders.has('Content-Type')) {
        resHeaders.set('Content-Type', 'application/json; charset=utf-8');
      }
      responseBody = JSON.stringify(data);
      finished = true;
      return mockRes;
    },
    send(data: unknown) {
      if (typeof data === 'object' && data !== null && !Buffer.isBuffer(data)) {
        return mockRes.json(data);
      }
      responseBody = Buffer.isBuffer(data) ? new Uint8Array(data) : String(data ?? '');
      finished = true;
      return mockRes;
    },
    end(data?: unknown) {
      if (data !== undefined && !finished) {
        responseBody = String(data);
      }
      finished = true;
      return mockRes;
    },
  };

  await handler(mockReq, mockRes);

  return new NextResponse(responseBody, {
    status: statusCode,
    headers: resHeaders,
  });
}

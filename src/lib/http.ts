import { NextRequest, NextResponse } from 'next/server';

function resolveAllowedOrigin(request: NextRequest): string {
  const configured = process.env.CORS_ALLOWED_ORIGINS?.trim();
  if (!configured || configured === '*') {
    return '*';
  }
  const origins = configured.split(',').map((item) => item.trim()).filter(Boolean);
  const reqOrigin = request.headers.get('origin');
  if (reqOrigin && origins.includes(reqOrigin)) {
    return reqOrigin;
  }
  return origins[0] ?? '*';
}

export function buildCorsHeaders(request: NextRequest): HeadersInit {
  return {
    'Access-Control-Allow-Origin': resolveAllowedOrigin(request),
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-API-Key',
    'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
  };
}

export function handleCorsPreflight(request: NextRequest): NextResponse {
  return new NextResponse(null, {
    status: 204,
    headers: buildCorsHeaders(request),
  });
}

export function verifyOptionalApiKey(request: NextRequest): NextResponse | null {
  const configuredKey = process.env.ANKARA_CEPTE_API_KEY?.trim();
  if (!configuredKey) {
    return null;
  }

  const headerKey = request.headers.get('x-api-key')?.trim();
  const authHeader = request.headers.get('authorization')?.trim();
  const bearerKey = authHeader?.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : null;

  if (headerKey === configuredKey || bearerKey === configuredKey) {
    return null;
  }

  return NextResponse.json(
    {
      error: 'Unauthorized',
      message: 'Geçerli bir X-API-Key veya Bearer token gerekli.',
    },
    {
      status: 401,
      headers: buildCorsHeaders(request),
    }
  );
}

export function jsonOk(
  request: NextRequest,
  payload: unknown,
  status = 200
): NextResponse {
  return NextResponse.json(payload, {
    status,
    headers: buildCorsHeaders(request),
  });
}

export function jsonError(
  request: NextRequest,
  status: number,
  error: string,
  message: string
): NextResponse {
  return NextResponse.json(
    { error, message },
    {
      status,
      headers: buildCorsHeaders(request),
    }
  );
}

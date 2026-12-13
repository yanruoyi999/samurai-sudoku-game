import { defaultsOn } from "@/lib/region-policy";

export const dynamic = 'force-dynamic';

export function GET(request: Request) {
  const enabled =
    process.env.VERCEL === '1' &&
    process.env.VERCEL_ENV === 'production' &&
    defaultsOn(request.headers.get('x-vercel-ip-country') ?? '') &&
    request.headers.get('sec-gpc') !== '1' &&
    request.headers.get('dnt') !== '1';

  return Response.json(enabled, {
    headers: {
      'Cache-Control': 'private, no-store',
      // CacheStorage rejects Vary: *, including for clients with the older service worker.
      Vary: '*',
    },
  });
}

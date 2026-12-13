// Limited to site usage measurement. Unknown or malformed regions require an explicit choice.
const optOutRegions = new Set(['US', 'HK', 'JP', 'AU', 'NZ']);

// Revert India to opt-in before the May 2027 DPDP commencement window.
function defaultsOn(country: string) {
  return optOutRegions.has(country) ||
    (country === 'IN' && Date.now() < Date.UTC(2027, 4, 1));
}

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

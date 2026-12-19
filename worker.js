import standard from './public/community/latest.json';
import gecko from './public/community/latest-gecko.json';

// The Android updater sends the installed version code, without a variant flag.
// Keep prior GeckoView releases in this list when a new one ships.
const geckoBuilds = new Set(['142', '144', '146', '148', '150', '152', '154', '156', '158', '160', '162', '164', '166', '168', '170', '172', '174', String(gecko.version_code)]);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/community/latest.json') return env.ASSETS.fetch(request);
    if (!['GET', 'HEAD'].includes(request.method)) {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    }
    const installed = url.searchParams.get('installed');
    const manifest = { ...(geckoBuilds.has(installed) ? gecko : standard) };
    // Older clients ignore policy. Only consult it when offering a compatible upgrade.
    if (Number(installed) >= 151 && Number(installed) < manifest.version_code) {
      try {
        manifest.force_update = await required(manifest);
      } catch {
        // An interrupted check must not rescind a previously confirmed requirement.
        return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } });
      }
    }
    return new Response(request.method === 'HEAD' ? null : JSON.stringify(manifest), {
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  },
};

export async function required(manifest, send = fetch) {
  const build = manifest.version_code, sha256 = manifest.sha256;
  const response = await send('https://ttbuviubnrmjhhpsaygs.supabase.co/functions/v1/dgzz/GetUpdatePolicy', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ build, sha256 }), signal: AbortSignal.timeout(2700),
  });
  if (!response.ok) throw Error('Policy unavailable');
  const policy = await response.json();
  if (policy.status !== 'OK' || policy.build !== build || policy.sha256 !== sha256 ||
      (policy.force_update !== null && typeof policy.force_update !== 'boolean')) throw Error('Invalid policy');
  return policy.force_update ?? (manifest.force_update === true);
}

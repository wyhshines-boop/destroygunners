import standard from './public/community/latest.json';
import gecko from './public/community/latest-gecko.json';

// The Android updater sends the installed version code, without a variant flag.
// Keep prior GeckoView releases in this list when a new one ships.
const geckoBuilds = new Set(['142', '144', '146', '148', '150', String(gecko.version_code)]);

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/community/latest.json') return env.ASSETS.fetch(request);
    if (!['GET', 'HEAD'].includes(request.method)) {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    }
    const manifest = geckoBuilds.has(url.searchParams.get('installed')) ? gecko : standard;
    return new Response(request.method === 'HEAD' ? null : JSON.stringify(manifest), {
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  },
};

const LICENSE_WORKER_ORIGIN = 'https://silent-tooth-a403.llb1111xxx.workers.dev';
const ADMIN_ASSET_PREFIX = '/admin-assets';
const ALLOWED_ASSET_PATH = /^\/assets\/[A-Za-z0-9._/-]+$/;
const ALLOWED_ASSET_EXTENSION = /\.(?:css|eot|gif|ico|js|otf|png|svg|ttf|wasm|webp|woff2?)$/i;

interface Env {
  LICENSE_WORKER_ORIGIN?: string;
}

export const onRequest = async ({ request, env }: { request: Request; env: Env }) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
  }

  const incoming = new URL(request.url);
  const workerPath = incoming.pathname.slice(ADMIN_ASSET_PREFIX.length);
  if (
    !ALLOWED_ASSET_PATH.test(workerPath) ||
    workerPath.split('/').includes('..') ||
    !ALLOWED_ASSET_EXTENSION.test(workerPath)
  ) {
    return new Response('Not found', { status: 404 });
  }

  const workerOrigin = env.LICENSE_WORKER_ORIGIN || LICENSE_WORKER_ORIGIN;
  const upstream = new URL(`${workerPath}${incoming.search}`, workerOrigin);
  const headers = new Headers(request.headers);
  headers.delete('Authorization');
  headers.delete('Cookie');

  try {
    const response = await fetch(new Request(upstream, { method: request.method, headers }));
    if (request.method === 'HEAD' || !response.ok || !response.headers.get('content-type')?.includes('text/css')) {
      return response;
    }

    const css = (await response.text()).replace(/url\((\s*["']?)\/assets\//gi, 'url($1/admin-assets/assets/');
    const responseHeaders = new Headers(response.headers);
    responseHeaders.delete('Content-Length');
    responseHeaders.delete('Content-Encoding');
    return new Response(css, { status: response.status, statusText: response.statusText, headers: responseHeaders });
  } catch {
    return new Response('管理页面资源暂时不可用，请稍后重试。', {
      status: 502,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }
};

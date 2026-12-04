const LICENSE_WORKER_ORIGIN = 'https://silent-tooth-a403.llb1111xxx.workers.dev';

interface Env {
  LICENSE_WORKER_ORIGIN?: string;
}

export const onRequest = async ({ request, env }: { request: Request; env: Env }) => {
  const incoming = new URL(request.url);
  const upstream = new URL('/admin', env.LICENSE_WORKER_ORIGIN || LICENSE_WORKER_ORIGIN);
  upstream.search = incoming.search;

  try {
    const response = await fetch(new Request(upstream, request));
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) return response;

    const html = (await response.text()).replace(/((?:src|href)\s*=\s*["'])\/assets\//gi, '$1/admin-assets/assets/');
    const headers = new Headers(response.headers);
    headers.delete('Content-Length');
    headers.delete('Content-Encoding');
    return new Response(html, { status: response.status, statusText: response.statusText, headers });
  } catch {
    return new Response('授权管理页面暂时不可用，请稍后重试。', {
      status: 502,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }
};

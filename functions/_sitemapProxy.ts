export interface PagesEnv {
  ASSETS: { fetch: (request: Request | string) => Promise<Response> };
  API_BASE_URL?: string;
}

export async function proxySitemap(
  env: PagesEnv,
  request: Request,
  backendPath: string,
): Promise<Response> {
  const apiBase = (env.API_BASE_URL || 'https://api.eroticscans.org/api').replace(/\/+$/, '');
  try {
    const upstream = await fetch(`${apiBase}${backendPath}`, {
      headers: { Accept: 'application/xml, text/xml' },
    });
    if (upstream.ok) {
      const xml = await upstream.text();
      return new Response(xml, {
        status: 200,
        headers: {
          'Content-Type': 'application/xml; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
        },
      });
    }
  } catch {
    // Fall back to static asset if available
  }

  return env.ASSETS.fetch(request);
}

import type { PagesEnv } from '../_sitemapProxy';
import {
  SITE_URL,
  breadcrumbJsonLd,
  cleanText,
  injectMetaIntoHtml,
  truncate,
} from '../_htmlMeta';

export const onRequestGet = async (context: {
  request: Request;
  env: PagesEnv;
  params: { slug?: string | string[] };
}): Promise<Response> => {
  const { request, env, params } = context;
  const slugParts = Array.isArray(params.slug)
    ? params.slug
    : params.slug
      ? [params.slug]
      : [];
  const slug = slugParts[0];

  const assetUrl = new URL('/index.html', request.url);
  const baseResponse = await env.ASSETS.fetch(assetUrl.toString());

  if (!slug || slugParts.length > 1) return baseResponse;

  const fallbackName = slug
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
  let genreName = fallbackName;
  let genreDesc = `Explore ${fallbackName} BL manga, gay romance, and LGBTQ+ webtoons on eroticScan.`;

  const apiBase = (
    env.API_BASE_URL || 'https://api.eroticscans.org/api'
  ).replace(/\/+$/, '');
  try {
    const res = await fetch(`${apiBase}/catalog/discovery`, {
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data: any = await res.json();
      const match = Array.isArray(data?.genres)
        ? data.genres.find((g: any) => g?.slug === slug)
        : null;
      if (match?.name) {
        genreName = cleanText(match.name);
        genreDesc = truncate(
          match.description ||
            `Explore ${genreName} BL manga, gay romance, and LGBTQ+ webtoons on eroticScan.`,
        );
      }
    }
  } catch {
    // Use clean fallback genre metadata
  }

  const canonical = `${SITE_URL}/genres/${encodeURIComponent(slug)}`;

  const title = /\bbl\b/i.test(genreName)
    ? `${genreName} Manga & Stories – eroticScan`
    : `${genreName} BL Manga & Stories – eroticScan`;

  return injectMetaIntoHtml(baseResponse, {
    title,
    description: genreDesc,
    canonical,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: `${genreName} Stories`,
        description: genreDesc,
        url: canonical,
        isPartOf: { '@type': 'WebSite', name: 'eroticScan', url: `${SITE_URL}/` },
      },
      breadcrumbJsonLd([
        { name: 'Home', path: '/' },
        { name: 'Browse', path: '/browse' },
        { name: genreName, path: `/genres/${encodeURIComponent(slug)}` },
      ]),
    ],
  });
};

import type { PagesEnv } from '../_sitemapProxy';
import { injectMetaIntoHtml } from '../book/[[slug]]';

const SITE_URL = 'https://eroticscans.org';
const DEFAULT_IMAGE = `${SITE_URL}/og-image.png`;

function escapeText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function truncate(value: string, max = 160): string {
  const clean = escapeText(value);
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}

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

  // /series/book/:bookId is handled separately by client canonical -> /book/:slug
  if (!slug || slug === 'book' || slugParts.length > 1) return baseResponse;

  const apiBase = (env.API_BASE_URL || 'https://api.eroticscans.org/api').replace(/\/+$/, '');
  try {
    const res = await fetch(`${apiBase}/series/${encodeURIComponent(slug)}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return baseResponse;
    const series: any = await res.json();
    const name = series?.name || series?.title;
    if (!name) return baseResponse;

    const canonicalSlug = series.slug || slug;
    const canonical = `${SITE_URL}/series/${encodeURIComponent(canonicalSlug)}`;
    const title = `${escapeText(name)} – Series on eroticScan`;
    const description = truncate(
      series.description ||
        `Explore ${name} on eroticScan — BL manga, gay romance and LGBTQ+ stories.`,
    );
    const rawImage = series.coverUrl || series.cover_image;
    const image =
      rawImage && /^https?:\/\//i.test(rawImage) ? rawImage : DEFAULT_IMAGE;

    const jsonLd: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'CreativeWorkSeries',
      name: escapeText(name),
      url: canonical,
      description,
      image,
      publisher: { '@type': 'Organization', name: 'eroticScan', url: SITE_URL },
    };

    return injectMetaIntoHtml(baseResponse, {
      title,
      description,
      canonical,
      image,
      ogType: 'website',
      jsonLd,
    });
  } catch {
    return baseResponse;
  }
};

import type { PagesEnv } from '../_sitemapProxy';
import {
  DEFAULT_OG_IMAGE,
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

  // Permanent 301 redirect: legacy /series/book/:slug -> canonical /book/:slug
  if (slug === 'book' && slugParts.length === 2 && slugParts[1].trim()) {
    const rawBookSlug = slugParts[1].trim();
    let decodedSlug = rawBookSlug;
    try {
      decodedSlug = decodeURIComponent(rawBookSlug);
    } catch {
      decodedSlug = rawBookSlug;
    }
    const reqUrl = new URL(request.url);
    const location = `${SITE_URL}/book/${encodeURIComponent(decodedSlug)}${reqUrl.search}`;
    return new Response(null, {
      status: 301,
      headers: {
        Location: location,
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }

  const assetUrl = new URL('/index.html', request.url);
  const baseResponse = await env.ASSETS.fetch(assetUrl.toString());

  // /series directory index
  if (slugParts.length === 0) {
    const description =
      'Explore ongoing, completed, and upcoming BL manga, gay romance, and LGBTQ+ series on eroticScan.';
    return injectMetaIntoHtml(baseResponse, {
      title: 'BL Manga & Webtoon Series – eroticScan',
      description,
      canonical: `${SITE_URL}/series`,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Series Directory',
          description,
          url: `${SITE_URL}/series`,
          isPartOf: { '@type': 'WebSite', name: 'eroticScan', url: `${SITE_URL}/` },
        },
        breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Series', path: '/series' },
        ]),
      ],
    });
  }

  if (slugParts.length > 1) return baseResponse;

  const apiBase = (
    env.API_BASE_URL || 'https://api.eroticscans.org/api'
  ).replace(/\/+$/, '');
  try {
    const res = await fetch(`${apiBase}/series/${encodeURIComponent(slug)}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return baseResponse;
    const series: any = await res.json();
    const rawName = series?.name || series?.title;
    if (!rawName) return baseResponse;

    const name = cleanText(rawName);
    const canonicalSlug = series.slug || slug;
    const canonical = `${SITE_URL}/series/${encodeURIComponent(canonicalSlug)}`;
    const description = truncate(
      series.description ||
        `Explore ${name} on eroticScan — BL manga, gay romance and LGBTQ+ stories.`,
    );
    const rawImage = series.coverUrl || series.cover_image;
    const image =
      rawImage && /^https?:\/\//i.test(rawImage) ? rawImage : DEFAULT_OG_IMAGE;

    const seriesJsonLd: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'CreativeWorkSeries',
      name,
      url: canonical,
      description,
      image,
      publisher: { '@type': 'Organization', name: 'eroticScan', url: SITE_URL },
    };

    const breadcrumbs = breadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: 'Series', path: '/series' },
      { name, path: `/series/${encodeURIComponent(canonicalSlug)}` },
    ]);

    return injectMetaIntoHtml(baseResponse, {
      title: `${name} – Series on eroticScan`,
      description,
      canonical,
      image,
      ogType: 'website',
      jsonLd: [seriesJsonLd, breadcrumbs],
    });
  } catch {
    return baseResponse;
  }
};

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

  const assetUrl = new URL('/index.html', request.url);
  const baseResponse = await env.ASSETS.fetch(assetUrl.toString());

  if (!slug || slugParts.length > 1) return baseResponse;

  const apiBase = (
    env.API_BASE_URL || 'https://api.eroticscans.org/api'
  ).replace(/\/+$/, '');

  try {
    const res = await fetch(`${apiBase}/books/${encodeURIComponent(slug)}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return baseResponse;
    const book: any = await res.json();
    if (!book?.title) return baseResponse;

    const canonicalSlug = book.slug || slug;
    const canonical = `${SITE_URL}/book/${encodeURIComponent(canonicalSlug)}`;
    const titleText = cleanText(book.title);
    const genres: string[] = Array.isArray(book.genres)
      ? book.genres
          .map((g: any) => (typeof g === 'string' ? g : g?.name))
          .filter(Boolean)
      : [];
    const fallbackDesc = genres.length > 0
      ? `Read ${titleText} (${genres.slice(0, 3).join(', ')}) on eroticScan — BL manga, gay romance and LGBTQ+ stories.`
      : `Read ${titleText} on eroticScan — BL manga, gay romance and LGBTQ+ stories.`;
    const description = truncate(book.description || book.summary || fallbackDesc);
    const image =
      book.coverUrl && /^https?:\/\//i.test(book.coverUrl)
        ? book.coverUrl
        : DEFAULT_OG_IMAGE;

    const bookJsonLd: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Book',
      name: titleText,
      url: canonical,
      description,
      image,
      publisher: { '@type': 'Organization', name: 'eroticScan', url: SITE_URL },
    };
    if (book.author?.name) {
      bookJsonLd.author = { '@type': 'Person', name: book.author.name };
    }
    if (book.artist?.name) {
      bookJsonLd.illustrator = { '@type': 'Person', name: book.artist.name };
    }
    if (genres.length > 0) {
      bookJsonLd.genre = genres;
    }
    if (book.publishedAt || book.releaseDate) {
      bookJsonLd.datePublished = book.publishedAt || book.releaseDate;
    }
    if (book.language?.name) {
      bookJsonLd.inLanguage = book.language.name;
    }

    const seriesSlug = book.series?.slug || book.series?.id;
    const seriesName = book.series?.name || book.series?.title;
    if (seriesName && seriesSlug) {
      bookJsonLd.isPartOf = {
        '@type': 'CreativeWorkSeries',
        name: cleanText(seriesName),
        url: `${SITE_URL}/series/${encodeURIComponent(seriesSlug)}`,
      };
    }

    const breadcrumbs =
      seriesName && seriesSlug
        ? breadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Series', path: '/series' },
            {
              name: cleanText(seriesName),
              path: `/series/${encodeURIComponent(seriesSlug)}`,
            },
            { name: titleText, path: `/book/${encodeURIComponent(canonicalSlug)}` },
          ])
        : breadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Browse', path: '/browse' },
            { name: titleText, path: `/book/${encodeURIComponent(canonicalSlug)}` },
          ]);

    return injectMetaIntoHtml(baseResponse, {
      title: `${titleText} – Read on eroticScan`,
      description,
      canonical,
      image,
      ogType: 'book',
      jsonLd: [bookJsonLd, breadcrumbs],
    });
  } catch {
    return baseResponse;
  }
};

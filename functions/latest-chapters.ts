import type { PagesEnv } from './_sitemapProxy';
import { SITE_URL, breadcrumbJsonLd, injectMetaIntoHtml } from './_htmlMeta';

export const onRequestGet = async (context: {
  request: Request;
  env: PagesEnv;
}): Promise<Response> => {
  const baseResponse = await context.env.ASSETS.fetch(
    new URL('/index.html', context.request.url).toString(),
  );
  const description =
    'Browse the latest published BL manga, gay romance, and LGBTQ+ webtoon chapters on eroticScan.';

  return injectMetaIntoHtml(baseResponse, {
    title: 'Latest Chapters – BL Manga & Webtoon Updates | eroticScan',
    description,
    canonical: `${SITE_URL}/latest-chapters`,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Latest Chapters',
        description,
        url: `${SITE_URL}/latest-chapters`,
        isPartOf: { '@type': 'WebSite', name: 'eroticScan', url: `${SITE_URL}/` },
      },
      breadcrumbJsonLd([
        { name: 'Home', path: '/' },
        { name: 'Latest Chapters', path: '/latest-chapters' },
      ]),
    ],
  });
};

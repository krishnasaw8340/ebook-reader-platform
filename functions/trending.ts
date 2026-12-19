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
    'Discover trending BL manga, gay romance, and LGBTQ+ webtoon series readers are enjoying right now on eroticScan.';

  return injectMetaIntoHtml(baseResponse, {
    title: 'Trending BL Manga & Gay Romance Series – eroticScan',
    description,
    canonical: `${SITE_URL}/trending`,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Trending Series',
        description,
        url: `${SITE_URL}/trending`,
        isPartOf: { '@type': 'WebSite', name: 'eroticScan', url: `${SITE_URL}/` },
      },
      breadcrumbJsonLd([
        { name: 'Home', path: '/' },
        { name: 'Trending', path: '/trending' },
      ]),
    ],
  });
};

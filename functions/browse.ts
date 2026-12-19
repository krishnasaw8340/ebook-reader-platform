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
    'Browse and filter published BL manga, gay romance, and LGBTQ+ webtoons on eroticScan by genre, trope, reading mood, and latest updates.';

  return injectMetaIntoHtml(baseResponse, {
    title: 'Browse BL Manga, Gay Romance & LGBTQ+ Stories – eroticScan',
    description,
    canonical: `${SITE_URL}/browse`,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Browse Catalog',
        description,
        url: `${SITE_URL}/browse`,
        isPartOf: { '@type': 'WebSite', name: 'eroticScan', url: `${SITE_URL}/` },
      },
      breadcrumbJsonLd([
        { name: 'Home', path: '/' },
        { name: 'Browse', path: '/browse' },
      ]),
    ],
  });
};

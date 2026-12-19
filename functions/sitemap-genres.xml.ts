import { proxySitemap, type PagesEnv } from './_sitemapProxy';

export const onRequestGet = (context: { request: Request; env: PagesEnv }) =>
  proxySitemap(context.env, context.request, '/seo/sitemap-genres.xml');

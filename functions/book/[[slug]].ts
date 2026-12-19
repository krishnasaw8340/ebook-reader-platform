import type { PagesEnv } from '../_sitemapProxy';

const SITE_URL = 'https://eroticscans.org';
const DEFAULT_IMAGE = `${SITE_URL}/og-image.png`;

function escapeText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function truncate(value: string, max = 160): string {
  const clean = escapeText(value);
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}

declare class HTMLRewriter {
  on(
    selector: string,
    handlers: {
      element?: (el: {
        setInnerContent: (content: string, opts?: { html?: boolean }) => void;
        setAttribute: (name: string, value: string) => void;
        remove: () => void;
        append: (content: string, opts?: { html?: boolean }) => void;
      }) => void;
    },
  ): HTMLRewriter;
  transform(response: Response): Response;
}

export async function injectMetaIntoHtml(
  baseResponse: Response,
  meta: {
    title: string;
    description: string;
    canonical: string;
    image: string;
    ogType: string;
    jsonLd: Record<string, unknown>;
  },
): Promise<Response> {
  if (typeof HTMLRewriter === 'undefined') return baseResponse;

  const jsonString = JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c');

  return new HTMLRewriter()
    .on('title', {
      element(el) {
        el.setInnerContent(meta.title);
      },
    })
    .on('meta[name="description"]', {
      element(el) {
        el.setAttribute('content', meta.description);
      },
    })
    .on('link[rel="canonical"]', {
      element(el) {
        el.setAttribute('href', meta.canonical);
      },
    })
    .on('meta[property="og:type"]', {
      element(el) {
        el.setAttribute('content', meta.ogType);
      },
    })
    .on('meta[property="og:url"]', {
      element(el) {
        el.setAttribute('content', meta.canonical);
      },
    })
    .on('meta[property="og:title"]', {
      element(el) {
        el.setAttribute('content', meta.title);
      },
    })
    .on('meta[property="og:description"]', {
      element(el) {
        el.setAttribute('content', meta.description);
      },
    })
    .on('meta[property="og:image"]', {
      element(el) {
        el.setAttribute('content', meta.image);
      },
    })
    .on('meta[name="twitter:title"]', {
      element(el) {
        el.setAttribute('content', meta.title);
      },
    })
    .on('meta[name="twitter:description"]', {
      element(el) {
        el.setAttribute('content', meta.description);
      },
    })
    .on('meta[name="twitter:image"]', {
      element(el) {
        el.setAttribute('content', meta.image);
      },
    })
    .on('script[type="application/ld+json"][data-seo-jsonld="true"]', {
      element(el) {
        el.remove();
      },
    })
    .on('head', {
      element(el) {
        el.append(
          `<script type="application/ld+json" data-seo-jsonld="true">${jsonString}</script>`,
          { html: true },
        );
      },
    })
    .transform(baseResponse);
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

  if (!slug || slugParts.length > 1) return baseResponse;

  const apiBase = (env.API_BASE_URL || 'https://api.eroticscans.org/api').replace(/\/+$/, '');
  try {
    const res = await fetch(`${apiBase}/books/${encodeURIComponent(slug)}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return baseResponse;
    const book: any = await res.json();
    if (!book?.title) return baseResponse;

    const canonicalSlug = book.slug || slug;
    const canonical = `${SITE_URL}/book/${encodeURIComponent(canonicalSlug)}`;
    const title = `${escapeText(book.title)} – Read on eroticScan`;
    const description = truncate(
      book.description ||
        book.summary ||
        `Read ${book.title} on eroticScan — BL manga, gay romance and LGBTQ+ stories.`,
    );
    const image =
      book.coverUrl && /^https?:\/\//i.test(book.coverUrl)
        ? book.coverUrl
        : DEFAULT_IMAGE;

    const jsonLd: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Book',
      name: escapeText(book.title),
      url: canonical,
      description,
      image,
      publisher: { '@type': 'Organization', name: 'eroticScan', url: SITE_URL },
    };
    if (book.author?.name) {
      jsonLd.author = { '@type': 'Person', name: book.author.name };
    }
    if (book.artist?.name) {
      jsonLd.illustrator = { '@type': 'Person', name: book.artist.name };
    }
    if (Array.isArray(book.genres) && book.genres.length > 0) {
      jsonLd.genre = book.genres
        .map((g: any) => (typeof g === 'string' ? g : g?.name))
        .filter(Boolean);
    }

    return injectMetaIntoHtml(baseResponse, {
      title,
      description,
      canonical,
      image,
      ogType: 'book',
      jsonLd,
    });
  } catch {
    return baseResponse;
  }
};

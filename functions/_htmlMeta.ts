export const SITE_URL = 'https://eroticscans.org';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;

export function cleanText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

export function truncate(value: string, max = 160): string {
  const cleaned = cleanText(value);
  return cleaned.length <= max
    ? cleaned
    : `${cleaned.slice(0, max - 1).trimEnd()}…`;
}

export function breadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.path.startsWith('http')
        ? item.path
        : `${SITE_URL}${item.path.startsWith('/') ? item.path : `/${item.path}`}`,
    })),
  };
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

export interface PageMetaInput {
  title: string;
  description: string;
  canonical: string;
  image?: string;
  ogType?: 'website' | 'book' | 'article';
  noindex?: boolean;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

export async function injectMetaIntoHtml(
  baseResponse: Response,
  meta: PageMetaInput,
): Promise<Response> {
  if (typeof HTMLRewriter === 'undefined') return baseResponse;

  const image =
    meta.image && /^https?:\/\//i.test(meta.image)
      ? meta.image
      : DEFAULT_OG_IMAGE;
  const ogType = meta.ogType || 'website';
  const scripts = meta.jsonLd
    ? (Array.isArray(meta.jsonLd) ? meta.jsonLd : [meta.jsonLd])
        .map((obj) => {
          const safeJson = JSON.stringify(obj).replace(/</g, '\\u003c');
          return `<script type="application/ld+json" data-seo-jsonld="true">${safeJson}</script>`;
        })
        .join('\n    ')
    : '';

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
    .on('meta[name="robots"]', {
      element(el) {
        el.setAttribute(
          'content',
          meta.noindex ? 'noindex, nofollow' : 'index, follow',
        );
      },
    })
    .on('link[rel="canonical"]', {
      element(el) {
        if (meta.noindex) el.remove();
        else el.setAttribute('href', meta.canonical);
      },
    })
    .on('meta[property="og:type"]', {
      element(el) {
        el.setAttribute('content', ogType);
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
        el.setAttribute('content', image);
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
        el.setAttribute('content', image);
      },
    })
    .on('script[type="application/ld+json"][data-seo-jsonld="true"]', {
      element(el) {
        el.remove();
      },
    })
    .on('head', {
      element(el) {
        if (!meta.noindex && scripts) {
          el.append(`\n    ${scripts}\n  `, { html: true });
        }
      },
    })
    .transform(baseResponse);
}

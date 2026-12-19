import { BRAND } from '../config/brand';

export type JsonLdObject = Record<string, unknown>;

export function absoluteUrl(path = '/'): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${BRAND.siteUrl}${normalized}`;
}

export function truncateDescription(text: string | null | undefined, maxLen = 160): string {
  if (!text) return BRAND.seoDescription;
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return BRAND.seoDescription;
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

export function buildOrganizationJsonLd(): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: BRAND.name,
    url: BRAND.siteUrl,
    logo: BRAND.logoIconUrl,
    description: BRAND.seoDescription,
    sameAs: [BRAND.discordUrl],
    contactPoint: {
      '@type': 'ContactPoint',
      email: BRAND.supportEmail,
      contactType: 'customer support',
    },
  };
}

export function buildWebSiteJsonLd(): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: BRAND.name,
    url: `${BRAND.siteUrl}/`,
    description: BRAND.seoDescription,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${BRAND.siteUrl}/browse?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function buildCollectionPageJsonLd(opts: {
  name: string;
  description: string;
  path: string;
  items?: Array<{ name: string; path: string }>;
}): JsonLdObject {
  const obj: JsonLdObject = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: opts.name,
    description: opts.description,
    url: absoluteUrl(opts.path),
    isPartOf: {
      '@type': 'WebSite',
      name: BRAND.name,
      url: `${BRAND.siteUrl}/`,
    },
  };

  if (opts.items && opts.items.length > 0) {
    obj.mainEntity = {
      '@type': 'ItemList',
      itemListElement: opts.items.slice(0, 20).map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.name,
        url: absoluteUrl(item.path),
      })),
    };
  }

  return obj;
}

export function buildBookJsonLd(opts: {
  name: string;
  description?: string | null;
  path: string;
  image?: string | null;
  genres?: string[];
  authorName?: string | null;
  illustratorName?: string | null;
  datePublished?: string | null;
  inLanguage?: string | null;
  seriesName?: string | null;
  seriesPath?: string | null;
}): JsonLdObject {
  const obj: JsonLdObject = {
    '@context': 'https://schema.org',
    '@type': 'Book',
    name: opts.name,
    url: absoluteUrl(opts.path),
    publisher: {
      '@type': 'Organization',
      name: BRAND.name,
      url: BRAND.siteUrl,
    },
  };

  if (opts.description) obj.description = opts.description;
  if (opts.image && /^https?:\/\//i.test(opts.image)) obj.image = opts.image;
  if (opts.genres && opts.genres.length > 0) obj.genre = opts.genres;
  if (opts.authorName) {
    obj.author = { '@type': 'Person', name: opts.authorName };
  }
  if (opts.illustratorName) {
    obj.illustrator = { '@type': 'Person', name: opts.illustratorName };
  }
  if (opts.datePublished) obj.datePublished = opts.datePublished;
  if (opts.inLanguage) obj.inLanguage = opts.inLanguage;
  if (opts.seriesName && opts.seriesPath) {
    obj.isPartOf = {
      '@type': 'CreativeWorkSeries',
      name: opts.seriesName,
      url: absoluteUrl(opts.seriesPath),
    };
  }

  return obj;
}

export function buildSeriesJsonLd(opts: {
  name: string;
  description?: string | null;
  path: string;
  image?: string | null;
  genres?: string[];
}): JsonLdObject {
  const obj: JsonLdObject = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWorkSeries',
    name: opts.name,
    url: absoluteUrl(opts.path),
    publisher: {
      '@type': 'Organization',
      name: BRAND.name,
      url: BRAND.siteUrl,
    },
  };

  if (opts.description) obj.description = opts.description;
  if (opts.image && /^https?:\/\//i.test(opts.image)) obj.image = opts.image;
  if (opts.genres && opts.genres.length > 0) obj.genre = opts.genres;

  return obj;
}

export function buildFaqPageJsonLd(
  faqs: Array<{ question: string; answer: string }>,
): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

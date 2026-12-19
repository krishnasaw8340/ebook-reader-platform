import { useEffect } from 'react';
import { BRAND } from '../../config/brand';
import { absoluteUrl, truncateDescription, type JsonLdObject } from '../../lib/seo';

export interface SeoProps {
  title: string;
  description?: string;
  canonicalPath?: string;
  image?: string | null;
  type?: 'website' | 'article' | 'book';
  noindex?: boolean;
  jsonLd?: JsonLdObject | JsonLdObject[];
}

const MANAGED_ATTR = 'data-seo-managed';

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    el.setAttribute(MANAGED_ATTR, 'true');
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    el.setAttribute(MANAGED_ATTR, 'true');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function Seo({
  title,
  description,
  canonicalPath,
  image,
  type = 'website',
  noindex = false,
  jsonLd,
}: SeoProps): null {
  const jsonLdSerialized = jsonLd
    ? JSON.stringify(Array.isArray(jsonLd) ? jsonLd : [jsonLd])
    : '';

  useEffect(() => {
    const finalTitle = title.trim() || BRAND.seoTitle;
    const finalDesc = truncateDescription(description || BRAND.seoDescription, 160);
    const canonical = canonicalPath
      ? absoluteUrl(canonicalPath)
      : absoluteUrl(window.location.pathname);
    const ogImage =
      image && /^https?:\/\//i.test(image)
        ? image
        : image && image.startsWith('/')
          ? absoluteUrl(image)
          : BRAND.ogImageUrl;

    document.title = finalTitle;

    upsertMeta('name', 'description', finalDesc);
    upsertMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');

    if (!noindex) {
      upsertCanonical(canonical);
    } else {
      document.head.querySelectorAll('link[rel="canonical"]').forEach((n) => n.remove());
    }

    upsertMeta('property', 'og:site_name', BRAND.name);
    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:title', finalTitle);
    upsertMeta('property', 'og:description', finalDesc);
    upsertMeta('property', 'og:url', canonical);
    upsertMeta('property', 'og:image', ogImage);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', finalTitle);
    upsertMeta('name', 'twitter:description', finalDesc);
    upsertMeta('name', 'twitter:image', ogImage);

    // Replace dynamic JSON-LD blocks (leave static fallback alone only when replaced)
    document.head
      .querySelectorAll('script[type="application/ld+json"][data-seo-jsonld="true"]')
      .forEach((n) => n.remove());

    if (!noindex && jsonLdSerialized) {
      try {
        const items = JSON.parse(jsonLdSerialized) as JsonLdObject[];
        for (const item of items) {
          const script = document.createElement('script');
          script.type = 'application/ld+json';
          script.setAttribute('data-seo-jsonld', 'true');
          script.textContent = JSON.stringify(item);
          document.head.appendChild(script);
        }
      } catch {
        // Ignore invalid serialization
      }
    }

    return () => {
      document.head
        .querySelectorAll('script[type="application/ld+json"][data-seo-jsonld="true"]')
        .forEach((n) => n.remove());
    };
  }, [title, description, canonicalPath, image, type, noindex, jsonLdSerialized]);

  return null;
}

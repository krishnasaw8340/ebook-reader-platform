import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Seo } from '../../components/common/Seo';
import { BRAND } from '../../config/brand';
import { buildBreadcrumbJsonLd } from '../../lib/seo';
import styles from './SupportPages.module.css';

export const AgePolicy: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className={styles.pageWrapper}>
      <Seo
        title="Content & Age Policy – eroticScan"
        description="Read eroticScan's content and age eligibility policy (13+), guidance on romantic and mature themes, and how to report content concerns."
        canonicalPath="/age-policy"
        jsonLd={buildBreadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Content & Age Policy', path: '/age-policy' },
        ])}
      />
      <div className={styles.glow} />
      <div className={styles.container}>
        <Breadcrumbs items={[{ label: 'Home', path: '/' }, { label: 'Content & Age Policy' }]} />

        <header className={styles.header}>
          <div className={styles.badgeRow}>
            <span className={styles.badge}>
              <ShieldAlert size={12} /> Content &amp; Safety
            </span>
          </div>
          <h1 className={styles.title}>Content &amp; Age Policy</h1>
          <p className={styles.subtitle}>
            Guidelines on reader eligibility and themes across BL manga, gay romance, and LGBTQ+ stories on eroticScan.
          </p>
        </header>

        <main className={styles.docCard} style={{ maxWidth: '100%' }}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>1. Minimum Age Requirement</h2>
            <p className={styles.paragraph}>
              In accordance with our <Link to="/terms" style={{ color: 'var(--color-brand-primary)' }}>Terms of Service</Link>, users must be at least 13 years of age (or have permission from a parent or legal guardian where required by local law) to access eroticScan.
            </p>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>2. Themes &amp; Reader Discretion</h2>
            <p className={styles.paragraph}>
              eroticScan publishes BL manga, gay romance, fantasy, drama, and LGBTQ+ webtoons. Individual stories may include emotional drama, conflict, romantic themes, or mature subjects. Readers should review each title&apos;s description, genres, and tags before reading, and parental discretion is advised for younger readers.
            </p>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>3. Prohibited Content</h2>
            <p className={styles.paragraph}>
              We do not permit illegal content, non-consensual exploitative material, or user comments containing hate speech, harassment, or spam. Any account or content violating this policy may be restricted or removed.
            </p>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>4. Reporting a Content Concern</h2>
            <p className={styles.paragraph}>
              If you believe a title or comment violates this policy, please contact us at{' '}
              <a href={`mailto:${BRAND.supportEmail}`} style={{ color: 'var(--color-brand-primary)' }}>
                {BRAND.supportEmail}
              </a>{' '}
              or via the <Link to="/support" style={{ color: 'var(--color-brand-primary)' }}>Contact Support</Link> page with the page URL and a brief description of the issue.
            </p>
          </section>
        </main>
      </div>
    </div>
  );
};

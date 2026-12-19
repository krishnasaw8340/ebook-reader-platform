import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileWarning } from 'lucide-react';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Seo } from '../../components/common/Seo';
import { BRAND } from '../../config/brand';
import { buildBreadcrumbJsonLd } from '../../lib/seo';
import styles from './SupportPages.module.css';

export const CopyrightPolicy: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className={styles.pageWrapper}>
      <Seo
        title="Copyright & Takedown Policy – eroticScan"
        description="How creators, publishers, and rights holders can submit copyright or takedown requests regarding content on eroticScan."
        canonicalPath="/copyright"
        jsonLd={buildBreadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Copyright & Takedown Policy', path: '/copyright' },
        ])}
      />
      <div className={styles.glow} />
      <div className={styles.container}>
        <Breadcrumbs items={[{ label: 'Home', path: '/' }, { label: 'Copyright & Takedown Policy' }]} />

        <header className={styles.header}>
          <div className={styles.badgeRow}>
            <span className={styles.badge}>
              <FileWarning size={12} /> Rights &amp; Ownership
            </span>
          </div>
          <h1 className={styles.title}>Copyright &amp; Takedown Policy</h1>
          <p className={styles.subtitle}>
            eroticScan respects the intellectual property rights of creators, authors, illustrators, and publishers.
          </p>
        </header>

        <main className={styles.docCard} style={{ maxWidth: '100%' }}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>1. Ownership &amp; Permitted Use</h2>
            <p className={styles.paragraph}>
              Stories, artwork, translations, branding, and site assets displayed on eroticScan are protected by copyright and remain the property of their respective owners and licensors. Access to free or coin-unlocked chapters grants a personal, non-transferable license to view content within the eroticScan reader only.
            </p>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>2. Submitting a Takedown Notice</h2>
            <p className={styles.paragraph}>
              If you are a copyright owner (or authorized agent) and believe content on eroticScan infringes your rights, email{' '}
              <a href={`mailto:${BRAND.supportEmail}`} style={{ color: 'var(--color-brand-primary)' }}>
                {BRAND.supportEmail}
              </a>{' '}
              with the following information:
            </p>
            <ul className={styles.list}>
              <li>Your full name and contact information.</li>
              <li>Identification of the copyrighted work claimed to have been infringed.</li>
              <li>The exact URL(s) on eroticscans.org where the material appears.</li>
              <li>A good-faith statement that the use is not authorized by the copyright owner, its agent, or the law.</li>
              <li>A statement that the information in your notice is accurate and that you are authorized to act on behalf of the owner.</li>
            </ul>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>3. Review Process</h2>
            <p className={styles.paragraph}>
              Upon receiving a complete notice, we will review the claim and may restrict or remove the reported material while verifying ownership. You can also reach us via the <Link to="/support" style={{ color: 'var(--color-brand-primary)' }}>Contact Support</Link> page.
            </p>
          </section>
        </main>
      </div>
    </div>
  );
};

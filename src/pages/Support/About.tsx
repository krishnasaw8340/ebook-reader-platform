import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Compass, Heart, Layers, Sparkles } from 'lucide-react';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Seo } from '../../components/common/Seo';
import { BRAND } from '../../config/brand';
import { buildBreadcrumbJsonLd, buildOrganizationJsonLd } from '../../lib/seo';
import styles from './SupportPages.module.css';

export const About: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className={styles.pageWrapper}>
      <Seo
        title="About eroticScan – BL Manga, Gay Romance & LGBTQ+ Stories"
        description="Learn about eroticScan, a digital reading platform dedicated to BL manga, gay romance, LGBTQ+ webtoons, fantasy, drama and serialized stories."
        canonicalPath="/about"
        jsonLd={[
          buildOrganizationJsonLd(),
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'About', path: '/about' },
          ]),
        ]}
      />
      <div className={styles.glow} />
      <div className={styles.container}>
        <Breadcrumbs items={[{ label: 'Home', path: '/' }, { label: 'About' }]} />

        <header className={styles.header}>
          <div className={styles.badgeRow}>
            <span className={styles.badge}>
              <Heart size={12} /> {BRAND.positioning}
            </span>
          </div>
          <h1 className={styles.title}>About eroticScan</h1>
          <p className={styles.subtitle}>
            {BRAND.heroHeadline} {BRAND.tagline}
          </p>
        </header>

        <div className={styles.cardsGrid}>
          <div className={styles.featureCard}>
            <div className={styles.featureIconWrapper}>
              <BookOpen size={22} />
            </div>
            <div className={styles.featureTitle}>BL Manga &amp; Webtoons</div>
            <p className={styles.featureDesc}>
              Serialized Boys&apos; Love (BL) manga, gay romance comics, and vertical webtoons organized by series, books, and chapters.
            </p>
          </div>
          <div className={styles.featureCard}>
            <div className={styles.featureIconWrapper}>
              <Compass size={22} />
            </div>
            <div className={styles.featureTitle}>Discovery by Genre &amp; Mood</div>
            <p className={styles.featureDesc}>
              Browse stories across romance, drama, fantasy, supernatural adventures, slow-burn relationships, and reading moods.
            </p>
          </div>
          <div className={styles.featureCard}>
            <div className={styles.featureIconWrapper}>
              <Layers size={22} />
            </div>
            <div className={styles.featureTitle}>Free &amp; Coin-Unlocked Chapters</div>
            <p className={styles.featureDesc}>
              Explore free chapters and unlock paid chapters or books with eroticScan Coins stored in your account wallet.
            </p>
          </div>
        </div>

        <main className={styles.docCard} style={{ maxWidth: '100%' }}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <Sparkles size={18} color="var(--color-brand-primary)" />
              What is BL Manga &amp; Gay Romance?
            </h2>
            <p className={styles.paragraph}>
              BL (Boys&apos; Love) manga and gay romance comics focus on romantic, emotional, and character-driven relationships between men. Stories span contemporary slice-of-life, slow-burn drama, school and workplace romance, historical fiction, fantasy, and supernatural worlds.
            </p>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>What You Can Read on eroticScan</h2>
            <p className={styles.paragraph}>
              eroticScan brings together BL manga, gay romance, and LGBTQ+ webtoons in one dedicated digital reader. You can browse standalone books and multi-book series, follow ongoing titles for chapter notifications, save bookmarks to your library, and track reading progress across devices when signed in.
            </p>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Free vs. Paid Reading</h2>
            <p className={styles.paragraph}>
              Each book and chapter on eroticScan clearly shows whether it is free or paid. Free titles can be read without spending coins. Paid chapters and full-book purchases use eroticScan Coins from your account wallet, and unlocked items remain tied to your account while your account stays in good standing. See the <Link to="/coin-policy" style={{ color: 'var(--color-brand-primary)' }}>Coin Policy</Link> for details.
            </p>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>How to Discover Stories</h2>
            <ul className={styles.list}>
              <li>Browse the <Link to="/browse" style={{ color: 'var(--color-brand-primary)' }}>full catalog</Link> using filters for genres, story tropes, reading moods, and latest updates.</li>
              <li>Visit the <Link to="/series" style={{ color: 'var(--color-brand-primary)' }}>Series directory</Link> to explore multi-volume titles and follow series for updates.</li>
              <li>Check the homepage for featured stories, trending rankings, latest chapters, and top-rated picks.</li>
              <li>Need assistance? Visit the <Link to="/help" style={{ color: 'var(--color-brand-primary)' }}>Help &amp; FAQ</Link> or <Link to="/support" style={{ color: 'var(--color-brand-primary)' }}>Contact Support</Link> page, or email <a href={`mailto:${BRAND.supportEmail}`} style={{ color: 'var(--color-brand-primary)' }}>{BRAND.supportEmail}</a>.</li>
            </ul>
          </section>
        </main>
      </div>
    </div>
  );
};

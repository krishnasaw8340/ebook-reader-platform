import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Seo } from '../../components/common/Seo';
import { BRAND } from '../../config/brand';
import { buildBreadcrumbJsonLd, buildFaqPageJsonLd } from '../../lib/seo';
import styles from './SupportPages.module.css';

const HELP_FAQS = [
  {
    question: 'What is eroticScan?',
    answer:
      'eroticScan is a digital reading platform dedicated to BL manga, gay romance, and LGBTQ+ stories and webtoons across romance, drama, fantasy, and supernatural genres.',
  },
  {
    question: 'What is the difference between free and paid chapters?',
    answer:
      'Free chapters are readable without spending coins. Paid chapters and paid books are clearly labeled with their coin cost and can be unlocked using eroticScan Coins in your account wallet. Once unlocked, they remain accessible under your account while it remains in good standing.',
  },
  {
    question: 'How do I discover new stories on eroticScan?',
    answer:
      'Use the Browse page to filter by genre, story trope, or reading mood, visit the Series directory for multi-book franchises, or explore Featured, Trending, Latest Updates, and Hidden Gems on the homepage.',
  },
  {
    question: 'How do I save books and keep track of reading progress?',
    answer:
      'Sign in to bookmark books or series to your Library, follow ongoing series for new-chapter notifications, and automatically resume from the last page you read.',
  },
  {
    question: 'How do eroticScan Coins work?',
    answer:
      'Coins are digital credits used to unlock paid chapters or books. You can view your balance, available packages, and transaction history on the Wallet page.',
  },
  {
    question: 'I did not receive my email verification OTP. What should I do?',
    answer:
      'Check your spam or junk folder first and confirm your email address is typed accurately. You can request a fresh code from the Sign In / Register screen using Resend OTP.',
  },
  {
    question: 'How can I contact support or report an issue?',
    answer: `Visit the Contact Support page or email us directly at ${BRAND.supportEmail}.`,
  },
];

export const HelpCenter: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className={styles.pageWrapper}>
      <Seo
        title="Help & FAQ – eroticScan"
        description="Answers to common questions about reading BL manga and gay romance on eroticScan, free vs. paid chapters, coins, discovery, and account support."
        canonicalPath="/help"
        jsonLd={[
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Help & FAQ', path: '/help' },
          ]),
          buildFaqPageJsonLd(HELP_FAQS),
        ]}
      />
      <div className={styles.glow} />
      <div className={styles.container}>
        <Breadcrumbs items={[{ label: 'Home', path: '/' }, { label: 'Help & FAQ' }]} />

        <header className={styles.header}>
          <div className={styles.badgeRow}>
            <span className={styles.badge}>
              <HelpCircle size={12} /> Reader Guide
            </span>
          </div>
          <h1 className={styles.title}>Help &amp; Frequently Asked Questions</h1>
          <p className={styles.subtitle}>
            Clear answers about how eroticScan works, how to find BL manga and LGBTQ+ stories, and how free and paid chapters work.
          </p>
        </header>

        <main className={styles.docCard} style={{ maxWidth: '100%' }}>
          <section className={styles.section}>
            <div className={styles.faqSection}>
              {HELP_FAQS.map((faq, idx) => {
                const isOpen = openIdx === idx;
                return (
                  <div key={faq.question} className={styles.faqItem}>
                    <button
                      type="button"
                      className={styles.faqHeader}
                      onClick={() => setOpenIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                    >
                      <span>{faq.question}</span>
                      {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                    {isOpen && <div className={styles.faqContent}>{faq.answer}</div>}
                  </div>
                );
              })}
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Useful Links</h2>
            <ul className={styles.list}>
              <li><Link to="/about" style={{ color: 'var(--color-brand-primary)' }}>About eroticScan</Link> — learn about our catalog and genres.</li>
              <li><Link to="/browse" style={{ color: 'var(--color-brand-primary)' }}>Browse Stories</Link> — filter by genre, trope, and mood.</li>
              <li><Link to="/coin-policy" style={{ color: 'var(--color-brand-primary)' }}>Coin Policy</Link> — how unlocks and wallet balances work.</li>
              <li><Link to="/age-policy" style={{ color: 'var(--color-brand-primary)' }}>Content &amp; Age Policy</Link> — eligibility and content guidance.</li>
              <li><Link to="/copyright" style={{ color: 'var(--color-brand-primary)' }}>Copyright &amp; Takedown Policy</Link> — how to report rights concerns.</li>
              <li><Link to="/support" style={{ color: 'var(--color-brand-primary)' }}>Contact Support</Link> — email <a href={`mailto:${BRAND.supportEmail}`} style={{ color: 'var(--color-brand-primary)' }}>{BRAND.supportEmail}</a>.</li>
            </ul>
          </section>
        </main>
      </div>
    </div>
  );
};

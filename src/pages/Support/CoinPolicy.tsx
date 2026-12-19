import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Seo } from '../../components/common/Seo';
import { BRAND } from '../../config/brand';
import { buildBreadcrumbJsonLd } from '../../lib/seo';
import { Coins, Sparkles, Shield, ArrowRight } from 'lucide-react';
import styles from './SupportPages.module.css';

export const CoinPolicy: React.FC = () => {
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const tocItems = [
    { id: 'overview', label: '1. What are eroticScan Coins?' },
    { id: 'payment-flow', label: '2. Purchases & Verification' },
    { id: 'packages', label: '3. Available Coin Packages' },
    { id: 'unlock-mechanics', label: '4. Free vs. Paid Content' },
    { id: 'refunds-transfers', label: '5. Non-Refundable & Transfer Terms' },
    { id: 'faq', label: '6. Coin FAQ' },
  ];

  return (
    <div className={styles.pageWrapper}>
      <Seo
        title="Coin Policy – eroticScan"
        description="Understand how eroticScan Coins work, how free and paid chapters are unlocked, server-verified purchases, and wallet terms."
        canonicalPath="/coin-policy"
        jsonLd={buildBreadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Coin Policy', path: '/coin-policy' },
        ])}
      />
      <div className={styles.glow} />
      <div className={styles.container}>
        <Breadcrumbs items={[{ label: 'Home', path: '/' }, { label: 'Coin Policy' }]} />

        <header className={styles.header}>
          <div className={styles.badgeRow}>
            <span className={styles.badge}>
              <Coins size={12} /> Virtual Currency Policy
            </span>
            <span className={styles.metaText}>
              <Shield size={12} style={{ display: 'inline', marginRight: 4, color: 'var(--color-status-success)' }} />
              Server-Verified Balances
            </span>
          </div>
          <h1 className={styles.title}>eroticScan Coin Policy</h1>
          <p className={styles.subtitle}>
            Learn how coin purchases, wallet balances, and chapter or book unlocks work on eroticScan.
          </p>
        </header>

        <div className={styles.cardsGrid}>
          <div className={styles.featureCard}>
            <div className={styles.featureIconWrapper}>
              <Coins size={22} />
            </div>
            <div className={styles.featureTitle}>Chapter &amp; Book Unlocks</div>
            <p className={styles.featureDesc}>
              Use coins from your account wallet to unlock paid chapters or full books directly from their detail or reader pages.
            </p>
          </div>

          <div className={styles.featureCard}>
            <div className={styles.featureIconWrapper}>
              <Shield size={22} />
            </div>
            <div className={styles.featureTitle}>Account-Linked Access</div>
            <p className={styles.featureDesc}>
              Unlocked chapters and books are recorded on your account so you can continue reading across signed-in devices.
            </p>
          </div>

          <div className={styles.featureCard}>
            <div className={styles.featureIconWrapper}>
              <Sparkles size={22} />
            </div>
            <div className={styles.featureTitle}>Verified Payments</div>
            <p className={styles.featureDesc}>
              Coins are credited only after our backend verifies payment confirmation from checkout.
            </p>
          </div>
        </div>

        <div className={styles.contentLayout}>
          <aside className={styles.tocSidebar}>
            <div className={styles.tocTitle}>Table of Contents</div>
            <nav className={styles.tocList}>
              {tocItems.map((item) => (
                <a key={item.id} href={`#${item.id}`} className={styles.tocItem}>
                  {item.label}
                </a>
              ))}
            </nav>
            <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--color-border)' }}>
              <button
                onClick={() => navigate('/wallet')}
                className={styles.submitBtn}
                style={{ width: '100%', fontSize: '12px', padding: '10px' }}
              >
                Go to My Wallet <ArrowRight size={14} />
              </button>
            </div>
          </aside>

          <main className={styles.docCard}>
            <section id="overview" className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <span className={styles.sectionNumber}>1</span>
                What are eroticScan Coins?
              </h2>
              <p className={styles.paragraph}>
                <strong>eroticScan Coins</strong> are digital credits held in your eroticScan wallet and used to unlock paid chapters or books on the platform.
              </p>
            </section>

            <section id="payment-flow" className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <span className={styles.sectionNumber}>2</span>
                Purchases &amp; Verification
              </h2>
              <p className={styles.paragraph}>
                Select an available package on your Wallet page to begin checkout through our secure third-party payment provider. Coins are credited only after the backend verifies successful payment completion, and every credit or debit is recorded in your wallet transaction history.
              </p>
              <div className={`${styles.calloutBox} ${styles.calloutInfo}`}>
                <strong>Important:</strong> Review the displayed package price and currency carefully before confirming a purchase.
              </div>
            </section>

            <section id="packages" className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <span className={styles.sectionNumber}>3</span>
                Available Coin Packages
              </h2>
              <p className={styles.paragraph}>
                Active coin packages and their current prices are always displayed inside your signed-in <Link to="/wallet" style={{ color: 'var(--color-brand-primary)' }}>Wallet</Link> page. Availability and pricing may change over time.
              </p>
            </section>

            <section id="unlock-mechanics" className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <span className={styles.sectionNumber}>4</span>
                Free vs. Paid Content
              </h2>
              <ul className={styles.list}>
                <li><strong>Free Chapters &amp; Books:</strong> Titles marked FREE can be read without spending coins.</li>
                <li><strong>Pay-per-Chapter:</strong> Individual paid chapters show their exact coin cost before unlocking.</li>
                <li><strong>Full Book Purchases:</strong> Books priced as a single purchase show their exact coin cost before unlocking.</li>
              </ul>
            </section>

            <section id="refunds-transfers" className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <span className={styles.sectionNumber}>5</span>
                Non-Refundable &amp; Transferability Terms
              </h2>
              <p className={styles.paragraph}>
                eroticScan Coins have no cash redemption value and cannot be exchanged back into currency or transferred between accounts. Once spent to unlock a chapter or book, coin deductions are final.
              </p>
            </section>

            <section id="faq" className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <span className={styles.sectionNumber}>6</span>
                Coin FAQ
              </h2>
              <div className={styles.list}>
                <div style={{ marginBottom: '16px' }}>
                  <strong>Q: What happens if a chapter fails to load after I spent coins?</strong>
                  <p className={styles.paragraph} style={{ margin: '4px 0 0 0' }}>
                    Unlocks are recorded server-side on your account. Refreshing the page or signing in on another device will not charge you again for an unlocked chapter or book.
                  </p>
                </div>
                <div>
                  <strong>Q: Who do I contact about a wallet or payment issue?</strong>
                  <p className={styles.paragraph} style={{ margin: '4px 0 0 0' }}>
                    Email <a href={`mailto:${BRAND.supportEmail}`} style={{ color: 'var(--color-brand-primary)' }}>{BRAND.supportEmail}</a> or visit the <Link to="/support" style={{ color: 'var(--color-brand-primary)' }}>Contact Support</Link> page.
                  </p>
                </div>
              </div>
            </section>
          </main>
        </div>
      </div>
    </div>
  );
};

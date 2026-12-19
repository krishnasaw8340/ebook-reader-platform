import React from 'react';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Seo } from '../../components/common/Seo';
import styles from '../Support/SupportPages.module.css';

export const NotFound: React.FC = () => (
  <div className={styles.pageWrapper}>
    <Seo
      title="Page Not Found – eroticScan"
      description="The page you requested could not be found on eroticScan."
      noindex
    />
    <div className={styles.container} style={{ textAlign: 'center', padding: '80px 20px' }}>
      <Compass size={42} color="var(--color-brand-primary)" style={{ marginBottom: 16 }} />
      <h1 className={styles.title}>Page Not Found</h1>
      <p className={styles.subtitle} style={{ margin: '0 auto 24px' }}>
        We couldn&apos;t find the page you were looking for. It may have been moved or removed.
      </p>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link to="/" className={styles.submitBtn} style={{ textDecoration: 'none' }}>
          Go Home
        </Link>
        <Link to="/browse" className={styles.submitBtn} style={{ textDecoration: 'none' }}>
          Browse Stories
        </Link>
        <Link to="/series" className={styles.submitBtn} style={{ textDecoration: 'none' }}>
          View Series
        </Link>
        <Link to="/help" className={styles.submitBtn} style={{ textDecoration: 'none' }}>
          Help &amp; FAQ
        </Link>
      </div>
    </div>
  </div>
);

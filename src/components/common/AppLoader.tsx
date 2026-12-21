import React from 'react';
import { BRAND } from '../../config/brand';
import styles from './AppLoader.module.css';

interface AppLoaderProps {
  variant?: 'page' | 'section' | 'hero';
  label?: string;
  heroCount?: number;
}

export const AppLoader: React.FC<AppLoaderProps> = ({
  variant = 'section',
  label = 'Loading...',
  heroCount = 7,
}) => {
  if (variant === 'hero') {
    return (
      <div
        className={styles.heroSkeletonRow}
        aria-busy="true"
        aria-label="Loading featured stories"
      >
        {Array.from({ length: heroCount }).map((_, idx) => (
          <div key={idx} className={`skeleton-pulse ${styles.heroSkeletonCard}`} />
        ))}
      </div>
    );
  }

  const isPage = variant === 'page';

  return (
    <div
      className={isPage ? styles.pageLoader : styles.sectionLoader}
      role="status"
      aria-busy="true"
      aria-live="polite"
    >
      <div className={`${styles.spinnerWrap} ${!isPage ? styles.spinnerWrapSmall : ''}`}>
        <div className={styles.ring} />
        {isPage && (
          <img
            src={BRAND.logoPath}
            alt=""
            className={styles.brandIcon}
            aria-hidden="true"
          />
        )}
      </div>
      {label && <p className={styles.label}>{label}</p>}
    </div>
  );
};

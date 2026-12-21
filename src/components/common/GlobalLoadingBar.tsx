import React from 'react';
import { useIsFetching } from '@tanstack/react-query';
import styles from './AppLoader.module.css';

export const GlobalLoadingBar: React.FC = () => {
  const isFetching = useIsFetching();
  if (isFetching === 0) return null;

  return (
    <div className={styles.topBarTrack} role="progressbar" aria-label="Loading content">
      <div className={styles.topBarFill} />
    </div>
  );
};

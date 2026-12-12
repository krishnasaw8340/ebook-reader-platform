import React from 'react';
import styles from './AnimatedMangaBackground.module.css';

export type OverlayIntensity = 'light' | 'medium' | 'heavy';

interface AnimatedMangaBackgroundProps {
  overlayIntensity?: OverlayIntensity;
  className?: string;
}

const ALL_COVERS = [
  '/images/manga-background/cover-01.webp',
  '/images/manga-background/cover-02.webp',
  '/images/manga-background/cover-03.webp',
  '/images/manga-background/cover-04.webp',
  '/images/manga-background/cover-05.webp',
  '/images/manga-background/cover-06.webp',
  '/images/manga-background/cover-07.webp',
  '/images/manga-background/cover-08.webp',
  '/images/manga-background/cover-09.webp',
  '/images/manga-background/cover-10.webp',
  '/images/manga-background/cover-11.webp',
  '/images/manga-background/cover-12.webp',
];

const ROWS: Array<{
  id: string;
  direction: 'left' | 'right';
  durationClass: string;
  mobileHidden?: boolean;
  covers: string[];
}> = [
  {
    id: 'row-1',
    direction: 'left',
    durationClass: styles.dur52,
    covers: ALL_COVERS.slice(0, 6),
  },
  {
    id: 'row-2',
    direction: 'right',
    durationClass: styles.dur68,
    covers: ALL_COVERS.slice(6, 12),
  },
  {
    id: 'row-3',
    direction: 'left',
    durationClass: styles.dur58,
    covers: [
      ALL_COVERS[2],
      ALL_COVERS[5],
      ALL_COVERS[8],
      ALL_COVERS[11],
      ALL_COVERS[0],
      ALL_COVERS[3],
    ],
  },
  {
    id: 'row-4',
    direction: 'right',
    durationClass: styles.dur78,
    mobileHidden: true,
    covers: [
      ALL_COVERS[4],
      ALL_COVERS[7],
      ALL_COVERS[10],
      ALL_COVERS[1],
      ALL_COVERS[6],
      ALL_COVERS[9],
    ],
  },
  {
    id: 'row-5',
    direction: 'left',
    durationClass: styles.dur64,
    mobileHidden: true,
    covers: [
      ALL_COVERS[9],
      ALL_COVERS[1],
      ALL_COVERS[4],
      ALL_COVERS[7],
      ALL_COVERS[10],
      ALL_COVERS[2],
    ],
  },
];

export const AnimatedMangaBackground: React.FC<AnimatedMangaBackgroundProps> = ({
  overlayIntensity = 'medium',
  className = '',
}) => {
  return (
    <div
      className={`${styles.root} ${styles[`overlay_${overlayIntensity}`]} ${className}`}
      aria-hidden="true"
    >
      <div className={styles.rowsContainer}>
        {ROWS.map((row, rowIdx) => {
          const trackClass =
            row.direction === 'left' ? styles.trackLeft : styles.trackRight;
          // Repeat 3x per half (18 tiles = ~2628px) so wide desktop screens never show a blank right edge
          const halfSequence = [...row.covers, ...row.covers, ...row.covers];
          const loopedCovers = [...halfSequence, ...halfSequence];

          return (
            <div
              key={row.id}
              className={`${styles.row} ${row.mobileHidden ? styles.desktopOnlyRow : ''}`}
            >
              <div className={`${styles.track} ${trackClass} ${row.durationClass}`}>
                {loopedCovers.map((src, idx) => {
                  const isInitialPriority = rowIdx === 0 && idx < 4;
                  return (
                    <div key={`${row.id}-${idx}`} className={styles.tile}>
                      <img
                        src={src}
                        alt=""
                        width={132}
                        height={198}
                        loading={isInitialPriority ? 'eager' : 'lazy'}
                        decoding="async"
                        className={styles.coverImg}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <div className={styles.atmosphericOverlay} />
    </div>
  );
};

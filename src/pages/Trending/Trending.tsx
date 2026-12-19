import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Flame } from 'lucide-react';
import { homeService, type HomePeriod } from '../../services/homeService';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Seo } from '../../components/common/Seo';
import { STALE_TIMES } from '../../lib/queryClient';
import { queryKeys } from '../../lib/queryKeys';
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from '../../lib/seo';
import { getFallbackCoverUrl } from '../../utils/coverUtils';
import styles from '../Home/Home.module.css';

const PERIOD_OPTIONS: Array<{ value: HomePeriod; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'all', label: 'All Time' },
];

export const Trending: React.FC = () => {
  const [period, setPeriod] = useState<HomePeriod>('week');

  const { data: items = [], isLoading, isError } = useQuery({
    queryKey: queryKeys.home.trending(period, 24),
    queryFn: () => homeService.getTrending(period, 24),
    staleTime: STALE_TIMES.HOME_DYNAMIC,
  });

  const description =
    'Discover trending BL manga, gay romance, and LGBTQ+ webtoon series readers are enjoying right now on eroticScan.';

  return (
    <div className={styles.home}>
      <Seo
        title="Trending BL Manga & Gay Romance Series – eroticScan"
        description={description}
        canonicalPath="/trending"
        jsonLd={[
          buildCollectionPageJsonLd({
            name: 'Trending Series',
            description,
            path: '/trending',
            items: items.map((item) => ({
              name: item.name,
              path: `/series/${item.slug || item.id}`,
            })),
          }),
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Trending', path: '/trending' },
          ]),
        ]}
      />
      <div className="main-container" style={{ paddingTop: '1.5rem', paddingBottom: '3rem' }}>
        <Breadcrumbs
          items={[
            { label: 'Home', path: '/' },
            { label: 'Trending' },
          ]}
        />

        <div className={styles.sectionHeader}>
          <div className={styles.sectionTitleBlock}>
            <h1 style={{ display: 'flex', alignItems: 'center', gap: 10, margin: 0 }}>
              <Flame size={24} className={styles.rankingFlameIcon} /> Trending Series
            </h1>
            <p className={styles.sectionSubtext}>
              The BL manga, gay romance, and LGBTQ+ stories drawing the most qualified reads.
            </p>
          </div>
          <div className={styles.periodTabs} role="tablist" aria-label="Trending time period">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                role="tab"
                aria-selected={period === opt.value}
                className={`${styles.periodTab} ${period === opt.value ? styles.periodTabActive : ''}`}
                onClick={() => setPeriod(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className={styles.rankingGrid}>
            {Array.from({ length: 10 }).map((_, idx) => (
              <div
                key={idx}
                className="skeleton-pulse"
                style={{ aspectRatio: '2 / 3', borderRadius: 12 }}
              />
            ))}
          </div>
        ) : isError ? (
          <div className={styles.emptyState}>
            <p>Unable to load trending series right now.</p>
          </div>
        ) : items.length === 0 ? (
          <div className={styles.emptyState}>
            <Flame size={28} />
            <p>No qualified views recorded yet for this period.</p>
          </div>
        ) : (
          <div className={styles.rankingGrid}>
            {items.map((item) => (
              <Link
                key={item.id}
                to={`/series/${item.slug || item.id}`}
                className={styles.reviewCard}
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                <div className={styles.reviewCardCover}>
                  <img
                    src={item.coverUrl || getFallbackCoverUrl(item.name)}
                    alt={item.name}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = getFallbackCoverUrl(item.name);
                    }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      top: 8,
                      left: 8,
                      background:
                        item.rank <= 3
                          ? 'var(--color-primary)'
                          : 'rgba(13, 14, 18, 0.85)',
                      color: '#fff',
                      padding: '2px 7px',
                      borderRadius: 6,
                      fontSize: 11,
                      fontWeight: 800,
                    }}
                  >
                    #{item.rank}
                  </span>
                </div>
                <div className={styles.reviewCardBody}>
                  <h2 className={styles.reviewCardTitle} style={{ fontSize: 14, margin: 0 }}>
                    {item.name}
                  </h2>
                  <div className={styles.reviewCardStats}>
                    <span>{item.genres[0] || item.status}</span>
                    <span>
                      {item.viewCount} {item.viewCount === 1 ? 'view' : 'views'}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

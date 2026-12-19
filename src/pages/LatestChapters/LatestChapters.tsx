import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { homeService } from '../../services/homeService';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Seo } from '../../components/common/Seo';
import { STALE_TIMES } from '../../lib/queryClient';
import { queryKeys } from '../../lib/queryKeys';
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from '../../lib/seo';
import { getFallbackCoverUrl } from '../../utils/coverUtils';
import styles from '../Home/Home.module.css';

const PAGE_LIMIT = 24;

export const LatestChapters: React.FC = () => {
  const [page, setPage] = useState(1);

  const { data: items = [], isLoading, isError } = useQuery({
    queryKey: queryKeys.home.latestUpdates(PAGE_LIMIT, page),
    queryFn: () => homeService.getLatestUpdates(PAGE_LIMIT, page),
    staleTime: STALE_TIMES.HOME_DYNAMIC,
  });

  const description =
    'Browse the latest published BL manga, gay romance, and LGBTQ+ webtoon chapters on eroticScan.';

  return (
    <div className={styles.home}>
      <Seo
        title="Latest Chapters – BL Manga & Webtoon Updates | eroticScan"
        description={description}
        canonicalPath="/latest-chapters"
        jsonLd={[
          buildCollectionPageJsonLd({
            name: 'Latest Chapters',
            description,
            path: '/latest-chapters',
            items: items.map((item) => ({
              name: `${item.bookTitle} – Ch. ${item.chapterNumber}`,
              path: `/book/${item.bookSlug || item.bookId}`,
            })),
          }),
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Latest Chapters', path: '/latest-chapters' },
          ]),
        ]}
      />
      <div className="main-container" style={{ paddingTop: '1.5rem', paddingBottom: '3rem' }}>
        <Breadcrumbs
          items={[
            { label: 'Home', path: '/' },
            { label: 'Latest Chapters' },
          ]}
        />

        <div className={styles.sectionHeader}>
          <div className={styles.sectionTitleBlock}>
            <h1 style={{ display: 'flex', alignItems: 'center', gap: 10, margin: 0 }}>
              <Clock size={24} className={styles.clockIcon} /> Latest Chapters
            </h1>
            <p className={styles.sectionSubtext}>
              Recently published BL manga, gay romance, and LGBTQ+ story updates.
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className={styles.latestUpdatesGrid}>
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="skeleton-pulse"
                style={{ height: 88, borderRadius: 10 }}
              />
            ))}
          </div>
        ) : isError ? (
          <div className={styles.emptyState}>
            <p>Unable to load latest chapters right now. Please try again later.</p>
          </div>
        ) : items.length === 0 ? (
          <div className={styles.emptyState}>
            <Clock size={28} />
            <p>No published chapters found yet.</p>
          </div>
        ) : (
          <>
            <div className={styles.latestUpdatesGrid}>
              {items.map((item) => (
                <Link
                  key={item.chapterId}
                  to={`/book/${item.bookSlug || item.bookId}`}
                  className={styles.updateRowCard}
                  style={{ textDecoration: 'none', color: 'inherit' }}
                >
                  <div className={styles.updateThumbWrap}>
                    <img
                      src={item.coverUrl || getFallbackCoverUrl(item.bookTitle)}
                      alt={item.bookTitle}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = getFallbackCoverUrl(item.bookTitle);
                      }}
                    />
                  </div>
                  <div className={styles.updateMeta}>
                    <div className={styles.updateBookTitle}>
                      {item.bookTitle}
                      {item.seriesName ? ` · ${item.seriesName}` : ''}
                    </div>
                    <div className={styles.updateChapterTitle}>
                      Ch. {item.chapterNumber}: {item.chapterTitle}
                    </div>
                    <div className={styles.updateFooterRow}>
                      <span className={styles.updateDate}>
                        {new Date(item.publishedAt).toLocaleDateString()}
                      </span>
                      <span
                        className={
                          item.accessType === 'PAID'
                            ? styles.badgePaid
                            : styles.badgeFree
                        }
                      >
                        {item.accessType === 'PAID'
                          ? `PAID · ${item.coinCost}`
                          : 'FREE'}
                      </span>
                    </div>
                  </div>
                  <ChevronRight
                    size={15}
                    className={styles.updateChevron}
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: 12,
                marginTop: 28,
              }}
            >
              <button
                type="button"
                className={styles.filterChip}
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={14} /> Prev
              </button>
              <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
                Page {page}
              </span>
              <button
                type="button"
                className={styles.filterChip}
                disabled={items.length < PAGE_LIMIT}
                onClick={() => setPage((p) => p + 1)}
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

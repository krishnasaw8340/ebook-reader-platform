import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Layers, Search, AlertTriangle, RefreshCw } from 'lucide-react';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Seo } from '../../components/common/Seo';
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from '../../lib/seo';
import { seriesService } from '../../services/seriesService';
import { getFallbackCoverUrl } from '../../utils/coverUtils';
import type { BookSeries, SeriesStatus } from '../../types';
import styles from './Series.module.css';

const PUBLIC_STATUS_FILTERS: Array<{ label: string; value: 'ALL' | SeriesStatus }> = [
  { label: 'All Series', value: 'ALL' },
  { label: 'Coming Soon', value: 'COMING_SOON' },
  { label: 'Ongoing', value: 'ONGOING' },
  { label: 'On Hold', value: 'ON_HOLD' },
  { label: 'Completed', value: 'COMPLETED' },
];

export const formatSeriesStatus = (status: SeriesStatus): string => {
  switch (status) {
    case 'COMING_SOON':
      return 'Coming Soon';
    case 'ON_HOLD':
      return 'On Hold';
    case 'ONGOING':
      return 'Ongoing';
    case 'COMPLETED':
      return 'Completed';
    default:
      return status.replace(/_/g, ' ');
  }
};

export const SeriesList: React.FC = () => {
  const [seriesList, setSeriesList] = useState<BookSeries[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | SeriesStatus>('ALL');

  const loadSeries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await seriesService.getAll({ limit: 50, sortBy: 'createdAt', sortOrder: 'DESC' });
      setSeriesList(data);
    } catch {
      setError('Unable to load series catalog right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSeries();
  }, [loadSeries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return seriesList.filter((s) => {
      const matchesStatus = statusFilter === 'ALL' || s.status === statusFilter;
      const matchesQuery =
        !q ||
        s.title.toLowerCase().includes(q) ||
        (s.description && s.description.toLowerCase().includes(q));
      return matchesStatus && matchesQuery;
    });
  }, [seriesList, search, statusFilter]);

  const badgeClass = (status: SeriesStatus) => {
    const map: Partial<Record<SeriesStatus, string>> = {
      COMING_SOON: styles.badgeCOMING_SOON,
      ONGOING: styles.badgeONGOING,
      ON_HOLD: styles.badgeON_HOLD,
      COMPLETED: styles.badgeCOMPLETED,
    };
    return `${styles.statusBadge} ${map[status] || styles.badgeDEFAULT}`;
  };

  return (
    <div className={styles.seriesPage}>
      <Seo
        title="BL Manga & Webtoon Series – eroticScan"
        description="Explore ongoing, completed, and upcoming BL manga, gay romance, and LGBTQ+ series on eroticScan."
        canonicalPath="/series"
        jsonLd={[
          buildCollectionPageJsonLd({
            name: 'Series Directory',
            description:
              'Serialized BL manga, gay romance, and LGBTQ+ collections on eroticScan.',
            path: '/series',
            items: seriesList.map((s) => ({
              name: s.title,
              path: `/series/${s.slug || s.id}`,
            })),
          }),
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Series', path: '/series' },
          ]),
        ]}
      />
      <div className="main-container">
        <Breadcrumbs items={[{ label: 'Home', path: '/' }, { label: 'Series' }]} />

        <div className={styles.headerBlock}>
          <div className={styles.titleRow}>
            <Layers size={26} color="var(--color-primary)" />
            <h1>Manga & Ebook Series</h1>
          </div>
          <p className={styles.subtitle}>
            Explore serialized franchises, upcoming releases, and multi-volume collections.
          </p>
        </div>

        <div className={styles.filterBar}>
          <div className={styles.searchBox}>
            <Search size={16} color="#94a3b8" />
            <input
              type="text"
              placeholder="Search series by title or synopsis..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className={styles.statusPills}>
            {PUBLIC_STATUS_FILTERS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`${styles.statusPill} ${statusFilter === opt.value ? styles.statusPillActive : ''}`}
                onClick={() => setStatusFilter(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className={styles.seriesGrid}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className={styles.skeletonCard} />
            ))}
          </div>
        ) : error ? (
          <div className={styles.stateBox}>
            <AlertTriangle size={36} color="#f59e0b" />
            <h3>Something went wrong</h3>
            <p>{error}</p>
            <button type="button" className="btn btn-primary" onClick={() => void loadSeries()}>
              <RefreshCw size={15} /> Retry
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className={styles.stateBox}>
            <BookOpen size={36} color="#64748b" />
            <h3>No series found</h3>
            <p>
              {search || statusFilter !== 'ALL'
                ? 'Try clearing your search or selecting a different status filter.'
                : 'No public series are available right now. Check back soon!'}
            </p>
          </div>
        ) : (
          <div className={styles.seriesGrid}>
            {filtered.map((s) => (
              <Link
                key={s.id}
                to={`/series/${s.slug || s.id}`}
                className={styles.seriesCard}
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                <div className={styles.coverWrapper}>
                  <img
                    src={s.cover_image || getFallbackCoverUrl(s.title)}
                    alt={s.title}
                    loading="lazy"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = getFallbackCoverUrl(s.title);
                    }}
                  />
                  <span className={badgeClass(s.status)}>{formatSeriesStatus(s.status)}</span>
                </div>

                <div className={styles.cardBody}>
                  <h2 className={styles.cardTitle}>{s.title}</h2>
                  <p className={styles.cardDesc}>
                    {s.description || 'Synopsis coming soon.'}
                  </p>
                  <div className={styles.cardCounts}>
                    <span>{s.bookCount ?? 0} {(s.bookCount ?? 0) === 1 ? 'Book' : 'Books'}</span>
                    <span>{s.chapterCount ?? 0} {(s.chapterCount ?? 0) === 1 ? 'Chapter' : 'Chapters'}</span>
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

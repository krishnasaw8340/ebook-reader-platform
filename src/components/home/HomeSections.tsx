import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Calendar,
  ChevronRight,
  Clock,
  Flame,
  Lock,
  MessageSquare,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  homeService,
  type ComingSoonItem,
  type ContinueReadingItem,
  type FeaturedSeriesItem,
  type HomePeriod,
  type LatestUpdateItem,
  type MostReviewedSeriesItem,
  type TopRatedItem,
  type TrendingSeriesItem,
} from '../../services/homeService';
import { useAuthStore } from '../../store/auth.store';
import { useUser } from '../../contexts/UserContext';
import { catalogService, type DiscoveryCategoryItem } from '../../services/catalogService';
import { getFallbackCoverUrl } from '../../utils/coverUtils';
import styles from '../../pages/Home/Home.module.css';

const PERIOD_OPTIONS: Array<{ value: HomePeriod; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'all', label: 'All' },
];

const PeriodFilter: React.FC<{
  value: HomePeriod;
  onChange: (p: HomePeriod) => void;
  label: string;
}> = ({ value, onChange, label }) => (
  <div className={styles.periodTabs} role="tablist" aria-label={label}>
    {PERIOD_OPTIONS.map((opt) => (
      <button
        key={opt.value}
        type="button"
        role="tab"
        aria-selected={value === opt.value}
        className={`${styles.periodTab} ${value === opt.value ? styles.periodTabActive : ''}`}
        onClick={() => onChange(opt.value)}
      >
        {opt.label}
      </button>
    ))}
  </div>
);

const GridSkeleton: React.FC<{ count?: number }> = ({ count = 5 }) => (
  <div className={styles.rankingGrid}>
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="skeleton-pulse"
        style={{ aspectRatio: '2 / 3', borderRadius: 12 }}
      />
    ))}
  </div>
);

export const FeaturedSeriesSection: React.FC = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<FeaturedSeriesItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    homeService
      .getFeaturedSeries()
      .then((data) => active && setItems(data))
      .catch(() => active && setError(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  if (!loading && !error && items.length === 0) return null;

  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div className={styles.sectionTitleBlock}>
          <h2><Sparkles size={18} className={styles.sparkleIcon} /> Your Next Obsession</h2>
          <p className={styles.sectionSubtext}>Stories you won't want to put down. Discover your next favourite.</p>
        </div>
        <button className={styles.viewAll} onClick={() => navigate('/series')}>
          See All <ChevronRight size={14} />
        </button>
      </div>

      {loading ? (
        <GridSkeleton count={5} />
      ) : error ? (
        <div className={styles.emptyState}>
          <p>Unable to load featured series right now.</p>
        </div>
      ) : (
        <div className={styles.rankingGrid}>
          {items.map((item) => (
            <article
              key={item.id}
              className={styles.reviewCard}
              onClick={() => navigate(`/series/${item.slug || item.id}`)}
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
              </div>
              <div className={styles.reviewCardBody}>
                <h3 className={styles.reviewCardTitle}>{item.name}</h3>
                <div className={styles.reviewCardStats}>
                  <span>{item.genres[0] || item.status}</span>
                  <span>{item.status}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

export const ContinueReadingSection: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const [items, setItems] = useState<ContinueReadingItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setItems([]);
      return;
    }
    let active = true;
    setLoading(true);
    homeService
      .getContinueReading(10)
      .then((data) => active && setItems(data))
      .catch(() => active && setItems([]))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  if (!isAuthenticated || (!loading && items.length === 0)) return null;

  const handleResume = (item: ContinueReadingItem) => {
    if (item.isLocked) {
      navigate(
        item.seriesId
          ? `/series/book/${item.bookSlug || item.bookId}`
          : `/book/${item.bookSlug || item.bookId}`,
      );
      return;
    }
    navigate(`/reader/${item.bookId}/${item.chapterId}`);
  };

  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div className={styles.sectionTitleBlock}>
          <h2><BookOpen size={18} className={styles.sectionIcon} /> Pick Up Where You Left Off</h2>
          <p className={styles.sectionSubtext}>Your favourite characters are waiting. Continue your story.</p>
        </div>
        <button className={styles.viewAll} onClick={() => navigate('/library')}>
          My Library <ChevronRight size={14} />
        </button>
      </div>

      {loading ? (
        <GridSkeleton count={5} />
      ) : (
        <div className={`${styles.scrollShelf} no-scrollbar`}>
          {items.map((item) => (
            <article
              key={item.id}
              className={styles.reviewCard}
              style={{ flex: '0 0 148px', width: 148 }}
              onClick={() => handleResume(item)}
            >
              <div className={styles.reviewCardCover}>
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
              <div className={styles.reviewCardBody}>
                <h3 className={styles.reviewCardTitle}>{item.bookTitle}</h3>
                <div className={styles.reviewCardStats}>
                  <span>Ch. {item.chapterNumber}</span>
                  {item.isLocked ? (
                    <span className={styles.badgePaid} style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <Lock size={10} /> LOCKED
                    </span>
                  ) : (
                    <span>{item.progressPercent}%</span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

export const TrendingNowSection: React.FC = () => {
  const navigate = useNavigate();
  const [period, setPeriod] = useState<HomePeriod>('week');
  const [items, setItems] = useState<TrendingSeriesItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    homeService
      .getTrending(period, 10)
      .then((data) => active && setItems(data))
      .catch(() => active && setError(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [period]);

  return (
    <section id="trending-now" className={styles.section}>
      <div className={styles.sectionHeader}>
        <div className={styles.sectionTitleBlock}>
          <h2><Flame size={18} className={styles.rankingFlameIcon} /> Everyone's Reading</h2>
          <p className={styles.sectionSubtext}>The stories capturing hearts and keeping readers hooked.</p>
        </div>
        <div className={styles.sectionHeaderActions}>
          <PeriodFilter value={period} onChange={setPeriod} label="Trending time period" />
          <button className={styles.viewAll} onClick={() => navigate('/series')}>
            See All <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {loading ? (
        <GridSkeleton count={5} />
      ) : error ? (
        <div className={styles.emptyState}>
          <p>Unable to load trending series.</p>
        </div>
      ) : items.length === 0 ? (
        <div className={styles.emptyState}>
          <Flame size={24} />
          <p>No qualified views recorded yet for this period.</p>
        </div>
      ) : (
        <div className={styles.rankingGrid}>
          {items.slice(0, 5).map((item) => (
            <article
              key={item.id}
              className={styles.reviewCard}
              onClick={() => navigate(`/series/${item.slug || item.id}`)}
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
                    background: item.rank <= 3 ? 'var(--color-primary)' : 'rgba(13, 14, 18, 0.85)',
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
                <h3 className={styles.reviewCardTitle}>{item.name}</h3>
                <div className={styles.reviewCardStats}>
                  <span>{item.genres[0] || item.status}</span>
                  <span>{item.viewCount} {item.viewCount === 1 ? 'view' : 'views'}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

export const LatestUpdatesSection: React.FC = () => {
  const navigate = useNavigate();
  const { books, chapters } = useUser();
  const [items, setItems] = useState<LatestUpdateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    homeService
      .getLatestUpdates(4, 1)
      .then((data) => {
        if (!active) return;
        if (data.length > 0) {
          setItems(data);
        } else if (chapters.length > 0) {
          const bookById = new Map(books.map((b) => [b.id, b]));
          const fallback = [...chapters]
            .filter((ch) => ch.published !== false)
            .sort((a, b) => new Date(b.updated_at || b.created_at || 0).getTime() - new Date(a.updated_at || a.created_at || 0).getTime())
            .slice(0, 4)
            .map((ch) => {
              const parentBook = bookById.get(ch.book_id || (ch as any).bookId);
              return {
                bookId: parentBook?.id || '',
                bookSlug: parentBook?.slug || parentBook?.id || '',
                bookTitle: parentBook?.title || 'Manga Release',
                coverUrl: parentBook?.coverUrl || parentBook?.cover_image || null,
                chapterId: ch.id,
                chapterTitle: ch.title,
                chapterNumber: ch.chapterNumber ?? ch.chapter_no ?? 1,
                publishedAt: ch.updated_at || ch.created_at || new Date().toISOString(),
                accessType: (ch.pricingModel === 'PAID' || ch.access_type === 'PAID' ? 'PAID' : 'FREE') as 'FREE' | 'PAID',
                coinCost: ch.coinCost ?? ch.coin_cost ?? 0,
                seriesId: parentBook?.series_id || (parentBook as any)?.seriesId || null,
                seriesName: null,
                seriesSlug: null,
              };
            })
            .filter((x) => x.bookId);
          setItems(fallback);
        }
      })
      .catch(() => {
        if (!active) return;
        if (chapters.length > 0) {
          const bookById = new Map(books.map((b) => [b.id, b]));
          const fallback = [...chapters]
            .filter((ch) => ch.published !== false)
            .sort((a, b) => new Date(b.updated_at || b.created_at || 0).getTime() - new Date(a.updated_at || a.created_at || 0).getTime())
            .slice(0, 4)
            .map((ch) => {
              const parentBook = bookById.get(ch.book_id || (ch as any).bookId);
              return {
                bookId: parentBook?.id || '',
                bookSlug: parentBook?.slug || parentBook?.id || '',
                bookTitle: parentBook?.title || 'Manga Release',
                coverUrl: parentBook?.coverUrl || parentBook?.cover_image || null,
                chapterId: ch.id,
                chapterTitle: ch.title,
                chapterNumber: ch.chapterNumber ?? ch.chapter_no ?? 1,
                publishedAt: ch.updated_at || ch.created_at || new Date().toISOString(),
                accessType: (ch.pricingModel === 'PAID' || ch.access_type === 'PAID' ? 'PAID' : 'FREE') as 'FREE' | 'PAID',
                coinCost: ch.coinCost ?? ch.coin_cost ?? 0,
                seriesId: parentBook?.series_id || (parentBook as any)?.seriesId || null,
                seriesName: null,
                seriesSlug: null,
              };
            })
            .filter((x) => x.bookId);
          setItems(fallback);
        } else {
          setError(true);
        }
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [books.length, chapters.length]);

  const handleOpen = (item: LatestUpdateItem) => {
    navigate(
      item.seriesId
        ? `/series/book/${item.bookSlug || item.bookId}`
        : `/book/${item.bookSlug || item.bookId}`,
    );
  };

  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div className={styles.sectionTitleBlock}>
          <h2><Clock size={18} className={styles.clockIcon} /> Fresh Chapters. New Feelings.</h2>
          <p className={styles.sectionSubtext}>Your favourite stories just got another chapter. Don't miss a moment.</p>
        </div>
        <button className={styles.viewAll} onClick={() => navigate('/browse?sort=latest')}>
          See All <ChevronRight size={14} />
        </button>
      </div>

      {loading ? (
        <div className={styles.latestUpdatesGrid}>
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton-pulse" style={{ height: 84, borderRadius: 10 }} />
          ))}
        </div>
      ) : error ? (
        <div className={styles.emptyState}>
          <p>Unable to load latest updates.</p>
        </div>
      ) : items.length === 0 ? (
        <div className={styles.emptyState}>
          <Clock size={24} />
          <p>No chapters published yet.</p>
        </div>
      ) : (
        <div className={styles.latestUpdatesGrid}>
          {items.slice(0, 4).map((item) => (
            <article
              key={item.chapterId}
              className={styles.updateRowCard}
              onClick={() => handleOpen(item)}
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
                  {item.bookTitle}{item.seriesName ? ` · ${item.seriesName}` : ''}
                </div>
                <div className={styles.updateChapterTitle}>
                  Ch. {item.chapterNumber}: {item.chapterTitle}
                </div>
                <div className={styles.updateFooterRow}>
                  <span className={styles.updateDate}>
                    {new Date(item.publishedAt).toLocaleDateString()}
                  </span>
                  <span className={item.accessType === 'PAID' ? styles.badgePaid : styles.badgeFree}>
                    {item.accessType === 'PAID' ? `PAID · ${item.coinCost}` : 'FREE'}
                  </span>
                </div>
              </div>
              <ChevronRight size={15} className={styles.updateChevron} aria-hidden="true" />
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

export const MostReviewedSeriesSection: React.FC = () => {
  const navigate = useNavigate();
  const [period, setPeriod] = useState<HomePeriod>('month');
  const [items, setItems] = useState<MostReviewedSeriesItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    homeService
      .getMostReviewedSeries(period, 10)
      .then((data) => active && setItems(data))
      .catch(() => active && setError(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [period]);

  if (!loading && !error && items.length === 0) return null;

  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div className={styles.sectionTitleBlock}>
          <h2><MessageSquare size={18} className={styles.sparkleIcon} /> Most Reviewed Series</h2>
          <p className={styles.sectionSubtext}>The series readers are reviewing the most on eroticScan.</p>
        </div>
        <div className={styles.sectionHeaderActions}>
          <PeriodFilter value={period} onChange={setPeriod} label="Most reviewed period" />
          <button className={styles.viewAll} onClick={() => navigate('/series')}>
            See All <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {loading ? (
        <GridSkeleton count={5} />
      ) : error ? (
        <div className={styles.emptyState}>
          <p>Unable to load most reviewed series.</p>
        </div>
      ) : items.length === 0 ? (
        <div className={styles.emptyState}>
          <MessageSquare size={24} />
          <p>No approved reviews yet for this period.</p>
        </div>
      ) : (
        <div className={styles.rankingGrid}>
          {items.slice(0, 5).map((item) => (
            <article
              key={item.id}
              className={styles.reviewCard}
              onClick={() => navigate(`/series/${item.slug || item.id}`)}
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
              </div>
              <div className={styles.reviewCardBody}>
                <h3 className={styles.reviewCardTitle}>{item.name}</h3>
                <div className={styles.reviewCardStats}>
                  <span className={styles.ratingPill}>
                    <Star size={12} fill="currentColor" /> {item.averageRating.toFixed(1)}
                  </span>
                  <span>{item.reviewCount} {item.reviewCount === 1 ? 'review' : 'reviews'}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

export const TopRatedSection: React.FC = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<TopRatedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    homeService
      .getTopRated(10, 5)
      .then((data) => active && setItems(data))
      .catch(() => active && setError(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  if (!loading && !error && items.length === 0) return null;

  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div className={styles.sectionTitleBlock}>
          <h2><Award size={18} className={styles.rankingFlameIcon} /> Love at First Rating</h2>
          <p className={styles.sectionSubtext}>Discover reader favourites and highly rated stories.</p>
        </div>
        <button className={styles.viewAll} onClick={() => navigate('/series')}>
          See All <ChevronRight size={14} />
        </button>
      </div>

      {loading ? (
        <GridSkeleton count={5} />
      ) : error ? (
        <div className={styles.emptyState}>
          <p>Unable to load top-rated titles.</p>
        </div>
      ) : items.length === 0 ? (
        <div className={styles.emptyState}>
          <Award size={24} />
          <p>Not enough approved reviews yet (requires at least 5 reviews per series).</p>
        </div>
      ) : (
        <div className={styles.rankingGrid}>
          {items.slice(0, 5).map((item) => (
            <article
              key={item.id}
              className={styles.reviewCard}
              onClick={() =>
                navigate(
                  item.contentType === 'SERIES'
                    ? `/series/${item.slug || item.id}`
                    : `/book/${item.slug || item.id}`,
                )
              }
            >
              <div className={styles.reviewCardCover}>
                <img
                  src={item.coverUrl || getFallbackCoverUrl(item.title)}
                  alt={item.title}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = getFallbackCoverUrl(item.title);
                  }}
                />
              </div>
              <div className={styles.reviewCardBody}>
                <h3 className={styles.reviewCardTitle}>{item.title}</h3>
                <div className={styles.reviewCardStats}>
                  <span className={styles.ratingPill}>
                    <Star size={12} fill="currentColor" /> {item.averageRating.toFixed(1)}
                  </span>
                  <span>{item.reviewCount} reviews</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

export const ComingSoonSection: React.FC = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<ComingSoonItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    homeService
      .getComingSoon(10)
      .then((data) => active && setItems(data))
      .catch(() => active && setError(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  if (!loading && !error && items.length === 0) return null;

  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div className={styles.sectionTitleBlock}>
          <h2><Calendar size={18} className={styles.sparkleIcon} /> Something Worth Waiting For</h2>
          <p className={styles.sectionSubtext}>Get a first look at the stories coming your way.</p>
        </div>
        <button className={styles.viewAll} onClick={() => navigate('/series')}>
          See All <ChevronRight size={14} />
        </button>
      </div>

      {loading ? (
        <GridSkeleton count={5} />
      ) : error ? (
        <div className={styles.emptyState}>
          <p>Unable to load upcoming releases.</p>
        </div>
      ) : items.length === 0 ? (
        <div className={styles.emptyState}>
          <Calendar size={24} />
          <p>No upcoming announcements at the moment.</p>
        </div>
      ) : (
        <div className={styles.rankingGrid}>
          {items.slice(0, 5).map((item) => (
            <article
              key={item.id}
              className={styles.reviewCard}
              onClick={() =>
                navigate(
                  item.contentType === 'SERIES'
                    ? `/series/${item.slug || item.id}`
                    : `/book/${item.slug || item.id}`,
                )
              }
            >
              <div className={styles.reviewCardCover}>
                <img
                  src={item.coverUrl || getFallbackCoverUrl(item.title)}
                  alt={item.title}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = getFallbackCoverUrl(item.title);
                  }}
                />
                <span
                  style={{
                    position: 'absolute',
                    top: 8,
                    left: 8,
                    background: 'rgba(245, 158, 11, 0.92)',
                    color: '#111827',
                    padding: '2px 7px',
                    borderRadius: 999,
                    fontSize: 10,
                    fontWeight: 800,
                  }}
                >
                  COMING SOON
                </span>
              </div>
              <div className={styles.reviewCardBody}>
                <h3 className={styles.reviewCardTitle}>{item.title}</h3>
                <div className={styles.reviewCardStats}>
                  <span>{item.contentType}</span>
                  <span>
                    {item.expectedReleaseAt
                      ? new Date(item.expectedReleaseAt).toLocaleDateString()
                      : 'TBA'}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

const SeriesDiscoveryGridSection: React.FC<{
  title: string;
  subtext: string;
  emptyText: string;
  icon: React.ReactNode;
  loader: () => Promise<Array<{ id: string; name: string; slug: string; coverUrl: string | null; status: string; genres?: string[]; bookmarkCount?: number }>>;
}> = ({ title, subtext, emptyText, icon, loader }) => {
  const navigate = useNavigate();
  const [items, setItems] = useState<Array<{ id: string; name: string; slug: string; coverUrl: string | null; status: string; genres?: string[]; bookmarkCount?: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    loader()
      .then((data) => active && setItems(data))
      .catch(() => active && setError(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [loader]);

  if (!loading && !error && items.length === 0) return null;

  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div className={styles.sectionTitleBlock}>
          <h2>{icon} {title}</h2>
          <p className={styles.sectionSubtext}>{subtext}</p>
        </div>
        <button className={styles.viewAll} onClick={() => navigate('/series')}>
          See All <ChevronRight size={14} />
        </button>
      </div>

      {loading ? (
        <GridSkeleton count={5} />
      ) : error ? (
        <div className={styles.emptyState}>
          <p>Unable to load {title.toLowerCase()} right now.</p>
        </div>
      ) : (
        <div className={styles.rankingGrid}>
          {items.slice(0, 5).map((item) => (
            <article
              key={item.id}
              className={styles.reviewCard}
              onClick={() => navigate(`/series/${item.slug || item.id}`)}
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
              </div>
              <div className={styles.reviewCardBody}>
                <h3 className={styles.reviewCardTitle}>{item.name}</h3>
                <div className={styles.reviewCardStats}>
                  <span>{item.genres?.[0] || 'Series'}</span>
                  <span>
                    {item.bookmarkCount !== undefined
                      ? `${item.bookmarkCount} saved`
                      : item.status}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

const loadPopularBl = () => homeService.getPopularBl(10);
const loadSlowBurn = () => homeService.getSlowBurn(10);
const loadMostBookmarked = () => homeService.getMostBookmarked(10);
const loadHiddenGems = () => homeService.getHiddenGems(10);

export const PopularBlSection: React.FC = () => (
  <SeriesDiscoveryGridSection
    title="Boys, Love & Everything Between"
    subtext="From tender romance to intense connections, find your kind of BL."
    emptyText="Tag series books with BL, Yaoi, or Gay Romance to feature them here."
    icon={<Flame size={18} className={styles.rankingFlameIcon} />}
    loader={loadPopularBl}
  />
);

export const SlowBurnSection: React.FC = () => (
  <SeriesDiscoveryGridSection
    title="The Art of Falling Slowly"
    subtext="Lingering glances, undeniable chemistry and love worth waiting for."
    emptyText="Tag stories with Slowburn or Romance to appear here."
    icon={<Sparkles size={18} className={styles.sparkleIcon} />}
    loader={loadSlowBurn}
  />
);

export const MostBookmarkedSection: React.FC = () => (
  <SeriesDiscoveryGridSection
    title="Saved in Your Heart"
    subtext="The couples, characters and stories readers can't stop loving."
    emptyText="No bookmarked series yet — bookmark your favorites to rank them here."
    icon={<BookOpen size={18} className={styles.sectionIcon} />}
    loader={loadMostBookmarked}
  />
);

export const HiddenGemsSection: React.FC = () => (
  <SeriesDiscoveryGridSection
    title="Hidden Gems, Unforgettable Stories"
    subtext="Not every masterpiece is famous. Find something unexpected."
    emptyText="No hidden gems available yet."
    icon={<Award size={18} className={styles.sparkleIcon} />}
    loader={loadHiddenGems}
  />
);

export const GenreDiscoverySection: React.FC = () => {
  const navigate = useNavigate();
  const [genres, setGenres] = useState<DiscoveryCategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    catalogService
      .getDiscoveryCategories()
      .then((res) => {
        if (active) setGenres(res.genres);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSelectGenre = (genre: DiscoveryCategoryItem) => {
    void homeService.recordDiscoveryEvent({
      eventType: 'GENRE_SELECT',
      targetType: 'GENRE',
      targetId: genre.id,
      queryText: genre.name,
    });
    navigate(`/browse?genres=${encodeURIComponent(genre.slug || genre.name)}`);
  };

  if (!loading && genres.length === 0) {
    return null;
  }

  return (
    <section className={styles.section} aria-label="Genre discovery">
      <div className={styles.sectionHeader}>
        <div className={styles.sectionTitleBlock}>
          <h2><Sparkles size={18} className={styles.sparkleIcon} /> Find Your Kind of Love</h2>
          <p className={styles.sectionSubtext}>Every story has a different feeling. What are you in the mood for?</p>
        </div>
        <button className={styles.viewAll} onClick={() => navigate('/browse')}>
          See All <ChevronRight size={14} />
        </button>
      </div>

      {loading ? (
        <div className={styles.discoveryChipsGrid}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="skeleton-pulse" style={{ height: 38, width: 110, borderRadius: 10 }} />
          ))}
        </div>
      ) : (
        <div className={styles.discoveryChipsGrid}>
          {genres.map((genre) => (
            <button
              key={genre.id}
              type="button"
              className={styles.discoveryChip}
              onClick={() => handleSelectGenre(genre)}
              title={genre.description || `Browse ${genre.name}`}
            >
              <span>{genre.name}</span>
              <ChevronRight size={13} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
    </section>
  );
};

export const TropeMoodDiscoverySection: React.FC = () => {
  const navigate = useNavigate();
  const [tropes, setTropes] = useState<DiscoveryCategoryItem[]>([]);
  const [moods, setMoods] = useState<DiscoveryCategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    catalogService
      .getDiscoveryCategories()
      .then((res) => {
        if (!active) return;
        setTropes(res.tropes);
        setMoods(res.moods);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSelectTag = (tag: DiscoveryCategoryItem) => {
    const paramKey = tag.type === 'MOOD' ? 'moods' : 'tropes';
    void homeService.recordDiscoveryEvent({
      eventType: tag.type === 'MOOD' ? 'MOOD_SELECT' : 'TROPE_SELECT',
      targetType: tag.type,
      targetId: tag.id,
      queryText: tag.name,
    });
    navigate(`/browse?${paramKey}=${encodeURIComponent(tag.slug || tag.name)}`);
  };

  if (!loading && tropes.length === 0 && moods.length === 0) {
    return null;
  }

  return (
    <section className={styles.section} aria-label="Story tropes and reading moods">
      <div className={styles.sectionHeader}>
        <div className={styles.sectionTitleBlock}>
          <h2><Flame size={18} className={styles.rankingFlameIcon} /> Tropes &amp; Reading Moods</h2>
          <p className={styles.sectionSubtext}>Explore relationship dynamics, tension and the mood you&apos;re craving.</p>
        </div>
        <button className={styles.viewAll} onClick={() => navigate('/browse')}>
          Explore Tags <ChevronRight size={14} />
        </button>
      </div>

      {loading ? (
        <div className={styles.discoveryChipsGrid}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="skeleton-pulse" style={{ height: 34, width: 96, borderRadius: 8 }} />
          ))}
        </div>
      ) : (
        <div className={styles.tropeMoodGroups}>
          {tropes.length > 0 && (
            <div className={styles.tropeMoodGroup}>
              <h3 className={styles.tropeMoodLabel}>STORY TROPES</h3>
              <div className={styles.discoveryChipsGrid}>
                {tropes.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    className={styles.discoveryChip}
                    onClick={() => handleSelectTag(tag)}
                    title={tag.description || `Browse ${tag.name}`}
                  >
                    <span>{tag.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {moods.length > 0 && (
            <div className={styles.tropeMoodGroup}>
              <h3 className={styles.tropeMoodLabel}>READING MOODS</h3>
              <div className={styles.discoveryChipsGrid}>
                {moods.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    className={`${styles.discoveryChip} ${styles.moodChip}`}
                    onClick={() => handleSelectTag(tag)}
                    title={tag.description || `Browse ${tag.name}`}
                  >
                    <span>{tag.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

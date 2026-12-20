import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, Bell, BellOff, Bookmark, BookOpen, Clock, Coins, Layers, Lock, Play, Sparkles, Star } from 'lucide-react';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Seo } from '../../components/common/Seo';
import { buildBreadcrumbJsonLd, buildSeriesJsonLd } from '../../lib/seo';
import { seriesService } from '../../services/seriesService';
import { chapterService } from '../../services/chapterService';
import { libraryService } from '../../services/libraryService';
import { useAuthStore } from '../../store/auth.store';
import { getFallbackCoverUrl } from '../../utils/coverUtils';
import type { Book, BookSeries, Chapter, SeriesStatus } from '../../types';
import { formatSeriesStatus } from './SeriesList';
import styles from './Series.module.css';

export const SeriesDetails: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const { isAuthenticated } = useAuthStore();
  const [series, setSeries] = useState<BookSeries | null>(null);
  const [books, setBooks] = useState<Array<Book & { chapterCount: number }>>([]);
  const [chaptersByBook, setChaptersByBook] = useState<Record<string, Chapter[]>>({});
  const [reviewsData, setReviewsData] = useState<{
    averageRating: number;
    reviewCount: number;
    reviews: Array<{ id: string; rating: number; comment: string | null; createdAt: string }>;
  }>({ averageRating: 0, reviewCount: 0, reviews: [] });
  const [myRating, setMyRating] = useState(5);
  const [myComment, setMyComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [isSeriesBookmarked, setIsSeriesBookmarked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!slug) {
      setLoading(false);
      setError('Series not found.');
      return;
    }

    setLoading(true);
    setError(null);
    seriesService
      .getBooksBySeries(slug)
      .then(async (res) => {
        if (!active) return;
        setSeries(res.series);
        setBooks(res.books);

        if (res.series?.id) {
          void seriesService.recordView({ targetType: 'SERIES', seriesId: res.series.id });
          if (isAuthenticated) {
            libraryService
              .getFollowing()
              .then((list) => {
                if (active) setIsFollowing(list.some((f) => f.seriesId === res.series.id));
              })
              .catch(() => {});
            libraryService
              .getBookmarks()
              .then((list) => {
                if (active) setIsSeriesBookmarked(list.some((b) => b.seriesId === res.series.id));
              })
              .catch(() => {});
          }
          seriesService
            .getReviews(res.series.id)
            .then((rev) => {
              if (active && rev) setReviewsData(rev);
            })
            .catch(() => {});
        }
        if (res.books.length > 0) {
          const entries = await Promise.all(
            res.books.map(async (b) => {
              const chs = await chapterService.getAll({ bookId: b.id, published: true, limit: 100 });
              return [b.id, chs] as const;
            }),
          );
          if (active) {
            setChaptersByBook(Object.fromEntries(entries));
          }
        }
      })
      .catch(() => {
        if (!active) return;
        setError('Series could not be loaded or is not publicly available.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const badgeClass = (status: SeriesStatus) => {
    const map: Partial<Record<SeriesStatus, string>> = {
      COMING_SOON: styles.badgeCOMING_SOON,
      ONGOING: styles.badgeONGOING,
      ON_HOLD: styles.badgeON_HOLD,
      COMPLETED: styles.badgeCOMPLETED,
    };
    return `${styles.statusBadge} ${map[status] || styles.badgeDEFAULT}`;
  };

  if (loading) {
    return (
      <div className={styles.seriesPage}>
        <div className="main-container">
          <div className={styles.skeletonCard} style={{ height: 280, marginBottom: '2rem' }} />
          <div className={styles.booksGrid}>
            <div className={styles.skeletonCard} />
            <div className={styles.skeletonCard} />
          </div>
        </div>
      </div>
    );
  }

  if (error || !series) {
    return (
      <div className={styles.seriesPage}>
        <Seo
          title="Series Not Found – eroticScan"
          description="The requested series is unavailable on eroticScan."
          noindex
        />
        <div className="main-container">
          <div className={styles.stateBox}>
            <AlertTriangle size={38} color="#f59e0b" />
            <h3>Series Unavailable</h3>
            <p>{error || 'The requested series does not exist.'}</p>
            <button type="button" className="btn btn-primary" onClick={() => navigate('/series')}>
              Back to Series
            </button>
          </div>
        </div>
      </div>
    );
  }

  const totalBooks = books.length;
  const totalChapters = books.reduce((sum, b) => sum + (b.chapterCount ?? 0), 0);
  const seriesCanonical = `/series/${series.slug || series.id}`;
  const seriesSeoDesc =
    series.description ||
    `Explore ${series.title} on eroticScan — BL manga, gay romance and LGBTQ+ stories.`;

  return (
    <div className={styles.seriesPage}>
      <Seo
        title={`${series.title} – Series on eroticScan`}
        description={seriesSeoDesc}
        canonicalPath={seriesCanonical}
        image={series.cover_image}
        jsonLd={[
          buildSeriesJsonLd({
            name: series.title,
            description: series.description || null,
            path: seriesCanonical,
            image: series.cover_image || null,
          }),
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Series', path: '/series' },
            { name: series.title, path: seriesCanonical },
          ]),
        ]}
      />
      <div className="main-container">
        <Breadcrumbs
          items={[
            { label: 'Home', path: '/' },
            { label: 'Series', path: '/series' },
            { label: series.title },
          ]}
        />

        {/* Series Info Hero */}
        <section className={styles.heroCard}>
          <div className={styles.heroCover}>
            <img
              src={series.cover_image || getFallbackCoverUrl(series.title)}
              alt={series.title}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = getFallbackCoverUrl(series.title);
              }}
            />
            <span className={badgeClass(series.status)}>{formatSeriesStatus(series.status)}</span>
          </div>

          <div className={styles.heroMeta}>
            <h1 className={styles.heroTitle}>{series.title}</h1>
            <p className={styles.heroSynopsis}>
              {series.description || 'No synopsis available yet.'}
            </p>

            <div className={styles.statsRow}>
              <div className={styles.statPill}>
                <BookOpen size={16} color="var(--color-primary)" />
                <span>
                  <strong>{totalBooks}</strong> {totalBooks === 1 ? 'Published Book' : 'Published Books'}
                </span>
              </div>
              <div className={styles.statPill}>
                <Layers size={16} color="#38bdf8" />
                <span>
                  <strong>{totalChapters}</strong> {totalChapters === 1 ? 'Published Chapter' : 'Published Chapters'}
                </span>
              </div>
              {series.created_at && (
                <div className={styles.statPill}>
                  <Clock size={16} color="#94a3b8" />
                  <span>Added {new Date(series.created_at).toLocaleDateString()}</span>
                </div>
              )}
              <button
                type="button"
                disabled={followBusy}
                onClick={async () => {
                  if (!isAuthenticated) {
                    navigate('/login');
                    return;
                  }
                  setFollowBusy(true);
                  try {
                    if (isFollowing) {
                      await libraryService.unfollowSeries(series.id);
                      setIsFollowing(false);
                    } else {
                      await libraryService.followSeries(series.id);
                      setIsFollowing(true);
                    }
                  } finally {
                    setFollowBusy(false);
                  }
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '0.5rem 1rem',
                  borderRadius: '10px',
                  border: '1px solid var(--color-primary)',
                  background: isFollowing ? 'var(--color-primary)' : 'transparent',
                  color: isFollowing ? '#fff' : 'var(--color-primary)',
                  fontWeight: 600,
                  fontSize: '0.86rem',
                  cursor: 'pointer',
                }}
              >
                {isFollowing ? <Bell size={15} /> : <BellOff size={15} />}
                {isFollowing ? 'Following' : 'Follow Series'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!isAuthenticated) {
                    navigate('/login');
                    return;
                  }
                  if (!isSeriesBookmarked) {
                    await libraryService.addBookmark({ seriesId: series.id });
                    setIsSeriesBookmarked(true);
                  }
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '0.5rem 1rem',
                  borderRadius: '10px',
                  border: '1px solid var(--color-border)',
                  background: 'var(--color-surface)',
                  color: 'var(--color-text-primary)',
                  fontWeight: 600,
                  fontSize: '0.86rem',
                  cursor: 'pointer',
                }}
              >
                <Bookmark size={15} fill={isSeriesBookmarked ? 'currentColor' : 'none'} />
                {isSeriesBookmarked ? 'Bookmarked' : 'Bookmark'}
              </button>
            </div>
          </div>
        </section>

        {/* Books & Chapters in Series */}
        <section>
          <h2 className={styles.sectionHeading}>Books in This Series</h2>

          {books.length === 0 ? (
            <div className={styles.comingSoonCard}>
              <Sparkles size={34} color="#fbbf24" />
              <h3>Something exciting is in the making.</h3>
              <p>
                The story is being prepared. Books and chapters will be available here soon. Stay tuned for the first release.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              <div className={styles.booksGrid}>
                {books.map((book) => (
                  <Link
                    key={book.id}
                    to={`/book/${book.slug || book.id}`}
                    className={styles.seriesCard}
                    style={{ textDecoration: 'none', color: 'inherit' }}
                  >
                    <div className={styles.coverWrapper}>
                      <img
                        src={book.coverUrl || book.cover_image || getFallbackCoverUrl(book.title)}
                        alt={book.title}
                        loading="lazy"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = getFallbackCoverUrl(book.title);
                        }}
                      />
                      {book.status && (
                        <span className={`${styles.statusBadge} ${styles.badgeONGOING}`}>
                          {book.status}
                        </span>
                      )}
                    </div>

                    <div className={styles.cardBody}>
                      <h3 className={styles.cardTitle}>{book.title}</h3>
                      <p className={styles.cardDesc}>
                        {book.description || 'Click to view chapters and start reading.'}
                      </p>
                      <div className={styles.cardCounts}>
                        <span>{book.chapterCount} {book.chapterCount === 1 ? 'Chapter' : 'Chapters'}</span>
                        <span>Open Book →</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Direct Chapters list per book */}
              {books.map((book) => {
                const chs = chaptersByBook[book.id] || [];
                if (chs.length === 0) return null;
                return (
                  <div
                    key={`chapters-${book.id}`}
                    className={styles.bookChaptersBox}
                  >
                    <h3 className={styles.bookChaptersHeading}>
                      {book.title} — Chapters ({chs.length})
                    </h3>
                    <div className={styles.chaptersGrid}>
                      {chs.map((ch) => {
                        const isPaid = ch.pricingModel === 'PAID' || ch.access_type === 'PAID';
                        return (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => navigate(`/reader/${book.id}/${ch.id}`)}
                            className={styles.chapterChipBtn}
                          >
                            <span className={styles.chapterChipTitle}>
                              Ch. {ch.chapterNumber ?? ch.chapter_no}: {ch.title}
                            </span>
                            {isPaid ? (
                              <span className={styles.chapterBadgePaid}>
                                <Lock size={12} /> <Coins size={12} /> {ch.coinCost ?? ch.coin_cost}
                              </span>
                            ) : (
                              <span className={styles.chapterBadgeFree}>
                                <Play size={12} /> Free
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Reader Reviews */}
        <section style={{ marginTop: '2.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
            <h2 className={styles.sectionHeading} style={{ margin: 0 }}>
              Reader Reviews ({reviewsData.reviewCount})
            </h2>
            {reviewsData.reviewCount > 0 && (
              <span className={styles.statPill}>
                <Star size={14} fill="#F59E0B" color="#F59E0B" />
                <strong>{reviewsData.averageRating.toFixed(1)}</strong> / 5
              </span>
            )}
          </div>

          <div className={styles.bookChaptersBox} style={{ marginBottom: '1rem' }}>
            {isAuthenticated ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!series?.id) return;
                  setSubmittingReview(true);
                  setReviewError(null);
                  try {
                    await seriesService.submitReview(series.id, myRating, myComment);
                    const updated = await seriesService.getReviews(series.id);
                    setReviewsData(updated);
                    setMyComment('');
                  } catch (err: any) {
                    setReviewError(err?.response?.data?.message || 'Could not submit review');
                  } finally {
                    setSubmittingReview(false);
                  }
                }}
                style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Your Rating:</span>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setMyRating(star)}
                      aria-label={`Rate ${star} stars`}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '2px',
                        color: star <= myRating ? '#F59E0B' : 'var(--color-text-muted)',
                      }}
                    >
                      <Star size={18} fill={star <= myRating ? '#F59E0B' : 'none'} />
                    </button>
                  ))}
                </div>
                <textarea
                  value={myComment}
                  onChange={(e) => setMyComment(e.target.value)}
                  placeholder="Share your thoughts on this series (optional)..."
                  rows={2}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '10px',
                    border: '1px solid var(--color-border)',
                    background: 'var(--color-bg-primary)',
                    color: 'var(--color-text-primary)',
                    fontSize: '0.88rem',
                    resize: 'vertical',
                  }}
                />
                {reviewError && (
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--color-danger)' }}>{reviewError}</p>
                )}
                <div>
                  <button
                    type="submit"
                    disabled={submittingReview}
                    style={{
                      padding: '0.5rem 1.1rem',
                      borderRadius: '8px',
                      border: 'none',
                      background: 'var(--color-primary)',
                      color: '#fff',
                      fontWeight: 600,
                      fontSize: '0.85rem',
                      cursor: submittingReview ? 'not-allowed' : 'pointer',
                      opacity: submittingReview ? 0.7 : 1,
                    }}
                  >
                    {submittingReview ? 'Submitting...' : 'Submit Review'}
                  </button>
                </div>
              </form>
            ) : (
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--color-text-secondary)' }}>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  style={{ background: 'none', border: 'none', color: 'var(--color-primary)', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                >
                  Sign in
                </button>{' '}
                to rate and review this series.
              </p>
            )}
          </div>

          {reviewsData.reviews.length > 0 && (
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {reviewsData.reviews.map((rev) => (
                <div key={rev.id} className={styles.bookChaptersBox} style={{ padding: '0.9rem 1.1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: rev.comment ? '0.4rem' : 0 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#F59E0B', fontWeight: 700, fontSize: '0.85rem' }}>
                      <Star size={13} fill="#F59E0B" /> {rev.rating}/5
                    </span>
                    <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  {rev.comment && (
                    <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
                      {rev.comment}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, BookOpen, Clock, Coins, Layers, Lock, Play, Sparkles } from 'lucide-react';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { seriesService } from '../../services/seriesService';
import { chapterService } from '../../services/chapterService';
import { getFallbackCoverUrl } from '../../utils/coverUtils';
import type { Book, BookSeries, Chapter, SeriesStatus } from '../../types';
import { formatSeriesStatus } from './SeriesList';
import styles from './Series.module.css';

export const SeriesDetails: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const [series, setSeries] = useState<BookSeries | null>(null);
  const [books, setBooks] = useState<Array<Book & { chapterCount: number }>>([]);
  const [chaptersByBook, setChaptersByBook] = useState<Record<string, Chapter[]>>({});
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

  return (
    <div className={styles.seriesPage}>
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
                <BookOpen size={16} color="#ef4444" />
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
                  <article
                    key={book.id}
                    className={styles.seriesCard}
                    onClick={() => navigate(`/series/book/${book.id}`)}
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
                  </article>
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
      </div>
    </div>
  );
};

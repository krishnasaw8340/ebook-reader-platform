import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Bookmark, 
  Coins, 
  Play, 
  BookOpen, 
  Layers, 
  Clock, 
  ArrowUpDown, 
  Search, 
  Share2, 
  Check,
  ChevronRight,
  Lock,
  Star,
  User as UserIcon,
  X
} from 'lucide-react';
import { useUser } from '../../contexts/UserContext';
import { useAuthStore } from '../../store/auth.store';
import { seriesService } from '../../services/seriesService';
import { libraryService, type BookReadingStatusType } from '../../services/libraryService';
import { BookCard } from '../../components/common/BookCard';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Seo } from '../../components/common/Seo';
import { buildBookJsonLd, buildBreadcrumbJsonLd } from '../../lib/seo';
import { RechargeModal } from '../../components/common/RechargeModal';
import { getSeriesCover, getFallbackCoverUrl } from '../../utils/coverUtils';
import styles from './BookDetails.module.css';

export const BookDetails: React.FC = () => {
  const { bookId } = useParams<{ bookId: string }>();
  const navigate = useNavigate();
  const { 
    bookSeries, 
    books, 
    chapters, 
    userLibrary, 
    toggleBookmark, 
    readingProgress, 
    wallet,
    isBookUnlocked,
    purchaseBook,
    isChapterUnlocked,
    unlockChapter,
    ensureEntitlements,
  } = useUser();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) return;
    void ensureEntitlements();
  }, [isAuthenticated, ensureEntitlements]);

  const [selectedBookId, setSelectedBookId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'chapters' | 'volumes' | 'preview'>('chapters');
  const [chapterSearch, setChapterSearch] = useState('');
  const [sortAsc, setSortAsc] = useState(true);
  const [synopsisExpanded, setSynopsisExpanded] = useState(false);
  const [rechargeOpen, setRechargeOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [purchasing, setPurchasing] = useState(false);
  const [confirmPurchase, setConfirmPurchase] = useState<
    | { type: 'chapter'; chapterId: string; title: string; chapterNo: number | string; cost: number }
    | { type: 'book'; bookId: string; title: string; cost: number }
    | null
  >(null);
  const [readingStatus, setReadingStatus] = useState<BookReadingStatusType | ''>('');

  const matchedBook = books.find(b => b.id === bookId || b.slug === bookId);
  const matchedBookSeriesId = matchedBook
    ? matchedBook.series_id || (matchedBook as any).seriesId || null
    : null;
  const series = matchedBook
    ? matchedBookSeriesId
      ? bookSeries.find(s => s.id === matchedBookSeriesId)
      : undefined
    : bookSeries.find(s => s.id === bookId || s.slug === bookId);
  const seriesBooks = series
    ? books.filter(b => b.series_id === series.id || (b as any).seriesId === series.id)
    : matchedBook
      ? [matchedBook]
      : [];

  useEffect(() => {
    if (matchedBook && selectedBookId !== matchedBook.id) {
      setSelectedBookId(matchedBook.id);
    } else if (seriesBooks.length > 0 && !selectedBookId) {
      setSelectedBookId(seriesBooks[0].id);
    }
  }, [matchedBook?.id, seriesBooks, selectedBookId]);

  useEffect(() => {
    if (matchedBook?.id) {
      void seriesService.recordView({
        targetType: 'BOOK',
        bookId: matchedBook.id,
        seriesId: matchedBookSeriesId || undefined,
      });
    }
  }, [matchedBook?.id, matchedBookSeriesId]);

  if (!series && !matchedBook) {
    return (
      <div className={styles.notFound}>
        <h3>Book Not Found</h3>
        <p>The book you are looking for does not exist.</p>
        <button className={styles.btnRead} onClick={() => navigate('/')}>Go Home</button>
      </div>
    );
  }

  const currentBook = matchedBook || books.find(b => b.id === selectedBookId) || seriesBooks[0];
  const bookPricing = currentBook ? (currentBook.pricing_model || (currentBook as any).pricingModel || 'FREE') : 'FREE';
  const bookCoinPrice = currentBook ? Number(currentBook.coin_price ?? (currentBook as any).coinPrice ?? 0) : 0;
  const isBookPaid = bookPricing === 'PER_BOOK' && bookCoinPrice > 0;
  const bookOwned = currentBook ? isBookUnlocked(currentBook.id) : true;

  const handlePurchaseBook = () => {
    if (!currentBook) return;
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setConfirmPurchase({
      type: 'book',
      bookId: currentBook.id,
      title: displayTitle,
      cost: bookCoinPrice,
    });
  };

  const handleChapterClick = (chapterId: string) => {
    if (!currentBook) return;
    if (isChapterUnlocked(chapterId)) {
      navigate(`/reader/${currentBook.id}/${chapterId}`);
      return;
    }
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (isBookPaid && !bookOwned) {
      handlePurchaseBook();
      return;
    }
    const ch = chapters.find((c) => c.id === chapterId);
    const chCost = Number(
      ch?.coinCost ?? ch?.coin_cost ?? currentBook.defaultChapterCoinCost ?? 0,
    );
    setConfirmPurchase({
      type: 'chapter',
      chapterId,
      title: ch?.title || `Chapter ${ch?.chapterNumber ?? ch?.chapter_no ?? ''}`,
      chapterNo: ch?.chapterNumber ?? ch?.chapter_no ?? '',
      cost: chCost,
    });
  };

  const executeConfirmedPurchase = async () => {
    if (!confirmPurchase || !currentBook || purchasing) return;
    setPurchasing(true);
    try {
      if (confirmPurchase.type === 'book') {
        const outcome = await purchaseBook(confirmPurchase.bookId);
        setConfirmPurchase(null);
        if (outcome === 'insufficient') {
          setRechargeOpen(true);
        }
      } else {
        const targetChapterId = confirmPurchase.chapterId;
        const outcome = await unlockChapter(targetChapterId);
        setConfirmPurchase(null);
        if (outcome === 'unlocked') {
          navigate(`/reader/${currentBook.id}/${targetChapterId}`);
        } else if (outcome === 'insufficient') {
          setRechargeOpen(true);
        }
      }
    } finally {
      setPurchasing(false);
    }
  };
  const displayTitle = currentBook?.title || series?.title || 'Untitled';
  const displayDescription = (currentBook?.description || series?.description || '').trim();
  const displayStatus = currentBook?.status || series?.status || '';
  const displayAuthor = currentBook?.author || null;
  const displayGenres = Array.isArray(currentBook?.genres) ? currentBook.genres.filter(Boolean) : [];
  const displayTags = Array.isArray(currentBook?.tags) ? currentBook.tags.filter(Boolean) : [];
  const displayRating = Number(currentBook?.averageRating ?? 0);
  const allBookChapters = currentBook 
    ? chapters.filter(c => (c.book_id === currentBook.id || (c as any).bookId === currentBook.id))
    : [];

  // Filter & Sort Chapters
  const filteredChapters = allBookChapters
    .filter(c => {
      if (!chapterSearch.trim()) return true;
      const term = chapterSearch.toLowerCase();
      const num = String(c.chapter_no ?? c.chapterNumber ?? '');
      return num.includes(term) || (c.title && c.title.toLowerCase().includes(term));
    })
    .sort((a, b) => {
      const numA = a.chapter_no ?? a.chapterNumber ?? 0;
      const numB = b.chapter_no ?? b.chapterNumber ?? 0;
      return sortAsc ? numA - numB : numB - numA;
    });

  const isBookmarked = seriesBooks.some(b => 
    userLibrary.some(lib => lib.book_id === b.id)
  );

  const userProgress = readingProgress.find(p => seriesBooks.some(b => b.id === p.book_id));
  const hasReadingProgress = !!userProgress;
  const progressChapter = userProgress
    ? allBookChapters.find((c) => c.id === userProgress.chapter_id)
    : undefined;
  const isLongSynopsis = displayDescription.length > 180;

  const handleReadNow = () => {
    if (!currentBook) return;
    if (userProgress && userProgress.chapter_id) {
      navigate(`/reader/${userProgress.book_id}/${userProgress.chapter_id}`);
    } else {
      const firstChapter = allBookChapters.sort((a, b) => (a.chapter_no ?? a.chapterNumber ?? 0) - (b.chapter_no ?? b.chapterNumber ?? 0))[0];
      if (firstChapter) {
        navigate(`/reader/${currentBook.id}/${firstChapter.id}`);
      }
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: displayTitle,
        text: `Read ${displayTitle} on eroticScan`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  // Related stories based on shared genres, shared tags, or same series
  const relatedBooks = currentBook
    ? books
        .filter((b) => {
          if (b.id === currentBook.id) return false;
          if (b.status && b.status !== 'PUBLISHED') return false;
          const sameSeries = Boolean(series && (b.series_id === series.id || (b as any).seriesId === series.id));
          const sharedGenre = displayGenres.length > 0 && (b.genres || []).some((g) => displayGenres.includes(g));
          const sharedTag = displayTags.length > 0 && (b.tags || []).some((t) => displayTags.includes(t));
          return sameSeries || sharedGenre || sharedTag;
        })
        .slice(0, 5)
    : [];

  const statusColor = displayStatus === 'ONGOING' || displayStatus === 'PUBLISHED' ? 'var(--color-status-success)' 
    : displayStatus === 'COMPLETED' ? 'var(--color-status-info)' 
    : 'var(--color-text-muted)';

  const coverSrc =
    currentBook?.coverUrl ||
    currentBook?.cover_image ||
    getSeriesCover(series, books) ||
    getFallbackCoverUrl(displayTitle, 'Book');

  const breadcrumbItems = series
    ? [
        { label: 'Home', path: '/' },
        { label: 'Series', path: '/series' },
        { label: series.title, path: `/series/${series.slug || series.id}` },
        { label: displayTitle },
      ]
    : [
        { label: 'Home', path: '/' },
        { label: 'Books', path: '/browse' },
        { label: displayTitle },
      ];

  const canonicalBookPath = currentBook
    ? `/book/${currentBook.slug || currentBook.id}`
    : series
      ? `/series/${series.slug || series.id}`
      : `/book/${bookId || ''}`;
  const seoBookDesc =
    currentBook?.description ||
    currentBook?.summary ||
    series?.description ||
    `Read ${displayTitle} on eroticScan — BL manga, gay romance and LGBTQ+ stories.`;

  return (
    <div className={styles.detailsPage}>
      <Seo
        title={`${displayTitle} – Read on eroticScan`}
        description={seoBookDesc}
        canonicalPath={canonicalBookPath}
        image={coverSrc}
        type="book"
        jsonLd={[
          buildBookJsonLd({
            name: displayTitle,
            description: seoBookDesc,
            path: canonicalBookPath,
            image: coverSrc,
            genres: displayGenres,
            authorName: currentBook?.author || null,
            illustratorName: currentBook?.artist || null,
            datePublished: currentBook?.publishedAt || currentBook?.releaseDate || null,
            inLanguage: currentBook?.language || null,
            seriesName: series?.title || null,
            seriesPath: series ? `/series/${series.slug || series.id}` : null,
          }),
          buildBreadcrumbJsonLd(
            series
              ? [
                  { name: 'Home', path: '/' },
                  { name: 'Series', path: '/series' },
                  { name: series.title, path: `/series/${series.slug || series.id}` },
                  { name: displayTitle, path: canonicalBookPath },
                ]
              : [
                  { name: 'Home', path: '/' },
                  { name: 'Browse', path: '/browse' },
                  { name: displayTitle, path: canonicalBookPath },
                ],
          ),
        ]}
      />
      {/* Cinematic Banner Backdrop */}
      <div className={styles.backdropContainer}>
        <div 
          className={styles.backdropImage} 
          style={{ backgroundImage: `url(${coverSrc})` }} 
        />
        <div className={styles.backdropOverlay} />
      </div>

      <div className="main-container" style={{ position: 'relative', zIndex: 2 }}>
        <Breadcrumbs items={breadcrumbItems} />

        <div className={styles.heroSection}>
          <div className={styles.heroTopRow}>
            {/* Cover Poster */}
            <div className={styles.coverWrapper}>
              <img 
                src={coverSrc} 
                alt={displayTitle}
                className={styles.coverImg}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = getFallbackCoverUrl(displayTitle, 'Book');
                }}
              />
            </div>

            {/* Identity & Metadata Block */}
            <div className={styles.headerInfo}>
              {(displayStatus || series) && (
                <div className={styles.badgesRow}>
                  {displayStatus && (
                    <span className={styles.statusBadge} style={{ color: statusColor, borderColor: statusColor }}>
                      <span className={styles.statusDot} style={{ backgroundColor: statusColor }} />
                      {displayStatus}
                    </span>
                  )}
                  {series && (
                    <button
                      type="button"
                      className={styles.seriesChipBtn}
                      onClick={() => navigate(`/series/${series.slug || series.id}`)}
                    >
                      {series.title}
                    </button>
                  )}
                </div>
              )}

              <h1 className={styles.title}>{displayTitle}</h1>

              {/* Compact Reading Metadata Row */}
              <div className={styles.metaRow}>
                {displayAuthor && (
                  <span className={styles.metaItem}>
                    <UserIcon size={13} aria-hidden="true" />
                    {displayAuthor}
                  </span>
                )}
                <span className={styles.metaItem}>
                  <Layers size={13} aria-hidden="true" />
                  {allBookChapters.length} {allBookChapters.length === 1 ? 'Chapter' : 'Chapters'}
                </span>
                {displayRating > 0 && (
                  <span className={styles.metaItem}>
                    <Star size={13} fill="#fbbf24" color="#fbbf24" aria-hidden="true" />
                    {displayRating.toFixed(1)}
                  </span>
                )}
              </div>

              {(displayGenres.length > 0 || displayTags.length > 0) && (
                <div className={styles.tagsRow}>
                  {displayGenres.map((genre) => (
                    <span key={`g-${genre}`} className={styles.genreTag}>{genre}</span>
                  ))}
                  {displayTags.slice(0, 5).map((tag) => (
                    <span key={`t-${tag}`} className={styles.tropeTag}>{tag}</span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Primary & Secondary Actions */}
          <div className={styles.heroActionsContainer}>
            <div className={styles.actionButtonsRow}>
              {isBookPaid && !bookOwned ? (
                <button className={styles.btnReadPrimary} onClick={() => void handlePurchaseBook()}>
                  <Coins size={16} />
                  Purchase Book ({bookCoinPrice} Coins)
                </button>
              ) : (
                <button className={styles.btnReadPrimary} onClick={handleReadNow} disabled={!currentBook || allBookChapters.length === 0}>
                  <Play size={16} fill="currentColor" />
                  {hasReadingProgress ? 'CONTINUE READING' : 'READ NOW'}
                </button>
              )}

              <div className={styles.secondaryActions}>
                <button 
                  className={`${styles.btnBookmark} ${isBookmarked ? styles.activeBookmark : ''}`}
                  onClick={() => {
                    const targetBookId = currentBook?.id || series?.id || '';
                    toggleBookmark(targetBookId);
                    if (isAuthenticated && currentBook?.id && !isBookmarked) {
                      void libraryService.addBookmark({ bookId: currentBook.id });
                    }
                  }}
                >
                  <Bookmark size={15} fill={isBookmarked ? "currentColor" : "none"} />
                  {isBookmarked ? 'Saved to Library' : 'Add to Library'}
                </button>

                <button
                  type="button"
                  className={styles.btnShareIcon}
                  onClick={handleShare}
                  title="Share"
                  aria-label={copiedLink ? 'Link copied' : 'Share book'}
                >
                  {copiedLink ? <Check size={16} style={{ color: '#22c55e' }} /> : <Share2 size={16} />}
                </button>
              </div>

              {isAuthenticated && currentBook && (
                <select
                  aria-label="Reading status"
                  value={readingStatus}
                  onChange={async (e) => {
                    const val = e.target.value as BookReadingStatusType;
                    if (!val) return;
                    setReadingStatus(val);
                    await libraryService.setBookStatus(currentBook.id, val);
                  }}
                  className={styles.statusSelect}
                >
                  <option value="">Reading Status...</option>
                  <option value="WANT_TO_READ">Want to Read</option>
                  <option value="CURRENTLY_READING">Currently Reading</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="ON_HOLD">On Hold</option>
                  <option value="DROPPED">Dropped</option>
                </select>
              )}
            </div>

            {hasReadingProgress && userProgress && (
              <div className={styles.resumeContext}>
                Resuming at{' '}
                <strong>
                  Ch. {progressChapter?.chapter_no ?? progressChapter?.chapterNumber ?? '?'}
                </strong>
                {userProgress.last_pdf_page ? ` · Page ${userProgress.last_pdf_page}` : ''}
                {typeof userProgress.progress_percent === 'number' && userProgress.progress_percent > 0
                  ? ` · ${Math.round(userProgress.progress_percent)}%`
                  : ''}
              </div>
            )}
          </div>
        </div>

        {/* About This Story (Synopsis) — only shown when real synopsis exists */}
        {displayDescription && (
          <section className={styles.synopsisSection} aria-label="About this story">
            <h2 className={styles.synopsisHeading}>About This Story</h2>
            <p className={`${styles.synopsisText} ${!synopsisExpanded && isLongSynopsis ? styles.synopsisClamped : ''}`}>
              {displayDescription}
            </p>
            {isLongSynopsis && (
              <button
                type="button"
                className={styles.readMoreBtn}
                onClick={() => setSynopsisExpanded((prev) => !prev)}
              >
                {synopsisExpanded ? 'Show Less' : 'Read More'}
              </button>
            )}
          </section>
        )}

        {/* Volume / Season Picker if multiple books exist */}
        {seriesBooks.length > 1 && (
          <div className={styles.volumeSelectorBlock}>
            <h3>Select Season / Volume</h3>
            <div className={styles.volumeTabs}>
              {seriesBooks.map(b => (
                <button
                  key={b.id}
                  onClick={() => {
                    setSelectedBookId(b.id);
                    setActiveTab('chapters');
                  }}
                  className={`${styles.volumeTabBtn} ${selectedBookId === b.id ? styles.activeVolumeTab : ''}`}
                >
                  <Layers size={13} />
                  {b.title}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Chapters Section */}
        <section className={styles.chaptersSection}>
          <div className={styles.chaptersHeaderRow}>
            <div className={styles.chaptersTitleGroup}>
              <div>
                <h2>CHAPTERS</h2>
                <p className={styles.chaptersSubtext}>Explore the story chapter by chapter.</p>
              </div>
              <span className={styles.chapterCounterBadge}>Chapters · {allBookChapters.length}</span>
            </div>

            {/* Chapter Controls: shown when > 4 chapters */}
            {allBookChapters.length > 4 && (
              <div className={styles.chapterControls}>
                <div className={styles.chapterSearchBox}>
                  <Search size={14} className={styles.chapterSearchIcon} />
                  <input 
                    type="text"
                    placeholder="Chapter #"
                    value={chapterSearch}
                    onChange={(e) => setChapterSearch(e.target.value)}
                    className={styles.chapterSearchInput}
                  />
                  {chapterSearch && (
                    <button className={styles.searchClearBtn} onClick={() => setChapterSearch('')} aria-label="Clear chapter filter">×</button>
                  )}
                </div>

                <button 
                  className={styles.sortToggleBtn}
                  onClick={() => setSortAsc(!sortAsc)}
                  title={sortAsc ? 'Sorting Ascending (1 → N)' : 'Sorting Descending (N → 1)'}
                >
                  <ArrowUpDown size={14} />
                  <span>{sortAsc ? '1→N' : 'N→1'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Chapter List */}
          <div className={styles.chapterListContainer}>
            {filteredChapters.length > 0 ? (
              filteredChapters.map((chapter) => {
                const isUnlocked = isChapterUnlocked(chapter.id);
                const isCurrentRead = userProgress?.chapter_id === chapter.id;
                const rawDate = chapter.created_at || (chapter as any).createdAt;
                const formattedDate = rawDate
                  ? new Date(rawDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
                  : null;

                return (
                  <button
                    type="button"
                    key={chapter.id} 
                    className={`${styles.chapterRowItem} ${isCurrentRead ? styles.activeReadRow : ''}`}
                    onClick={() => void handleChapterClick(chapter.id)}
                  >
                    <div className={styles.chapterRowLeft}>
                      <span className={styles.chapterNumTag}>
                        Ch. {chapter.chapter_no ?? chapter.chapterNumber}
                      </span>
                      <span className={styles.chapterTitleText}>
                        {chapter.title}
                      </span>
                    </div>

                    <div className={styles.chapterRowRight}>
                      {formattedDate && (
                        <span className={styles.chapterReleaseTime}>
                          <Clock size={11} aria-hidden="true" />
                          {formattedDate}
                        </span>
                      )}

                      {chapter.coin_cost > 0 || (isBookPaid && !bookOwned) ? (
                        isUnlocked ? (
                          <span className={`${styles.lockBadge} ${styles.unlocked}`}>
                            <BookOpen size={11} aria-hidden="true" /> Unlocked
                          </span>
                        ) : (
                          <span className={`${styles.lockBadge} ${styles.locked}`}>
                            <Lock size={11} aria-hidden="true" /> {isBookPaid && !bookOwned ? `${bookCoinPrice} Coins` : `${chapter.coin_cost} Coins`}
                          </span>
                        )
                      ) : (
                        <span className={`${styles.lockBadge} ${styles.free}`}>Free</span>
                      )}
                      <ChevronRight size={15} className={styles.chapterChevron} aria-hidden="true" />
                    </div>
                  </button>
                );
              })
            ) : allBookChapters.length === 0 ? (
              <div className={styles.noChaptersBox}>
                <p>No chapters published yet.</p>
              </div>
            ) : (
              <div className={styles.noChaptersBox}>
                <p>No chapters match your search filter.</p>
                <button className={styles.btnClearFilter} onClick={() => setChapterSearch('')}>
                  Clear Filter
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Related Stories Shelf */}
        {relatedBooks.length > 0 && (
          <section className={styles.relatedSection}>
            <div className={styles.relatedHeader}>
              <h2>More Stories to Fall For</h2>
              <button className={styles.viewAllBtn} onClick={() => navigate('/browse')}>
                See All
              </button>
            </div>
            <div className={styles.relatedGrid}>
              {relatedBooks.map((b) => (
                <BookCard
                  key={b.id}
                  series={{
                    id: b.id,
                    title: b.title,
                    slug: b.slug,
                    description: b.description ?? null,
                    status: b.status === 'PUBLISHED' ? 'PUBLISHED' : 'ONGOING',
                    cover_image: b.coverUrl || b.cover_image || '',
                    created_at: b.created_at || '',
                  }}
                  onClick={() =>
                    navigate(
                      b.series_id || (b as any).seriesId
                        ? `/series/book/${b.slug || b.id}`
                        : `/book/${b.slug || b.id}`,
                    )
                  }
                />
              ))}
            </div>
          </section>
        )}
      </div>

      <RechargeModal isOpen={rechargeOpen} onClose={() => setRechargeOpen(false)} />

      {/* Explicit Coin Deduction Confirmation Modal */}
      {confirmPurchase && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            backgroundColor: 'rgba(0, 0, 0, 0.72)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={() => !purchasing && setConfirmPurchase(null)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '420px',
              background: '#111827',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: '16px',
              padding: '1.5rem',
              color: '#f8fafc',
              boxShadow: '0 24px 48px rgba(0, 0, 0, 0.5)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Lock size={18} color="#fbbf24" />
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>
                  {confirmPurchase.type === 'book' ? 'Confirm Book Purchase' : 'Confirm Chapter Unlock'}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close confirmation"
                disabled={purchasing}
                onClick={() => setConfirmPurchase(null)}
                style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <p style={{ color: '#cbd5e1', fontSize: '0.92rem', lineHeight: 1.55, margin: '0 0 1rem' }}>
              {confirmPurchase.type === 'book' ? (
                <>
                  Purchase <strong>{confirmPurchase.title}</strong> to unlock all published chapters in this book?
                </>
              ) : (
                <>
                  Unlock <strong>Ch. {confirmPurchase.chapterNo}: {confirmPurchase.title}</strong>?
                </>
              )}
            </p>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.85rem 1rem',
                borderRadius: '10px',
                background: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                marginBottom: '1.25rem',
                fontSize: '0.9rem',
              }}
            >
              <div>
                <div style={{ color: '#94a3b8', fontSize: '0.78rem' }}>Cost</div>
                <strong style={{ color: '#fbbf24', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Coins size={14} /> {confirmPurchase.cost} Coins
                </strong>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ color: '#94a3b8', fontSize: '0.78rem' }}>Your Balance</div>
                <strong>{wallet?.balance ?? 0} Coins</strong>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                disabled={purchasing}
                onClick={() => setConfirmPurchase(null)}
                style={{
                  padding: '0.6rem 1rem',
                  borderRadius: '10px',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  background: 'transparent',
                  color: '#cbd5e1',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                Cancel
              </button>

              {(wallet?.balance ?? 0) < confirmPurchase.cost ? (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmPurchase(null);
                    setRechargeOpen(true);
                  }}
                  style={{
                    padding: '0.6rem 1.15rem',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#ef4444',
                    color: '#fff',
                    cursor: 'pointer',
                    fontWeight: 700,
                  }}
                >
                  Recharge Coins
                </button>
              ) : (
                <button
                  type="button"
                  disabled={purchasing}
                  onClick={() => void executeConfirmedPurchase()}
                  style={{
                    padding: '0.6rem 1.15rem',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#ef4444',
                    color: '#fff',
                    cursor: 'pointer',
                    fontWeight: 700,
                  }}
                >
                  {purchasing ? 'Processing...' : `Confirm & Unlock (${confirmPurchase.cost} Coins)`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

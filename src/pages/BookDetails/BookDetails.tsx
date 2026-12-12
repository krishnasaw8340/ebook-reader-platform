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
  Lock,
  X
} from 'lucide-react';
import { useUser } from '../../contexts/UserContext';
import { useAuthStore } from '../../store/auth.store';
import { seriesService } from '../../services/seriesService';
import { libraryService, type BookReadingStatusType } from '../../services/libraryService';
import { BookCard } from '../../components/common/BookCard';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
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
  } = useUser();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const [selectedBookId, setSelectedBookId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'chapters' | 'volumes' | 'preview'>('chapters');
  const [chapterSearch, setChapterSearch] = useState('');
  const [sortAsc, setSortAsc] = useState(true);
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
  const displayDescription = currentBook?.description || series?.description || 'NA';
  const displayStatus = currentBook?.status || series?.status || 'PUBLISHED';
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

  const relatedSeries = series
    ? bookSeries
        .filter(s => s.id !== series.id && s.status === series.status)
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

  return (
    <div className={styles.detailsPage}>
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

          {/* Metadata Block */}
          <div className={styles.headerInfo}>
            <div className={styles.badgesRow}>
              <span className={styles.statusBadge} style={{ color: statusColor, borderColor: statusColor }}>
                <span className={styles.statusDot} style={{ backgroundColor: statusColor }} />
                {displayStatus}
              </span>
              <span className={styles.formatBadge}>NA</span>
            </div>

            <h1 className={styles.title}>{displayTitle}</h1>

            {/* Quick Stats Strip */}
            <div className={styles.statsStrip}>
              <div className={styles.statItem}>
                <Layers size={14} className={styles.statIcon} />
                <span className={styles.statBold}>{allBookChapters.length}</span>
                <span className={styles.statMuted}>Chapters</span>
              </div>
            </div>

            {/* Synopsis */}
            <div className={styles.synopsisBlock}>
              <h3>Synopsis</h3>
              <p>{displayDescription}</p>
            </div>

            {/* Primary Action Buttons */}
            <div className={styles.actionButtonsRow}>
              {isBookPaid && !bookOwned ? (
                <button className={styles.btnReadPrimary} onClick={() => void handlePurchaseBook()}>
                  <Coins size={16} />
                  Purchase Book ({bookCoinPrice} Coins)
                </button>
              ) : (
                <button className={styles.btnReadPrimary} onClick={handleReadNow} disabled={!currentBook || allBookChapters.length === 0}>
                  <Play size={16} fill="currentColor" />
                  {hasReadingProgress ? 'Continue Reading' : 'Read Now'}
                </button>
              )}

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
                <Bookmark size={16} fill={isBookmarked ? "currentColor" : "none"} />
                {isBookmarked ? 'In Library' : 'Add to Library'}
              </button>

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
                  style={{
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--color-border)',
                    background: 'var(--color-surface)',
                    color: 'var(--color-text-primary)',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <option value="">Set Status...</option>
                  <option value="WANT_TO_READ">Want to Read</option>
                  <option value="CURRENTLY_READING">Currently Reading</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="ON_HOLD">On Hold</option>
                  <option value="DROPPED">Dropped</option>
                </select>
              )}

              <button className={styles.btnShare} onClick={handleShare} title="Share series">
                {copiedLink ? <Check size={16} style={{ color: '#10b981' }} /> : <Share2 size={16} />}
                {copiedLink ? 'Copied Link' : 'Share'}
              </button>
            </div>
          </div>
        </div>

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

        {/* Chapter List Section (MythToons UX) */}
        <section className={styles.chaptersSection}>
          <div className={styles.chaptersHeaderRow}>
            <div className={styles.chaptersTitleGroup}>
              <h2>Chapter Releases</h2>
              <span className={styles.chapterCounterBadge}>{allBookChapters.length} Total</span>
            </div>

            {/* Chapter Controls: Search & Sort */}
            <div className={styles.chapterControls}>
              <div className={styles.chapterSearchBox}>
                <Search size={14} className={styles.chapterSearchIcon} />
                <input 
                  type="text"
                  placeholder="Filter chapter number..."
                  value={chapterSearch}
                  onChange={(e) => setChapterSearch(e.target.value)}
                  className={styles.chapterSearchInput}
                />
                {chapterSearch && (
                  <button className={styles.searchClearBtn} onClick={() => setChapterSearch('')}>×</button>
                )}
              </div>

              <button 
                className={styles.sortToggleBtn}
                onClick={() => setSortAsc(!sortAsc)}
                title={sortAsc ? 'Sorting Ascending (1 → N)' : 'Sorting Descending (N → 1)'}
              >
                <ArrowUpDown size={14} />
                <span>{sortAsc ? 'Asc (1→N)' : 'Desc (N→1)'}</span>
              </button>
            </div>
          </div>

          {/* Chapter List */}
          <div className={styles.chapterListContainer}>
            {filteredChapters.length > 0 ? (
              filteredChapters.map((chapter) => {
                const isUnlocked = isChapterUnlocked(chapter.id);
                const isCurrentRead = userProgress?.chapter_id === chapter.id;

                return (
                  <div 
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
                      <span className={styles.chapterReleaseTime}>
                        <Clock size={11} />
                        {chapter.created_at || (chapter as any).createdAt
                          ? new Date(chapter.created_at || (chapter as any).createdAt || '').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
                          : 'NA'}
                      </span>

                      {chapter.coin_cost > 0 || (isBookPaid && !bookOwned) ? (
                        isUnlocked ? (
                          <span className={`${styles.lockBadge} ${styles.unlocked}`}>
                            <BookOpen size={11} /> Unlocked
                          </span>
                        ) : (
                          <span className={`${styles.lockBadge} ${styles.locked}`}>
                            <Coins size={11} /> {isBookPaid && !bookOwned ? `${bookCoinPrice} Coins (Book)` : `${chapter.coin_cost} Coins`}
                          </span>
                        )
                      ) : (
                        <span className={`${styles.lockBadge} ${styles.free}`}>Free</span>
                      )}
                    </div>
                  </div>
                );
              })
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

        {/* Related / Recommended Series Shelf */}
        {relatedSeries.length > 0 && (
          <section className={styles.relatedSection}>
            <div className={styles.relatedHeader}>
              <h2>You May Also Like</h2>
              <button className={styles.viewAllBtn} onClick={() => navigate('/browse')}>
                Browse More
              </button>
            </div>
            <div className={styles.relatedGrid}>
              {relatedSeries.map(s => (
                <BookCard key={s.id} series={s} />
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

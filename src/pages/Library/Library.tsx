import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Bookmark, BookOpen, Compass, Search } from 'lucide-react';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Seo } from '../../components/common/Seo';
import { useAuthStore } from '../../store/auth.store';
import {
  libraryService,
  type BookReadingStatusType,
  type FollowedSeriesItem,
  type LibraryEntry,
} from '../../services/libraryService';
import { getFallbackCoverUrl } from '../../utils/coverUtils';
import styles from './Library.module.css';

type LibraryTab =
  | 'all'
  | 'favourites'
  | 'currently_reading'
  | 'want_to_read'
  | 'completed'
  | 'on_hold'
  | 'dropped'
  | 'following';

const TABS: Array<{ id: LibraryTab; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'favourites', label: 'Favourites' },
  { id: 'currently_reading', label: 'Currently Reading' },
  { id: 'want_to_read', label: 'Want to Read' },
  { id: 'completed', label: 'Completed' },
  { id: 'on_hold', label: 'On Hold' },
  { id: 'dropped', label: 'Dropped' },
  { id: 'following', label: 'Followed Series' },
];

export const Library: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();

  const [activeTab, setActiveTab] = useState<LibraryTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sort, setSort] = useState<'recently_added' | 'recently_read'>('recently_added');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<LibraryEntry[]>([]);
  const [following, setFollowing] = useState<FollowedSeriesItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  const loadLibrary = async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      if (activeTab === 'following') {
        const list = await libraryService.getFollowing();
        setFollowing(list);
      } else {
        const res = await libraryService.getLibrary({
          tab: activeTab,
          search: searchQuery.trim() || undefined,
          sort,
          page,
          limit: 20,
        });
        setItems(res.data || []);
        setTotalPages(Math.max(res.meta?.totalPages || 1, 1));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadLibrary();
  }, [isAuthenticated, activeTab, searchQuery, sort, page]);

  if (!isAuthenticated) {
    return (
      <div className={styles.library}>
        <div className="main-container">
          <Breadcrumbs items={[{ label: 'Home', path: '/' }, { label: 'My Library' }]} />
          <div className={styles.emptyCard}>
            <div className={styles.emptyIconCircle}>
              <Bookmark size={32} />
            </div>
            <h2>Sign In to Access Your Personal Library</h2>
            <p>Save favourites, organize reading statuses, follow series, and resume across devices.</p>
            <button className={styles.btnBrowse} onClick={() => navigate('/login')}>
              Sign In
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.library}>
      <Seo
        title="My Library – eroticScan"
        description="Your personal eroticScan bookmarks, reading list, and followed series."
        noindex
      />
      <div className="main-container">
        <Breadcrumbs items={[{ label: 'Home', path: '/' }, { label: 'My Library' }]} />

        <div className={styles.headerSection}>
          <div className={styles.titleInfo}>
            <div className={styles.headerBadge}>
              <Bookmark size={12} /> Personal Collection
            </div>
            <h1>My Library</h1>
            <p className={styles.subtitle}>
              Organize your favourites, track reading status, and manage followed series.
            </p>
          </div>
        </div>

        <div className={styles.toolbar}>
          <div className={styles.tabs}>
            {TABS.map((t) => (
              <button
                key={t.id}
                className={`${styles.tabBtn} ${activeTab === t.id ? styles.activeTab : ''}`}
                onClick={() => {
                  setActiveTab(t.id);
                  setPage(1);
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <div className={styles.searchBox}>
              <Search size={15} className={styles.searchIcon} />
              <input
                type="text"
                placeholder="Search in library..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            {activeTab !== 'following' && (
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as 'recently_added' | 'recently_read')}
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-border)',
                  background: 'var(--color-surface)',
                  color: 'var(--color-text-primary)',
                  fontSize: '13px',
                }}
              >
                <option value="recently_added">Recently Added</option>
                <option value="recently_read">Recently Read</option>
              </select>
            )}
          </div>
        </div>

        {loading ? (
          <div className={styles.grid}>
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton-pulse" style={{ aspectRatio: '2 / 3', borderRadius: 12 }} />
            ))}
          </div>
        ) : activeTab === 'following' ? (
          following.length === 0 ? (
            <div className={styles.emptyCard}>
              <div className={styles.emptyIconCircle}>
                <Bell size={32} />
              </div>
              <h2>No Followed Series Yet</h2>
              <p>Follow a series to receive in-app notifications when new chapters release.</p>
              <button className={styles.btnBrowse} onClick={() => navigate('/series')}>
                <Compass size={16} /> Browse Series
              </button>
            </div>
          ) : (
            <div className={styles.grid}>
              {following.map((s) => (
                <article
                  key={s.id}
                  onClick={() => navigate(`/series/${s.slug || s.seriesId}`)}
                  style={{
                    background: 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ aspectRatio: '2 / 3', overflow: 'hidden' }}>
                    <img
                      src={s.coverUrl || getFallbackCoverUrl(s.name)}
                      alt={s.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>
                  <div style={{ padding: '10px' }}>
                    <div style={{ fontWeight: 600, fontSize: '13px', marginBottom: 6 }}>{s.name}</div>
                    <button
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        await libraryService.unfollowSeries(s.seriesId);
                        void loadLibrary();
                      }}
                      style={{
                        width: '100%',
                        padding: '6px 8px',
                        borderRadius: '6px',
                        border: '1px solid var(--color-border)',
                        background: 'transparent',
                        color: 'var(--color-text-secondary)',
                        fontSize: '11.5px',
                        cursor: 'pointer',
                      }}
                    >
                      Unfollow
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )
        ) : items.length === 0 ? (
          <div className={styles.emptyCard}>
            <div className={styles.emptyIconCircle}>
              <BookOpen size={32} />
            </div>
            <h2>Your Library Shelf Is Empty</h2>
            <p>Discover stories and save them to your favourites or set a reading status.</p>
            <button className={styles.btnBrowse} onClick={() => navigate('/browse')}>
              <Compass size={16} /> Discover Stories
            </button>
          </div>
        ) : (
          <>
            <div className={styles.grid}>
              {items.map((item) => (
                <article
                  key={item.bookId}
                  onClick={() =>
                    navigate(
                      item.seriesId
                        ? `/series/book/${item.slug || item.bookId}`
                        : `/book/${item.slug || item.bookId}`,
                    )
                  }
                  style={{
                    background: 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div style={{ aspectRatio: '2 / 3', overflow: 'hidden', position: 'relative' }}>
                    <img
                      src={item.coverUrl || getFallbackCoverUrl(item.title)}
                      alt={item.title}
                      loading="lazy"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>
                  <div style={{ padding: '10px', display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--color-text-primary)' }}>
                      {item.title}
                    </div>
                    <select
                      value={item.readingStatus || ''}
                      onClick={(e) => e.stopPropagation()}
                      onChange={async (e) => {
                        const val = e.target.value as BookReadingStatusType;
                        if (!val) return;
                        await libraryService.setBookStatus(item.bookId, val);
                        void loadLibrary();
                      }}
                      style={{
                        padding: '4px 6px',
                        borderRadius: '6px',
                        border: '1px solid var(--color-border)',
                        background: 'var(--color-bg-primary)',
                        color: 'var(--color-text-secondary)',
                        fontSize: '11px',
                      }}
                    >
                      <option value="">Set status...</option>
                      <option value="WANT_TO_READ">Want to Read</option>
                      <option value="CURRENTLY_READING">Currently Reading</option>
                      <option value="COMPLETED">Completed</option>
                      <option value="ON_HOLD">On Hold</option>
                      <option value="DROPPED">Dropped</option>
                    </select>
                  </div>
                </article>
              ))}
            </div>

            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginTop: '24px' }}>
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className={styles.tabBtn}
                >
                  Previous
                </button>
                <span style={{ alignSelf: 'center', fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                  Page {page} of {totalPages}
                </span>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className={styles.tabBtn}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

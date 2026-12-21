import React, { useEffect, useState } from 'react';
import { Search, Compass, SlidersHorizontal, LayoutGrid, List, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { catalogService, type DiscoveryCategoryItem } from '../../services/catalogService';
import { bookService } from '../../services/bookService';
import { homeService } from '../../services/homeService';
import type { Book } from '../../types';
import { BookCard } from '../../components/common/BookCard';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Seo } from '../../components/common/Seo';
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from '../../lib/seo';
import styles from './Browse.module.css';

const SORT_OPTIONS = [
  { label: 'Latest Released', value: 'latest', sortBy: 'createdAt', sortOrder: 'DESC' as const },
  { label: 'Most Popular', value: 'popular', sortBy: 'totalViews', sortOrder: 'DESC' as const },
  { label: 'Highest Rated', value: 'rating', sortBy: 'averageRating', sortOrder: 'DESC' as const },
  { label: 'A – Z', value: 'alpha', sortBy: 'title', sortOrder: 'ASC' as const },
] as const;

const parseParamList = (raw: string | null): string[] =>
  raw
    ? raw
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    : [];

export const Browse: React.FC = () => {
  const { slug: genreRouteSlug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || searchParams.get('search') || '');
  const [selectedGenres, setSelectedGenres] = useState<string[]>(() =>
    genreRouteSlug
      ? [genreRouteSlug]
      : parseParamList(searchParams.get('genres') || searchParams.get('genre')),
  );
  const [selectedTropes, setSelectedTropes] = useState<string[]>(() =>
    parseParamList(searchParams.get('tropes') || searchParams.get('tag')),
  );
  const [selectedMoods, setSelectedMoods] = useState<string[]>(() =>
    parseParamList(searchParams.get('moods')),
  );
  const [sortKey, setSortKey] = useState<string>(searchParams.get('sort') || 'latest');
  const [page, setPage] = useState<number>(() => Math.max(1, Number(searchParams.get('page') || 1)));
  const [viewMode, setViewMode] = useState<'grid' | 'detailed'>('grid');

  const [genresList, setGenresList] = useState<DiscoveryCategoryItem[]>([]);
  const [tropesList, setTropesList] = useState<DiscoveryCategoryItem[]>([]);
  const [moodsList, setMoodsList] = useState<DiscoveryCategoryItem[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 24, totalPages: 1, hasNextPage: false, hasPrevPage: false });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    catalogService
      .getDiscoveryCategories()
      .then((res) => {
        if (!active) return;
        setGenresList(res.genres);
        setTropesList(res.tropes);
        setMoodsList(res.moods);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Sync route slug when navigating between /genres/:slug links
  useEffect(() => {
    if (genreRouteSlug) {
      setSelectedGenres([genreRouteSlug]);
      setPage(1);
    }
  }, [genreRouteSlug]);

  // Sync state -> URL searchParams so reload restores every filter
  useEffect(() => {
    if (genreRouteSlug) return;
    const next = new URLSearchParams();
    if (query.trim()) next.set('q', query.trim());
    if (selectedGenres.length > 0) next.set('genres', selectedGenres.join(','));
    if (selectedTropes.length > 0) next.set('tropes', selectedTropes.join(','));
    if (selectedMoods.length > 0) next.set('moods', selectedMoods.join(','));
    if (sortKey !== 'latest') next.set('sort', sortKey);
    if (page > 1) next.set('page', String(page));
    setSearchParams(next, { replace: true });
  }, [genreRouteSlug, query, selectedGenres, selectedTropes, selectedMoods, sortKey, page, setSearchParams]);

  // Fetch filtered books directly from PostgreSQL via backend
  useEffect(() => {
    let active = true;
    setLoading(true);
    const sortCfg = SORT_OPTIONS.find((s) => s.value === sortKey) || SORT_OPTIONS[0];

    bookService
      .getPaginated({
        search: query.trim() || undefined,
        genreSlugs: selectedGenres.length > 0 ? selectedGenres.join(',') : undefined,
        tropeSlugs: selectedTropes.length > 0 ? selectedTropes.join(',') : undefined,
        moodSlugs: selectedMoods.length > 0 ? selectedMoods.join(',') : undefined,
        sortBy: sortCfg.sortBy,
        sortOrder: sortCfg.sortOrder,
        page,
        limit: 24,
      })
      .then((res) => {
        if (!active) return;
        setBooks(res.data);
        setMeta(res.meta);
      })
      .catch(() => {
        if (active) setBooks([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [query, selectedGenres, selectedTropes, selectedMoods, sortKey, page]);

  const toggleSelection = (
    slug: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    eventType: string,
    cat: DiscoveryCategoryItem,
  ) => {
    void homeService.recordDiscoveryEvent({
      eventType,
      targetType: cat.type,
      targetId: cat.id,
      queryText: cat.name,
    });
    setPage(1);
    setter((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug],
    );
  };

  const handleResetFilters = () => {
    setQuery('');
    setSelectedGenres([]);
    setSelectedTropes([]);
    setSelectedMoods([]);
    setSortKey('latest');
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(query.trim()) ||
    selectedGenres.length > 0 ||
    selectedTropes.length > 0 ||
    selectedMoods.length > 0;

  const matchedGenre = genreRouteSlug
    ? genresList.find((g) => g.slug === genreRouteSlug)
    : null;
  const genreDisplayName =
    matchedGenre?.name ||
    (genreRouteSlug
      ? genreRouteSlug
          .replace(/-/g, ' ')
          .replace(/\b\w/g, (ch) => ch.toUpperCase())
      : null);
  const seoTitle = genreDisplayName
    ? /\bbl\b/i.test(genreDisplayName)
      ? `${genreDisplayName} Manga & Stories – eroticScan`
      : `${genreDisplayName} BL Manga & Stories – eroticScan`
    : 'Browse BL Manga, Gay Romance & LGBTQ+ Stories – eroticScan';
  const seoDescription = genreDisplayName
    ? matchedGenre?.description ||
      `Explore ${genreDisplayName} BL manga, gay romance, and LGBTQ+ webtoons on eroticScan.`
    : 'Browse and filter published BL manga, gay romance, and LGBTQ+ webtoons on eroticScan by genre, trope, reading mood, and latest updates.';
  const canonicalPath = genreRouteSlug
    ? `/genres/${encodeURIComponent(genreRouteSlug)}`
    : '/browse';

  return (
    <div className={styles.browse}>
      <Seo
        title={seoTitle}
        description={seoDescription}
        canonicalPath={canonicalPath}
        jsonLd={[
          buildCollectionPageJsonLd({
            name: genreDisplayName || 'Browse Catalog',
            description: seoDescription,
            path: canonicalPath,
            items: books.map((b) => ({
              name: b.title,
              path: `/book/${b.slug || b.id}`,
            })),
          }),
          buildBreadcrumbJsonLd(
            genreDisplayName
              ? [
                  { name: 'Home', path: '/' },
                  { name: 'Browse', path: '/browse' },
                  { name: genreDisplayName, path: canonicalPath },
                ]
              : [
                  { name: 'Home', path: '/' },
                  { name: 'Browse', path: '/browse' },
                ],
          ),
        ]}
      />
      <div className="main-container">
        <Breadcrumbs
          items={
            genreDisplayName
              ? [
                  { label: 'Home', path: '/' },
                  { label: 'Browse Catalog', path: '/browse' },
                  { label: genreDisplayName },
                ]
              : [{ label: 'Home', path: '/' }, { label: 'Browse Catalog' }]
          }
        />

        <div className={styles.pageHeader}>
          <div className={styles.headerText}>
            <h1>{genreDisplayName ? `${genreDisplayName} Stories` : 'Explore Stories'}</h1>
            <p className={styles.subtitle}>
              Browse published BL manga, manhwa, and adult stories by genre, trope, and mood.
            </p>
          </div>
          <span className={styles.totalPill}>
            {meta.total} {meta.total === 1 ? 'Story' : 'Stories'}
          </span>
        </div>

        {/* Unified Search, Sort & View Toolbar */}
        <div className={styles.toolbar}>
          <div className={styles.searchBar}>
            <Search size={16} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search titles or descriptions..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              className={styles.searchInput}
            />
            {query && (
              <button
                type="button"
                className={styles.searchClear}
                onClick={() => { setQuery(''); setPage(1); }}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          <div className={styles.rightControls}>
            <div className={styles.sortWrapper}>
              <SlidersHorizontal size={14} className={styles.sortIcon} />
              <select
                value={sortKey}
                onChange={(e) => {
                  setSortKey(e.target.value);
                  setPage(1);
                }}
                className={styles.sortSelect}
                aria-label="Sort books"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.viewToggle} role="group" aria-label="View layout">
              <button
                type="button"
                className={`${styles.viewBtn} ${viewMode === 'grid' ? styles.viewBtnActive : ''}`}
                onClick={() => setViewMode('grid')}
                title="Grid View"
                aria-pressed={viewMode === 'grid'}
              >
                <LayoutGrid size={15} />
              </button>
              <button
                type="button"
                className={`${styles.viewBtn} ${viewMode === 'detailed' ? styles.viewBtnActive : ''}`}
                onClick={() => setViewMode('detailed')}
                title="List View"
                aria-pressed={viewMode === 'detailed'}
              >
                <List size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* Database-driven Filter Groups */}
        {(genresList.length > 0 || tropesList.length > 0 || moodsList.length > 0) && (
          <div className={styles.filterPanel}>
            {genresList.length > 0 && (
              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Genres</span>
                <div className={`${styles.genresRow} no-scrollbar`} aria-label="Filter by genre">
                  {genresList.map((genre) => {
                    const active = selectedGenres.includes(genre.slug);
                    return (
                      <button
                        key={genre.id}
                        type="button"
                        className={`${styles.genreTab} ${active ? styles.genreActive : ''}`}
                        onClick={() => toggleSelection(genre.slug, setSelectedGenres, 'GENRE_SELECT', genre)}
                      >
                        {genre.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {tropesList.length > 0 && (
              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Tropes</span>
                <div className={`${styles.genresRow} no-scrollbar`} aria-label="Filter by story trope">
                  {tropesList.map((trope) => {
                    const active = selectedTropes.includes(trope.slug);
                    return (
                      <button
                        key={trope.id}
                        type="button"
                        className={`${styles.genreTab} ${active ? styles.genreActive : ''}`}
                        onClick={() => toggleSelection(trope.slug, setSelectedTropes, 'TROPE_SELECT', trope)}
                      >
                        {trope.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {moodsList.length > 0 && (
              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Moods</span>
                <div className={`${styles.genresRow} no-scrollbar`} aria-label="Filter by reading mood">
                  {moodsList.map((mood) => {
                    const active = selectedMoods.includes(mood.slug);
                    return (
                      <button
                        key={mood.id}
                        type="button"
                        className={`${styles.genreTab} ${active ? styles.genreActive : ''}`}
                        onClick={() => toggleSelection(mood.slug, setSelectedMoods, 'MOOD_SELECT', mood)}
                      >
                        {mood.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        <div className={styles.resultsBar}>
          <span>
            Showing <strong>{books.length}</strong> of <strong>{meta.total}</strong> published {meta.total === 1 ? 'story' : 'stories'}
          </span>
          {hasActiveFilters && (
            <button type="button" className={styles.clearFiltersBtn} onClick={handleResetFilters}>
              Clear Filters
            </button>
          )}
        </div>

        {loading ? (
          <div className={styles.gridContainer}>
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className={`skeleton-pulse ${styles.skeletonCard}`} />
            ))}
          </div>
        ) : books.length > 0 ? (
          <>
            {viewMode === 'grid' ? (
              <div className={styles.gridContainer}>
                {books.map((book) => (
                  <BookCard
                    key={book.id}
                    to={`/book/${book.slug || book.id}`}
                    series={{
                      id: book.id,
                      title: book.title,
                      slug: book.slug,
                      description: book.description ?? null,
                      status: book.status === 'PUBLISHED' ? 'PUBLISHED' : 'ONGOING',
                      cover_image: book.coverUrl || book.cover_image || '',
                      coverThumbnailUrl: book.thumbnailImage || book.thumbnail_image || null,
                      created_at: book.created_at || '',
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className={styles.listContainer}>
                {books.map((book) => {
                  const thumb =
                    book.thumbnailImage ||
                    book.thumbnail_image ||
                    book.coverUrl ||
                    book.cover_image ||
                    '';
                  const href = `/book/${book.slug || book.id}`;
                  return (
                    <Link
                      key={book.id}
                      to={href}
                      className={styles.listCard}
                    >
                      <div className={styles.listThumbWrap}>
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={book.title}
                            className={styles.listThumb}
                            loading="lazy"
                          />
                        ) : (
                          <div className={styles.listThumbFallback}>No Cover</div>
                        )}
                      </div>
                      <div className={styles.listBody}>
                        <div className={styles.listTitleRow}>
                          <h3 className={styles.listTitle}>{book.title}</h3>
                          <span className={styles.listStatusBadge}>
                            {book.status || 'PUBLISHED'}
                          </span>
                        </div>
                        <p className={styles.listDesc}>
                          {book.description || 'Explore this story and read the latest chapters.'}
                        </p>
                        <div className={styles.listMeta}>
                          {(book.genres || []).slice(0, 3).map((g) => (
                            <span key={g} className={styles.listGenreTag}>{g}</span>
                          ))}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}

            {meta.totalPages > 1 && (
              <div className={styles.paginationRow}>
                <button
                  type="button"
                  className={styles.pageBtn}
                  disabled={!meta.hasPrevPage}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                <span className={styles.pageIndicator}>
                  Page {meta.page} of {meta.totalPages}
                </span>
                <button
                  type="button"
                  className={styles.pageBtn}
                  disabled={!meta.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            )}
          </>
        ) : (
          <div className={styles.emptyState}>
            <Compass size={36} className={styles.emptyIcon} />
            <h3>No stories match your filters</h3>
            <p>Try adjusting your selected genres, tropes, moods, or search keywords.</p>
            {hasActiveFilters && (
              <button type="button" className={styles.btnReset} onClick={handleResetFilters}>
                Reset All Filters
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

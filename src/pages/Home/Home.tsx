import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Search, 
  BookOpen, 
  ChevronRight, 
  Compass, 
  Layers
} from 'lucide-react';
import { useUser } from '../../contexts/UserContext';
import type { Book } from '../../types';
import { BookCard } from '../../components/common/BookCard';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { AnimatedMangaBackground } from '../../components/common/AnimatedMangaBackground';
import { FeaturedPosterCarousel } from '../../components/home/FeaturedPosterCarousel';
import {
  FeaturedSeriesSection,
  ContinueReadingSection,
  TrendingNowSection,
  PopularBlSection,
  LatestUpdatesSection,
  SlowBurnSection,
  MostBookmarkedSection,
  MostReviewedSeriesSection,
  TopRatedSection,
  HiddenGemsSection,
  ComingSoonSection,
} from '../../components/home/HomeSections';
import styles from './Home.module.css';

const FORMAT_TABS = ['All', 'Manhwa', 'Manga', 'Webtoon', 'Novel'] as const;
const STATUS_FILTERS = ['All', 'Ongoing', 'Completed'] as const;

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const { bookSeries, books, loading } = useUser();
  const [activeFormat, setActiveFormat] = useState<string>('All');
  const [activeStatus, setActiveStatus] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Hero Poster Carousel: Published Books (standalone and series-associated)
  const heroBooks = books.filter(
    (b) => !b.status || b.status === 'PUBLISHED',
  );

  // Search filter
  const searchFilteredSeries = searchQuery.trim()
    ? bookSeries.filter(s => 
        s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.description && s.description.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : null;

  // Catalog filtered by status
  const catalogFilteredSeries = bookSeries.filter(s =>
    activeStatus === 'All' || s.status === activeStatus.toUpperCase()
  );

  // Popular standalone books (seriesId == null)
  const popularStandaloneBooks = books
    .filter((b) => !(b.series_id || (b as any).seriesId) && (!b.status || b.status === 'PUBLISHED'))
    .sort((a, b) => (b.totalViews ?? 0) - (a.totalViews ?? 0))
    .slice(0, 10);

  // Available Series
  const availableSeriesList = bookSeries.slice(0, 10);

  const handleHeroRead = (book: Book) => {
    const hasSeries = Boolean(book.series_id || (book as any).seriesId);
    navigate(
      hasSeries
        ? `/series/book/${book.slug || book.id}`
        : `/book/${book.slug || book.id}`,
    );
  };

  return (
    <div className={styles.home}>
      {/* Top Hero + Search Atmospheric Zone starting right after Navbar */}
      <div className={styles.heroContainer}>
        <AnimatedMangaBackground overlayIntensity="light" />

        {/* Search Header Bar */}
        <div className="main-container" style={{ position: 'relative', zIndex: 2 }}>
          <div className={styles.topSearchWrapper}>
            <div className={styles.searchBar}>
              <Search size={16} className={styles.searchIcon} />
              <input
                type="text"
                placeholder="Search manhwa, manga, webtoons, creators..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={styles.searchInput}
              />
              {searchQuery && (
                <button 
                  className={styles.searchClear} 
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </div>

            {/* Quick Format Filter Tabs */}
            <div className={`${styles.formatTabs} no-scrollbar`}>
              {FORMAT_TABS.map(tab => (
                <button
                  key={tab}
                  className={`${styles.formatTab} ${activeFormat === tab ? styles.formatTabActive : ''}`}
                  onClick={() => setActiveFormat(tab)}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Horizontal Featured Poster Carousel inside the atmospheric zone */}
        {!searchFilteredSeries && !loading && heroBooks.length > 0 && (
          <FeaturedPosterCarousel books={heroBooks} onReadBook={handleHeroRead} />
        )}
      </div>

      {/* If Search is active, show search results */}
      {searchFilteredSeries ? (
        <div className="main-container">
          <section className={styles.section}>
            <Breadcrumbs 
              items={[
                { label: 'Home', path: '/' },
                { label: `Search: "${searchQuery}"` }
              ]} 
            />
            <div className={styles.sectionHeader}>
              <h2>Search Results</h2>
              <span className={styles.count}>{searchFilteredSeries.length} titles found</span>
            </div>
            {searchFilteredSeries.length > 0 ? (
              <div className={styles.bookGrid}>
                {searchFilteredSeries.map(series => (
                  <BookCard key={series.id} series={series} showChapters />
                ))}
              </div>
            ) : (
              <div className={styles.emptyState}>
                <Compass size={32} />
                <p>No titles found matching "{searchQuery}"</p>
                <button className={styles.btnClear} onClick={() => setSearchQuery('')}>
                  Clear Search
                </button>
              </div>
            )}
          </section>
        </div>
      ) : loading ? (
        <div className="main-container">
          <div className={styles.emptyState}>
            <p>Loading original catalog…</p>
          </div>
        </div>
      ) : bookSeries.length === 0 && books.length === 0 ? (
        <div className="main-container">
          <div className={styles.emptyState}>
            <Compass size={32} />
            <p>NA — no original books or series available.</p>
          </div>
        </div>
      ) : (
        <>
          {heroBooks.length === 0 && (
            <div className="main-container" style={{ paddingTop: '1.5rem' }}>
              <div className={styles.emptyState}>
                <BookOpen size={28} />
                <p>No standalone books published yet. Explore Available Series below.</p>
              </div>
            </div>
          )}

          <div className="main-container">
            {/* 1. Featured Stories */}
            <FeaturedSeriesSection />

            {/* 2. Trending Now */}
            <TrendingNowSection />

            {/* 3. Popular BL */}
            <PopularBlSection />

            {/* 4. Continue Reading (Authenticated users only) */}
            <ContinueReadingSection />

            {/* 5. Latest Updates */}
            <LatestUpdatesSection />

            {/* 6. Slow Burn Romance */}
            <SlowBurnSection />

            {/* 7. Most Bookmarked */}
            <MostBookmarkedSection />

            {/* 8. Top Rated */}
            <TopRatedSection />

            {/* Most Reviewed Series */}
            <MostReviewedSeriesSection />

            {/* 9. Hidden Gems */}
            <HiddenGemsSection />

            {/* 10. Coming Soon */}
            <ComingSoonSection />

            {/* Popular Books (Standalone ONLY) */}
            {popularStandaloneBooks.length > 0 && (
              <section className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2><BookOpen size={18} className={styles.sectionIcon} /> Popular Books</h2>
                  <button className={styles.viewAll} onClick={() => navigate('/browse')}>
                    Browse Books <ChevronRight size={14} />
                  </button>
                </div>
                <div className={styles.bookGrid}>
                  {popularStandaloneBooks.map((book) => (
                    <BookCard
                      key={book.id}
                      series={{
                        id: book.id,
                        title: book.title,
                        slug: book.slug,
                        description: book.description ?? null,
                        status: (book.status === 'PUBLISHED' ? 'PUBLISHED' : 'ONGOING'),
                        cover_image: book.coverUrl || book.cover_image || '',
                        created_at: book.created_at || '',
                      }}
                      onClick={() => navigate(`/book/${book.slug || book.id}`)}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* 6. Available Series */}
            <section className={styles.section}>
              <div className={styles.sectionHeader}>
                <div className={styles.sectionTitleBlock}>
                  <h2><Layers size={18} className={styles.sparkleIcon} /> Available Series</h2>
                </div>
                <button className={styles.viewAll} onClick={() => navigate('/series')}>
                  View All Series <ChevronRight size={14} />
                </button>
              </div>

              <div className={styles.rankingGrid}>
                {availableSeriesList.map((series) => (
                  <BookCard
                    key={series.id}
                    series={series}
                    showChapters
                  />
                ))}
              </div>
            </section>

            {/* Complete Catalog Section with Status Filter Chips */}
            <section className={styles.section}>
              <div className={styles.sectionHeader}>
                <h2>Explore Full Catalog</h2>
                <div className={styles.filterRow}>
                  {STATUS_FILTERS.map(filter => (
                    <button
                      key={filter}
                      className={`${styles.filterChip} ${activeStatus === filter ? styles.filterActive : ''}`}
                      onClick={() => setActiveStatus(filter)}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>

              {catalogFilteredSeries.length > 0 ? (
                <div className={styles.bookGrid}>
                  {catalogFilteredSeries.slice(0, 12).map(series => (
                    <BookCard key={series.id} series={series} />
                  ))}
                </div>
              ) : (
                <div className={styles.emptyState}>
                  <Compass size={28} />
                  <p>No series match the selected filter criteria.</p>
                  <button className={styles.btnClear} onClick={() => setActiveStatus('All')}>
                    Reset Filters
                  </button>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
import { Seo } from '../../components/common/Seo';
import { BRAND } from '../../config/brand';
import { buildOrganizationJsonLd, buildWebSiteJsonLd } from '../../lib/seo';
import { AnimatedMangaBackground } from '../../components/common/AnimatedMangaBackground';
import { FeaturedPosterCarousel } from '../../components/home/FeaturedPosterCarousel';
import { DiscordCommunityBanner } from '../../components/home/DiscordCommunityBanner';
import { DiscordIcon } from '../../components/common/DiscordIcon';
import { AppLoader } from '../../components/common/AppLoader';
import {
  DeferredSection,
  FeaturedSeriesSection,
  ContinueReadingSection,
  TrendingNowSection,
  PopularBlSection,
  LatestUpdatesSection,
  SlowBurnSection,
  MostBookmarkedSection,
  TopRatedSection,
  HiddenGemsSection,
  ComingSoonSection,
  GenreDiscoverySection,
  TropeMoodDiscoverySection,
} from '../../components/home/HomeSections';
import { homeService } from '../../services/homeService';
import styles from './Home.module.css';

const STATUS_FILTERS = ['All', 'Ongoing', 'Completed'] as const;

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const { bookSeries, books, loading } = useUser();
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
    void homeService.recordDiscoveryEvent({
      eventType: 'HERO_POSTER_CLICK',
      targetType: 'BOOK',
      targetId: book.id,
      queryText: book.title,
    });
  };

  return (
    <div className={styles.home}>
      <Seo
        title={BRAND.seoTitle}
        description={BRAND.seoDescription}
        canonicalPath="/"
        jsonLd={[buildWebSiteJsonLd(), buildOrganizationJsonLd()]}
      />
      {/* Top Hero Atmospheric Zone starting right after Navbar */}
      <div className={styles.heroContainer}>
        <AnimatedMangaBackground overlayIntensity="light" />

        {/* Hero Brand Messaging (Separate from FeaturedPosterCarousel) */}
        {!searchFilteredSeries && (
          <div className="main-container" style={{ position: 'relative', zIndex: 2 }}>
            <div className={styles.heroEditorial}>
              <span className={styles.heroEyebrow}>GAY &bull; MANGA &bull; MANHWA &bull; HENTAI</span>
              <h1 className={styles.heroHeadline}>
                BL Manga, Manhwa &amp; Hentai
              </h1>
              <p className={styles.heroDescription}>
                Read gay romance, fantasy, and adult stories in one place.
              </p>
              <div className={styles.heroCtaRow}>
                <button
                  type="button"
                  className={styles.heroCtaBtn}
                  onClick={() => {
                    void homeService.recordDiscoveryEvent({
                      eventType: 'HERO_EXPLORE_CLICK',
                      targetType: 'PAGE',
                      queryText: '/browse',
                    });
                    navigate('/browse');
                  }}
                >
                  Read EroticScan <ChevronRight size={16} aria-hidden="true" />
                </button>
                <a
                  href={BRAND.discordUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.heroDiscordBtn}
                >
                  <DiscordIcon size={17} />
                  <span>Join Discord</span>
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Horizontal Featured Poster Carousel inside the atmospheric zone */}
        {!searchFilteredSeries && (
          loading && heroBooks.length === 0 ? (
            <AppLoader variant="hero" />
          ) : heroBooks.length > 0 ? (
            <FeaturedPosterCarousel books={heroBooks} onReadBook={handleHeroRead} />
          ) : null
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
      ) : (
        <div className="main-container">
          {/* Independent curated sections mount immediately without waiting for full catalog */}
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

          {/* Official Discord Community Highlight */}
          <DiscordCommunityBanner />

          {/* Below-the-fold discovery sections defer fetching until scrolled near viewport */}
          <DeferredSection minHeight={260}>
            <SlowBurnSection />
          </DeferredSection>

          <DeferredSection minHeight={260}>
            <MostBookmarkedSection />
          </DeferredSection>

          <DeferredSection minHeight={260}>
            <TopRatedSection />
          </DeferredSection>

          <DeferredSection minHeight={260}>
            <HiddenGemsSection />
          </DeferredSection>

          <DeferredSection minHeight={260}>
            <ComingSoonSection />
          </DeferredSection>

          <DeferredSection minHeight={140}>
            <GenreDiscoverySection />
          </DeferredSection>

          <DeferredSection minHeight={160}>
            <TropeMoodDiscoverySection />
          </DeferredSection>

          {/* Catalog-dependent sections render as soon as series/books finish loading */}
          {loading ? (
            <div className={styles.emptyState}>
              <p>Loading original catalog…</p>
            </div>
          ) : bookSeries.length === 0 && books.length === 0 ? (
            <div className={styles.emptyState}>
              <Compass size={32} />
              <p>NA — no original books or series available.</p>
            </div>
          ) : (
            <>
              {heroBooks.length === 0 && (
                <div style={{ paddingTop: '1.5rem' }}>
                  <div className={styles.emptyState}>
                    <BookOpen size={28} />
                    <p>No standalone books published yet. Explore Available Series below.</p>
                  </div>
                </div>
              )}

              {/* Popular Books (Standalone ONLY) */}
              {popularStandaloneBooks.length > 0 && (
                <section className={styles.section}>
                  <div className={styles.sectionHeader}>
                    <h2><BookOpen size={18} className={styles.sectionIcon} /> Popular Books</h2>
                    <Link to="/browse" className={styles.viewAll} style={{ textDecoration: 'none' }}>
                      Browse Books <ChevronRight size={14} />
                    </Link>
                  </div>
                  <div className={styles.bookGrid}>
                    {popularStandaloneBooks.map((book) => (
                      <BookCard
                        key={book.id}
                        to={`/book/${book.slug || book.id}`}
                        series={{
                          id: book.id,
                          title: book.title,
                          slug: book.slug,
                          description: book.description ?? null,
                          status: (book.status === 'PUBLISHED' ? 'PUBLISHED' : 'ONGOING'),
                          cover_image: book.coverUrl || book.cover_image || '',
                          created_at: book.created_at || '',
                        }}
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
                  <Link to="/series" className={styles.viewAll} style={{ textDecoration: 'none' }}>
                    View All Series <ChevronRight size={14} />
                  </Link>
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
            </>
          )}

          {/* Bottom Brand Statement */}
          <section className={styles.brandStatementSection} aria-label="eroticScan brand statement">
            <div className={styles.brandStatementGlow} aria-hidden="true" />
            <div className={styles.brandStatementInner}>
              <h2 className={`${styles.brandStatementHeading} berkshire-swash-regular`}>
                More than manga. A world of our own.
              </h2>
              <p className={styles.brandStatementDesc}>
                Every reader deserves stories they can connect with. Stories of love, identity, desire, friendship, heartbreak and belonging.
              </p>
              <p className={styles.brandStatementClosing}>
                Welcome to eroticScan. Your stories belong here.
              </p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate, useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { TopNavbar } from './components/layout/TopNavbar';
import { BottomNavigation } from './components/layout/BottomNavigation';
import { GlobalFooter } from './components/layout/GlobalFooter';
import { GlobalLoadingBar } from './components/common/GlobalLoadingBar';

// Reader Pages
import { Home } from './pages/Home/Home';
import { BookDetails } from './pages/BookDetails/BookDetails';
import { Reader } from './pages/Reader/Reader';
import { Profile } from './pages/Profile/Profile';
import { Wallet } from './pages/Wallet/Wallet';
import { Login } from './pages/Login/Login';
import { Browse } from './pages/Browse/Browse';
import { SeriesList } from './pages/Series/SeriesList';
import { SeriesDetails } from './pages/Series/SeriesDetails';
import { LatestChapters } from './pages/LatestChapters/LatestChapters';
import { Trending } from './pages/Trending/Trending';
import { Library } from './pages/Library/Library';

// Support, Trust & Legal Pages
import { TermsOfService } from './pages/Support/TermsOfService';
import { PrivacyPolicy } from './pages/Support/PrivacyPolicy';
import { CoinPolicy } from './pages/Support/CoinPolicy';
import { ContactSupport } from './pages/Support/ContactSupport';
import { About } from './pages/Support/About';
import { HelpCenter } from './pages/Support/HelpCenter';
import { AgePolicy } from './pages/Support/AgePolicy';
import { CopyrightPolicy } from './pages/Support/CopyrightPolicy';
import { NotFound } from './pages/NotFound/NotFound';

// Admin CMS
import { AdminRoute } from './admin/guards/AdminRoute';
import { AdminLayout } from './admin/layout/AdminLayout';
import { AdminDashboard } from './admin/dashboard/AdminDashboard';
import { AdminBooks } from './admin/books/AdminBooks';
import { BookWizard } from './admin/books/BookWizard';
import { AdminBookDetail } from './admin/books/AdminBookDetail';
import { AdminSeries } from './admin/series/AdminSeries';
import { AdminSeriesDetail } from './admin/series/AdminSeriesDetail';
import { AdminVolumes } from './admin/volumes/AdminVolumes';
import { AdminChapters } from './admin/chapters/AdminChapters';
import { AdminUploads } from './admin/uploads/AdminUploads';
import { AdminUsers } from './admin/users/AdminUsers';
import { AdminDatabaseBackup } from './admin/backups/AdminDatabaseBackup';
import { AdminPricing } from './admin/pricing/AdminPricing';

const LegacyBookRedirect: React.FC = () => {
  const { bookId } = useParams();
  const { search } = useLocation();
  if (!bookId) return <Navigate to="/browse" replace />;
  return <Navigate to={`/book/${encodeURIComponent(bookId)}${search}`} replace />;
};

const PaymentResultRedirect: React.FC = () => {
  const { result } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    params.set('status', result || 'success');
    navigate(`/wallet?${params.toString()}`, { replace: true });
  }, [result, searchParams, navigate]);

  return null;
};

const AppContent: React.FC = () => {
  const location = useLocation();

  // One-time purge of legacy dummy/mock cache keys from localStorage
  React.useEffect(() => {
    try {
      localStorage.removeItem('ky_books');
      localStorage.removeItem('ky_book_series');
      localStorage.removeItem('ky_volumes');
      localStorage.removeItem('ky_chapters');
    } catch {
      // Ignore
    }
  }, []);

  const isImmersive =
    location.pathname.startsWith('/reader') ||
    location.pathname === '/login' ||
    location.pathname.startsWith('/admin');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <GlobalLoadingBar />
      {/* Conditionally show top nav for reader-facing application */}
      {!isImmersive && <TopNavbar />}

      {/* Main View Area Offset */}
      <main style={{ 
        flex: 1, 
        marginTop: !isImmersive ? 'var(--nav-height)' : 0,
        paddingBottom: !isImmersive ? 'var(--mobile-nav-height)' : 0
      }}>
        <Routes>
          {/* Reader Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/book/:bookId" element={<BookDetails />} />
          <Route path="/reader/:bookId/:chapterId" element={<Reader />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/wallet" element={<Wallet />} />
          <Route
            path="/payment/:result"
            element={<PaymentResultRedirect />}
          />
          <Route
            path="/checkout"
            element={<Navigate to="/wallet" replace />}
          />
          <Route path="/login" element={<Login />} />
          <Route path="/browse" element={<Browse />} />
          <Route path="/genres/:slug" element={<Browse />} />
          <Route path="/latest-chapters" element={<LatestChapters />} />
          <Route path="/trending" element={<Trending />} />
          <Route path="/series" element={<SeriesList />} />
          <Route path="/series/book/:bookId" element={<LegacyBookRedirect />} />
          <Route path="/series/:slug" element={<SeriesDetails />} />
          <Route path="/library" element={<Library />} />
          <Route path="/about" element={<About />} />
          <Route path="/help" element={<HelpCenter />} />
          <Route path="/terms" element={<TermsOfService />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/coin-policy" element={<CoinPolicy />} />
          <Route path="/age-policy" element={<AgePolicy />} />
          <Route path="/copyright" element={<CopyrightPolicy />} />
          <Route path="/support" element={<ContactSupport />} />
          <Route path="/contact" element={<Navigate to="/support" replace />} />

          {/* Admin CMS Nested Routes with Guard */}
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="books" element={<AdminBooks />} />
            <Route path="books/new" element={<BookWizard />} />
            <Route path="books/:id" element={<AdminBookDetail />} />
            <Route path="books/:id/edit" element={<AdminBookDetail />} />
            <Route path="books/:id/chapters" element={<AdminBookDetail />} />
            <Route path="series" element={<AdminSeries />} />
            <Route path="series/:id" element={<AdminSeriesDetail />} />
            <Route path="volumes" element={<AdminVolumes />} />
            <Route path="volumes/:id" element={<AdminVolumes />} />
            <Route path="chapters" element={<AdminChapters />} />
            <Route path="chapters/:id" element={<AdminChapters />} />
            <Route path="chapters/:id/pages" element={<Navigate to="/admin/chapters" replace />} />
            <Route path="pages" element={<Navigate to="/admin/chapters" replace />} />
            <Route path="uploads" element={<AdminUploads />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="database-backup" element={<AdminDatabaseBackup />} />
            <Route path="pricing" element={<AdminPricing />} />
            <Route path="settings" element={<AdminDashboard />} />
          </Route>

          {/* Catch-all 404 (prevents Soft 404) */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      {/* Conditionally show mobile bottom nav & global footer */}
      {!isImmersive && <BottomNavigation />}
      {!isImmersive && <GlobalFooter />}
    </div>
  );
};

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();

  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
};

const App: React.FC = () => {
  return (
    <Router>
      <ScrollToTop />
      <AppContent />
    </Router>
  );
};

export default App;

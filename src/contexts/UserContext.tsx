import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  User,
  BookSeries,
  Book,
  Chapter,
  ChapterUnlock,
  Wallet,
  CoinTransaction,
  CoinPackage,
  UserLibrary,
  ReadingProgress,
  PaymentOrder,
  PaymentTransaction
} from '../types';
import { seriesService } from '../services/seriesService';
import { bookService } from '../services/bookService';
import { chapterService } from '../services/chapterService';
import { walletService, type UnlockOutcome } from '../services/walletService';
import { useAuthStore } from '../store/auth.store';
import { STALE_TIMES } from '../lib/queryClient';
import { queryKeys } from '../lib/queryKeys';

interface UserContextType {
  currentUser: User | null;
  bookSeries: BookSeries[];
  books: Book[];
  chapters: Chapter[];
  chapterUnlocks: ChapterUnlock[];
  userLibrary: UserLibrary[];
  readingProgress: ReadingProgress[];
  wallet: Wallet | null;
  coinTransactions: CoinTransaction[];
  coinPackages: CoinPackage[];
  paymentOrders: PaymentOrder[];
  paymentTransactions: PaymentTransaction[];
  loading: boolean;
  
  // Database Operations
  isBookUnlocked: (bookId: string) => boolean;
  purchaseBook: (bookId: string) => Promise<UnlockOutcome>;
  isChapterUnlocked: (chapterId: string) => boolean;
  /** Spends coins server-side; resolves with the outcome. */
  unlockChapter: (chapterId: string) => Promise<UnlockOutcome>;
  /** Re-fetch balance and any loaded wallet/entitlement data from the server. */
  refreshWallet: () => Promise<void>;
  /** Lazily load transaction history (Wallet & Profile pages). */
  ensureWalletDetails: () => Promise<void>;
  /** Lazily load active coin packages (Wallet page & Recharge modal). */
  ensurePackages: () => Promise<void>;
  /** Lazily load purchased books & chapter unlocks (BookDetails & Reader). */
  ensureEntitlements: () => Promise<void>;
  toggleBookmark: (seriesId: string) => void;
  saveProgress: (
    bookId: string,
    chapterId: string,
    progressPercent?: number,
    lastPdfPage?: number,
    lastScrollPosition?: number
  ) => void;
  publishBook: (
    seriesTitle: string,
    bookTitle: string,
    chapterTitle: string,
    pagesCount: number,
    cost: number
  ) => void;
  deleteBookSeries: (seriesId: string) => void;
  toggleSeriesStatus: (seriesId: string) => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

const EMPTY_SERIES: BookSeries[] = [];
const EMPTY_BOOKS: Book[] = [];
const EMPTY_CHAPTERS: Chapter[] = [];
const EMPTY_TRANSACTIONS: CoinTransaction[] = [];
const EMPTY_PACKAGES: CoinPackage[] = [];
const EMPTY_UNLOCKS: ChapterUnlock[] = [];
const EMPTY_PURCHASES: string[] = [];

export const UserProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();
  // All state starts empty — populated from API via TanStack Query
  const [currentUser] = useState<User | null>(null);

  const [userLibrary, setUserLibrary] = useState<UserLibrary[]>(() => {
    const saved = localStorage.getItem('ky_user_library');
    return saved ? JSON.parse(saved) : [];
  });

  const [readingProgress, setReadingProgress] = useState<ReadingProgress[]>(() => {
    const saved = localStorage.getItem('ky_reading_progress');
    return saved ? JSON.parse(saved) : [];
  });

  const userId = useAuthStore((state) => state.user?.userId || state.user?.id || '');
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const canQueryUser = isAuthenticated && Boolean(userId);

  // Lazy enablement flags so non-homepage wallet/entitlement endpoints are not
  // fetched on initial homepage load.
  const [walletDetailsEnabled, setWalletDetailsEnabled] = useState(false);
  const [packagesEnabled, setPackagesEnabled] = useState(false);
  const [entitlementsEnabled, setEntitlementsEnabled] = useState(false);

  useEffect(() => {
    if (!canQueryUser) {
      setWalletDetailsEnabled(false);
      setPackagesEnabled(false);
      setEntitlementsEnabled(false);
    }
  }, [canQueryUser]);

  const [paymentOrders] = useState<PaymentOrder[]>(() => {
    const saved = localStorage.getItem('ky_payment_orders');
    return saved ? JSON.parse(saved) : [];
  });

  const [paymentTransactions] = useState<PaymentTransaction[]>(() => {
    const saved = localStorage.getItem('ky_payment_transactions');
    return saved ? JSON.parse(saved) : [];
  });

  // Catalog queries — deduplicated & cached across the app
  const seriesQuery = useQuery({
    queryKey: queryKeys.catalog.series,
    queryFn: () => seriesService.getAll(),
    staleTime: STALE_TIMES.CATALOG,
  });

  const booksQuery = useQuery({
    queryKey: queryKeys.catalog.books,
    queryFn: () => bookService.getAll(),
    staleTime: STALE_TIMES.CATALOG,
  });

  const chaptersQuery = useQuery({
    queryKey: queryKeys.catalog.chapters,
    queryFn: () => chapterService.getAll(),
    staleTime: STALE_TIMES.CATALOG,
  });

  const books = booksQuery.data ?? EMPTY_BOOKS;
  const chapters = chaptersQuery.data ?? EMPTY_CHAPTERS;
  const loading = seriesQuery.isLoading || booksQuery.isLoading || chaptersQuery.isLoading;

  const bookSeries = useMemo(() => {
    const rawSeries = seriesQuery.data ?? EMPTY_SERIES;
    if (rawSeries.length === 0 || books.length === 0) return rawSeries;
    return rawSeries.map((s) => {
      if (!s.cover_image) {
        const childBook = books.find(
          (b) => (b.series_id === s.id || (b as any).seriesId === s.id) && (b.coverUrl || b.cover_image)
        );
        if (childBook) {
          return { ...s, cover_image: childBook.coverUrl || childBook.cover_image };
        }
      }
      return s;
    });
  }, [seriesQuery.data, books]);

  // Wallet balance — keyed strictly by userId (fixes duplicate fetch caused by
  // new authUser object references after initAuth/getMe).
  const balanceQuery = useQuery({
    queryKey: queryKeys.wallet.balance(userId),
    queryFn: () => walletService.getBalance(),
    enabled: canQueryUser,
    staleTime: STALE_TIMES.USER_DYNAMIC,
  });

  const transactionsQuery = useQuery({
    queryKey: queryKeys.wallet.transactions(userId),
    queryFn: () => walletService.getTransactions(),
    enabled: canQueryUser && walletDetailsEnabled,
    staleTime: STALE_TIMES.USER_DETAILS,
  });

  const packagesQuery = useQuery({
    queryKey: queryKeys.wallet.packages(userId),
    queryFn: () => walletService.getPackages(),
    enabled: canQueryUser && packagesEnabled,
    staleTime: STALE_TIMES.METADATA,
  });

  const unlocksQuery = useQuery({
    queryKey: queryKeys.wallet.unlocks(userId),
    queryFn: () => walletService.getUnlocks(userId),
    enabled: canQueryUser && entitlementsEnabled,
    staleTime: STALE_TIMES.USER_DETAILS,
  });

  const bookPurchasesQuery = useQuery({
    queryKey: queryKeys.wallet.bookPurchases(userId),
    queryFn: () => walletService.getBookPurchases(),
    enabled: canQueryUser && entitlementsEnabled,
    staleTime: STALE_TIMES.USER_DETAILS,
  });

  const wallet: Wallet | null = useMemo(() => {
    if (!canQueryUser || balanceQuery.data === undefined) return null;
    return {
      id: userId,
      user_id: userId,
      balance: balanceQuery.data,
      created_at: '',
    };
  }, [canQueryUser, userId, balanceQuery.data]);

  const coinTransactions = canQueryUser ? (transactionsQuery.data ?? EMPTY_TRANSACTIONS) : EMPTY_TRANSACTIONS;
  const coinPackages = canQueryUser ? (packagesQuery.data ?? EMPTY_PACKAGES) : EMPTY_PACKAGES;
  const chapterUnlocks = canQueryUser ? (unlocksQuery.data ?? EMPTY_UNLOCKS) : EMPTY_UNLOCKS;
  const bookPurchases = canQueryUser ? (bookPurchasesQuery.data ?? EMPTY_PURCHASES) : EMPTY_PURCHASES;

  const ensureWalletDetails = useCallback(async () => {
    if (!canQueryUser) return;
    setWalletDetailsEnabled(true);
    await queryClient.prefetchQuery({
      queryKey: queryKeys.wallet.transactions(userId),
      queryFn: () => walletService.getTransactions(),
      staleTime: STALE_TIMES.USER_DETAILS,
    });
  }, [canQueryUser, userId, queryClient]);

  const ensurePackages = useCallback(async () => {
    if (!canQueryUser) return;
    setPackagesEnabled(true);
    await queryClient.prefetchQuery({
      queryKey: queryKeys.wallet.packages(userId),
      queryFn: () => walletService.getPackages(),
      staleTime: STALE_TIMES.METADATA,
    });
  }, [canQueryUser, userId, queryClient]);

  const ensureEntitlements = useCallback(async () => {
    if (!canQueryUser) return;
    setEntitlementsEnabled(true);
    await Promise.allSettled([
      queryClient.prefetchQuery({
        queryKey: queryKeys.wallet.unlocks(userId),
        queryFn: () => walletService.getUnlocks(userId),
        staleTime: STALE_TIMES.USER_DETAILS,
      }),
      queryClient.prefetchQuery({
        queryKey: queryKeys.wallet.bookPurchases(userId),
        queryFn: () => walletService.getBookPurchases(),
        staleTime: STALE_TIMES.USER_DETAILS,
      }),
    ]);
  }, [canQueryUser, userId, queryClient]);

  const refreshWallet = useCallback(async () => {
    if (!canQueryUser) return;
    await queryClient.invalidateQueries({ queryKey: ['wallet', userId] });
  }, [canQueryUser, userId, queryClient]);

  // Sync user-specific state to local storage
  useEffect(() => {
    localStorage.setItem('ky_user_library', JSON.stringify(userLibrary));
  }, [userLibrary]);

  useEffect(() => {
    localStorage.setItem('ky_reading_progress', JSON.stringify(readingProgress));
  }, [readingProgress]);

  useEffect(() => {
    localStorage.setItem('ky_payment_orders', JSON.stringify(paymentOrders));
  }, [paymentOrders]);

  useEffect(() => {
    localStorage.setItem('ky_payment_transactions', JSON.stringify(paymentTransactions));
  }, [paymentTransactions]);

  // Unlocked check helper (server enforces; this only drives the UI)
  const isBookUnlocked = useCallback((bookId: string): boolean => {
    const b = books.find(item => item.id === bookId);
    if (!b) return false;
    if (useAuthStore.getState().isAdmin()) return true;
    const pricing = b.pricing_model || (b as any).pricingModel || 'FREE';
    const price = Number(b.coin_price ?? (b as any).coinPrice ?? 0);
    if (pricing !== 'PER_BOOK' || price <= 0) return true;
    return bookPurchases.includes(bookId);
  }, [books, bookPurchases]);

  const purchaseBook = useCallback(async (bookId: string): Promise<UnlockOutcome> => {
    if (!canQueryUser) return 'error';
    if (isBookUnlocked(bookId)) return 'unlocked';
    const outcome = await walletService.purchaseBook(bookId);
    if (outcome === 'unlocked') {
      setEntitlementsEnabled(true);
      await refreshWallet();
    }
    return outcome;
  }, [canQueryUser, isBookUnlocked, refreshWallet]);

  const isChapterUnlocked = useCallback((chapterId: string): boolean => {
    const ch = chapters.find(c => c.id === chapterId);
    if (!ch) return false;

    // 1. Admins read everything
    if (useAuthStore.getState().isAdmin()) return true;

    const parentBookId = ch.book_id || ch.bookId;
    const parentBook = books.find(b => b.id === parentBookId);
    if (parentBook) {
      const bookPricing = parentBook.pricing_model || (parentBook as any).pricingModel || 'FREE';
      const bookPrice = Number(parentBook.coin_price ?? (parentBook as any).coinPrice ?? 0);
      if (bookPricing === 'PER_BOOK' && bookPrice > 0) {
        return bookPurchases.includes(parentBook.id);
      }
    }

    // 2. FREE chapters (when parent book is not PER_BOOK)
    const pricing = ch.pricing_model || ch.pricingModel || ch.access_type || 'FREE';
    if (pricing === 'FREE') return true;

    // 3. User purchased parent book or unlocked this chapter server-side
    return (
      (parentBookId ? bookPurchases.includes(parentBookId) : false) ||
      chapterUnlocks.some(u => u.chapter_id === chapterId)
    );
  }, [chapters, books, bookPurchases, chapterUnlocks]);

  // Chapter unlock: the server debits coins atomically and records the ledger
  const unlockChapter = useCallback(async (chapterId: string): Promise<UnlockOutcome> => {
    if (!canQueryUser) return 'error';
    if (isChapterUnlocked(chapterId)) return 'unlocked';
    const outcome = await walletService.unlockChapter(chapterId);
    if (outcome === 'unlocked') {
      setEntitlementsEnabled(true);
      await refreshWallet();
    }
    return outcome;
  }, [canQueryUser, isChapterUnlocked, refreshWallet]);

  // Series bookmark toggle
  const toggleBookmark = useCallback((seriesId: string) => {
    if (!currentUser) return;
    
    const seriesBooks = books.filter(b => b.series_id === seriesId);
    if (seriesBooks.length === 0) return;

    const targetBook = seriesBooks[0];
    const existingIndex = userLibrary.findIndex(lib => lib.user_id === currentUser.id && lib.book_id === targetBook.id);

    if (existingIndex > -1) {
      const itemToRemove = userLibrary[existingIndex];
      setUserLibrary(prev => prev.filter(lib => lib.id !== itemToRemove.id));
    } else {
      const newLib: UserLibrary = {
        id: `lib-${Date.now()}`,
        user_id: currentUser.id,
        book_id: targetBook.id,
        unlocked_at: new Date().toISOString()
      };
      setUserLibrary(prev => [...prev, newLib]);
    }
  }, [currentUser, books, userLibrary]);

  // Save chapter reading progress
  const saveProgress = useCallback((
    bookId: string,
    chapterId: string,
    progressPercent = 0,
    lastPdfPage = 1,
    lastScrollPosition = 0
  ) => {
    if (!currentUser) return;

    const existingIndex = readingProgress.findIndex(
      p => p.user_id === currentUser.id && p.book_id === bookId
    );

    const updatedRow: ReadingProgress = {
      id: existingIndex > -1 ? readingProgress[existingIndex].id : `prog-${Date.now()}`,
      user_id: currentUser.id,
      book_id: bookId,
      chapter_id: chapterId,
      progress_percent: progressPercent,
      last_pdf_page: lastPdfPage,
      last_scroll_position: lastScrollPosition,
      updated_at: new Date().toISOString()
    };

    if (existingIndex > -1) {
      setReadingProgress(prev => prev.map((p, idx) => idx === existingIndex ? updatedRow : p));
    } else {
      setReadingProgress(prev => [...prev, updatedRow]);
    }
  }, [currentUser, readingProgress]);

  // Creator Studio Publishing — creates real API records now
  const publishBook = useCallback(async (
    seriesTitle: string,
    bookTitle: string,
    chapterTitle: string,
    _pagesCount: number,
    cost: number
  ) => {
    try {
      // 1. Create Series via API
      const newSeries = await seriesService.create({
        name: seriesTitle,
        description: `Creator Published Comic. Uploaded by admin user.`,
        status: 'ONGOING',
      });

      // 2. Create Book via API
      const newBook = await bookService.create({
        seriesId: newSeries.id,
        title: bookTitle,
        description: `A compiled creator volume for ${seriesTitle}.`,
        status: 'PUBLISHED',
        pricingModel: cost > 0 ? 'PER_CHAPTER' : 'FREE',
        defaultChapterCoinCost: cost,
        defaultFreeChapters: cost > 0 ? 0 : 1,
      });

      // 3. Create Chapter via API
      const newChapter = await chapterService.create({
        bookId: newBook.id,
        chapterNumber: 1,
        title: chapterTitle,
        pricingModel: cost > 0 ? 'PAID' : 'FREE',
        coinCost: cost,
        published: true,
      });

      // Update cached catalog queries cleanly
      queryClient.setQueryData<BookSeries[]>(queryKeys.catalog.series, (prev) => [newSeries, ...(prev ?? [])]);
      queryClient.setQueryData<Book[]>(queryKeys.catalog.books, (prev) => [newBook, ...(prev ?? [])]);
      queryClient.setQueryData<Chapter[]>(queryKeys.catalog.chapters, (prev) => [newChapter, ...(prev ?? [])]);
    } catch (err) {
      console.error('[UserContext] Failed to publish book via API:', err);
    }
  }, [queryClient]);

  const deleteBookSeries = useCallback(async (seriesId: string) => {
    try {
      await seriesService.delete(seriesId);
      const relatedBookIds = books.filter(b => b.series_id === seriesId).map(b => b.id);
      queryClient.setQueryData<BookSeries[]>(queryKeys.catalog.series, (prev) => (prev ?? []).filter(s => s.id !== seriesId));
      queryClient.setQueryData<Book[]>(queryKeys.catalog.books, (prev) => (prev ?? []).filter(b => b.series_id !== seriesId));
      queryClient.setQueryData<Chapter[]>(queryKeys.catalog.chapters, (prev) => (prev ?? []).filter(c => !relatedBookIds.includes(c.book_id)));
    } catch (err) {
      console.error('[UserContext] Failed to delete series:', err);
    }
  }, [books, queryClient]);

  const toggleSeriesStatus = useCallback(async (seriesId: string) => {
    try {
      const updated = await seriesService.toggleStatus(seriesId);
      queryClient.setQueryData<BookSeries[]>(queryKeys.catalog.series, (prev) => (prev ?? []).map(s => s.id === seriesId ? updated : s));
    } catch (err) {
      console.error('[UserContext] Failed to toggle series status:', err);
    }
  }, [queryClient]);

  const contextValue = useMemo<UserContextType>(() => ({
    currentUser,
    bookSeries,
    books,
    chapters,
    chapterUnlocks,
    userLibrary,
    readingProgress,
    wallet,
    coinTransactions,
    coinPackages,
    paymentOrders,
    paymentTransactions,
    loading,
    isBookUnlocked,
    purchaseBook,
    isChapterUnlocked,
    unlockChapter,
    refreshWallet,
    ensureWalletDetails,
    ensurePackages,
    ensureEntitlements,
    toggleBookmark,
    saveProgress,
    publishBook,
    deleteBookSeries,
    toggleSeriesStatus,
  }), [
    currentUser,
    bookSeries,
    books,
    chapters,
    chapterUnlocks,
    userLibrary,
    readingProgress,
    wallet,
    coinTransactions,
    coinPackages,
    paymentOrders,
    paymentTransactions,
    loading,
    isBookUnlocked,
    purchaseBook,
    isChapterUnlocked,
    unlockChapter,
    refreshWallet,
    ensureWalletDetails,
    ensurePackages,
    ensureEntitlements,
    toggleBookmark,
    saveProgress,
    publishBook,
    deleteBookSeries,
    toggleSeriesStatus,
  ]);

  return (
    <UserContext.Provider value={contextValue}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) throw new Error('useUser must be used within UserProvider');
  return context;
};

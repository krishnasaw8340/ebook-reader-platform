import api from './api';

export type HomePeriod = 'today' | 'week' | 'month' | 'all';

export interface FeaturedSeriesItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  status: string;
  coverUrl: string | null;
  genres: string[];
  displayOrder: number;
}

export interface ContinueReadingItem {
  id: string;
  bookId: string;
  bookSlug: string;
  bookTitle: string;
  coverUrl: string | null;
  seriesId: string | null;
  seriesName: string | null;
  seriesSlug: string | null;
  chapterId: string;
  chapterNumber: number;
  chapterTitle: string | null;
  currentPage: number;
  totalPages: number;
  progressPercent: number;
  isCompleted: boolean;
  isLocked: boolean;
  lastReadAt: string;
}

export interface TrendingSeriesItem {
  id: string;
  name: string;
  slug: string;
  coverUrl: string | null;
  genres: string[];
  status: string;
  viewCount: number;
  rank: number;
}

export interface LatestUpdateItem {
  bookId: string;
  bookSlug: string;
  bookTitle: string;
  coverUrl: string | null;
  chapterId: string;
  chapterTitle: string;
  chapterNumber: number;
  publishedAt: string;
  accessType: 'FREE' | 'PAID';
  coinCost: number;
  seriesId: string | null;
  seriesName: string | null;
  seriesSlug: string | null;
}

export interface MostReviewedSeriesItem {
  id: string;
  name: string;
  slug: string;
  coverUrl: string | null;
  reviewCount: number;
  averageRating: number;
  status: string;
}

export interface TopRatedItem {
  id: string;
  contentType: 'SERIES' | 'BOOK';
  title: string;
  slug: string;
  coverUrl: string | null;
  averageRating: number;
  reviewCount: number;
  weightedScore: number;
}

export interface ComingSoonItem {
  id: string;
  contentType: 'SERIES' | 'BOOK';
  title: string;
  slug: string;
  coverUrl: string | null;
  description: string;
  expectedReleaseAt: string | null;
  status: string;
}

const ANON_SESSION_KEY = 'eroticscan_anon_session_id';

function getAnonymousSessionId(): string {
  if (typeof window === 'undefined') return 'ssr';
  try {
    let existing = window.localStorage.getItem(ANON_SESSION_KEY);
    if (!existing) {
      existing =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      window.localStorage.setItem(ANON_SESSION_KEY, existing);
    }
    return existing;
  } catch {
    return 'anon';
  }
}

export const homeService = {
  getFeaturedSeries: async (): Promise<FeaturedSeriesItem[]> => {
    const res = await api.get<{ data: FeaturedSeriesItem[] }>('/home/featured-series');
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  getContinueReading: async (limit = 10): Promise<ContinueReadingItem[]> => {
    const res = await api.get<{ data: ContinueReadingItem[] }>('/users/me/reading-progress', {
      params: { limit },
    });
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  saveReadingProgress: async (payload: {
    bookId: string;
    chapterId: string;
    currentPage?: number;
    totalPages?: number;
    progressPercent?: number;
    lastScrollPosition?: number;
    clientUpdatedAt?: string;
  }): Promise<void> => {
    try {
      await api.put('/reading/progress', {
        ...payload,
        clientUpdatedAt: payload.clientUpdatedAt || new Date().toISOString(),
      });
    } catch {
      // Non-blocking progress sync
    }
  },

  getTrending: async (period: HomePeriod = 'week', limit = 10): Promise<TrendingSeriesItem[]> => {
    const res = await api.get<{ data: TrendingSeriesItem[] }>('/home/trending', {
      params: { period, limit },
    });
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  recordQualifiedView: async (payload: {
    targetType: 'SERIES' | 'BOOK' | 'CHAPTER';
    seriesId?: string;
    bookId?: string;
    chapterId?: string;
    qualifiedSeconds: number;
  }): Promise<void> => {
    try {
      await api.post('/home/views', {
        ...payload,
        anonymousSessionId: getAnonymousSessionId(),
      });
    } catch {
      // Non-blocking analytics
    }
  },

  getLatestUpdates: async (limit = 10, page = 1): Promise<LatestUpdateItem[]> => {
    const res = await api.get<{ data: LatestUpdateItem[] }>('/home/latest-updates', {
      params: { limit, page },
    });
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  getMostReviewedSeries: async (
    period: HomePeriod = 'month',
    limit = 10,
  ): Promise<MostReviewedSeriesItem[]> => {
    const res = await api.get<{ data: MostReviewedSeriesItem[] }>(
      '/home/most-reviewed-series',
      { params: { period, limit } },
    );
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  getTopRated: async (limit = 10, minReviews = 5): Promise<TopRatedItem[]> => {
    const res = await api.get<{ data: TopRatedItem[] }>('/home/top-rated', {
      params: { limit, minReviews },
    });
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  getComingSoon: async (limit = 10): Promise<ComingSoonItem[]> => {
    const res = await api.get<{ data: ComingSoonItem[] }>('/home/coming-soon', {
      params: { limit },
    });
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  getPopularBl: async (limit = 10): Promise<TrendingSeriesItem[]> => {
    const res = await api.get<{ data: TrendingSeriesItem[] }>('/home/popular-bl', {
      params: { limit },
    });
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  getSlowBurn: async (limit = 10): Promise<TrendingSeriesItem[]> => {
    const res = await api.get<{ data: TrendingSeriesItem[] }>('/home/slow-burn', {
      params: { limit },
    });
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  getMostBookmarked: async (
    limit = 10,
  ): Promise<Array<{ id: string; name: string; slug: string; coverUrl: string | null; bookmarkCount: number; status: string }>> => {
    const res = await api.get<{ data: any[] }>('/home/most-bookmarked', {
      params: { limit },
    });
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  getHiddenGems: async (limit = 10): Promise<TrendingSeriesItem[]> => {
    const res = await api.get<{ data: TrendingSeriesItem[] }>('/home/hidden-gems', {
      params: { limit },
    });
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  recordDiscoveryEvent: async (payload: {
    eventType: string;
    targetType?: string;
    targetId?: string;
    queryText?: string;
  }): Promise<void> => {
    try {
      await api.post('/home/discovery-events', {
        ...payload,
        anonymousSessionId: getAnonymousSessionId(),
      });
    } catch {
      // Non-blocking discovery analytics
    }
  },
};

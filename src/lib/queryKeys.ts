import type { HomePeriod } from '../services/homeService';

export const queryKeys = {
  catalog: {
    series: ['catalog', 'series'] as const,
    books: ['catalog', 'books'] as const,
    chapters: ['catalog', 'chapters'] as const,
    discovery: ['catalog', 'discovery'] as const,
  },
  home: {
    featuredSeries: ['home', 'featured-series'] as const,
    trending: (period: HomePeriod, limit: number) =>
      ['home', 'trending', period, limit] as const,
    latestUpdates: (limit: number, page: number) =>
      ['home', 'latest-updates', limit, page] as const,
    mostReviewed: (period: HomePeriod, limit: number) =>
      ['home', 'most-reviewed', period, limit] as const,
    topRated: (limit: number, minReviews: number) =>
      ['home', 'top-rated', limit, minReviews] as const,
    comingSoon: (limit: number) => ['home', 'coming-soon', limit] as const,
    popularBl: (limit: number) => ['home', 'popular-bl', limit] as const,
    slowBurn: (limit: number) => ['home', 'slow-burn', limit] as const,
    mostBookmarked: (limit: number) =>
      ['home', 'most-bookmarked', limit] as const,
    hiddenGems: (limit: number) => ['home', 'hidden-gems', limit] as const,
  },
  user: {
    continueReading: (userId: string, limit: number) =>
      ['user', userId, 'reading-progress', limit] as const,
    unreadCount: (userId: string) =>
      ['user', userId, 'notifications', 'unread-count'] as const,
  },
  wallet: {
    balance: (userId: string) => ['wallet', userId, 'balance'] as const,
    transactions: (userId: string) =>
      ['wallet', userId, 'transactions'] as const,
    packages: (userId: string) => ['wallet', userId, 'packages'] as const,
    unlocks: (userId: string) => ['wallet', userId, 'unlocks'] as const,
    bookPurchases: (userId: string) =>
      ['wallet', userId, 'book-purchases'] as const,
  },
} as const;

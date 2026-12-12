import api from './api';

export type BookReadingStatusType =
  | 'WANT_TO_READ'
  | 'CURRENTLY_READING'
  | 'COMPLETED'
  | 'ON_HOLD'
  | 'DROPPED';

export interface BookmarkItem {
  id: string;
  targetType: 'BOOK' | 'SERIES';
  bookId: string | null;
  seriesId: string | null;
  title: string;
  slug: string;
  coverUrl: string | null;
  createdAt: string;
}

export interface LibraryEntry {
  bookId: string;
  slug: string;
  title: string;
  seriesId: string | null;
  coverUrl: string | null;
  bookmarkId: string | null;
  isBookmarked: boolean;
  readingStatus: BookReadingStatusType | null;
  progressPercent: number;
  lastReadAt: string | null;
}

export interface FollowedSeriesItem {
  id: string;
  seriesId: string;
  name: string;
  slug: string;
  status: string;
  coverUrl: string | null;
  followedAt: string;
}

export interface AppNotificationItem {
  id: string;
  type: 'NEW_CHAPTER' | 'SERIES_COMPLETED' | 'NEW_RELEASE';
  title: string;
  message: string;
  targetType: 'BOOK' | 'CHAPTER' | 'SERIES';
  targetId: string;
  bookId: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationPreferences {
  newChapter: boolean;
  seriesCompleted: boolean;
  newRelease: boolean;
}

export const libraryService = {
  addBookmark: async (payload: { bookId?: string; seriesId?: string }) => {
    const res = await api.post('/library/bookmarks', payload);
    return res.data;
  },

  removeBookmark: async (bookmarkId: string) => {
    const res = await api.delete(`/library/bookmarks/${encodeURIComponent(bookmarkId)}`);
    return res.data;
  },

  getBookmarks: async (): Promise<BookmarkItem[]> => {
    const res = await api.get<{ data: BookmarkItem[] }>('/library/bookmarks');
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  setBookStatus: async (bookId: string, status: BookReadingStatusType) => {
    const res = await api.patch(`/library/books/${encodeURIComponent(bookId)}/status`, {
      status,
    });
    return res.data;
  },

  getLibrary: async (params?: {
    tab?: string;
    search?: string;
    genreId?: string;
    sort?: 'recently_added' | 'recently_read';
    page?: number;
    limit?: number;
  }): Promise<{
    data: LibraryEntry[];
    followingCount: number;
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> => {
    const res = await api.get('/library', { params });
    return res.data;
  },

  getFollowing: async (): Promise<FollowedSeriesItem[]> => {
    const res = await api.get<{ data: FollowedSeriesItem[] }>('/library/following');
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  followSeries: async (seriesId: string) => {
    const res = await api.post(`/library/following/${encodeURIComponent(seriesId)}`);
    return res.data;
  },

  unfollowSeries: async (seriesId: string) => {
    const res = await api.delete(`/library/following/${encodeURIComponent(seriesId)}`);
    return res.data;
  },

  getNotifications: async (limit = 30): Promise<AppNotificationItem[]> => {
    const res = await api.get<{ data: AppNotificationItem[] }>('/notifications', {
      params: { limit },
    });
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  getUnreadCount: async (): Promise<number> => {
    const res = await api.get<{ count: number }>('/notifications/unread-count');
    return Number(res.data?.count ?? 0);
  },

  markNotificationRead: async (id: string) => {
    const res = await api.patch(`/notifications/${encodeURIComponent(id)}/read`);
    return res.data;
  },

  markAllNotificationsRead: async () => {
    const res = await api.patch('/notifications/read-all');
    return res.data;
  },

  getNotificationPreferences: async (): Promise<NotificationPreferences> => {
    const res = await api.get<NotificationPreferences>('/notifications/preferences');
    return res.data;
  },

  updateNotificationPreferences: async (
    prefs: Partial<NotificationPreferences>,
  ): Promise<NotificationPreferences> => {
    const res = await api.patch<NotificationPreferences>('/notifications/preferences', prefs);
    return res.data;
  },
};

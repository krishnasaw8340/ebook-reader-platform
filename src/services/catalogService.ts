import api from './api';

export interface CatalogLanguage {
  id: string;
  name: string;
  code: string;
}

export interface CatalogCategory {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
}

export interface CatalogGenre {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  isActive?: boolean;
  displayOrder?: number;
}

export interface CatalogTag {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  tagType?: 'TROPE' | 'MOOD' | 'GENERAL';
  isActive?: boolean;
  displayOrder?: number;
}

export type DiscoveryCategoryType = 'GENRE' | 'TROPE' | 'MOOD' | 'GENERAL';

export interface DiscoveryCategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  type: DiscoveryCategoryType;
  isActive: boolean;
  displayOrder: number;
  publishedChapterCount: number;
  publishedBookCount: number;
}

export interface DiscoveryCategoriesResponse {
  genres: DiscoveryCategoryItem[];
  tropes: DiscoveryCategoryItem[];
  moods: DiscoveryCategoryItem[];
}

export interface CatalogMetadata {
  languages: CatalogLanguage[];
  categories: CatalogCategory[];
  genres: CatalogGenre[];
  tags: CatalogTag[];
}

export const catalogService = {
  getMetadata: async (): Promise<CatalogMetadata> => {
    const res = await api.get<CatalogMetadata>('/catalog/metadata');
    return res.data;
  },
  getLanguages: async (): Promise<CatalogLanguage[]> => {
    const res = await api.get<CatalogLanguage[]>('/catalog/languages');
    return res.data;
  },
  getCategories: async (): Promise<CatalogCategory[]> => {
    const res = await api.get<CatalogCategory[]>('/catalog/categories');
    return res.data;
  },
  getGenres: async (onlyWithPublishedChapters = false): Promise<CatalogGenre[]> => {
    const res = await api.get<CatalogGenre[]>('/catalog/genres', {
      params: onlyWithPublishedChapters ? { onlyWithPublishedChapters: 'true' } : undefined,
    });
    return res.data;
  },
  getTags: async (onlyWithPublishedChapters = false): Promise<CatalogTag[]> => {
    const res = await api.get<CatalogTag[]>('/catalog/tags', {
      params: onlyWithPublishedChapters ? { onlyWithPublishedChapters: 'true' } : undefined,
    });
    return res.data;
  },
  getDiscoveryCategories: async (): Promise<DiscoveryCategoriesResponse> => {
    const res = await api.get<DiscoveryCategoriesResponse>('/catalog/discovery');
    return {
      genres: Array.isArray(res.data?.genres) ? res.data.genres : [],
      tropes: Array.isArray(res.data?.tropes) ? res.data.tropes : [],
      moods: Array.isArray(res.data?.moods) ? res.data.moods : [],
    };
  },

  // Admin Category & Chapter Assignment APIs
  adminListCategories: async (): Promise<DiscoveryCategoryItem[]> => {
    const res = await api.get<DiscoveryCategoryItem[]>('/admin/catalog/categories');
    return Array.isArray(res.data) ? res.data : [];
  },
  adminCreateCategory: async (payload: {
    name: string;
    type: DiscoveryCategoryType;
    description?: string;
    isActive?: boolean;
    displayOrder?: number;
  }): Promise<DiscoveryCategoryItem> => {
    const res = await api.post<DiscoveryCategoryItem>('/admin/catalog/categories', payload);
    return res.data;
  },
  adminUpdateCategory: async (
    kind: 'GENRE' | 'TAG',
    id: string,
    payload: {
      name?: string;
      description?: string;
      isActive?: boolean;
      displayOrder?: number;
      tagType?: 'TROPE' | 'MOOD' | 'GENERAL';
    },
  ): Promise<DiscoveryCategoryItem> => {
    const res = await api.patch<DiscoveryCategoryItem>(`/admin/catalog/categories/${kind}/${id}`, payload);
    return res.data;
  },
  adminGetChapterAssignments: async (
    chapterId: string,
  ): Promise<{ chapterId: string; genreIds: string[]; tagIds: string[] }> => {
    const res = await api.get<{ chapterId: string; genreIds: string[]; tagIds: string[] }>(
      `/admin/catalog/chapters/${chapterId}/assignments`,
    );
    return res.data;
  },
  adminSetChapterAssignments: async (
    chapterId: string,
    payload: { genreIds?: string[]; tagIds?: string[] },
  ): Promise<{ chapterId: string; genreIds: string[]; tagIds: string[] }> => {
    const res = await api.put<{ chapterId: string; genreIds: string[]; tagIds: string[] }>(
      `/admin/catalog/chapters/${chapterId}/assignments`,
      payload,
    );
    return res.data;
  },
};

export default catalogService;

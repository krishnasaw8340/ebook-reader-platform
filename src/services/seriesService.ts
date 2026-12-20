import { api } from './api';
import { mapBookFromApi } from './bookService';
import type {
    Book,
    BookSeries,
    CreateSeriesPayload,
    UpdateSeriesPayload,
    QuerySeriesParams,
    PaginatedSeriesResponse,
    SeriesStatus,
} from '../types';

const LS_SERIES = 'ky_book_series';

/**
 * Standard slug generator matching backend slug generation logic
 */
export const generateSlug = (text: string): string => {
    return text
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '');
};

/**
 * Normalizes backend series entity into frontend BookSeries with backward compatibility
 */
export const mapSeriesFromApi = (item: any): BookSeries => {
    const name = item.name || item.title || 'Untitled Series';
    const createdAt = item.createdAt || item.created_at || new Date().toISOString();
    const updatedAt = item.updatedAt || item.updated_at;
    const primaryBookCover = item.books?.[0]?.coverUrl || item.books?.[0]?.cover_image || item.books?.[0]?.coverImage || null;
    const coverImage = item.cover_image || item.coverImage || item.coverUrl || item.mediaAssets?.[0]?.url || primaryBookCover || null;

    return {
        id: item.id,
        name,
        title: name,
        slug: item.slug || generateSlug(name),
        description: item.description ?? null,
        cover_image: coverImage,
        coverThumbnailUrl: item.coverThumbnailUrl || item.books?.[0]?.coverThumbnailUrl || null,
        status: (item.status as SeriesStatus) || 'DRAFT',
        bookCount: item.bookCount !== undefined ? Number(item.bookCount) : undefined,
        chapterCount: item.chapterCount !== undefined ? Number(item.chapterCount) : undefined,
        created_at: createdAt,
        updated_at: updatedAt,
        createdAt,
        updatedAt,
        volumes: item.volumes || [],
    };
};

/**
 * Helper to retrieve cached series from localStorage if backend is unreachable
 */
const getFallbackSeries = (_search?: string): BookSeries[] => {
    return [];
};

const saveFallbackSeries = (_list: BookSeries[]) => {
    // No-op: only database data is maintained
};

/**
 * Frontend Series Service integrating backend /series endpoints
 * - POST   /series       (Admin only, JWT authenticated)
 * - GET    /series       (Public / Authenticated with visibility scoping)
 * - GET    /series/:id   (Public / Authenticated by UUID or slug)
 * - PATCH  /series/:id   (Admin only, JWT authenticated)
 * - DELETE /series/:id   (Admin only, JWT authenticated)
 */
export const seriesService = {
    /**
     * GET /series
     * Lists series with search, status filtering, and pagination
     */
    getAll: async (params?: QuerySeriesParams | string): Promise<BookSeries[]> => {
        const query: QuerySeriesParams = typeof params === 'string' ? { search: params } : params || {};

        try {
            const res = await api.get<PaginatedSeriesResponse | BookSeries[]>('/series', {
                params: {
                    search: query.search || undefined,
                    status: query.status || undefined,
                    page: query.page || 1,
                    limit: query.limit || 50,
                    sortBy: query.sortBy || 'createdAt',
                    sortOrder: query.sortOrder || 'DESC',
                },
            });

            // Backend returns { data: [...], meta: {...} }
            const rawList = Array.isArray(res.data)
                ? res.data
                : (res.data && Array.isArray((res.data as any).data))
                ? (res.data as any).data
                : [];

            return rawList.map(mapSeriesFromApi);
        } catch (error) {
            console.warn('[seriesService.getAll] API request failed:', error);
            return [];
        }
    },

    /**
     * GET /series with full pagination metadata
     */
    getPaginated: async (params?: QuerySeriesParams): Promise<PaginatedSeriesResponse> => {
        const query = params || {};
        try {
            const res = await api.get<PaginatedSeriesResponse>('/series', {
                params: {
                    search: query.search || undefined,
                    status: query.status || undefined,
                    page: query.page || 1,
                    limit: query.limit || 20,
                    sortBy: query.sortBy || 'createdAt',
                    sortOrder: query.sortOrder || 'DESC',
                },
            });

            const rawList = Array.isArray(res.data?.data) ? res.data.data : [];
            return {
                data: rawList.map(mapSeriesFromApi),
                meta: res.data.meta || {
                    total: rawList.length,
                    page: query.page || 1,
                    limit: query.limit || 20,
                    totalPages: 1,
                    hasNextPage: false,
                    hasPrevPage: false,
                },
            };
        } catch (error) {
            console.warn('[seriesService.getPaginated] API request failed:', error);
            return {
                data: [],
                meta: {
                    total: 0,
                    page: 1,
                    limit: 20,
                    totalPages: 0,
                    hasNextPage: false,
                    hasPrevPage: false,
                },
            };
        }
    },

    /**
     * GET /series/:id
     * Resolves series by UUID or unique URL slug
     */
    getById: async (idOrSlug: string): Promise<BookSeries | undefined> => {
        try {
            const res = await api.get<any>(`/series/${encodeURIComponent(idOrSlug)}`);
            return mapSeriesFromApi(res.data);
        } catch (error) {
            console.warn(`[seriesService.getById] Series "${idOrSlug}" not found:`, error);
            return undefined;
        }
    },

    /**
     * POST /series (ADMIN)
     * Creates a new franchise series
     */
    create: async (data: CreateSeriesPayload | { title: string; description?: string; cover_image?: string; status?: SeriesStatus; slug?: string }): Promise<BookSeries> => {
        const name = ('name' in data && data.name) ? data.name : ('title' in data ? data.title : '');
        const slug = data.slug ? data.slug.trim().toLowerCase() : (name ? generateSlug(name) : undefined);

        const payload: CreateSeriesPayload = {
            name: name.trim(),
            slug: slug || undefined,
            description: data.description ? data.description.trim() : undefined,
            status: data.status || 'DRAFT',
        };

        const res = await api.post<any>('/series', payload);
        return mapSeriesFromApi(res.data);
    },

    /**
     * PATCH /series/:id (ADMIN)
     * Updates series details by UUID or slug
     */
    update: async (
        idOrSlug: string,
        data: UpdateSeriesPayload | Partial<BookSeries>
    ): Promise<BookSeries> => {
        const name = data.name !== undefined ? data.name : (data as any).title;
        const payload: UpdateSeriesPayload = {};

        if (name !== undefined) {
            payload.name = typeof name === 'string' ? name.trim() : name;
        }
        if (data.slug !== undefined) {
            payload.slug = data.slug.trim().toLowerCase();
        }
        if (data.description !== undefined) {
            payload.description = data.description ? data.description.trim() : undefined;
        }
        if (data.status !== undefined) {
            payload.status = data.status;
        }

        const res = await api.patch<any>(`/series/${encodeURIComponent(idOrSlug)}`, payload);
        return mapSeriesFromApi(res.data);
    },

    /**
     * DELETE /series/:id (ADMIN)
     * Soft-deletes a series by UUID or slug
     */
    delete: async (idOrSlug: string): Promise<{ message: string; id: string }> => {
        const res = await api.delete<{ message: string; id: string }>(`/series/${encodeURIComponent(idOrSlug)}`);
        return res.data || { message: 'Series deleted successfully', id: idOrSlug };
    },

    /**
     * POST /series/:id/cover/upload-url (ADMIN)
     */
    getCoverUploadUrl: async (
        idOrSlug: string,
        payload: { fileName: string; fileSize: number; contentType: string },
    ): Promise<{
        seriesId: string;
        objectKey: string;
        uploadUrl: string;
        contentType: string;
        expiresIn: number;
    }> => {
        const res = await api.post(`/series/${encodeURIComponent(idOrSlug)}/cover/upload-url`, payload);
        return res.data;
    },

    /**
     * Direct PUT to R2 presigned URL without Authorization header.
     */
    uploadCoverToS3: async (
        uploadUrl: string,
        file: File,
        contentType: string,
    ): Promise<void> => {
        await new Promise<void>((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('PUT', uploadUrl, true);
            xhr.setRequestHeader('Content-Type', contentType);
            xhr.onload = () => {
                if (xhr.status >= 200 && xhr.status < 300) resolve();
                else reject(new Error(`Series cover upload failed (${xhr.status})`));
            };
            xhr.onerror = () => reject(new Error('Network error during series cover upload.'));
            xhr.send(file);
        });
    },

    /**
     * POST /series/:id/cover/complete (ADMIN)
     */
    completeCoverUpload: async (
        idOrSlug: string,
        payload: { objectKey: string; fileName: string },
    ): Promise<BookSeries> => {
        const res = await api.post<any>(`/series/${encodeURIComponent(idOrSlug)}/cover/complete`, payload);
        return mapSeriesFromApi(res.data);
    },

    /**
     * Convenience helper: upload a File directly to R2 for a Series.
     */
    uploadCoverFile: async (idOrSlug: string, file: File): Promise<BookSeries> => {
        const contentType = file.type && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type.toLowerCase())
            ? file.type.toLowerCase()
            : /\.png$/i.test(file.name)
                ? 'image/png'
                : /\.webp$/i.test(file.name)
                    ? 'image/webp'
                    : 'image/jpeg';

        const contract = await seriesService.getCoverUploadUrl(idOrSlug, {
            fileName: file.name,
            fileSize: file.size,
            contentType,
        });
        await seriesService.uploadCoverToS3(contract.uploadUrl, file, contract.contentType);
        return seriesService.completeCoverUpload(idOrSlug, {
            objectKey: contract.objectKey,
            fileName: file.name,
        });
    },

    /**
     * GET /series/:id/books
     * Fetches a series along with its published books and chapter counts.
     */
    getBooksBySeries: async (
        idOrSlug: string,
    ): Promise<{ series: BookSeries; books: Array<Book & { chapterCount: number }> }> => {
        const res = await api.get<{ series: any; data: any[] }>(
            `/series/${encodeURIComponent(idOrSlug)}/books`,
        );
        const series = mapSeriesFromApi(res.data.series);
        const books = (res.data.data || []).map((item: any) => ({
            ...mapBookFromApi(item),
            chapterCount: Number(item.chapterCount ?? 0),
        }));
        return { series, books };
    },

    /**
     * PATCH /series/:id/status (ADMIN)
     */
    updateStatus: async (
        idOrSlug: string,
        status: SeriesStatus,
    ): Promise<BookSeries> => {
        const res = await api.patch<any>(
            `/series/${encodeURIComponent(idOrSlug)}/status`,
            { status },
        );
        return mapSeriesFromApi(res.data);
    },

    /**
     * Toggle Series Status helper
     */
    toggleStatus: async (idOrSlug: string): Promise<BookSeries> => {
        const current = await seriesService.getById(idOrSlug);
        if (!current) throw new Error('Series not found');

        const nextStatus: SeriesStatus =
            current.status === 'ONGOING'
                ? 'COMPLETED'
                : current.status === 'COMPLETED'
                ? 'HIATUS'
                : current.status === 'DRAFT'
                ? 'PUBLISHED'
                : 'ONGOING';

        return seriesService.update(idOrSlug, { status: nextStatus });
    },

    /**
     * GET /series/trending?period=today|week|month|all&limit=10
     */
    getTrending: async (
        period: 'today' | 'week' | 'month' | 'all' = 'week',
        limit = 10,
    ): Promise<Array<BookSeries & { viewCount: number }>> => {
        try {
            const res = await api.get<{ data: any[]; period: string }>('/series/trending', {
                params: { period, limit },
            });
            const list = Array.isArray(res.data?.data) ? res.data.data : [];
            return list.map((item) => ({
                ...mapSeriesFromApi(item),
                viewCount: Number(item.viewCount ?? 0),
            }));
        } catch (error) {
            console.warn('[seriesService.getTrending] failed:', error);
            return [];
        }
    },

    /**
     * GET /series/most-reviewed?period=today|week|month|all&limit=10
     */
    getMostReviewed: async (
        period: 'today' | 'week' | 'month' | 'all' = 'all',
        limit = 10,
    ): Promise<Array<BookSeries & { reviewCount: number; averageRating: number }>> => {
        try {
            const res = await api.get<{ data: any[]; period: string }>('/series/most-reviewed', {
                params: { period, limit },
            });
            const list = Array.isArray(res.data?.data) ? res.data.data : [];
            return list.map((item) => ({
                ...mapSeriesFromApi(item),
                reviewCount: Number(item.reviewCount ?? 0),
                averageRating: Number(item.averageRating ?? 0),
            }));
        } catch (error) {
            console.warn('[seriesService.getMostReviewed] failed:', error);
            return [];
        }
    },

    /**
     * POST /series/views
     */
    recordView: async (payload: {
        targetType: 'SERIES' | 'BOOK' | 'CHAPTER';
        seriesId?: string;
        bookId?: string;
        chapterId?: string;
    }): Promise<void> => {
        try {
            await api.post('/series/views', payload);
        } catch {
            // Non-blocking analytics
        }
    },

    /**
     * GET /series/:id/reviews
     */
    getReviews: async (idOrSlug: string): Promise<{
        seriesId: string;
        averageRating: number;
        reviewCount: number;
        reviews: Array<{ id: string; rating: number; comment: string | null; createdAt: string }>;
    }> => {
        const res = await api.get<any>(`/series/${encodeURIComponent(idOrSlug)}/reviews`);
        return res.data;
    },

    /**
     * POST /series/:id/reviews
     */
    submitReview: async (
        idOrSlug: string,
        rating: number,
        comment?: string,
    ): Promise<{ id: string; seriesId: string; rating: number; comment: string | null; createdAt: string }> => {
        const res = await api.post<any>(`/series/${encodeURIComponent(idOrSlug)}/reviews`, {
            rating,
            comment,
        });
        return res.data;
    },
};

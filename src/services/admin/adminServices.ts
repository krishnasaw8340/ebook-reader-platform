import { api } from '../api';
import { seriesService } from '../seriesService';
import { volumeService } from '../volumeService';
import { bookService } from '../bookService';
import { chapterService } from '../chapterService';
import type {
    Book,
    BookSeries,
    Volume,
    Chapter,
    User,
    CoinPackage,
    UploadJob,
} from '../../types';

// Local storage keys
const LS_SERIES = 'ky_book_series';
const LS_VOLUMES = 'ky_volumes';
const LS_BOOKS = 'ky_books';
const LS_CHAPTERS = 'ky_chapters';
const LS_USERS = 'ky_admin_users';
const LS_PACKAGES = 'ky_coin_packages';
const LS_UPLOADS = 'ky_upload_jobs';

const getFromLS = <T>(key: string, fallback: T): T => {
    if (typeof window === 'undefined') return fallback;
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : fallback;
};

const saveToLS = <T>(key: string, data: T) => {
    if (typeof window !== 'undefined') {
        localStorage.setItem(key, JSON.stringify(data));
    }
};

// ==========================================
// 1. DASHBOARD SERVICE
// ==========================================
export interface DashboardRecentBook {
    id: string;
    title: string;
    seriesTitle: string;
    coverImage: string | null;
    status: string;
    pricingModel: string;
    chapterCount: number;
    updatedAt: string;
}

export interface DashboardRecentUpload {
    id: string;
    fileName: string;
    bookTitle: string;
    status: string;
    progress: number;
    stage: string;
    startedAt: string;
}

export interface DashboardRecentChapter {
    id: string;
    chapterNo: number;
    title: string;
    bookTitle: string;
    accessType: string;
    coinCost: number;
    updatedAt: string;
}

export interface DashboardStats {
    totalSeries: number;
    totalVolumes: number;
    totalBooks: number;
    totalChapters: number;
    totalPages: number;
    publishedBooks: number;
    draftBooks: number;
    processingUploads: number;
    failedUploads: number;
    recentBooks: DashboardRecentBook[];
    recentUploads: DashboardRecentUpload[];
    recentlyUpdatedChapters: DashboardRecentChapter[];
}

export const adminDashboardService = {
    getStats: async (): Promise<DashboardStats> => {
        try {
            const res = await api.get<DashboardStats>('/admin/dashboard/stats');
            return res.data;
        } catch {
            return {
                totalSeries: 0,
                totalVolumes: 0,
                totalBooks: 0,
                totalChapters: 0,
                totalPages: 0,
                publishedBooks: 0,
                draftBooks: 0,
                processingUploads: 0,
                failedUploads: 0,
                recentBooks: [],
                recentUploads: [],
                recentlyUpdatedChapters: []
            };
        }
    }
};

// ==========================================
// 2. SERIES SERVICE (Centralized Backend Integration)
// ==========================================
export const adminSeriesService = seriesService;
export { seriesService };

// ==========================================
// 3. VOLUME SERVICE (DECOUPLED FROM BOOKS)
// ==========================================
export const adminVolumeService = volumeService;
export { volumeService };

// ==========================================
// 4. BOOK SERVICE (FULL CATALOG WORKSPACE)
// ==========================================
export interface BookFilterParams {
    seriesId?: string;
    volumeId?: string;
    authorId?: string;
    artistId?: string;
    languageId?: string;
    categoryId?: string;
    genreId?: string;
    tagId?: string;
    status?: string;
    language?: string;
    category?: string;
    pricingModel?: string;
    isPremium?: boolean;
    search?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc' | 'ASC' | 'DESC';
    page?: number;
    limit?: number;
}

export const adminBookService = bookService;
export { bookService };

// ==========================================
// 5. CHAPTER SERVICE
// ==========================================
export const adminChapterService = chapterService;
export { chapterService };

// Page service removed for V1 (Chapter-PDF architecture)

// ==========================================
// 7. COMPLETE BOOK PACKAGE UPLOAD SERVICE
// ==========================================
export interface CreateUploadJobPayload {
    file: { name: string; size: number };
    seriesId: string;
    seriesTitle: string;
    volumeId?: string | null;
    volumeTitle?: string | null;
    bookTitle: string;
    language: string;
}

export const adminUploadService = {
    getAllJobs: async (): Promise<UploadJob[]> => {
        try {
            const res = await api.get<UploadJob[]>('/admin/uploads');
            return res.data;
        } catch {
            return getFromLS<UploadJob[]>(LS_UPLOADS, []);
        }
    },

    getJobById: async (id: string): Promise<UploadJob | undefined> => {
        try {
            const res = await api.get<UploadJob>(`/admin/uploads/${id}`);
            return res.data;
        } catch {
            const jobs = getFromLS<UploadJob[]>(LS_UPLOADS, []);
            return jobs.find(j => j.id === id);
        }
    },

    createJob: async (payload: CreateUploadJobPayload): Promise<UploadJob> => {
        try {
            const res = await api.post<UploadJob>('/admin/uploads', payload);
            return res.data;
        } catch {
            const jobs = getFromLS<UploadJob[]>(LS_UPLOADS, []);
            const newJob: UploadJob = {
                id: `job-${Date.now()}`,
                file_name: payload.file.name,
                file_size: payload.file.size,
                series_id: payload.seriesId,
                series_title: payload.seriesTitle,
                volume_id: payload.volumeId || null,
                volume_title: payload.volumeTitle || null,
                book_title: payload.bookTitle,
                status: 'UPLOADED',
                progress: 15,
                stage: 'Uploading',
                chapters_detected: 0,
                pdf_pages_detected: 0,
                started_at: new Date().toISOString(),
                warnings: [],
                detected_structure: {
                    series_title: payload.seriesTitle,
                    volume_title: payload.volumeTitle || null,
                    book_title: payload.bookTitle,
                    chapters: []
                }
            };
            const updated = [newJob, ...jobs];
            saveToLS(LS_UPLOADS, updated);
            return newJob;
        }
    },

    updateJob: async (id: string, partial: Partial<UploadJob>): Promise<UploadJob> => {
        const jobs = getFromLS<UploadJob[]>(LS_UPLOADS, []);
        let target: UploadJob | undefined;
        const updated = jobs.map(j => {
            if (j.id === id) {
                target = { ...j, ...partial };
                return target;
            }
            return j;
        });
        saveToLS(LS_UPLOADS, updated);
        if (!target) throw new Error('Job not found');
        return target;
    },

    retryJob: async (jobId: string): Promise<UploadJob> => {
        return adminUploadService.updateJob(jobId, {
            status: 'PROCESSING',
            progress: 25,
            stage: 'Extracting',
            error: null
        });
    },

    publishJob: async (jobId: string): Promise<Book> => {
        const job = await adminUploadService.getJobById(jobId);
        if (!job) throw new Error('Job not found');

        // Create actual book from package
        const newBook = await adminBookService.create({
            series_id: job.series_id,
            volume_id: job.volume_id,
            title: job.book_title || 'Uploaded Book',
            summary: `Automated ingest from ${job.file_name}`,
            coin_price: 0,
            status: 'PUBLISHED',
            chapter_count: job.chapters_detected || 0,
            pricing_model: 'FREE'
        });

        // Mark job as published
        await adminUploadService.updateJob(jobId, {
            status: 'PUBLISHED',
            completed_at: new Date().toISOString()
        });

        return newBook;
    }
};

// ==========================================
// 8. USER MANAGEMENT SERVICE
// ==========================================
export type AdminUserRoleType = 'SUPER_ADMIN' | 'ADMIN' | 'USER';
export type AdminUserStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
export type AdminUserSortBy = 'createdAt' | 'lastActiveAt' | 'lastLoginAt' | 'fullName';

export interface AdminUserRow {
    id: string;
    email: string;
    username: string | null;
    fullName: string;
    avatarUrl: string | null;
    isEmailVerified: boolean;
    status: AdminUserStatus;
    roles: AdminUserRoleType[];
    createdAt: string;
    updatedAt: string;
    lastLoginAt: string | null;
    lastActiveAt: string | null;
    suspendedAt: string | null;
    suspendedReason: string | null;
    suspendedBy: string | null;
}

export interface AdminUserStats {
    totalUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    inactiveUsers: number;
    administrators: number;
    newUsersLast30Days: number;
}

export interface AdminRoleOption {
    id: string;
    name: AdminUserRoleType;
    description: string | null;
}

export interface AdminUsersListParams {
    search?: string;
    status?: AdminUserStatus | '';
    role?: AdminUserRoleType | '';
    sortBy?: AdminUserSortBy;
    sortOrder?: 'ASC' | 'DESC';
    page?: number;
    limit?: number;
}

export interface AdminUsersListResponse {
    data: AdminUserRow[];
    meta: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNextPage: boolean;
        hasPrevPage: boolean;
    };
}

export interface AdminAuditLogItem {
    id: string;
    action: string;
    previousValue: Record<string, unknown> | null;
    newValue: Record<string, unknown> | null;
    reason: string | null;
    actor: {
        id: string;
        email: string;
        fullName: string;
    } | null;
    createdAt: string;
}

export interface AdminUserDetailsResponse {
    user: AdminUserRow;
    wallet: {
        balance: number;
        transactionCount: number;
        totalCredits: number;
        totalDebits: number;
    };
    purchasedBooks: Array<{
        id: string;
        bookId: string;
        title: string;
        slug: string;
        coinsPaid: number;
        purchasedAt: string;
    }>;
    readingProgress: Array<{
        id: string;
        bookId: string;
        bookTitle: string;
        bookSlug: string;
        chapterId: string | null;
        progressPercent: number;
        lastPdfPage: number | null;
        updatedAt: string;
    }>;
    recentAuditLogs: AdminAuditLogItem[];
}

export interface AdminUserActivityResponse {
    auditLogs: AdminAuditLogItem[];
    coinTransactions: Array<{
        id: string;
        type: string;
        amount: number;
        balanceAfter: number;
        createdAt: string;
    }>;
    bookPurchases: Array<{
        id: string;
        bookId: string;
        bookTitle: string;
        coinsPaid: number;
        purchasedAt: string;
    }>;
    readingProgress: Array<{
        id: string;
        bookId: string;
        chapterId: string | null;
        progressPercent: number;
        updatedAt: string;
    }>;
}

export interface AdminUpdateUserPayload {
    fullName?: string;
    username?: string;
}

export interface AdminChangeRolePayload {
    roles?: AdminUserRoleType[];
    role?: AdminUserRoleType;
    reason?: string;
}

export interface AdminUpdateStatusPayload {
    status: AdminUserStatus;
    reason?: string;
}

export const adminUserService = {
    getStats: async (): Promise<AdminUserStats> => {
        const res = await api.get<AdminUserStats>('/admin/users/stats');
        return res.data;
    },

    getRoles: async (): Promise<AdminRoleOption[]> => {
        const res = await api.get<AdminRoleOption[]>('/admin/users/roles');
        return res.data;
    },

    getAll: async (params?: AdminUsersListParams): Promise<AdminUsersListResponse> => {
        const cleanedParams: Record<string, string | number> = {};
        if (params?.search?.trim()) cleanedParams.search = params.search.trim();
        if (params?.status) cleanedParams.status = params.status;
        if (params?.role) cleanedParams.role = params.role;
        if (params?.sortBy) cleanedParams.sortBy = params.sortBy;
        if (params?.sortOrder) cleanedParams.sortOrder = params.sortOrder;
        if (params?.page) cleanedParams.page = params.page;
        if (params?.limit) cleanedParams.limit = params.limit;

        const res = await api.get<AdminUsersListResponse>('/admin/users', { params: cleanedParams });
        return res.data;
    },

    getById: async (userId: string): Promise<AdminUserDetailsResponse> => {
        const res = await api.get<AdminUserDetailsResponse>(`/admin/users/${userId}`);
        return res.data;
    },

    getActivity: async (userId: string): Promise<AdminUserActivityResponse> => {
        const res = await api.get<AdminUserActivityResponse>(`/admin/users/${userId}/activity`);
        return res.data;
    },

    updateProfile: async (userId: string, payload: AdminUpdateUserPayload): Promise<AdminUserRow> => {
        const res = await api.patch<AdminUserRow>(`/admin/users/${userId}`, payload);
        return res.data;
    },

    changeRole: async (userId: string, payload: AdminChangeRolePayload): Promise<AdminUserRow> => {
        const res = await api.patch<AdminUserRow>(`/admin/users/${userId}/role`, payload);
        return res.data;
    },

    updateStatus: async (userId: string, payload: AdminUpdateStatusPayload): Promise<AdminUserRow> => {
        const res = await api.patch<AdminUserRow>(`/admin/users/${userId}/status`, payload);
        return res.data;
    },
};

// ==========================================
// 9. PRICING & COIN CONFIGURATION SERVICE
// ==========================================
export const adminPricingService = {
    getCoinPackages: async (): Promise<CoinPackage[]> => {
        try {
            const res = await api.get<CoinPackage[]>('/admin/pricing/packages');
            return res.data;
        } catch {
            return getFromLS<CoinPackage[]>(LS_PACKAGES, []);
        }
    },

    updatePackage: async (id: string, payload: Partial<CoinPackage>): Promise<CoinPackage> => {
        try {
            const res = await api.put<CoinPackage>(`/admin/pricing/packages/${id}`, payload);
            return res.data;
        } catch {
            const list = getFromLS<CoinPackage[]>(LS_PACKAGES, []);
            let target: CoinPackage | undefined;
            const updated = list.map(p => {
                if (p.id === id) {
                    target = { ...p, ...payload };
                    return target;
                }
                return p;
            });
            saveToLS(LS_PACKAGES, updated);
            if (!target) throw new Error('Package not found');
            return target;
        }
    }
};

// ==========================================
// 10. DATABASE BACKUP SERVICE
// ==========================================
export type DatabaseBackupStatus = 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';

export interface DatabaseBackupRecord {
    id: string;
    filename: string;
    fileSizeBytes: number | null;
    status: DatabaseBackupStatus;
    format: string;
    databaseName: string;
    databaseVersion: string | null;
    createdBy: {
        id: string;
        email: string;
        fullName: string;
    } | null;
    createdAt: string;
    completedAt: string | null;
    durationMs: number | null;
    checksumSha256: string | null;
    errorMessage: string | null;
    storageProvider: 'LOCAL' | 'OFFSITE_PRIVATE';
    offsiteBackedUp: boolean;
    offsiteEncrypted: boolean;
    isAvailable: boolean;
}

export interface DatabaseBackupStatusResponse {
    databaseName: string;
    databaseType: string;
    databaseVersion: string | null;
    pgDumpAvailable: boolean;
    isRunning: boolean;
    activeBackup: {
        id: string;
        filename: string;
        startedAt: string;
    } | null;
    lastSuccessfulBackup: DatabaseBackupRecord | null;
    lastBackupStatus: DatabaseBackupStatus | null;
    totalSuccessfulBackups: number;
    retentionHours: number;
    offsiteConfigured: boolean;
}

function parseFilenameFromHeader(headerValue: string | undefined, fallback: string): string {
    if (!headerValue) return fallback;
    const match = headerValue.match(/filename="?([^";]+)"?/i);
    return match?.[1]?.trim() || fallback;
}

export const adminDatabaseBackupService = {
    getStatus: async (): Promise<DatabaseBackupStatusResponse> => {
        const res = await api.get<DatabaseBackupStatusResponse>('/admin/database/backups/status');
        return res.data;
    },

    list: async (): Promise<DatabaseBackupRecord[]> => {
        const res = await api.get<DatabaseBackupRecord[]>('/admin/database/backups');
        return res.data;
    },

    create: async (): Promise<DatabaseBackupRecord> => {
        const res = await api.post<DatabaseBackupRecord>('/admin/database/backups', {}, {
            timeout: 10 * 60 * 1000,
        });
        return res.data;
    },

    download: async (backupId: string, fallbackFilename: string): Promise<string> => {
        const res = await api.get<Blob>(`/admin/database/backups/${backupId}/download`, {
            responseType: 'blob',
            timeout: 10 * 60 * 1000,
        });

        const headerFilename = res.headers['x-backup-filename'] as string | undefined;
        const contentDisposition = res.headers['content-disposition'] as string | undefined;
        const filename = headerFilename || parseFilenameFromHeader(contentDisposition, fallbackFilename);

        const blobUrl = window.URL.createObjectURL(res.data);
        try {
            const link = document.createElement('a');
            link.href = blobUrl;
            link.setAttribute('download', filename);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } finally {
            window.setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
        }

        return filename;
    },
};

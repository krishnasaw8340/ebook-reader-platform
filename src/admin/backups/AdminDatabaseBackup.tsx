import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
    Database,
    Download,
    RefreshCw,
    HardDrive,
    Clock,
    CheckCircle2,
    ShieldCheck,
    AlertTriangle,
    Activity,
    Archive,
    Lock,
} from 'lucide-react';
import {
    adminDatabaseBackupService,
    type DatabaseBackupRecord,
} from '../../services/admin/adminServices';
import {
    PageHeader,
    StatCard,
    StatusBadge,
    ConfirmDialog,
    LoadingState,
    EmptyState,
    SuccessBanner,
    ErrorBanner,
} from '../components/AdminUI';
import styles from '../components/AdminUI.module.css';

function extractErrorMessage(err: unknown, fallback: string): string {
    if (!err || typeof err !== 'object') return fallback;
    const maybeAxios = err as { response?: { data?: unknown }; message?: string };
    const data = maybeAxios.response?.data;
    if (data && typeof data === 'object' && 'message' in data) {
        const msg = (data as { message?: string | string[] }).message;
        if (Array.isArray(msg) && msg.length > 0) return msg.join(', ');
        if (typeof msg === 'string' && msg.trim()) return msg;
    }
    if (typeof maybeAxios.message === 'string' && maybeAxios.message.trim()) {
        return maybeAxios.message;
    }
    return fallback;
}

function formatBytes(bytes: number | null | undefined): string {
    if (bytes === null || bytes === undefined || Number.isNaN(bytes)) return '—';
    if (bytes < 1024) return `${bytes} B`;
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    const mb = kb / 1024;
    if (mb < 1024) return `${mb.toFixed(2)} MB`;
    return `${(mb / 1024).toFixed(2)} GB`;
}

function formatDateTime(iso: string | null | undefined, emptyLabel = 'Never'): string {
    if (!iso) return emptyLabel;
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return emptyLabel;
    return date.toLocaleString();
}

function formatDuration(durationMs: number | null | undefined): string {
    if (durationMs === null || durationMs === undefined) return '—';
    if (durationMs < 1000) return `${durationMs} ms`;
    return `${(durationMs / 1000).toFixed(1)} s`;
}

function statusBadgeType(status: string | null | undefined): 'success' | 'warning' | 'danger' | 'info' {
    if (status === 'COMPLETED') return 'success';
    if (status === 'IN_PROGRESS') return 'warning';
    if (status === 'FAILED') return 'danger';
    return 'info';
}

export const AdminDatabaseBackup: React.FC = () => {
    const queryClient = useQueryClient();
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [phaseMessage, setPhaseMessage] = useState<string | null>(null);
    const [downloadingId, setDownloadingId] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const statusQuery = useQuery({
        queryKey: ['admin', 'database-backup', 'status'],
        queryFn: adminDatabaseBackupService.getStatus,
        refetchInterval: (query) => (query.state.data?.isRunning ? 3000 : false),
        staleTime: 15_000,
    });

    const historyQuery = useQuery({
        queryKey: ['admin', 'database-backup', 'list'],
        queryFn: adminDatabaseBackupService.list,
        staleTime: 15_000,
    });

    const invalidateAll = () => {
        queryClient.invalidateQueries({ queryKey: ['admin', 'database-backup'] });
    };

    const createAndDownloadMutation = useMutation({
        mutationFn: async () => {
            setErrorMessage(null);
            setSuccessMessage(null);
            setPhaseMessage('Generating and validating PostgreSQL custom-format archive (.dump)...');
            const created = await adminDatabaseBackupService.create();
            setPhaseMessage(`Archive verified (${formatBytes(created.fileSizeBytes)}). Starting browser download...`);
            setDownloadingId(created.id);
            try {
                const downloadedName = await adminDatabaseBackupService.download(created.id, created.filename);
                return { created, downloadedName };
            } finally {
                setDownloadingId(null);
            }
        },
        onSuccess: ({ created, downloadedName }) => {
            setPhaseMessage(null);
            setSuccessMessage(
                `Backup "${downloadedName}" (${formatBytes(created.fileSizeBytes)}) created, verified with pg_restore, and downloaded.`,
            );
            invalidateAll();
        },
        onError: (err) => {
            setPhaseMessage(null);
            setErrorMessage(
                extractErrorMessage(err, 'Failed to create or download database backup.'),
            );
            invalidateAll();
        },
    });

    const handleManualDownload = async (record: DatabaseBackupRecord) => {
        setErrorMessage(null);
        setSuccessMessage(null);
        setDownloadingId(record.id);
        try {
            const filename = await adminDatabaseBackupService.download(record.id, record.filename);
            setSuccessMessage(`Downloaded "${filename}".`);
        } catch (err) {
            setErrorMessage(extractErrorMessage(err, 'Failed to download backup archive.'));
            invalidateAll();
        } finally {
            setDownloadingId(null);
        }
    };

    const status = statusQuery.data;
    const backups = historyQuery.data ?? [];
    const isBusy = createAndDownloadMutation.isPending || Boolean(status?.isRunning);
    const pgToolsMissing = status ? !status.pgDumpAvailable : false;

    const currentStatusLabel = isBusy
        ? 'Backup in Progress'
        : pgToolsMissing
        ? 'Tools Missing'
        : 'Ready';

    return (
        <div>
            <PageHeader
                title="Database Backup"
                subtitle="Generate validated PostgreSQL custom-format (.dump) backups compatible with pgAdmin, DBeaver, and pg_restore, and download them securely."
                breadcrumbs={[
                    { label: 'Admin', path: '/admin/dashboard' },
                    { label: 'Database Backup' },
                ]}
                actions={
                    <>
                        <button
                            type="button"
                            className={styles.btnSecondary}
                            onClick={invalidateAll}
                            disabled={statusQuery.isFetching || historyQuery.isFetching}
                        >
                            <RefreshCw size={14} /> Refresh
                        </button>
                        <button
                            type="button"
                            className={styles.btnPrimary}
                            onClick={() => setConfirmOpen(true)}
                            disabled={isBusy || pgToolsMissing || statusQuery.isLoading}
                        >
                            <Download size={15} />
                            {isBusy ? 'Backing Up...' : 'Create & Download Backup'}
                        </button>
                    </>
                }
            />

            {successMessage && <SuccessBanner message={successMessage} />}
            {errorMessage && <ErrorBanner message={errorMessage} />}

            {pgToolsMissing && (
                <div className={styles.alertError}>
                    <AlertTriangle size={16} />
                    <span>
                        PostgreSQL client utilities (<code>pg_dump</code> / <code>pg_restore</code>) were not detected on the API server. Rebuild the API Docker image with <code>postgresql16-client</code> installed.
                    </span>
                </div>
            )}

            {phaseMessage && (
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '14px 18px',
                        borderRadius: 'var(--border-radius-sm)',
                        background: 'rgba(59, 130, 246, 0.12)',
                        border: '1px solid rgba(59, 130, 246, 0.3)',
                        color: 'var(--color-text-primary)',
                        marginBottom: '20px',
                        fontSize: '13px',
                        fontWeight: 600,
                    }}
                >
                    <div className={styles.spinner} style={{ width: '18px', height: '18px', borderWidth: '2px', flexShrink: 0 }} />
                    <span>{phaseMessage}</span>
                </div>
            )}

            {statusQuery.isError && (
                <ErrorBanner
                    message={`Unable to load database status: ${extractErrorMessage(statusQuery.error, 'Request failed')}`}
                />
            )}

            {/* Overview Cards */}
            <div className={styles.statGrid}>
                <StatCard
                    title="Database"
                    value={statusQuery.isLoading ? '—' : status?.databaseName || '—'}
                    icon={<Database size={18} />}
                    subtitle={
                        status
                            ? `${status.databaseType}${status.databaseVersion ? ` · ${status.databaseVersion.replace(/^PostgreSQL\s+/i, 'v')}` : ''}`
                            : 'Loading version...'
                    }
                />
                <StatCard
                    title="Current Status"
                    value={statusQuery.isLoading ? '—' : currentStatusLabel}
                    icon={<Activity size={18} />}
                    trendColor={isBusy ? '#f39c12' : pgToolsMissing ? '#ef4444' : '#2ecc71'}
                    subtitle={
                        status?.lastBackupStatus
                            ? `Last run: ${status.lastBackupStatus}`
                            : 'No backup runs recorded yet'
                    }
                />
                <StatCard
                    title="Last Successful Backup"
                    value={
                        statusQuery.isLoading
                            ? '—'
                            : status?.lastSuccessfulBackup
                            ? formatBytes(status.lastSuccessfulBackup.fileSizeBytes)
                            : 'None'
                    }
                    icon={<HardDrive size={18} />}
                    trendColor="#3b82f6"
                    subtitle={
                        status?.lastSuccessfulBackup
                            ? formatDateTime(status.lastSuccessfulBackup.completedAt || status.lastSuccessfulBackup.createdAt)
                            : 'No completed backups'
                    }
                />
                <StatCard
                    title="Total Successful"
                    value={statusQuery.isLoading ? '—' : (status?.totalSuccessfulBackups ?? 0).toLocaleString()}
                    icon={<Archive size={18} />}
                    trendColor="#a855f7"
                    subtitle={
                        status
                            ? `Retention: ${status.retentionHours}h local`
                            : 'Local retention active'
                    }
                />
            </div>

            {/* Compatibility & Security Info */}
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                    gap: '14px',
                    marginBottom: '20px',
                }}
            >
                <div
                    style={{
                        background: 'var(--color-surface)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--border-radius-sm)',
                        padding: '14px 16px',
                        fontSize: '12px',
                        color: 'var(--color-text-secondary)',
                        display: 'flex',
                        gap: '10px',
                        alignItems: 'flex-start',
                    }}
                >
                    <ShieldCheck size={18} color="#2ecc71" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div>
                        <div style={{ fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '2px' }}>
                            pgAdmin, DBeaver &amp; pg_restore Compatible
                        </div>
                        <div>
                            Backups use PostgreSQL custom archive format (<code>pg_dump -Fc</code>) including all schemas, tables, data, indexes, constraints, and sequences, validated via <code>pg_restore -l</code>.
                        </div>
                    </div>
                </div>
                <div
                    style={{
                        background: 'var(--color-surface)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--border-radius-sm)',
                        padding: '14px 16px',
                        fontSize: '12px',
                        color: 'var(--color-text-secondary)',
                        display: 'flex',
                        gap: '10px',
                        alignItems: 'flex-start',
                    }}
                >
                    <Lock size={18} color="var(--primary)" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div>
                        <div style={{ fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '2px' }}>
                            Isolated Private Backup Storage
                        </div>
                        <div>
                            Archives are streamed strictly to authenticated administrators with no public URLs, never stored in <code>eroticscans-public-media</code> or <code>manga-chapters</code>, and never expose credentials or server paths.
                        </div>
                    </div>
                </div>
            </div>

            {/* Available Backup History Table */}
            <div className={styles.tableCard}>
                <div
                    style={{
                        padding: '16px 18px',
                        borderBottom: '1px solid var(--color-border-subtle)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '8px',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '15px', color: 'var(--color-text-primary)' }}>
                        <Clock size={16} />
                        Available Backups ({backups.length})
                    </div>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        Only backups currently available on the server are listed.
                    </span>
                </div>

                {historyQuery.isLoading ? (
                    <LoadingState message="Loading available backups..." />
                ) : historyQuery.isError ? (
                    <div className={styles.stateContainer}>
                        <AlertTriangle size={36} color="#ef4444" />
                        <h3 style={{ fontSize: '16px', color: 'var(--color-text-primary)', fontWeight: 700 }}>
                            Failed to load backup history
                        </h3>
                        <p style={{ fontSize: '13px', maxWidth: '400px' }}>
                            {extractErrorMessage(historyQuery.error, 'Unable to fetch backup records.')}
                        </p>
                        <button type="button" className={styles.btnPrimary} onClick={() => historyQuery.refetch()}>
                            <RefreshCw size={14} /> Retry
                        </button>
                    </div>
                ) : backups.length === 0 ? (
                    <EmptyState
                        title="No backups available"
                        description="Click 'Create & Download Backup' to generate and verify a fresh PostgreSQL custom-format backup."
                        action={
                            <button
                                type="button"
                                className={styles.btnPrimary}
                                onClick={() => setConfirmOpen(true)}
                                disabled={isBusy || pgToolsMissing}
                            >
                                <Download size={14} /> Create First Backup
                            </button>
                        }
                    />
                ) : (
                    <div className={styles.tableWrapper}>
                        <table className={styles.dataTable}>
                            <thead>
                                <tr>
                                    <th>Filename</th>
                                    <th>Created</th>
                                    <th>File Size</th>
                                    <th>Duration</th>
                                    <th>Created By</th>
                                    <th>Status</th>
                                    <th>Checksum (SHA-256)</th>
                                    <th style={{ textAlign: 'right' }}>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {backups.map((b) => (
                                    <tr key={b.id}>
                                        <td>
                                            <div style={{ fontWeight: 700, color: 'var(--color-text-primary)', fontFamily: 'monospace', fontSize: '12px' }}>
                                                {b.filename}
                                            </div>
                                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                                                <CheckCircle2 size={11} color="#2ecc71" />
                                                <span>{b.format} · {b.databaseName}</span>
                                            </div>
                                        </td>
                                        <td style={{ fontSize: '12px', whiteSpace: 'nowrap' }}>
                                            {formatDateTime(b.createdAt)}
                                        </td>
                                        <td style={{ fontSize: '12px', fontWeight: 700, whiteSpace: 'nowrap' }}>
                                            {formatBytes(b.fileSizeBytes)}
                                        </td>
                                        <td style={{ fontSize: '12px', whiteSpace: 'nowrap' }}>
                                            {formatDuration(b.durationMs)}
                                        </td>
                                        <td style={{ fontSize: '12px' }}>
                                            {b.createdBy ? (
                                                <div>
                                                    <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                                                        {b.createdBy.fullName}
                                                    </div>
                                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                                        {b.createdBy.email}
                                                    </div>
                                                </div>
                                            ) : (
                                                <span style={{ color: 'var(--text-muted)' }}>System</span>
                                            )}
                                        </td>
                                        <td>
                                            <StatusBadge status={b.status} type={statusBadgeType(b.status)} />
                                        </td>
                                        <td
                                            style={{ fontFamily: 'monospace', fontSize: '11px', color: 'var(--text-muted)' }}
                                            title={b.checksumSha256 || undefined}
                                        >
                                            {b.checksumSha256 ? `${b.checksumSha256.slice(0, 12)}…` : '—'}
                                        </td>
                                        <td style={{ textAlign: 'right' }}>
                                            <button
                                                type="button"
                                                className={styles.btnSecondary}
                                                style={{ minHeight: '34px', padding: '6px 12px' }}
                                                disabled={downloadingId === b.id}
                                                onClick={() => void handleManualDownload(b)}
                                            >
                                                <Download size={13} />
                                                {downloadingId === b.id ? 'Downloading...' : 'Download'}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <ConfirmDialog
                isOpen={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                onConfirm={() => createAndDownloadMutation.mutate()}
                title="Create & Download Database Backup"
                message={`This will generate a fresh full PostgreSQL custom-format (.dump) backup of "${status?.databaseName || 'the database'}", verify archive readability with pg_restore, and automatically download it to your computer. Continue?`}
                confirmText="Create & Download"
                danger={false}
            />
        </div>
    );
};

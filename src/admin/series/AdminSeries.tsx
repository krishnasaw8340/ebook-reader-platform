import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Plus,
    Edit2,
    Trash2,
    ExternalLink,
    Image as ImageIcon
} from 'lucide-react';
import { adminSeriesService, adminBookService } from '../../services/admin/adminServices';
import { generateSlug } from '../../services/seriesService';
import type { Book, BookSeries, SeriesStatus } from '../../types';
import {
    PageHeader,
    SearchBar,
    StatusBadge,
    Modal,
    ConfirmDialog,
    FileUploadDropzone,
    LoadingState,
    EmptyState,
    SuccessBanner,
    ErrorBanner
} from '../components/AdminUI';
import { BookCoverUploader } from '../books/BookCoverUploader';
import styles from '../components/AdminUI.module.css';

export const AdminSeries: React.FC = () => {
    const navigate = useNavigate();
    const [seriesList, setSeriesList] = useState<BookSeries[]>([]);
    const [booksList, setBooksList] = useState<Book[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    // Create / Edit modal
    const [modalOpen, setModalOpen] = useState(false);
    const [editingSeries, setEditingSeries] = useState<BookSeries | null>(null);
    const [primaryBookForEditing, setPrimaryBookForEditing] = useState<Book | null>(null);
    const [formTitle, setFormTitle] = useState('');
    const [formSlug, setFormSlug] = useState('');
    const [formDesc, setFormDesc] = useState('');
    const [formCover, setFormCover] = useState('');
    const [pendingCoverFile, setPendingCoverFile] = useState<File | null>(null);
    const [formStatus, setFormStatus] = useState<SeriesStatus>('ONGOING');

    // Delete dialog
    const [deleteTarget, setDeleteTarget] = useState<BookSeries | null>(null);

    const loadSeries = async () => {
        setLoading(true);
        try {
            const [sData, bData] = await Promise.all([
                adminSeriesService.getAll(searchQuery),
                adminBookService.getAll()
            ]);
            setSeriesList(sData);
            setBooksList(bData);
        } catch (err: any) {
            const msg = err.response?.data?.message || err.message || 'Unable to load series catalog.';
            setErrorMessage(Array.isArray(msg) ? msg.join(', ') : msg);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadSeries();
    }, [searchQuery]);

    const openCreateModal = () => {
        setEditingSeries(null);
        setPrimaryBookForEditing(null);
        setFormTitle('');
        setFormSlug('');
        setFormDesc('');
        setFormCover('');
        setPendingCoverFile(null);
        setFormStatus('DRAFT');
        setModalOpen(true);
    };

    const openEditModal = (series: BookSeries) => {
        setEditingSeries(series);
        const matchedBook = booksList.find(b => b.series_id === series.id || b.seriesId === series.id) || null;
        setPrimaryBookForEditing(matchedBook);
        setFormTitle(series.title || series.name || '');
        setFormSlug(series.slug || generateSlug(series.title || ''));
        setFormDesc(series.description || '');
        setFormCover(series.cover_image || matchedBook?.coverUrl || matchedBook?.cover_image || '');
        setPendingCoverFile(null);
        setFormStatus(series.status || 'ONGOING');
        setModalOpen(true);
    };

    const handleTitleChange = (val: string) => {
        setFormTitle(val);
        // Auto-generate slug during creation if not manually overridden
        if (!editingSeries) {
            setFormSlug(generateSlug(val));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);
        setSuccessMessage(null);

        if (!formTitle.trim()) {
            setErrorMessage('Series title is required.');
            return;
        }

        try {
            if (editingSeries) {
                await adminSeriesService.update(editingSeries.id, {
                    name: formTitle.trim(),
                    slug: formSlug.trim() || generateSlug(formTitle),
                    description: formDesc.trim() || undefined,
                    status: formStatus
                });
                if (pendingCoverFile) {
                    await adminSeriesService.uploadCoverFile(editingSeries.id, pendingCoverFile);
                }
                setSuccessMessage(`Series "${formTitle}" updated successfully.`);
            } else {
                const created = await adminSeriesService.create({
                    name: formTitle.trim(),
                    slug: formSlug.trim() || generateSlug(formTitle),
                    description: formDesc.trim() || undefined,
                    status: formStatus
                });
                if (pendingCoverFile) {
                    await adminSeriesService.uploadCoverFile(created.id, pendingCoverFile);
                }
                setSuccessMessage(`Series "${formTitle}" created successfully.`);
            }
            setModalOpen(false);
            loadSeries();
        } catch (err: any) {
            const msg = err.response?.data?.message || err.message || 'Failed to save series.';
            setErrorMessage(Array.isArray(msg) ? msg.join(', ') : msg);
        }
    };

    const handleStatusChange = async (series: BookSeries, nextStatus: SeriesStatus) => {
        if (nextStatus === series.status) return;
        if (nextStatus === 'ARCHIVED' && !window.confirm(`Archive "${series.title}"? It will be hidden from public listings.`)) {
            return;
        }
        setErrorMessage(null);
        setSuccessMessage(null);
        try {
            const updated = await adminSeriesService.updateStatus(series.id, nextStatus);
            setSuccessMessage(`"${series.title}" status updated to ${updated.status}.`);
            loadSeries();
        } catch (err: any) {
            const msg = err.response?.data?.message || err.message || 'Failed to update series status.';
            setErrorMessage(Array.isArray(msg) ? msg.join(', ') : msg);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        try {
            await adminSeriesService.delete(deleteTarget.id);
            setSuccessMessage(`Series "${deleteTarget.title}" deleted.`);
            setDeleteTarget(null);
            loadSeries();
        } catch (err: any) {
            const msg = err.response?.data?.message || err.message || 'Failed to delete series.';
            setErrorMessage(Array.isArray(msg) ? msg.join(', ') : msg);
        }
    };

    return (
        <div>
            <PageHeader
                title="Manga Series Catalog"
                subtitle="Manage franchise titles, overarching descriptions, and serialization statuses."
                breadcrumbs={[
                    { label: 'Admin', path: '/admin/dashboard' },
                    { label: 'Series' }
                ]}
                actions={
                    <button className={styles.btnPrimary} onClick={openCreateModal}>
                        <Plus size={16} /> New Series
                    </button>
                }
            />

            {successMessage && <SuccessBanner message={successMessage} />}
            {errorMessage && <ErrorBanner message={errorMessage} />}

            <div className={styles.filterBar}>
                <SearchBar
                    value={searchQuery}
                    onChange={setSearchQuery}
                    placeholder="Search series by title or plot..."
                />
            </div>

            <div className={styles.tableCard}>
                {loading ? (
                    <LoadingState message="Loading series catalog..." />
                ) : seriesList.length === 0 ? (
                    <EmptyState
                        title="No series found"
                        description={searchQuery ? 'No series match your search query.' : 'Create your first manga series title.'}
                        action={
                            <button className={styles.btnPrimary} onClick={openCreateModal}>
                                <Plus size={14} /> New Series
                            </button>
                        }
                    />
                ) : (
                    <div className={styles.tableWrapper}>
                        <table className={styles.dataTable}>
                            <thead>
                                <tr>
                                    <th>Cover</th>
                                    <th>Series Title</th>
                                    <th>Books / Chapters</th>
                                    <th>Status</th>
                                    <th>Created Date</th>
                                    <th style={{ textAlign: 'right' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {seriesList.map((s) => {
                                    const primaryBook = booksList.find(b => b.series_id === s.id || b.seriesId === s.id);
                                    const coverSrc = s.cover_image || primaryBook?.coverUrl || primaryBook?.cover_image || primaryBook?.coverImage;

                                    return (
                                        <tr key={s.id}>
                                            <td>
                                                <div style={{ width: '42px', height: '60px', borderRadius: '4px', overflow: 'hidden', background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--glass-border)', flexShrink: 0 }}>
                                                    {coverSrc ? (
                                                        <img
                                                            src={coverSrc}
                                                            alt={s.title}
                                                            className={styles.tableCoverThumb}
                                                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                            onError={(e) => {
                                                                (e.currentTarget as HTMLImageElement).style.display = 'none';
                                                            }}
                                                        />
                                                    ) : (
                                                        <div style={{ color: 'var(--text-muted)', fontSize: '9px', textAlign: 'center', padding: '2px' }}>No cover</div>
                                                    )}
                                                </div>
                                            </td>
                                            <td>
                                                <div
                                                    style={{ fontWeight: 700, color: 'var(--color-text-primary)', cursor: 'pointer' }}
                                                    onClick={() => navigate(`/admin/series/${s.id}`)}
                                                >
                                                    {s.title}
                                                </div>
                                                {s.slug && (
                                                    <div style={{ fontSize: '11px', color: 'var(--color-brand-primary)', fontFamily: 'monospace', marginTop: '2px' }}>
                                                        /{s.slug}
                                                    </div>
                                                )}
                                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', maxWidth: '340px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: '2px' }}>
                                                    {s.description || 'No description'}
                                                </div>
                                            </td>
                                            <td>
                                                <div style={{ fontSize: '12px', fontWeight: 600 }}>
                                                    {s.bookCount ?? 0} {(s.bookCount ?? 0) === 1 ? 'Book' : 'Books'} · {s.chapterCount ?? 0} Ch
                                                </div>
                                                {(s.bookCount ?? 0) === 0 && (
                                                    <span style={{ display: 'inline-block', marginTop: '3px', fontSize: '10px', padding: '1px 6px', borderRadius: '999px', background: 'rgba(245,158,11,0.15)', color: '#fbbf24' }}>
                                                        No books
                                                    </span>
                                                )}
                                            </td>
                                            <td>
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-start' }}>
                                                    <StatusBadge status={s.status} />
                                                    <select
                                                        aria-label={`Change status for ${s.title}`}
                                                        className={styles.formSelect}
                                                        style={{ fontSize: '11px', padding: '3px 6px', minWidth: '130px' }}
                                                        value={s.status}
                                                        onChange={(e) => void handleStatusChange(s, e.target.value as SeriesStatus)}
                                                    >
                                                        <option value="DRAFT">DRAFT</option>
                                                        <option value="COMING_SOON">COMING_SOON</option>
                                                        <option value="ONGOING">ONGOING</option>
                                                        <option value="ON_HOLD">ON_HOLD</option>
                                                        <option value="COMPLETED">COMPLETED</option>
                                                        <option value="ARCHIVED">ARCHIVED</option>
                                                    </select>
                                                </div>
                                            </td>
                                            <td style={{ fontSize: '12px' }}>
                                                {new Date(s.created_at).toLocaleDateString()}
                                            </td>
                                            <td style={{ textAlign: 'right' }}>
                                                <div style={{ display: 'inline-flex', gap: '6px' }}>
                                                    {primaryBook && (
                                                        <button
                                                            className={styles.btnSecondary}
                                                            style={{ padding: '4px 8px', fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                                                            title="Manage Book & Upload Cover"
                                                            onClick={() => navigate(`/admin/books/${primaryBook.id}`)}
                                                        >
                                                            <ImageIcon size={12} /> Book & Cover
                                                        </button>
                                                    )}
                                                    <button
                                                        className={styles.btnSecondary}
                                                        style={{ padding: '4px 8px', fontSize: '11px' }}
                                                        title="View Volumes & Books"
                                                        onClick={() => navigate(`/admin/series/${s.id}`)}
                                                    >
                                                        Overview
                                                    </button>
                                                <button
                                                    className={styles.btnIcon}
                                                    title="Edit Series"
                                                    onClick={() => openEditModal(s)}
                                                >
                                                    <Edit2 size={14} />
                                                </button>
                                                <button
                                                    className={styles.btnIcon}
                                                    title="View Public Series Page"
                                                    onClick={() => navigate(`/series/${s.slug || s.id}`)}
                                                >
                                                    <ExternalLink size={14} />
                                                </button>
                                                <button
                                                    className={styles.btnIcon}
                                                    style={{ color: '#ef4444' }}
                                                    title="Delete Series"
                                                    onClick={() => setDeleteTarget(s)}
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Create / Edit Modal */}
            <Modal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingSeries ? `Edit Series: ${editingSeries.title}` : 'Create Manga Series'}
                footer={
                    <>
                        <button className={styles.btnSecondary} onClick={() => setModalOpen(false)}>
                            Cancel
                        </button>
                        <button className={styles.btnPrimary} onClick={handleSubmit}>
                            {editingSeries ? 'Save Changes' : 'Create Series'}
                        </button>
                    </>
                }
            >
                <form onSubmit={handleSubmit}>
                    <div className={styles.formGroup}>
                        <label className={styles.formLabel}>Series Title *</label>
                        <input
                            type="text"
                            className={styles.formInput}
                            placeholder="e.g. Cyberpunk Neo-Tokyo"
                            value={formTitle}
                            onChange={(e) => handleTitleChange(e.target.value)}
                            required
                        />
                    </div>

                    <div className={styles.formGroup}>
                        <label className={styles.formLabel}>Series Slug (Unique URL identifier)</label>
                        <input
                            type="text"
                            className={styles.formInput}
                            placeholder="e.g. cyberpunk-neo-tokyo"
                            value={formSlug}
                            onChange={(e) => setFormSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                        />
                        <span style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '4px', display: 'block' }}>
                            Used in URLs: /series/{formSlug || 'slug'}
                        </span>
                    </div>

                    <div className={styles.formGroup}>
                        <label className={styles.formLabel}>Serialization Status</label>
                        <select
                            className={styles.formSelect}
                            value={formStatus}
                            onChange={(e) => setFormStatus(e.target.value as any)}
                        >
                            <option value="DRAFT">DRAFT — Admin only</option>
                            <option value="COMING_SOON">COMING_SOON — Public announcement (0 books allowed)</option>
                            <option value="ONGOING">ONGOING — Active release (requires published book)</option>
                            <option value="ON_HOLD">ON_HOLD — Temporarily paused</option>
                            <option value="COMPLETED">COMPLETED — Finished</option>
                            <option value="ARCHIVED">ARCHIVED — Hidden from catalog</option>
                        </select>
                    </div>

                    <div className={styles.formGroup}>
                        <label className={styles.formLabel}>Series Synopsis</label>
                        <textarea
                            className={styles.formTextarea}
                            rows={3}
                            placeholder="Official synopsis and franchise story overview..."
                            value={formDesc}
                            onChange={(e) => setFormDesc(e.target.value)}
                        />
                    </div>

                    <FileUploadDropzone
                        label="Series Cover Image (Uploaded to R2)"
                        accept="image/jpeg,image/png,image/webp"
                        currentUrl={formCover}
                        onFileSelected={(url, file) => {
                            setFormCover(url);
                            setPendingCoverFile(file);
                        }}
                    />

                    {editingSeries && primaryBookForEditing && (
                        <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--glass-border)' }}>
                            <BookCoverUploader
                                bookId={primaryBookForEditing.id}
                                coverUrl={primaryBookForEditing.coverUrl || primaryBookForEditing.cover_image || formCover}
                                fileName={primaryBookForEditing.coverFileName}
                                fileSize={primaryBookForEditing.coverFileSize}
                                onUploaded={(updatedBook) => {
                                    setSuccessMessage('Book cover image uploaded and updated successfully.');
                                    setFormCover(updatedBook.coverUrl || updatedBook.cover_image || '');
                                    loadSeries();
                                }}
                                onError={(err) => setErrorMessage(err)}
                                onSuccess={(msg) => setSuccessMessage(msg)}
                            />
                        </div>
                    )}
                </form>
            </Modal>

            {/* Confirm Delete */}
            <ConfirmDialog
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                title="Delete Series"
                message={`Are you sure you want to delete "${deleteTarget?.title}"? All associated volumes and chapters will also be affected.`}
                confirmText="Delete Series"
            />
        </div>
    );
};

import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
    Users,
    Shield,
    ShieldAlert,
    UserCheck,
    UserX,
    UserPlus,
    Eye,
    Edit3,
    CheckCircle2,
    XCircle,
    Lock,
    ChevronLeft,
    ChevronRight,
    RefreshCw,
    Coins,
    BookOpen,
    Clock,
    History,
    AlertTriangle,
} from 'lucide-react';
import {
    adminUserService,
    type AdminUserRoleType,
    type AdminUserRow,
    type AdminUserSortBy,
    type AdminUserStatus,
} from '../../services/admin/adminServices';
import { useAuthStore } from '../../store/auth.store';
import {
    PageHeader,
    StatCard,
    SearchBar,
    StatusBadge,
    Modal,
    LoadingState,
    EmptyState,
    SuccessBanner,
    ErrorBanner,
} from '../components/AdminUI';
import styles from '../components/AdminUI.module.css';

const PRIVILEGED_ROLES: AdminUserRoleType[] = ['ADMIN', 'SUPER_ADMIN'];

const DEFAULT_AVATAR =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48' fill='%236366f1' viewBox='0 0 24 24'%3E%3Cpath d='M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'/%3E%3C/svg%3E";

function extractErrorMessage(err: unknown, fallback: string): string {
    if (!err || typeof err !== 'object') return fallback;
    const maybeAxios = err as { response?: { data?: { message?: string | string[] } }; message?: string };
    const apiMsg = maybeAxios.response?.data?.message;
    if (Array.isArray(apiMsg) && apiMsg.length > 0) return apiMsg.join(', ');
    if (typeof apiMsg === 'string' && apiMsg.trim()) return apiMsg;
    if (typeof maybeAxios.message === 'string' && maybeAxios.message.trim()) return maybeAxios.message;
    return fallback;
}

function formatDateTime(iso: string | null | undefined, emptyLabel = 'Never'): string {
    if (!iso) return emptyLabel;
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return emptyLabel;
    return date.toLocaleString();
}

function formatDate(iso: string | null | undefined): string {
    if (!iso) return '—';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString();
}

function getRoleBadgeStyle(role: string): React.CSSProperties {
    const upper = role.toUpperCase();
    if (upper === 'SUPER_ADMIN') {
        return {
            background: 'rgba(168, 85, 247, 0.16)',
            color: '#c084fc',
            border: '1px solid rgba(168, 85, 247, 0.35)',
        };
    }
    if (upper === 'ADMIN') {
        return {
            background: 'rgba(230, 57, 70, 0.15)',
            color: '#ff6b6b',
            border: '1px solid rgba(230, 57, 70, 0.32)',
        };
    }
    return {
        background: 'rgba(148, 163, 184, 0.14)',
        color: 'var(--color-text-secondary)',
        border: '1px solid var(--color-border)',
    };
}

function isPrivilegedUser(roles: string[] | undefined): boolean {
    return (roles || []).some((r) => PRIVILEGED_ROLES.includes(r.toUpperCase() as AdminUserRoleType));
}

function formatAuditValue(val: Record<string, unknown> | null): string {
    if (!val || Object.keys(val).length === 0) return '—';
    return Object.entries(val)
        .map(([k, v]) => {
            const formatted = Array.isArray(v) ? v.join(', ') : v === null || v === undefined ? 'none' : String(v);
            return `${k}: ${formatted}`;
        })
        .join(' · ');
}

function getStatusBadgeType(status: AdminUserStatus): 'success' | 'danger' | 'warning' {
    if (status === 'ACTIVE') return 'success';
    if (status === 'SUSPENDED') return 'danger';
    return 'warning';
}

export const AdminUsers: React.FC = () => {
    const queryClient = useQueryClient();
    const authUser = useAuthStore((s) => s.user);
    const actorUserId = authUser?.userId || authUser?.id || '';
    const actorIsSuperAdmin = (authUser?.roles || []).some((r) => r?.toUpperCase() === 'SUPER_ADMIN');

    // Filters & Pagination
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState<AdminUserRoleType | ''>('');
    const [statusFilter, setStatusFilter] = useState<AdminUserStatus | ''>('');
    const [sortValue, setSortValue] = useState<string>('createdAt:DESC');
    const [page, setPage] = useState(1);
    const limit = 20;

    // Feedback banners
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    // Modals state
    const [detailsUserId, setDetailsUserId] = useState<string | null>(null);

    const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);
    const [editFullName, setEditFullName] = useState('');
    const [editUsername, setEditUsername] = useState('');
    const [editError, setEditError] = useState<string | null>(null);

    const [roleTargetUser, setRoleTargetUser] = useState<AdminUserRow | null>(null);
    const [selectedRoles, setSelectedRoles] = useState<AdminUserRoleType[]>(['USER']);
    const [roleReason, setRoleReason] = useState('');
    const [roleConfirmStep, setRoleConfirmStep] = useState(false);
    const [roleError, setRoleError] = useState<string | null>(null);

    const [statusTargetUser, setStatusTargetUser] = useState<AdminUserRow | null>(null);
    const [nextStatus, setNextStatus] = useState<AdminUserStatus>('SUSPENDED');
    const [statusReason, setStatusReason] = useState('');
    const [statusError, setStatusError] = useState<string | null>(null);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setDebouncedSearch(searchInput.trim());
            setPage(1);
        }, 300);
        return () => window.clearTimeout(timer);
    }, [searchInput]);

    const [sortBy, sortOrder] = sortValue.split(':') as [AdminUserSortBy, 'ASC' | 'DESC'];

    // Queries
    const statsQuery = useQuery({
        queryKey: ['admin', 'users', 'stats'],
        queryFn: adminUserService.getStats,
        staleTime: 30_000,
    });

    const rolesQuery = useQuery({
        queryKey: ['admin', 'users', 'roles'],
        queryFn: adminUserService.getRoles,
        staleTime: 5 * 60_000,
    });

    const usersQuery = useQuery({
        queryKey: ['admin', 'users', 'list', { search: debouncedSearch, roleFilter, statusFilter, sortBy, sortOrder, page, limit }],
        queryFn: () =>
            adminUserService.getAll({
                search: debouncedSearch,
                role: roleFilter,
                status: statusFilter,
                sortBy,
                sortOrder,
                page,
                limit,
            }),
        staleTime: 15_000,
    });

    const detailsQuery = useQuery({
        queryKey: ['admin', 'users', 'details', detailsUserId],
        queryFn: () => adminUserService.getById(detailsUserId!),
        enabled: Boolean(detailsUserId),
        staleTime: 10_000,
    });

    const invalidateUserQueries = () => {
        queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    };

    // Mutations
    const updateProfileMutation = useMutation({
        mutationFn: ({ id, fullName, username }: { id: string; fullName?: string; username?: string }) =>
            adminUserService.updateProfile(id, { fullName, username }),
        onSuccess: (updated) => {
            setEditingUser(null);
            setEditError(null);
            setErrorMessage(null);
            setSuccessMessage(`Updated profile for ${updated.email}.`);
            invalidateUserQueries();
        },
        onError: (err) => {
            setEditError(extractErrorMessage(err, 'Failed to update user profile.'));
        },
    });

    const changeRoleMutation = useMutation({
        mutationFn: ({ id, roles, reason }: { id: string; roles: AdminUserRoleType[]; reason?: string }) =>
            adminUserService.changeRole(id, { roles, reason }),
        onSuccess: (updated) => {
            setRoleTargetUser(null);
            setRoleConfirmStep(false);
            setRoleReason('');
            setRoleError(null);
            setErrorMessage(null);
            setSuccessMessage(`Updated roles for ${updated.email} to ${updated.roles.join(', ')}.`);
            invalidateUserQueries();
        },
        onError: (err) => {
            setRoleError(extractErrorMessage(err, 'Failed to update user roles.'));
        },
    });

    const updateStatusMutation = useMutation({
        mutationFn: ({ id, status, reason }: { id: string; status: AdminUserStatus; reason?: string }) =>
            adminUserService.updateStatus(id, { status, reason }),
        onSuccess: (updated) => {
            setStatusTargetUser(null);
            setStatusReason('');
            setStatusError(null);
            setErrorMessage(null);
            setSuccessMessage(`Updated account status for ${updated.email} to ${updated.status}.`);
            invalidateUserQueries();
        },
        onError: (err) => {
            setStatusError(extractErrorMessage(err, 'Failed to update account status.'));
        },
    });

    // Modal openers
    const openEditModal = (user: AdminUserRow) => {
        setEditingUser(user);
        setEditFullName(user.fullName || '');
        setEditUsername(user.username || '');
        setEditError(null);
    };

    const openRoleModal = (user: AdminUserRow) => {
        setRoleTargetUser(user);
        setSelectedRoles(user.roles.length > 0 ? [...user.roles] : ['USER']);
        setRoleReason('');
        setRoleConfirmStep(false);
        setRoleError(null);
    };

    const toggleSelectedRole = (roleName: AdminUserRoleType) => {
        setSelectedRoles((prev) =>
            prev.includes(roleName)
                ? prev.filter((r) => r !== roleName)
                : [...prev, roleName]
        );
    };

    const areRolesUnchanged = (() => {
        if (!roleTargetUser) return true;
        const current = new Set(roleTargetUser.roles.length > 0 ? roleTargetUser.roles : ['USER']);
        const next = new Set(selectedRoles);
        return current.size === next.size && selectedRoles.every((r) => current.has(r));
    })();

    const openStatusModal = (user: AdminUserRow) => {
        setStatusTargetUser(user);
        setNextStatus(user.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE');
        setStatusReason('');
        setStatusError(null);
    };

    // Submit handlers
    const handleSaveProfile = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingUser) return;
        const trimmedName = editFullName.trim();
        const trimmedUsername = editUsername.trim();
        if (!trimmedName) {
            setEditError('Display name cannot be empty.');
            return;
        }
        const payload: { id: string; fullName?: string; username?: string } = {
            id: editingUser.id,
            fullName: trimmedName,
        };
        if (trimmedUsername) {
            payload.username = trimmedUsername;
        }
        setEditError(null);
        updateProfileMutation.mutate(payload);
    };

    const handleRoleConfirm = () => {
        if (!roleTargetUser) return;
        if (selectedRoles.length === 0) {
            setRoleError('Select at least one role.');
            return;
        }
        if (!roleConfirmStep) {
            setRoleError(null);
            setRoleConfirmStep(true);
            return;
        }
        setRoleError(null);
        changeRoleMutation.mutate({
            id: roleTargetUser.id,
            roles: selectedRoles,
            reason: roleReason.trim() || undefined,
        });
    };

    const handleStatusSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!statusTargetUser) return;
        const trimmedReason = statusReason.trim();
        if (nextStatus === 'SUSPENDED' && !trimmedReason) {
            setStatusError('A reason is required when suspending an account.');
            return;
        }
        setStatusError(null);
        updateStatusMutation.mutate({
            id: statusTargetUser.id,
            status: nextStatus,
            reason: trimmedReason || undefined,
        });
    };

    const users = usersQuery.data?.data ?? [];
    const meta = usersQuery.data?.meta;
    const stats = statsQuery.data;
    const availableRoles = rolesQuery.data ?? [
        { id: 'user', name: 'USER' as AdminUserRoleType, description: null },
        { id: 'admin', name: 'ADMIN' as AdminUserRoleType, description: null },
        { id: 'super-admin', name: 'SUPER_ADMIN' as AdminUserRoleType, description: null },
    ];

    const canManageUserPrivilege = (user: AdminUserRow) => {
        if (user.id === actorUserId) return false;
        if (!actorIsSuperAdmin && isPrivilegedUser(user.roles)) return false;
        return true;
    };

    const canChangeUserRoles = (user: AdminUserRow) => {
        if (user.id === actorUserId) return false;
        if (!actorIsSuperAdmin && user.roles.includes('SUPER_ADMIN')) return false;
        return true;
    };

    const canEditUser = (user: AdminUserRow) => {
        if (!actorIsSuperAdmin && user.roles.includes('SUPER_ADMIN')) return false;
        return true;
    };

    return (
        <div>
            <PageHeader
                title="User Management"
                subtitle="Search accounts, inspect activity, edit profile fields, manage roles, and enforce account suspensions with full audit logging."
                breadcrumbs={[
                    { label: 'Admin', path: '/admin/dashboard' },
                    { label: 'User Management' },
                ]}
                actions={
                    <button
                        type="button"
                        className={styles.btnSecondary}
                        onClick={() => invalidateUserQueries()}
                        disabled={usersQuery.isFetching || statsQuery.isFetching}
                    >
                        <RefreshCw size={14} />
                        Refresh
                    </button>
                }
            />

            {successMessage && <SuccessBanner message={successMessage} />}
            {errorMessage && <ErrorBanner message={errorMessage} />}

            {/* Dashboard Statistics */}
            <div className={styles.statGrid}>
                <StatCard
                    title="Total Users"
                    value={statsQuery.isLoading ? '—' : (stats?.totalUsers ?? 0).toLocaleString()}
                    icon={<Users size={18} />}
                    subtitle="All registered accounts"
                />
                <StatCard
                    title="Active Users"
                    value={statsQuery.isLoading ? '—' : (stats?.activeUsers ?? 0).toLocaleString()}
                    icon={<UserCheck size={18} />}
                    trendColor="#2ecc71"
                    subtitle="Accounts in good standing"
                />
                <StatCard
                    title="Suspended Users"
                    value={statsQuery.isLoading ? '—' : (stats?.suspendedUsers ?? 0).toLocaleString()}
                    icon={<UserX size={18} />}
                    trendColor="#ef4444"
                    subtitle={stats?.inactiveUsers ? `${stats.inactiveUsers} inactive` : 'Blocked from sign-in'}
                />
                <StatCard
                    title="Administrators"
                    value={statsQuery.isLoading ? '—' : (stats?.administrators ?? 0).toLocaleString()}
                    icon={<Shield size={18} />}
                    trendColor="#a855f7"
                    subtitle="ADMIN & SUPER_ADMIN"
                />
                <StatCard
                    title="New (Last 30 Days)"
                    value={statsQuery.isLoading ? '—' : (stats?.newUsersLast30Days ?? 0).toLocaleString()}
                    icon={<UserPlus size={18} />}
                    trendColor="#3b82f6"
                    subtitle="Recent signups"
                />
            </div>

            {statsQuery.isError && (
                <ErrorBanner
                    message={`Unable to load user statistics: ${extractErrorMessage(statsQuery.error, 'Request failed')}`}
                />
            )}

            {/* Search, Filter & Sort Controls */}
            <div className={styles.filterBar}>
                <SearchBar
                    value={searchInput}
                    onChange={setSearchInput}
                    placeholder="Search by name, username, email, or user ID..."
                />

                <div className={styles.filterGroup}>
                    <select
                        aria-label="Filter by role"
                        className={styles.selectInput}
                        value={roleFilter}
                        onChange={(e) => {
                            setRoleFilter(e.target.value as AdminUserRoleType | '');
                            setPage(1);
                        }}
                    >
                        <option value="">All Roles</option>
                        {availableRoles.map((r) => (
                            <option key={r.id} value={r.name}>
                                {r.name}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Filter by status"
                        className={styles.selectInput}
                        value={statusFilter}
                        onChange={(e) => {
                            setStatusFilter(e.target.value as AdminUserStatus | '');
                            setPage(1);
                        }}
                    >
                        <option value="">All Statuses</option>
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="SUSPENDED">SUSPENDED</option>
                        <option value="INACTIVE">INACTIVE</option>
                    </select>

                    <select
                        aria-label="Sort users"
                        className={styles.selectInput}
                        value={sortValue}
                        onChange={(e) => {
                            setSortValue(e.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="createdAt:DESC">Newest Registered</option>
                        <option value="createdAt:ASC">Oldest Registered</option>
                        <option value="lastActiveAt:DESC">Most Recently Active</option>
                        <option value="lastLoginAt:DESC">Most Recent Login</option>
                        <option value="fullName:ASC">Name (A–Z)</option>
                    </select>
                </div>
            </div>

            {/* Users Table */}
            <div className={styles.tableCard}>
                {usersQuery.isLoading ? (
                    <LoadingState message="Loading users from server..." />
                ) : usersQuery.isError ? (
                    <div className={styles.stateContainer}>
                        <AlertTriangle size={36} color="#ef4444" />
                        <h3 style={{ fontSize: '16px', color: 'var(--color-text-primary)', fontWeight: 700 }}>
                            Failed to load users
                        </h3>
                        <p style={{ fontSize: '13px', maxWidth: '420px' }}>
                            {extractErrorMessage(usersQuery.error, 'An error occurred while fetching user accounts.')}
                        </p>
                        <button type="button" className={styles.btnPrimary} onClick={() => usersQuery.refetch()}>
                            <RefreshCw size={14} /> Retry
                        </button>
                    </div>
                ) : users.length === 0 ? (
                    <EmptyState
                        title="No users found"
                        description="No registered accounts match your current search or filter criteria."
                        action={
                            (searchInput || roleFilter || statusFilter) ? (
                                <button
                                    type="button"
                                    className={styles.btnSecondary}
                                    onClick={() => {
                                        setSearchInput('');
                                        setDebouncedSearch('');
                                        setRoleFilter('');
                                        setStatusFilter('');
                                        setPage(1);
                                    }}
                                >
                                    Clear Filters
                                </button>
                            ) : undefined
                        }
                    />
                ) : (
                    <>
                        <div className={styles.tableWrapper}>
                            <table className={styles.dataTable}>
                                <thead>
                                    <tr>
                                        <th>User</th>
                                        <th>Email</th>
                                        <th>Role</th>
                                        <th>Status</th>
                                        <th>Email Verified</th>
                                        <th>Registered</th>
                                        <th>Last Login</th>
                                        <th>Last Active</th>
                                        <th style={{ textAlign: 'right' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {users.map((u) => {
                                        const isSelf = u.id === actorUserId;
                                        const privilegedAllowed = canManageUserPrivilege(u);
                                        const roleChangeAllowed = canChangeUserRoles(u);
                                        const editAllowed = canEditUser(u);

                                        return (
                                            <tr key={u.id}>
                                                <td>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: '170px' }}>
                                                        <img
                                                            src={u.avatarUrl || DEFAULT_AVATAR}
                                                            alt={u.fullName || u.username || 'User'}
                                                            style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                                                        />
                                                        <div>
                                                            <div style={{ fontWeight: 700, color: 'var(--color-text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                                <span>{u.fullName || u.username || 'eroticScan Reader'}</span>
                                                                {isSelf && (
                                                                    <span style={{ fontSize: '10px', padding: '1px 5px', borderRadius: '4px', background: 'rgba(59,130,246,0.16)', color: '#60a5fa', fontWeight: 700 }}>
                                                                        YOU
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                                                {u.username ? `@${u.username}` : `ID: ${u.id.slice(0, 8)}…`}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td style={{ fontSize: '12px', color: 'var(--color-text-secondary)', wordBreak: 'break-word' }}>
                                                    {u.email}
                                                </td>
                                                <td>
                                                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                                                        {(u.roles.length > 0 ? u.roles : ['USER']).map((r) => (
                                                            <span
                                                                key={r}
                                                                style={{
                                                                    fontSize: '10px',
                                                                    fontWeight: 800,
                                                                    padding: '2px 7px',
                                                                    borderRadius: '4px',
                                                                    whiteSpace: 'nowrap',
                                                                    ...getRoleBadgeStyle(r),
                                                                }}
                                                            >
                                                                {r}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </td>
                                                <td>
                                                    <StatusBadge status={u.status} type={getStatusBadgeType(u.status)} />
                                                </td>
                                                <td>
                                                    {u.isEmailVerified ? (
                                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#2ecc71', fontSize: '12px', fontWeight: 600, whiteSpace: 'nowrap' }}>
                                                            <CheckCircle2 size={14} /> Verified
                                                        </span>
                                                    ) : (
                                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#f39c12', fontSize: '12px', fontWeight: 600, whiteSpace: 'nowrap' }}>
                                                            <XCircle size={14} /> Unverified
                                                        </span>
                                                    )}
                                                </td>
                                                <td style={{ fontSize: '12px', whiteSpace: 'nowrap' }}>
                                                    {formatDate(u.createdAt)}
                                                </td>
                                                <td style={{ fontSize: '12px', whiteSpace: 'nowrap' }} title={u.lastLoginAt || undefined}>
                                                    {formatDateTime(u.lastLoginAt)}
                                                </td>
                                                <td style={{ fontSize: '12px', whiteSpace: 'nowrap' }} title={u.lastActiveAt || undefined}>
                                                    {formatDateTime(u.lastActiveAt)}
                                                </td>
                                                <td style={{ textAlign: 'right' }}>
                                                    <div style={{ display: 'inline-flex', gap: '6px' }}>
                                                        <button
                                                            type="button"
                                                            className={styles.btnIcon}
                                                            title="View Details & Activity"
                                                            onClick={() => setDetailsUserId(u.id)}
                                                        >
                                                            <Eye size={14} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className={styles.btnIcon}
                                                            title={editAllowed ? 'Edit Profile' : 'Only SUPER_ADMIN can edit SUPER_ADMIN accounts'}
                                                            disabled={!editAllowed}
                                                            onClick={() => openEditModal(u)}
                                                        >
                                                            <Edit3 size={14} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className={styles.btnIcon}
                                                            title={
                                                                isSelf
                                                                    ? 'You cannot change your own role'
                                                                    : !roleChangeAllowed
                                                                    ? 'Only SUPER_ADMIN can manage SUPER_ADMIN roles'
                                                                    : 'Change Role'
                                                            }
                                                            disabled={!roleChangeAllowed}
                                                            onClick={() => openRoleModal(u)}
                                                        >
                                                            <ShieldAlert size={14} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className={styles.btnIcon}
                                                            style={{
                                                                color: privilegedAllowed
                                                                    ? u.status === 'ACTIVE'
                                                                        ? '#ef4444'
                                                                        : '#2ecc71'
                                                                    : undefined,
                                                            }}
                                                            title={
                                                                isSelf
                                                                    ? 'You cannot suspend your own account'
                                                                    : !privilegedAllowed
                                                                    ? 'Only SUPER_ADMIN can change admin account status'
                                                                    : u.status === 'ACTIVE'
                                                                    ? 'Suspend Account'
                                                                    : 'Reactivate Account'
                                                            }
                                                            disabled={!privilegedAllowed}
                                                            onClick={() => openStatusModal(u)}
                                                        >
                                                            {u.status === 'ACTIVE' ? <UserX size={14} /> : <UserCheck size={14} />}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination Bar */}
                        {meta && (
                            <div
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    padding: '14px 16px',
                                    borderTop: '1px solid var(--color-border-subtle)',
                                    flexWrap: 'wrap',
                                    gap: '12px',
                                    fontSize: '12px',
                                    color: 'var(--color-text-secondary)',
                                }}
                            >
                                <span>
                                    Showing{' '}
                                    <strong>
                                        {(meta.page - 1) * meta.limit + 1}–{Math.min(meta.page * meta.limit, meta.total)}
                                    </strong>{' '}
                                    of <strong>{meta.total.toLocaleString()}</strong> users
                                </span>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <button
                                        type="button"
                                        className={styles.btnSecondary}
                                        style={{ minHeight: '34px', padding: '6px 12px' }}
                                        disabled={!meta.hasPrevPage || usersQuery.isFetching}
                                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    >
                                        <ChevronLeft size={14} /> Prev
                                    </button>
                                    <span style={{ padding: '0 6px', fontWeight: 600 }}>
                                        Page {meta.page} / {meta.totalPages}
                                    </span>
                                    <button
                                        type="button"
                                        className={styles.btnSecondary}
                                        style={{ minHeight: '34px', padding: '6px 12px' }}
                                        disabled={!meta.hasNextPage || usersQuery.isFetching}
                                        onClick={() => setPage((p) => p + 1)}
                                    >
                                        Next <ChevronRight size={14} />
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* 1. User Details Modal */}
            <Modal
                isOpen={Boolean(detailsUserId)}
                onClose={() => setDetailsUserId(null)}
                title="User Account Details"
                maxWidth="760px"
                footer={
                    <button type="button" className={styles.btnSecondary} onClick={() => setDetailsUserId(null)}>
                        Close
                    </button>
                }
            >
                {detailsQuery.isLoading ? (
                    <LoadingState message="Loading account details and activity..." />
                ) : detailsQuery.isError ? (
                    <div className={styles.stateContainer}>
                        <ErrorBanner message={extractErrorMessage(detailsQuery.error, 'Unable to load user details.')} />
                        <button type="button" className={styles.btnSecondary} onClick={() => detailsQuery.refetch()}>
                            <RefreshCw size={14} /> Retry
                        </button>
                    </div>
                ) : detailsQuery.data ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        {/* Profile Header */}
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '16px',
                                paddingBottom: '16px',
                                borderBottom: '1px solid var(--color-border-subtle)',
                                flexWrap: 'wrap',
                            }}
                        >
                            <img
                                src={detailsQuery.data.user.avatarUrl || DEFAULT_AVATAR}
                                alt={detailsQuery.data.user.fullName}
                                style={{ width: '64px', height: '64px', borderRadius: '50%', objectFit: 'cover' }}
                            />
                            <div style={{ flex: 1, minWidth: '200px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                    <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--color-text-primary)', margin: 0 }}>
                                        {detailsQuery.data.user.fullName || 'eroticScan Reader'}
                                    </h3>
                                    <StatusBadge
                                        status={detailsQuery.data.user.status}
                                        type={getStatusBadgeType(detailsQuery.data.user.status)}
                                    />
                                </div>
                                <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                                    {detailsQuery.data.user.email}
                                    {detailsQuery.data.user.username ? ` · @${detailsQuery.data.user.username}` : ''}
                                </div>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', wordBreak: 'break-all' }}>
                                    User ID: {detailsQuery.data.user.id}
                                </div>
                            </div>
                        </div>

                        {/* Suspension Banner if suspended */}
                        {detailsQuery.data.user.status === 'SUSPENDED' && (
                            <div className={styles.alertError} style={{ marginBottom: 0 }}>
                                <AlertTriangle size={16} />
                                <div>
                                    <strong>Account Suspended</strong>
                                    {detailsQuery.data.user.suspendedAt
                                        ? ` on ${formatDateTime(detailsQuery.data.user.suspendedAt)}`
                                        : ''}
                                    {detailsQuery.data.user.suspendedReason
                                        ? ` — Reason: ${detailsQuery.data.user.suspendedReason}`
                                        : ''}
                                </div>
                            </div>
                        )}

                        {/* Core Metadata */}
                        <div className={styles.formGrid}>
                            <div>
                                <div className={styles.formLabel}>Email Verification</div>
                                <div style={{ fontSize: '13px', fontWeight: 600, color: detailsQuery.data.user.isEmailVerified ? '#2ecc71' : '#f39c12' }}>
                                    {detailsQuery.data.user.isEmailVerified ? 'Verified' : 'Unverified'}
                                </div>
                            </div>
                            <div>
                                <div className={styles.formLabel}>Assigned Role(s)</div>
                                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                    {(detailsQuery.data.user.roles.length > 0 ? detailsQuery.data.user.roles : ['USER']).map((r) => (
                                        <span
                                            key={r}
                                            style={{ fontSize: '11px', fontWeight: 800, padding: '2px 8px', borderRadius: '4px', ...getRoleBadgeStyle(r) }}
                                        >
                                            {r}
                                        </span>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <div className={styles.formLabel}>Registered</div>
                                <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                                    {formatDateTime(detailsQuery.data.user.createdAt, '—')}
                                </div>
                            </div>
                            <div>
                                <div className={styles.formLabel}>Last Login</div>
                                <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                                    {formatDateTime(detailsQuery.data.user.lastLoginAt)}
                                </div>
                            </div>
                            <div>
                                <div className={styles.formLabel}>Last Active</div>
                                <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                                    {formatDateTime(detailsQuery.data.user.lastActiveAt)}
                                </div>
                            </div>
                        </div>

                        {/* Wallet & Transaction Summary */}
                        <div
                            style={{
                                background: 'var(--color-bg-secondary)',
                                border: '1px solid var(--color-border-subtle)',
                                borderRadius: 'var(--border-radius-sm)',
                                padding: '14px',
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '13px', color: 'var(--color-text-primary)', marginBottom: '10px' }}>
                                <Coins size={16} color="#ffd700" />
                                Wallet & Coin Transactions
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '12px', fontSize: '13px' }}>
                                <div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Balance</div>
                                    <div style={{ fontWeight: 800, color: 'var(--color-text-primary)' }}>
                                        {detailsQuery.data.wallet.balance.toLocaleString()} coins
                                    </div>
                                </div>
                                <div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Transactions</div>
                                    <div style={{ fontWeight: 700, color: 'var(--color-text-primary)' }}>
                                        {detailsQuery.data.wallet.transactionCount.toLocaleString()}
                                    </div>
                                </div>
                                <div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Total Credits</div>
                                    <div style={{ fontWeight: 700, color: '#2ecc71' }}>
                                        +{detailsQuery.data.wallet.totalCredits.toLocaleString()}
                                    </div>
                                </div>
                                <div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Total Debits</div>
                                    <div style={{ fontWeight: 700, color: '#ef4444' }}>
                                        -{detailsQuery.data.wallet.totalDebits.toLocaleString()}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Purchased Books */}
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '13px', color: 'var(--color-text-primary)', marginBottom: '8px' }}>
                                <BookOpen size={15} />
                                Purchased Books ({detailsQuery.data.purchasedBooks.length})
                            </div>
                            {detailsQuery.data.purchasedBooks.length === 0 ? (
                                <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>No book purchases recorded.</p>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    {detailsQuery.data.purchasedBooks.map((bp) => (
                                        <div
                                            key={bp.id}
                                            style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                padding: '8px 12px',
                                                borderRadius: '6px',
                                                background: 'var(--color-bg-secondary)',
                                                fontSize: '12px',
                                                gap: '12px',
                                            }}
                                        >
                                            <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>{bp.title}</span>
                                            <span style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                                                {bp.coinsPaid} coins · {formatDate(bp.purchasedAt)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Reading Progress */}
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '13px', color: 'var(--color-text-primary)', marginBottom: '8px' }}>
                                <Clock size={15} />
                                Reading Progress ({detailsQuery.data.readingProgress.length})
                            </div>
                            {detailsQuery.data.readingProgress.length === 0 ? (
                                <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>No reading progress recorded.</p>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    {detailsQuery.data.readingProgress.map((rp) => (
                                        <div
                                            key={rp.id}
                                            style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                padding: '8px 12px',
                                                borderRadius: '6px',
                                                background: 'var(--color-bg-secondary)',
                                                fontSize: '12px',
                                                gap: '12px',
                                            }}
                                        >
                                            <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>{rp.bookTitle}</span>
                                            <span style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                                                {Math.round(rp.progressPercent)}% · {formatDateTime(rp.updatedAt, '—')}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Admin Audit History */}
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '13px', color: 'var(--color-text-primary)', marginBottom: '8px' }}>
                                <History size={15} />
                                Recent Administrative Audit Logs ({detailsQuery.data.recentAuditLogs.length})
                            </div>
                            {detailsQuery.data.recentAuditLogs.length === 0 ? (
                                <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>No administrative changes recorded for this user.</p>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    {detailsQuery.data.recentAuditLogs.map((log) => (
                                        <div
                                            key={log.id}
                                            style={{
                                                padding: '10px 12px',
                                                borderRadius: '6px',
                                                background: 'var(--color-bg-secondary)',
                                                border: '1px solid var(--color-border-subtle)',
                                                fontSize: '12px',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: '4px',
                                            }}
                                        >
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                                <strong style={{ color: 'var(--color-text-primary)' }}>{log.action.replace(/_/g, ' ')}</strong>
                                                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                                    {formatDateTime(log.createdAt, '—')}
                                                </span>
                                            </div>
                                            <div style={{ color: 'var(--color-text-secondary)' }}>
                                                By: {log.actor ? `${log.actor.fullName} (${log.actor.email})` : 'System'}
                                            </div>
                                            <div style={{ color: 'var(--text-muted)' }}>
                                                {formatAuditValue(log.previousValue)} → {formatAuditValue(log.newValue)}
                                            </div>
                                            {log.reason && (
                                                <div style={{ color: 'var(--color-text-secondary)' }}>
                                                    Reason: {log.reason}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div
                            style={{
                                padding: '10px 12px',
                                background: 'var(--color-bg-secondary)',
                                borderRadius: '6px',
                                border: '1px solid var(--color-border-subtle)',
                                fontSize: '12px',
                                color: 'var(--text-muted)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                            }}
                        >
                            <Lock size={14} color="var(--primary)" />
                            <span>Password hashes, OTP codes, refresh tokens, and payment credentials are never returned by the API.</span>
                        </div>
                    </div>
                ) : null}
            </Modal>

            {/* 2. Edit Profile Modal */}
            <Modal
                isOpen={Boolean(editingUser)}
                onClose={() => setEditingUser(null)}
                title="Edit User Profile"
                footer={
                    <>
                        <button
                            type="button"
                            className={styles.btnSecondary}
                            onClick={() => setEditingUser(null)}
                            disabled={updateProfileMutation.isPending}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            form="admin-edit-user-form"
                            className={styles.btnPrimary}
                            disabled={updateProfileMutation.isPending}
                        >
                            {updateProfileMutation.isPending ? 'Saving...' : 'Save Changes'}
                        </button>
                    </>
                }
            >
                {editingUser && (
                    <form id="admin-edit-user-form" onSubmit={handleSaveProfile}>
                        {editError && <ErrorBanner message={editError} />}

                        <div className={styles.formGroup}>
                            <label className={styles.formLabel}>Email Address (Read-only)</label>
                            <input
                                type="email"
                                className={styles.formInput}
                                value={editingUser.email}
                                disabled
                                style={{ opacity: 0.65, cursor: 'not-allowed' }}
                            />
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                                Email cannot be modified without a dedicated email verification workflow.
                            </div>
                        </div>

                        <div className={styles.formGroup}>
                            <label className={styles.formLabel} htmlFor="edit-full-name">Display Name</label>
                            <input
                                id="edit-full-name"
                                type="text"
                                className={styles.formInput}
                                value={editFullName}
                                onChange={(e) => setEditFullName(e.target.value)}
                                maxLength={150}
                                required
                            />
                        </div>

                        <div className={styles.formGroup}>
                            <label className={styles.formLabel} htmlFor="edit-username">Username</label>
                            <input
                                id="edit-username"
                                type="text"
                                className={styles.formInput}
                                value={editUsername}
                                onChange={(e) => setEditUsername(e.target.value)}
                                minLength={3}
                                maxLength={50}
                                pattern="^[a-zA-Z0-9_.-]+$"
                                placeholder="Optional (letters, numbers, _, ., -)"
                            />
                        </div>

                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Lock size={12} />
                            <span>Password hashes, OTPs, and authentication secrets cannot be edited here.</span>
                        </div>
                    </form>
                )}
            </Modal>

            {/* 3. Change Role Modal */}
            <Modal
                isOpen={Boolean(roleTargetUser)}
                onClose={() => {
                    setRoleTargetUser(null);
                    setRoleConfirmStep(false);
                }}
                title={roleConfirmStep ? 'Confirm Role Change' : 'Change User Role'}
                footer={
                    <>
                        <button
                            type="button"
                            className={styles.btnSecondary}
                            onClick={() => {
                                if (roleConfirmStep) {
                                    setRoleConfirmStep(false);
                                } else {
                                    setRoleTargetUser(null);
                                }
                            }}
                            disabled={changeRoleMutation.isPending}
                        >
                            {roleConfirmStep ? 'Back' : 'Cancel'}
                        </button>
                        <button
                            type="button"
                            className={styles.btnPrimary}
                            onClick={handleRoleConfirm}
                            disabled={
                                changeRoleMutation.isPending ||
                                selectedRoles.length === 0 ||
                                (areRolesUnchanged && !roleConfirmStep)
                            }
                        >
                            {changeRoleMutation.isPending
                                ? 'Updating...'
                                : roleConfirmStep
                                ? 'Confirm Role Update'
                                : 'Review Change'}
                        </button>
                    </>
                }
            >
                {roleTargetUser && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {roleError && <ErrorBanner message={roleError} />}

                        <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                            Target Account: <strong style={{ color: 'var(--color-text-primary)' }}>{roleTargetUser.email}</strong>
                            {' · '}Current Roles:{' '}
                            <strong style={{ color: 'var(--color-text-primary)' }}>
                                {roleTargetUser.roles.join(', ') || 'USER'}
                            </strong>
                        </div>

                        {!roleConfirmStep ? (
                            <>
                                <div className={styles.formGroup} style={{ marginBottom: 0 }}>
                                    <label className={styles.formLabel}>Assigned Roles (select one or more)</label>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        {availableRoles.map((r) => {
                                            const restricted =
                                                !actorIsSuperAdmin && r.name === 'SUPER_ADMIN';
                                            const checked = selectedRoles.includes(r.name);
                                            return (
                                                <label
                                                    key={r.id}
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'flex-start',
                                                        gap: '10px',
                                                        padding: '10px 12px',
                                                        borderRadius: '8px',
                                                        border: checked
                                                            ? '1px solid var(--color-primary, #E91E63)'
                                                            : '1px solid var(--color-border-subtle)',
                                                        background: checked
                                                            ? 'rgba(233, 30, 99, 0.08)'
                                                            : 'var(--surface-elevated, rgba(255,255,255,0.02))',
                                                        cursor: restricted ? 'not-allowed' : 'pointer',
                                                        opacity: restricted ? 0.55 : 1,
                                                    }}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        disabled={restricted}
                                                        onChange={() => toggleSelectedRole(r.name)}
                                                        style={{ marginTop: '3px', accentColor: 'var(--color-primary, #E91E63)' }}
                                                    />
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                                        <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-primary)' }}>
                                                            {r.name}
                                                            {restricted ? ' (SUPER_ADMIN only)' : ''}
                                                        </span>
                                                        {r.description && (
                                                            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>
                                                                {r.description}
                                                            </span>
                                                        )}
                                                    </div>
                                                </label>
                                            );
                                        })}
                                    </div>
                                    {!actorIsSuperAdmin && (
                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>
                                            As an ADMIN, you can assign USER and ADMIN roles. Only SUPER_ADMIN can grant or revoke SUPER_ADMIN.
                                        </div>
                                    )}
                                </div>

                                <div className={styles.formGroup} style={{ marginBottom: 0 }}>
                                    <label className={styles.formLabel} htmlFor="role-reason">Reason (optional)</label>
                                    <textarea
                                        id="role-reason"
                                        className={styles.formTextarea}
                                        rows={2}
                                        maxLength={500}
                                        value={roleReason}
                                        onChange={(e) => setRoleReason(e.target.value)}
                                        placeholder="Optional note recorded in the admin audit log..."
                                    />
                                </div>
                            </>
                        ) : (
                            <div
                                style={{
                                    padding: '14px',
                                    borderRadius: '8px',
                                    background: 'rgba(243, 156, 18, 0.1)',
                                    border: '1px solid rgba(243, 156, 18, 0.3)',
                                    fontSize: '13px',
                                    color: 'var(--color-text-primary)',
                                    lineHeight: 1.5,
                                }}
                            >
                                Are you sure you want to update{' '}
                                <strong>{roleTargetUser.email}</strong> from{' '}
                                <strong>{roleTargetUser.roles.join(', ') || 'USER'}</strong> to{' '}
                                <strong>{selectedRoles.join(', ')}</strong>? This action will be permanently recorded in the audit log.
                            </div>
                        )}
                    </div>
                )}
            </Modal>

            {/* 4. Suspend / Reactivate Modal */}
            <Modal
                isOpen={Boolean(statusTargetUser)}
                onClose={() => setStatusTargetUser(null)}
                title={nextStatus === 'SUSPENDED' ? 'Suspend User Account' : 'Reactivate User Account'}
                footer={
                    <>
                        <button
                            type="button"
                            className={styles.btnSecondary}
                            onClick={() => setStatusTargetUser(null)}
                            disabled={updateStatusMutation.isPending}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            form="admin-status-user-form"
                            className={nextStatus === 'SUSPENDED' ? styles.btnDanger : styles.btnPrimary}
                            disabled={updateStatusMutation.isPending}
                        >
                            {updateStatusMutation.isPending
                                ? 'Updating...'
                                : nextStatus === 'SUSPENDED'
                                ? 'Confirm Suspension'
                                : 'Confirm Reactivation'}
                        </button>
                    </>
                }
            >
                {statusTargetUser && (
                    <form id="admin-status-user-form" onSubmit={handleStatusSubmit}>
                        {statusError && <ErrorBanner message={statusError} />}

                        <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', lineHeight: 1.5, marginBottom: '16px' }}>
                            {nextStatus === 'SUSPENDED' ? (
                                <>
                                    Suspending <strong style={{ color: 'var(--color-text-primary)' }}>{statusTargetUser.email}</strong>{' '}
                                    will immediately revoke their active refresh tokens and block future sign-ins until reactivated.
                                </>
                            ) : (
                                <>
                                    Reactivating <strong style={{ color: 'var(--color-text-primary)' }}>{statusTargetUser.email}</strong>{' '}
                                    will restore account access and clear any recorded suspension reason.
                                </>
                            )}
                        </p>

                        <div className={styles.formGroup}>
                            <label className={styles.formLabel} htmlFor="status-select">Target Status</label>
                            <select
                                id="status-select"
                                className={styles.formSelect}
                                value={nextStatus}
                                onChange={(e) => setNextStatus(e.target.value as AdminUserStatus)}
                            >
                                <option value="SUSPENDED">SUSPENDED</option>
                                <option value="ACTIVE">ACTIVE</option>
                                <option value="INACTIVE">INACTIVE</option>
                            </select>
                        </div>

                        <div className={styles.formGroup}>
                            <label className={styles.formLabel} htmlFor="status-reason">
                                Reason {nextStatus === 'SUSPENDED' ? '(Required)' : '(Optional)'}
                            </label>
                            <textarea
                                id="status-reason"
                                className={styles.formTextarea}
                                rows={3}
                                maxLength={500}
                                required={nextStatus === 'SUSPENDED'}
                                value={statusReason}
                                onChange={(e) => setStatusReason(e.target.value)}
                                placeholder={
                                    nextStatus === 'SUSPENDED'
                                        ? 'Describe why this account is being suspended...'
                                        : 'Optional note for the audit log...'
                                }
                            />
                        </div>
                    </form>
                )}
            </Modal>
        </div>
    );
};

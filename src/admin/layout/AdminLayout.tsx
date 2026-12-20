import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
    LayoutDashboard,
    BookOpen,
    Layers,
    FolderKanban,
    FileText,
    FileImage,
    Users,
    Coins,
    LogOut,
    ArrowLeft,
    Menu,
    X,
    Shield,
    UploadCloud,
    Settings,
    Database
} from 'lucide-react';
import { useAuthStore } from '../../store/auth.store';
import { ThemeToggle } from '../../components/common/ThemeToggle';
import styles from './AdminLayout.module.css';

export const AdminLayout: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);
    const user = useAuthStore((s) => s.user);
    const logout = useAuthStore((s) => s.logout);

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const catalogNavItems = [
        { path: '/admin/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
        { path: '/admin/books', label: 'Books', icon: <BookOpen size={18} /> },
        { path: '/admin/series', label: 'Series', icon: <Layers size={18} /> },
        { path: '/admin/chapters', label: 'Chapters', icon: <FileText size={18} /> },
        { path: '/admin/uploads', label: 'Uploads & Ingestion', icon: <UploadCloud size={18} /> },
    ];

    const platformNavItems = [
        { path: '/admin/users', label: 'User Management', icon: <Users size={18} /> },
        { path: '/admin/database-backup', label: 'Database Backup', icon: <Database size={18} /> },
        { path: '/admin/pricing', label: 'Pricing / Coins', icon: <Coins size={18} /> },
        { path: '/admin/settings', label: 'Settings', icon: <Settings size={18} /> },
    ];

    const allNavItems = [...catalogNavItems, ...platformNavItems];

    // Current page title derived from path
    const currentNavItem = allNavItems.find((item) => location.pathname.startsWith(item.path));
    const pageTitle = currentNavItem ? currentNavItem.label : 'Admin Portal';

    return (
        <div className={styles.adminContainer}>
            {/* Mobile Backdrop */}
            <div
                className={`${styles.mobileOverlay} ${mobileOpen ? styles.mobileOverlayOpen : ''}`}
                onClick={() => setMobileOpen(false)}
            />

            {/* CMS Sidebar */}
            <aside className={`${styles.sidebar} ${mobileOpen ? styles.sidebarOpen : ''}`}>
                <div className={styles.sidebarBrand}>
                    <div className={styles.brandLogoGroup} onClick={() => { setMobileOpen(false); navigate('/admin/dashboard'); }} style={{ cursor: 'pointer' }}>
                        <img src="/Logo/logoEroticScan.svg" alt="eroticScan Logo" className={styles.brandLogoImg} />
                        <div className={styles.brandText}>
                            <div className={`${styles.brandName} berkshire-swash-regular`}>erotic<span>Scan</span></div>
                            <div className={styles.adminTag}><Shield size={10} style={{ display: 'inline', marginRight: 3 }} />CMS Portal</div>
                        </div>
                    </div>
                    <button
                        className={styles.sidebarCloseBtn}
                        onClick={() => setMobileOpen(false)}
                        aria-label="Close sidebar"
                    >
                        <X size={18} />
                    </button>
                </div>

                <nav className={styles.navSection}>
                    <div className={styles.navLabel}>Catalog Management</div>
                    {catalogNavItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            onClick={() => setMobileOpen(false)}
                            className={({ isActive }) =>
                                `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
                            }
                        >
                            {item.icon}
                            <span>{item.label}</span>
                        </NavLink>
                    ))}

                    <div className={styles.navLabel} style={{ marginTop: '12px' }}>Platform Operations</div>
                    {platformNavItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            onClick={() => setMobileOpen(false)}
                            className={({ isActive }) =>
                                `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
                            }
                        >
                            {item.icon}
                            <span>{item.label}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className={styles.sidebarFooter}>
                    <div style={{ marginBottom: '12px' }}>
                        <ThemeToggle variant="segmented" />
                    </div>
                    <div className={styles.readerBackLink} onClick={() => navigate('/')}>
                        <ArrowLeft size={16} />
                        <span>Return to Reader App</span>
                    </div>
                </div>
            </aside>

            {/* Main Content Wrapper */}
            <div className={styles.mainWrapper}>
                {/* Header */}
                <header className={styles.topHeader}>
                    <div className={styles.headerLeft}>
                        <button
                            className={styles.mobileMenuToggle}
                            onClick={() => setMobileOpen(!mobileOpen)}
                            aria-label="Toggle Navigation"
                        >
                            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
                        </button>
                        <div className={styles.headerTitle}>{pageTitle}</div>
                    </div>

                    <div className={styles.headerRight}>
                        <ThemeToggle variant="menu" />

                        <div className={styles.adminProfilePill}>
                            <img
                                src={user?.avatarUrl || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40' fill='%236366f1' viewBox='0 0 24 24'%3E%3Cpath d='M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'/%3E%3C/svg%3E"}
                                alt="Admin Avatar"
                                className={styles.adminAvatar}
                            />
                            <div className={styles.adminInfo}>
                                <span className={styles.adminEmail}>{user?.email || 'support@eroticscans.org'}</span>
                                <span className={styles.adminRoleBadge}>Administrator</span>
                            </div>
                        </div>

                        <button className={styles.btnLogout} onClick={handleLogout} title="Sign Out">
                            <LogOut size={14} />
                            <span>Logout</span>
                        </button>
                    </div>
                </header>

                {/* Main View Area */}
                <main className={styles.pageBody}>
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

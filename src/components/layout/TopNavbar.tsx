import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Search, Coins, Plus, User, Bookmark, Sparkles, LogOut, Shield, ArrowLeft, X, Flame } from 'lucide-react';
import { useUser } from '../../contexts/UserContext';
import { useAuth } from '../../contexts/AuthContext';
import { libraryService, type AppNotificationItem } from '../../services/libraryService';
import { STALE_TIMES } from '../../lib/queryClient';
import { queryKeys } from '../../lib/queryKeys';
import { ThemeToggle } from '../common/ThemeToggle';
import { DiscordIcon } from '../common/DiscordIcon';
import { BRAND } from '../../config/brand';
import styles from './Layout.module.css';

export const TopNavbar: React.FC<{ onSearchTrigger?: () => void }> = ({ onSearchTrigger }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { wallet, bookSeries, userLibrary } = useUser();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const userId = user?.userId || user?.id || '';
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotificationItem[]>([]);
  
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const unreadCountQuery = useQuery({
    queryKey: queryKeys.user.unreadCount(userId),
    queryFn: () => libraryService.getUnreadCount(),
    enabled: Boolean(isAuthenticated && userId),
    staleTime: STALE_TIMES.USER_DYNAMIC,
  });
  const unreadCount = isAuthenticated && userId ? (unreadCountQuery.data ?? 0) : 0;

  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([]);
    }
  }, [isAuthenticated]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSearch = (val: string) => {
    setSearchQuery(val);
    if (!val.trim()) {
      setSearchResults([]);
      return;
    }
    const filtered = bookSeries.filter(b => 
      b.title.toLowerCase().includes(val.toLowerCase()) ||
      (b.description && b.description.toLowerCase().includes(val.toLowerCase()))
    );
    setSearchResults(filtered.slice(0, 5));
  };

  const handleSearchResultClick = (seriesId: string) => {
    setSearchQuery('');
    setSearchResults([]);
    setShowSearchDropdown(false);
    setMobileSearchOpen(false);
    navigate(`/series/${seriesId}`);
  };

  const popularSeries = bookSeries.slice(0, 3);
  const topRecentSeries = [...bookSeries].reverse().slice(0, 3);

  const isActive = (path: string) => location.pathname === path;

  const renderSuggestions = () => (
    <div className={styles.suggestionsContainer}>
      <div className={styles.suggestionSection}>
        <div className={styles.suggestionHeader}>
          <Flame size={11} className={styles.suggestionIconFlame} fill="currentColor" />
          <span>Trending</span>
        </div>
        <div className={styles.suggestionList}>
          {popularSeries.map(b => (
            <div key={b.id} className={styles.suggestionItem} onClick={() => handleSearchResultClick(b.id)}>
              <img src={b.cover_image || ''} alt={b.title} className={styles.suggestionCover} />
              <div className={styles.suggestionInfo}>
                <div className={styles.suggestionTitle}>{b.title}</div>
                <div className={styles.suggestionMeta}>{b.status}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      
      <div className={styles.suggestionSection}>
        <div className={styles.suggestionHeader}>
          <Sparkles size={11} className={styles.suggestionIconSparkles} fill="currentColor" />
          <span>Recent</span>
        </div>
        <div className={styles.suggestionList}>
          {topRecentSeries.map(b => (
            <div key={b.id} className={styles.suggestionItem} onClick={() => handleSearchResultClick(b.id)}>
              <img src={b.cover_image || ''} alt={b.title} className={styles.suggestionCover} />
              <div className={styles.suggestionInfo}>
                <div className={styles.suggestionTitle}>{b.title}</div>
                <div className={styles.suggestionMeta}>{b.status}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <header className={styles.header}>
      <div className="prideAccentLine" />
      <div className={styles.headerContainer}>
        {mobileSearchOpen ? (
          <div className={styles.mobileSearchContainer}>
            <button 
              className={styles.mobileSearchBack} 
              onClick={() => {
                setMobileSearchOpen(false);
                setSearchQuery('');
                setSearchResults([]);
              }}
              aria-label="Close search"
            >
              <ArrowLeft size={20} />
            </button>
            <input 
              type="text" 
              placeholder="Search manga, series, creators..." 
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className={styles.mobileSearchInput}
              autoFocus
            />
            {searchQuery && (
              <button 
                className={styles.mobileSearchClear} 
                onClick={() => {
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
            
            <div className={`${styles.searchDropdown} ${styles.mobileSearchDropdown}`}>
              {searchQuery ? (
                searchResults.length > 0 ? (
                  searchResults.map(b => (
                    <div key={b.id} className={styles.searchItem} onClick={() => handleSearchResultClick(b.id)}>
                      <img src={b.cover_image || ''} alt={b.title} />
                      <div>
                        <div className={styles.searchTitle}>{b.title}</div>
                        <div className={styles.searchMeta}>{b.status}</div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className={styles.noSearch}>No results found</div>
                )
              ) : (
                renderSuggestions()
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Brand */}
            <Link to="/" className={styles.brand} style={{ textDecoration: 'none', color: 'inherit' }}>
              <img src="/Logo/logoEroticScan.svg" alt="eroticScan Logo" className={styles.brandLogoImg} />
              <div className={`${styles.brandName} berkshire-swash-regular`}>erotic<span>Scan</span></div>
            </Link>

            {/* Desktop Nav */}
            <nav className={styles.desktopNav} aria-label="Primary navigation">
              <ul>
                <li className={isActive('/') ? styles.activeLink : ''}><Link to="/" style={{ color: 'inherit', textDecoration: 'none' }}>Home</Link></li>
                <li className={location.pathname.startsWith('/series') ? styles.activeLink : ''}><Link to="/series" style={{ color: 'inherit', textDecoration: 'none' }}>Series</Link></li>
                <li className={isActive('/browse') ? styles.activeLink : ''}><Link to="/browse" style={{ color: 'inherit', textDecoration: 'none' }}>Browse</Link></li>
                <li className={isActive('/latest-chapters') ? styles.activeLink : ''}><Link to="/latest-chapters" style={{ color: 'inherit', textDecoration: 'none' }}>Latest Chapters</Link></li>
                <li className={isActive('/trending') ? styles.activeLink : ''}><Link to="/trending" style={{ color: 'inherit', textDecoration: 'none' }}>Trending</Link></li>
                <li className={isActive('/library') ? styles.activeLink : ''}><Link to="/library" style={{ color: 'inherit', textDecoration: 'none' }}>Library</Link></li>
              </ul>
            </nav>

            {/* Search & Actions */}
            <div className={styles.actions}>
              {/* Desktop Search */}
              <div className={styles.searchWrapper} ref={searchRef}>
                <Search className={styles.searchIcon} size={15} />
                <input 
                  type="text" 
                  placeholder="Search manga..." 
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  onFocus={() => setShowSearchDropdown(true)}
                  className={styles.searchInput}
                />
                {showSearchDropdown && (
                  <div className={styles.searchDropdown}>
                    {searchQuery ? (
                      searchResults.length > 0 ? (
                        searchResults.map(b => (
                          <div key={b.id} className={styles.searchItem} onClick={() => handleSearchResultClick(b.id)}>
                            <img src={b.cover_image || ''} alt={b.title} />
                            <div>
                              <div className={styles.searchTitle}>{b.title}</div>
                              <div className={styles.searchMeta}>{b.status}</div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className={styles.noSearch}>No results found</div>
                      )
                    ) : (
                      renderSuggestions()
                    )}
                  </div>
                )}
              </div>

              {/* Mobile Search Button */}
              <button 
                className={`${styles.navBtn} ${styles.mobileSearchBtn}`} 
                onClick={() => setMobileSearchOpen(true)}
                aria-label="Open search"
              >
                <Search size={18} />
              </button>

              {/* Discord Community Button — always visible */}
              <a
                href={BRAND.discordUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.discordNavBtn}
                aria-label="Join our Discord community"
                title="Join eroticScan on Discord"
              >
                <DiscordIcon size={16} />
                <span className={styles.discordNavLabel}>Discord</span>
              </a>

              {/* Wallet */}
              <div className={`${styles.walletPill} ${styles.desktopOnlyAction}`} onClick={() => navigate('/wallet')}>
                <Coins className={styles.coinIcon} size={14} />
                <span>{wallet?.balance || 0}</span>
                <span className={styles.walletAdd}><Plus size={9} /></span>
              </div>

              {/* Notifications */}
              {isAuthenticated && (
                <div style={{ position: 'relative' }} ref={notifRef}>
                  <button
                    type="button"
                    className={styles.navBtn}
                    aria-label="Notifications"
                    onClick={async () => {
                      const next = !notifOpen;
                      setNotifOpen(next);
                      if (next) {
                        const list = await libraryService.getNotifications(20).catch(() => []);
                        setNotifications(list);
                      }
                    }}
                    style={{ position: 'relative' }}
                  >
                    <Bell size={18} />
                    {unreadCount > 0 && (
                      <span
                        style={{
                          position: 'absolute',
                          top: 2,
                          right: 2,
                          minWidth: 16,
                          height: 16,
                          borderRadius: 999,
                          background: 'var(--color-primary)',
                          color: '#fff',
                          fontSize: 10,
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '0 4px',
                        }}
                      >
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>
                  {notifOpen && (
                    <div
                      className={styles.profileDropdown}
                      style={{ width: 300, maxHeight: 380, overflowY: 'auto', padding: '10px' }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <strong style={{ fontSize: 13 }}>Notifications</strong>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={async () => {
                              await libraryService.markAllNotificationsRead();
                              if (userId) {
                                queryClient.setQueryData(queryKeys.user.unreadCount(userId), 0);
                              }
                              setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
                            }}
                            style={{ background: 'none', border: 'none', color: 'var(--color-primary)', fontSize: 11.5, fontWeight: 600, cursor: 'pointer' }}
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      {notifications.length === 0 ? (
                        <p style={{ margin: '16px 0', textAlign: 'center', fontSize: 12, color: 'var(--color-text-muted)' }}>
                          No notifications yet. Follow a series to get chapter updates!
                        </p>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {notifications.map((n) => (
                            <div
                              key={n.id}
                              onClick={async () => {
                                if (!n.isRead) {
                                  await libraryService.markNotificationRead(n.id);
                                  if (userId) {
                                    queryClient.setQueryData<number>(
                                      queryKeys.user.unreadCount(userId),
                                      (c) => Math.max(0, (c ?? 0) - 1),
                                    );
                                  }
                                  setNotifications((prev) =>
                                    prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)),
                                  );
                                }
                                setNotifOpen(false);
                                if (n.targetType === 'CHAPTER' && n.bookId) {
                                  navigate(`/reader/${n.bookId}/${n.targetId}`);
                                } else if (n.targetType === 'BOOK') {
                                  navigate(`/book/${n.targetId}`);
                                } else {
                                  navigate(`/series/${n.targetId}`);
                                }
                              }}
                              style={{
                                padding: '8px 10px',
                                borderRadius: 8,
                                background: n.isRead ? 'transparent' : 'var(--color-brand-primary-subtle)',
                                border: '1px solid var(--color-border)',
                                cursor: 'pointer',
                              }}
                            >
                              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-primary)' }}>{n.title}</div>
                              <div style={{ fontSize: 11.5, color: 'var(--color-text-secondary)', marginTop: 2 }}>{n.message}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Theme Toggle */}
              <ThemeToggle variant="menu" />

              {/* Profile */}
              <div className={`${styles.profileWrapper} ${styles.desktopOnlyAction}`} ref={dropdownRef}>
                <img 
                  src={user?.avatarUrl || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40' fill='%236366f1' viewBox='0 0 24 24'%3E%3Cpath d='M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'/%3E%3C/svg%3E"} 
                  alt="Profile" 
                  className={styles.profileAvatar} 
                  onClick={() => setProfileOpen(!profileOpen)}
                />
                {profileOpen && (
                  <div className={styles.profileDropdown}>
                    <div className={styles.profileDropdownHeader}>
                      <div className={styles.profileName}>{user ? user.email.split('@')[0] : 'Guest User'}</div>
                      <div className={styles.profileEmail}>{user ? user.email : 'Sign in to access your library'}</div>
                    </div>
                    <div className={styles.profileMenu}>
                      <div className={styles.profileItem} onClick={() => { setProfileOpen(false); navigate('/library'); }}>
                        <Bookmark size={14} /> My Library ({userLibrary.length})
                      </div>
                      <div className={styles.profileItem} onClick={() => { setProfileOpen(false); navigate('/profile'); }}>
                        <User size={14} /> Account Settings
                      </div>
                      <div className={styles.profileItem} onClick={() => { setProfileOpen(false); navigate('/wallet'); }}>
                        <Coins size={14} /> My Coins ({wallet?.balance || 0})
                      </div>
                      <a
                        href={BRAND.discordUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.profileItem}
                        onClick={() => setProfileOpen(false)}
                        style={{ color: '#8b95ff', fontWeight: 600, textDecoration: 'none' }}
                      >
                        <DiscordIcon size={14} /> Join Discord Community
                      </a>
                      {isAdmin && (
                        <div className={styles.profileItem} onClick={() => { setProfileOpen(false); navigate('/admin'); }} style={{ color: 'var(--color-brand-primary)', fontWeight: 600 }}>
                          <Shield size={14} /> Admin Portal
                        </div>
                      )}
                      
                      <div style={{ padding: '8px 4px 4px 4px', borderTop: '1px solid var(--color-border-subtle)', margin: '4px 0' }}>
                        <div style={{ fontSize: '10px', color: 'var(--color-text-muted)', marginBottom: '6px', paddingLeft: '4px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Appearance</div>
                        <ThemeToggle variant="segmented" />
                      </div>

                      {isAuthenticated ? (
                        <div className={`${styles.profileItem} ${styles.signOut}`} onClick={async () => { setProfileOpen(false); await logout(); navigate('/login'); }}>
                          <LogOut size={14} /> Sign Out
                        </div>
                      ) : (
                        <div className={styles.profileItem} onClick={() => { setProfileOpen(false); navigate('/login'); }}>
                          <LogOut size={14} /> Sign In / Register
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </header>
  );
};

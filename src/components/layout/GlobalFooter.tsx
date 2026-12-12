import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { BRAND } from '../../config/brand';
import styles from './Layout.module.css';

interface FooterGroup {
  id: string;
  heading: string;
  links: Array<{ label: string; path: string }>;
}

const FOOTER_GROUPS: FooterGroup[] = [
  {
    id: 'explore',
    heading: 'Explore',
    links: [
      { label: 'Home', path: '/' },
      { label: 'Browse Catalog', path: '/browse' },
      { label: 'My Library', path: '/library' },
      { label: 'Coins & Wallet', path: '/wallet' },
      { label: 'Creator Studio', path: '/admin' },
    ],
  },
  {
    id: 'discover',
    heading: 'Discover Stories',
    links: [
      { label: 'Shonen Action', path: '/browse?genre=Action' },
      { label: 'Seinen Fantasy', path: '/browse?genre=Fantasy' },
      { label: 'Shojo Romance', path: '/browse?genre=Romance' },
      { label: 'Sci-Fi Cyberpunk', path: '/browse?genre=Cyberpunk' },
    ],
  },
  {
    id: 'policies',
    heading: 'Support',
    links: [
      { label: 'Contact Support', path: '/support' },
      { label: 'Coin Policy', path: '/coin-policy' },
    ],
  },
];

export const GlobalFooter: React.FC = () => {
  const navigate = useNavigate();
  const currentYear = new Date().getFullYear();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    explore: true,
    discover: true,
    policies: true,
  });

  const handleNavigate = (path: string) => {
    navigate(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <footer className={styles.globalFooter}>
      <div className={styles.footerTopAccent} aria-hidden="true" />
      <div className={styles.footerContainer}>
        <div className={styles.footerGrid}>
          {/* Brand Section */}
          <div className={styles.footerBrandCol}>
            <button
              type="button"
              className={styles.footerBrandBtn}
              onClick={() => handleNavigate('/')}
              aria-label="eroticScan Home"
            >
              <img
                src={BRAND.logoPath}
                alt={`${BRAND.name} Logo`}
                className={styles.brandLogoImg}
              />
              <span className={`${styles.brandName} berkshire-swash-regular`}>
                erotic<span>Scan</span>
              </span>
            </button>
            <p className={styles.footerDesc}>
              {BRAND.shortDescription}
            </p>
          </div>

          {/* Navigation, Discover Stories, Help & Policies */}
          {FOOTER_GROUPS.map((group) => {
            const isOpen = openGroups[group.id] ?? true;
            return (
              <div key={group.id} className={styles.footerCol}>
                <button
                  type="button"
                  className={styles.footerColToggle}
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={isOpen}
                  aria-controls={`footer-group-${group.id}`}
                >
                  <span className={styles.footerColHeading}>{group.heading}</span>
                  <ChevronDown
                    size={15}
                    className={`${styles.footerChevron} ${isOpen ? styles.footerChevronOpen : ''}`}
                    aria-hidden="true"
                  />
                </button>
                <h4 className={styles.footerColDesktopHeading}>{group.heading}</h4>
                <ul
                  id={`footer-group-${group.id}`}
                  className={`${styles.footerLinkList} ${!isOpen ? styles.footerLinkListCollapsed : ''}`}
                >
                  {group.links.map((link) => (
                    <li key={link.path}>
                      <button
                        type="button"
                        className={styles.footerLinkBtn}
                        onClick={() => handleNavigate(link.path)}
                      >
                        {link.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <div className={styles.footerCopyright}>
          <span>© {currentYear} eroticScan. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
};

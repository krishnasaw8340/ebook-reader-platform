import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { BRAND } from '../../config/brand';
import { DiscordIcon } from '../common/DiscordIcon';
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
      { label: 'Series Directory', path: '/series' },
      { label: 'Browse Catalog', path: '/browse' },
      { label: 'About eroticScan', path: '/about' },
    ],
  },
  {
    id: 'help',
    heading: 'Help & Info',
    links: [
      { label: 'Help & FAQ', path: '/help' },
      { label: 'Contact Support', path: '/support' },
      { label: 'Coin Policy', path: '/coin-policy' },
    ],
  },
  {
    id: 'policies',
    heading: 'Policies',
    links: [
      { label: 'Terms of Service', path: '/terms' },
      { label: 'Privacy Policy', path: '/privacy' },
      { label: 'Content & Age Policy', path: '/age-policy' },
      { label: 'Copyright & Takedown', path: '/copyright' },
    ],
  },
];

export const GlobalFooter: React.FC = () => {
  const currentYear = new Date().getFullYear();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    explore: true,
    help: true,
    policies: true,
  });

  const scrollTop = () => {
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
            <Link
              to="/"
              className={styles.footerBrandBtn}
              onClick={scrollTop}
              aria-label="eroticScan Home"
              style={{ textDecoration: 'none' }}
            >
              <img
                src={BRAND.logoPath}
                alt={`${BRAND.name} Logo`}
                className={styles.brandLogoImg}
              />
              <span className={`${styles.brandName} berkshire-swash-regular`}>
                erotic<span>Scan</span>
              </span>
            </Link>
            <p className={styles.footerDesc}>{BRAND.shortDescription}</p>
            <p className={styles.footerDesc} style={{ marginTop: 8 }}>
              <a
                href={`mailto:${BRAND.supportEmail}`}
                style={{ color: 'var(--color-text-secondary)' }}
              >
                {BRAND.supportEmail}
              </a>
            </p>
            <div style={{ marginTop: 12 }}>
              <a
                href={BRAND.discordUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.discordNavBtn}
                style={{ padding: '0 14px', height: 34 }}
              >
                <DiscordIcon size={15} />
                <span>Join Discord Community</span>
              </a>
            </div>
          </div>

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
                      <Link
                        to={link.path}
                        className={styles.footerLinkBtn}
                        onClick={scrollTop}
                        style={{ textDecoration: 'none', display: 'inline-block' }}
                      >
                        {link.label}
                      </Link>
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

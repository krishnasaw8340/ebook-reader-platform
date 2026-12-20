import React from 'react';
import { Hash, ExternalLink } from 'lucide-react';
import { BRAND } from '../../config/brand';
import { DiscordIcon } from '../common/DiscordIcon';
import styles from './DiscordCommunityBanner.module.css';

const COMMUNITY_CHANNELS = [
  'announcements',
  'new-series',
  'series-suggestion',
  'buy-coin',
  'website-status',
  'general',
];

export const DiscordCommunityBanner: React.FC = () => {
  return (
    <section className={styles.section} aria-labelledby="discord-community-heading">
      <div className={styles.card}>
        <div className={styles.identityCol}>
          <div className={styles.logoBadge}>
            <img
              src={BRAND.logoPath}
              alt={`${BRAND.name} Logo`}
              className={styles.logoImg}
              loading="lazy"
            />
            <span className={styles.discordCornerDot} aria-hidden="true">
              <DiscordIcon size={14} />
            </span>
          </div>

          <div className={styles.copyWrap}>
            <span className={styles.eyebrow}>
              <DiscordIcon size={13} />
              Official Discord Server
            </span>
            <h2 id="discord-community-heading" className={styles.heading}>
              Join {BRAND.name} on Discord
            </h2>
            <p className={styles.description}>
              Our main hub for new series alerts, announcements, coin support tickets, series suggestions, site status updates, and community chat.
            </p>
            <div className={styles.channelGrid} aria-label="Featured Discord channels">
              {COMMUNITY_CHANNELS.map((channel) => (
                <span key={channel} className={styles.channelPill}>
                  <Hash size={11} aria-hidden="true" />
                  {channel}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.ctaCol}>
          <a
            href={BRAND.discordUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.joinBtn}
          >
            <DiscordIcon size={18} />
            <span>Join Discord Server</span>
            <ExternalLink size={14} aria-hidden="true" />
          </a>
          <span className={styles.inviteHint}>{BRAND.discordLabel}</span>
        </div>
      </div>
    </section>
  );
};

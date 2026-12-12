import React, { useEffect, useRef } from 'react';
import {
  X,
  Coins,
  CheckCircle,
  ExternalLink,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUser } from '../../contexts/UserContext';
import { useCheckout } from '../../hooks/useCheckout';
import { formatPrice } from '../../utils/formatPrice';
import styles from './Modal.module.css';

interface RechargeModalProps {
  isOpen: boolean;
  onClose: () => void;
  message?: string;
  /** When set, checkout starts immediately for this package and redirects to Beezora Labs. */
  initialPackageId?: string | null;
}

const CELEBRATION_PARTICLES = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  x: Math.cos((i / 14) * Math.PI * 2) * 110,
  y: Math.sin((i / 14) * Math.PI * 2) * 110,
}));

export const RechargeModal: React.FC<RechargeModalProps> = ({
  isOpen,
  onClose,
  message,
  initialPackageId,
}) => {
  const { coinPackages, refreshWallet } = useUser();
  const { phase, session, error, start, reset } = useCheckout({
    onCompleted: refreshWallet,
  });

  // Auto-start when opened with a preselected package.
  const startedFor = useRef<string | null>(null);
  useEffect(() => {
    if (
      isOpen &&
      phase === 'idle' &&
      initialPackageId &&
      startedFor.current !== initialPackageId
    ) {
      startedFor.current = initialPackageId;
      void start(initialPackageId);
    }
    if (!isOpen) startedFor.current = null;
  }, [isOpen, initialPackageId, phase, start]);

  const handleClose = () => {
    if (phase !== 'creating' && phase !== 'redirecting') reset();
    onClose();
  };

  // Close shortly after celebration if completed while open
  useEffect(() => {
    if (phase !== 'success') return;
    const id = window.setTimeout(handleClose, 3000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const retry = () => {
    reset();
    startedFor.current = null;
  };

  const renderBody = () => {
    if (phase === 'creating') {
      return (
        <div className={styles.successScreen}>
          <Loader2 size={40} className={styles.spin} />
          <p>Preparing secure checkout…</p>
        </div>
      );
    }

    if (phase === 'awaiting' || phase === 'redirecting') {
      return (
        <div className={styles.successScreen}>
          <div className={styles.waitingRow} style={{ justifyContent: 'center', marginBottom: '0.85rem' }}>
            <Loader2 size={24} className={styles.spin} />
            <strong style={{ fontSize: '1.05rem', color: '#f8fafc' }}>
              Checkout opened in a new tab
            </strong>
          </div>
          <p className={styles.subtext} style={{ maxWidth: '340px', margin: '0 auto 1.25rem', lineHeight: '1.5' }}>
            Complete your payment on Beezora Labs. This window will automatically update as soon as your payment is confirmed.
          </p>
          {session?.checkoutUrl && (
            <a
              href={session.checkoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.primaryAction}
              style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
            >
              <span>Re-open Checkout Tab</span>
              <ExternalLink size={16} />
            </a>
          )}
        </div>
      );
    }

    if (phase === 'success') {
      return (
        <motion.div
          className={styles.successScreen}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
        >
          <div className={styles.celebration}>
            {CELEBRATION_PARTICLES.map((p) => (
              <motion.span
                key={p.id}
                className={styles.particle}
                initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }}
                animate={{ x: p.x, y: p.y, opacity: 0, scale: 1.2 }}
                transition={{ duration: 1.2, ease: 'easeOut' }}
              >
                🪙
              </motion.span>
            ))}
            <CheckCircle size={56} className={styles.successIcon} />
          </div>
          <h4>Payment confirmed!</h4>
          <p>Your coin balance has been successfully credited.</p>
        </motion.div>
      );
    }

    if (phase === 'expired' || phase === 'failed' || phase === 'error') {
      const text =
        phase === 'expired'
          ? 'This checkout expired. Please select a package to try again.'
          : phase === 'failed'
            ? 'The payment could not be completed. You have not been charged coins.'
            : error;
      return (
        <div className={styles.successScreen}>
          <AlertTriangle size={44} className={styles.warnIcon} />
          <p>{text}</p>
          <button className={styles.primaryAction} onClick={retry}>
            Choose a package
          </button>
        </div>
      );
    }

    // idle: package selection list
    return (
      <>
        {message && <div className={styles.noticeMessage}>{message}</div>}

        <p className={styles.subtext}>Select a package to refill your coin balance.</p>

        <div className={styles.packagesContainer}>
          {coinPackages.length === 0 && (
            <p className={styles.subtext}>No coin packages available right now.</p>
          )}
          {coinPackages.map((pack, index) => (
            <button
              key={pack.id}
              type="button"
              className={`${styles.packageRow} ${index === coinPackages.length - 1 && coinPackages.length > 2 ? styles.popularRow : ''}`}
              onClick={() => void start(pack.id)}
            >
              <div className={styles.packageInfo}>
                <div className={styles.packHeader}>
                  <span className={styles.coinCount}>
                    <Coins size={15} className={styles.coinIcon} /> {pack.coins} Coins
                  </span>
                </div>
                <span className={styles.packLabel}>{pack.name}</span>
              </div>
              <span className={styles.priceBtn}>{formatPrice(pack.price, pack.currency)}</span>
            </button>
          ))}
        </div>
      </>
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className={styles.overlay}>
          <motion.div
            className={styles.backdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
          />

          <motion.div
            className={`${styles.modalCard} glass`}
            initial={{ scale: 0.9, opacity: 0, y: 50 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 50 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
          >
            <div className={styles.modalHeader}>
              <h3>Recharge Wallet</h3>
              <button onClick={handleClose} className={styles.closeBtn} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <div className={styles.modalBody}>{renderBody()}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

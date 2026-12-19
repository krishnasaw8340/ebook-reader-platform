import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Coins, Plus, RefreshCw, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useUser } from '../../contexts/UserContext';
import { useAuthStore } from '../../store/auth.store';
import { paymentService } from '../../services/paymentService';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Seo } from '../../components/common/Seo';
import { RechargeModal } from '../../components/common/RechargeModal';
import { formatPrice } from '../../utils/formatPrice';
import styles from './Wallet.module.css';

export const Wallet: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { wallet, coinTransactions, coinPackages, refreshWallet, ensureWalletDetails, ensurePackages } = useUser();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) return;
    void ensureWalletDetails();
    void ensurePackages();
  }, [isAuthenticated, ensureWalletDetails, ensurePackages]);
  const [checkoutPackageId, setCheckoutPackageId] = useState<string | null>(null);
  const [rechargeOpen, setRechargeOpen] = useState(false);
  const [pendingSessionId, setPendingSessionId] = useState<string | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'info' | 'error';
    message: string;
  } | null>(null);

  const applySessionStatus = useCallback(
    (status: { paymentStatus: string; coinsCredited: number }) => {
      switch (status.paymentStatus) {
        case 'COMPLETED':
          setPendingSessionId(null);
          setStatusBanner({
            type: 'success',
            message: `Payment successful! ${status.coinsCredited} coins have been credited to your eroticScan wallet.`,
          });
          void refreshWallet();
          return true;
        case 'CANCELLED':
          setPendingSessionId(null);
          setStatusBanner({
            type: 'info',
            message: 'Checkout cancelled. No charges were made.',
          });
          return true;
        case 'FAILED':
          setPendingSessionId(null);
          setStatusBanner({
            type: 'error',
            message: 'Payment failed. Please try again.',
          });
          return true;
        case 'EXPIRED':
          setPendingSessionId(null);
          setStatusBanner({
            type: 'error',
            message: 'Checkout expired. Please start a new recharge.',
          });
          return true;
        case 'REFUNDED':
          setPendingSessionId(null);
          setStatusBanner({
            type: 'info',
            message: 'Payment refunded.',
          });
          void refreshWallet();
          return true;
        case 'ORDER_CREATED':
          setStatusBanner({
            type: 'info',
            message: 'Payment awaiting approval or capture. Checking status…',
          });
          return false;
        case 'APPROVED':
        case 'CAPTURED':
          setStatusBanner({
            type: 'info',
            message: 'Payment processing / fulfillment confirmation…',
          });
          return false;
        case 'PENDING':
        default:
          setStatusBanner({
            type: 'info',
            message: 'Payment awaiting confirmation…',
          });
          return false;
      }
    },
    [refreshWallet],
  );

  const checkSessionOnce = useCallback(
    async (sessionId: string) => {
      setCheckingStatus(true);
      try {
        const status = await paymentService.getCheckoutSessionStatus(sessionId);
        return applySessionStatus(status);
      } catch {
        setStatusBanner({
          type: 'error',
          message: 'Unable to verify payment status right now. Please try Refresh Status.',
        });
        return false;
      } finally {
        setCheckingStatus(false);
      }
    },
    [applySessionStatus],
  );

  // Verify return from external payment checkout against backend session status
  useEffect(() => {
    const sessionId = searchParams.get('sessionId') || searchParams.get('session_id');
    const paymentParam = searchParams.get('payment') || searchParams.get('status');

    if (!sessionId && !paymentParam) return;

    let cancelled = false;

    const verifyReturn = async () => {
      if (sessionId && isAuthenticated) {
        const terminal = await checkSessionOnce(sessionId);
        if (!cancelled && !terminal) {
          setPendingSessionId(sessionId);
        }
        if (!cancelled) {
          setSearchParams({}, { replace: true });
        }
        return;
      }

      if (paymentParam === 'cancelled') {
        setStatusBanner({
          type: 'info',
          message: 'Checkout cancelled. No charges were made.',
        });
      }
      setSearchParams({}, { replace: true });
    };

    void verifyReturn();
    return () => {
      cancelled = true;
    };
  }, [searchParams, isAuthenticated, checkSessionOnce, setSearchParams]);

  // Bounded polling (every 3s, max 10 attempts = 30s) while awaiting terminal settlement
  useEffect(() => {
    if (!pendingSessionId || !isAuthenticated) return;

    let cancelled = false;
    let attempts = 0;
    const MAX_ATTEMPTS = 10;

    const intervalId = window.setInterval(async () => {
      if (cancelled) return;
      attempts += 1;
      const terminal = await checkSessionOnce(pendingSessionId);
      if (terminal || attempts >= MAX_ATTEMPTS) {
        window.clearInterval(intervalId);
        if (!terminal && attempts >= MAX_ATTEMPTS && !cancelled) {
          setStatusBanner({
            type: 'info',
            message:
              'Payment is still awaiting confirmation. Click Refresh Status to check again.',
          });
        }
      }
    }, 3000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [pendingSessionId, isAuthenticated, checkSessionOnce]);

  const openRecharge = (packageId?: string) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    setCheckoutPackageId(packageId ?? null);
    setRechargeOpen(true);
  };

  const closeRecharge = () => {
    setRechargeOpen(false);
    setCheckoutPackageId(null);
  };

  return (
    <div className={styles.wallet}>
      <Seo
        title="Coins & Wallet – eroticScan"
        description="View your eroticScan coin balance and transaction history."
        noindex
      />
      <div className="main-container">
        <Breadcrumbs items={[{ label: 'Home', path: '/' }, { label: 'Coins & Wallet' }]} />

        {statusBanner && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '1rem 1.25rem',
              backgroundColor:
                statusBanner.type === 'success'
                  ? 'rgba(34, 197, 94, 0.15)'
                  : statusBanner.type === 'error'
                    ? 'rgba(239, 68, 68, 0.15)'
                    : 'rgba(168, 85, 247, 0.15)',
              border:
                statusBanner.type === 'success'
                  ? '1px solid rgba(34, 197, 94, 0.4)'
                  : statusBanner.type === 'error'
                    ? '1px solid rgba(239, 68, 68, 0.4)'
                    : '1px solid rgba(168, 85, 247, 0.4)',
              borderRadius: '10px',
              color:
                statusBanner.type === 'success'
                  ? '#4ade80'
                  : statusBanner.type === 'error'
                    ? '#fca5a5'
                    : '#e9d5ff',
              marginBottom: '1.5rem',
              fontSize: '0.95rem',
            }}
          >
            <CheckCircle2 size={20} />
            <span style={{ flex: 1 }}>{statusBanner.message}</span>
            {pendingSessionId && (
              <button
                type="button"
                onClick={() => void checkSessionOnce(pendingSessionId)}
                disabled={checkingStatus}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '0.4rem 0.75rem',
                  borderRadius: '8px',
                  border: '1px solid rgba(168, 85, 247, 0.5)',
                  background: 'rgba(168, 85, 247, 0.2)',
                  color: '#f3e8ff',
                  cursor: checkingStatus ? 'wait' : 'pointer',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                }}
              >
                <RefreshCw size={14} />
                <span>{checkingStatus ? 'Checking…' : 'Refresh Status'}</span>
              </button>
            )}
          </div>
        )}

        {/* Balance Box */}
        <div className={styles.balanceBox}>
          <Coins size={36} className={styles.coinIcon} />
          <div className={styles.balanceInfo}>
            <span className={styles.balanceLabel}>Current Reading Balance</span>
            <div className={styles.coinCount}>
              <motion.span
                key={wallet?.balance ?? 0}
                initial={{ scale: 0.8, opacity: 0.5 }}
                animate={{ scale: 1, opacity: 1 }}
              >
                {wallet?.balance ?? 0}
              </motion.span>
              <span> Coins</span>
            </div>
          </div>
          <button
            type="button"
            className={styles.addCoinsBtn}
            onClick={() => openRecharge()}
          >
            <Plus size={17} />
            Add Coins
          </button>
        </div>

        {/* Package selection */}
        <div className={styles.purchaseBlock}>
          <div className={styles.packagesWrapper}>
            <h3>Purchase Reading Coins</h3>
            <p className={styles.subtext}>Refill your wallet to unlock premium chapters.</p>

            {coinPackages.length === 0 ? (
              <p className={styles.subtext}>No coin packages available right now.</p>
            ) : (
              <div className={styles.packagesGrid}>
                {coinPackages.map((pack) => (
                  <button
                    key={pack.id}
                    className={styles.packageCard}
                    type="button"
                    onClick={() => openRecharge(pack.id)}
                  >
                    <span className={styles.packLabel}>{pack.name}</span>
                    <div className={styles.coinVal}>
                      <Coins size={20} />
                      <span>{pack.coins}</span>
                    </div>
                    <span className={styles.priceBtn}>
                      {formatPrice(pack.price, pack.currency)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Transaction History Logs */}
        <div className={styles.logsBlock}>
          <h3>Transaction History</h3>
          <div className={styles.tableWrapper}>
            {coinTransactions.length > 0 ? (
              <table className={styles.transactionsTable}>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Reason / Details</th>
                    <th>Coins Transacted</th>
                    <th>Type</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {coinTransactions.map((tx) => {
                    const isCredit = tx.type === 'Credit';
                    const sign = tx.coins > 0 ? '+' : '';

                    return (
                      <tr key={tx.id}>
                        <td>
                          {new Date(tx.created_at).toLocaleDateString()}{' '}
                          {new Date(tx.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td>{tx.reason}</td>
                        <td className={isCredit ? styles.positive : styles.negative}>
                          {sign}
                          {tx.coins} Coins
                        </td>
                        <td>{tx.type}</td>
                        <td>
                          <span className={styles.statusBadge}>
                            <ShieldCheck size={11} /> Settled
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className={styles.emptyLogs}>No wallet transaction history logged yet.</div>
            )}
          </div>
        </div>
      </div>

      <RechargeModal
        isOpen={rechargeOpen}
        initialPackageId={checkoutPackageId}
        onClose={closeRecharge}
      />
    </div>
  );
};

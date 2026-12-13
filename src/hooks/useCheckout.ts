import { useCallback, useEffect, useRef, useState } from 'react';
import { isAxiosError } from 'axios';
import {
  paymentService,
  type BeezoraCheckoutSession,
  type PaymentOrderView,
} from '../services/paymentService';

export type CheckoutPhase =
  | 'idle'
  | 'creating'
  | 'redirecting'
  | 'awaiting'
  | 'success'
  | 'expired'
  | 'failed'
  | 'error';

const POLL_INTERVAL_MS = 2500;

function errorMessage(err: unknown): string {
  if (isAxiosError(err)) {
    const message = err.response?.data?.message;
    if (typeof message === 'string') return message;
    if (err.response?.status === 503) return 'Payments are not available right now.';
    if (err.response?.status === 401) return 'Please log in to purchase coins.';
  }
  return 'Something went wrong. Please try again.';
}

interface Options {
  /** Called once when the server confirms payment fulfillment. */
  onCompleted: () => Promise<void> | void;
}

/**
 * Creates a Beezora checkout session and redirects to Beezora Labs with metadata.
 * Also monitors session status in the background if the user keeps the tab active.
 */
export function useCheckout({ onCompleted }: Options) {
  const [phase, setPhase] = useState<CheckoutPhase>('idle');
  const [session, setSession] = useState<BeezoraCheckoutSession | null>(null);
  const [legacyOrder, setLegacyOrder] = useState<PaymentOrderView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [lastPackageId, setLastPackageId] = useState<string | null>(null);
  const creatingRef = useRef(false);

  const onCompletedRef = useRef(onCompleted);
  useEffect(() => {
    onCompletedRef.current = onCompleted;
  }, [onCompleted]);

  const sessionId = session?.checkoutSessionId ?? null;
  const expiresAt = session?.expiresAt ?? null;

  const start = useCallback(async (packageId: string) => {
    if (creatingRef.current) return;
    creatingRef.current = true;
    setLastPackageId(packageId);
    setPhase('creating');
    setError(null);
    setSession(null);
    setLegacyOrder(null);
    try {
      const created = await paymentService.createCheckoutSession(packageId);
      setSession(created);
      setSecondsLeft(
        Math.max(0, Math.floor((new Date(created.expiresAt).getTime() - Date.now()) / 1000)),
      );
      setPhase('redirecting');

      // Open secure payment checkout in a new tab; RechargeModal provides a fallback link if popups are blocked
      if (created.checkoutUrl) {
        window.open(created.checkoutUrl, '_blank', 'noopener,noreferrer');
      }
      setPhase('awaiting');
    } catch (err) {
      setError(errorMessage(err));
      setPhase('error');
    } finally {
      creatingRef.current = false;
    }
  }, []);

  const reset = useCallback(() => {
    setPhase('idle');
    setSession(null);
    setLegacyOrder(null);
    setError(null);
    setSecondsLeft(0);
  }, []);

  // Poll while awaiting completion if user returns or keeps tab open
  useEffect(() => {
    if ((phase !== 'redirecting' && phase !== 'awaiting') || !sessionId) return;
    let cancelled = false;
    let inFlight = false;
    let pollCount = 0;
    const MAX_POLLS = 60;

    const tick = async () => {
      if (inFlight || cancelled) return;
      if (pollCount >= MAX_POLLS) return;
      pollCount += 1;
      inFlight = true;
      try {
        const latest = await paymentService.getCheckoutSessionStatus(sessionId);
        if (cancelled) return;

        if (latest.paymentStatus === 'COMPLETED' && latest.fulfillmentStatus === 'COMPLETED') {
          await onCompletedRef.current();
          if (!cancelled) setPhase('success');
        } else if (latest.paymentStatus === 'EXPIRED') {
          setPhase('expired');
        } else if (
          latest.paymentStatus === 'CANCELLED' ||
          latest.paymentStatus === 'FAILED' ||
          latest.fulfillmentStatus === 'FAILED'
        ) {
          setPhase('failed');
        }
      } catch {
        // Transient network error: keep polling
      } finally {
        inFlight = false;
      }
    };

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void tick();
      }
    };

    const id = window.setInterval(() => void tick(), POLL_INTERVAL_MS);
    window.addEventListener('focus', onVisibilityOrFocus);
    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    return () => {
      cancelled = true;
      window.clearInterval(id);
      window.removeEventListener('focus', onVisibilityOrFocus);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
    };
  }, [phase, sessionId]);

  // Countdown timer to expiration synced to server expiresAt
  useEffect(() => {
    if ((phase !== 'redirecting' && phase !== 'awaiting') || !expiresAt || !sessionId) return;
    let expiredChecked = false;

    const update = () => {
      const remaining = Math.max(
        0,
        Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000),
      );
      setSecondsLeft(remaining);
      if (remaining === 0 && !expiredChecked) {
        expiredChecked = true;
        void paymentService
          .getCheckoutSessionStatus(sessionId)
          .then((latest) => {
            if (latest.paymentStatus === 'COMPLETED' && latest.fulfillmentStatus === 'COMPLETED') {
              void onCompletedRef.current();
              setPhase('success');
            } else if (
              latest.paymentStatus !== 'APPROVED' &&
              latest.paymentStatus !== 'CAPTURED'
            ) {
              setPhase('expired');
            }
          })
          .catch(() => {
            setPhase('expired');
          });
      }
    };

    update();
    const id = window.setInterval(update, 1000);
    window.addEventListener('focus', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, [phase, expiresAt, sessionId]);

  return {
    phase,
    session,
    order: legacyOrder,
    error,
    secondsLeft,
    lastPackageId,
    start,
    reset,
  };
}

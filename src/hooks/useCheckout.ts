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

  const onCompletedRef = useRef(onCompleted);
  useEffect(() => {
    onCompletedRef.current = onCompleted;
  }, [onCompleted]);

  const sessionId = session?.checkoutSessionId ?? null;
  const expiresAt = session?.expiresAt ?? null;

  const start = useCallback(async (packageId: string) => {
    setPhase('creating');
    setError(null);
    setSession(null);
    setLegacyOrder(null);
    try {
      const created = await paymentService.createCheckoutSession(packageId);
      setSession(created);
      setPhase('redirecting');

      // Seamlessly redirect to Beezora Labs with complete metadata
      // Open Beezora Labs in a new tab with complete metadata
      if (created.checkoutUrl) {
        window.location.href = created.checkoutUrl;
        window.open(created.checkoutUrl, '_blank', 'noopener,noreferrer');
      }
      setPhase('awaiting');
    } catch (err) {
      setError(errorMessage(err));
      setPhase('error');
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

    const tick = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const latest = await paymentService.getCheckoutSessionStatus(sessionId);
        if (cancelled) return;

        if (latest.fulfillmentStatus === 'COMPLETED') {
          await onCompletedRef.current();
          if (!cancelled) setPhase('success');
        } else if (latest.paymentStatus === 'EXPIRED') {
          setPhase('expired');
        } else if (latest.paymentStatus === 'CANCELLED' || latest.fulfillmentStatus === 'FAILED') {
          setPhase('failed');
        }
      } catch {
        // Transient network error: keep polling
      } finally {
        inFlight = false;
      }
    };

    const id = window.setInterval(() => void tick(), POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [phase, sessionId]);

  // Countdown timer to expiration
  useEffect(() => {
    if ((phase !== 'redirecting' && phase !== 'awaiting') || !expiresAt) return;
    const update = () =>
      setSecondsLeft(Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000)));
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [phase, expiresAt]);

  return {
    phase,
    session,
    order: legacyOrder,
    error,
    secondsLeft,
    start,
    reset,
  };
}

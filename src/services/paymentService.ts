import { api } from './api';

export type PaymentOrderStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'EXPIRED';

export interface PaymentOrderView {
  id: string;
  status: PaymentOrderStatus;
  coinsAmount: number;
  priceAmount: string;
  currency: string;
  checkoutUrl: string | null;
  orderCode: string | null;
  discordUrl: string | null;
  expiresAt: string;
  completedAt: string | null;
}

export interface BeezoraCheckoutSession {
  checkoutSessionId: string;
  checkoutUrl: string;
  expiresAt: string;
  metadata?: {
    code: string;
    sessionId: string;
    packageId: string;
    packageName: string;
    coins: number;
    baseCoins: number;
    bonusCoins: number;
    amount: number;
    currency: string;
    returnUrl: string;
    cancelUrl: string;
  };
}

export interface CheckoutSessionStatus {
  checkoutSessionId: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  coinsCredited: number;
  completedAt: string | null;
}

export const paymentService = {
  /**
   * Beezora Labs Integration:
   * POST /api/payment-sessions
   * Creates a checkout session and returns the Beezora Labs URL populated with all metadata.
   */
  createCheckoutSession: async (packageId: string): Promise<BeezoraCheckoutSession> => {
    const { data } = await api.post<{
      success: boolean;
      data: BeezoraCheckoutSession;
    }>('/payment-sessions', {
      packageId,
    });
    return data.data;
  },

  /**
   * GET /api/payment-sessions/:id/status
   */
  getCheckoutSessionStatus: async (sessionId: string): Promise<CheckoutSessionStatus> => {
    const { data } = await api.get<{
      success: boolean;
      data: CheckoutSessionStatus;
    }>(`/payment-sessions/${sessionId}/status`);
    return data.data;
  },

  /** POST /payment/orders/create (Legacy / direct fallback) */
  createOrder: async (packageId: string): Promise<PaymentOrderView> => {
    const { data } = await api.post<PaymentOrderView>('/payment/orders/create', {
      packageId,
    });
    return data;
  },

  /** GET /payment/orders/:id/status (Legacy / direct fallback) */
  getOrderStatus: async (orderId: string): Promise<PaymentOrderView> => {
    const { data } = await api.get<PaymentOrderView>(
      `/payment/orders/${orderId}/status`,
    );
    return data;
  },
};

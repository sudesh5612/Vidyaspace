/**
 * Razorpay SDK Configuration
 * Initialize and configure Razorpay client for payment processing
 */
import Razorpay from 'razorpay';
import crypto from 'crypto';
import { config } from './env';
import logger from './logger';
import { createMockRazorpayClient } from './razorpay.mock';

/**
 * Determine if we should use mock Razorpay
 * Use mock when:
 * 1. USE_MOCK_RAZORPAY env variable is set to 'true'
 * 2. OR Razorpay credentials are not configured (empty or placeholder values)
 */
const useMockRazorpay =
  process.env.USE_MOCK_RAZORPAY === 'true' ||
  !config.razorpay.keyId ||
  !config.razorpay.keySecret ||
  config.razorpay.keyId === '' ||
  config.razorpay.keySecret === '';

// Initialize Razorpay instance (real or mock)
export const razorpayClient = useMockRazorpay
  ? (createMockRazorpayClient({
      key_id: config.razorpay.keyId || 'mock_key_id',
      key_secret: config.razorpay.keySecret || 'mock_key_secret',
    }) as any)
  : new Razorpay({
      key_id: config.razorpay.keyId,
      key_secret: config.razorpay.keySecret,
    });

if (useMockRazorpay) {
  logger.warn('⚠️  Using MOCK Razorpay client - Real payments will not be processed!');
  logger.info('💡 Set USE_MOCK_RAZORPAY=false and provide real credentials to use production Razorpay');
} else {
  logger.info('✅ Using real Razorpay client');
}

/**
 * Verify Razorpay webhook signature
 * @param payload - Raw request body
 * @param signature - x-razorpay-signature header
 * @param secret - Webhook secret
 * @returns boolean indicating if signature is valid
 */
export function verifyWebhookSignature(
  payload: string,
  signature: string,
  secret: string = config.razorpay.webhookSecret
): boolean {
  try {
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  } catch (error) {
    logger.error('Failed to verify webhook signature:', error);
    return false;
  }
}

/**
 * Generate Razorpay signature for payment verification
 * @param orderId - Razorpay order ID
 * @param paymentId - Razorpay payment ID
 * @param secret - Key secret
 * @returns Generated signature
 */
export function generatePaymentSignature(
  orderId: string,
  paymentId: string,
  secret: string = config.razorpay.keySecret
): string {
  const payload = `${orderId}|${paymentId}`;
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

/**
 * Verify payment signature
 * @param orderId - Razorpay order ID
 * @param paymentId - Razorpay payment ID
 * @param signature - Signature to verify
 * @param secret - Key secret
 * @returns boolean indicating if signature is valid
 */
export function verifyPaymentSignature(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string = config.razorpay.keySecret
): boolean {
  try {
    const expectedSignature = generatePaymentSignature(orderId, paymentId, secret);
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  } catch (error) {
    logger.error('Failed to verify payment signature:', error);
    return false;
  }
}

/**
 * Calculate GST amount
 * @param amountCents - Amount in smallest currency unit (paise for INR)
 * @param gstRate - GST rate in percentage (default 18% for SaaS in India)
 * @returns Object with base amount, GST amount, and total
 */
export function calculateGST(
  amountCents: number,
  gstRate: number = 18
): {
  baseAmount: number;
  gstAmount: number;
  totalAmount: number;
} {
  const baseAmount = Math.round((amountCents * 100) / (100 + gstRate));
  const gstAmount = amountCents - baseAmount;
  return {
    baseAmount,
    gstAmount,
    totalAmount: amountCents,
  };
}

/**
 * Format amount for Razorpay (convert to smallest currency unit)
 * @param amount - Amount in currency unit (e.g., rupees)
 * @param currency - Currency code (default INR)
 * @returns Amount in smallest currency unit (paise)
 */
export function formatAmountForRazorpay(
  amount: number,
  currency: string = 'INR'
): number {
  // For INR and most currencies, multiply by 100
  // For zero-decimal currencies (JPY, KRW), return as is
  const zeroDecimalCurrencies = ['JPY', 'KRW', 'VND', 'CLP'];
  if (zeroDecimalCurrencies.includes(currency.toUpperCase())) {
    return Math.round(amount);
  }
  return Math.round(amount * 100);
}

/**
 * Format amount from Razorpay (convert from smallest currency unit)
 * @param amountCents - Amount in smallest currency unit
 * @param currency - Currency code (default INR)
 * @returns Amount in currency unit
 */
export function formatAmountFromRazorpay(
  amountCents: number,
  currency: string = 'INR'
): number {
  const zeroDecimalCurrencies = ['JPY', 'KRW', 'VND', 'CLP'];
  if (zeroDecimalCurrencies.includes(currency.toUpperCase())) {
    return amountCents;
  }
  return amountCents / 100;
}

/**
 * Validate Razorpay configuration
 */
export function validateRazorpayConfig(): void {
  if (!config.razorpay.keyId) {
    throw new Error('RAZORPAY_KEY_ID is not configured');
  }
  if (!config.razorpay.keySecret) {
    throw new Error('RAZORPAY_KEY_SECRET is not configured');
  }
  if (!config.razorpay.webhookSecret) {
    logger.warn('RAZORPAY_WEBHOOK_SECRET is not configured. Webhook verification will fail.');
  }
  logger.info('Razorpay configuration validated successfully');
}

// Export types for convenience
export type { Razorpay };

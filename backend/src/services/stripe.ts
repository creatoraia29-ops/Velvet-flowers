import crypto from 'node:crypto';
import Stripe from 'stripe';
import { env, isStripeLiveTestConfigured } from '../config/env.js';

export const stripe = isStripeLiveTestConfigured
  ? new Stripe(env.STRIPE_SECRET_KEY)
  : null;

/**
 * Generates a real Stripe-compatible HMAC-SHA256 signature header
 * for local Stripe Test Simulator webhook verification.
 */
export function generateStripeSignature(payload: string, secret = env.STRIPE_WEBHOOK_SECRET): string {
  const timestamp = Math.floor(Date.now() / 1000);
  const signedPayload = `${timestamp}.${payload}`;
  const signature = crypto
    .createHmac('sha256', secret)
    .update(signedPayload, 'utf8')
    .digest('hex');
  return `t=${timestamp},v1=${signature}`;
}

/**
 * Verifies Stripe-Signature header using official Stripe SDK when configured,
 * or equivalent timing-safe HMAC-SHA256 verification for local test secret.
 */
export function verifyStripeWebhook(
  rawBody: Buffer,
  signatureHeader: string | undefined,
): { id: string; type: string; data: { object: Record<string, unknown> } } {
  if (!signatureHeader) {
    throw new Error('Отсутствует заголовок Stripe-Signature');
  }

  if (stripe) {
    const event = stripe.webhooks.constructEvent(rawBody, signatureHeader, env.STRIPE_WEBHOOK_SECRET);
    return event as unknown as { id: string; type: string; data: { object: Record<string, unknown> } };
  }

  // Timing-safe verification matching Stripe's v1 scheme (t=...,v1=...)
  const parts = Object.fromEntries(
    signatureHeader.split(',').map((part) => {
      const [k, v] = part.split('=');
      return [k?.trim(), v?.trim()];
    }),
  );

  const timestamp = parts.t;
  const receivedSig = parts.v1;
  if (!timestamp || !receivedSig) {
    throw new Error('Некорректный формат заголовка Stripe-Signature');
  }

  const expectedSig = crypto
    .createHmac('sha256', env.STRIPE_WEBHOOK_SECRET)
    .update(`${timestamp}.${rawBody.toString('utf8')}`, 'utf8')
    .digest('hex');

  const a = Buffer.from(receivedSig, 'hex');
  const b = Buffer.from(expectedSig, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw new Error('Недействительная подпись Stripe-Signature');
  }

  return JSON.parse(rawBody.toString('utf8'));
}

import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("STRIPE_SECRET_KEY is not set in environment variables");
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2024-12-18.acacia",
  typescript: true,
});

// Price IDs
export const PRICE_IDS = {
  FREE: "price_1SXqUL124PPhBMbEi5zdKhco",
  PRO: "price_1SXqUw124PPhBMbEvCiRciCe",
  UNLIMITED: "price_1SXqVM124PPhBMbES92HkVNE",
} as const;

// Email limits per plan
export const EMAIL_LIMITS = {
  FREE: 10,
  PRO: 200,
  UNLIMITED: Infinity,
} as const;

// Plan names
export const PLAN_NAMES = {
  FREE: "Free",
  PRO: "Pro",
  UNLIMITED: "Unlimited",
} as const;

export type PlanType = keyof typeof EMAIL_LIMITS;


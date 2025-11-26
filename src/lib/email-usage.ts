import { adminDb } from "@/lib/firebase-admin";
import { EMAIL_LIMITS } from "@/lib/stripe";

export type PlanType = "FREE" | "PRO" | "UNLIMITED";

export interface EmailUsage {
  count: number;
  resetDate: string;
}

export interface UserSubscription {
  status: string;
  plan: PlanType;
  priceId: string;
  subscriptionId?: string;
  customerId?: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
}

/**
 * Get user's current subscription and email usage
 */
export async function getUserSubscription(userId: string): Promise<{
  subscription: UserSubscription | null;
  emailUsage: EmailUsage | null;
}> {
  try {
    const userDoc = await adminDb.collection("users").doc(userId).get();
    const userData = userDoc.data();

    // Default to free plan if no subscription
    const subscription: UserSubscription = userData?.subscription || {
      status: "active",
      plan: "FREE",
      priceId: "price_1SXqUL124PPhBMbEi5zdKhco",
      currentPeriodStart: new Date().toISOString(),
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    };

    // Get or initialize email usage
    let emailUsage: EmailUsage = userData?.emailUsage || {
      count: 0,
      resetDate: subscription.currentPeriodEnd,
    };

    // Reset count if period has ended
    const resetDate = new Date(emailUsage.resetDate);
    const now = new Date();
    if (now > resetDate) {
      emailUsage = {
        count: 0,
        resetDate: subscription.currentPeriodEnd,
      };
      // Update in Firestore
      await adminDb.collection("users").doc(userId).set(
        { emailUsage },
        { merge: true }
      );
    }

    return { subscription, emailUsage };
  } catch (error) {
    console.error("Error getting user subscription:", error);
    // Return free plan as fallback
    return {
      subscription: {
        status: "active",
        plan: "FREE",
        priceId: "price_1SXqUL124PPhBMbEi5zdKhco",
        currentPeriodStart: new Date().toISOString(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      },
      emailUsage: {
        count: 0,
        resetDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      },
    };
  }
}

/**
 * Check if user can send more emails
 */
export async function canSendEmail(userId: string): Promise<{
  allowed: boolean;
  remaining: number;
  limit: number;
  plan: PlanType;
}> {
  const { subscription, emailUsage } = await getUserSubscription(userId);
  const limit = EMAIL_LIMITS[subscription.plan];
  const remaining = limit === Infinity ? Infinity : limit - emailUsage.count;
  const allowed = limit === Infinity || emailUsage.count < limit;

  return {
    allowed,
    remaining: remaining === Infinity ? -1 : remaining,
    limit: limit === Infinity ? -1 : limit,
    plan: subscription.plan,
  };
}

/**
 * Increment email usage count
 */
export async function incrementEmailUsage(userId: string): Promise<void> {
  try {
    const { emailUsage, subscription } = await getUserSubscription(userId);
    
    const newCount = emailUsage.count + 1;
    const resetDate = subscription.currentPeriodEnd;

    await adminDb.collection("users").doc(userId).set(
      {
        emailUsage: {
          count: newCount,
          resetDate,
        },
      },
      { merge: true }
    );
  } catch (error) {
    console.error("Error incrementing email usage:", error);
  }
}


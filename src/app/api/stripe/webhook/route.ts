import { NextResponse } from "next/server";
import { stripe, PRICE_IDS, EMAIL_LIMITS, PLAN_NAMES } from "@/lib/stripe";
import { adminDb } from "@/lib/firebase-admin";
import Stripe from "stripe";

export const dynamic = 'force-dynamic';

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

export async function POST(request: Request) {
  if (!stripe) {
    return NextResponse.json(
      { error: "Stripe is not configured. Please set STRIPE_SECRET_KEY in environment variables." },
      { status: 500 }
    );
  }

  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature || !webhookSecret) {
    return NextResponse.json(
      { error: "Missing signature or webhook secret" },
      { status: 400 }
    );
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json(
      { error: "Webhook signature verification failed" },
      { status: 400 }
    );
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;
        const planName = session.metadata?.planName;

        if (!userId) {
          console.error("No userId in checkout session metadata");
          break;
        }

        // Get subscription details
        const subscriptionId = session.subscription as string;
        const subscription = (await stripe.subscriptions.retrieve(subscriptionId)) as any;
        const priceId = subscription.items.data[0]?.price.id;

        // Determine plan type
        let planType: "FREE" | "PRO" | "UNLIMITED" = "FREE";
        if (priceId === PRICE_IDS.PRO) planType = "PRO";
        else if (priceId === PRICE_IDS.UNLIMITED) planType = "UNLIMITED";

        // Update user subscription in Firestore
        await adminDb.collection("users").doc(userId).set(
          {
            subscription: {
              status: subscription.status,
              plan: planType,
              priceId,
              subscriptionId,
              customerId: subscription.customer as string,
              currentPeriodStart: new Date((subscription.current_period_start || subscription.currentPeriodStart) * 1000).toISOString(),
              currentPeriodEnd: new Date((subscription.current_period_end || subscription.currentPeriodEnd) * 1000).toISOString(),
            },
            emailUsage: {
              count: 0,
              resetDate: new Date((subscription.current_period_end || subscription.currentPeriodEnd) * 1000).toISOString(),
            },
          },
          { merge: true }
        );

        console.log(`Subscription created for user ${userId}: ${planType}`);
        break;
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object as any;
        const customerId = subscription.customer as string;

        // Find user by customer ID
        const userQuery = await adminDb
          .collection("users")
          .where("stripeCustomerId", "==", customerId)
          .limit(1)
          .get();

        if (userQuery.empty) {
          console.error(`No user found for customer ${customerId}`);
          break;
        }

        const userId = userQuery.docs[0].id;
        const priceId = subscription.items.data[0]?.price.id;

        let planType: "FREE" | "PRO" | "UNLIMITED" = "FREE";
        if (priceId === PRICE_IDS.PRO) planType = "PRO";
        else if (priceId === PRICE_IDS.UNLIMITED) planType = "UNLIMITED";

        await adminDb.collection("users").doc(userId).set(
          {
            subscription: {
              status: subscription.status,
              plan: planType,
              priceId,
              subscriptionId: subscription.id,
              customerId,
              currentPeriodStart: new Date((subscription.current_period_start || subscription.currentPeriodStart) * 1000).toISOString(),
              currentPeriodEnd: new Date((subscription.current_period_end || subscription.currentPeriodEnd) * 1000).toISOString(),
            },
          },
          { merge: true }
        );

        console.log(`Subscription updated for user ${userId}: ${planType}`);
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        // Find user by customer ID
        const userQuery = await adminDb
          .collection("users")
          .where("stripeCustomerId", "==", customerId)
          .limit(1)
          .get();

        if (userQuery.empty) {
          console.error(`No user found for customer ${customerId}`);
          break;
        }

        const userId = userQuery.docs[0].id;

        // Downgrade to free plan
        await adminDb.collection("users").doc(userId).set(
          {
            subscription: {
              status: "canceled",
              plan: "FREE",
              priceId: PRICE_IDS.FREE,
              currentPeriodStart: new Date().toISOString(),
              currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
            },
            emailUsage: {
              count: 0,
              resetDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
            },
          },
          { merge: true }
        );

        console.log(`Subscription canceled for user ${userId}, downgraded to Free`);
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook handler error:", error);
    return NextResponse.json(
      { error: "Webhook handler failed" },
      { status: 500 }
    );
  }
}


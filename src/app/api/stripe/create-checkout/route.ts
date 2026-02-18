import { NextResponse } from "next/server";
import { stripe, PRICE_IDS } from "@/lib/stripe";
import { adminDb } from "@/lib/firebase-admin";

export async function POST(request: Request) {
  try {
    if (!stripe) {
      return NextResponse.json(
        { error: "Stripe is not configured. Please set STRIPE_SECRET_KEY in environment variables." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { userId, priceId, planName } = body;

    if (!userId || !priceId) {
      return NextResponse.json(
        { error: "Missing userId or priceId" },
        { status: 400 }
      );
    }

    // Get user's email from Firestore
    const userDoc = await adminDb.collection("users").doc(userId).get();
    const userData = userDoc.data();
    const userEmail = userData?.email || null;

    // Create or retrieve Stripe customer
    let customerId: string;
    
    if (userData?.stripeCustomerId) {
      // Verify the customer still exists in Stripe
      try {
        await stripe.customers.retrieve(userData.stripeCustomerId);
        customerId = userData.stripeCustomerId;
      } catch (customerError: any) {
        // Customer doesn't exist in Stripe, create a new one
        if (customerError.code === 'resource_missing') {
          console.log(`Customer ${userData.stripeCustomerId} not found in Stripe, creating new customer`);
          const customer = await stripe.customers.create({
            email: userEmail || undefined,
            metadata: {
              userId,
            },
          });
          customerId = customer.id;

          // Update Firestore with new customer ID
          await adminDb.collection("users").doc(userId).set({
            stripeCustomerId: customerId,
          }, { merge: true });
        } else {
          throw customerError;
        }
      }
    } else {
      // Create new Stripe customer
      const customer = await stripe.customers.create({
        email: userEmail || undefined,
        metadata: {
          userId,
        },
      });
      customerId = customer.id;

      // Save customer ID to Firestore
      await adminDb.collection("users").doc(userId).set({
        stripeCustomerId: customerId,
      }, { merge: true });
    }

    // Handle free plan differently (no checkout needed)
    if (priceId === PRICE_IDS.FREE) {
      // Update user to free plan
      await adminDb.collection("users").doc(userId).set(
        {
          subscription: {
            status: "active",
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

      return NextResponse.json({
        success: true,
        message: "Switched to Free plan",
      });
    }

    // Create checkout session for paid plans
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ["card"],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: "subscription",
      success_url: `${baseUrl}/pricing?success=true`,
      cancel_url: `${baseUrl}/pricing?canceled=true`,
      metadata: {
        userId,
        planName,
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Stripe checkout error:", error);
    return NextResponse.json(
      {
        error: "Failed to create checkout session",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}


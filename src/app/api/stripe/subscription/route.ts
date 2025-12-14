import { NextResponse } from "next/server";
import { getUserSubscription } from "@/lib/email-usage";
import { EMAIL_LIMITS } from "@/lib/stripe";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json(
        { error: "Missing userId" },
        { status: 400 }
      );
    }

    const { subscription, emailUsage } = await getUserSubscription(userId);
    const limit = EMAIL_LIMITS[subscription.plan];
    const remaining = limit === Infinity ? -1 : limit - emailUsage.count;

    // Transform emailUsage to match expected format
    const formattedEmailUsage = {
      used: emailUsage.count,
      limit: limit === Infinity ? -1 : limit,
      remaining,
      plan: subscription.plan,
    };

    return NextResponse.json({
      subscription,
      emailUsage: formattedEmailUsage,
    });
  } catch (error) {
    console.error("Error fetching subscription:", error);
    return NextResponse.json(
      { error: "Failed to fetch subscription" },
      { status: 500 }
    );
  }
}


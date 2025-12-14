import { NextResponse } from "next/server";
import { adminDb, adminAuth } from "@/lib/firebase-admin";

export const dynamic = 'force-dynamic';

// Admin emails that can access this endpoint
const ADMIN_EMAILS = [
  "y.w.moustafa123@gmail.com",
];

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const adminEmail = searchParams.get("adminEmail");

    // Check if requester is admin
    if (!adminEmail || !ADMIN_EMAILS.includes(adminEmail)) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Get all users from Firestore
    const usersSnapshot = await adminDb.collection("users").get();
    
    // Fetch user details from Firebase Auth for each user
    const users = await Promise.all(
      usersSnapshot.docs.map(async (doc) => {
        const data = doc.data();
        const userId = doc.id;
        
        // Try to get email from Firebase Auth
        let authEmail = "";
        let authName = "";
        try {
          const authUser = await adminAuth.getUser(userId);
          authEmail = authUser.email || "";
          authName = authUser.displayName || "";
        } catch {
          // User might not exist in Auth anymore
        }
        
        const email = data.email || authEmail || "No email";
        const name = data.name || data.displayName || authName || email;
        
        return {
          id: userId,
          email: email,
          name: name,
          plan: data.subscription?.plan || "FREE",
          emailUsage: data.emailUsage?.count || 0,
          createdAt: data.createdAt || null,
        };
      })
    );

    return NextResponse.json({ users });
  } catch (error) {
    console.error("[admin/users] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch users" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { adminEmail, userId, plan } = body;

    // Check if requester is admin
    if (!adminEmail || !ADMIN_EMAILS.includes(adminEmail)) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (!userId || !plan) {
      return NextResponse.json(
        { error: "Missing userId or plan" },
        { status: 400 }
      );
    }

    // Validate plan
    const validPlans = ["FREE", "PRO", "UNLIMITED"];
    if (!validPlans.includes(plan)) {
      return NextResponse.json(
        { error: "Invalid plan. Must be FREE, PRO, or UNLIMITED" },
        { status: 400 }
      );
    }

    // Update user's subscription
    const subscription = {
      status: "active",
      plan: plan,
      priceId: plan === "FREE" 
        ? "price_1SXqUL124PPhBMbEi5zdKhco"
        : plan === "PRO"
        ? "price_1SXqUw124PPhBMbEvCiRciCe"
        : "price_1SXqVM124PPhBMbES92HkVNE",
      currentPeriodStart: new Date().toISOString(),
      currentPeriodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year
      updatedBy: adminEmail,
      updatedAt: new Date().toISOString(),
    };

    await adminDb.collection("users").doc(userId).set(
      { subscription },
      { merge: true }
    );

    console.log(`[admin/users] ✓ Updated ${userId} to ${plan} plan by ${adminEmail}`);

    return NextResponse.json({ 
      success: true,
      message: `User ${userId} updated to ${plan} plan`
    });
  } catch (error) {
    console.error("[admin/users] Error:", error);
    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 }
    );
  }
}


import { NextResponse } from "next/server";
import { validateEmailWithMx } from "@/lib/email-validation";

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      );
    }

    const result = await validateEmailWithMx(email);

    return NextResponse.json({
      email,
      valid: result.valid,
      reason: result.reason,
      mxRecords: result.mxRecords,
      message: result.valid 
        ? "Email is valid and domain has MX records" 
        : `Email validation failed: ${result.reason}`
    });
  } catch (error: any) {
    console.error("[validate-email] Error:", error);
    return NextResponse.json(
      { error: "Failed to validate email", details: error.message },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get("email");

    if (!email) {
      return NextResponse.json(
        { error: "Email parameter is required" },
        { status: 400 }
      );
    }

    const result = await validateEmailWithMx(email);

    return NextResponse.json({
      email,
      valid: result.valid,
      reason: result.reason,
      mxRecords: result.mxRecords,
      message: result.valid 
        ? "Email is valid and domain has MX records" 
        : `Email validation failed: ${result.reason}`
    });
  } catch (error: any) {
    console.error("[validate-email] Error:", error);
    return NextResponse.json(
      { error: "Failed to validate email", details: error.message },
      { status: 500 }
    );
  }
}



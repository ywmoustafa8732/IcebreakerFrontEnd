/* UNUSED CODE - This API route is not currently used in the application
 * Date: 2024-12-19
 */

import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "This endpoint is not currently used" },
    { status: 404 }
  );
}

import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { getCandidateProfile, saveCandidateProfile, upsertUser } from "@/lib/db";

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const profile = await getCandidateProfile(userId);
  return NextResponse.json({ profile });
}

export async function POST(req) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await currentUser();
  const email = user?.emailAddresses?.[0]?.emailAddress || `${userId}@example.com`;
  const body = await req.json();

  await upsertUser({
    id: userId,
    email,
    fullName: body.full_name || user?.fullName || null,
  });

  const profile = await saveCandidateProfile(userId, body);
  return NextResponse.json({ profile });
}

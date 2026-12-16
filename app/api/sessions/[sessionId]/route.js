import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getSessionWithInterview, updateSessionState } from "@/lib/db";

export async function GET(_req, { params }) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { sessionId } = await params;
  const data = await getSessionWithInterview(sessionId, userId);
  if (!data) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }
  return NextResponse.json(data);
}

export async function PATCH(req, { params }) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { sessionId } = await params;
  const patch = await req.json();
  const updated = await updateSessionState(sessionId, userId, patch);
  if (!updated) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }
  return NextResponse.json({ session: updated });
}

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { appendMessage, getSessionWithInterview } from "@/lib/db";

export async function POST(req, { params }) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { sessionId } = await params;
  const existing = await getSessionWithInterview(sessionId, userId);
  if (!existing) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  const { role, transcript, topic } = await req.json();
  if (!transcript || !["ai", "user"].includes(role)) {
    return NextResponse.json({ error: "Invalid message payload" }, { status: 400 });
  }

  const message = await appendMessage(sessionId, { role, transcript, topic });
  return NextResponse.json({ message }, { status: 201 });
}

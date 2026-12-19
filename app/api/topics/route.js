import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import {
  deleteCustomTopic,
  listCustomTopics,
  saveCustomTopic,
  upsertUser,
} from "@/lib/db";
import { findTopicMeta } from "@/lib/topics";

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const customTopics = await listCustomTopics(userId);
  return NextResponse.json({ customTopics });
}

export async function POST(req) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await currentUser();
  await upsertUser({
    id: userId,
    email: user?.emailAddresses?.[0]?.emailAddress || `${userId}@example.com`,
    fullName: user?.fullName || null,
  });

  const { name } = await req.json();
  const clean = (name || "").trim();
  if (!clean) {
    return NextResponse.json({ error: "Topic name is required" }, { status: 400 });
  }

  const meta = findTopicMeta(clean);
  const topic = await saveCustomTopic(userId, {
    name: clean,
    category: "Custom",
    subtopics: meta?.subtopics || [],
  });
  return NextResponse.json({ topic }, { status: 201 });
}

export async function DELETE(req) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }
  await deleteCustomTopic(userId, id);
  return NextResponse.json({ ok: true });
}

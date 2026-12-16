import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { createInterviewWithSession, listUserInterviews, upsertUser } from "@/lib/db";
import { buildTopicPlan } from "@/lib/ai";

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const interviews = await listUserInterviews(userId);
  return NextResponse.json({ interviews });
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

  const body = await req.json();
  if (!body.target_role) {
    return NextResponse.json({ error: "Target role is required" }, { status: 400 });
  }

  const topicPlan = await buildTopicPlan(body);
  const { interview, session } = await createInterviewWithSession(userId, {
    ...body,
    topic_plan: topicPlan,
  });

  return NextResponse.json({ interview, session }, { status: 201 });
}

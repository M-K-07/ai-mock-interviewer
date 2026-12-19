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
  const isTopicMode = body.mode === "topic";
  const targetRole = body.target_role || (isTopicMode ? `${body.topic_name} Drill` : "");
  if (!targetRole) {
    return NextResponse.json({ error: "Target role or topic is required" }, { status: 400 });
  }

  let topicPlan;
  if (isTopicMode) {
    // Keep topic drills open-ended; the interviewer adapts the next question
    // to the candidate's profile and answers instead of following a preset list.
    topicPlan = [body.topic_name];
  } else {
    topicPlan = await buildTopicPlan(body);
  }

  const { interview, session } = await createInterviewWithSession(userId, {
    ...body,
    target_role: targetRole,
    industry: body.industry || "Technology",
    interview_type: body.interview_type || "Technical",
    experience_level: body.experience_level || "Mid",
    topic_plan: topicPlan,
  });

  return NextResponse.json({ interview, session }, { status: 201 });
}

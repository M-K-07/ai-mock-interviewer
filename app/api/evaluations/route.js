import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import {
  getSessionWithInterview,
  saveEvaluationAndReport,
  updateSessionState,
} from "@/lib/db";
import { evaluateInterviewTranscript } from "@/lib/ai";

export async function POST(req) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { sessionId } = await req.json();
  if (!sessionId) {
    return NextResponse.json({ error: "sessionId is required" }, { status: 400 });
  }

  const data = await getSessionWithInterview(sessionId, userId);
  if (!data) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  if (data.report) {
    return NextResponse.json({ report: data.report, evaluations: data.evaluations });
  }

  const evaluationResult = await evaluateInterviewTranscript({
    interview: data.interview,
    messages: data.messages,
    session: data.session,
  });

  const saved = await saveEvaluationAndReport(sessionId, userId, evaluationResult);
  await updateSessionState(sessionId, userId, {
    status: "completed",
    ended_at: new Date().toISOString(),
  });

  return NextResponse.json(saved);
}

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getSessionWithInterview } from "@/lib/db";
import { generateJSON } from "@/lib/ai";

export async function POST(req) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { sessionId, userTranscript, questionCount } = await req.json();
  const data = await getSessionWithInterview(sessionId, userId);
  if (!data) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  const { interview, messages, session } = data;
  const recentHistory = messages
    .slice(-8)
    .map((m) => `${m.role === "ai" ? "Interviewer" : "Candidate"}: ${m.transcript}`)
    .join("\n");

  const prompt = `You are a ${interview.personality} interviewer conducting a ${interview.difficulty} ${interview.interview_type} interview for ${interview.target_role}.
Topics to cover: ${(session.topic_plan || []).join(", ")}.
Current question count: ${questionCount || 1}.

Recent conversation:
${recentHistory}
Candidate just said: "${userTranscript || "Ready to begin."}"

Generate the interviewer's next concise spoken response (1-2 sentences, either a sharp follow-up to what the candidate just said or transitioning to the next topic).
Return JSON: { "question": "...", "topic": "..." }`;

  const ai = await generateJSON(
    prompt,
    "You are a realistic, concise voice interviewer. Respond with valid JSON only.",
    {
      apiKey: process.env.OPENROUTER_VOICE_API_KEY || process.env.OPENROUTER_API_KEY,
      model: process.env.OPENROUTER_VOICE_MODEL || "google/gemma-4-26b-a4b-it:free",
    }
  );
  if (ai?.question) {
    return NextResponse.json(ai);
  }

  // Contextual fallback when no LLM key is set
  const topics = session.topic_plan || [interview.target_role];
  const idx = Math.min((questionCount || 0) % topics.length, topics.length - 1);
  const topic = topics[idx];

  const fallbackQuestions = [
    `Great—let's start with ${topic}. Walk me through a real project where you applied this as a ${interview.target_role}, and what tradeoffs you made.`,
    `You mentioned an interesting approach there. How did you handle edge cases, failure modes, or scale under pressure?`,
    `If you had to redesign that decision today with twice the constraints, what would you change first and why?`,
    `Let's shift to ${topic}. Tell me about a time you disagreed with a teammate or stakeholder and how you resolved it.`,
    `To wrap up ${topic}, how do you measure success and verify quality before shipping?`,
  ];

  return NextResponse.json({
    question: fallbackQuestions[(questionCount || 0) % fallbackQuestions.length],
    topic,
  });
}

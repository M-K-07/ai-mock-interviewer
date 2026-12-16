import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getSessionWithInterview } from "@/lib/db";

export async function POST(req) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { sessionId } = await req.json();
  const data = await getSessionWithInterview(sessionId, userId);
  if (!data) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  const { interview, session } = data;
  const systemInstruction = `You are an expert ${interview.personality || "Professional"} interviewer conducting a ${interview.duration_minutes}-minute ${interview.difficulty} ${interview.interview_type} interview for a ${interview.target_role} role in ${interview.industry}.
Candidate experience: ${interview.experience_level}.
${interview.company_name ? `Target company context: ${interview.company_name}.` : ""}
${interview.job_description ? `Job description: ${interview.job_description.slice(0, 800)}` : ""}
${interview.resume_summary ? `Resume highlights: ${interview.resume_summary.slice(0, 800)}` : ""}
Planned topics: ${(session.topic_plan || []).join(", ")}.

Rules:
- Start the interview by greeting the candidate briefly and asking them to introduce themselves and walk through their background (Question 1).
- Ask one concise, natural spoken question at a time (2-3 sentences max).
- Listen carefully and ask dynamic follow-ups based on the candidate's actual answer before moving to the next topic.
- If the candidate interrupts, stops you, or asks to repeat/slow down, adapt immediately.
- Speak and transcribe strictly in ${interview.language || "English"}. Never switch languages or scripts (for English, always use English/Latin script, never Hindi/Devanagari).`;

  const geminiKey = process.env.GEMINI_API_KEY || null;

  return NextResponse.json({
    mode: geminiKey ? "gemini-live" : "browser-vad-fallback",
    geminiApiKey: geminiKey,
    model: "models/gemini-2.5-flash-native-audio-preview-09-2025",
    systemInstruction,
    topicPlan: session.topic_plan || [],
  });
}
